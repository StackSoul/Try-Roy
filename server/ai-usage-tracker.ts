// Enhanced AI Usage Tracking System for Global Scalability
import { db } from './db';
import { aiUsageLog, monthlyUsage } from '@shared/schema';
import { eq, and, sum, count, desc, sql } from 'drizzle-orm';

interface AIUsageRecord {
  userId: number;
  operationType: 'ai_chat' | 'quiz_generation' | 'flashcard_generation' | 'notes_generation' | 'document_summary';
  modelUsed: string;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  estimatedCost: number; // in cents
  processingTime?: number;
  success: boolean;
  errorMessage?: string;
  metadata?: any;
  providerId?: string; // 'openai', 'anthropic', 'google'
}

interface ProviderUsageStats {
  providerId: string;
  totalTokens: number;
  totalCost: number;
  requestCount: number;
  successRate: number;
  avgResponseTime: number;
}

interface UserUsageStats {
  userId: number;
  currentPeriod: string;
  totalTokens: number;
  totalCost: number;
  operationBreakdown: Record<string, { tokens: number; count: number; cost: number }>;
  providerBreakdown: Record<string, ProviderUsageStats>;
  transcriptionMinutes: number;
  isOverLimit: boolean;
  tokenLimit: number;
  transcriptionLimit: number;
}

class AIUsageTracker {
  private readonly TOKEN_COSTS = {
    'gpt-4o-mini': { input: 0.00015, output: 0.0006 }, // per 1K tokens
    'claude-3-haiku': { input: 0.00025, output: 0.00125 },
    'gemini-pro': { input: 0.0005, output: 0.0015 }
  };

  async trackUsage(record: AIUsageRecord): Promise<void> {
    try {
      // Calculate cost if not provided
      let estimatedCost = record.estimatedCost;
      if (!estimatedCost && this.TOKEN_COSTS[record.modelUsed as keyof typeof this.TOKEN_COSTS]) {
        const costs = this.TOKEN_COSTS[record.modelUsed as keyof typeof this.TOKEN_COSTS];
        const inputCost = (record.inputTokens / 1000) * costs.input;
        const outputCost = (record.outputTokens / 1000) * costs.output;
        estimatedCost = Math.round((inputCost + outputCost) * 100); // Convert to cents
      }

      // Insert detailed usage log
      await db.insert(aiUsageLog).values({
        userId: record.userId,
        operationType: record.operationType,
        modelUsed: record.modelUsed,
        inputTokens: record.inputTokens,
        outputTokens: record.outputTokens,
        totalTokens: record.totalTokens,
        estimatedCost: estimatedCost || 0,
        processingTime: record.processingTime,
        success: record.success,
        errorMessage: record.errorMessage,
        metadata: {
          ...record.metadata,
          providerId: record.providerId,
          timestamp: new Date().toISOString()
        }
      });

      // Update monthly usage aggregation
      await this.updateMonthlyUsage(record.userId, record.totalTokens);

      console.log(`[AI Usage Tracker] Tracked ${record.totalTokens} tokens for user ${record.userId} (${record.operationType} via ${record.modelUsed})`);

    } catch (error) {
      console.error('[AI Usage Tracker] Error tracking usage:', error);
      // Don't throw error to avoid breaking user operations
    }
  }

  private async updateMonthlyUsage(userId: number, tokensUsed: number): Promise<void> {
    const currentMonthYear = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;

    try {
      // Try to update existing record
      const existingUsage = await db
        .select()
        .from(monthlyUsage)
        .where(and(
          eq(monthlyUsage.userId, userId),
          eq(monthlyUsage.monthYear, currentMonthYear)
        ))
        .limit(1);

      if (existingUsage.length > 0) {
        // Update existing record
        await db
          .update(monthlyUsage)
          .set({
            tokensUsed: existingUsage[0].tokensUsed + tokensUsed,
            updatedAt: new Date()
          })
          .where(eq(monthlyUsage.id, existingUsage[0].id));
      } else {
        // Create new record
        await db.insert(monthlyUsage).values({
          userId,
          monthYear: currentMonthYear,
          tokensUsed,
          transcriptionMinutes: 0,
          overageCharges: 0
        });
      }

    } catch (error) {
      console.error('[AI Usage Tracker] Error updating monthly usage:', error);
    }
  }

