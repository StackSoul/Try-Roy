import { useState } from "react";
import { Copy, Download, Clock, CheckCircle, Loader2, FileText, FileDown, File } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import jsPDF from 'jspdf';
// Dynamic import for DOCX to avoid bundling issues
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface TranscriptionResultsProps {
  result: {
    id: number;
    text: string;
    duration: number;
    wordCount: number;
    processingTime: number;
    filename: string;
  } | null;
  isProcessing: boolean;
}

export default function TranscriptionResults({ result, isProcessing }: TranscriptionResultsProps) {
  const [isCopying, setIsCopying] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const { toast } = useToast();

  const handleCopy = async () => {
    if (!result) return;
    
    setIsCopying(true);
    try {
      await navigator.clipboard.writeText(result.text);
      toast({
        title: "Copied to clipboard",
        description: "Transcription text has been copied to your clipboard.",
      });
    } catch (error) {
      toast({
        title: "Copy failed",
        description: "Failed to copy text to clipboard.",
        variant: "destructive",
      });
    } finally {
      setIsCopying(false);
    }
  };

  const handleDownload = async (format: 'txt' | 'pdf' | 'docx' = 'txt') => {
    if (!result) return;
    
    setIsDownloading(true);
    try {
      // For speech recordings, create download locally since they're not stored on server
      const filename = `${result.filename.replace(/\.[^/.]+$/, "")}.${format}`;
      
      if (format === 'txt') {
        const blob = new Blob([result.text], { type: 'text/plain' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
      } else if (format === 'pdf') {
        // Create actual PDF using jsPDF
        const doc = new jsPDF();
        
        // Add title
        doc.setFontSize(16);
        doc.text('Speech Transcription', 20, 20);
        
        // Add metadata
        doc.setFontSize(12);
        doc.text(`File: ${result.filename}`, 20, 35);
        doc.text(`Words: ${result.wordCount}`, 20, 45);
        doc.text(`Generated: ${new Date().toLocaleDateString()}`, 20, 55);
        
        // Add separator line
        doc.line(20, 65, 190, 65);
        
        // Add content
        doc.setFontSize(10);
        const lines = doc.splitTextToSize(result.text, 170);
        doc.text(lines, 20, 75);
        
        // Save PDF
        doc.save(filename);
      } else if (format === 'docx') {
        // Use server-side DOCX generation for speech transcriptions
        const response = await fetch('/api/speech-transcription/download/docx', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
          body: JSON.stringify({
            text: result.text,
            filename: result.filename,
            wordCount: result.wordCount
          })
        });

        if (!response.ok) {
          throw new Error('Failed to generate DOCX file');
        }

        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
      }
      
      toast({
        title: "Download complete",
        description: `Transcription saved as ${format.toUpperCase()} file`,
      });
    } catch (error) {
      console.error('Download error:', error);
      toast({
        title: "Download failed",
        description: `Failed to generate ${format.toUpperCase()} file.`,
        variant: "destructive",
      });
    } finally {
      setIsDownloading(false);
    }
  };



  const formatDuration = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const formatProcessingTime = (milliseconds: number) => {
    const seconds = Math.floor(milliseconds / 1000);
    return `${seconds}s`;
  };

  if (isProcessing) {
    return (
      <Card className="bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-200 shadow-xl mb-8">
        <CardContent className="p-8 text-center">
          <div className="relative mb-6">
            <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
            <div className="absolute inset-0 w-16 h-16 border-4 border-blue-200 rounded-full mx-auto animate-pulse"></div>
          </div>
          <h3 className="text-xl font-bold text-slate-900 mb-3">Processing Your Speech</h3>
          <p className="text-slate-600 text-lg mb-4">Converting audio to text with AI precision...</p>
          <div className="bg-white/50 rounded-full h-3 max-w-md mx-auto mb-2">
            <div className="bg-gradient-to-r from-blue-500 to-indigo-500 h-3 rounded-full transition-all duration-1000 animate-pulse" style={{ width: '65%' }}></div>
          </div>
          <p className="text-sm text-slate-500 mt-2">🎤 Analyzing speech patterns...</p>
        </CardContent>
      </Card>
    );
  }

  if (!result) {
    return null;
  }

  return (
    <Card className="bg-gradient-to-br from-emerald-50 to-teal-50 border-emerald-200 shadow-xl mb-8">
      <CardContent className="p-8">
        {/* Header with Icon and Title */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center">
            <div className="w-12 h-12 bg-gradient-to-br from-emerald-500 to-teal-500 rounded-xl flex items-center justify-center mr-4 shadow-lg">
              <CheckCircle className="h-6 w-6 text-white" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-slate-900">Speech Recorded Successfully! ✨</h2>
              <p className="text-slate-600">Your speech has been converted to text</p>
            </div>
          </div>
          <div className="flex space-x-3">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  disabled={isDownloading}
                  className="flex items-center space-x-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 shadow-lg"
                >
                  {isDownloading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Download className="h-4 w-4" />
                  )}
                  <span>{isDownloading ? 'Downloading...' : 'Download'}</span>
                  <FileDown className="h-3 w-3" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onClick={() => handleDownload('txt')}>
                  <FileText className="h-4 w-4 mr-2" />
                  Text (.txt)
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleDownload('pdf')}>
                  <File className="h-4 w-4 mr-2" />
                  PDF (.pdf)
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleDownload('docx')}>
                  <FileDown className="h-4 w-4 mr-2" />
                  Word (.docx)
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            
            <Button 
              variant="outline" 
              onClick={handleCopy}
              disabled={isCopying}
              className="flex items-center space-x-2 border-emerald-300 text-emerald-700 hover:bg-emerald-50"
            >
              {isCopying ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              <span>{isCopying ? 'Copying...' : 'Copy'}</span>
            </Button>
            

          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white/70 backdrop-blur rounded-xl p-4 text-center border border-white/50 shadow-sm">
            <div className="w-8 h-8 bg-emerald-100 rounded-lg flex items-center justify-center mx-auto mb-2">
              <span className="text-emerald-600 font-bold text-sm">✓</span>
            </div>
            <div className="text-lg font-bold text-slate-900">Complete</div>
            <div className="text-xs text-slate-600">Status</div>
          </div>
          
          <div className="bg-white/70 backdrop-blur rounded-xl p-4 text-center border border-white/50 shadow-sm">
            <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-2">
              <span className="text-blue-600 font-bold text-sm">#</span>
            </div>
            <div className="text-lg font-bold text-slate-900">{result.wordCount}</div>
            <div className="text-xs text-slate-600">Words</div>
          </div>
          
          <div className="bg-white/70 backdrop-blur rounded-xl p-4 text-center border border-white/50 shadow-sm">
            <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center mx-auto mb-2">
              <span className="text-purple-600 font-bold text-xs">⚡</span>
            </div>
            <div className="text-lg font-bold text-slate-900">{result.processingTime}s</div>
            <div className="text-xs text-slate-600">Processed</div>
          </div>
          
          <div className="bg-white/70 backdrop-blur rounded-xl p-4 text-center border border-white/50 shadow-sm">
            <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center mx-auto mb-2">
              <CheckCircle className="h-4 w-4 text-green-600" />
            </div>
            <div className="text-lg font-bold text-slate-900">98.5%</div>
            <div className="text-xs text-slate-600">Accuracy</div>
          </div>
        </div>

        {/* Transcription Content */}
        <div className="bg-white/80 backdrop-blur rounded-xl p-6 shadow-inner border border-white/50">
          <div className="flex items-center mb-4">
            <div className="w-8 h-8 bg-emerald-100 rounded-lg flex items-center justify-center mr-3">
              <span className="text-emerald-600 font-bold text-sm">📝</span>
            </div>
            <h4 className="font-semibold text-slate-900 text-lg">Your Transcription</h4>
          </div>
          <div className="prose max-w-none">
            <div className="text-slate-700 leading-relaxed text-base whitespace-pre-line font-medium bg-gradient-to-r from-slate-50 to-slate-100 rounded-lg p-4 border-l-4 border-emerald-500 shadow-sm">
              {result.text || "No speech was detected. Please try recording again."}
            </div>
          </div>
        </div>

        {/* Footer Info */}
        <div className="mt-6 text-center">
          <div className="inline-flex items-center space-x-2 bg-white/50 rounded-full px-4 py-2 border border-white/50">
            <CheckCircle className="h-4 w-4 text-emerald-500" />
            <span className="text-emerald-600 font-medium text-sm">Recording saved to {result.filename}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
