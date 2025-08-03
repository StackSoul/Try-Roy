import { redisClient } from './redis-client';
import { createHash } from 'crypto';

export interface CacheEntry {
  response: string;
  timestamp: number;
  hits: number;
  contentHash: string;
  modelUsed: string;
  estimatedCost?: number;
}

export interface DocumentCache {
  summary: string;
  lastProcessed: number;
  wordCount?: number;
  keyTerms?: string[];
}

export interface QuizCache {
  quiz: any;
  difficulty: string;
  questionCount: number;
  createdAt: number;
  fingerprint: string;
}

export interface FlashcardCache {
  flashcards: any[];
  cardCount: number;
  createdAt: number;
  fingerprint: string;
}

class RedisAICache {
  private readonly CACHE_PREFIX = 'ai_cache:';
  private readonly DOC_PREFIX = 'doc_cache:';
  private readonly QUIZ_PREFIX = 'quiz_cache:';
  private readonly FLASHCARD_PREFIX = 'flashcard_cache:';
  private readonly NOTES_PREFIX = 'notes_cache:';
  
  private readonly DEFAULT_TTL = 3600; // 1 hour
  private readonly DOCUMENT_TTL = 86400; // 24 hours
  private readonly QUIZ_TTL = 7200; // 2 hours
  private readonly FLASHCARD_TTL = 7200; // 2 hours
  private readonly NOTES_TTL = 14400; // 4 hours

  // Generate cache key for AI responses
  private generateCacheKey(message: string, documentId: string, contextHash: string): string {
    const combined = `${message}:${documentId}:${contextHash}`;
    return createHash('sha256').update(combined).digest('hex');
  }

  // Generate content hash for documents
  generateContentHash(content: string): string {
    return createHash('md5').update(content).digest('hex');
  }

  // AI Response Caching
  async cacheAIResponse(
    message: string, 
    documentId: string, 
    contextHash: string, 
    response: string,
    modelUsed: string = 'unknown',
    estimatedCost?: number
  ): Promise<void> {
    const key = this.generateCacheKey(message, documentId, contextHash);
    const cacheKey = `${this.CACHE_PREFIX}${key}`;
    
    const entry: CacheEntry = {
      response,
      timestamp: Date.now(),
      hits: 1,
      contentHash: contextHash,
      modelUsed,
      estimatedCost
    };

    const success = await redisClient.set(
      cacheKey, 
      JSON.stringify(entry), 
      this.DEFAULT_TTL
    );

    if (success) {
      console.log(`[Redis AI Cache] Cached AI response for key: ${key.substring(0, 8)}... (${response.length} chars)`);
    }
  }

  async getCachedAIResponse(message: string, documentId: string, contextHash: string): Promise<string | null> {
    const key = this.generateCacheKey(message, documentId, contextHash);
    const cacheKey = `${this.CACHE_PREFIX}${key}`;
    
    const cached = await redisClient.get(cacheKey);
    if (!cached) {
      return null;
    }

    try {
      const entry: CacheEntry = JSON.parse(cached);
      
      // Update hit count
      entry.hits++;
      await redisClient.set(cacheKey, JSON.stringify(entry), this.DEFAULT_TTL);
      
      console.log(`[Redis AI Cache] Cache hit for key: ${key.substring(0, 8)}... (${entry.hits} hits)`);
      return entry.response;
    } catch (error) {
      console.error('[Redis AI Cache] Error parsing cached response:', error);
      await redisClient.del(cacheKey);
      return null;
    }
  }

  // Document Summary Caching
  async cacheDocumentSummary(
    documentId: string, 
    summary: string, 
    wordCount?: number,
    keyTerms?: string[]
  ): Promise<void> {
    const cacheKey = `${this.DOC_PREFIX}${documentId}`;
    
    const entry: DocumentCache = {
      summary,
      lastProcessed: Date.now(),
      wordCount,
      keyTerms
    };

    const success = await redisClient.set(
      cacheKey, 
      JSON.stringify(entry), 
      this.DOCUMENT_TTL
    );

    if (success) {
      console.log(`[Redis AI Cache] Cached document summary for ID: ${documentId} (${summary.length} chars)`);
    }
  }