  async getUserUsageStats(userId: number): Promise<UserUsageStats> {
    const currentMonthYear = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;

    try {
      // Get current monthly usage
      const monthlyStats = await db
        .select()
        .from(monthlyUsage)
        .where(and(
          eq(monthlyUsage.userId, userId),
          eq(monthlyUsage.monthYear, currentMonthYear)
        ))
        .limit(1);

      const totalTokens = monthlyStats.length > 0 ? monthlyStats[0].tokensUsed : 0;
      const transcriptionMinutes = monthlyStats.length > 0 ? monthlyStats[0].transcriptionMinutes : 0;

      // Get detailed breakdown from AI usage log
      const usageBreakdown = await db
        .select({
          operationType: aiUsageLog.operationType,
          modelUsed: aiUsageLog.modelUsed,
          totalTokens: sum(aiUsageLog.totalTokens),
          totalCost: sum(aiUsageLog.estimatedCost),
          requestCount: count(aiUsageLog.id)
        })
        .from(aiUsageLog)
        .where(and(
          eq(aiUsageLog.userId, userId)
        ))
        .groupBy(aiUsageLog.operationType, aiUsageLog.modelUsed);

      // Process operation breakdown
      const operationBreakdown: Record<string, { tokens: number; count: number; cost: number }> = {};
      const providerBreakdown: Record<string, ProviderUsageStats> = {};

      for (const row of usageBreakdown) {
        const operation = row.operationType;
        const tokens = Number(row.totalTokens) || 0;
        const cost = Number(row.totalCost) || 0;
        const count = Number(row.requestCount) || 0;

        if (!operationBreakdown[operation]) {
          operationBreakdown[operation] = { tokens: 0, count: 0, cost: 0 };
        }
        operationBreakdown[operation].tokens += tokens;
        operationBreakdown[operation].count += count;
        operationBreakdown[operation].cost += cost;

        // Provider breakdown (extract from model name)
        const providerId = this.getProviderFromModel(row.modelUsed);
        if (!providerBreakdown[providerId]) {
          providerBreakdown[providerId] = {
            providerId,
            totalTokens: 0,
            totalCost: 0,
            requestCount: 0,
            successRate: 100,
            avgResponseTime: 0
          };
        }
        providerBreakdown[providerId].totalTokens += tokens;
        providerBreakdown[providerId].totalCost += cost;
        providerBreakdown[providerId].requestCount += count;
      }

      // Get user subscription limits
      const { tokenLimit, transcriptionLimit } = await this.getUserLimits(userId);

      return {
        userId,
        currentPeriod: currentMonthYear,
        totalTokens,
        totalCost: Object.values(operationBreakdown).reduce((sum, op) => sum + op.cost, 0),
        operationBreakdown,
        providerBreakdown,
        transcriptionMinutes,
        isOverLimit: totalTokens > tokenLimit,
        tokenLimit,
        transcriptionLimit
      };

    } catch (error) {
      console.error('[AI Usage Tracker] Error getting user stats:', error);
      throw error;
    }
  }

  private getProviderFromModel(modelName: string): string {
    if (modelName.includes('gpt')) return 'openai';
    if (modelName.includes('claude')) return 'anthropic';
    if (modelName.includes('gemini')) return 'google';
    return 'unknown';
  }

  private async getUserLimits(userId: number): Promise<{ tokenLimit: number; transcriptionLimit: number }> {
    try {
      // This would typically query the user's subscription
      // For now, return default limits - this should be enhanced with actual subscription data
      return {
        tokenLimit: 50000, // Free tier default
        transcriptionLimit: 0 // Free tier: no file transcription
      };
    } catch (error) {
      console.error('[AI Usage Tracker] Error getting user limits:', error);
      return { tokenLimit: 50000, transcriptionLimit: 0 };
    }
  }

  // Track provider performance
  async trackProviderPerformance(providerId: string, responseTime: number, success: boolean): Promise<void> {
    try {
      // This could be stored in a separate performance tracking table
      console.log(`[Provider Performance] ${providerId}: ${responseTime}ms, success: ${success}`);
    } catch (error) {
      console.error('[AI Usage Tracker] Error tracking provider performance:', error);
    }
  }

  // Get global usage analytics (admin only)
  async getGlobalUsageAnalytics(days: number = 30): Promise<any> {
    try {
      const analytics = await db
        .select({
          date: sql`DATE(created_at)`,
          totalTokens: sum(aiUsageLog.totalTokens),
          totalCost: sum(aiUsageLog.estimatedCost),
          requestCount: count(aiUsageLog.id),
          uniqueUsers: sql`COUNT(DISTINCT user_id)`
        })
        .from(aiUsageLog)
        .groupBy(sql`DATE(created_at)`)
        .orderBy(desc(sql`DATE(created_at)`));

      return analytics;

    } catch (error) {
      console.error('[AI Usage Tracker] Error getting global analytics:', error);
      throw error;
    }
  }

  // Check if user is within limits
  async checkUsageLimits(userId: number): Promise<{ withinLimits: boolean; details: any }> {
    try {
      const stats = await this.getUserUsageStats(userId);
      
      const withinTokenLimit = stats.totalTokens <= stats.tokenLimit;
      const withinTranscriptionLimit = stats.transcriptionMinutes <= stats.transcriptionLimit;

      return {
        withinLimits: withinTokenLimit && withinTranscriptionLimit,
        details: {
          tokens: {
            used: stats.totalTokens,
            limit: stats.tokenLimit,
            percentage: Math.round((stats.totalTokens / stats.tokenLimit) * 100),
            withinLimit: withinTokenLimit
          },
          transcription: {
            used: stats.transcriptionMinutes,
            limit: stats.transcriptionLimit,
            percentage: stats.transcriptionLimit > 0 ? Math.round((stats.transcriptionMinutes / stats.transcriptionLimit) * 100) : 0,
            withinLimit: withinTranscriptionLimit
          }
        }
      };

    } catch (error) {
      console.error('[AI Usage Tracker] Error checking usage limits:', error);
      return { withinLimits: false, details: {} };
    }
  }
}

export const aiUsageTracker = new AIUsageTracker();