import { createClient, RedisClientType } from 'redis';

export interface RedisConfig {
  url?: string;
  host?: string;
  port?: number;
  password?: string;
  retryDelayOnFailover?: number;
  maxRetriesPerRequest?: number;
}

class RedisClient {
  private _client: RedisClientType | null = null;
  private isConnected = false;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;

  async connect(config?: RedisConfig): Promise<void> {
    // In development, check if Redis should be used
    if (process.env.NODE_ENV === 'development' && !process.env.REDIS_URL && !process.env.USE_REDIS) {
      console.log('[Redis] Skipping Redis connection in development (Redis not configured)');
      return;
    }

    try {
      // Development: Use local Redis or skip if not available
      // Production: Use AWS ElastiCache Redis
      const redisUrl = process.env.NODE_ENV === 'production' 
        ? process.env.REDIS_URL || 'redis://tryroy-redis-cluster.abc123.cache.amazonaws.com:6379'
        : process.env.REDIS_URL || 'redis://localhost:6379';

      console.log(`[Redis] Connecting to: ${redisUrl.replace(/:[^:]*@/, ':***@')}`);

      this._client = createClient({
        url: redisUrl,
        socket: {
          reconnectStrategy: (retries) => {
            if (retries >= this.maxReconnectAttempts) {
              console.error('[Redis] Max reconnection attempts reached');
              return false;
            }
            const delay = Math.min(retries * 50, 3000);
            console.log(`[Redis] Reconnecting in ${delay}ms (attempt ${retries + 1})`);
            return delay;
          },
          connectTimeout: 5000, // Reduced timeout for faster development startup
        },
        ...config
      });

      this._client.on('error', (err) => {
        console.error('[Redis] Connection error:', err.message);
        this.isConnected = false;
      });

      this._client.on('connect', () => {
        console.log('[Redis] Connected successfully');
        this.isConnected = true;
        this.reconnectAttempts = 0;
      });

      this._client.on('reconnecting', () => {
        console.log('[Redis] Reconnecting...');
        this.reconnectAttempts++;
      });

      this._client.on('ready', () => {
        console.log('[Redis] Ready for operations');
      });

      await this._client.connect();
    } catch (error) {
      console.error('[Redis] Failed to connect:', error);
      // Don't throw error in development - app should work without Redis
      if (process.env.NODE_ENV === 'production') {
        throw error;
      } else {
        console.log('[Redis] Continuing without Redis in development mode');
      }
    }
  }

  async disconnect(): Promise<void> {
    if (this._client && this.isConnected) {
      await this._client.quit();
      this.isConnected = false;
      console.log('[Redis] Disconnected');
    }
  }

  // Graceful fallback wrapper for all Redis operations
  async safeExecute<T>(operation: () => Promise<T>, fallback?: T): Promise<T | null> {
    if (!this._client || !this.isConnected) {
      console.warn('[Redis] Operation skipped - not connected');
      return fallback ?? null;
    }

    try {
      return await operation();
    } catch (error) {
      console.error('[Redis] Operation failed:', error);
      return fallback ?? null;
    }
  }

  // Cache Management
  async set(key: string, value: string, expireInSeconds?: number): Promise<boolean> {
    const result = await this.safeExecute(async () => {
      if (expireInSeconds) {
        return await this._client!.setEx(key, expireInSeconds, value);
      } else {
        return await this._client!.set(key, value);
      }
    });
    return result === 'OK';
  }

  async get(key: string): Promise<string | null> {
    return await this.safeExecute(async () => {
      return await this._client!.get(key);
    });
  }

  async del(key: string): Promise<boolean> {
    const result = await this.safeExecute(async () => {
      return await this._client!.del(key);
    });
    return (result ?? 0) > 0;
  }

  async exists(key: string): Promise<boolean> {
    const result = await this.safeExecute(async () => {
      return await this._client!.exists(key);
    });
    return (result ?? 0) > 0;
  }

  // Hash Operations (for complex objects)
  async hSet(key: string, field: string, value: string): Promise<boolean> {
    const result = await this.safeExecute(async () => {
      return await this._client!.hSet(key, field, value);
    });
    return (result ?? 0) > 0;
  }

  async hGet(key: string, field: string): Promise<string | null> {
    return await this.safeExecute(async () => {
      return await this._client!.hGet(key, field);
    });
  }

  async hGetAll(key: string): Promise<Record<string, string> | null> {
    return await this.safeExecute(async () => {
      return await this._client!.hGetAll(key);
    }) || {};
  }

  // List Operations (for queues, rate limiting)
  async lPush(key: string, ...values: string[]): Promise<number> {
    const result = await this.safeExecute(async () => {
      return await this._client!.lPush(key, values);
    });
    return result ?? 0;
  }

  async rPop(key: string): Promise<string | null> {
    return await this.safeExecute(async () => {
      return await this._client!.rPop(key);
    });
  }

  async lLen(key: string): Promise<number> {
    const result = await this.safeExecute(async () => {
      return await this._client!.lLen(key);
    });
    return result ?? 0;
  }

  // Counter Operations (for rate limiting, usage tracking)
  async incr(key: string): Promise<number> {
    const result = await this.safeExecute(async () => {
      return await this._client!.incr(key);
    });
    return result ?? 0;
  }

  async incrBy(key: string, increment: number): Promise<number> {
    const result = await this.safeExecute(async () => {
      return await this._client!.incrBy(key, increment);
    });
    return result ?? 0;
  }

  async expire(key: string, seconds: number): Promise<boolean> {
    const result = await this.safeExecute(async () => {
      return await this._client!.expire(key, seconds);
    });
    return result === 1;
  }

  // Set Operations (for unique tracking)
  async sAdd(key: string, ...members: string[]): Promise<number> {
    const result = await this.safeExecute(async () => {
      return await this._client!.sAdd(key, members);
    });
    return result ?? 0;
  }

  async sIsMember(key: string, member: string): Promise<boolean> {
    const result = await this.safeExecute(async () => {
      return await this._client!.sIsMember(key, member);
    });
    return result === 1;
  }

  async sCard(key: string): Promise<number> {
    const result = await this.safeExecute(async () => {
      return await this._client!.sCard(key);
    });
    return result ?? 0;
  }

  // Utility methods
  async ping(): Promise<boolean> {
    const result = await this.safeExecute(async () => {
      return await this._client!.ping();
    });
    return result === 'PONG';
  }

  // Getter for client access (used by other Redis services)
  get client(): RedisClientType | null {
    return this._client;
  }

  async flushAll(): Promise<boolean> {
    if (process.env.NODE_ENV !== 'production') {
      const result = await this.safeExecute(async () => {
        return await this._client!.flushAll();
      });
      return result === 'OK';
    }
    return false;
  }

  // Health check
  isHealthy(): boolean {
    return this.isConnected && this._client !== null;
  }

  // Pattern-based operations
  async keys(pattern: string): Promise<string[]> {
    const result = await this.safeExecute(async () => {
      return await this._client!.keys(pattern);
    });
    return result ?? [];
  }

  async deletePattern(pattern: string): Promise<number> {
    const keys = await this.keys(pattern);
    if (keys.length === 0) return 0;

    const result = await this.safeExecute(async () => {
      return await this._client!.del(keys);
    });
    return result ?? 0;
  }
}

// Export singleton instance
export const redisClient = new RedisClient();