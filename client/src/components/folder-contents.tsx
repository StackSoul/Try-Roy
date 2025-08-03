import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Folder, ArrowLeft, File, FileAudio, Calendar, Clock, FileText } from "lucide-react";
import { useLocation } from "wouter";
import { formatDistanceToNow } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface FolderContentsProps {
  folderId: number;
  folderName: string;
  folderType: 'transcriptions' | 'recordings';
  onBack: () => void;
}

interface Transcription {
  id: number;
  filename: string;
  originalText: string;
  duration: number;
  wordCount: number;
  createdAt: string;
}

interface AudioRecording {
  id: number;
  filename: string;
  duration: number;
  fileSize: number;
  createdAt: string;
  transcriptionId: number | null;
}

export default function FolderContents({ folderId, folderName, folderType, onBack }: FolderContentsProps) {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [transcriptionResults, setTranscriptionResults] = useState<{
    [key: number]: any;
  }>({});

  // Fetch folder contents based on type
  const apiEndpoint = folderType === 'transcriptions' 
    ? `/api/folders/${folderId}/transcriptions`
    : `/api/folders/${folderId}/audio-recordings`;
  
  const { data: contentsData, isLoading } = useQuery({
    queryKey: [apiEndpoint],
    queryFn: () => fetch(apiEndpoint, { credentials: 'include' }).then(res => res.json()),
    refetchOnWindowFocus: false,
  });

  const contents = folderType === 'transcriptions' 
    ? contentsData?.transcriptions || []
    : contentsData?.recordings || [];

  const formatDuration = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Transcription mutation
  const transcribeMutation = useMutation({
    mutationFn: (recordingId: number) =>
      apiRequest(`/api/audio-recordings/${recordingId}/transcribe`, {
        method: "POST",
      }),
    onSuccess: (data, recordingId) => {
      console.log("Transcription completed:", data);
      setTranscriptionResults(prev => ({
        ...prev,
        [recordingId]: data.transcription
      }));
      
      // Navigate to transcription detail page
      if (data.transcription?.id) {
        navigate(`/transcription/${data.transcription.id}?source=audio-recordings`);
      }
      
      // Invalidate related queries
      queryClient.invalidateQueries({ queryKey: ["/api/transcriptions/recordings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/audio-recordings"] });
      
      toast({
        title: "Transcription completed",
        description: "Your audio has been successfully transcribed.",
      });
    },
    onError: (error) => {
      console.error("Transcription error:", error);
      toast({
        title: "Transcription failed",
        description: "There was an error transcribing your audio. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleTranscribe = (recording: AudioRecording) => {
    transcribeMutation.mutate(recording.id);
  };

  const handleItemClick = (item: Transcription | AudioRecording) => {
    if (folderType === 'transcriptions') {
      navigate(`/transcription/${item.id}?source=transcribed-files`);
    } else {
      // For recordings, use the same logic as main recordings page
      const recording = item as AudioRecording;
      if (recording.transcriptionId || transcriptionResults[recording.id]) {
        const transcriptionId =
          recording.transcriptionId || transcriptionResults[recording.id]?.id;
        if (transcriptionId) {
          navigate(`/transcription/${transcriptionId}?source=audio-recordings`);
        }
      } else {
        // If not transcribed yet, start transcription
        handleTranscribe(recording);
      }
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-sm text-gray-600">Loading folder contents...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <Button variant="ghost" size="sm" onClick={onBack}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <Folder className="h-5 w-5 text-blue-600" />
          <h2 className="text-xl font-semibold">{folderName}</h2>
        </div>
        <div className="text-sm text-gray-500">
          {contents.length} {contents.length === 1 ? 'item' : 'items'}
        </div>
      </div>

      {/* Contents */}
      {contents.length > 0 ? (
        <div className="grid gap-4">
          {contents.map((item: any) => (
            <Card 
              key={item.id} 
              className="cursor-pointer hover:shadow-md transition-shadow"
              onClick={() => handleItemClick(item)}
            >
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    {folderType === 'transcriptions' ? (
                      <File className="h-5 w-5 text-blue-600" />
                    ) : (
                      <FileAudio className="h-5 w-5 text-green-600" />
                    )}
                    <div>
                      <CardTitle className="text-base flex items-center space-x-2">
                        <span>{item.filename}</span>
                        {folderType === 'recordings' && (item as AudioRecording).transcriptionId && (
                          <span title="Has transcription">
                            <FileText className="h-4 w-4 text-green-600" />
                          </span>
                        )}
                      </CardTitle>
                      <CardDescription className="flex items-center space-x-4 mt-1">
                        <span className="flex items-center space-x-1">
                          <Clock className="h-3 w-3" />
                          <span>{formatDuration(item.duration)}</span>
                        </span>
                        <span className="flex items-center space-x-1">
                          <Calendar className="h-3 w-3" />
                          <span>{formatDistanceToNow(new Date(item.createdAt))} ago</span>
                        </span>
                        {folderType === 'recordings' && (
                          <span>{formatFileSize((item as AudioRecording).fileSize)}</span>
                        )}
                        {folderType === 'transcriptions' && (
                          <span>{(item as Transcription).wordCount} words</span>
                        )}
                      </CardDescription>
                    </div>
                  </div>
                </div>
              </CardHeader>
              {folderType === 'transcriptions' && (
                <CardContent className="pt-0">
                  <p className="text-sm text-gray-600 line-clamp-2">
                    {item.originalText?.substring(0, 150)}...
                  </p>
                </CardContent>
              )}
            </Card>
          ))}
        </div>
      ) : (
        <div className="text-center py-12">
          <Folder className="h-12 w-12 mx-auto mb-4 text-gray-400" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Folder is empty</h3>
          <p className="text-gray-500">
            {folderType === 'transcriptions' 
              ? 'Move some transcribed files to this folder to organize them.'
              : 'Move some audio recordings to this folder to organize them.'
            }
          </p>
        </div>
      )}
    </div>
  );
}