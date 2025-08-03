// AI Response Caching System for Ultra-Fast Performance with Redis Backend
import { createHash } from 'crypto';
import { redisAICache } from './redis-ai-cache';

interface CacheEntry {
  response: string;
  timestamp: number;
  hits: number;
  contentHash: string;
}

interface DocumentCache {
  summary: string;
  embeddings?: number[];
  lastProcessed: number;
}

class AICache {
  private responseCache = new Map<string, CacheEntry>();
  private documentCache = new Map<string, DocumentCache>();
  private readonly CACHE_TTL = 3600000; // 1 hour
  private readonly MAX_CACHE_SIZE = 1000;

  // Generate cache key for AI responses
  private generateCacheKey(message: string, documentId: string, contextHash: string): string {
    const combined = `${message}:${documentId}:${contextHash}`;
    return createHash('sha256').update(combined).digest('hex');
  }

  // Generate content hash for documents
  generateContentHash(content: string): string {
    return createHash('md5').update(content).digest('hex');
  }

  // Cache AI responses for instant retrieval (Redis + In-memory fallback)
  async cacheResponse(message: string, documentId: string, contextHash: string, response: string, modelUsed: string = 'unknown', estimatedCost?: number): Promise<void> {
    // Try Redis first
    try {
      await redisAICache.cacheAIResponse(message, documentId, contextHash, response, modelUsed, estimatedCost);
    } catch (error) {
      console.warn('[AI Cache] Redis cache failed, using in-memory fallback:', error);
      
      // Fallback to in-memory cache
      const key = this.generateCacheKey(message, documentId, contextHash);
      
      // Clean old entries if cache is full
      if (this.responseCache.size >= this.MAX_CACHE_SIZE) {
        this.cleanOldEntries();
      }

      this.responseCache.set(key, {
        response,
        timestamp: Date.now(),
        hits: 1,
        contentHash: contextHash
      });

      console.log(`[AI Cache] Cached response in memory for key: ${key.substring(0, 8)}...`);
    }
  }

  // Get cached response if available (Redis + In-memory fallback)
  async getCachedResponse(message: string, documentId: string, contextHash: string): Promise<string | null> {
    // Try Redis first
    try {
      const redisResult = await redisAICache.getCachedAIResponse(message, documentId, contextHash);
      if (redisResult) {
        return redisResult;
      }
    } catch (error) {
      console.warn('[AI Cache] Redis lookup failed, trying in-memory fallback:', error);
    }

    // Fallback to in-memory cache
    const key = this.generateCacheKey(message, documentId, contextHash);
    const entry = this.responseCache.get(key);

    if (!entry) {
      return null;
    }

    // Check if cache entry is still valid
    if (Date.now() - entry.timestamp > this.CACHE_TTL) {
      this.responseCache.delete(key);
      return null;
    }

    // Update hit count and return response
    entry.hits++;
    console.log(`[AI Cache] Memory cache hit for key: ${key.substring(0, 8)}... (${entry.hits} hits)`);
    return entry.response;
  }

  // Cache document summaries for reuse (Redis + In-memory fallback)
  async cacheDocumentSummary(documentId: string, summary: string, wordCount?: number, keyTerms?: string[]): Promise<void> {
    // Try Redis first
    try {
      await redisAICache.cacheDocumentSummary(documentId, summary, wordCount, keyTerms);
    } catch (error) {
      console.warn('[AI Cache] Redis document cache failed, using in-memory fallback:', error);
      
      // Fallback to in-memory cache
      this.documentCache.set(documentId, {
        summary,
        lastProcessed: Date.now()
      });

      console.log(`[AI Cache] Cached summary in memory for document ${documentId} (${summary.length} chars)`);
    }
  }

  // Get cached document summary (Redis + In-memory fallback)
  async getCachedDocumentSummary(documentId: string): Promise<string | null> {
    // Try Redis first
    try {
      const redisResult = await redisAICache.getCachedDocumentSummary(documentId);
      if (redisResult) {
        return redisResult;
      }
    } catch (error) {
      console.warn('[AI Cache] Redis document lookup failed, trying in-memory fallback:', error);
    }

    // Fallback to in-memory cache
    const entry = this.documentCache.get(documentId);
    
    if (!entry) {
      return null;
    }

    // Check if summary is still fresh (24 hours)
    if (Date.now() - entry.lastProcessed > 86400000) {
      this.documentCache.delete(documentId);
      return null;
    }

    console.log(`[AI Cache] Using cached summary from memory for document ${documentId}`);
    return entry.summary;
  }

  // Clean old cache entries
  private cleanOldEntries(): void {
    const now = Date.now();
    let deletedCount = 0;

    for (const [key, entry] of this.responseCache.entries()) {
      if (now - entry.timestamp > this.CACHE_TTL) {
        this.responseCache.delete(key);
        deletedCount++;
      }
    }

    console.log(`[AI Cache] Cleaned ${deletedCount} expired entries`);
  }

  // Get cache statistics
  getCacheStats(): { responseCache: number; documentCache: number; hitRate: number } {
    const totalHits = Array.from(this.responseCache.values()).reduce((sum, entry) => sum + entry.hits, 0);
    const totalEntries = this.responseCache.size;
    const hitRate = totalEntries > 0 ? (totalHits / totalEntries) : 0;

    return {
      responseCache: this.responseCache.size,
      documentCache: this.documentCache.size,
      hitRate: Math.round(hitRate * 100) / 100
    };
  }

  // Clear all caches (for testing/maintenance)
  clearAll(): void {
    this.responseCache.clear();
    this.documentCache.clear();
    console.log('[AI Cache] All caches cleared');
  }
}

// Singleton instance
export const aiCache = new AICache();