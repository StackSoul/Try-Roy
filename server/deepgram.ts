import { createClient, DeepgramResponse } from "@deepgram/sdk";
import fs from "fs";
import path from "path";
import { usageTracker } from "./usage-tracker.js";

export interface WordTiming {
  word: string;
  start: number;
  end: number;
  confidence: number;
}

export interface TranscriptionResult {
  text: string;
  duration: number;
  confidence?: number;
  wordCount?: number;
  words?: WordTiming[];
}

// Initialize Deepgram client with enhanced configuration for 6x parallel processing
const deepgram = createClient(process.env.DEEPGRAM_API_KEY || "");

// Enhanced rate limiting for 6x concurrent API calls
let activeRequests = 0;
const MAX_CONCURRENT_REQUESTS = 6; // Match ChunkManager.MAX_PARALLEL_CHUNKS
const requestQueue: Array<() => void> = [];

// Debug API key configuration
if (!process.env.DEEPGRAM_API_KEY) {
  console.warn("DEEPGRAM_API_KEY not found in environment variables");
} else {
  console.log(`Deepgram API key configured: ${process.env.DEEPGRAM_API_KEY.substring(0, 8)}...`);
  console.log(`[Deepgram] Optimized for 6x parallel processing with rate limiting`);
}

/**
 * Rate limiting wrapper for 6x parallel processing
 */
async function withRateLimit<T>(operation: () => Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const executeRequest = async () => {
      if (activeRequests >= MAX_CONCURRENT_REQUESTS) {
        // Queue the request if we're at the limit
        requestQueue.push(() => executeRequest());
        return;
      }
      
      activeRequests++;
      console.log(`[Deepgram] Active requests: ${activeRequests}/${MAX_CONCURRENT_REQUESTS}`);
      
      try {
        const result = await operation();
        resolve(result);
      } catch (error) {
        reject(error);
      } finally {
        activeRequests--;
        // Process next request from queue
        if (requestQueue.length > 0) {
          const nextRequest = requestQueue.shift();
          if (nextRequest) {
            nextRequest();
          }
        }
      }
    };
    
    executeRequest();
  });
}

/**
 * Transcribe audio file using Deepgram Nova-2 model
 * Enhanced for 6x parallel processing with rate limiting and error handling
 */
