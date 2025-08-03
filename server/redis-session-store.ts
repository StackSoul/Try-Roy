import session from 'express-session';
import { redisClient } from './redis-client';

export interface RedisSessionConfig {
  secret: string;
  ttl?: number; // Time to live in seconds
  prefix?: string;
  resave?: boolean;
  saveUninitialized?: boolean;
  rolling?: boolean;
}

class RedisSessionManager {
  private store: any | null = null;

  async createSessionStore(config: RedisSessionConfig): Promise<session.Store> {
    // Fallback to MemoryStore if Redis is not available
    if (!redisClient.isHealthy()) {
      console.warn('[Redis Session] Redis not available, falling back to MemoryStore');
      
      // Import memorystore dynamically
      const { default: MemoryStoreConstructor } = await import('memorystore');
      const MemoryStore = MemoryStoreConstructor(session);
      
      return new MemoryStore({
        checkPeriod: 86400000, // 24 hours
        max: 10000 // Maximum number of sessions
      });
    }

    try {
      const connectRedis = await import('connect-redis');
      // Handle both ES module and CommonJS imports
      const ConnectRedis = connectRedis.default || connectRedis;
      const RedisStore = ConnectRedis(session);
      
      this.store = new RedisStore({
        client: redisClient.client as any,
        prefix: config.prefix || 'sess:',
        ttl: config.ttl || 86400 // 24 hours default
      });

      console.log('[Redis Session] Using Redis session store');
      return this.store;
    } catch (error) {
      console.error('[Redis Session] Failed to create Redis store:', error);
      // Fallback to MemoryStore
      const { default: MemoryStoreConstructor } = await import('memorystore');
      const MemoryStore = MemoryStoreConstructor(session);
      
      return new MemoryStore({
        checkPeriod: 86400000,
        max: 10000
      });
    }
  }

  async createSessionMiddleware(config: RedisSessionConfig): Promise<any> {
    const store = await this.createSessionStore(config);

    return session({
      store,
      secret: config.secret,
      resave: config.resave ?? false,
      saveUninitialized: config.saveUninitialized ?? false,
      rolling: config.rolling ?? true, // Extend session on activity
      cookie: {
        secure: process.env.NODE_ENV === 'production',
        httpOnly: true,
        maxAge: (config.ttl || 86400) * 1000, // Convert to milliseconds
        sameSite: 'lax'
      },
      name: 'tryroy.sid' // Custom session name
    });
  }

  // Session Analytics
  async getActiveSessionCount(): Promise<number> {
    try {
      const keys = await redisClient.keys('sess:*');
      return keys.length;
    } catch (error) {
      console.error('[Redis Session] Error getting active session count:', error);
      return 0;
    }
  }

  async getUserSessions(userId: number): Promise<Array<{
    sessionId: string;
    lastAccess: Date;
    ipAddress?: string;
    userAgent?: string;
  }>> {
    try {
      const sessions = [];
      const sessionKeys = await redisClient.keys('sess:*');
      
      for (const key of sessionKeys) {
        const sessionData = await redisClient.get(key);
        if (sessionData) {
          try {
            const parsed = JSON.parse(sessionData);
            if (parsed.userId === userId) {
              sessions.push({
                sessionId: key.replace('sess:', ''),
                lastAccess: new Date(parsed.cookie?.expires || Date.now()),
                ipAddress: parsed.ipAddress,
                userAgent: parsed.userAgent
              });
            }
          } catch (parseError) {
            // Skip invalid session data
          }
        }
      }
      
      return sessions.sort((a, b) => b.lastAccess.getTime() - a.lastAccess.getTime());
    } catch (error) {
      console.error('[Redis Session] Error getting user sessions:', error);
      return [];
    }
  }

  async revokeUserSession(sessionId: string): Promise<boolean> {
    try {
      const key = `sess:${sessionId}`;
      const deleted = await redisClient.del(key);
      
      if (deleted) {
        console.log(`[Redis Session] Revoked session: ${sessionId}`);
      }
      
      return deleted;
    } catch (error) {
      console.error('[Redis Session] Error revoking session:', error);
      return false;
    }
  }

  async revokeAllUserSessions(userId: number): Promise<number> {
    try {
      const userSessions = await this.getUserSessions(userId);
      let revokedCount = 0;
      
      for (const session of userSessions) {
        const revoked = await this.revokeUserSession(session.sessionId);
        if (revoked) revokedCount++;
      }
      
      console.log(`[Redis Session] Revoked ${revokedCount} sessions for user ${userId}`);
      return revokedCount;
    } catch (error) {
      console.error('[Redis Session] Error revoking all user sessions:', error);
      return 0;
    }
  }

