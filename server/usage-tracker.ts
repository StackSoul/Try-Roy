import { subscriptionService } from "./subscription-service.js";
import { db } from "./db.js";
import { users } from "@shared/schema";
import { eq } from "drizzle-orm";

// Token cost calculations based on OpenAI and other AI service pricing
const AI_COSTS = {
  'gpt-4o-mini': {
    inputTokenCost: 0.00015 / 1000,   // $0.15 per 1M input tokens
    outputTokenCost: 0.0006 / 1000,   // $0.60 per 1M output tokens
  },
  'deepgram-nova-2': {
    costPerMinute: 0.0043,            // $0.0043 per minute
  }
};

// Operation type definitions
export type OperationType = 
  | 'quiz_generation'
  | 'flashcard_generation' 
  | 'notes_generation'
  | 'ai_chat'
  | 'file_transcription'
  | 'audio_transcription'
  | 'speech_to_text';

export interface UsageResult {
  allowed: boolean;
  withinLimits: boolean;
  overageCost?: number;
  message?: string;
  usageDetails?: {
    currentTokens: number;
    currentMinutes: number;
    tokenLimit: number;
    transcriptionLimit: number;
  };
}

export interface TokenUsageData {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  estimatedCost: number;
  operationType: OperationType;
  modelUsed: string;
  metadata?: any;
}

export class UsageTracker {
  
  // Check if user can perform an operation (pre-operation check)
  async checkOperationAllowed(
    userId: number, 
    operationType: OperationType,
    estimatedTokens: number = 0,
    estimatedMinutes: number = 0
  ): Promise<UsageResult> {
    // Check if user has feature access
    const hasAccess = await subscriptionService.hasFeatureAccess(userId, operationType);
    if (!hasAccess) {
      return {
        allowed: false,
        withinLimits: false,
        message: `This feature requires a paid subscription plan. Please upgrade to access ${operationType.replace('_', ' ')}.`
      };
    }

    // Check current usage limits
    const usageLimits = await subscriptionService.checkUsageLimits(userId);
    
    // For speech-to-text, always allow (it's free and browser-based)
    if (operationType === 'speech_to_text') {
      return {
        allowed: true,
        withinLimits: true,
        usageDetails: {
          currentTokens: usageLimits.tokenUsage,
          currentMinutes: usageLimits.transcriptionUsage,
          tokenLimit: usageLimits.tokenLimit,
          transcriptionLimit: usageLimits.transcriptionLimit
        }
      };
    }

    // For file and audio transcription, check if user has paid subscription
    if (operationType === 'file_transcription' || operationType === 'audio_transcription') {
      if (usageLimits.transcriptionLimit === 0) {
        return {
          allowed: false,
          withinLimits: false,
          message: 'File transcription and audio recording features require a paid subscription. Free users have access to speech-to-text only.'
        };
      }
    }

    // Check token limits for AI operations
    if (estimatedTokens > 0) {
      const projectedTokens = usageLimits.tokenUsage + estimatedTokens;
      
      if (usageLimits.tokenLimit !== -1 && projectedTokens > usageLimits.tokenLimit) {
        // Calculate overage cost
        const overageCost = await subscriptionService.calculateOverageCosts(
          userId, 
          estimatedTokens, 
          0
        );
        
        return {
          allowed: true,
          withinLimits: false,
          overageCost: overageCost.tokenOverageCost,
          message: `This operation will use ${estimatedTokens} tokens and incur $${(overageCost.tokenOverageCost / 100).toFixed(3)} in overage charges.`,
          usageDetails: {
            currentTokens: usageLimits.tokenUsage,
            currentMinutes: usageLimits.transcriptionUsage,
            tokenLimit: usageLimits.tokenLimit,
            transcriptionLimit: usageLimits.transcriptionLimit
          }
        };
      }
    }

    // Check transcription limits
    if (estimatedMinutes > 0) {
      const projectedMinutes = usageLimits.transcriptionUsage + estimatedMinutes;
      
      if (usageLimits.transcriptionLimit !== -1 && projectedMinutes > usageLimits.transcriptionLimit) {
        // Calculate overage cost
        const overageCost = await subscriptionService.calculateOverageCosts(
          userId, 
          0, 
          estimatedMinutes
        );
        
        return {
          allowed: true,
          withinLimits: false,
          overageCost: overageCost.transcriptionOverageCost,
          message: `This transcription will use ${estimatedMinutes} minutes and incur $${(overageCost.transcriptionOverageCost / 100).toFixed(2)} in overage charges.`,
          usageDetails: {
            currentTokens: usageLimits.tokenUsage,
            currentMinutes: usageLimits.transcriptionUsage,
            tokenLimit: usageLimits.tokenLimit,
            transcriptionLimit: usageLimits.transcriptionLimit
          }
        };
      }
    }

    // Within limits
    return {
      allowed: true,
      withinLimits: true,
      usageDetails: {
        currentTokens: usageLimits.tokenUsage,
        currentMinutes: usageLimits.transcriptionUsage,
        tokenLimit: usageLimits.tokenLimit,
        transcriptionLimit: usageLimits.transcriptionLimit
      }
    };
  }

