import { storage } from "./storage";
import { subscriptionLimits } from "@shared/schema";

export interface FeatureAccess {
  canAccessFeature: boolean;
  reason?: string;
  upgradeRequired?: boolean;
  currentPlan?: string;
  requiredPlan?: string;
  subscriptionStatus?: string;
  accessUntil?: string;
  gracePeriodEnd?: string;
  canReactivate?: boolean;
}

export interface UsageLimitCheck {
  canProceed: boolean;
  reason?: string;
  currentUsage: number;
  limit: number;
  estimatedCost?: number;
}

export class FeatureAccessControl {
  // Check if user can access a specific feature based on their subscription
  static async checkFeatureAccess(userId: number, feature: string): Promise<FeatureAccess> {
    try {
      const subscription = await storage.getUserSubscription(userId);
      const plan = subscription ? await storage.getSubscriptionPlanById(subscription.planId) : null;
      
      // Default to free tier if no subscription
      const currentPlan = plan?.name || 'free';
      const features = plan?.features || ['speech_to_text'];
      
      // Enhanced logic: Handle pending_cancellation status properly
      if (subscription && plan) {
        const now = new Date();
        const currentPeriodEnd = subscription.currentPeriodEnd ? new Date(subscription.currentPeriodEnd) : null;
        const gracePeriodEnd = subscription.gracePeriodEnd ? new Date(subscription.gracePeriodEnd) : null;
        
        // User retains FULL access until billing period ends, even if pending cancellation
        if (subscription.status === 'active' || 
           (subscription.status === 'pending_cancellation' && currentPeriodEnd && now <= currentPeriodEnd)) {
          
          // Check if feature is included in current plan
          const hasAccess = features.includes(feature);
          
          if (hasAccess) {
            return { 
              canAccessFeature: true, 
              currentPlan,
              subscriptionStatus: subscription.status,
              accessUntil: currentPeriodEnd?.toISOString()
            };
          }
          
          // If feature not in plan, deny access with proper upgrade message
          const requiredPlan = this.getRequiredPlanForFeature(feature);
          return {
            canAccessFeature: false,
            reason: `Feature "${feature}" requires ${requiredPlan} plan or higher`,
            upgradeRequired: true,
            currentPlan,
            requiredPlan,
            subscriptionStatus: subscription.status
          };
        }
        
        // During grace period (after billing period ends): Limited access to basic features only
        if (subscription.status === 'pending_cancellation' && 
            currentPeriodEnd && gracePeriodEnd && 
            now > currentPeriodEnd && now <= gracePeriodEnd) {
          
          // Allow only basic features during grace period
          const basicFeatures = ['speech_to_text'];
          if (basicFeatures.includes(feature)) {
            return { 
              canAccessFeature: true, 
              currentPlan: 'free', // Limited to free features
              subscriptionStatus: 'grace_period',
              gracePeriodEnd: gracePeriodEnd.toISOString()
            };
          }
          
          return {
            canAccessFeature: false,
            reason: 'Feature access limited during grace period. Reactivate subscription for full access.',
            upgradeRequired: false,
            currentPlan: 'free',
            subscriptionStatus: 'grace_period',
            canReactivate: true
          };
        }
        
        // Normal subscription - check feature access
        if (subscription.status === 'active') {
          const hasAccess = features.includes(feature);
          if (hasAccess) {
            return { canAccessFeature: true, currentPlan };
          }
        }
      }
      
      // Determine required plan for the feature
      const requiredPlan = this.getRequiredPlanForFeature(feature);
      
      return {
        canAccessFeature: false,
        reason: `Feature "${feature}" requires ${requiredPlan} plan or higher`,
        upgradeRequired: true,
        currentPlan,
        requiredPlan
      };
    } catch (error) {
      console.error('Error checking feature access:', error);
      return {
        canAccessFeature: false,
        reason: 'Error checking feature access',
        currentPlan: 'free'
      };
    }
  }

