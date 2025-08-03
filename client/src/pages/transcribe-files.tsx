import { useState } from "react";
import { ArrowLeft, Upload } from "lucide-react";
import { Link } from "wouter";
import Header from "@/components/header";
import FileUpload from "@/components/file-upload";
import FolderManager from "@/components/folder-manager";
import FolderContents from "@/components/folder-contents";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface Folder {
  id: number;
  userId: number;
  name: string;
  createdAt: string;
}

export default function TranscribeFiles() {
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedFolder, setSelectedFolder] = useState<Folder | null>(null);

  return (
    <div className="min-h-screen bg-slate-50">
      <Header />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Back Navigation */}
        <div className="mb-6">
          <Link href="/">
            <Button
              variant="ghost"
              className="text-slate-600 hover:text-slate-900"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Button>
          </Link>
        </div>

        {/* Page Header */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-primary rounded-lg flex items-center justify-center mx-auto mb-4">
            <Upload className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2">
            Transcribe Files
          </h1>
          <p className="text-lg text-slate-600 max-w-2xl mx-auto">
            Upload your audio or video files for professional AI-powered
            transcription. Supports audio/video formats including MP3, MP4, WAV,
            FLAC, AAC, OGG, M4A, AVI, MOV, WebM up to 150MB.
          </p>
        </div>

        {/* Main Content */}
        <div className="max-w-5xl mx-auto">
          <Card className="bg-white shadow-lg border border-slate-200 mb-8">
            <CardContent>
              <FileUpload
                onTranscriptionComplete={() => {}}
                onProcessingStateChange={setIsProcessing}
                showFolderManagement={true}
                selectedFolder={selectedFolder}
                setSelectedFolder={setSelectedFolder}
              />
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
