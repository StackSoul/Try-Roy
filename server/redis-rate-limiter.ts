import { redisClient } from './redis-client';

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetTime: number;
  totalRequests: number;
}

export interface RateLimitConfig {
  windowSizeInSeconds: number;
  maxRequests: number;
  identifier: string; // userId, IP, or composite key
}

class RedisRateLimiter {
  private readonly PREFIX = 'rate_limit:';

  /**
   * Sliding Window Rate Limiter
   * More accurate than fixed window, prevents burst at window boundaries
   */
  async checkRateLimit(config: RateLimitConfig): Promise<RateLimitResult> {
    const { windowSizeInSeconds, maxRequests, identifier } = config;
    const key = `${this.PREFIX}${identifier}`;
    const now = Date.now();
    const windowStart = now - (windowSizeInSeconds * 1000);

    try {
      // Remove expired entries (older than window)
      await redisClient.safeExecute(async () => {
        return await redisClient.client!.zRemRangeByScore(key, 0, windowStart);
      });

      // Count current requests in window
      const currentRequests = await redisClient.safeExecute(async () => {
        return await redisClient.client!.zCard(key);
      }) ?? 0;

      const allowed = currentRequests < maxRequests;
      const remaining = Math.max(0, maxRequests - currentRequests - (allowed ? 1 : 0));

      if (allowed) {
        // Add current request timestamp
        await redisClient.safeExecute(async () => {
          await redisClient.client!.zAdd(key, {
            score: now,
            value: `${now}-${Math.random()}`
          });
        });

        // Set expiration for cleanup
        await redisClient.expire(key, windowSizeInSeconds + 1);
      }

      return {
        allowed,
        remaining,
        resetTime: now + (windowSizeInSeconds * 1000),
        totalRequests: currentRequests + (allowed ? 1 : 0)
      };

    } catch (error) {
      console.error('[Redis Rate Limiter] Error checking rate limit:', error);
      // Fail open - allow request if Redis is unavailable
      return {
        allowed: true,
        remaining: maxRequests - 1,
        resetTime: now + (windowSizeInSeconds * 1000),
        totalRequests: 1
      };
    }
  }

  /**
   * API Rate Limiting for different endpoints
   */
  async checkAPIRateLimit(
    userId: number, 
    endpoint: string, 
    requestsPerMinute: number = 60
  ): Promise<RateLimitResult> {
    return this.checkRateLimit({
      identifier: `api:${userId}:${endpoint}`,
      windowSizeInSeconds: 60,
      maxRequests: requestsPerMinute
    });
  }

  /**
   * AI Operation Rate Limiting (more generous limits)
   */
  async checkAIRateLimit(
    userId: number, 
    operationType: string,
    requestsPerHour: number = 100
  ): Promise<RateLimitResult> {
    return this.checkRateLimit({
      identifier: `ai:${userId}:${operationType}`,
      windowSizeInSeconds: 3600,
      maxRequests: requestsPerHour
    });
  }

  /**
   * Transcription Rate Limiting (resource intensive)
   */
  async checkTranscriptionRateLimit(
    userId: number,
    requestsPerHour: number = 20
  ): Promise<RateLimitResult> {
    return this.checkRateLimit({
      identifier: `transcription:${userId}`,
      windowSizeInSeconds: 3600,
      maxRequests: requestsPerHour
    });
  }

  /**
   * IP-based Rate Limiting for authentication endpoints
   */
  async checkIPRateLimit(
    ipAddress: string,
    endpoint: string,
    requestsPerMinute: number = 10
  ): Promise<RateLimitResult> {
    return this.checkRateLimit({
      identifier: `ip:${ipAddress}:${endpoint}`,
      windowSizeInSeconds: 60,
      maxRequests: requestsPerMinute
    });
  }

  /**
   * Global Rate Limiting for expensive operations
   */
  async checkGlobalRateLimit(
    operationType: string,
    requestsPerSecond: number = 50
  ): Promise<RateLimitResult> {
    return this.checkRateLimit({
      identifier: `global:${operationType}`,
      windowSizeInSeconds: 1,
      maxRequests: requestsPerSecond
    });
  }

  /**
   * Custom Burst Rate Limiting
   * Allows short bursts but enforces longer-term limits
   */
  async checkBurstRateLimit(
    identifier: string,
    burstLimit: number = 10,      // 10 requests in 10 seconds
    sustainedLimit: number = 100, // 100 requests in 1 hour
  ): Promise<{ shortTerm: RateLimitResult; longTerm: RateLimitResult; allowed: boolean }> {
    const [shortTerm, longTerm] = await Promise.all([
      this.checkRateLimit({
        identifier: `burst:${identifier}`,
        windowSizeInSeconds: 10,
        maxRequests: burstLimit
      }),
      this.checkRateLimit({
        identifier: `sustained:${identifier}`,
        windowSizeInSeconds: 3600,
        maxRequests: sustainedLimit
      })
    ]);

    return {
      shortTerm,
      longTerm,
      allowed: shortTerm.allowed && longTerm.allowed
    };
  }