  // Check if user can proceed with token usage
  static async checkTokenUsage(userId: number, estimatedTokens: number): Promise<UsageLimitCheck> {
    try {
      const subscription = await storage.getUserSubscription(userId);
      const plan = subscription ? await storage.getSubscriptionPlanById(subscription.planId) : null;
      
      // Enhanced logic: Handle pending_cancellation status
      if (subscription && plan) {
        const now = new Date();
        const currentPeriodEnd = subscription.currentPeriodEnd ? new Date(subscription.currentPeriodEnd) : null;
        const gracePeriodEnd = subscription.gracePeriodEnd ? new Date(subscription.gracePeriodEnd) : null;
        
        // Full token usage until billing period ends, even if pending cancellation
        if (subscription.status === 'active' || 
           (subscription.status === 'pending_cancellation' && currentPeriodEnd && now <= currentPeriodEnd)) {
          
          // Get current usage
          const usage = await storage.getUserUsageStatus(userId);
          const currentTokens = usage?.currentTokens || 0;
          const tokenLimit = plan.monthlyTokens;
          
          // Unlimited tokens for enterprise
          if (tokenLimit === -1) {
            return { canProceed: true, currentUsage: currentTokens, limit: -1 };
          }
          
          // Check if proceeding would exceed limit
          const wouldExceedLimit = (currentTokens + estimatedTokens) > tokenLimit;
          
          if (wouldExceedLimit) {
            // Calculate overage cost
            const overage = (currentTokens + estimatedTokens) - tokenLimit;
            const overageRate = plan.overageRates?.tokens || 0;
            const estimatedCost = overage * overageRate;
            
            return {
              canProceed: true, // Allow with overage
              currentUsage: currentTokens,
              limit: tokenLimit,
              estimatedCost: Math.round(estimatedCost * 100) // in cents
            };
          }
          
          return {
            canProceed: true,
            currentUsage: currentTokens,
            limit: tokenLimit
          };
        }
        
        // During grace period: No token usage allowed
        if (subscription.status === 'pending_cancellation' && 
            currentPeriodEnd && gracePeriodEnd && 
            now > currentPeriodEnd && now <= gracePeriodEnd) {
          return {
            canProceed: false,
            reason: 'Token usage limited during grace period. Reactivate subscription for full access.',
            currentUsage: 0,
            limit: 0
          };
        }
      }
      
      // Free tier has no token limits (speech-to-text only)
      return { canProceed: true, currentUsage: 0, limit: 0 };
      
    } catch (error) {
      console.error('Error checking token usage:', error);
      return {
        canProceed: false,
        reason: 'Error checking token usage',
        currentUsage: 0,
        limit: 0
      };
    }
  }

