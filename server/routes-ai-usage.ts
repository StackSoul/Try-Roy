import { Express } from "express";
import { storage } from "./storage";

// Middleware to require authentication
const requireAuth = (req: any, res: any, next: any) => {
  if (!req.session.userId) {
    return res.status(401).json({ message: "Authentication required" });
  }
  next();
};

export function setupAiUsageRoutes(app: Express) {
  // Get comprehensive AI usage data for authenticated user
  app.get("/api/user/ai-usage", requireAuth, async (req, res) => {
    try {
      const userId = req.session.userId!;
      
      console.log(`[AI Usage] Getting usage data for user ${userId}`);

      // Get current subscription and limits  
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Get subscription limits
      let tokenLimit = 0;
      let transcriptionLimit = 0; // hours

      switch (user.subscriptionTier) {
        case 'premium':
          tokenLimit = 500000; // 500K tokens
          transcriptionLimit = 5; // 5 hours
          break;
        case 'enterprise':
          tokenLimit = 2000000; // 2M tokens
          transcriptionLimit = 20; // 20 hours
          break;
        case 'free':
        default:
          tokenLimit = 0;
          transcriptionLimit = 0;
          break;
      }

      // Get current period dates (monthly billing cycle)
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

      // Get AI token usage for current period (placeholder - need to implement these methods)
      const tokenUsage = {
        totalTokens: 0,
        totalCost: 0,
        operationCount: 0,
        byOperation: []
      };
      const transcriptionUsage = {
        totalMinutes: 0
      };

      // Calculate usage percentages
      const tokenUsagePercent = tokenLimit > 0 ? Math.min((tokenUsage.totalTokens / tokenLimit) * 100, 100) : 0;
      const transcriptionUsagePercent = transcriptionLimit > 0 ? 
        Math.min((transcriptionUsage.totalMinutes / (transcriptionLimit * 60)) * 100, 100) : 0;

      // Calculate estimated overage costs
      let estimatedOverage = 0;
      if (tokenLimit > 0 && tokenUsage.totalTokens > tokenLimit) {
        const overageTokens = tokenUsage.totalTokens - tokenLimit;
        estimatedOverage += Math.ceil(overageTokens * 0.002); // $0.002 per 1000 tokens
      }
      if (transcriptionLimit > 0 && transcriptionUsage.totalMinutes > (transcriptionLimit * 60)) {
        const overageMinutes = transcriptionUsage.totalMinutes - (transcriptionLimit * 60);
        estimatedOverage += Math.ceil(overageMinutes * 0.25); // $0.25 per minute
      }

      const response = {
        currentPeriod: {
          totalTokens: tokenUsage.totalTokens,
          totalCost: tokenUsage.totalCost,
          operationCount: tokenUsage.operationCount,
          byOperation: tokenUsage.byOperation || []
        },
        limits: {
          tokenLimit,
          transcriptionLimit
        },
        transcriptionUsage: {
          currentMinutes: transcriptionUsage.totalMinutes,
          usagePercent: transcriptionUsagePercent
        },
        tokenUsagePercent,
        estimatedOverage,
        withinLimits: tokenUsagePercent <= 100 && transcriptionUsagePercent <= 100
      };

      console.log(`[AI Usage] User ${userId} usage: ${tokenUsage.totalTokens}/${tokenLimit} tokens (${tokenUsagePercent.toFixed(1)}%), ${transcriptionUsage.totalMinutes}/${transcriptionLimit * 60}min (${transcriptionUsagePercent.toFixed(1)}%)`);

      res.json(response);

    } catch (error) {
      console.error("[AI Usage] Error getting usage data:", error);
      res.status(500).json({ 
        message: "Failed to get AI usage data",
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });
}