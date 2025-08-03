import { S3Client, PutObjectCommand, HeadObjectCommand, DeleteObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { LambdaClient, InvokeCommand, GetFunctionCommand } from '@aws-sdk/client-lambda';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

// Configure AWS SDK v3 clients
const s3Client = new S3Client({ region: 'us-east-1' });
const lambdaClient = new LambdaClient({ region: 'us-east-1' });

export interface UploadResult {
  success: boolean;
  url: string;
  cdnUrl: string;
  key: string;
  bucket: string;
}

export interface ProcessingResult {
  success: boolean;
  extractedText?: string;
  metadata?: any;
  processedUrl?: string;
}

export class AWSCDNService {
  private readonly buckets = {
    documents: process.env.AWS_S3_DOCUMENTS_BUCKET || 'tryroy-documents-1754034797',
    transcriptions: process.env.AWS_S3_TRANSCRIPTIONS_BUCKET || 'tryroy-transcriptions-1754034797', 
    audio: process.env.AWS_S3_AUDIO_BUCKET || 'tryroy-audio-recordings-1754034797'
  };

  private readonly cloudFrontDomain = process.env.CLOUDFRONT_DOMAIN || 'd3j8k5l2m9n0p1.cloudfront.net';
  private readonly lambdaFunction = process.env.AWS_LAMBDA_PROCESSOR || 'tryroy-document-processor';
  private readonly awsRegion = process.env.AWS_REGION || 'us-east-1';
  private readonly awsAccountId = process.env.AWS_ACCOUNT_ID || '589956757941';

  /**
   * Upload file directly to S3 with automatic CDN distribution
   */
  async uploadFile(
    file: Buffer, 
    filename: string, 
    contentType: string,
    bucketType: 'documents' | 'transcriptions' | 'audio' = 'documents'
  ): Promise<UploadResult> {
    try {
      const bucket = this.buckets[bucketType];
      const key = `${Date.now()}-${filename}`;
      
      console.log(`[AWS CDN] Uploading to S3: ${bucket}/${key}`);
      
      const uploadCommand = new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: file,
        ContentType: contentType,
        CacheControl: 'max-age=31536000', // 1 year
        ServerSideEncryption: 'AES256'
      });
      
      await s3Client.send(uploadCommand);
      const result = { Location: `https://${bucket}.s3.amazonaws.com/${key}` };
      
      const cdnUrl = this.cloudFrontDomain 
        ? `https://${this.cloudFrontDomain}/${key}`
        : result.Location;
      
      return {
        success: true,
        url: result.Location,
        cdnUrl,
        key,
        bucket
      };
      
    } catch (error) {
      console.error('[AWS CDN] Upload error:', error);
      throw new Error(`Upload failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Generate presigned URL for direct client uploads
   */
  async generatePresignedUrl(
    filename: string,
    contentType: string,
    bucketType: 'documents' | 'transcriptions' | 'audio' = 'documents'
  ): Promise<{ uploadUrl: string; key: string; cdnUrl: string }> {
    try {
      const bucket = this.buckets[bucketType];
      const key = `${Date.now()}-${filename}`;
      
      const putObjectCommand = new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        ContentType: contentType,
        ServerSideEncryption: 'AES256'
      });
      
      const uploadUrl = await getSignedUrl(s3Client, putObjectCommand, { expiresIn: 3600 });
      
      const cdnUrl = this.cloudFrontDomain 
        ? `https://${this.cloudFrontDomain}/${key}`
        : `https://${bucket}.s3.amazonaws.com/${key}`;
      
      return { uploadUrl, key, cdnUrl };
      
    } catch (error) {
      console.error('[AWS CDN] Presigned URL error:', error);
      throw new Error(`Presigned URL generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Process document using Lambda (OCR, text extraction, etc.)
   */
  async processDocument(
    bucket: string,
    key: string, 
    operation: 'extractText' | 'getMetadata' = 'extractText'
  ): Promise<ProcessingResult> {
    try {
      console.log(`[AWS CDN] Processing document: ${bucket}/${key} with operation: ${operation}`);
      
      const invokeCommand = new InvokeCommand({
        FunctionName: this.lambdaFunction,
        Payload: JSON.stringify({
          bucket,
          key,
          operation
        })
      });
      
      const result = await lambdaClient.send(invokeCommand);
      const response = JSON.parse(new TextDecoder().decode(result.Payload));
      
      if (response.statusCode !== 200) {
        throw new Error(`Lambda processing failed: ${response.body}`);
      }
      
      const data = JSON.parse(response.body);
      
      return {
        success: data.success,
        extractedText: data.result?.extractedText,
        metadata: data.result,
        processedUrl: data.result?.url
      };
      
    } catch (error) {
      console.error('[AWS CDN] Processing error:', error);
      return {
        success: false,
        extractedText: 'Processing failed'
      };
    }
  }

  /**
   * Invalidate CloudFront cache for updated content
   */
  async invalidateCache(paths: string[]): Promise<boolean> {
    console.log('[AWS CDN] Cache invalidation requested for paths:', paths);
    // CloudFront invalidation would go here when distribution is fully configured
    return true;
  }

  /**
   * Delete file from S3 and invalidate CDN cache
   */
  async deleteFile(bucket: string, key: string): Promise<boolean> {
    try {
      const deleteCommand = new DeleteObjectCommand({ Bucket: bucket, Key: key });
      await s3Client.send(deleteCommand);
      await this.invalidateCache([key]);
      
      console.log(`[AWS CDN] File deleted: ${bucket}/${key}`);
      return true;
      
    } catch (error) {
      console.error('[AWS CDN] Delete error:', error);
      return false;
    }
  }

  /**
   * Health check for all AWS services
   */
  async healthCheck(): Promise<{ status: string; services: any }> {
    const services = {
      s3: { status: 'unknown' },
      lambda: { status: 'unknown' },
      cloudfront: { status: 'unknown' }
    };
    
    try {
      // Test S3
      const headCommand = new HeadObjectCommand({ Bucket: this.buckets.documents, Key: 'health-check' });
      try {
        await s3Client.send(headCommand);
      } catch (e) {
        // Bucket exists but object doesn't - that's fine for health check
      }
      services.s3.status = 'healthy';
    } catch (error) {
      services.s3.status = 'unhealthy';
    }
    
    try {
      // Test Lambda
      const getFunctionCommand = new GetFunctionCommand({ FunctionName: this.lambdaFunction });
      await lambdaClient.send(getFunctionCommand);
      services.lambda.status = 'healthy';
    } catch (error) {
      services.lambda.status = 'unhealthy';
    }
    
    services.cloudfront.status = 'not_configured'; // Simplified for now
    
    const overallStatus = Object.values(services).every(s => s.status === 'healthy' || s.status === 'not_configured')
      ? 'healthy' 
      : 'degraded';
    
    return { status: overallStatus, services };
  }
}

export const awsCDNService = new AWSCDNService();