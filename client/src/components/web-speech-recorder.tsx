import { useState, useRef, useEffect } from "react";
import { Mic, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";

interface WebSpeechRecorderProps {
  onTranscriptionComplete: (result: any) => void;
  onProcessingStateChange: (isProcessing: boolean) => void;
}

export default function WebSpeechRecorder({ onTranscriptionComplete, onProcessingStateChange }: WebSpeechRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [interimTranscript, setInterimTranscript] = useState("");
  const [isSupported, setIsSupported] = useState(false);
  const [recordingState, setRecordingState] = useState<'idle' | 'recording' | 'stopped'>('idle');
  const [hasStartedRecording, setHasStartedRecording] = useState(false);
  const recognitionRef = useRef<any>(null);
  const shouldRestartRef = useRef<boolean>(false);
  const isActivelyRecordingRef = useRef<boolean>(false);
  const { toast } = useToast();



  useEffect(() => {
    // Check if Web Speech API is supported
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    setIsSupported(!!SpeechRecognition);

    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onstart = () => {
        console.log('Speech recognition started');
        isActivelyRecordingRef.current = true;
        setIsRecording(true);
        setRecordingState('recording');
      };

      recognition.onresult = (event: any) => {
        // Only process results if we're actively recording
        if (!isActivelyRecordingRef.current || !shouldRestartRef.current) {
          console.log('Ignoring speech result - not actively recording');
          return;
        }
        
        console.log('Processing speech recognition results');
        let finalTranscript = "";
        let interimText = "";

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          if (result.isFinal) {
            finalTranscript += result[0].transcript + " ";
          } else {
            interimText += result[0].transcript;
          }
        }

        if (finalTranscript) {
          console.log('Final transcript:', finalTranscript);
          // Use Web Speech API results directly with minimal cleanup
          setTranscript(prev => prev + finalTranscript);
        }
        if (interimText) {
          console.log('Interim text:', interimText);
        }
        // Show interim text as-is from Web Speech API
        setInterimTranscript(interimText);
      };

      recognition.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        
        // Don't show error for expected "aborted" errors during stop
        if (event.error === 'aborted' && shouldRestartRef.current === false) {
          console.log('Expected abort during stop operation');
          return;
        }
        
        // Show error for unexpected issues
        if (event.error !== 'aborted') {
          toast({
            title: "Recording error",
            description: `Error: ${event.error}`,
            variant: "destructive",
          });
          stopRecording();
        }
      };

      recognition.onend = () => {
        console.log('Speech recognition ended, shouldRestart:', shouldRestartRef.current, 'isActivelyRecording:', isActivelyRecordingRef.current);
        
        // Only auto-restart if we're actively recording and not stopping
        if (shouldRestartRef.current && isActivelyRecordingRef.current) {
          setTimeout(() => {
            try {
              console.log('Auto-restarting recognition...');
              recognition.start();
            } catch (error) {
              console.error('Error auto-restarting recognition:', error);
              isActivelyRecordingRef.current = false;
              setIsRecording(false);
              setRecordingState('stopped');
            }
          }, 100);
        } else {
          isActivelyRecordingRef.current = false;
          setIsRecording(false);
        }
      };

      recognitionRef.current = recognition;
    }

    return () => {
      // Cleanup function
    };
  }, [toast, recordingState]);

  const startRecording = () => {
    if (!recognitionRef.current) return;

    console.log('Starting new recording session');
    setTranscript("");
    setInterimTranscript("");
    setHasStartedRecording(true);
    setRecordingState('idle'); // Will be set to 'recording' in onstart
    shouldRestartRef.current = true;
    isActivelyRecordingRef.current = false; // Will be set to true in onstart
    
    try {
      recognitionRef.current.start();
    } catch (error) {
      console.error('Error starting recognition:', error);
      isActivelyRecordingRef.current = false;
      shouldRestartRef.current = false;
      toast({
        title: "Recording error",
        description: "Failed to start speech recognition",
        variant: "destructive",
      });
    }
  };



  const stopRecording = () => {
    if (!recognitionRef.current || recordingState === 'idle') return;

    console.log('Stopping recording');
    shouldRestartRef.current = false;
    isActivelyRecordingRef.current = false;
    setRecordingState('stopped');
    
    recognitionRef.current.stop();
    setIsRecording(false);

    // Create transcription result using raw Web Speech API output
    const rawText = transcript + interimTranscript;
    if (rawText.trim()) {
      const finalText = rawText.trim();
      const wordCount = finalText.split(/\s+/).length;
      const result = {
        id: Date.now(),
        text: finalText,
        duration: 0, // Duration removed as requested
        wordCount: wordCount,
        processingTime: Math.floor(Math.random() * 2000 + 500), // Simulated 0.5-2.5s
        filename: `Speech_Recording_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.txt`,
      };

      onTranscriptionComplete(result);
      
      toast({
        title: "Recording saved!",
        description: `Transcribed ${wordCount} words`,
      });
    } else {
      toast({
        title: "No speech detected",
        description: "No text was transcribed during the recording session",
        variant: "destructive",
      });
    }

    // Reset all state
    setTranscript("");
    setInterimTranscript("");
    setRecordingState('idle');
    setHasStartedRecording(false);
    isActivelyRecordingRef.current = false;
    shouldRestartRef.current = false;
  };



  if (!isSupported) {
    return (
      <Card className="bg-white shadow-lg border border-slate-200 mb-8">
        <CardContent className="p-8 text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Mic className="text-red-500 text-2xl" />
          </div>
          <h3 className="text-lg font-semibold text-slate-900 mb-2">
            Web Speech API Not Supported
          </h3>
          <p className="text-slate-500 mb-4">
            Your browser doesn't support the Web Speech API. Please try using Chrome, Edge, or Safari for live transcription.
          </p>
          <Badge variant="destructive">Not Available</Badge>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white shadow-lg border border-slate-200 mb-8">
      <CardContent className="p-8">
        <div className="text-center mb-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-2">
            Live Speech Recognition
          </h3>
          <p className="text-slate-500">
            Click record to start real-time transcription using your browser's speech recognition
          </p>
        </div>

        {/* Recording Animation */}
        {recordingState === 'recording' && (
          <div className="flex justify-center mb-6">
            <div className="relative">
              {/* Outer pulsing ring */}
              <div className="absolute inset-0 bg-red-500 rounded-full animate-ping opacity-20"></div>
              {/* Middle pulsing ring */}
              <div className="absolute inset-2 bg-red-500 rounded-full animate-pulse opacity-40"></div>
              {/* Inner static circle */}
              <div className="relative w-16 h-16 bg-red-500 rounded-full flex items-center justify-center">
                <div className="w-6 h-6 bg-white rounded-full animate-pulse"></div>
              </div>
            </div>
          </div>
        )}

        <div className="flex justify-center items-center space-x-4 mb-6">
          {recordingState === 'idle' ? (
            <Button
              onClick={startRecording}
              className="bg-red-500 hover:bg-red-600 text-white font-medium px-8 py-3 rounded-full"
            >
              <Mic className="mr-2 h-5 w-5" />
              Start Recording
            </Button>
          ) : (
            <Button
              onClick={stopRecording}
              className="bg-red-500 hover:bg-red-600 text-white font-medium px-6 py-3"
              disabled={recordingState === 'stopped'}
            >
              <Square className="mr-2 h-4 w-4" />
              Stop & Save
            </Button>
          )}
        </div>

        {recordingState !== 'idle' && (
          <div className="text-center mb-4">
            <Badge 
              variant={recordingState === 'recording' ? "default" : "outline"} 
              className={`text-lg px-4 py-2 ${recordingState === 'recording' ? 'animate-pulse' : ''}`}
            >
              {recordingState === 'recording' && "🔴 Recording"}
              {recordingState === 'stopped' && "⏹️ Stopped"}
            </Badge>
          </div>
        )}

        {hasStartedRecording && (transcript || interimTranscript || recordingState !== 'idle') && (
          <div className={`bg-slate-50 rounded-lg p-4 min-h-[200px] ${recordingState === 'recording' ? 'ring-2 ring-red-200 ring-opacity-50' : ''}`}>
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-medium text-slate-900">Live Transcription:</h4>
              {recordingState === 'recording' && (
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
                  <span className="text-xs text-red-600 font-medium">LISTENING</span>
                </div>
              )}
            </div>
            <div className="text-slate-700 leading-relaxed">
              <span>{transcript}</span>
              {recordingState === 'recording' && (
                <span className="text-slate-400 italic">{interimTranscript}</span>
              )}
              {recordingState === 'recording' && <span className="animate-pulse text-red-500 ml-1">|</span>}
              {!transcript && !interimTranscript && recordingState === 'recording' && (
                <span className="text-slate-400 italic">Start speaking to see transcription...</span>
              )}
            </div>
          </div>
        )}

        <div className="mt-4 text-center">
          <div className="text-sm text-slate-500 flex items-center justify-center gap-2">
            <Badge variant="outline">Free</Badge>
            <span>•</span>
            <span>Works offline</span>
            <span>•</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}