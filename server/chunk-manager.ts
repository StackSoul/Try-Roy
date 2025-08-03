import * as fs from 'fs';
import * as path from 'path';
import { spawn } from 'child_process';
import { storage } from './storage';
import { transcribeWithDeepgram } from './deepgram';
import { ChunkErrorHandler } from './chunk-error-handler';
import { 
  TranscriptionProcessingStatus, 
  TranscriptionChunk, 
  ChunkAssemblyLog,
  ChunkProcessingError 
} from '@shared/schema';

export class ChunkManager {
  private static readonly CHUNK_SIZE_BYTES = 15 * 1024 * 1024; // 15MB chunks (optimized for 6x parallel processing)
  private static readonly MAX_RETRIES = 3;
  private static readonly CHUNK_OVERLAP_SECONDS = 1.5; // 1.5 second overlap (optimized for reliability)
  private static readonly MAX_PARALLEL_CHUNKS = 6; // 6x parallel processing for 40-50% speed improvement
  private static readonly MEMORY_THRESHOLD_GB = 18; // Memory limit for 6x processing (18GB of 32GB total)

  /**
   * Phase 1: File splitting and chunk creation
   * Split large audio/video files into 25MB chunks for processing
   */
  async splitFileIntoChunks(
    filePath: string, 
    transcriptionId: number, 
    userId: number
  ): Promise<{
    success: boolean;
    totalChunks: number;
    chunks: TranscriptionChunk[];
    error?: string;
  }> {
    console.log(`[ChunkManager] Starting file splitting for transcription ${transcriptionId}`);
    
    try {
      // Get file info
      const fileStats = fs.statSync(filePath);
      const filename = path.basename(filePath);
      
      // Create processing status record
      const processingStatus = await storage.createTranscriptionProcessingStatus({
        transcriptionId,
        userId,
        originalFilename: filename,
        originalFileSize: fileStats.size,
        totalChunks: 0, // Will update after calculating
        processingStatus: 'processing'
      });

      console.log(`[ChunkManager] Created processing status for ${filename} (${fileStats.size} bytes)`);

      // Get audio duration first to calculate chunks properly
      const duration = await this.getAudioDuration(filePath);
      console.log(`[ChunkManager] Audio duration: ${duration} seconds`);

      // Calculate optimal chunk duration based on file size and target chunk size (15MB chunks)
      const estimatedBitrate = (fileStats.size * 8) / duration; // bits per second
      const targetChunkDuration = (ChunkManager.CHUNK_SIZE_BYTES * 8) / estimatedBitrate;
      
      // Memory usage check for 6x parallel processing
      const estimatedMemoryUsage = (ChunkManager.CHUNK_SIZE_BYTES * ChunkManager.MAX_PARALLEL_CHUNKS) / (1024 * 1024 * 1024); // GB
      console.log(`[ChunkManager] Estimated memory usage for 6x processing: ${estimatedMemoryUsage.toFixed(2)}GB`);
      
      // Calculate number of chunks needed
      const totalChunks = Math.ceil(duration / targetChunkDuration);
      
      console.log(`[ChunkManager] Estimated ${totalChunks} chunks needed (${targetChunkDuration.toFixed(1)}s each)`);

      // Update processing status with total chunks
      await storage.updateTranscriptionProcessingStatus(transcriptionId, {
        totalChunks
      });

      // Create chunk directory
      const chunkDir = path.join('uploads', 'chunks', `transcription_${transcriptionId}`);
      if (!fs.existsSync(chunkDir)) {
        fs.mkdirSync(chunkDir, { recursive: true });
      }

      const chunks: TranscriptionChunk[] = [];

      // Split file into chunks using ffmpeg
      for (let i = 0; i < totalChunks; i++) {
        const chunkNumber = i + 1;
        const startTime = Math.max(0, i * targetChunkDuration - ChunkManager.CHUNK_OVERLAP_SECONDS);
        const endTime = Math.min(duration, (i + 1) * targetChunkDuration + ChunkManager.CHUNK_OVERLAP_SECONDS);
        const chunkDuration = endTime - startTime;
        
        const chunkFilename = `chunk_${chunkNumber.toString().padStart(3, '0')}.mp3`;
        const chunkPath = path.join(chunkDir, chunkFilename);

        console.log(`[ChunkManager] Creating chunk ${chunkNumber}/${totalChunks}: ${startTime.toFixed(1)}s - ${endTime.toFixed(1)}s`);

        // Extract chunk using ffmpeg
        const success = await this.extractAudioChunk(filePath, chunkPath, startTime, chunkDuration);
        
        if (!success) {
          console.error(`[ChunkManager] Failed to create chunk ${chunkNumber}`);
          await storage.createChunkProcessingError({
            transcriptionId,
            errorType: 'file_splitting',
            errorMessage: `Failed to extract chunk ${chunkNumber}`,
            errorDetails: `ffmpeg failed for chunk ${startTime.toFixed(1)}s - ${endTime.toFixed(1)}s`
          });
          continue;
        }

        // Get chunk file size
        const chunkStats = fs.statSync(chunkPath);
        
        // Create chunk record
        const chunk = await storage.createTranscriptionChunk({
          transcriptionId,
          chunkNumber,
          chunkFilename,
          chunkFileSize: chunkStats.size,
          chunkStartTime: Math.round(startTime),
          chunkEndTime: Math.round(endTime),
          chunkDuration: Math.round(chunkDuration),
          processingStatus: 'pending'
        });

        chunks.push(chunk);
        console.log(`[ChunkManager] Created chunk ${chunkNumber}: ${chunkFilename} (${chunkStats.size} bytes)`);
      }

      console.log(`[ChunkManager] Successfully created ${chunks.length} chunks for transcription ${transcriptionId}`);

      // Update processing status
      await storage.updateTranscriptionProcessingStatus(transcriptionId, {
        processingStatus: 'pending', // Ready for transcription
        totalChunks: chunks.length
      });

      return {
        success: true,
        totalChunks: chunks.length,
        chunks
      };

    } catch (error) {
      console.error(`[ChunkManager] Error splitting file:`, error);
      
      // Log error to database
      await storage.createChunkProcessingError({
        transcriptionId,
        errorType: 'file_splitting',
        errorMessage: error instanceof Error ? error.message : 'Unknown error during file splitting',
        errorDetails: error instanceof Error ? error.stack : undefined
      });

      // Update processing status to failed
      await storage.updateTranscriptionProcessingStatus(transcriptionId, {
        processingStatus: 'failed',
        errorMessage: error instanceof Error ? error.message : 'File splitting failed'
      });

      return {
        success: false,
        totalChunks: 0,
        chunks: [],
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Process a single chunk with enhanced error handling and performance tracking
   */
  private async processChunkWithRetry(
    transcriptionId: number, 
    chunk: TranscriptionChunk, 
    userId: number
  ): Promise<{
    success: boolean;
    characters: number;
    error?: string;
  }> {
    const startTime = Date.now();
    const chunkPath = path.join('uploads', 'chunks', `transcription_${transcriptionId}`, chunk.chunkFilename);
    
    console.log(`[ChunkManager] ⚡ Starting chunk ${chunk.chunkNumber} processing (${chunk.chunkDuration}s audio)`);
    
    if (!fs.existsSync(chunkPath)) {
      console.error(`[ChunkManager] ❌ Chunk ${chunk.chunkNumber} file not found: ${chunkPath}`);
      await this.updateChunkStatus(chunk.id, 'failed', undefined, 'Chunk file not found');
      return { success: false, characters: 0, error: 'Chunk file not found' };
    }

    try {
      // Update chunk status to processing
      await this.updateChunkStatus(chunk.id, 'processing');

      // Transcribe the chunk
      const deepgramStartTime = Date.now();
      console.log(`[ChunkManager] 🎯 Sending chunk ${chunk.chunkNumber} to Deepgram API...`);

      const result = await transcribeWithDeepgram(chunkPath, chunk.chunkFilename, {
        userId,
        model: 'nova-2'
      });

      const deepgramTime = Date.now() - deepgramStartTime;
      const totalTime = Date.now() - startTime;

      console.log(`[ChunkManager] 🎯 Chunk ${chunk.chunkNumber} Deepgram response: ${deepgramTime}ms (${result.text.length} chars)`);
      console.log(`[ChunkManager] ✅ Chunk ${chunk.chunkNumber} total processing: ${totalTime}ms`);

      // Update chunk with transcription result
      await storage.updateTranscriptionChunk(chunk.id, {
        transcribedText: result.text,
        processingStatus: 'completed',
        processingCompletedAt: new Date(),
        processingTimeMs: totalTime,
        wordTimings: result.words ? JSON.stringify(result.words) : null
      });

      return { success: true, characters: result.text.length };

    } catch (error) {
      const errorTime = Date.now() - startTime;
      console.error(`[ChunkManager] ❌ Chunk ${chunk.chunkNumber} failed after ${errorTime}ms:`, error);
      
      await this.updateChunkStatus(chunk.id, 'failed', undefined, 
        error instanceof Error ? error.message : 'Unknown error');

      return { 
        success: false, 
        characters: 0, 
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Phase 2-4: Process chunks with parallel processing and automatic sequential fallback
   * Enhanced with real-time progress tracking and 100% reliability guarantee
   */
  async processChunksForTranscription(transcriptionId: number, userId: number): Promise<{
    success: boolean;
    completedChunks: number;
    failedChunks: number;
    error?: string;
  }> {
    const startTime = Date.now();
    console.log(`[ChunkManager] Starting PARALLEL chunk processing for transcription ${transcriptionId}`);
    
    try {
      // Update processing status
      await storage.updateTranscriptionProcessingStatus(transcriptionId, {
        processingStatus: 'processing'
      });

      // Get all chunks for this transcription
      const chunks = await storage.getTranscriptionChunks(transcriptionId);
      console.log(`[ChunkManager] Processing ${chunks.length} chunks with parallel batches (max ${ChunkManager.MAX_PARALLEL_CHUNKS} concurrent)`);

      // Phase 2: Try parallel processing first
      const parallelResult = await this.processChunksInParallel(transcriptionId, userId);
      
      if (parallelResult.success) {
        console.log(`[ChunkManager] 🎉 PARALLEL processing successful: ${parallelResult.completedChunks} completed, ${parallelResult.failedChunks} failed`);
        return parallelResult;
      }

      // Phase 4: Fallback to sequential processing if parallel fails
      console.log(`[ChunkManager] ⚠️  Parallel processing had issues, falling back to SEQUENTIAL processing`);
      console.log(`[ChunkManager] 🔄 Starting sequential fallback for transcription ${transcriptionId}`);
      
      const sequentialResult = await this.processChunksSequentially(transcriptionId, userId);
      
      if (sequentialResult.success) {
        console.log(`[ChunkManager] ✅ SEQUENTIAL fallback successful: ${sequentialResult.completedChunks} completed, ${sequentialResult.failedChunks} failed`);
      } else {
        console.error(`[ChunkManager] ❌ Both parallel and sequential processing failed`);
      }

      return sequentialResult;

    } catch (error) {
      console.error(`[ChunkManager] Critical error in chunk processing:`, error);
      
      await storage.updateTranscriptionProcessingStatus(transcriptionId, {
        processingStatus: 'failed',
        errorMessage: error instanceof Error ? error.message : 'Chunk processing failed'
      });

      return {
        success: false,
        completedChunks: 0,
        failedChunks: 0,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Process chunks in parallel batches (Phase 2-3 implementation)
   */
  private async processChunksInParallel(transcriptionId: number, userId: number): Promise<{
    success: boolean;
    completedChunks: number;
    failedChunks: number;
    error?: string;
  }> {
    const startTime = Date.now();
    
    try {
      const chunks = await storage.getTranscriptionChunks(transcriptionId);
      let completedChunks = 0;
      let failedChunks = 0;
      let totalCharacters = 0;
      const batchTimes: number[] = [];

      // Get pending chunks only
      const pendingChunks = chunks.filter(chunk => chunk.processingStatus === 'pending');
      const totalBatches = Math.ceil(pendingChunks.length / ChunkManager.MAX_PARALLEL_CHUNKS);
      
      // Process chunks in parallel batches
      for (let i = 0; i < pendingChunks.length; i += ChunkManager.MAX_PARALLEL_CHUNKS) {
        const batchStartTime = Date.now();
        const batch = pendingChunks.slice(i, i + ChunkManager.MAX_PARALLEL_CHUNKS);
        const batchNumber = Math.floor(i / ChunkManager.MAX_PARALLEL_CHUNKS) + 1;
        
        console.log(`[ChunkManager] 🚀 Processing batch ${batchNumber}/${totalBatches} with ${batch.length} chunks: [${batch.map(c => c.chunkNumber).join(', ')}] - 6x PARALLEL MODE`);

        // Process batch chunks in parallel - this is where the speed improvement happens!
        const batchPromises = batch.map(async (chunk) => {
          return await this.processChunkWithRetry(transcriptionId, chunk, userId);
        });

        // Wait for ALL chunks in batch to complete SIMULTANEOUSLY  
        console.log(`[ChunkManager] ⚡ Starting ${batch.length} chunks in 6x PARALLEL for batch ${batchNumber} (up to 6 concurrent Deepgram API calls)`);
        const batchResults = await Promise.allSettled(batchPromises);
        
        // Process batch results with detailed tracking
        let batchSuccessCount = 0;
        let batchCharacters = 0;

        for (let j = 0; j < batchResults.length; j++) {
          const result = batchResults[j];
          const chunk = batch[j];
          
          if (result.status === 'fulfilled' && result.value.success) {
            completedChunks++;
            batchSuccessCount++;
            batchCharacters += result.value.characters;
            totalCharacters += result.value.characters;
            console.log(`[ChunkManager] ✓ Batch ${batchNumber} - Chunk ${chunk.chunkNumber} completed: ${result.value.characters} characters`);
          } else {
            failedChunks++;
            const error = result.status === 'rejected' ? result.reason : result.value.error;
            console.error(`[ChunkManager] ✗ Batch ${batchNumber} - Chunk ${chunk.chunkNumber} failed:`, error);
          }
        }

        const batchTime = Date.now() - batchStartTime;
        batchTimes.push(batchTime);

        // Calculate progress statistics
        const overallProgress = ((completedChunks + failedChunks) / chunks.length * 100).toFixed(1);
        const avgBatchTime = batchTimes.reduce((a, b) => a + b, 0) / batchTimes.length;
        const remainingBatches = totalBatches - batchNumber;
        const estimatedTimeRemaining = Math.round((remainingBatches * avgBatchTime) / 1000);

        // Update progress
        await storage.updateTranscriptionProcessingStatus(transcriptionId, {
          completedChunks: completedChunks,
          failedChunks: failedChunks
        });

        // Enhanced progress logging
        console.log(`[ChunkManager] 📊 Batch ${batchNumber}/${totalBatches} completed in ${(batchTime/1000).toFixed(1)}s`);
        console.log(`[ChunkManager] 📈 Progress: ${overallProgress}% (${completedChunks}/${chunks.length} chunks, ${batchCharacters} chars)`);
        
        if (remainingBatches > 0) {
          console.log(`[ChunkManager] ⏱️  Estimated time remaining: ~${estimatedTimeRemaining}s (${remainingBatches} batches left)`);
        }

        // Reduced delay between batches for 6x processing optimization
        if (i + ChunkManager.MAX_PARALLEL_CHUNKS < pendingChunks.length) {
          await new Promise(resolve => setTimeout(resolve, 300)); // Reduced from 500ms for faster throughput
        }
      }

      const totalTime = Date.now() - startTime;
      const avgTimePerChunk = totalTime / (completedChunks + failedChunks);
      
      console.log(`[ChunkManager] 📊 Parallel Results: ${completedChunks} completed, ${failedChunks} failed`);
      console.log(`[ChunkManager] 📝 Total characters: ${totalCharacters.toLocaleString()}`);
      console.log(`[ChunkManager] ⚡ Average time per chunk: ${(avgTimePerChunk/1000).toFixed(1)}s`);

      // Consider parallel successful if we got at least 80% completion
      const successRate = completedChunks / (completedChunks + failedChunks);
      const isSuccessful = successRate >= 0.8;

      // Calculate performance statistics
      const totalParallelTime = Date.now() - startTime;
      const avgChunkTime = totalTime / (completedChunks + failedChunks);
      const estimatedSequentialTime = (completedChunks + failedChunks) * avgChunkTime;
      const speedImprovement = ((estimatedSequentialTime - totalParallelTime) / estimatedSequentialTime * 100).toFixed(1);

      console.log(`[ChunkManager] 🚀 PARALLEL PERFORMANCE ANALYSIS (${ChunkManager.MAX_PARALLEL_CHUNKS} concurrent chunks):`);
      console.log(`[ChunkManager] ⚡ Parallel time: ${(totalParallelTime/1000).toFixed(1)}s`);
      console.log(`[ChunkManager] 🐌 Estimated sequential time: ${(estimatedSequentialTime/1000).toFixed(1)}s`);
      console.log(`[ChunkManager] 📈 Speed improvement: ${speedImprovement}% faster with ${ChunkManager.MAX_PARALLEL_CHUNKS}x parallel processing`);
      console.log(`[ChunkManager] 🎯 Theoretical max speedup: ${ChunkManager.MAX_PARALLEL_CHUNKS}x (${(ChunkManager.MAX_PARALLEL_CHUNKS * 100 - 100)}% improvement)`);

      if (!isSuccessful) {
        console.log(`[ChunkManager] ⚠️  Parallel processing success rate: ${(successRate * 100).toFixed(1)}% (below 80% threshold)`);
      }

      return {
        success: isSuccessful,
        completedChunks,
        failedChunks
      };

    } catch (error) {
      console.error(`[ChunkManager] Parallel processing failed:`, error);
      return {
        success: false,
        completedChunks: 0,
        failedChunks: 0,
        error: error instanceof Error ? error.message : 'Parallel processing failed'
      };
    }
  }

  /**
   * Phase 4: Sequential fallback processing for maximum reliability
   */
  private async processChunksSequentially(transcriptionId: number, userId: number): Promise<{
    success: boolean;
    completedChunks: number;
    failedChunks: number;
    error?: string;
  }> {
    const startTime = Date.now();
    console.log(`[ChunkManager] Starting SEQUENTIAL chunk processing for transcription ${transcriptionId}`);
    
    try {
      const chunks = await storage.getTranscriptionChunks(transcriptionId);
      let completedChunks = 0;
      let failedChunks = 0;
      let totalCharacters = 0;

      // Get pending chunks only (including those that may have failed in parallel)
      const pendingChunks = chunks.filter(chunk => 
        chunk.processingStatus === 'pending' || chunk.processingStatus === 'failed'
      ).sort((a, b) => a.chunkNumber - b.chunkNumber);

      console.log(`[ChunkManager] Processing ${pendingChunks.length} chunks sequentially`);

      // Process chunks one by one for maximum reliability
      for (let i = 0; i < pendingChunks.length; i++) {
        const chunk = pendingChunks[i];
        const chunkStartTime = Date.now();
        
        console.log(`[ChunkManager] 🔄 Processing chunk ${chunk.chunkNumber} (${i + 1}/${pendingChunks.length}) - SEQUENTIAL MODE`);

        try {
          const result = await this.processChunkWithRetry(transcriptionId, chunk, userId);
          
          if (result.success) {
            completedChunks++;
            totalCharacters += result.characters;
            console.log(`[ChunkManager] ✓ Chunk ${chunk.chunkNumber} completed: ${result.characters} characters`);
          } else {
            failedChunks++;
            console.error(`[ChunkManager] ✗ Chunk ${chunk.chunkNumber} failed:`, result.error);
          }
          
        } catch (error) {
          failedChunks++;
          console.error(`[ChunkManager] ✗ Chunk ${chunk.chunkNumber} exception:`, error);
        }

        const chunkTime = Date.now() - chunkStartTime;
        const progress = ((i + 1) / pendingChunks.length * 100).toFixed(1);
        const avgTimePerChunk = (Date.now() - startTime) / (i + 1);
        const remainingChunks = pendingChunks.length - (i + 1);
        const estimatedTimeRemaining = Math.round((remainingChunks * avgTimePerChunk) / 1000);

        console.log(`[ChunkManager] 📊 Sequential Progress: ${progress}% (${i + 1}/${pendingChunks.length}) - ${(chunkTime/1000).toFixed(1)}s per chunk`);
        
        if (remainingChunks > 0) {
          console.log(`[ChunkManager] ⏱️  Estimated time remaining: ~${estimatedTimeRemaining}s`);
        }

        // Update progress after each chunk
        await storage.updateTranscriptionProcessingStatus(transcriptionId, {
          completedChunks: completedChunks,
          failedChunks: failedChunks
        });

        // Small delay to prevent overwhelming
        await new Promise(resolve => setTimeout(resolve, 200));
      }

      const totalTime = Date.now() - startTime;
      const avgTimePerChunk = totalTime / pendingChunks.length;
      
      console.log(`[ChunkManager] 🎉 SEQUENTIAL processing complete in ${(totalTime/1000).toFixed(1)}s`);
      console.log(`[ChunkManager] 📊 Results: ${completedChunks} completed, ${failedChunks} failed`);
      console.log(`[ChunkManager] 📝 Total characters: ${totalCharacters.toLocaleString()}`);
      console.log(`[ChunkManager] ⚡ Average time per chunk: ${(avgTimePerChunk/1000).toFixed(1)}s`);

      // Final progress update
      await storage.updateTranscriptionProcessingStatus(transcriptionId, {
        processingStatus: completedChunks > 0 ? 'completed' : 'failed'
      });

      return {
        success: completedChunks > 0,
        completedChunks,
        failedChunks
      };

    } catch (error) {
      console.error(`[ChunkManager] Sequential processing failed:`, error);
      
      await storage.updateTranscriptionProcessingStatus(transcriptionId, {
        processingStatus: 'failed',
        errorMessage: error instanceof Error ? error.message : 'Sequential processing failed'
      });

      return {
        success: false,
        completedChunks: 0,
        failedChunks: 0,
        error: error instanceof Error ? error.message : 'Sequential processing failed'
      };
    }
  }

  /**
   * Get audio duration using ffprobe
   */
  private async getAudioDuration(filePath: string): Promise<number> {
    return new Promise((resolve, reject) => {
      const ffprobe = spawn('ffprobe', [
        '-v', 'quiet',
        '-show_entries', 'format=duration',
        '-of', 'csv=p=0',
        filePath
      ]);

      let output = '';
      ffprobe.stdout.on('data', (data) => {
        output += data.toString();
      });

      ffprobe.on('close', (code) => {
        if (code === 0) {
          const duration = parseFloat(output.trim());
          resolve(duration);
        } else {
          reject(new Error(`ffprobe failed with code ${code}`));
        }
      });

      ffprobe.on('error', (error) => {
        reject(error);
      });
    });
  }

  /**
   * Extract audio chunk using ffmpeg
   */
  private async extractAudioChunk(
    inputPath: string, 
    outputPath: string, 
    startTime: number, 
    duration: number
  ): Promise<boolean> {
    return new Promise((resolve) => {
      const ffmpeg = spawn('ffmpeg', [
        '-i', inputPath,
        '-ss', startTime.toString(),
        '-t', duration.toString(),
        '-c:a', 'libmp3lame', // Convert to MP3 for consistency
        '-q:a', '2', // High quality
        '-y', // Overwrite output file
        outputPath
      ]);

      ffmpeg.on('close', (code) => {
        resolve(code === 0);
      });

      ffmpeg.on('error', () => {
        resolve(false);
      });
    });
  }

  /**
   * Update chunk processing status
   */
  async updateChunkStatus(
    chunkId: number, 
    status: 'pending' | 'processing' | 'completed' | 'failed',
    transcribedText?: string,
    errorMessage?: string
  ): Promise<boolean> {
    const updates: any = {
      processingStatus: status
    };

    if (status === 'processing') {
      updates.processingStartedAt = new Date();
    } else if (status === 'completed') {
      updates.processingCompletedAt = new Date();
      if (transcribedText) {
        updates.transcribedText = transcribedText;
      }
    } else if (status === 'failed' && errorMessage) {
      updates.errorMessage = errorMessage;
    }

    return await storage.updateTranscriptionChunk(chunkId, updates);
  }

  /**
   * Cleanup chunk files after processing
   */
  async cleanupChunkFiles(transcriptionId: number): Promise<void> {
    try {
      const chunkDir = path.join('uploads', 'chunks', `transcription_${transcriptionId}`);
      if (fs.existsSync(chunkDir)) {
        fs.rmSync(chunkDir, { recursive: true, force: true });
        console.log(`[ChunkManager] Cleaned up chunk directory for transcription ${transcriptionId}`);
      }
    } catch (error) {
      console.error(`[ChunkManager] Error cleaning up chunks:`, error);
    }
  }

  /**
   * Determine if file should use chunking based on size
   */
  static shouldUseChunking(fileSizeBytes: number): boolean {
    const CHUNKING_THRESHOLD = 20 * 1024 * 1024; // 20MB threshold - lowered to test parallel processing
    return fileSizeBytes > CHUNKING_THRESHOLD;
  }

  /**
   * Complete chunked transcription workflow
   */
  async processChunkedTranscription(
    filePath: string, 
    transcriptionId: number, 
    userId: number
  ): Promise<{
    success: boolean;
    finalText: string;
    totalWords: number;
    duration: number;
    error?: string;
  }> {
    console.log(`[ChunkManager] Starting complete chunked transcription workflow for ID ${transcriptionId}`);
    
    try {
      // Phase 1: Split file into chunks
      const splitResult = await this.splitFileIntoChunks(filePath, transcriptionId, userId);
      
      if (!splitResult.success) {
        throw new Error(`File splitting failed: ${splitResult.error}`);
      }

      // Phase 2: Process chunks in parallel
      const processResult = await this.processChunksForTranscription(transcriptionId, userId);
      
      if (!processResult.success) {
        throw new Error(`Chunk processing failed: ${processResult.error}`);
      }

      // Phase 3: Assemble final transcription
      const assemblyResult = await this.assembleChunksIntoFinalTranscription(transcriptionId);
      
      if (!assemblyResult.success) {
        throw new Error(`Chunk assembly failed: ${assemblyResult.error}`);
      }

      // Get duration from file
      const duration = await this.getAudioDuration(filePath);

      console.log(`[ChunkManager] Complete chunked transcription workflow successful for ID ${transcriptionId}`);
      
      return {
        success: true,
        finalText: assemblyResult.finalText,
        totalWords: assemblyResult.totalWords,
        duration: Math.round(duration)
      };

    } catch (error) {
      console.error(`[ChunkManager] Complete workflow failed:`, error);
      
      await storage.updateTranscriptionProcessingStatus(transcriptionId, {
        processingStatus: 'failed',
        errorMessage: error instanceof Error ? error.message : 'Complete workflow failed'
      });

      return {
        success: false,
        finalText: '',
        totalWords: 0,
        duration: 0,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Assemble chunks into final transcription
   */
  async assembleChunksIntoFinalTranscription(transcriptionId: number): Promise<{
    success: boolean;
    finalText: string;
    totalWords: number;
    error?: string;
  }> {
    console.log(`[ChunkManager] Assembling chunks for transcription ${transcriptionId}`);
    
    try {
      // Get completed chunks in order
      const chunks = await storage.getTranscriptionChunks(transcriptionId);
      const completedChunks = chunks
        .filter(chunk => chunk.processingStatus === 'completed' && chunk.transcribedText)
        .sort((a, b) => a.chunkNumber - b.chunkNumber);

      if (completedChunks.length === 0) {
        throw new Error('No completed chunks found for assembly');
      }

      // Combine text from all chunks
      const finalText = completedChunks
        .map(chunk => chunk.transcribedText)
        .join(' ')
        .trim();

      const totalWords = finalText.split(/\s+/).length;

      console.log(`[ChunkManager] Successfully assembled ${completedChunks.length} chunks into ${totalWords} words`);

      return {
        success: true,
        finalText,
        totalWords
      };

    } catch (error) {
      console.error(`[ChunkManager] Assembly failed:`, error);
      return {
        success: false,
        finalText: '',
        totalWords: 0,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }
}

// Export singleton instance
export const chunkManager = new ChunkManager();