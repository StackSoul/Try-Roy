import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Share2, Download, Calendar, Clock, FileText, Copy } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

interface Transcription {
  id: number;
  filename: string;
  originalText: string;
  duration: number;
  wordCount: number;
  processingTime: number;
  createdAt: string;
}

export default function SimpleRecentTranscriptions() {
  const [expandedCard, setExpandedCard] = useState<number | null>(null);
  const { toast } = useToast();

  // Use the file upload transcriptions endpoint only
  const { data: response, isLoading } = useQuery<{ transcriptions: Transcription[] }>({
    queryKey: ["/api/transcriptions/files"],
  });

  const transcriptions = response?.transcriptions || [];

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

  const handleShare = (transcription: Transcription) => {
    const shareText = `${transcription.filename}\n\n${transcription.originalText}\n\nTranscribed with AudioScribe`;
    navigator.clipboard.writeText(shareText);
    toast({
      title: "Content copied!",
      description: "Transcription content has been copied to your clipboard.",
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

  if (!Array.isArray(transcriptions) || transcriptions.length === 0) {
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
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-slate-900">Recent Transcriptions</h3>
        <Badge variant="secondary">{transcriptions.length} files</Badge>
      </div>
      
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
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleDownload(transcription)}
                  title="Download as text file"
                >
                  <Download className="h-4 w-4" />
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleShare(transcription)}
                  title="Copy content to clipboard"
                >
                  <Copy className="h-4 w-4" />
                </Button>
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
          </CardContent>
        </Card>
      ))}
    </div>
  );
}