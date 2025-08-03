import ffmpeg from 'fluent-ffmpeg';
import path from 'path';
import fs from 'fs';

export interface ConversionResult {
  mp3Path: string;
  duration: number;
}

/**
 * Convert audio/video file to MP3 format
 * Enhanced to handle all supported audio/video formats
 */
export async function convertToMp3(inputPath: string, outputDir: string = 'uploads/mp3'): Promise<ConversionResult> {
  return new Promise((resolve, reject) => {
    // Ensure output directory exists
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    const filename = path.basename(inputPath, path.extname(inputPath));
    const outputPath = path.join(outputDir, `${filename}_${Date.now()}.mp3`);
    const inputExtension = path.extname(inputPath).toLowerCase();

    console.log(`Converting ${inputPath} (${inputExtension}) to MP3...`);

    // Enhanced FFmpeg configuration for comprehensive format support
    const ffmpegCommand = ffmpeg(inputPath)
      .toFormat('mp3')
      .audioCodec('libmp3lame')
      .audioBitrate(128)
      .audioChannels(2)
      .audioFrequency(44100);

    // Add input format specific optimizations for all specified formats
    if (['.flv', '.3gp', '.avi'].includes(inputExtension)) {
      // Enhanced processing for complex video formats (FLV, 3GP, AVI)
      ffmpegCommand.inputOptions(['-avoid_negative_ts', 'make_zero']);
    }
    
    if (['.webm', '.ogg'].includes(inputExtension)) {
      // Optimize for WebM/OGG formats (both audio and video containers)
      ffmpegCommand.inputOptions(['-strict', '-2']);
    }

    if (['.mov', '.mp4', '.mpeg', '.mpg'].includes(inputExtension)) {
      // Optimize for QuickTime/MP4/MPEG formats - extract audio only
      ffmpegCommand.videoFilter('scale=0:0');
    }

    if (['.m4a', '.aac'].includes(inputExtension)) {
      // Optimize for M4A/AAC audio formats
      ffmpegCommand.inputOptions(['-acodec', 'aac']);
    }

    if (['.opus'].includes(inputExtension)) {
      // Optimize for OPUS audio format
      ffmpegCommand.inputOptions(['-acodec', 'libopus']);
    }

    if (['.flac'].includes(inputExtension)) {
      // Optimize for FLAC lossless audio format
      ffmpegCommand.inputOptions(['-acodec', 'flac']);
    }

    ffmpegCommand
      .on('start', (commandLine) => {
        console.log('FFmpeg command:', commandLine);
      })
      .on('progress', (progress) => {
        console.log(`Conversion progress: ${Math.round(progress.percent || 0)}%`);
      })
      .on('end', () => {
        console.log(`Conversion completed: ${outputPath}`);
        
        // Get duration of the converted file
        ffmpeg.ffprobe(outputPath, (err, metadata) => {
          if (err) {
            console.error('Error getting duration:', err);
            resolve({
              mp3Path: outputPath,
              duration: 0
            });
          } else {
            const duration = metadata.format.duration || 0;
            resolve({
              mp3Path: outputPath,
              duration: Math.round(duration)
            });
          }
        });
      })
      .on('error', (err) => {
        console.error('Conversion error:', err);
        reject(new Error(`Audio conversion failed: ${err.message}`));
      })
      .save(outputPath);
  });
}

/**
 * Get audio duration from file with multiple fallback methods
 */
export async function getAudioDuration(filePath: string): Promise<number> {
  // Method 1: Try format duration first
  try {
    const formatDuration = await getFormatDuration(filePath);
    if (formatDuration > 0) {
      return formatDuration;
    }
  } catch (error) {
    console.warn('Format duration failed:', error);
  }

  // Method 2: Try stream duration
  try {
    const streamDuration = await getStreamDuration(filePath);
    if (streamDuration > 0) {
      return streamDuration;
    }
  } catch (error) {
    console.warn('Stream duration failed:', error);
  }

  // Method 3: Calculate duration by decoding (slower but more reliable for WebM)
  try {
    const decodedDuration = await getDecodedDuration(filePath);
    if (decodedDuration > 0) {
      return decodedDuration;
    }
  } catch (error) {
    console.warn('Decoded duration failed:', error);
  }

  throw new Error('All duration detection methods failed');
}

/**
 * Get duration from format metadata
 */
function getFormatDuration(filePath: string): Promise<number> {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(filePath, (err, metadata) => {
      if (err) {
        reject(new Error(`Format probe failed: ${err.message}`));
      } else {
        const duration = metadata.format.duration;
        if (typeof duration === 'number' && !isNaN(duration) && duration > 0) {
          resolve(Math.round(duration));
        } else {
          reject(new Error('No valid format duration'));
        }
      }
    });
  });
}

/**
 * Get duration from stream metadata
 */
function getStreamDuration(filePath: string): Promise<number> {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(filePath, (err, metadata) => {
      if (err) {
        reject(new Error(`Stream probe failed: ${err.message}`));
      } else {
        if (metadata.streams && metadata.streams.length > 0) {
          for (const stream of metadata.streams) {
            if (stream.duration && !isNaN(parseFloat(stream.duration))) {
              const duration = parseFloat(stream.duration);
              if (duration > 0) {
                resolve(Math.round(duration));
                return;
              }
            }
          }
        }
        reject(new Error('No valid stream duration'));
      }
    });
  });
}

/**
 * Get duration by decoding the entire file (most reliable but slower)
 */
