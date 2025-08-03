import { useState } from "react";
import { ArrowLeft, Mic } from "lucide-react";
import { Link } from "wouter";
import Header from "@/components/header";
import Footer from "@/components/footer";
import WebSpeechRecorder from "@/components/web-speech-recorder";
import TranscriptionResults from "@/components/transcription-results";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function SpeechToText() {
  const [transcriptionResult, setTranscriptionResult] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50">
      <Header />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Back Navigation */}
        <div className="mb-6">
          <Link href="/">
            <Button variant="ghost" className="text-slate-600 hover:text-slate-900">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Button>
          </Link>
        </div>

        {/* Page Header */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-emerald-500 rounded-lg flex items-center justify-center mx-auto mb-4">
            <Mic className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2">
            Speech to Text
          </h1>
          <p className="text-lg text-slate-600 max-w-2xl mx-auto">
            Record speech directly in your browser with real-time transcription. 
            No file uploads needed - works completely in your browser.
          </p>
        </div>

        {/* Main Content */}
        <div className="max-w-5xl mx-auto">
          <Card className="bg-white shadow-lg border border-slate-200">
            <CardHeader>
              <CardTitle className="text-xl text-slate-900">Live Speech Recording</CardTitle>
            </CardHeader>
            <CardContent>
              <WebSpeechRecorder 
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

      <Footer />
    </div>
  );
}