  async getCachedDocumentSummary(documentId: string): Promise<string | null> {
    const cacheKey = `${this.DOC_PREFIX}${documentId}`;
    const cached = await redisClient.get(cacheKey);
    
    if (!cached) {
      return null;
    }

    try {
      const entry: DocumentCache = JSON.parse(cached);
      console.log(`[Redis AI Cache] Using cached summary for document ${documentId}`);
      return entry.summary;
    } catch (error) {
      console.error('[Redis AI Cache] Error parsing cached document summary:', error);
      await redisClient.del(cacheKey);
      return null;
    }
  }

  // Quiz Caching
  async cacheQuiz(
    documentId: string, 
    userId: number,
    difficulty: string,
    questionCount: number,
    quiz: any
  ): Promise<void> {
    const fingerprint = this.generateContentHash(`${documentId}:${difficulty}:${questionCount}`);
    const cacheKey = `${this.QUIZ_PREFIX}${userId}:${fingerprint}`;
    
    const entry: QuizCache = {
      quiz,
      difficulty,
      questionCount,
      createdAt: Date.now(),
      fingerprint
    };

    const success = await redisClient.set(
      cacheKey, 
      JSON.stringify(entry), 
      this.QUIZ_TTL
    );

    if (success) {
      console.log(`[Redis AI Cache] Cached quiz for user ${userId}, difficulty: ${difficulty} (${questionCount} questions)`);
    }
  }

  async getCachedQuiz(
    documentId: string, 
    userId: number,
    difficulty: string,
    questionCount: number
  ): Promise<any | null> {
    const fingerprint = this.generateContentHash(`${documentId}:${difficulty}:${questionCount}`);
    const cacheKey = `${this.QUIZ_PREFIX}${userId}:${fingerprint}`;
    
    const cached = await redisClient.get(cacheKey);
    if (!cached) {
      return null;
    }

    try {
      const entry: QuizCache = JSON.parse(cached);
      console.log(`[Redis AI Cache] Using cached quiz for user ${userId} (${entry.questionCount} questions)`);
      return entry.quiz;
    } catch (error) {
      console.error('[Redis AI Cache] Error parsing cached quiz:', error);
      await redisClient.del(cacheKey);
      return null;
    }
  }

  // Flashcard Caching
  async cacheFlashcards(
    documentId: string, 
    userId: number,
    cardCount: number,
    flashcards: any[]
  ): Promise<void> {
    const fingerprint = this.generateContentHash(`${documentId}:${cardCount}`);
    const cacheKey = `${this.FLASHCARD_PREFIX}${userId}:${fingerprint}`;
    
    const entry: FlashcardCache = {
      flashcards,
      cardCount,
      createdAt: Date.now(),
      fingerprint
    };

    const success = await redisClient.set(
      cacheKey, 
      JSON.stringify(entry), 
      this.FLASHCARD_TTL
    );

    if (success) {
      console.log(`[Redis AI Cache] Cached flashcards for user ${userId} (${cardCount} cards)`);
    }
  }

  async getCachedFlashcards(
    documentId: string, 
    userId: number,
    cardCount: number
  ): Promise<any[] | null> {
    const fingerprint = this.generateContentHash(`${documentId}:${cardCount}`);
    const cacheKey = `${this.FLASHCARD_PREFIX}${userId}:${fingerprint}`;
    
    const cached = await redisClient.get(cacheKey);
    if (!cached) {
      return null;
    }

    try {
      const entry: FlashcardCache = JSON.parse(cached);
      console.log(`[Redis AI Cache] Using cached flashcards for user ${userId} (${entry.cardCount} cards)`);
      return entry.flashcards;
    } catch (error) {
      console.error('[Redis AI Cache] Error parsing cached flashcards:', error);
      await redisClient.del(cacheKey);
      return null;
    }
  }

  // Study Notes Caching
  async cacheStudyNotes(
    documentId: string, 
    userId: number,
    notes: any
  ): Promise<void> {
    const cacheKey = `${this.NOTES_PREFIX}${userId}:${documentId}`;
    
    const entry = {
      notes,
      createdAt: Date.now()
    };

    const success = await redisClient.set(
      cacheKey, 
      JSON.stringify(entry), 
      this.NOTES_TTL
    );

    if (success) {
      console.log(`[Redis AI Cache] Cached study notes for user ${userId}, document ${documentId}`);
    }
  }