  // Track AI token usage after operation completion
  async trackTokenUsage(userId: number, usageData: TokenUsageData): Promise<void> {
    const { inputTokens, outputTokens, totalTokens, operationType, modelUsed, metadata } = usageData;
    
    // Calculate actual cost based on model
    let actualCost = 0;
    if (modelUsed === 'gpt-4o-mini') {
      actualCost = (inputTokens * AI_COSTS['gpt-4o-mini'].inputTokenCost) + 
                   (outputTokens * AI_COSTS['gpt-4o-mini'].outputTokenCost);
    }
    
    // Convert to cents for storage
    const costInCents = Math.ceil(actualCost * 100);
    
    // Ensure all numeric values are valid
    const safeInputTokens = isNaN(inputTokens) ? 1 : Math.max(1, inputTokens);
    const safeOutputTokens = isNaN(outputTokens) ? 1 : Math.max(1, outputTokens);
    const safeCostInCents = isNaN(costInCents) ? 1 : Math.max(1, costInCents);
    const safeProcessingTime = isNaN(metadata?.processingTime) ? undefined : metadata?.processingTime;
    
    // Log AI usage
    await subscriptionService.logAiUsage(
      userId,
      operationType,
      modelUsed,
      safeInputTokens,
      safeOutputTokens,
      safeCostInCents,
      safeProcessingTime,
      true,
      undefined,
      metadata
    );
    
    // Update monthly usage
    await subscriptionService.updateMonthlyUsage(userId, totalTokens, 0);
    
    // Check if this usage resulted in overage charges
    const overageCosts = await subscriptionService.calculateOverageCosts(userId);
    if (overageCosts.tokenOverageCost > 0) {
      await subscriptionService.addOverageCharge(
        userId,
        'token_overage',
        overageCosts.tokenOverageCost,
        totalTokens,
        {
          operationType,
          modelUsed,
          inputTokens,
          outputTokens,
          actualCost: costInCents
        }
      );
    }
  }

  // Track transcription usage
  async trackTranscriptionUsage(
    userId: number, 
    durationMinutes: number, 
    operationType: OperationType,
    metadata?: any
  ): Promise<void> {
    // Calculate cost based on Deepgram pricing
    const actualCost = durationMinutes * AI_COSTS['deepgram-nova-2'].costPerMinute;
    const costInCents = Math.ceil(actualCost * 100);
    
    // Log transcription usage
    await subscriptionService.logAiUsage(
      userId,
      operationType,
      'deepgram-nova-2',
      0,
      0,
      costInCents,
      metadata?.processingTime,
      true,
      undefined,
      { durationMinutes, ...metadata }
    );
    
    // Update monthly usage
    await subscriptionService.updateMonthlyUsage(userId, 0, durationMinutes);
    
    // Check if this usage resulted in overage charges
    const overageCosts = await subscriptionService.calculateOverageCosts(userId);
    if (overageCosts.transcriptionOverageCost > 0) {
      await subscriptionService.addOverageCharge(
        userId,
        'transcription_overage',
        overageCosts.transcriptionOverageCost,
        durationMinutes,
        {
          operationType,
          actualCost: costInCents,
          ...metadata
        }
      );
    }
  }

