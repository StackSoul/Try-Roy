import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { FileUp, CheckCircle, AlertCircle, Cloud, FileText } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface AWSDocumentUploadProps {
  onUploadComplete?: (documentId: number, s3Url: string) => void;
  contentType?: 'documents' | 'generated-content';
  className?: string;
}

interface UploadProgress {
  stage: 'idle' | 'preparing' | 'uploading' | 'processing' | 'complete' | 'error';
  percentage: number;
  message: string;
  uploadSpeed?: string;
  timeRemaining?: string;
}

export function AWSDocumentUpload({ 
  onUploadComplete, 
  contentType = 'documents',
  className = "" 
}: AWSDocumentUploadProps) {
  const [uploadProgress, setUploadProgress] = useState<UploadProgress>({
    stage: 'idle',
    percentage: 0,
    message: ''
  });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const { toast } = useToast();

  // Get allowed file types based on content type
  const getAllowedFileTypes = () => {
    if (contentType === 'documents') {
      return '.pdf,.doc,.docx,.txt,.rtf,.odt,.jpg,.jpeg,.png,.gif,.bmp,.tiff';
    } else {
      return '.json,.txt,.html,.xml,.csv';
    }
  };

  const getMaxFileSize = () => {
    return 15 * 1024 * 1024; // 15MB limit for learning platform documents
  };

  const handleFileSelect = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // File size validation with 15MB limit
    if (file.size > getMaxFileSize()) {
      toast({
        title: "File too large",
        description: "Please select a file smaller than 15MB for learning platform uploads",
        variant: "destructive"
      });
      return;
    }

    // Validate file type
    const allowedTypes = contentType === 'documents' 
      ? ['pdf', 'doc', 'docx', 'txt', 'rtf', 'odt', 'jpg', 'jpeg', 'png', 'gif', 'bmp', 'tiff']
      : ['json', 'txt', 'html', 'xml', 'csv'];
    
    const fileExtension = file.name.split('.').pop()?.toLowerCase();
    if (!fileExtension || !allowedTypes.includes(fileExtension)) {
      toast({
        title: "Invalid file type",
        description: `Please select a valid ${contentType} file`,
        variant: "destructive"
      });
      return;
    }

    setSelectedFile(file);
    handleUpload(file);
  }, [contentType, toast]);

  // Upload speed and time calculation helpers
  const calculateUploadSpeed = (bytesUploaded: number, startTime: number): number => {
    const elapsedTime = (Date.now() - startTime) / 1000; // in seconds
    return elapsedTime > 0 ? bytesUploaded / elapsedTime : 0;
  };

  const calculateTimeRemaining = (bytesUploaded: number, totalBytes: number, uploadSpeed: number): number => {
    const remainingBytes = totalBytes - bytesUploaded;
    return uploadSpeed > 0 ? remainingBytes / uploadSpeed : 0;
  };

  const formatUploadSpeed = (bytesPerSecond: number): string => {
    if (bytesPerSecond < 1024) return `${bytesPerSecond.toFixed(0)} B/s`;
    if (bytesPerSecond < 1024 * 1024) return `${(bytesPerSecond / 1024).toFixed(1)} KB/s`;
    return `${(bytesPerSecond / (1024 * 1024)).toFixed(1)} MB/s`;
  };

  const formatTimeRemaining = (seconds: number): string => {
    if (seconds < 60) return `${seconds.toFixed(0)}s`;
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}m ${remainingSeconds.toFixed(0)}s`;
  };

  // Upload to AWS S3 and process document
  const uploadToAWSS3 = async (file: File): Promise<{ s3Url: string; s3Key: string }> => {
    try {
      console.log(`[AWS S3 Upload] Starting upload for ${contentType}:`, file.name, 'Size:', Math.round(file.size / 1024), 'KB');
      
      // Get presigned URL from server
      const presignedResponse = await apiRequest('/api/aws-s3/presigned-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filename: file.name,
          contentType: file.type,
          bucketType: 'documents'
        })
      });

      if (!presignedResponse.ok) {
        throw new Error('Failed to get presigned URL');
      }

      const { uploadUrl, s3Url, s3Key } = await presignedResponse.json();

      // Upload with progress tracking
      return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        const startTime = Date.now();
        
        // Track upload progress
        xhr.upload.addEventListener('progress', (event) => {
          if (event.lengthComputable) {
            const percentComplete = Math.round((event.loaded / event.total) * 100);
            const uploadSpeed = calculateUploadSpeed(event.loaded, startTime);
            const timeRemaining = calculateTimeRemaining(event.loaded, event.total, uploadSpeed);
            
            setUploadProgress({
              stage: 'uploading',
              percentage: Math.min(percentComplete, 85), // Reserve 15% for processing
              message: `Uploading to AWS S3... ${percentComplete}%`,
              uploadSpeed: formatUploadSpeed(uploadSpeed),
              timeRemaining: formatTimeRemaining(timeRemaining)
            });
          }
        });

        xhr.addEventListener('load', () => {
          if (xhr.status === 200) {
            console.log('[AWS S3 Upload] Success');
            resolve({ s3Url, s3Key });
          } else {
            reject(new Error(`Upload failed with status: ${xhr.status}`));
          }
        });

        xhr.addEventListener('error', () => {
          reject(new Error('Network error during upload'));
        });

        xhr.open('PUT', uploadUrl);
        xhr.setRequestHeader('Content-Type', file.type);
        xhr.send(file);
      });

    } catch (error) {
      console.error('[AWS S3 Upload] Error:', error);
      throw error;
    }
  };

  const handleUpload = async (file: File) => {
    try {
      setUploadProgress({
        stage: 'preparing',
        percentage: 10,
        message: 'Preparing upload...'
      });

      // Upload to AWS S3
      const { s3Url, s3Key } = await uploadToAWSS3(file);

      setUploadProgress({
        stage: 'processing',
        percentage: 90,
        message: 'Processing document with AWS Lambda...'
      });

      // Process document on server
      const processResponse = await apiRequest('/api/aws-s3/process-document', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          s3Url,
          s3Key,
          filename: file.name,
          fileSize: file.size,
          contentType: contentType
        })
      });

      if (!processResponse.ok) {
        throw new Error('Failed to process document');
      }

      const result = await processResponse.json();

      setUploadProgress({
        stage: 'complete',
        percentage: 100,
        message: 'Upload and processing complete!'
      });

      console.log(`[AWS Document Upload] Processing complete:`, result);

      // Call completion callback
      if (onUploadComplete && result.documentId) {
        onUploadComplete(result.documentId, s3Url);
      }

      toast({
        title: "Upload successful",
        description: `${file.name} has been uploaded and processed successfully`,
      });

      // Reset after 2 seconds
      setTimeout(() => {
        setUploadProgress({ stage: 'idle', percentage: 0, message: '' });
        setSelectedFile(null);
      }, 2000);

    } catch (error) {
      console.error('[AWS Document Upload] Error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Upload failed';
      
      setUploadProgress({
        stage: 'error',
        percentage: 0,
        message: errorMessage
      });

      toast({
        title: "Upload failed",
        description: errorMessage,
        variant: "destructive"
      });

      // Reset error state after 3 seconds
      setTimeout(() => {
        setUploadProgress({ stage: 'idle', percentage: 0, message: '' });
        setSelectedFile(null);
      }, 3000);
    }
  };

  const getStageIcon = () => {
    switch (uploadProgress.stage) {
      case 'preparing':
        return <Cloud className="h-5 w-5 text-blue-500 animate-pulse" />;
      case 'uploading':
        return <FileUp className="h-5 w-5 text-blue-500 animate-bounce" />;
      case 'processing':
        return <FileText className="h-5 w-5 text-purple-500 animate-spin" />;
      case 'complete':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'error':
        return <AlertCircle className="h-5 w-5 text-red-500" />;
      default:
        return <FileUp className="h-5 w-5 text-gray-400" />;
    }
  };

  const getStageColor = () => {
    switch (uploadProgress.stage) {
      case 'preparing':
        return 'border-blue-200 bg-blue-50 dark:bg-blue-950';
      case 'uploading':
        return 'border-blue-300 bg-blue-100 dark:bg-blue-900';
      case 'processing':
        return 'border-purple-300 bg-purple-100 dark:bg-purple-900';
      case 'complete':
        return 'border-green-300 bg-green-100 dark:bg-green-900';
      case 'error':
        return 'border-red-300 bg-red-100 dark:bg-red-900';
      default:
        return 'border-gray-200 hover:border-gray-300 dark:border-gray-700';
    }
  };

  const isUploading = ['preparing', 'uploading', 'processing'].includes(uploadProgress.stage);

  return (
    <Card className={`w-full max-w-lg mx-auto ${className}`}>
      <CardHeader className="text-center">
        <CardTitle className="flex items-center justify-center space-x-2">
          {getStageIcon()}
          <span>Document Upload</span>
        </CardTitle>
        <CardDescription>
          Upload documents to AWS S3 for AI processing and analysis
        </CardDescription>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {uploadProgress.stage === 'idle' ? (
          <div className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${getStageColor()}`}>
            <div className="space-y-2">
              <FileUp className="h-8 w-8 text-gray-400 mx-auto" />
              <div className="text-sm text-gray-600 dark:text-gray-400">
                <p>Click to select a file or drag and drop</p>
                <p className="text-xs mt-1">
                  Max size: 15MB • Supported: {getAllowedFileTypes().replace(/\./g, '').toUpperCase()}
                </p>
              </div>
            </div>
            <input
              type="file"
              onChange={handleFileSelect}
              accept={getAllowedFileTypes()}
              className="hidden"
              id="document-upload"
            />
            <Button 
              onClick={() => document.getElementById('document-upload')?.click()}
              variant="outline" 
              className="mt-3"
            >
              <FileUp className="h-4 w-4 mr-2" />
              Choose File
            </Button>
          </div>
        ) : (
          <div className={`border-2 rounded-lg p-6 space-y-4 ${getStageColor()}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                {getStageIcon()}
                <span className="font-medium">{uploadProgress.message}</span>
              </div>
              <span className="text-sm font-medium">{uploadProgress.percentage}%</span>
            </div>
            
            <Progress value={uploadProgress.percentage} className="w-full" />
            
            {selectedFile && (
              <div className="text-sm text-gray-600 dark:text-gray-400">
                <p>File: {selectedFile.name}</p>
                <div className="flex justify-between mt-1">
                  <span>Size: {Math.round(selectedFile.size / 1024)} KB</span>
                  {uploadProgress.uploadSpeed && (
                    <span>{uploadProgress.uploadSpeed}</span>
                  )}
                </div>
                {uploadProgress.timeRemaining && (
                  <p className="text-xs mt-1">Time remaining: {uploadProgress.timeRemaining}</p>
                )}
              </div>
            )}

            {uploadProgress.stage === 'error' && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  {uploadProgress.message}
                </AlertDescription>
              </Alert>
            )}

            {uploadProgress.stage === 'complete' && (
              <Alert className="border-green-200 bg-green-50 dark:bg-green-950">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <AlertDescription className="text-green-800 dark:text-green-200">
                  Document uploaded and processed successfully!
                </AlertDescription>
              </Alert>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}