  async getCachedStudyNotes(documentId: string, userId: number): Promise<any | null> {
    const cacheKey = `${this.NOTES_PREFIX}${userId}:${documentId}`;
    
    const cached = await redisClient.get(cacheKey);
    if (!cached) {
      return null;
    }

    try {
      const entry = JSON.parse(cached);
      console.log(`[Redis AI Cache] Using cached study notes for user ${userId}, document ${documentId}`);
      return entry.notes;
    } catch (error) {
      console.error('[Redis AI Cache] Error parsing cached study notes:', error);
      await redisClient.del(cacheKey);
      return null;
    }
  }

  // Cache Management
  async invalidateUserCache(userId: number): Promise<number> {
    const patterns = [
      `${this.QUIZ_PREFIX}${userId}:*`,
      `${this.FLASHCARD_PREFIX}${userId}:*`,
      `${this.NOTES_PREFIX}${userId}:*`
    ];

    let totalDeleted = 0;
    for (const pattern of patterns) {
      const deleted = await redisClient.deletePattern(pattern);
      totalDeleted += deleted;
    }

    console.log(`[Redis AI Cache] Invalidated ${totalDeleted} cache entries for user ${userId}`);
    return totalDeleted;
  }

  async invalidateDocumentCache(documentId: string): Promise<number> {
    const patterns = [
      `${this.DOC_PREFIX}${documentId}`,
      `${this.QUIZ_PREFIX}*:*${documentId}*`,
      `${this.FLASHCARD_PREFIX}*:*${documentId}*`,
      `${this.NOTES_PREFIX}*:${documentId}`
    ];

    let totalDeleted = 0;
    for (const pattern of patterns) {
      const deleted = await redisClient.deletePattern(pattern);
      totalDeleted += deleted;
    }

    console.log(`[Redis AI Cache] Invalidated ${totalDeleted} cache entries for document ${documentId}`);
    return totalDeleted;
  }

  // Cache Statistics
  async getCacheStats(): Promise<{
    totalKeys: number;
    aiResponses: number;
    documentSummaries: number;
    quizzes: number;
    flashcards: number;
    studyNotes: number;
  }> {
    const [aiKeys, docKeys, quizKeys, flashcardKeys, notesKeys] = await Promise.all([
      redisClient.keys(`${this.CACHE_PREFIX}*`),
      redisClient.keys(`${this.DOC_PREFIX}*`),
      redisClient.keys(`${this.QUIZ_PREFIX}*`),
      redisClient.keys(`${this.FLASHCARD_PREFIX}*`),
      redisClient.keys(`${this.NOTES_PREFIX}*`)
    ]);

    return {
      totalKeys: aiKeys.length + docKeys.length + quizKeys.length + flashcardKeys.length + notesKeys.length,
      aiResponses: aiKeys.length,
      documentSummaries: docKeys.length,
      quizzes: quizKeys.length,
      flashcards: flashcardKeys.length,
      studyNotes: notesKeys.length
    };
  }

  // Clear all AI cache (development only)
  async clearAllCache(): Promise<boolean> {
    if (process.env.NODE_ENV === 'production') {
      console.warn('[Redis AI Cache] Cache clearing disabled in production');
      return false;
    }

    const patterns = [
      `${this.CACHE_PREFIX}*`,
      `${this.DOC_PREFIX}*`, 
      `${this.QUIZ_PREFIX}*`,
      `${this.FLASHCARD_PREFIX}*`,
      `${this.NOTES_PREFIX}*`
    ];

    let totalDeleted = 0;
    for (const pattern of patterns) {
      const deleted = await redisClient.deletePattern(pattern);
      totalDeleted += deleted;
    }

    console.log(`[Redis AI Cache] Cleared ${totalDeleted} cache entries`);
    return totalDeleted > 0;
  }
}

// Export singleton instance
export const redisAICache = new RedisAICache();