  // Get user's current usage status
  async getUserUsageStatus(userId: number): Promise<{
    currentPlan: any;
    monthlyUsage: any;
    usageLimits: any;
    overageCharges: any;
    projectedCosts: any;
  }> {
    const [currentPlan, monthlyUsageData, usageLimits, overageCharges] = await Promise.all([
      subscriptionService.getUserSubscriptionPlan(userId),
      subscriptionService.getMonthlyUsage(userId),
      subscriptionService.checkUsageLimits(userId),
      subscriptionService.getOverageCharges(userId)
    ]);
    
    const projectedCosts = await subscriptionService.calculateOverageCosts(userId);
    
    return {
      currentPlan,
      monthlyUsage: monthlyUsageData,
      usageLimits,
      overageCharges,
      projectedCosts
    };
  }

  // Estimate token usage for different operations
  estimateTokenUsage(operationType: OperationType, contentLength: number): number {
    const baseEstimates = {
      'quiz_generation': Math.ceil(contentLength / 3), // ~1 token per 3 characters
      'flashcard_generation': Math.ceil(contentLength / 4), // ~1 token per 4 characters
      'notes_generation': Math.ceil(contentLength / 2), // ~1 token per 2 characters
      'ai_chat': Math.ceil(contentLength / 4), // ~1 token per 4 characters
      'file_transcription': 0,
      'audio_transcription': 0,
      'speech_to_text': 0
    };
    
    return baseEstimates[operationType] || 0;
  }

  // Estimate transcription duration from file size
  estimateTranscriptionDuration(fileSizeBytes: number): number {
    // Rough estimate: 1MB of audio ≈ 1 minute of transcription
    const estimatedMinutes = Math.ceil(fileSizeBytes / (1024 * 1024));
    return Math.max(1, estimatedMinutes); // Minimum 1 minute
  }

  // Initialize user subscription on first usage
  async initializeUserSubscription(userId: number): Promise<void> {
    const existingSubscription = await subscriptionService.getUserSubscription(userId);
    if (!existingSubscription) {
      await subscriptionService.initializeFreeSubscription(userId);
    }
  }

  // Check if user needs to upgrade
  async checkUpgradeRecommendation(userId: number): Promise<{
    shouldUpgrade: boolean;
    reason: string;
    recommendedPlan: string;
    projectedSavings?: number;
  }> {
    const usageStatus = await this.getUserUsageStatus(userId);
    const currentPlan = usageStatus.currentPlan;
    
    // If user is on free plan and using paid features, recommend upgrade
    if (currentPlan?.name === 'free') {
      return {
        shouldUpgrade: true,
        reason: 'Upgrade to access all features including file transcription, AI tools, and learning platform.',
        recommendedPlan: 'starter'
      };
    }
    
    // If user has significant overage charges, recommend higher plan
    const totalOverageCharges = usageStatus.overageCharges.reduce((sum: number, charge: any) => sum + charge.amount, 0);
    if (totalOverageCharges > 500) { // $5 in overage charges
      return {
        shouldUpgrade: true,
        reason: 'Your overage charges exceed $5. Upgrading will provide more included usage.',
        recommendedPlan: currentPlan?.name === 'starter' ? 'premium' : 'enterprise',
        projectedSavings: totalOverageCharges
      };
    }
    
    return {
      shouldUpgrade: false,
      reason: 'Your current plan fits your usage patterns well.',
      recommendedPlan: currentPlan?.name || 'free'
    };
  }
}

// Export singleton instance
export const usageTracker = new UsageTracker();