  /**
   * Usage Tracking (for analytics and billing)
   */
  async trackUsage(
    userId: number,
    operationType: string,
    cost: number = 0,
    metadata?: Record<string, any>
  ): Promise<void> {
    const timestamp = Date.now();
    const dateKey = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
    
    const usageKey = `usage:${userId}:${operationType}:${dateKey}`;
    const costKey = `cost:${userId}:${dateKey}`;
    
    try {
      // Increment operation count
      await redisClient.incr(usageKey);
      await redisClient.expire(usageKey, 86400 * 31); // Keep for 31 days

      // Track cost
      if (cost > 0) {
        await redisClient.incrBy(costKey, Math.round(cost * 10000)); // Store as 1/10000th units
        await redisClient.expire(costKey, 86400 * 31);
      }

      // Store metadata for detailed analytics
      if (metadata) {
        const metadataKey = `metadata:${userId}:${operationType}:${timestamp}`;
        await redisClient.set(metadataKey, JSON.stringify(metadata), 86400 * 7); // Keep for 7 days
      }

    } catch (error) {
      console.error('[Redis Rate Limiter] Error tracking usage:', error);
    }
  }

  /**
   * Get usage statistics for a user
   */
  async getUserUsageStats(
    userId: number,
    days: number = 30
  ): Promise<{
    daily: Record<string, Record<string, number>>;
    totalCost: number;
    totalOperations: number;
  }> {
    const stats = {
      daily: {} as Record<string, Record<string, number>>,
      totalCost: 0,
      totalOperations: 0
    };

    try {
      const promises = [];
      const operationTypes = ['quiz_generation', 'flashcard_generation', 'ai_chat', 'file_transcription'];
      
      for (let i = 0; i < days; i++) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const dateKey = date.toISOString().split('T')[0];
        
        stats.daily[dateKey] = {};
        
        // Get usage counts for each operation type
        for (const opType of operationTypes) {
          const usageKey = `usage:${userId}:${opType}:${dateKey}`;
          promises.push(
            redisClient.get(usageKey).then(result => ({
              date: dateKey,
              operation: opType,
              count: parseInt(result || '0')
            }))
          );
        }
        
        // Get daily cost
        const costKey = `cost:${userId}:${dateKey}`;
        promises.push(
          redisClient.get(costKey).then(result => ({
            date: dateKey,
            cost: parseInt(result || '0') / 10000 // Convert back from 1/10000th units
          }))
        );
      }

      const results = await Promise.all(promises);
      
      results.forEach(result => {
        if ('operation' in result) {
          stats.daily[result.date][result.operation] = result.count;
          stats.totalOperations += result.count;
        } else if ('cost' in result) {
          stats.daily[result.date]['cost'] = result.cost;
          stats.totalCost += result.cost;
        }
      });

    } catch (error) {
      console.error('[Redis Rate Limiter] Error getting usage stats:', error);
    }

    return stats;
  }

  /**
   * Reset rate limits for a user (admin function)
   */
  async resetUserRateLimits(userId: number): Promise<number> {
    const patterns = [
      `${this.PREFIX}api:${userId}:*`,
      `${this.PREFIX}ai:${userId}:*`,
      `${this.PREFIX}transcription:${userId}`,
      `${this.PREFIX}burst:*${userId}*`,
      `${this.PREFIX}sustained:*${userId}*`
    ];

    let totalDeleted = 0;
    for (const pattern of patterns) {
      const deleted = await redisClient.deletePattern(pattern);
      totalDeleted += deleted;
    }

    console.log(`[Redis Rate Limiter] Reset ${totalDeleted} rate limit entries for user ${userId}`);
    return totalDeleted;
  }

  /**
   * Get current rate limit status for monitoring
   */
  async getRateLimitStatus(identifier: string): Promise<{
    current: number;
    windowStart: number;
    requests: Array<{ timestamp: number; identifier: string }>;
  } | null> {
    const key = `${this.PREFIX}${identifier}`;
    
    try {
      const requests = await redisClient.safeExecute(async () => {
        return await redisClient.client!.zRangeWithScores(key, 0, -1);
      }) ?? [];

      if (requests.length === 0) {
        return null;
      }

      return {
        current: requests.length,
        windowStart: Math.min(...requests.map(r => r.score)),
        requests: requests.map(r => ({
          timestamp: r.score,
          identifier: r.value
        }))
      };

    } catch (error) {
      console.error('[Redis Rate Limiter] Error getting rate limit status:', error);
      return null;
    }
  }
}

// Export singleton instance
export const redisRateLimiter = new RedisRateLimiter();