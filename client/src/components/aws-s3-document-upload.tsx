import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { FileUp, CheckCircle, AlertCircle, Cloud, FileText } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface AWSS3DocumentUploadProps {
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

export function AWSS3DocumentUpload({ 
  onUploadComplete, 
  contentType = 'documents',
  className = "" 
}: AWSS3DocumentUploadProps) {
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
    setUploadProgress({
      stage: 'idle',
      percentage: 0,
      message: `Ready to upload: ${file.name} (${Math.round(file.size / 1024)}KB)`
    });
  }, [contentType, toast]);

  const uploadToAWSS3 = async (file: File): Promise<{ url: string; key: string }> => {
    try {
      // Get AWS S3 configuration
      const configResponse = await apiRequest(`/api/aws-s3/config/${contentType}`, {
        method: 'GET'
      });

      const config = await configResponse.json();
      console.log(`[AWS S3 Upload] Got config for ${contentType}:`, config);

      // Prepare form data
      const formData = new FormData();
      formData.append('file', file);
      formData.append('upload_preset', config.uploadPreset);
      formData.append('folder', config.folder);

      // Upload with progress tracking
      return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        
        // Track upload progress
        xhr.upload.addEventListener('progress', (event) => {
          if (event.lengthComputable) {
            const percentComplete = Math.round((event.loaded / event.total) * 100);
            const uploadSpeed = calculateUploadSpeed(event.loaded, Date.now());
            const timeRemaining = calculateTimeRemaining(event.loaded, event.total, uploadSpeed);
            
            setUploadProgress({
              stage: 'uploading',
              percentage: Math.min(percentComplete, 85), // Reserve 15% for processing
              message: `Uploading to cloud storage... ${percentComplete}%`,
              uploadSpeed: formatUploadSpeed(uploadSpeed),
              timeRemaining: formatTimeRemaining(timeRemaining)
            });
          }
        });

        xhr.addEventListener('load', () => {
          if (xhr.status === 200) {
            try {
              const response = JSON.parse(xhr.responseText);
              console.log('[AWS S3 Upload] Success:', response);
              resolve({
                url: response.url,
                key: response.key
              });
            } catch (error) {
              reject(new Error('Invalid response from AWS S3'));
            }
          } else {
            reject(new Error(`Upload failed with status: ${xhr.status}`));
          }
        });

        xhr.addEventListener('error', () => {
          reject(new Error('Network error during upload'));
        });

        xhr.open('POST', config.uploadUrl);
        xhr.send(formData);
      });

    } catch (error) {
      console.error('[AWS S3 Upload] Error:', error);
      throw error;
    }
  };

  const processDocument = async (s3Url: string, s3Key: string, filename: string, fileSize: number) => {
    try {
      setUploadProgress({
        stage: 'processing',
        percentage: 90,
        message: 'Processing document and extracting content...'
      });

      const response = await apiRequest('/api/aws-s3/process-document', {
        method: 'POST',
        body: JSON.stringify({
          s3Url,
          s3Key,
          filename,
          fileSize,
          contentType
        })
      });

      const result = await response.json();
      console.log('[Document Processing] Result:', result);

      return result;
    } catch (error) {
      console.error('[Document Processing] Error:', error);
      throw error;
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    const startTime = Date.now();

    try {
      setUploadProgress({
        stage: 'preparing',
        percentage: 5,
        message: 'Preparing upload...'
      });

      // Step 1: Upload to AWS S3
      const { url: s3Url, key } = await uploadToAWSS3(selectedFile);
      const s3Key = key;
      
      console.log(`[Phase 1A] Document uploaded to AWS S3: ${s3Url}`);

      setUploadProgress({
        stage: 'processing',
        percentage: 85,
        message: 'Document uploaded! Starting text extraction...'
      });

      // Step 2: Process document
      const processResult = await processDocument(
        s3Url, 
        s3Key, 
        selectedFile.name, 
        selectedFile.size
      );

      setUploadProgress({
        stage: 'complete',
        percentage: 100,
        message: `Document processed successfully! ID: ${processResult.documentId}`
      });

      toast({
        title: "Document uploaded successfully",
        description: `${selectedFile.name} has been uploaded and is being processed`,
      });

      // Call completion callback
      if (onUploadComplete) {
        onUploadComplete(processResult.documentId, s3Url);
      }

      // Reset after successful upload
      setTimeout(() => {
        setSelectedFile(null);
        setUploadProgress({ stage: 'idle', percentage: 0, message: '' });
      }, 2000);

    } catch (error) {
      console.error('[Phase 1A] Upload error:', error);
      
      setUploadProgress({
        stage: 'error',
        percentage: 0,
        message: `Upload failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      });

      toast({
        title: "Upload failed",
        description: error instanceof Error ? error.message : "Please try again",
        variant: "destructive"
      });
    }
  };

  // Helper functions for progress calculation
  const calculateUploadSpeed = (bytesLoaded: number, currentTime: number) => {
    // Simple implementation - would enhance with real speed calculation
    return bytesLoaded / 1024; // KB/s estimate
  };

  const calculateTimeRemaining = (loaded: number, total: number, speed: number) => {
    const remaining = total - loaded;
    return remaining / (speed * 1024); // seconds estimate
  };

  const formatUploadSpeed = (speed: number) => {
    return speed > 1024 ? `${(speed / 1024).toFixed(1)} MB/s` : `${speed.toFixed(1)} KB/s`;
  };

  const formatTimeRemaining = (seconds: number) => {
    if (seconds < 60) return `${Math.round(seconds)}s`;
    return `${Math.round(seconds / 60)}m`;
  };

  return (
    <Card className={`w-full max-w-2xl ${className}`}>
      <CardHeader className="text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-900">
          {contentType === 'documents' ? (
            <FileText className="h-6 w-6 text-blue-600 dark:text-blue-400" />
          ) : (
            <Cloud className="h-6 w-6 text-blue-600 dark:text-blue-400" />
          )}
        </div>
        <CardTitle className="text-xl">
          {contentType === 'documents' ? 'Upload Document' : 'Upload Generated Content'}
        </CardTitle>
        <CardDescription>
          Phase 3: Content Library & Archive System
          <br />
          {contentType === 'documents' 
            ? 'Document organization, search capabilities, and content management with AI features'
            : 'Advanced content library with filtering, archiving, and bulk operations'
          }
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* File Selection */}
        <div className="space-y-4">
          <div className="flex items-center justify-center w-full">
            <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100 dark:bg-gray-800 dark:border-gray-600 dark:hover:bg-gray-700">
              <div className="flex flex-col items-center justify-center pt-5 pb-6">
                <FileUp className="w-8 h-8 mb-2 text-gray-500 dark:text-gray-400" />
                <p className="mb-2 text-sm text-gray-500 dark:text-gray-400">
                  <span className="font-semibold">Click to upload</span> or drag and drop
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {contentType === 'documents' 
                    ? 'PDF, DOCX, TXT, RTF, ODT, or Images (up to 50MB)'
                    : 'JSON, TXT, HTML, XML, CSV (up to 50MB)'
                  }
                </p>
              </div>
              <input
                type="file"
                className="hidden"
                accept={getAllowedFileTypes()}
                onChange={handleFileSelect}
                disabled={uploadProgress.stage !== 'idle'}
              />
            </label>
          </div>

          {selectedFile && (
            <div className="flex items-center space-x-2 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <FileText className="h-5 w-5 text-blue-600" />
              <div className="flex-1">
                <p className="text-sm font-medium">{selectedFile.name}</p>
                <p className="text-xs text-gray-500">
                  {Math.round(selectedFile.size / 1024)}KB • {contentType}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Progress Display */}
        {uploadProgress.stage !== 'idle' && (
          <div className="space-y-3">
            <Progress value={uploadProgress.percentage} className="w-full" />
            
            <div className="flex items-center space-x-2">
              {uploadProgress.stage === 'complete' && (
                <CheckCircle className="h-4 w-4 text-green-600" />
              )}
              {uploadProgress.stage === 'error' && (
                <AlertCircle className="h-4 w-4 text-red-600" />
              )}
              {['preparing', 'uploading', 'processing'].includes(uploadProgress.stage) && (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
              )}
              
              <div className="flex-1">
                <p className="text-sm font-medium">{uploadProgress.message}</p>
                {uploadProgress.uploadSpeed && uploadProgress.timeRemaining && (
                  <p className="text-xs text-gray-500">
                    {uploadProgress.uploadSpeed} • {uploadProgress.timeRemaining} remaining
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Error Alert */}
        {uploadProgress.stage === 'error' && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              {uploadProgress.message}
            </AlertDescription>
          </Alert>
        )}

        {/* Upload Button */}
        <Button
          onClick={handleUpload}
          disabled={!selectedFile || uploadProgress.stage !== 'idle'}
          className="w-full"
          size="lg"
        >
          {uploadProgress.stage === 'idle' ? (
            <>
              <Cloud className="h-4 w-4 mr-2" />
              Upload to Cloud & Process
            </>
          ) : (
            'Processing...'
          )}
        </Button>

        {/* Phase 3 Status */}
        <div className="text-center">
          <p className="text-xs text-gray-500">
            🚀 Phase 3: Content Library & Archive System Active
            <br />
            Search, Filtering, Archiving, Bulk Operations enabled
            <br />
            Advanced Document Management: Organization & Content Discovery
          </p>
        </div>
      </CardContent>
    </Card>
  );
}