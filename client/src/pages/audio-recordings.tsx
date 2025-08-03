import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation, useRoute } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Mic,
  MicOff,
  Play,
  Pause,
  Download,
  MoreVertical,
  Trash2,
  Edit2,
  FileText,
  File,
  FileDown,
  FolderOpen,
  ArrowLeft,
  Search,
  AlertCircle,
} from "lucide-react";
import jsPDF from "jspdf";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
// import { AudioRecording } from "@shared/schema";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import Header from "@/components/header";
import Footer from "@/components/footer";
import FolderManager from "@/components/folder-manager";
import FolderContents from "@/components/folder-contents";
import MoveToFolder from "@/components/move-to-folder";

interface AudioRecording {
  id: number;
  filename: string;
  s3Url: string;
  s3AudioUrl: string;
  s3Key: string;
  duration: number;
  fileSize: number;
  transcriptionId: number | null;
  shareToken: string | null;
  isPublic: boolean;
  createdAt: string;
  folderId?: number | null;
}

interface Folder {
  id: number;
  userId: number;
  name: string;
  createdAt: string;
}

export default function AudioRecordings() {
  const [, navigate] = useLocation();
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isPlaying, setIsPlaying] = useState<number | null>(null);
  const [recordingTime, setRecordingTime] = useState(0);
  const [pausedDuration, setPausedDuration] = useState(0);

  // Add missing refs that are used in the recording functions but not declared
  const recordingStartTimeRef = useRef<number | null>(null);
  const pausedDurationRef = useRef<number>(0);

  // 60-minute recording limit (3600 seconds)
  const MAX_RECORDING_TIME = 3600;

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedRecording, setSelectedRecording] =
    useState<AudioRecording | null>(null);
  const [renamingRecording, setRenamingRecording] = useState<number | null>(
    null,
  );
  const [newFilename, setNewFilename] = useState("");
  const [expandedRecording, setExpandedRecording] = useState<number | null>(
    null,
  );
  const [transcriptionResults, setTranscriptionResults] = useState<{
    [key: number]: any;
  }>({});
  const [, setLocation] = useLocation();

  // Move to folder state
  const [moveToFolderOpen, setMoveToFolderOpen] = useState(false);
  const [selectedRecordingForMove, setSelectedRecordingForMove] =
    useState<AudioRecording | null>(null);

  // Folder view state
  const [selectedFolder, setSelectedFolder] = useState<Folder | null>(null);

  // Search state
  const [searchQuery, setSearchQuery] = useState("");

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const audioElementsRef = useRef<{ [key: number]: HTMLAudioElement }>({});
  const recordedChunksRef = useRef<BlobPart[]>([]);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch user recordings from AWS S3
  const { data: recordingsData, isLoading } = useQuery<{recordings: AudioRecording[]}>({
    queryKey: ["/api/aws-s3/audio-recordings"],
    queryFn: () => apiRequest("/api/aws-s3/audio-recordings"),
  });
  
  const recordings: AudioRecording[] = recordingsData?.recordings || [];

  // Filter recordings based on search query
  const filteredRecordings = recordings.filter((recording) =>
    recording.filename.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Delete recording mutation
  const deleteMutation = useMutation({
    mutationFn: async (recordingId: number) => {
      return await apiRequest(`/api/aws-s3/audio-recordings/${recordingId}`, {
        method: "DELETE",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/aws-s3/audio-recordings"] });
      toast({
        title: "Success",
        description: "Recording deleted successfully",
      });
      setDeleteDialogOpen(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: "Failed to delete recording",
        variant: "destructive",
      });
    },
  });

  // Rename recording mutation
  const renameMutation = useMutation({
    mutationFn: async ({
      recordingId,
      filename,
    }: {
      recordingId: number;
      filename: string;
    }) => {
      return await apiRequest(`/api/aws-s3/audio-recordings/${recordingId}`, {
        method: "PATCH",
        body: JSON.stringify({ filename }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/aws-s3/audio-recordings"] });
      queryClient.invalidateQueries({
        queryKey: ["/api/transcriptions/recordings"],
      });
      queryClient.invalidateQueries({ queryKey: ["/api/user/transcriptions"] });
      setRenamingRecording(null);
      setNewFilename("");
      toast({
        title: "Success",
        description: "Recording renamed successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: "Failed to rename recording",
        variant: "destructive",
      });
    },
  });

  // Transcribe recording mutation
  const transcribeMutation = useMutation({
    mutationFn: async (recordingId: number) => {
      const data = await apiRequest(
        `/api/aws-s3/audio-recordings/${recordingId}/transcribe`,
        {
          method: "POST",
        },
      );
      return { recordingId, transcription: data };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/aws-s3/audio-recordings"] });

      toast({
        title: "Success",
        description: "Recording transcribed successfully",
      });
      
      // Navigate to transcription details
      const transcriptionId = data.transcription.transcription?.id;
      if (transcriptionId) {
        navigate(`/transcription/${transcriptionId}`);
      }
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: "Failed to transcribe recording",
        variant: "destructive",
      });
    },
  });

  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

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
      streamRef.current = stream;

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

      recordedChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          recordedChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        // Calculate final duration before creating blob
        const finalDuration = recordingStartTimeRef.current 
          ? Math.floor((Date.now() - recordingStartTimeRef.current + pausedDurationRef.current) / 1000)
          : recordingTime;
        
        console.log(`[Recording] Final duration: startTime=${recordingStartTimeRef.current}, elapsed=${finalDuration}s, recordingTime=${recordingTime}s`);
        
        const blob = new Blob(recordedChunksRef.current, {
          type: "audio/webm",
        });
        await saveRecording(blob, finalDuration);
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);
      setPausedDuration(0);
      recordingStartTimeRef.current = Date.now();
      pausedDurationRef.current = 0;

      intervalRef.current = setInterval(() => {
        if (recordingStartTimeRef.current) {
          const now = Date.now();
          const elapsed = Math.floor(
            (now - recordingStartTimeRef.current - pausedDurationRef.current) /
              1000,
          );
          const currentTime = Math.max(0, elapsed);
          
          // Auto-stop recording at 60 minutes
          if (currentTime >= MAX_RECORDING_TIME) {
            stopRecording();
            toast({
              title: "Recording stopped automatically",
              description: "Maximum recording time of 60 minutes reached. You can start another recording now.",
              variant: "default",
            });
            return;
          }
          
          setRecordingTime(currentTime);
        }
      }, 100); // Update more frequently for better accuracy
    } catch (error) {
      console.error("Recording error:", error);
      const errorMessage = error instanceof Error ? error.message : "Unknown error occurred";
      toast({
        title: "Recording failed",
        description: `Failed to access microphone: ${errorMessage}`,
        variant: "destructive",
      });
    }
  };

  const pauseRecording = () => {
    if (mediaRecorderRef.current && isRecording && !isPaused) {
      mediaRecorderRef.current.pause();
      setIsPaused(true);

      // Record when we paused for accurate duration calculation
      if (recordingStartTimeRef.current) {
        const elapsedSincePause = Date.now() - recordingStartTimeRef.current;
        pausedDurationRef.current += elapsedSincePause;
        setPausedDuration(pausedDurationRef.current);
      }

      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    }
  };

  const resumeRecording = () => {
    if (mediaRecorderRef.current && isRecording && isPaused) {
      mediaRecorderRef.current.resume();
      setIsPaused(false);

      // Reset start time for the new recording segment
      recordingStartTimeRef.current = Date.now();

      intervalRef.current = setInterval(() => {
        if (recordingStartTimeRef.current) {
          const now = Date.now();
          const currentSegmentElapsed = now - recordingStartTimeRef.current;
          const totalElapsed = Math.floor(
            (pausedDurationRef.current + currentSegmentElapsed) / 1000,
          );
          const currentTime = Math.max(0, totalElapsed);
          
          // Auto-stop recording at 60 minutes
          if (currentTime >= MAX_RECORDING_TIME) {
            stopRecording();
            toast({
              title: "Recording stopped automatically",
              description: "Maximum recording time of 60 minutes reached. You can start another recording now.",
              variant: "default",
            });
            return;
          }
          
          setRecordingTime(currentTime);
        }
      }, 100);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current) {
      // Calculate final accurate duration
      if (recordingStartTimeRef.current) {
        const currentSegmentElapsed =
          Date.now() - recordingStartTimeRef.current;
        const totalDuration = Math.floor(
          (pausedDurationRef.current + currentSegmentElapsed) / 1000,
        );
        setRecordingTime(Math.max(1, totalDuration)); // Ensure at least 1 second
      }

      mediaRecorderRef.current.stop();
      setIsRecording(false);
      setIsPaused(false);

      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }

      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }

      // Reset timing state
      recordingStartTimeRef.current = null;
      pausedDurationRef.current = 0;
      setPausedDuration(0);
    }
  };

  const cancelRecording = () => {
    if (mediaRecorderRef.current) {
      // Stop recording without saving
      setIsRecording(false);
      setIsPaused(false);
      setRecordingTime(0);

      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }

      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }

      // Clear recorded data
      recordedChunksRef.current = [];

      // Reset timing state
      recordingStartTimeRef.current = null;
      pausedDurationRef.current = 0;
      setPausedDuration(0);

      // Override the onstop handler to prevent saving
      if (
        mediaRecorderRef.current.state === "recording" ||
        mediaRecorderRef.current.state === "paused"
      ) {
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

  // Function to get actual audio duration from blob
  const getActualAudioDuration = (blob: Blob, calculatedDuration: number): Promise<number> => {
    return new Promise((resolve) => {
      const audio = new Audio();
      const url = URL.createObjectURL(blob);
      
      const cleanup = () => {
        URL.revokeObjectURL(url);
      };
      
      audio.addEventListener('loadedmetadata', () => {
        cleanup();
        const duration = audio.duration;
        if (isFinite(duration) && duration > 0) {
          const roundedDuration = Math.round(duration);
          console.log(`[Duration] Actual audio duration from blob: ${roundedDuration}s`);
          resolve(Math.max(1, roundedDuration));
        } else {
          console.warn(`[Duration] Invalid duration from blob: ${duration}, using timer fallback`);
          resolve(Math.max(1, calculatedDuration || recordingTime || 1));
        }
      });
      
      audio.addEventListener('error', (e) => {
        cleanup();
        console.warn('[Duration] Failed to load audio metadata, using timer fallback:', e);
        resolve(Math.max(1, calculatedDuration || recordingTime || 1));
      });
      
      // Add timeout to prevent hanging
      setTimeout(() => {
        cleanup();
        console.warn('[Duration] Timeout loading audio metadata, using timer fallback');
        resolve(Math.max(1, calculatedDuration || recordingTime || 1));
      }, 5000);
      
      audio.src = url;
      audio.load();
    });
  };

  const saveRecording = async (blob: Blob, calculatedDuration?: number) => {
    try {
      toast({
        title: "Uploading to cloud...",
        description: "Your recording is being automatically saved to cloud storage.",
      });

      // Step 1: Get actual audio duration from the blob
      console.log('Extracting actual audio duration from recorded blob...');
      const actualDuration = await getActualAudioDuration(blob, calculatedDuration || 0);

      // Step 2: Upload to AWS S3 using presigned URL
      console.log('Starting AWS S3 upload for audio recording...');
      
      const timestamp = Math.round(Date.now() / 1000);
      const filename = `recording_${timestamp}.webm`;
      
      // Get presigned URL from server  
      const configResponse = await fetch('/api/aws-s3/audio-upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filename,
          contentType: 'audio/webm'
        })
      });
      
      if (!configResponse.ok) {
        throw new Error(`Failed to get AWS S3 upload configuration: ${configResponse.status}`);
      }
      
      const { uploadUrl, s3Url, s3Key } = await configResponse.json();
      console.log('AWS S3 presigned URL received for audio recording');
      
      // Upload directly to S3
      const s3Response = await fetch(uploadUrl, {
        method: 'PUT',
        body: blob,
        headers: {
          'Content-Type': 'audio/webm'
        }
      });
      
      console.log('AWS S3 response status:', s3Response.status);
      
      if (!s3Response.ok) {
        const errorText = await s3Response.text();
        console.error('AWS S3 upload failed:', errorText);
        throw new Error(`AWS S3 upload failed: ${errorText}`);
      }
      
      console.log('AWS S3 upload successful:', s3Url);

      // Step 3: Save to database with actual duration
      console.log('Starting database save...');
      console.log(`Recording duration: actual=${actualDuration}s, timer=${calculatedDuration}s, final=${actualDuration}s`);
      
      const response = await apiRequest("/api/aws-s3/audio-recordings/upload", {
        method: "POST",
        body: JSON.stringify({
          s3Url,
          s3AudioUrl: s3Url,
          s3Key,
          filename: `Recording ${new Date().toLocaleDateString()}`,
          duration: actualDuration, // Use actual duration from audio blob
          fileSize: blob.size || 0
        }),
        headers: { "Content-Type": "application/json" }
      });
      
      console.log('Database save successful:', response);

      queryClient.invalidateQueries({ queryKey: ["/api/aws-s3/audio-recordings"] });
      toast({
        title: "Recording saved to cloud!",
        description: "Your recording has been automatically uploaded and saved.",
      });

      setRecordingTime(0);
    } catch (error) {
      console.error("Save recording error details:", error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      const errorStack = error instanceof Error ? error.stack : 'No stack available';
      console.error("Error message:", errorMessage);
      console.error("Error stack:", errorStack);
      toast({
        title: "Upload failed",
        description: `Failed to upload recording: ${errorMessage}`,
        variant: "destructive",
      });
    }
  };

  const playRecording = async (recording: AudioRecording) => {
    try {
      if (isPlaying === recording.id) {
        // Pause current playback
        const audio = audioElementsRef.current[recording.id];
        if (audio) {
          audio.pause();
        }
        setIsPlaying(null);
        return;
      }

      // Stop any currently playing audio
      Object.values(audioElementsRef.current).forEach((audio) => {
        if (!audio.paused) {
          audio.pause();
          audio.currentTime = 0;
        }
      });

      // Create or get audio element
      if (!audioElementsRef.current[recording.id]) {
        const audio = new Audio();
        audio.preload = "metadata";

        audio.addEventListener("ended", () => setIsPlaying(null));
        audio.addEventListener("error", (e) => {
          console.error("Audio playback error:", e);
          toast({
            title: "Playback Error",
            description: "Could not play the audio file",
            variant: "destructive",
          });
          setIsPlaying(null);
        });

        audioElementsRef.current[recording.id] = audio;
      }

      const audio = audioElementsRef.current[recording.id];
      const audioUrl = recording.s3AudioUrl;

      // Set source if not already set
      if (audio.src !== audioUrl) {
        audio.src = audioUrl;
      }

      setIsPlaying(recording.id);

      // Play with proper error handling
      try {
        await audio.play();
      } catch (playError) {
        console.error("Play failed:", playError);
        setIsPlaying(null);
        toast({
          title: "Playback Error",
          description: "Audio playback was interrupted",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Playback error:", error);
      setIsPlaying(null);
    }
  };

  const downloadRecording = (recording: AudioRecording) => {
    const link = document.createElement("a");
    link.href = recording.s3Url;
    link.download = recording.filename;
    link.target = "_blank"; // Open in new tab for S3 URLs
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Download transcript in different formats
  const downloadTranscriptTXT = async (recording: AudioRecording) => {
    if (!recording.transcriptionId && !transcriptionResults[recording.id]) {
      toast({
        title: "No transcript available",
        description: "Please transcribe the recording first",
        variant: "destructive",
      });
      return;
    }

    try {
      const transcriptionText =
        transcriptionResults[recording.id]?.originalText;
      if (transcriptionText) {
        const blob = new Blob([transcriptionText], { type: "text/plain" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `${recording.filename.replace(".webm", "")}_transcript.txt`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to download transcript",
        variant: "destructive",
      });
    }
  };

  const downloadTranscriptPDF = async (recording: AudioRecording) => {
    if (!recording.transcriptionId && !transcriptionResults[recording.id]) {
      toast({
        title: "No transcript available",
        description: "Please transcribe the recording first",
        variant: "destructive",
      });
      return;
    }

    try {
      const transcriptionText =
        transcriptionResults[recording.id]?.originalText;
      if (transcriptionText) {
        const pdf = new jsPDF();
        const pageWidth = pdf.internal.pageSize.getWidth();
        const margin = 20;
        const maxWidth = pageWidth - 2 * margin;

        // Add title
        pdf.setFontSize(16);
        pdf.text(
          `Transcript: ${recording.filename.replace(".webm", "")}`,
          margin,
          30,
        );

        // Add metadata
        pdf.setFontSize(10);
        const date = new Date(recording.createdAt).toLocaleDateString();
        pdf.text(`Created: ${date}`, margin, 45);
        pdf.text(
          `Duration: ${formatTime(Math.round(recording.duration))}`,
          margin,
          55,
        );

        // Add transcript content
        pdf.setFontSize(12);
        const splitText = pdf.splitTextToSize(transcriptionText, maxWidth);
        pdf.text(splitText, margin, 75);

        pdf.save(`${recording.filename.replace(".webm", "")}_transcript.pdf`);
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to download PDF",
        variant: "destructive",
      });
    }
  };

  const downloadTranscriptDOCX = async (recording: AudioRecording) => {
    if (!recording.transcriptionId && !transcriptionResults[recording.id]) {
      toast({
        title: "No transcript available",
        description: "Please transcribe the recording first",
        variant: "destructive",
      });
      return;
    }

    try {
      const transcriptionText =
        transcriptionResults[recording.id]?.originalText;
      if (transcriptionText) {
        // Create a simple Word document content
        const date = new Date(recording.createdAt).toLocaleDateString();
        const duration = formatTime(Math.round(recording.duration));

        const docContent = `Transcript: ${recording.filename.replace(".webm", "")}
Created: ${date}
Duration: ${duration}

${transcriptionText}`;

        const blob = new Blob([docContent], {
          type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `${recording.filename.replace(".webm", "")}_transcript.docx`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to download Word document",
        variant: "destructive",
      });
    }
  };

  const openTranscript = (recording: AudioRecording) => {
    if (recording.transcriptionId) {
      setLocation(
        `/transcription/${recording.transcriptionId}?source=audio-recordings`,
      );
    } else if (transcriptionResults[recording.id]) {
      // For recordings that were transcribed in this session but don't have a saved transcription yet
      toast({
        title: "Transcript not saved",
        description: "This transcript is only available in this session",
        variant: "destructive",
      });
    } else {
      toast({
        title: "No transcript available",
        description: "Please transcribe the recording first",
        variant: "destructive",
      });
    }
  };

  const handleDelete = (recording: AudioRecording) => {
    setSelectedRecording(recording);
    setDeleteDialogOpen(true);
  };

  const handleRename = (recording: AudioRecording) => {
    setRenamingRecording(recording.id);
    setNewFilename(recording.filename.replace(".webm", ""));
  };

  const confirmRename = (recordingId: number) => {
    if (newFilename.trim()) {
      renameMutation.mutate({
        recordingId,
        filename: newFilename.trim() + ".webm",
      });
    }
  };

  const handleTranscribe = (recording: AudioRecording) => {
    transcribeMutation.mutate(recording.id);
  };

  const handleRecordingClick = (recording: AudioRecording) => {
    // Navigate to transcription detail page with source parameter
    if (recording.transcriptionId || transcriptionResults[recording.id]) {
      const transcriptionId =
        recording.transcriptionId || transcriptionResults[recording.id]?.id;
      if (transcriptionId) {
        setLocation(
          `/transcription/${transcriptionId}?source=audio-recordings`,
        );
      }
    } else {
      // If not transcribed yet, start transcription
      handleTranscribe(recording);
    }
  };

  const handleMoveToFolder = (recording: AudioRecording) => {
    setSelectedRecordingForMove(recording);
    setMoveToFolderOpen(true);
  };

  const formatTime = (seconds: number) => {
    const totalSeconds = Math.round(seconds);
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50">
      <Header />
      <div className="py-8">
        <div className="container mx-auto px-4 max-w-6xl">
          {/* Back Navigation */}
          <div className="mb-6">
            <Button
              variant="ghost"
              className="text-slate-600 hover:text-slate-900"
              onClick={() => setLocation("/")}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Button>
          </div>

          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-slate-900 mb-4">
              Your Audio Recordings
            </h1>
            <p className="text-lg text-slate-600 max-w-2xl mx-auto">
              Record, manage, and transcribe your audio recordings with
              AI-powered features
            </p>
          </div>

          {/* Recording Section */}
          <Card className="mb-8">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Mic className="h-5 w-5" />
                  Record Audio
                </div>
                <Badge variant="outline" className="text-xs">
                  Max: 60 minutes per recording
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {/* Recording Limit Guidance */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm mb-4">
                <div className="flex items-start space-x-2">
                  <AlertCircle className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
                  <div className="text-blue-700">
                    <p className="font-medium">Recording Limit: 60 minutes per session</p>
                    <p className="text-blue-600 mt-1">After completing a 60-minute recording, you can start another recording immediately.</p>
                  </div>
                </div>
              </div>

              <div className="flex flex-col items-center space-y-4">
                <div className="text-2xl font-mono text-purple-600">
                  {formatTime(recordingTime)}
                </div>

                {isRecording && (
                  <>
                    {/* Progress Bar */}
                    <div className="w-full max-w-md bg-gray-200 rounded-full h-2 mb-2">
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

                <div className="flex gap-4">
                  {!isRecording ? (
                    <Button
                      onClick={startRecording}
                      className="bg-red-500 hover:bg-red-600 text-white px-8 py-3"
                    >
                      <Mic className="h-5 w-5 mr-2" />
                      Start Recording
                    </Button>
                  ) : (
                    <>
                      {!isPaused ? (
                        <Button
                          onClick={pauseRecording}
                          variant="outline"
                          className="px-6 py-3"
                        >
                          <Pause className="h-5 w-5 mr-2" />
                          Pause
                        </Button>
                      ) : (
                        <Button
                          onClick={resumeRecording}
                          className="bg-green-500 hover:bg-green-600 text-white px-6 py-3"
                        >
                          <Play className="h-5 w-5 mr-2" />
                          Resume
                        </Button>
                      )}

                      <Button
                        onClick={stopRecording}
                        variant="outline"
                        className="px-6 py-3"
                      >
                        <MicOff className="h-5 w-5 mr-2" />
                        Stop & Save
                      </Button>

                      <Button
                        onClick={cancelRecording}
                        variant="destructive"
                        className="px-6 py-3"
                      >
                        Cancel
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Folder Management */}
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>Folder Management</CardTitle>
            </CardHeader>
            <CardContent>
              {selectedFolder ? (
                <FolderContents
                  folderId={selectedFolder.id}
                  folderName={selectedFolder.name}
                  folderType="recordings"
                  onBack={() => setSelectedFolder(null)}
                />
              ) : (
                <FolderManager
                  folderType="recordings"
                  onFolderClick={setSelectedFolder}
                />
              )}
            </CardContent>
          </Card>

          {/* Recordings List */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Your Recordings - Click on Recording to Transcribe</span>
                <Badge variant="secondary">{filteredRecordings.length}</Badge>
              </CardTitle>
              <div className="flex items-center space-x-2 pt-4">
                <Search className="h-4 w-4 text-slate-400" />
                <Input
                  placeholder="Search recordings..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="max-w-sm"
                />
              </div>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="text-center py-8">
                  <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
                  <p className="mt-2 text-slate-600">Loading recordings...</p>
                </div>
              ) : recordings.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-slate-500">
                    No recordings yet. Start by recording your first audio!
                  </p>
                </div>
              ) : filteredRecordings.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-slate-500">
                    No recordings found matching "{searchQuery}". Try a different search term.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredRecordings.map((recording: AudioRecording) => (
                    <div
                      key={recording.id}
                      className="border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
                    >
                      <div className="flex items-center justify-between p-4">
                        <div className="flex items-center space-x-4 flex-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => playRecording(recording)}
                            className="p-2"
                          >
                            {isPlaying === recording.id ? (
                              <Pause className="h-4 w-4" />
                            ) : (
                              <Play className="h-4 w-4" />
                            )}
                          </Button>

                          <div className="flex-1">
                            {renamingRecording === recording.id ? (
                              <div className="flex items-center space-x-2">
                                <Input
                                  value={newFilename}
                                  onChange={(e) =>
                                    setNewFilename(e.target.value)
                                  }
                                  className="h-8"
                                  onKeyPress={(e) => {
                                    if (e.key === "Enter") {
                                      confirmRename(recording.id);
                                    }
                                    if (e.key === "Escape") {
                                      setRenamingRecording(null);
                                      setNewFilename("");
                                    }
                                  }}
                                  autoFocus
                                />
                                <Button
                                  size="sm"
                                  onClick={() => confirmRename(recording.id)}
                                  disabled={
                                    renameMutation.isPending ||
                                    !newFilename.trim()
                                  }
                                >
                                  Save
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    setRenamingRecording(null);
                                    setNewFilename("");
                                  }}
                                >
                                  Cancel
                                </Button>
                              </div>
                            ) : (
                              <button
                                onClick={() => handleRecordingClick(recording)}
                                className="text-left hover:text-purple-600 transition-colors"
                              >
                                <h3 className="font-medium text-slate-900 hover:underline">
                                  {recording.filename.replace(".webm", "")}
                                </h3>
                              </button>
                            )}
                            <div className="flex items-center gap-4 text-sm text-slate-500 mt-1">
                              <span>
                                {formatTime(Math.round(recording.duration))}
                              </span>
                              <span>{formatFileSize(recording.fileSize)}</span>
                              <span>
                                {new Date(
                                  recording.createdAt,
                                ).toLocaleDateString()}
                              </span>
                              {(recording.transcriptionId ||
                                transcriptionResults[recording.id]) && (
                                <Badge variant="secondary" className="text-xs">
                                  Transcribed
                                </Badge>
                              )}
                              {transcribeMutation.isPending &&
                                transcribeMutation.variables ===
                                  recording.id && (
                                  <Badge variant="outline" className="text-xs">
                                    Transcribing...
                                  </Badge>
                                )}
                            </div>
                          </div>
                        </div>

                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm" className="p-2">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48">
                            <DropdownMenuItem
                              onClick={() => openTranscript(recording)}
                            >
                              <FileText className="h-4 w-4 mr-2" />
                              Open Transcript
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleRename(recording)}
                            >
                              <Edit2 className="h-4 w-4 mr-2" />
                              Rename
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleMoveToFolder(recording)}
                            >
                              <FolderOpen className="h-4 w-4 mr-2" />
                              Move to Folder
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleDelete(recording)}
                              className="text-red-600"
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>

                      {/* Expanded Transcription View */}
                      {expandedRecording === recording.id && (
                        <div className="border-t border-slate-200 p-4 bg-slate-50">
                          <h4 className="font-medium text-slate-900 mb-3">
                            Transcription
                          </h4>
                          {transcribeMutation.isPending &&
                          transcribeMutation.variables === recording.id ? (
                            <div className="flex items-center justify-center py-8">
                              <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-purple-600"></div>
                              <span className="ml-2 text-slate-600">
                                Transcribing audio...
                              </span>
                            </div>
                          ) : transcriptionResults[recording.id] ? (
                            <div className="space-y-3">
                              <div className="bg-white p-4 rounded-lg border">
                                <p className="text-slate-800 leading-relaxed">
                                  {
                                    transcriptionResults[recording.id]
                                      .originalText
                                  }
                                </p>
                              </div>
                              {transcriptionResults[recording.id]
                                .originalText && (
                                <div className="flex justify-between text-sm text-slate-500">
                                  <span>
                                    Duration:{" "}
                                    {formatTime(
                                      transcriptionResults[recording.id]
                                        .duration || recording.duration,
                                    )}
                                  </span>
                                  <span>
                                    Words:{" "}
                                    {transcriptionResults[recording.id]
                                      .wordCount || 0}
                                  </span>
                                </div>
                              )}
                            </div>
                          ) : (
                            <div className="text-center py-4 text-slate-500">
                              No transcription available
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Delete Dialog */}
          <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Delete Recording</DialogTitle>
                <DialogDescription>
                  Are you sure you want to delete "{selectedRecording?.filename}
                  "? This action cannot be undone.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setDeleteDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  onClick={() =>
                    selectedRecording &&
                    deleteMutation.mutate(selectedRecording.id)
                  }
                  disabled={deleteMutation.isPending}
                >
                  {deleteMutation.isPending ? "Deleting..." : "Delete"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Move to Folder Dialog */}
          {selectedRecordingForMove && (
            <MoveToFolder
              isOpen={moveToFolderOpen}
              onClose={() => {
                setMoveToFolderOpen(false);
                setSelectedRecordingForMove(null);
              }}
              itemType="recording"
              itemId={selectedRecordingForMove.id}
              itemName={selectedRecordingForMove.filename.replace(".webm", "")}
              currentFolderId={selectedRecordingForMove.folderId}
            />
          )}
        </div>
      </div>
      <Footer />
    </div>
  );
}