export async function transcribeWithDeepgram(
  audioInput: string | Buffer, 
  originalFilename: string,
  options: {
    model?: string;
    language?: string;
    smartFormat?: boolean;
    punctuate?: boolean;
    diarize?: boolean;
    userId?: number;
  } = {}
): Promise<TranscriptionResult> {
  return await withRateLimit(async () => {
    try {
      console.log(`[Deepgram] Starting transcription for: ${originalFilename} (6x parallel processing)`);
      
      // Handle both file paths and buffers
      const audioBuffer = typeof audioInput === 'string' 
        ? fs.readFileSync(audioInput)
        : audioInput;
    
    // Detect file format for enhanced processing
    const fileExtension = typeof audioInput === 'string' 
      ? path.extname(audioInput).toLowerCase()
      : path.extname(originalFilename).toLowerCase();
    
    console.log(`[Deepgram] Processing ${fileExtension} format file`);
    
    // Enhanced Deepgram transcription options with format-specific optimizations
    const transcriptionOptions = {
      model: options.model || "nova-2",
      language: options.language || "en",
      smart_format: options.smartFormat ?? true,
      punctuate: options.punctuate ?? true,
      diarize: options.diarize ?? false,
      words: true,  // Enable word-level timestamps
      // Enhanced audio processing for video formats
      ...(isVideoFormat(fileExtension) && {
        encoding: 'linear16',
        sample_rate: 16000,
        channels: 1
      })
    };

    // Helper function to detect video formats
    function isVideoFormat(ext: string): boolean {
      return ['.mp4', '.mpeg', '.mpg', '.mov', '.avi', '.webm', '.3gp', '.flv'].includes(ext);
    }

    console.log(`Deepgram options:`, {
      model: transcriptionOptions.model,
      language: transcriptionOptions.language,
      smart_format: transcriptionOptions.smart_format,
      punctuate: transcriptionOptions.punctuate
    });

    // Start transcription
    const startTime = Date.now();
    
    const response = await deepgram.listen.prerecorded.transcribeFile(
      audioBuffer,
      transcriptionOptions
    );

    const processingTime = Date.now() - startTime;
    console.log(`Deepgram processing completed in ${processingTime}ms`);

    // Extract transcription results with detailed logging
    const result = response.result as any;
    console.log('Deepgram response structure:', JSON.stringify(result, null, 2));
    
    if (!result?.results?.channels?.[0]?.alternatives?.[0]) {
      console.log('Deepgram response details:', {
        hasResult: !!result,
        hasResults: !!result?.results,
        hasChannels: !!result?.results?.channels,
        channelsLength: result?.results?.channels?.length,
        hasAlternatives: !!result?.results?.channels?.[0]?.alternatives,
        alternativesLength: result?.results?.channels?.[0]?.alternatives?.length
      });
      throw new Error("No transcription results returned from Deepgram");
    }

    const alternative = result.results.channels[0].alternatives[0];
    const transcript = alternative.transcript || "";
    
    // Calculate duration from metadata or estimate
    const duration = result.metadata?.duration || 0;
    const confidence = alternative.confidence || 0;
    const wordCount = transcript.trim().split(/\s+/).filter((word: string) => word.length > 0).length;

    // Extract word-level timing data if available
    let words: WordTiming[] = [];
    try {
      if (alternative.words && Array.isArray(alternative.words)) {
        words = alternative.words.map((word: any) => ({
          word: word.word || '',
          start: word.start || 0,
          end: word.end || 0,
          confidence: word.confidence || 0
        }));
        console.log(`Extracted ${words.length} word timings`);
      }
    } catch (wordError) {
      console.warn('Failed to extract word timings:', wordError);
    }

    console.log(`Transcription stats:`, {
      duration: `${duration.toFixed(2)}s`,
      confidence: `${(confidence * 100).toFixed(1)}%`,
      wordCount,
      charactersCount: transcript.length,
      hasWordTimings: words.length > 0
    });

    // Calculate estimated cost (Nova-2 pricing: $0.0043/minute)
    const costPerMinute = 0.0043;
    const estimatedCost = (duration / 60) * costPerMinute;
    console.log(`Estimated cost: $${estimatedCost.toFixed(4)}`);

    // Track usage if userId is provided
    if (options.userId) {
      try {
        await usageTracker.trackTranscriptionUsage(
          options.userId,
          Math.ceil(duration / 60), // Convert to minutes
          'file_transcription',
          {
            filename: originalFilename,
            model: transcriptionOptions.model,
            language: transcriptionOptions.language,
            confidence,
            wordCount,
            processingTime
          }
        );
      } catch (trackingError) {
        console.error('Error tracking transcription usage:', trackingError);
        // Don't fail the transcription if tracking fails
      }
    }

    return {
      text: transcript,
      duration: Math.ceil(duration),
      confidence,
      wordCount,
      words: words.length > 0 ? words : undefined
    };

    } catch (error: unknown) {
      console.error("Deepgram transcription error:", error);
      
      // Provide detailed error information
      if (error instanceof Error) {
        if (error.message.includes("401") || error.message.includes("unauthorized")) {
          throw new Error("Deepgram API key is invalid or missing. Please check your DEEPGRAM_API_KEY environment variable.");
        } else if (error.message.includes("400")) {
          throw new Error("Invalid audio format or corrupted file. Please try a different audio file.");
        } else if (error.message.includes("429")) {
          throw new Error("Deepgram API rate limit exceeded. Please try again in a few moments.");
        } else if (error.message.includes("500")) {
          throw new Error("Deepgram service is temporarily unavailable. Please try again later.");
        }
      }
      
      throw new Error(`Deepgram transcription failed: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
  });
}

/**
 * Transcribe audio buffer (for real-time recording)
 * Optimized for streaming and live audio
 */
export async function transcribeAudioBuffer(
  audioBuffer: Buffer,
  options: {
    model?: string;
    language?: string;
    interim?: boolean;
  } = {}
): Promise<TranscriptionResult> {
  try {
    console.log(`Starting Deepgram buffer transcription, size: ${audioBuffer.length} bytes`);
    
    const transcriptionOptions = {
      model: options.model || "nova-2",
      language: options.language || "en",
      smart_format: true,
      punctuate: true,
      interim_results: options.interim ?? false,
      encoding: "linear16",
      sample_rate: 16000,
      channels: 1
    };

    const response = await deepgram.listen.prerecorded.transcribeFile(
      audioBuffer,
      transcriptionOptions
    );

    const result = response.result as any;
    
    if (!result?.results?.channels?.[0]?.alternatives?.[0]) {
      return {
        text: "",
        duration: 0,
        confidence: 0,
        wordCount: 0
      };
    }

    const alternative = result.results.channels[0].alternatives[0];
    const transcript = alternative.transcript || "";
    const duration = result.metadata?.duration || 0;
    const confidence = alternative.confidence || 0;
    const wordCount = transcript.trim().split(/\s+/).filter((word: string) => word.length > 0).length;

    return {
      text: transcript,
      duration: Math.ceil(duration),
      confidence,
      wordCount
    };

  } catch (error: unknown) {
    console.error("Deepgram buffer transcription error:", error);
    throw new Error(`Buffer transcription failed: ${error instanceof Error ? error.message : "Unknown error"}`);
  }
}

/**
 * Get supported audio formats
 */
export function getSupportedFormats(): string[] {
  return [
    'mp3', 'mp4', 'm4a', 'wav', 'flac', 'opus', 'ogg', 'webm', 'aac',
    'avi', 'mov', 'wmv', 'mpeg', '3gp', 'amr', 'wma'
  ];
}

/**
 * Calculate transcription cost estimate
 */
export function calculateDeepgramCost(durationMinutes: number, model: string = "nova-2"): number {
  const costs = {
    "nova-2": 0.0043,
    "nova": 0.0048,
    "enhanced": 0.0075,
    "base": 0.004
  };
  
  const costPerMinute = costs[model as keyof typeof costs] || 0.0043;
  return durationMinutes * costPerMinute;
}

export { deepgram };