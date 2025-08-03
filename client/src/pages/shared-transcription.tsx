import { useRoute } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Download, FileText, Clock, Hash } from 'lucide-react';
import Header from '@/components/header';
import Footer from '@/components/footer';

interface SharedTranscription {
  id: number;
  filename: string;
  originalText: string;
  duration: number;
  wordCount: number;
  processingTime: number;
  createdAt: string;
  audioUrl?: string;
}

export default function SharedTranscription() {
  const [match, params] = useRoute('/share/:token');
  const shareToken = params?.token;

  const { data: responseData, isLoading, error } = useQuery({
    queryKey: ['/api/share', shareToken],
    queryFn: async () => {
      const response = await fetch(`/api/share/${shareToken}`);
      if (!response.ok) {
        throw new Error('Transcription not found or access denied');
      }
      return response.json();
    },
    enabled: !!shareToken,
  });

  const transcription = responseData?.transcription as SharedTranscription;

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatProcessingTime = (ms: number) => {
    return ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(1)}s`;
  };

  const downloadAsText = () => {
    if (!transcription) return;
    const blob = new Blob([transcription.originalText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${transcription.filename.replace(/\.[^/.]+$/, '')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!match) {
    return <div>Page not found</div>;
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <Header />
        <div className="py-8">
          <div className="max-w-4xl mx-auto px-4">
            <div className="animate-pulse">
              <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-64 mb-4"></div>
              <div className="h-64 bg-gray-200 dark:bg-gray-700 rounded"></div>
            </div>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (error || !transcription) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <Header />
        <div className="py-8">
          <div className="max-w-4xl mx-auto px-4 text-center">
            <div className="py-12">
              <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                Transcription Not Found
              </h1>
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                This transcription may have been removed or the link is invalid.
              </p>
              <Button onClick={() => window.location.href = '/'}>
                Go to Homepage
              </Button>
            </div>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <Header />
      <div className="py-8">
        <div className="max-w-4xl mx-auto px-4">
          <div className="mb-6">
            <div className="text-center mb-6">
              <Badge variant="secondary" className="mb-2">
                Shared Transcription
              </Badge>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                {transcription.filename}
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                Shared on {new Date(transcription.createdAt).toLocaleDateString()}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <Card>
                <CardContent className="p-4 text-center">
                  <Clock className="w-6 h-6 text-blue-500 mx-auto mb-2" />
                  <div className="text-2xl font-bold">{formatDuration(transcription.duration)}</div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">Duration</div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 text-center">
                  <Hash className="w-6 h-6 text-green-500 mx-auto mb-2" />
                  <div className="text-2xl font-bold">{transcription.wordCount.toLocaleString()}</div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">Words</div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 text-center">
                  <FileText className="w-6 h-6 text-purple-500 mx-auto mb-2" />
                  <div className="text-2xl font-bold">{formatProcessingTime(transcription.processingTime)}</div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">Processing Time</div>
                </CardContent>
              </Card>
            </div>

            {transcription.audioUrl && (
              <Card className="mb-6">
                <CardHeader>
                  <CardTitle className="text-lg">Audio</CardTitle>
                </CardHeader>
                <CardContent>
                  <audio 
                    controls 
                    className="w-full"
                    src={transcription.audioUrl}
                  >
                    Your browser does not support the audio element.
                  </audio>
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-lg">Transcription</CardTitle>
                    <CardDescription>Generated transcription text</CardDescription>
                  </div>
                  <Button onClick={downloadAsText} variant="outline" size="sm">
                    <Download className="w-4 h-4 mr-2" />
                    Download
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="prose prose-slate dark:prose-invert max-w-none">
                  <div className="whitespace-pre-wrap p-4 bg-gray-50 dark:bg-gray-800 rounded-lg border">
                    {transcription.originalText}
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="mt-8 text-center">
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                Want to create your own transcriptions?
              </p>
              <Button onClick={() => window.location.href = '/'}>
                Try Roy
              </Button>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}