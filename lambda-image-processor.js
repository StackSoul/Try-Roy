const AWS = require('aws-sdk');
const sharp = require('sharp');

const s3 = new AWS.S3();
const textract = new AWS.Textract();

exports.handler = async (event) => {
    console.log('Lambda Image Processor Event:', JSON.stringify(event, null, 2));
    
    try {
        const { bucket, key, transformations, extractText } = JSON.parse(event.body || '{}');
        
        if (!bucket || !key) {
            return {
                statusCode: 400,
                headers: {
                    'Access-Control-Allow-Origin': '*',
                    'Access-Control-Allow-Headers': 'Content-Type',
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ error: 'Missing bucket or key parameter' })
            };
        }

        // Get original image from S3
        const s3Object = await s3.getObject({ Bucket: bucket, Key: key }).promise();
        const imageBuffer = s3Object.Body;
        
        let processedImage = sharp(imageBuffer);
        let resultBuffer = imageBuffer;
        
        // Apply transformations if specified
        if (transformations) {
            const { width, height, quality, format, crop } = transformations;
            
            if (width || height) {
                processedImage = processedImage.resize(width, height, {
                    fit: crop || 'inside',
                    withoutEnlargement: true
                });
            }
            
            if (format) {
                switch (format.toLowerCase()) {
                    case 'jpeg':
                    case 'jpg':
                        processedImage = processedImage.jpeg({ quality: quality || 80 });
                        break;
                    case 'png':
                        processedImage = processedImage.png({ quality: quality || 80 });
                        break;
                    case 'webp':
                        processedImage = processedImage.webp({ quality: quality || 80 });
                        break;
                }
            }
            
            resultBuffer = await processedImage.toBuffer();
        }
        
        let extractedText = null;
        
        // Extract text using AWS Textract if requested
        if (extractText) {
            try {
                const textractParams = {
                    Document: {
                        Bytes: resultBuffer
                    }
                };
                
                const textractResult = await textract.detectDocumentText(textractParams).promise();
                extractedText = textractResult.Blocks
                    .filter(block => block.BlockType === 'LINE')
                    .map(block => block.Text)
                    .join('\n');
                    
                console.log('Extracted text length:', extractedText.length);
            } catch (textractError) {
                console.error('Textract error:', textractError);
                extractedText = 'Text extraction failed';
            }
        }
        
        // Save processed image back to S3 if transformations were applied
        let processedUrl = `https://${bucket}.s3.amazonaws.com/${key}`;
        
        if (transformations) {
            const processedKey = `processed/${Date.now()}-${key}`;
            
            await s3.putObject({
                Bucket: bucket,
                Key: processedKey,
                Body: resultBuffer,
                ContentType: s3Object.ContentType || 'image/jpeg',
                CacheControl: 'max-age=31536000' // 1 year cache
            }).promise();
            
            processedUrl = `https://${bucket}.s3.amazonaws.com/${processedKey}`;
        }
        
        return {
            statusCode: 200,
            headers: {
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Headers': 'Content-Type',
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                success: true,
                originalUrl: `https://${bucket}.s3.amazonaws.com/${key}`,
                processedUrl,
                extractedText,
                transformations: transformations || null,
                timestamp: new Date().toISOString()
            })
        };
        
    } catch (error) {
        console.error('Lambda processing error:', error);
        
        return {
            statusCode: 500,
            headers: {
                'Access-Control-Allow-Origin': '*', 
                'Access-Control-Allow-Headers': 'Content-Type',
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                error: 'Processing failed',
                message: error.message
            })
        };
    }
};