import React, { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { CloudUpload, FileAudio, FileVideo, Loader2, AlertCircle, Clock, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";

interface AWSS3UploadProps {
  onUploadComplete: (s3Url: string, file: File) => void;
  onUploadError: (error: string) => void;
  disabled?: boolean;
}

interface UploadProgress {
  stage: 'preparation' | 'uploading' | 'transcription-init' | 'processing-start' | 'complete';
  percentage: number;
  bytesUploaded: number;
  totalBytes: number;
  uploadSpeed: number; // bytes per second
  timeRemaining: number; // seconds
  stageProgress: number; // 0-100 for current stage
}

export default function AWSS3Upload({ onUploadComplete, onUploadError, disabled = false }: AWSS3UploadProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<UploadProgress>({
    stage: 'preparation',
    percentage: 0,
    bytesUploaded: 0,
    totalBytes: 0,
    uploadSpeed: 0,
    timeRemaining: 0,
    stageProgress: 0
  });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadStartTime, setUploadStartTime] = useState<number>(0);
  const { toast } = useToast();

  // Helper functions for progress tracking
  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const formatTime = (seconds: number): string => {
    if (seconds < 60) return `${Math.round(seconds)}s`;
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.round(seconds % 60);
    return `${minutes}m ${remainingSeconds}s`;
  };

  const formatSpeed = (bytesPerSecond: number): string => {
    return `${formatBytes(bytesPerSecond)}/s`;
  };

  const updateProgress = (newProgress: Partial<UploadProgress>) => {
    setUploadProgress(prev => ({ ...prev, ...newProgress }));
  };

  const calculateStageProgress = (stage: UploadProgress['stage'], stageProgress: number): number => {
    const stageRanges = {
      'preparation': [0, 10],
      'uploading': [10, 80],
      'transcription-init': [80, 90],
      'processing-start': [90, 100],
      'complete': [100, 100]
    };
    
    const [start, end] = stageRanges[stage];
    return start + (stageProgress / 100) * (end - start);
  };

  const uploadToAWSS3 = async (file: File): Promise<string> => {
    try {
      console.log('[AWS S3] Starting upload for file:', file.name, 'Size:', Math.round(file.size / (1024 * 1024)), 'MB');
      
      // Try unsigned upload first (no signature required)
      try {
        return await uploadUnsigned(file);
      } catch (unsignedError) {
        console.log('[AWS S3] Unsigned upload failed, trying signed upload:', unsignedError);
        return await uploadSigned(file);
      }
    } catch (error) {
      console.error('[AWS S3] Upload error:', error);
      throw error;
    }
  };

  const uploadUnsigned = async (file: File): Promise<string> => {
    // Stage 1: Preparation (0-10%)
    updateProgress({
      stage: 'preparation',
      percentage: 5,
      totalBytes: file.size,
      stageProgress: 50
    });

    const configResponse = await fetch('/api/aws-s3/upload-unsigned', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!configResponse.ok) {
      throw new Error('Failed to get unsigned upload config');
    }

    const { cloudName, uploadPreset } = await configResponse.json();

    updateProgress({
      stage: 'preparation',
      percentage: 10,
      stageProgress: 100
    });

    // Stage 2: Uploading (10-80%)
    updateProgress({
      stage: 'uploading',
      percentage: 10,
      stageProgress: 0
    });

    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', uploadPreset);
    formData.append('folder', 'transcriptions');

    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      const startTime = Date.now();
      setUploadStartTime(startTime);

      xhr.upload.addEventListener('progress', (event) => {
        if (event.lengthComputable) {
          const uploadPercent = (event.loaded / event.total) * 100;
          const overallPercent = calculateStageProgress('uploading', uploadPercent);
          const elapsed = (Date.now() - startTime) / 1000;
          const uploadSpeed = elapsed > 0 ? event.loaded / elapsed : 0;
          const remainingBytes = event.total - event.loaded;
          const timeRemaining = uploadSpeed > 0 ? remainingBytes / uploadSpeed : 0;

          updateProgress({
            stage: 'uploading',
            percentage: overallPercent,
            bytesUploaded: event.loaded,
            totalBytes: event.total,
            uploadSpeed,
            timeRemaining,
            stageProgress: uploadPercent
          });
        }
      });

      xhr.addEventListener('load', () => {
        console.log('[AWS S3] Unsigned upload status:', xhr.status);

        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const result = JSON.parse(xhr.responseText);
            console.log('[AWS S3] Unsigned upload successful to:', result.url);
            resolve(result.url);
          } catch (error) {
            reject(new Error('Failed to parse upload response'));
          }
        } else {
          reject(new Error(`Unsigned upload failed: ${xhr.status} ${xhr.responseText}`));
        }
      });

      xhr.addEventListener('error', () => {
        reject(new Error('Upload failed due to network error'));
      });

      xhr.open('POST', `https://api.cloudinary.com/v1_1/${cloudName}/video/upload`);
      xhr.send(formData);
    });
  };

  const uploadSigned = async (file: File): Promise<string> => {
    // Get signed upload parameters from our backend
    const signResponse = await fetch('/api/aws-s3/sign', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        folder: 'transcriptions',
      }),
    });

    if (!signResponse.ok) {
      throw new Error('Failed to get signed upload parameters');
    }

    const { signature, timestamp, cloudName, apiKey } = await signResponse.json();

    updateProgress({
      stage: 'uploading',
      percentage: 10,
      stageProgress: 0
    });

    const formData = new FormData();
    formData.append('file', file);
    formData.append('signature', signature);
    formData.append('timestamp', timestamp.toString());
    formData.append('api_key', apiKey);
    formData.append('folder', 'transcriptions');

    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      const startTime = Date.now();
      setUploadStartTime(startTime);

      xhr.upload.addEventListener('progress', (event) => {
        if (event.lengthComputable) {
          const uploadPercent = (event.loaded / event.total) * 100;
          const overallPercent = calculateStageProgress('uploading', uploadPercent);
          const elapsed = (Date.now() - startTime) / 1000;
          const uploadSpeed = elapsed > 0 ? event.loaded / elapsed : 0;
          const remainingBytes = event.total - event.loaded;
          const timeRemaining = uploadSpeed > 0 ? remainingBytes / uploadSpeed : 0;

          updateProgress({
            stage: 'uploading',
            percentage: overallPercent,
            bytesUploaded: event.loaded,
            totalBytes: event.total,
            uploadSpeed,
            timeRemaining,
            stageProgress: uploadPercent
          });
        }
      });

      xhr.addEventListener('load', () => {
        console.log('[Cloudinary] Signed upload status:', xhr.status);

        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const result = JSON.parse(xhr.responseText);
            console.log('[Cloudinary] Signed upload successful to:', result.secure_url);
            resolve(result.secure_url);
          } catch (error) {
            reject(new Error('Failed to parse upload response'));
          }
        } else {
          reject(new Error(`Signed upload failed: ${xhr.status} ${xhr.responseText}`));
        }
      });

      xhr.addEventListener('error', () => {
        reject(new Error('Upload failed due to network error'));
      });

      xhr.open('POST', `https://api.cloudinary.com/v1_1/${cloudName}/video/upload`);
      xhr.send(formData);
    });
  };

  const handleFileUpload = async (file: File) => {
    const fileSizeMB = file.size / (1024 * 1024);
    
    // Check file size limits (1MB to 90MB)
    if (fileSizeMB < 1) {
      onUploadError('File too small. Minimum size is 1MB.');
      return;
    }
    
    if (fileSizeMB > 90) {
      onUploadError('File too large. Maximum size is 90MB.');
      return;
    }

    // Check file type
    const allowedTypes = [
      // Audio files
      'audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/wave', 'audio/x-wav',
      'audio/aac', 'audio/x-aac', 'audio/ogg', 'audio/opus', 'audio/flac', 
      'audio/x-flac', 'audio/m4a', 'audio/mp4', 'audio/x-m4a',
      // Video files
      'video/mp4', 'video/mpeg', 'video/quicktime', 'video/x-msvideo',
      'video/webm', 'video/3gpp', 'video/x-flv'
    ];

    if (!allowedTypes.includes(file.type)) {
      onUploadError('Unsupported file type. Please upload audio or video files.');
      return;
    }

    setSelectedFile(file);
    setIsUploading(true);
    updateProgress({
      stage: 'preparation',
      percentage: 0,
      bytesUploaded: 0,
      totalBytes: file.size,
      uploadSpeed: 0,
      timeRemaining: 0,
      stageProgress: 0
    });

    try {
      const s3Url = await uploadToAWSS3(file);
      
      // Stage 3: AssemblyAI transcription initiation (80-90%)
      updateProgress({
        stage: 'transcription-init',
        percentage: 85,
        stageProgress: 50
      });

      // Stage 4: Processing start (90-100%)
      updateProgress({
        stage: 'processing-start',
        percentage: 95,
        stageProgress: 50
      });

      // Complete
      updateProgress({
        stage: 'complete',
        percentage: 100,
        stageProgress: 100
      });
      
      toast({
        title: "Upload successful",
        description: `${file.name} uploaded to AWS S3 successfully`,
      });

      onUploadComplete(s3Url, file);
      
    } catch (error) {
      updateProgress({
        stage: 'preparation',
        percentage: 0,
        bytesUploaded: 0,
        totalBytes: 0,
        uploadSpeed: 0,
        timeRemaining: 0,
        stageProgress: 0
      });
      const errorMessage = error instanceof Error ? error.message : 'Upload failed';
      toast({
        variant: "destructive",
        title: "Upload failed",
        description: errorMessage,
      });
      onUploadError(errorMessage);
    } finally {
      setIsUploading(false);
      setSelectedFile(null);
    }
  };

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      handleFileUpload(acceptedFiles[0]);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    disabled: disabled || isUploading,
    maxFiles: 1,
    accept: {
      'audio/*': ['.mp3', '.wav', '.aac', '.ogg', '.opus', '.flac', '.m4a'],
      'video/*': ['.mp4', '.mpeg', '.mov', '.avi', '.webm', '.3gp', '.flv']
    }
  });

  return (
    <Card className="w-full">
      <CardContent className="p-6">
        <div
          {...getRootProps()}
          className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors cursor-pointer
            ${isDragActive ? 'border-blue-400 bg-blue-50' : 'border-gray-300 hover:border-gray-400'}
            ${(disabled || isUploading) ? 'opacity-50 cursor-not-allowed' : ''}
          `}
        >
          <input {...getInputProps()} />
          
          <div className="flex flex-col items-center space-y-4">
            {isUploading ? (
              <>
                <Loader2 className="w-12 h-12 animate-spin text-blue-500" />
                <div className="w-full max-w-md space-y-3">
                  <p className="text-sm font-medium text-slate-700">
                    Uploading {selectedFile?.name}...
                  </p>
                  
                  {/* Enhanced Progress Bar */}
                  <div className="space-y-2">
                    <Progress value={uploadProgress.percentage} className="w-full h-2" />
                    
                    {/* Progress Percentage */}
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-600 font-medium">
                        {Math.round(uploadProgress.percentage)}% complete
                      </span>
                      <span className="text-slate-500 capitalize">
                        {uploadProgress.stage.replace('-', ' ')}
                      </span>
                    </div>
                    
                    {/* Upload Details */}
                    {uploadProgress.stage === 'uploading' && uploadProgress.totalBytes > 0 && (
                      <div className="grid grid-cols-1 gap-1 text-xs text-slate-500">
                        {/* File size context */}
                        <div className="flex justify-between">
                          <span>Progress:</span>
                          <span>{formatBytes(uploadProgress.bytesUploaded)} of {formatBytes(uploadProgress.totalBytes)}</span>
                        </div>
                        
                        {/* Upload speed */}
                        {uploadProgress.uploadSpeed > 0 && (
                          <div className="flex justify-between">
                            <span>Speed:</span>
                            <span>{formatSpeed(uploadProgress.uploadSpeed)}</span>
                          </div>
                        )}
                        
                        {/* Time remaining */}
                        {uploadProgress.timeRemaining > 0 && uploadProgress.timeRemaining < 300 && (
                          <div className="flex justify-between items-center">
                            <span>Remaining:</span>
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {formatTime(uploadProgress.timeRemaining)}
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                    
                    
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="flex space-x-2">
                  <CloudUpload className="w-12 h-12 text-gray-400" />
                  <FileAudio className="w-12 h-12 text-blue-500" />
                  <FileVideo className="w-12 h-12 text-purple-500" />
                </div>
                
                {isDragActive ? (
                  <p className="text-lg font-medium text-blue-600">Drop your file here...</p>
                ) : (
                  <div className="space-y-2">
                    <p className="text-lg font-medium">
                      Drop your audio or video file here, or click to browse
                    </p>
                    <p className="text-sm text-gray-500">
                      Supports: MP3, WAV, AAC, OGG, OPUS, FLAC, M4A, MP4, MPEG, MOV, AVI, WebM, 3GP, FLV
                    </p>
                    <p className="text-sm text-gray-500">File size upto: 90MB</p>
                  </div>
                )}
                
                <Button 
                  variant="outline" 
                  disabled={disabled || isUploading}
                  className="mt-4"
                >
                  Choose File
                </Button>
              </>
            )}
          </div>
        </div>

        
      </CardContent>
    </Card>
  );
}