import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Share2, Download, Calendar, Clock, FileText, ExternalLink, Copy } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { format } from "date-fns";

interface Transcription {
  id: number;
  filename: string;
  originalText: string;
  duration: number;
  wordCount: number;
  processingTime: number;
  audioUrl?: string;
  shareToken?: string;
  isPublic: boolean;
  createdAt: string;
}

export default function RecentTranscriptions() {
  const [expandedCard, setExpandedCard] = useState<number | null>(null);
  const { toast } = useToast();

  const { data: transcriptionsData, isLoading } = useQuery({
    queryKey: ["/api/transcriptions/files"],
  });

  const shareTranscriptionMutation = useMutation({
    mutationFn: async (transcriptionId: number) => {
      const response = await fetch(`/api/transcriptions/${transcriptionId}/share`, {
        method: "POST",
        headers: { "Content-Type": "application/json" }
      });
      if (!response.ok) throw new Error('Failed to generate share link');
      return response.json();
    },
    onSuccess: (data: { shareUrl: string }) => {
      navigator.clipboard.writeText(data.shareUrl);
      toast({
        title: "Share link copied!",
        description: "The shareable link has been copied to your clipboard.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/user/transcriptions"] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to generate share link.",
        variant: "destructive",
      });
    },
  });

  const transcriptions = (transcriptionsData as { transcriptions: Transcription[] })?.transcriptions || [];

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleDownload = (transcription: Transcription) => {
    const blob = new Blob([transcription.originalText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${transcription.filename.replace(/\.[^/.]+$/, "")}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleShare = (transcriptionId: number) => {
    shareTranscriptionMutation.mutate(transcriptionId);
  };

  const copyShareLink = (shareToken: string) => {
    const shareUrl = `${window.location.origin}/share/${shareToken}`;
    navigator.clipboard.writeText(shareUrl);
    toast({
      title: "Link copied!",
      description: "Share link copied to clipboard.",
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-6">
              <div className="h-4 bg-slate-200 rounded w-3/4 mb-2"></div>
              <div className="h-3 bg-slate-200 rounded w-1/2"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (transcriptions.length === 0) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <FileText className="h-12 w-12 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-slate-900 mb-2">No transcriptions yet</h3>
          <p className="text-slate-500">Start by uploading a file or recording audio to see your transcriptions here.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {transcriptions.map((transcription: Transcription) => (
        <Card key={transcription.id} className="hover:shadow-md transition-shadow">
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <CardTitle className="text-lg font-medium text-slate-900 mb-2">
                  {transcription.filename}
                </CardTitle>
                <div className="flex items-center space-x-4 text-sm text-slate-500">
                  <div className="flex items-center space-x-1">
                    <Calendar className="h-4 w-4" />
                    <span>{format(new Date(transcription.createdAt), "MMM d, yyyy")}</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <Clock className="h-4 w-4" />
                    <span>{formatDuration(transcription.duration)}</span>
                  </div>
                  <Badge variant="secondary">{transcription.wordCount} words</Badge>
                  {transcription.audioUrl && (
                    <Badge variant="outline">Recording</Badge>
                  )}
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleDownload(transcription)}
                >
                  <Download className="h-4 w-4" />
                </Button>
                {transcription.shareToken ? (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => copyShareLink(transcription.shareToken!)}
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleShare(transcription.id)}
                    disabled={shareTranscriptionMutation.isPending}
                  >
                    <Share2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="relative">
              <p className={`text-slate-600 leading-relaxed ${
                expandedCard === transcription.id ? '' : 'line-clamp-3'
              }`}>
                {transcription.originalText}
              </p>
              {transcription.originalText.length > 200 && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="mt-2 h-auto p-0 text-primary hover:bg-transparent"
                  onClick={() => setExpandedCard(
                    expandedCard === transcription.id ? null : transcription.id
                  )}
                >
                  {expandedCard === transcription.id ? 'Show less' : 'Show more'}
                </Button>
              )}
            </div>
            
            {transcription.shareToken && (
              <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <ExternalLink className="h-4 w-4 text-green-600" />
                    <span className="text-sm text-green-800 font-medium">Shareable link created</span>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => copyShareLink(transcription.shareToken!)}
                    className="text-green-700 hover:text-green-800"
                  >
                    Copy link
                  </Button>
                </div>
              </div>
            )}
            
            {transcription.audioUrl && (
              <div className="mt-4">
                <audio 
                  controls 
                  className="w-full"
                  src={transcription.audioUrl}
                >
                  Your browser does not support the audio element.
                </audio>
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}