  // Check if user can proceed with transcription
  static async checkTranscriptionUsage(userId: number, estimatedMinutes: number): Promise<UsageLimitCheck> {
    try {
      const subscription = await storage.getUserSubscription(userId);
      const plan = subscription ? await storage.getSubscriptionPlanById(subscription.planId) : null;
      
      // Enhanced logic: Handle pending_cancellation status
      if (subscription && plan) {
        const now = new Date();
        const currentPeriodEnd = subscription.currentPeriodEnd ? new Date(subscription.currentPeriodEnd) : null;
        const gracePeriodEnd = subscription.gracePeriodEnd ? new Date(subscription.gracePeriodEnd) : null;
        
        // Full transcription usage until billing period ends, even if pending cancellation
        if (subscription.status === 'active' || 
           (subscription.status === 'pending_cancellation' && currentPeriodEnd && now <= currentPeriodEnd)) {
          
          // Get current usage
          const usage = await storage.getUserUsageStatus(userId);
          const currentMinutes = usage?.currentMinutes || 0;
          const transcriptionLimit = plan.transcriptionHours * 60; // Convert to minutes
          
          // Unlimited transcription for enterprise
          if (plan.transcriptionHours === -1) {
            return { canProceed: true, currentUsage: currentMinutes, limit: -1 };
          }
          
          // Check if proceeding would exceed limit
          const wouldExceedLimit = (currentMinutes + estimatedMinutes) > transcriptionLimit;
          
          if (wouldExceedLimit) {
            // Calculate overage cost
            const overage = (currentMinutes + estimatedMinutes) - transcriptionLimit;
            const overageRate = plan.overageRates?.transcription || 0;
            const estimatedCost = overage * overageRate;
            
            return {
              canProceed: true, // Allow with overage
              currentUsage: currentMinutes,
              limit: transcriptionLimit,
              estimatedCost: Math.round(estimatedCost * 100) // in cents
            };
          }
          
          return {
            canProceed: true,
            currentUsage: currentMinutes,
            limit: transcriptionLimit
          };
        }
        
        // During grace period: No file transcription allowed
        if (subscription.status === 'pending_cancellation' && 
            currentPeriodEnd && gracePeriodEnd && 
            now > currentPeriodEnd && now <= gracePeriodEnd) {
          return {
            canProceed: false,
            reason: 'File transcription limited during grace period. Reactivate subscription for full access.',
            currentUsage: 0,
            limit: 0
          };
        }
      }
      
      // Free tier cannot access file transcription
      return {
        canProceed: false,
        reason: 'File transcription requires Starter plan or higher',
        currentUsage: 0,
        limit: 0
      };
      
    } catch (error) {
      console.error('Error checking transcription usage:', error);
      return {
        canProceed: false,
        reason: 'Error checking transcription usage',
        currentUsage: 0,
        limit: 0
      };
    }
  }

  // Get required plan for a specific feature
  private static getRequiredPlanForFeature(feature: string): string {
    const featurePlanMap: { [key: string]: string } = {
      'speech_to_text': 'free',
      'file_transcription': 'starter',
      'audio_recordings': 'starter',
      'learning_platform': 'starter',
      'content_library': 'starter',
      'ai_chat': 'starter',
      'quiz_generation': 'starter',
      'flashcard_generation': 'starter',
      'notes_generation': 'starter',
      'priority_support': 'premium',
      'custom_integrations': 'enterprise',
      'unlimited_usage': 'enterprise'
    };
    
    return featurePlanMap[feature] || 'starter';
  }

  // Create middleware for feature access control
  static createFeatureMiddleware(requiredFeature: string) {
    return async (req: any, res: any, next: any) => {
      try {
        const userId = req.session?.userId;
        
        if (!userId) {
          return res.status(401).json({ message: 'Authentication required' });
        }
        
        const access = await this.checkFeatureAccess(userId, requiredFeature);
        
        if (!access.canAccessFeature) {
          return res.status(403).json({
            message: access.reason,
            upgradeRequired: access.upgradeRequired,
            currentPlan: access.currentPlan,
            requiredPlan: access.requiredPlan
          });
        }
        
        next();
      } catch (error) {
        console.error('Feature access middleware error:', error);
        res.status(500).json({ message: 'Error checking feature access' });
      }
    };
  }

  // Create middleware for usage limit checking
  static createUsageMiddleware(type: 'tokens' | 'transcription', estimatedUsage: number) {
    return async (req: any, res: any, next: any) => {
      try {
        const userId = req.session?.userId;
        
        if (!userId) {
          return res.status(401).json({ message: 'Authentication required' });
        }
        
        const check = type === 'tokens' 
          ? await this.checkTokenUsage(userId, estimatedUsage)
          : await this.checkTranscriptionUsage(userId, estimatedUsage);
        
        if (!check.canProceed) {
          return res.status(403).json({
            message: check.reason,
            currentUsage: check.currentUsage,
            limit: check.limit
          });
        }
        
        // Add usage info to request for logging
        req.usageInfo = {
          currentUsage: check.currentUsage,
          limit: check.limit,
          estimatedCost: check.estimatedCost
        };
        
        next();
      } catch (error) {
        console.error('Usage middleware error:', error);
        res.status(500).json({ message: 'Error checking usage limits' });
      }
    };
  }
}