function getDecodedDuration(filePath: string): Promise<number> {
  return new Promise((resolve, reject) => {
    let duration = 0;
    
    ffmpeg(filePath)
      .format('null')
      .output('-')
      .on('progress', (progress) => {
        // Progress.timemark gives us the current position
        if (progress.timemark) {
          const timeParts = progress.timemark.split(':');
          const hours = parseInt(timeParts[0]) || 0;
          const minutes = parseInt(timeParts[1]) || 0;
          const seconds = parseFloat(timeParts[2]) || 0;
          duration = hours * 3600 + minutes * 60 + seconds;
        }
      })
      .on('end', () => {
        if (duration > 0) {
          resolve(Math.round(duration));
        } else {
          reject(new Error('Could not determine duration from decoding'));
        }
      })
      .on('error', (err) => {
        reject(new Error(`Decoding failed: ${err.message}`));
      })
      .run();
  });
}

/**
 * Universal duration detection system with multiple extraction methods
 */
export async function getUniversalAudioDuration(audioSource: string, fallbackText?: string): Promise<number> {
  console.log(`[Duration] Starting universal duration detection for: ${audioSource}`);
  
  // Method 1: FFprobe format metadata (most reliable)
  try {
    const formatDuration = await getFFprobeFormatDuration(audioSource);
    if (formatDuration > 0) {
      console.log(`[Duration] SUCCESS - Format metadata duration: ${formatDuration}s`);
      return formatDuration;
    }
  } catch (error) {
    console.warn('[Duration] Format metadata failed:', error instanceof Error ? error.message : String(error));
  }
  
  // Method 2: FFprobe stream metadata (fallback)
  try {
    const streamDuration = await getFFprobeStreamDuration(audioSource);
    if (streamDuration > 0) {
      console.log(`[Duration] SUCCESS - Stream metadata duration: ${streamDuration}s`);
      return streamDuration;
    }
  } catch (error) {
    console.warn('[Duration] Stream metadata failed:', error instanceof Error ? error.message : String(error));
  }
  
  // Method 3: FFprobe decoding duration (deep analysis)
  try {
    const decodeDuration = await getDurationByDecoding(audioSource);
    if (decodeDuration > 0) {
      console.log(`[Duration] SUCCESS - Decode analysis duration: ${decodeDuration}s`);
      return decodeDuration;
    }
  } catch (error) {
    console.warn('[Duration] Decode analysis failed:', error instanceof Error ? error.message : String(error));
  }
  
  // Method 4: Speech rate estimation (final fallback)
  if (fallbackText && fallbackText.trim().length > 0) {
    const estimatedDuration = estimateDurationFromText(fallbackText);
    console.log(`[Duration] FALLBACK - Speech rate estimation: ${estimatedDuration}s`);
    return estimatedDuration;
  }
  
  // Absolute fallback
  console.warn('[Duration] All methods failed, using minimum duration: 1s');
  return 1;
}

/**
 * FFprobe format metadata extraction
 */
async function getFFprobeFormatDuration(audioSource: string): Promise<number> {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(audioSource, (err, metadata) => {
      if (err) {
        reject(new Error(`FFprobe format error: ${err.message}`));
      } else if (metadata.format?.duration && metadata.format.duration > 0) {
        resolve(Math.round(metadata.format.duration));
      } else {
        reject(new Error('No format duration found'));
      }
    });
  });
}

/**
 * FFprobe stream metadata extraction
 */
async function getFFprobeStreamDuration(audioSource: string): Promise<number> {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(audioSource, (err, metadata) => {
      if (err) {
        reject(new Error(`FFprobe stream error: ${err.message}`));
      } else if (metadata.streams && metadata.streams.length > 0) {
        for (const stream of metadata.streams) {
          if (stream.codec_type === 'audio' && stream.duration && parseFloat(stream.duration) > 0) {
            resolve(Math.round(parseFloat(stream.duration)));
            return;
          }
        }
        reject(new Error('No stream duration found'));
      } else {
        reject(new Error('No streams found'));
      }
    });
  });
}

/**
 * FFprobe decoding duration extraction (most thorough)
 */
async function getDurationByDecoding(audioSource: string): Promise<number> {
  return new Promise((resolve, reject) => {
    let duration = 0;
    
    ffmpeg(audioSource)
      .format('null')
      .output('-')
      .on('progress', (progress) => {
        // Progress.timemark gives us the current position
        if (progress.timemark) {
          const timeParts = progress.timemark.split(':');
          const hours = parseInt(timeParts[0]) || 0;
          const minutes = parseInt(timeParts[1]) || 0;
          const seconds = parseFloat(timeParts[2]) || 0;
          duration = hours * 3600 + minutes * 60 + seconds;
        }
      })
      .on('end', () => {
        if (duration > 0) {
          resolve(Math.round(duration));
        } else {
          reject(new Error('Could not determine duration from decoding'));
        }
      })
      .on('error', (err) => {
        reject(new Error(`Decoding failed: ${err.message}`));
      })
      .run();
  });
}

/**
 * Legacy function for backward compatibility
 */
export async function getS3AudioDuration(s3Url: string): Promise<number> {
  return getUniversalAudioDuration(s3Url);
}

/**
 * Estimate duration from transcription using speech rate
 */
export function estimateDurationFromText(text: string, averageWPM: number = 150): number {
  const words = text.trim().split(/\s+/).filter(word => word.length > 0).length;
  const estimatedSeconds = Math.round((words / averageWPM) * 60);
  console.log(`[Duration] Estimated duration from ${words} words: ${estimatedSeconds}s (${averageWPM} WPM)`);
  return Math.max(1, estimatedSeconds); // Minimum 1 second
}

/**
 * Clean up temporary files
 */
export function cleanupFile(filePath: string): void {
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      console.log(`Cleaned up temporary file: ${filePath}`);
    }
  } catch (error) {
    console.error(`Error cleaning up file ${filePath}:`, error);
  }
}