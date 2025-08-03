import { AssemblyAI } from 'assemblyai';
import fs from 'fs';

const client = new AssemblyAI({
  apiKey: process.env.ASSEMBLYAI_API_KEY || 'your-assemblyai-api-key'
});

export interface TranscriptionResult {
  originalText: string;
  duration: number;
  wordCount: number;
  processingTime: number;
  assemblyAiId?: string;
  confidence?: number;
}

export async function transcribeAudioWithAssemblyAI(audioSource: string, originalFilename: string): Promise<TranscriptionResult> {
  const startTime = Date.now();
  console.log(`[AssemblyAI] Starting transcription for ${originalFilename}...`);
  
  try {
    let audioUrl: string;
    
    // Check if audioSource is a URL (AWS S3) or file path
    if (audioSource.startsWith('http://') || audioSource.startsWith('https://')) {
      // Direct URL (AWS S3)
      audioUrl = audioSource;
      console.log(`[AssemblyAI] Using direct URL: ${audioUrl}`);
    } else {
      // File path - upload to AssemblyAI
      console.log(`[AssemblyAI] Uploading file to AssemblyAI...`);
      audioUrl = await client.files.upload(fs.readFileSync(audioSource));
      console.log(`[AssemblyAI] File uploaded to: ${audioUrl}`);
    }
    
    console.log(`[AssemblyAI] Starting transcription job...`);
    
    // Create transcription job with enhanced error handling
    const transcript = await client.transcripts.transcribe({
      audio_url: audioUrl,
      language_detection: false, // Disable language detection for short/silent audio
      punctuate: true,
      format_text: true,
      speaker_labels: false,
      language_code: 'en', // Default to English
    });

    const processingTime = Date.now() - startTime;
    console.log(`[AssemblyAI] Transcription completed in ${processingTime}ms`);

    if (transcript.status === 'error') {
      // Handle specific error cases
      const errorMessage = transcript.error || 'Unknown error';
      console.log(`[AssemblyAI] Error details:`, errorMessage);
      
      // Check for common errors that we can handle gracefully
      if (errorMessage.includes('no spoken audio') || 
          errorMessage.includes('language_detection cannot be performed') ||
          errorMessage.includes('audio is too short')) {
        console.log(`[AssemblyAI] Detected silent or very short audio, returning empty transcription`);
        return {
          originalText: '',
          duration: 1, // Default to 1 second for very short recordings
          wordCount: 0,
          processingTime,
          assemblyAiId: transcript.id || 'silent_audio',
          confidence: 0.0
        };
      }
      
      throw new Error(`AssemblyAI transcription failed: ${errorMessage}`);
    }

    const text = transcript.text || '';
    const wordCount = text.split(/\s+/).filter(word => word.length > 0).length;

    // Enhanced duration extraction with detailed logging
    console.log(`[AssemblyAI] Response fields:`, {
      audio_duration: transcript.audio_duration,
      duration: (transcript as any).duration,
      audio_duration_seconds: (transcript as any).audio_duration_seconds
    });

    let duration = 0;
    if (transcript.audio_duration && transcript.audio_duration > 0) {
      // AssemblyAI returns duration in milliseconds
      duration = Math.round(transcript.audio_duration / 1000);
      console.log(`[AssemblyAI] Duration extracted from audio_duration: ${duration}s (${transcript.audio_duration}ms)`);
    } else if ((transcript as any).duration && (transcript as any).duration > 0) {
      duration = Math.round((transcript as any).duration);
      console.log(`[AssemblyAI] Duration extracted from duration field: ${duration}s`);
    } else {
      console.warn(`[AssemblyAI] No valid duration found in response`);
      
      // Fallback: Use universal duration detection system
      try {
        const { getUniversalAudioDuration } = await import('./audio-converter.js');
        const extractedDuration = await getUniversalAudioDuration(audioSource, text);
        if (extractedDuration > 0) {
          duration = extractedDuration;
          console.log(`[AssemblyAI] Universal duration extraction: ${duration}s`);
        }
      } catch (error) {
        console.warn(`[AssemblyAI] Universal duration extraction failed:`, error instanceof Error ? error.message : String(error));
        // Final fallback: estimate from text
        const { estimateDurationFromText } = await import('./audio-converter.js');
        duration = estimateDurationFromText(text);
        console.log(`[AssemblyAI] Final fallback - estimated duration from text: ${duration}s`);
      }
    }

    return {
      originalText: text,
      duration,
      wordCount,
      processingTime,
      assemblyAiId: transcript.id,
      confidence: transcript.confidence || 0.95
    };
  } catch (error) {
    console.error("[AssemblyAI] Transcription error:", error);
    throw new Error(`AssemblyAI transcription failed: ${(error as any).message || error}`);
  }
}