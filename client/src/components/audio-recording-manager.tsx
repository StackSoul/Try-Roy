import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Mic, Square, Play, Pause, Download, Share2, Trash2, FileText, Clock, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";
import { format } from "date-fns";

interface AudioRecording {
  id: number;
  filename: string;
  filePath: string;
  duration: number;
  fileSize: number;
  transcriptionId: number | null;
  shareToken: string | null;
  isPublic: boolean;
  createdAt: string;
}

interface AudioRecordingManagerProps {
  onTranscriptionComplete: (result: any) => void;
  onProcessingStateChange: (isProcessing: boolean) => void;
}

export default function AudioRecordingManager({ onTranscriptionComplete, onProcessingStateChange }: AudioRecordingManagerProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [isPlaying, setIsPlaying] = useState<number | null>(null);
  const [recordingTime, setRecordingTime] = useState(0);
  const [currentAudioBlob, setCurrentAudioBlob] = useState<Blob | null>(null);
  const [currentAudioUrl, setCurrentAudioUrl] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioRefs = useRef<{ [key: number]: HTMLAudioElement }>({});
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const { toast } = useToast();

  // Fetch user's audio recordings
  const { data: recordingsData, isLoading } = useQuery({
    queryKey: ["/api/audio-recordings"],
    refetchInterval: 5000, // Refresh every 5 seconds to show new recordings
  });

  const recordings = (recordingsData as { recordings: AudioRecording[] })?.recordings || [];

  // Save recording mutation
  const saveRecordingMutation = useMutation({
    mutationFn: async (data: { audioData: string; filename: string; duration: number; fileSize: number }) => {
      const response = await fetch("/api/audio-recordings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Failed to save recording');
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Recording saved!",
        description: "Your audio recording has been saved successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/audio-recordings"] });
      // Reset current recording state
      setCurrentAudioBlob(null);
      setCurrentAudioUrl(null);
      setRecordingTime(0);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to save recording.",
        variant: "destructive",
      });
    },
  });

  // Delete recording mutation
  const deleteRecordingMutation = useMutation({
    mutationFn: async (recordingId: number) => {
      const response = await fetch(`/api/audio-recordings/${recordingId}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error('Failed to delete recording');
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Recording deleted",
        description: "The recording has been permanently deleted.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/audio-recordings"] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete recording.",
        variant: "destructive",
      });
    },
  });

  // Generate share link mutation
  const shareRecordingMutation = useMutation({
    mutationFn: async (recordingId: number) => {
      const response = await fetch(`/api/audio-recordings/${recordingId}/share`, {
        method: "POST",
      });
      if (!response.ok) throw new Error('Failed to generate share link');
      return response.json();
    },
    onSuccess: (data: { shareUrl: string }) => {
      navigator.clipboard.writeText(data.shareUrl);
      toast({
        title: "Share link created!",
        description: "Link copied to clipboard. Anyone with this link can listen to your recording.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/audio-recordings"] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to generate share link.",
        variant: "destructive",
      });
    },
  });

  // Transcribe recording mutation
  const transcribeRecordingMutation = useMutation({
    mutationFn: async (recordingId: number) => {
      const response = await fetch(`/api/audio-recordings/${recordingId}/transcribe`, {
        method: "POST",
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to transcribe recording');
      }
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Transcription started!",
        description: "Your recording is being transcribed. This will use your monthly credits.",
      });
      onTranscriptionComplete(data.transcription);
      queryClient.invalidateQueries({ queryKey: ["/api/audio-recordings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/user/transcriptions"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Transcription failed",
        description: error.message,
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
        setCurrentAudioBlob(blob);
        const url = URL.createObjectURL(blob);
        setCurrentAudioUrl(url);
        
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start(1000);
      setIsRecording(true);
      setRecordingTime(0);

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
    }
  };

  const cancelRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      // Stop recording without saving
      setIsRecording(false);
      setRecordingTime(0);
      setCurrentAudioBlob(null);
      setCurrentAudioUrl(null);
      
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }

      // Clear recorded data
      chunksRef.current = [];
      
      // Override the onstop handler to prevent saving
      if (mediaRecorderRef.current.state === 'recording' || mediaRecorderRef.current.state === 'paused') {
        mediaRecorderRef.current.onstop = () => {
          // Do nothing - cancelled recording should not save
        };
        mediaRecorderRef.current.stop();
      }

      toast({
        title: "Recording cancelled",
        description: "Your recording has been cancelled and not saved.",
      });
    }
  };

  const saveCurrentRecording = async () => {
    if (!currentAudioBlob) return;

    try {
      const reader = new FileReader();
      reader.onload = async () => {
        const audioData = reader.result as string;
        const filename = `recording_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}`;
        
        await saveRecordingMutation.mutateAsync({
          audioData,
          filename,
          duration: recordingTime,
          fileSize: currentAudioBlob!.size
        });
      };
      
      reader.readAsDataURL(currentAudioBlob);
    } catch (error) {
      console.error('Error saving recording:', error);
    }
  };

  const playRecording = (recordingId: number, audioUrl: string) => {
    const audio = audioRefs.current[recordingId];
    if (!audio) {
      const newAudio = new Audio(`/recordings/${audioUrl.split('/').pop()}`);
      audioRefs.current[recordingId] = newAudio;
      newAudio.onended = () => setIsPlaying(null);
      newAudio.onpause = () => setIsPlaying(null);
    }

    const audioElement = audioRefs.current[recordingId];
    
    if (isPlaying === recordingId) {
      audioElement.pause();
      setIsPlaying(null);
    } else {
      // Pause any currently playing audio
      Object.values(audioRefs.current).forEach(audio => audio.pause());
      audioElement.play();
      setIsPlaying(recordingId);
    }
  };

  const downloadRecording = (recording: AudioRecording) => {
    const link = document.createElement('a');
    link.href = `/recordings/${recording.filename}`;
    link.download = recording.filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatFileSize = (bytes: number) => {
    const mb = bytes / (1024 * 1024);
    return `${mb.toFixed(2)} MB`;
  };

  return (
    <div className="space-y-6">
      {/* Recording Controls */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Mic className="h-5 w-5" />
            <span>Record New Audio</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-center">
            <div className="text-3xl font-mono font-bold text-slate-900 mb-2">
              {formatTime(recordingTime)}
            </div>
            {isRecording && (
              <Badge variant="destructive" className="animate-pulse mb-4">
                Recording...
              </Badge>
            )}
            
            <div className="flex justify-center space-x-4 mb-4">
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
                <div className="flex space-x-4">
                  <Button
                    onClick={stopRecording}
                    variant="outline"
                    size="lg"
                  >
                    <Square className="h-5 w-5 mr-2" />
                    Stop Recording
                  </Button>
                  <Button
                    onClick={cancelRecording}
                    variant="destructive"
                    size="lg"
                  >
                    Cancel
                  </Button>
                </div>
              )}
            </div>

            {currentAudioUrl && (
              <div className="border-t pt-4 space-y-4">
                <h4 className="font-medium">Current Recording Preview</h4>
                <audio
                  src={currentAudioUrl}
                  controls
                  className="w-full max-w-md mx-auto"
                />
                <Button
                  onClick={saveCurrentRecording}
                  disabled={saveRecordingMutation.isPending}
                  className="w-full max-w-md"
                >
                  Save Recording
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Saved Recordings List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Your Audio Recordings</span>
            <Badge variant="secondary">{recordings.length} recordings</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="animate-pulse border rounded-lg p-4">
                  <div className="h-4 bg-slate-200 rounded w-3/4 mb-2"></div>
                  <div className="h-3 bg-slate-200 rounded w-1/2"></div>
                </div>
              ))}
            </div>
          ) : recordings.length === 0 ? (
            <div className="text-center py-8">
              <Mic className="h-12 w-12 text-slate-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-slate-900 mb-2">No recordings yet</h3>
              <p className="text-slate-500">Start recording to create your first audio file.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {recordings.map((recording: AudioRecording) => (
                <div key={recording.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <h4 className="font-medium text-slate-900">{recording.filename}</h4>
                      <div className="flex items-center space-x-4 text-sm text-slate-500 mt-1">
                        <div className="flex items-center space-x-1">
                          <Clock className="h-4 w-4" />
                          <span>{formatTime(recording.duration)}</span>
                        </div>
                        <span>{formatFileSize(recording.fileSize)}</span>
                        <span>{format(new Date(recording.createdAt), "MMM d, yyyy")}</span>
                        {recording.transcriptionId && (
                          <Badge variant="outline" className="text-xs">
                            Transcribed
                          </Badge>
                        )}
                        {recording.shareToken && (
                          <Badge variant="outline" className="text-xs text-green-600">
                            Shared
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2 mb-4">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => playRecording(recording.id, recording.filePath)}
                    >
                      {isPlaying === recording.id ? (
                        <Pause className="h-4 w-4" />
                      ) : (
                        <Play className="h-4 w-4" />
                      )}
                    </Button>
                    <audio
                      ref={(el) => {
                        if (el) audioRefs.current[recording.id] = el;
                      }}
                      src={`/recordings/${recording.filename}`}
                      className="flex-1 h-8"
                      controls
                    />
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => downloadRecording(recording)}
                    >
                      <Download className="h-4 w-4 mr-1" />
                      Download
                    </Button>
                    
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => shareRecordingMutation.mutate(recording.id)}
                      disabled={shareRecordingMutation.isPending}
                    >
                      <Share2 className="h-4 w-4 mr-1" />
                      {recording.shareToken ? 'Copy Link' : 'Share'}
                    </Button>

                    {!recording.transcriptionId && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => transcribeRecordingMutation.mutate(recording.id)}
                        disabled={transcribeRecordingMutation.isPending}
                        className="text-blue-600 border-blue-200 hover:bg-blue-50"
                      >
                        <FileText className="h-4 w-4 mr-1" />
                        Transcribe
                      </Button>
                    )}

                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-red-600 border-red-200 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4 mr-1" />
                          Delete
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete Recording</AlertDialogTitle>
                          <AlertDialogDescription>
                            Are you sure you want to delete "{recording.filename}"? This action cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => deleteRecordingMutation.mutate(recording.id)}
                            className="bg-red-600 hover:bg-red-700"
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>

                  {recording.shareToken && (
                    <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-lg">
                      <div className="flex items-center space-x-2">
                        <Share2 className="h-4 w-4 text-green-600" />
                        <span className="text-sm text-green-800 font-medium">
                          Shareable link active
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="text-sm text-slate-500 text-center space-y-2">
        <div className="flex items-center justify-center space-x-2">
          <AlertCircle className="h-4 w-4" />
          <span>Transcribing recordings will use your monthly credits</span>
        </div>
        <p>All recordings are automatically saved and can be shared with others via secure links.</p>
      </div>
    </div>
  );
}