  // Session Security
  async trackSuspiciousActivity(
    sessionId: string, 
    userId: number, 
    activity: {
      type: 'login_location_change' | 'unusual_activity' | 'concurrent_sessions';
      details: string;
      ipAddress?: string;
      userAgent?: string;
    }
  ): Promise<void> {
    const key = `suspicious:${userId}:${sessionId}`;
    const record = {
      ...activity,
      timestamp: Date.now(),
      sessionId
    };

    try {
      await redisClient.set(key, JSON.stringify(record), 86400 * 7); // Keep for 7 days
      console.log(`[Redis Session] Tracked suspicious activity for user ${userId}: ${activity.type}`);
    } catch (error) {
      console.error('[Redis Session] Error tracking suspicious activity:', error);
    }
  }

  async getSuspiciousActivities(userId: number): Promise<Array<any>> {
    try {
      const keys = await redisClient.keys(`suspicious:${userId}:*`);
      const activities = [];
      
      for (const key of keys) {
        const data = await redisClient.get(key);
        if (data) {
          try {
            activities.push(JSON.parse(data));
          } catch (parseError) {
            // Skip invalid data
          }
        }
      }
      
      return activities.sort((a, b) => b.timestamp - a.timestamp);
    } catch (error) {
      console.error('[Redis Session] Error getting suspicious activities:', error);
      return [];
    }
  }

  // Concurrent Session Management
  async enforceConcurrentSessionLimit(userId: number, maxSessions: number = 5): Promise<boolean> {
    try {
      const userSessions = await this.getUserSessions(userId);
      
      if (userSessions.length <= maxSessions) {
        return true; // Within limit
      }

      // Sort by last access and revoke oldest sessions
      const sessionsToRevoke = userSessions
        .sort((a, b) => a.lastAccess.getTime() - b.lastAccess.getTime())
        .slice(0, userSessions.length - maxSessions);

      for (const session of sessionsToRevoke) {
        await this.revokeUserSession(session.sessionId);
      }

      console.log(`[Redis Session] Enforced concurrent session limit for user ${userId}: revoked ${sessionsToRevoke.length} sessions`);
      return true;
    } catch (error) {
      console.error('[Redis Session] Error enforcing concurrent session limit:', error);
      return false;
    }
  }

  // Session Cleanup
  async cleanupExpiredSessions(): Promise<number> {
    try {
      const sessionKeys = await redisClient.keys('sess:*');
      let cleanedCount = 0;

      for (const key of sessionKeys) {
        const sessionData = await redisClient.get(key);
        if (sessionData) {
          try {
            const parsed = JSON.parse(sessionData);
            const expiresAt = new Date(parsed.cookie?.expires || 0);
            
            if (expiresAt < new Date()) {
              await redisClient.del(key);
              cleanedCount++;
            }
          } catch (parseError) {
            // Remove invalid session data
            await redisClient.del(key);
            cleanedCount++;
          }
        }
      }

      if (cleanedCount > 0) {
        console.log(`[Redis Session] Cleaned up ${cleanedCount} expired sessions`);
      }

      return cleanedCount;
    } catch (error) {
      console.error('[Redis Session] Error cleaning up expired sessions:', error);
      return 0;
    }
  }

  // Health monitoring
  async getSessionHealth(): Promise<{
    totalSessions: number;
    activeUsers: number;
    averageSessionAge: number;
    suspiciousActivities: number;
  }> {
    try {
      const sessionKeys = await redisClient.keys('sess:*');
      const suspiciousKeys = await redisClient.keys('suspicious:*');
      
      const activeUsers = new Set<number>();
      let totalSessionAge = 0;
      let validSessions = 0;

      for (const key of sessionKeys) {
        const sessionData = await redisClient.get(key);
        if (sessionData) {
          try {
            const parsed = JSON.parse(sessionData);
            if (parsed.userId) {
              activeUsers.add(parsed.userId);
              
              const createdAt = new Date(parsed.cookie?.originalMaxAge ? 
                Date.now() - parsed.cookie.originalMaxAge : 
                Date.now()
              );
              totalSessionAge += Date.now() - createdAt.getTime();
              validSessions++;
            }
          } catch (parseError) {
            // Skip invalid sessions
          }
        }
      }

      return {
        totalSessions: sessionKeys.length,
        activeUsers: activeUsers.size,
        averageSessionAge: validSessions > 0 ? totalSessionAge / validSessions / 1000 / 60 : 0, // in minutes
        suspiciousActivities: suspiciousKeys.length
      };
    } catch (error) {
      console.error('[Redis Session] Error getting session health:', error);
      return {
        totalSessions: 0,
        activeUsers: 0,
        averageSessionAge: 0,
        suspiciousActivities: 0
      };
    }
  }
}

// Export singleton instance
export const redisSessionManager = new RedisSessionManager();