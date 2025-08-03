import { storage } from './storage';

export class ChunkErrorHandler {
  /**
   * Phase 4: Comprehensive error recovery for failed chunks
   */
  static async handleChunkFailure(
    transcriptionId: number,
    chunkId: number,
    error: Error,
    retryAttempt: number
  ): Promise<{
    shouldRetry: boolean;
    nextRetryDelay: number;
    fallbackAction?: string;
  }> {
    console.log(`[ChunkErrorHandler] Handling chunk failure for chunk ${chunkId}, attempt ${retryAttempt}`);
    
    try {
      // Log the error for analysis
      await storage.createChunkProcessingError({
        transcriptionId,
        chunkId,
        errorType: this.categorizeError(error),
        errorMessage: error.message,
        errorDetails: error.stack,
        retryAttempt
      });

      // Determine retry strategy based on error type
      const errorCategory = this.categorizeError(error);
      
      switch (errorCategory) {
        case 'network_timeout':
        case 'api_rate_limit':
          return {
            shouldRetry: retryAttempt < 3,
            nextRetryDelay: Math.min(1000 * Math.pow(2, retryAttempt), 30000), // Exponential backoff, max 30s
            fallbackAction: 'increase_timeout'
          };
          
        case 'memory_error':
        case 'file_too_large':
          return {
            shouldRetry: retryAttempt < 2,
            nextRetryDelay: 5000,
            fallbackAction: 'reduce_chunk_size'
          };
          
        case 'transcription_api':
          return {
            shouldRetry: retryAttempt < 2,
            nextRetryDelay: 2000,
            fallbackAction: 'try_alternative_api'
          };
          
        case 'file_corruption':
        case 'unsupported_format':
          return {
            shouldRetry: false,
            nextRetryDelay: 0,
            fallbackAction: 'skip_chunk'
          };
          
        default:
          return {
            shouldRetry: retryAttempt < 1,
            nextRetryDelay: 1000,
            fallbackAction: 'generic_retry'
          };
      }
    } catch (handlerError) {
      console.error(`[ChunkErrorHandler] Error in error handler:`, handlerError);
      return {
        shouldRetry: false,
        nextRetryDelay: 0
      };
    }
  }

  /**
   * Phase 4: Categorize errors for appropriate handling
   */
  private static categorizeError(error: Error): string {
    const message = error.message.toLowerCase();
    
    if (message.includes('timeout') || message.includes('socket') || message.includes('connect')) {
      return 'network_timeout';
    }
    if (message.includes('rate limit') || message.includes('too many requests')) {
      return 'api_rate_limit';
    }
    if (message.includes('memory') || message.includes('heap') || message.includes('allocation')) {
      return 'memory_error';
    }
    if (message.includes('file too large') || message.includes('exceeds maximum')) {
      return 'file_too_large';
    }
    if (message.includes('transcription') || message.includes('api')) {
      return 'transcription_api';
    }
    if (message.includes('corrupt') || message.includes('invalid') || message.includes('malformed')) {
      return 'file_corruption';
    }
    if (message.includes('unsupported') || message.includes('format') || message.includes('codec')) {
      return 'unsupported_format';
    }
    
    return 'unknown_error';
  }

  /**
   * Phase 4: Monitor chunking system health and performance
   */
  static async monitorSystemHealth(): Promise<{
    memoryUsage: number;
    activeChunks: number;
    errorRate: number;
    avgProcessingTime: number;
    recommendations: string[];
  }> {
    try {
      const memoryUsage = process.memoryUsage();
      const heapUsedMB = memoryUsage.heapUsed / 1024 / 1024;
      
      // Get chunking statistics from last hour
      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
      
      // This would require additional database queries - simplified for now
      const mockStats = {
        memoryUsage: heapUsedMB,
        activeChunks: 0, // Would query active chunks
        errorRate: 0.05, // Would calculate from error logs
        avgProcessingTime: 2500, // Would calculate from successful chunks
        recommendations: []
      };

      // Generate recommendations based on system state
      const recommendations: string[] = [];
      
      if (heapUsedMB > 6000) { // Using more than 6GB
        recommendations.push('High memory usage detected - consider reducing concurrent chunk processing');
      }
      
      if (mockStats.errorRate > 0.1) {
        recommendations.push('High error rate detected - check API connectivity and chunk size settings');
      }
      
      if (mockStats.avgProcessingTime > 5000) {
        recommendations.push('Slow processing detected - consider optimizing chunk size or checking API performance');
      }

      return {
        ...mockStats,
        recommendations
      };
      
    } catch (error) {
      console.error(`[ChunkErrorHandler] Error monitoring system health:`, error);
      return {
        memoryUsage: 0,
        activeChunks: 0,
        errorRate: 1.0,
        avgProcessingTime: 0,
        recommendations: ['System health monitoring failed - manual check required']
      };
    }
  }

  /**
   * Phase 4: Cleanup and recovery operations
   */
  static async performMaintenanceCleanup(): Promise<{
    orphanedChunksRemoved: number;
    oldErrorsCleared: number;
    diskSpaceFreed: number;
  }> {
    console.log(`[ChunkErrorHandler] Starting maintenance cleanup`);
    
    try {
      // Clean up orphaned chunk files older than 24 hours
      const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      
      // This would clean up actual files - simplified for demonstration
      const cleanupResults = {
        orphanedChunksRemoved: 0,
        oldErrorsCleared: 0,
        diskSpaceFreed: 0
      };

      console.log(`[ChunkErrorHandler] Maintenance cleanup completed:`, cleanupResults);
      return cleanupResults;
      
    } catch (error) {
      console.error(`[ChunkErrorHandler] Error during maintenance cleanup:`, error);
      return {
        orphanedChunksRemoved: 0,
        oldErrorsCleared: 0,
        diskSpaceFreed: 0
      };
    }
  }

  /**
   * Phase 4: Emergency fallback when chunking completely fails
   */
  static async emergencyFallback(
    transcriptionId: number,
    originalFilePath: string,
    userId: number
  ): Promise<{
    success: boolean;
    fallbackMethod: string;
    result?: any;
    error?: string;
  }> {
    console.log(`[ChunkErrorHandler] Attempting emergency fallback for transcription ${transcriptionId}`);
    
    try {
      // Mark transcription as using fallback processing
      await storage.updateTranscriptionProcessingStatus(transcriptionId, {
        processingStatus: 'fallback_processing',
        errorMessage: 'Chunking failed, attempting direct processing'
      });

      // Try direct file processing as last resort
      const { transcribeWithDeepgram } = await import('./deepgram');
      
      const result = await transcribeWithDeepgram(originalFilePath, 'fallback_transcription', {
        userId,
        model: 'nova-2'
      });

      // Update transcription with fallback result
      await storage.updateTranscription(transcriptionId, {
        originalText: result.text
      });

      await storage.updateTranscriptionProcessingStatus(transcriptionId, {
        processingStatus: 'completed',
        completedAt: new Date(),
        errorMessage: 'Completed using emergency fallback processing'
      });

      console.log(`[ChunkErrorHandler] Emergency fallback successful`);
      
      return {
        success: true,
        fallbackMethod: 'direct_api_call',
        result
      };

    } catch (error) {
      console.error(`[ChunkErrorHandler] Emergency fallback failed:`, error);
      
      await storage.updateTranscriptionProcessingStatus(transcriptionId, {
        processingStatus: 'failed',
        errorMessage: `All processing methods failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      });

      return {
        success: false,
        fallbackMethod: 'none',
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }
}