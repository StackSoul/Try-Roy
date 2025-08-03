import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Mic, Square, Play, Pause, Download, Trash2, Clock, Volume2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";
import { format } from "date-fns";

interface SavedRecording {
  id: string;
  filename: string;
  duration: number;
  size: number;
  url: string;
  blob: Blob;
  createdAt: Date;
}

interface SimpleAudioRecorderProps {
  onTranscriptionComplete: (result: any) => void;
  onProcessingStateChange: (isProcessing: boolean) => void;
}

export default function SimpleAudioRecorder({ onTranscriptionComplete, onProcessingStateChange }: SimpleAudioRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [isPlaying, setIsPlaying] = useState<string | null>(null);
  const [recordingTime, setRecordingTime] = useState(0);
  const [savedRecordings, setSavedRecordings] = useState<SavedRecording[]>([]);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioElementsRef = useRef<{ [key: string]: HTMLAudioElement }>({});
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const { toast } = useToast();

  // 60-minute recording limit (3600 seconds)
  const MAX_RECORDING_TIME = 3600;

  // Note: Recordings are session-based and will be lost on page refresh
  // This is intentional to avoid blob storage complexity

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
        saveRecording(blob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start(1000);
      setIsRecording(true);
      setRecordingTime(0);

      intervalRef.current = setInterval(() => {
        setRecordingTime(prev => {
          const newTime = prev + 1;
          // Auto-stop recording at 60 minutes
          if (newTime >= MAX_RECORDING_TIME) {
            stopRecording();
            toast({
              title: "Recording stopped automatically",
              description: "Maximum recording time of 60 minutes reached. You can start another recording now.",
              variant: "default",
            });
            return MAX_RECORDING_TIME;
          }
          return newTime;
        });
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

  const saveRecording = (blob: Blob) => {
    const url = URL.createObjectURL(blob);
    const id = Date.now().toString();
    const filename = `Recording_${format(new Date(), 'yyyy-MM-dd_HH-mm-ss')}.webm`;
    
    const newRecording: SavedRecording = {
      id,
      filename,
      duration: recordingTime,
      size: blob.size,
      url,
      blob,
      createdAt: new Date()
    };

    setSavedRecordings(prev => [newRecording, ...prev]);
    
    toast({
      title: "Recording saved!",
      description: `${filename} has been saved to your recordings.`,
    });

    setRecordingTime(0);
  };

  const playRecording = (recording: SavedRecording) => {
    const audio = audioElementsRef.current[recording.id];
    if (!audio) {
      const newAudio = new Audio(recording.url);
      audioElementsRef.current[recording.id] = newAudio;
      newAudio.onended = () => setIsPlaying(null);
      newAudio.onpause = () => setIsPlaying(null);
    }

    const audioElement = audioElementsRef.current[recording.id];
    
    if (isPlaying === recording.id) {
      audioElement.pause();
      setIsPlaying(null);
    } else {
      // Pause any currently playing audio
      Object.values(audioElementsRef.current).forEach(audio => audio.pause());
      audioElement.play();
      setIsPlaying(recording.id);
    }
  };

  const downloadRecording = (recording: SavedRecording) => {
    const link = document.createElement('a');
    link.href = recording.url;
    link.download = recording.filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    toast({
      title: "Download started",
      description: `${recording.filename} is being downloaded.`,
    });
  };





  const deleteRecording = (recordingId: string) => {
    const recording = savedRecordings.find(r => r.id === recordingId);
    if (!recording) return;

    // Revoke the blob URL to free memory
    URL.revokeObjectURL(recording.url);
    
    // Remove from audio elements
    if (audioElementsRef.current[recordingId]) {
      audioElementsRef.current[recordingId].pause();
      delete audioElementsRef.current[recordingId];
    }

    // Remove from saved recordings
    setSavedRecordings(prev => prev.filter(r => r.id !== recordingId));

    toast({
      title: "Recording deleted",
      description: `${recording.filename} has been permanently deleted.`,
    });
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatTimeLimit = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    return `${mins} minutes`;
  };

  const getRemainingTime = () => {
    return MAX_RECORDING_TIME - recordingTime;
  };

  const getTimeProgress = () => {
    return (recordingTime / MAX_RECORDING_TIME) * 100;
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
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Mic className="h-5 w-5" />
              <span>Audio Recorder</span>
            </div>
            <Badge variant="outline" className="text-xs">
              Max: 60 minutes per recording
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Recording Limit Guidance */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm">
            <div className="flex items-start space-x-2">
              <AlertCircle className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
              <div className="text-blue-700">
                <p className="font-medium">Recording Limit: 60 minutes per session</p>
                <p className="text-blue-600 mt-1">After completing a 60-minute recording, you can start another recording immediately.</p>
              </div>
            </div>
          </div>

          <div className="text-center">
            <div className="text-4xl font-mono font-bold text-slate-900 mb-2">
              {formatTime(recordingTime)}
            </div>
            
            {isRecording && (
              <>
                <div className="flex items-center justify-center space-x-2 mb-3">
                  <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
                  <Badge variant="destructive" className="animate-pulse">
                    Recording...
                  </Badge>
                </div>
                
                {/* Progress Bar */}
                <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
                  <div 
                    className="bg-red-500 h-2 rounded-full transition-all duration-1000"
                    style={{ width: `${getTimeProgress()}%` }}
                  ></div>
                </div>
                
                <div className="text-sm text-gray-600 mb-3">
                  {getRemainingTime() > 300 ? (
                    <span>Time remaining: {formatTime(getRemainingTime())}</span>
                  ) : getRemainingTime() > 60 ? (
                    <span className="text-orange-600 font-medium">
                      ⚠️ Less than 5 minutes remaining: {formatTime(getRemainingTime())}
                    </span>
                  ) : (
                    <span className="text-red-600 font-bold animate-pulse">
                      🚨 Recording will stop in: {getRemainingTime()} seconds
                    </span>
                  )}
                </div>
              </>
            )}
            
            <div className="flex justify-center space-x-4">
              {!isRecording ? (
                <Button
                  onClick={startRecording}
                  className="bg-red-500 hover:bg-red-600 text-white px-8 py-3"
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
                  className="px-8 py-3"
                >
                  <Square className="h-5 w-5 mr-2" />
                  Stop & Save
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Saved Recordings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Volume2 className="h-5 w-5" />
              <span>Your Recordings</span>
            </div>
            <Badge variant="secondary">{savedRecordings.length}</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {savedRecordings.length === 0 ? (
            <div className="text-center py-8">
              <Mic className="h-12 w-12 text-slate-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-slate-900 mb-2">No recordings yet</h3>
              <p className="text-slate-500">Start recording to create your first audio file.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {savedRecordings.map((recording) => (
                <div key={recording.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <h4 className="font-medium text-slate-900">{recording.filename}</h4>
                      <div className="flex items-center space-x-4 text-sm text-slate-500 mt-1">
                        <div className="flex items-center space-x-1">
                          <Clock className="h-4 w-4" />
                          <span>{formatTime(recording.duration)}</span>
                        </div>
                        <span>{formatFileSize(recording.size)}</span>
                        <span>{format(recording.createdAt, "MMM d, yyyy 'at' h:mm a")}</span>


                      </div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2 mb-4">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => playRecording(recording)}
                    >
                      {isPlaying === recording.id ? (
                        <Pause className="h-4 w-4" />
                      ) : (
                        <Play className="h-4 w-4" />
                      )}
                    </Button>
                    <div className="flex-1 bg-slate-100 rounded-full h-2 relative">
                      <div className="bg-blue-500 h-2 rounded-full" style={{ width: '0%' }}></div>
                    </div>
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
                            onClick={() => deleteRecording(recording.id)}
                            className="bg-red-600 hover:bg-red-700"
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>


                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="text-sm text-slate-500 text-center space-y-2">
        <div className="flex items-center justify-center space-x-2">
          <AlertCircle className="h-4 w-4" />
          <span>Recordings are saved for this session only</span>
        </div>
        <p>Download recordings for permanent storage.</p>

      </div>
    </div>
  );
}