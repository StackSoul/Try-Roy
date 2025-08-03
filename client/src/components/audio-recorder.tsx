import { useState, useRef } from "react";
import { useMutation } from "@tanstack/react-query";
import { Mic, Square, Play, Pause, Save, Share2, Download, Upload, Cloud } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

interface AudioRecorderProps {
  onTranscriptionComplete: (result: any) => void;
  onProcessingStateChange: (isProcessing: boolean) => void;
}

export default function AudioRecorder({ onTranscriptionComplete, onProcessingStateChange }: AudioRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [transcriptionText, setTranscriptionText] = useState<string>("");
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [cloudRecording, setCloudRecording] = useState<any>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const { toast } = useToast();

  const awsS3UploadMutation = useMutation({
    mutationFn: async (audioBlob: Blob) => {
      // Get AWS S3 upload configuration from server
      const signResponse = await fetch('/api/aws-s3/audio-upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          folder: 'AudioRecordings',
          resource_type: 'auto'
        })
      });
      
      if (!signResponse.ok) {
        throw new Error(`Failed to get AWS S3 signature: ${signResponse.status}`);
      }
      
      const signData = await signResponse.json();
      
      const formData = new FormData();
      const timestamp = Math.round(Date.now() / 1000);
      const filename = `recording_${timestamp}.webm`;
      
      formData.append('file', audioBlob, filename);
      formData.append('api_key', signData.apiKey);
      formData.append('timestamp', signData.timestamp.toString());
      formData.append('signature', signData.signature);
      formData.append('folder', 'AudioRecordings');
      
      const response = await fetch(signData.uploadUrl, {
        method: 'POST',
        body: formData,
      });
      
      if (!response.ok) {
        throw new Error('Upload failed');
      }
      
      return response.json();
    },
    onSuccess: async (s3Data) => {
      try {
        // Save to database
        const recording = await apiRequest("/api/aws-s3/audio-recordings/upload", {
          method: "POST",
          body: JSON.stringify({
            s3Url: s3Data.url,
            s3AudioUrl: s3Data.url,
            s3Key: s3Data.key,
            filename: `Recording ${new Date().toLocaleDateString()}`,
            duration: recordingTime,
            fileSize: audioBlob?.size || 0
          }),
          headers: { "Content-Type": "application/json" }
        });
        
        setCloudRecording(recording.recording);
        setIsUploading(false);
        toast({
          title: "Recording saved to cloud!",
          description: "Your recording has been automatically uploaded and saved.",
        });
        queryClient.invalidateQueries({ queryKey: ["/api/aws-s3/audio-recordings"] });
      } catch (error) {
        console.error("Database save error:", error);
        setIsUploading(false);
        toast({
          title: "Upload successful, save failed",
          description: "Recording uploaded to cloud but database save failed.",
          variant: "destructive",
        });
      }
    },
    onError: (error) => {
      console.error("Upload error:", error);
      setIsUploading(false);
      toast({
        title: "Upload failed",
        description: "Failed to upload recording to cloud storage.",
        variant: "destructive",
      });
    },
  });

  const generateShareLinkMutation = useMutation({
    mutationFn: async (transcriptionId: number) => {
      return apiRequest(`/api/transcriptions/${transcriptionId}/share`, {
        method: "POST",
      });
    },
    onSuccess: (data) => {
      setShareUrl(data.shareUrl);
      navigator.clipboard.writeText(data.shareUrl);
      toast({
        title: "Share link created!",
        description: "Link copied to clipboard. Anyone with this link can view your recording.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to generate share link.",
        variant: "destructive",
      });
    },
  });

  const startRecording = async () => {
    try {
      // Check for MediaRecorder support
      if (!window.MediaRecorder) {
        toast({
          title: "Not supported",
          description: "Audio recording is not supported in this browser.",
          variant: "destructive",
        });
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          sampleRate: 44100
        } 
      });
      
      // Check supported MIME types
      let mimeType = 'audio/webm;codecs=opus';
      if (!MediaRecorder.isTypeSupported(mimeType)) {
        mimeType = 'audio/webm';
        if (!MediaRecorder.isTypeSupported(mimeType)) {
          mimeType = ''; // Let browser choose
        }
      }

      const mediaRecorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        setAudioBlob(blob);
        const url = URL.createObjectURL(blob);
        setAudioUrl(url);
        
        stream.getTracks().forEach(track => track.stop());
        
        // Automatically upload to AWS S3
        setIsUploading(true);
        awsS3UploadMutation.mutate(blob);
      };

      mediaRecorder.start(1000); // Collect data every second
      setIsRecording(true);
      setRecordingTime(0);

      // Start timer
      intervalRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);

    } catch (error) {
      console.error("Recording error:", error);
      const errorMessage = error instanceof Error ? error.message : "Unknown error occurred";
      toast({
        title: "Recording failed",
        description: `Could not access microphone: ${errorMessage}`,
        variant: "destructive",
      });
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }

      toast({
        title: "Recording stopped",
        description: "Recording will be automatically uploaded to cloud storage...",
      });
    }
  };

  const playRecording = () => {
    if (audioRef.current && audioUrl) {
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        audioRef.current.play();
        setIsPlaying(true);
      }
    }
  };

  const transcribeRecording = async () => {
    if (!cloudRecording) {
      toast({
        title: "No recording found",
        description: "Please record and save an audio clip first.",
        variant: "destructive",
      });
      return;
    }

    try {
      onProcessingStateChange(true);
      
      const result = await apiRequest(`/api/aws-s3/audio-recordings/${cloudRecording.id}/transcribe`, {
        method: "POST",
      });

      setTranscriptionText(result.transcription.originalText);
      onTranscriptionComplete({
        id: result.transcription.id,
        text: result.transcription.originalText,
        duration: recordingTime,
        wordCount: result.transcription.wordCount,
        processingTime: 0,
        filename: cloudRecording.filename
      });

      toast({
        title: "Transcription complete!",
        description: "Your recording has been transcribed successfully.",
      });

      onProcessingStateChange(false);
    } catch (error) {
      console.error("Transcription error:", error);
      toast({
        title: "Transcription failed",
        description: "Failed to transcribe the recording.",
        variant: "destructive",
      });
      onProcessingStateChange(false);
    }
  };

  const generateShareLink = async () => {
    if (!cloudRecording) {
      toast({
        title: "No recording available",
        description: "Please record and save an audio clip first.",
        variant: "destructive",
      });
      return;
    }
    
    try {
      const result = await apiRequest(`/api/aws-s3/audio-recordings/${cloudRecording.id}/share`, {
        method: "POST",
      });

      const shareUrl = `${window.location.origin}/shared/recording/${result.shareToken}`;
      setShareUrl(shareUrl);
      navigator.clipboard.writeText(shareUrl);
      
      toast({
        title: "Share link created!",
        description: "Link copied to clipboard. Anyone with this link can view your recording.",
      });
    } catch (error) {
      console.error("Share link error:", error);
      toast({
        title: "Failed to create share link",
        description: "Could not generate share link for this recording.",
        variant: "destructive",
      });
    }
  };

  const downloadRecording = () => {
    if (audioBlob) {
      const url = URL.createObjectURL(audioBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `recording_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.webm`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Mic className="h-5 w-5" />
          <span>Audio Recorder</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Recording Controls */}
        <div className="text-center">
          <div className="mb-4">
            <div className="text-3xl font-mono font-bold text-slate-900 mb-2">
              {formatTime(recordingTime)}
            </div>
            {isRecording && (
              <Badge variant="destructive" className="animate-pulse">
                Recording...
              </Badge>
            )}
          </div>
          
          <div className="flex justify-center space-x-4">
            {!isRecording ? (
              <Button
                onClick={startRecording}
                className="bg-red-500 hover:bg-red-600 text-white"
                size="lg"
              >
                <Mic className="h-5 w-5 mr-2" />
                Start Recording
              </Button>
            ) : (
              <Button
                onClick={stopRecording}
                variant="outline"
                size="lg"
              >
                <Square className="h-5 w-5 mr-2" />
                Stop Recording
              </Button>
            )}
          </div>
        </div>

        {/* Audio Playback */}
        {audioUrl && (
          <div className="space-y-4">
            <div className="border-t pt-4">
              <h4 className="font-medium text-slate-900 mb-3">Recording Preview</h4>
              <div className="flex items-center space-x-4">
                <Button
                  onClick={playRecording}
                  variant="outline"
                  size="sm"
                >
                  {isPlaying ? (
                    <Pause className="h-4 w-4" />
                  ) : (
                    <Play className="h-4 w-4" />
                  )}
                </Button>
                <audio
                  ref={audioRef}
                  src={audioUrl}
                  onEnded={() => setIsPlaying(false)}
                  onPause={() => setIsPlaying(false)}
                  className="flex-1"
                  controls
                />
              </div>
            </div>

            {/* Upload Status */}
            {isUploading && (
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="flex items-center space-x-3">
                  <Upload className="h-5 w-5 text-blue-600 animate-pulse" />
                  <div>
                    <h5 className="font-medium text-blue-800">Uploading to cloud...</h5>
                    <p className="text-sm text-blue-600">Your recording is being automatically saved</p>
                  </div>
                </div>
              </div>
            )}

            {/* Cloud Recording Status */}
            {cloudRecording && (
              <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                <div className="flex items-center space-x-3 mb-3">
                  <Cloud className="h-5 w-5 text-green-600" />
                  <div>
                    <h5 className="font-medium text-green-800">Saved to cloud!</h5>
                    <p className="text-sm text-green-600">Recording automatically uploaded and ready for transcription</p>
                  </div>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-2">
              <Button
                onClick={transcribeRecording}
                disabled={!cloudRecording || awsS3UploadMutation.isPending}
                className="flex-1 bg-blue-600 hover:bg-blue-700"
              >
                <Mic className="h-4 w-4 mr-2" />
                Transcribe Recording
              </Button>
              <Button
                onClick={generateShareLink}
                disabled={!cloudRecording}
                variant="outline"
                className="flex-1"
              >
                <Share2 className="h-4 w-4 mr-2" />
                Create Share Link
              </Button>
              <Button
                onClick={downloadRecording}
                disabled={!audioBlob}
                variant="outline"
                size="sm"
              >
                <Download className="h-4 w-4" />
              </Button>
            </div>

            {/* Share Link Display */}
            {shareUrl && (
              <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                <h5 className="font-medium text-green-800 mb-2">Share Link Created!</h5>
                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    value={shareUrl}
                    readOnly
                    className="flex-1 px-3 py-2 bg-white border border-green-300 rounded text-sm"
                  />
                  <Button
                    size="sm"
                    onClick={() => {
                      navigator.clipboard.writeText(shareUrl);
                      toast({ title: "Copied!", description: "Link copied to clipboard." });
                    }}
                  >
                    Copy
                  </Button>
                </div>
                <p className="text-sm text-green-700 mt-2">
                  Anyone with this link can listen to your recording and view the transcription.
                </p>
              </div>
            )}
          </div>
        )}

        <div className="text-sm text-slate-500 text-center">
          <p>Click "Start Recording" to begin. Your recording will be automatically uploaded to cloud storage when you stop recording.</p>
        </div>
      </CardContent>
    </Card>
  );
}