import { useState } from "react";
import { ArrowLeft, Radio } from "lucide-react";
import { Link } from "wouter";
import Header from "@/components/header";
import SimpleAudioRecorder from "@/components/simple-audio-recorder";
import TranscriptionResults from "@/components/transcription-results";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function AudioRecorder() {
  const [transcriptionResult, setTranscriptionResult] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);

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
          <div className="w-16 h-16 bg-orange-500 rounded-lg flex items-center justify-center mx-auto mb-4">
            <Radio className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2">
            Audio Recorder
          </h1>
          <p className="text-lg text-slate-600 max-w-2xl mx-auto">
            Record, save, and share audio recordings with automatic
            transcription. All recordings are saved locally and can be shared
            with secure links.
          </p>
        </div>

        {/* Main Content */}
        <div className="max-w-5xl mx-auto">
          <Card className="bg-white shadow-lg border border-slate-200">
            <CardHeader>
              <CardTitle className="text-xl text-slate-900">
                Audio Recording Studio
              </CardTitle>
            </CardHeader>
            <CardContent>
              <SimpleAudioRecorder
                onTranscriptionComplete={setTranscriptionResult}
                onProcessingStateChange={setIsProcessing}
              />
            </CardContent>
          </Card>

          {/* Transcription Results */}
          <TranscriptionResults
            result={transcriptionResult}
            isProcessing={isProcessing}
          />
        </div>
      </main>
    </div>
  );
}
