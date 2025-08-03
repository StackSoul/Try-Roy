import { db } from "./db.js";
import { 
  subscriptionPlans, 
  userSubscriptions, 
  monthlyUsage, 
  overageCharges, 
  aiUsageLog,
  users,
  type SubscriptionPlan,
  type UserSubscription,
  type MonthlyUsage,
  type OverageCharge,
  type AiUsageLog,
  type User
} from "@shared/schema";
import { eq, and, desc, gte, lte } from "drizzle-orm";

export class SubscriptionService {

  // Get all subscription plans
  async getSubscriptionPlans(): Promise<SubscriptionPlan[]> {
    return await db.select().from(subscriptionPlans).where(eq(subscriptionPlans.isActive, true));
  }

  // Get subscription plan by name
  async getSubscriptionPlanByName(name: string): Promise<SubscriptionPlan | null> {
    const plans = await db.select().from(subscriptionPlans).where(
      and(
        eq(subscriptionPlans.name, name),
        eq(subscriptionPlans.isActive, true)
      )
    );
    return plans[0] || null;
  }

  // Get user's current subscription
  async getUserSubscription(userId: number): Promise<UserSubscription | null> {
    const subscriptions = await db.select().from(userSubscriptions).where(
      eq(userSubscriptions.userId, userId)
    ).orderBy(desc(userSubscriptions.createdAt));

    return subscriptions[0] || null;
  }

  // Get user's subscription plan details
  async getUserSubscriptionPlan(userId: number): Promise<SubscriptionPlan | null> {
    const subscription = await this.getUserSubscription(userId);
    if (!subscription) {
      // Return free plan by default
      return await this.getSubscriptionPlanByName('free');
    }

    const plans = await db.select().from(subscriptionPlans).where(
      eq(subscriptionPlans.id, subscription.planId)
    );
    return plans[0] || null;
  }

  // Create or update user subscription
  async createOrUpdateUserSubscription(
    userId: number, 
    planId: number, 
    subscriptionData: Partial<UserSubscription>
  ): Promise<UserSubscription> {
    const existingSubscription = await this.getUserSubscription(userId);

    if (existingSubscription) {
      // Update existing subscription
      await db.update(userSubscriptions)
        .set({
          ...subscriptionData,
          planId,
          updatedAt: new Date()
        })
        .where(eq(userSubscriptions.id, existingSubscription.id));

      return { ...existingSubscription, ...subscriptionData, planId };
    } else {
      // Create new subscription
      const newSubscription = await db.insert(userSubscriptions)
        .values({
          userId,
          planId,
          ...subscriptionData
        })
        .returning();

      return newSubscription[0];
    }
  }

  // Get current month's usage for a user
  async getMonthlyUsage(userId: number, monthYear?: string): Promise<MonthlyUsage | null> {
    const targetMonth = monthYear || new Date().toISOString().slice(0, 7); // YYYY-MM format

    const usage = await db.select().from(monthlyUsage).where(
      and(
        eq(monthlyUsage.userId, userId),
        eq(monthlyUsage.monthYear, targetMonth)
      )
    );

    return usage[0] || null;
  }

  // Create or update monthly usage
  async updateMonthlyUsage(
    userId: number, 
    tokensUsed: number, 
    transcriptionMinutes: number, 
    overageChargesAmount: number = 0
  ): Promise<MonthlyUsage> {
    const monthYear = new Date().toISOString().slice(0, 7);
    const existingUsage = await this.getMonthlyUsage(userId, monthYear);

    if (existingUsage) {
      // Update existing usage
      const updatedUsage = await db.update(monthlyUsage)
        .set({
          tokensUsed: existingUsage.tokensUsed + tokensUsed,
          transcriptionMinutes: existingUsage.transcriptionMinutes + transcriptionMinutes,
          overageCharges: existingUsage.overageCharges + overageChargesAmount,
          updatedAt: new Date()
        })
        .where(eq(monthlyUsage.id, existingUsage.id))
        .returning();

      return updatedUsage[0];
    } else {
      // Create new usage record
      const newUsage = await db.insert(monthlyUsage)
        .values({
          userId,
          monthYear,
          tokensUsed,
          transcriptionMinutes,
          overageCharges: overageChargesAmount
        })
        .returning();

      return newUsage[0];
    }
  }

  // Log AI usage
  async logAiUsage(
    userId: number,
    operationType: string,
    modelUsed: string,
    inputTokens: number,
    outputTokens: number,
    estimatedCost: number,
    processingTime?: number,
    success: boolean = true,
    errorMessage?: string,
    metadata?: any
  ): Promise<AiUsageLog> {
    const totalTokens = inputTokens + outputTokens;

    const logEntry = await db.insert(aiUsageLog)
      .values({
        userId,
        operationType,
        modelUsed,
        inputTokens,
        outputTokens,
        totalTokens,
        estimatedCost,
        processingTime,
        success,
        errorMessage,
        metadata
      })
      .returning();

    return logEntry[0];
  }

  // Check if user has access to a feature
  async hasFeatureAccess(userId: number, featureName: string): Promise<boolean> {
    const userPlan = await this.getUserSubscriptionPlan(userId);
    if (!userPlan) {
      return false;
    }

    const features = userPlan.features as string[];
    return features.includes(featureName);
  }

  // Check if user is within usage limits
  async checkUsageLimits(userId: number): Promise<{
    withinTokenLimit: boolean;
    withinTranscriptionLimit: boolean;
    tokenUsage: number;
    transcriptionUsage: number;
    tokenLimit: number;
    transcriptionLimit: number;
  }> {
    const userPlan = await this.getUserSubscriptionPlan(userId);
    const currentUsage = await this.getMonthlyUsage(userId);

    if (!userPlan) {
      return {
        withinTokenLimit: false,
        withinTranscriptionLimit: false,
        tokenUsage: 0,
        transcriptionUsage: 0,
        tokenLimit: 0,
        transcriptionLimit: 0
      };
    }

    const tokenUsage = currentUsage?.tokensUsed || 0;
    const transcriptionUsage = currentUsage?.transcriptionMinutes || 0;
    const tokenLimit = userPlan.monthlyTokens;
    const transcriptionLimit = userPlan.transcriptionHours * 60; // Convert to minutes

    return {
      withinTokenLimit: tokenLimit === -1 || tokenUsage <= tokenLimit,
      withinTranscriptionLimit: transcriptionLimit === -1 || transcriptionUsage <= transcriptionLimit,
      tokenUsage,
      transcriptionUsage,
      tokenLimit,
      transcriptionLimit
    };
  }

  // Calculate overage costs
  async calculateOverageCosts(
    userId: number,
    additionalTokens: number = 0,
    additionalMinutes: number = 0
  ): Promise<{
    tokenOverageCost: number;
    transcriptionOverageCost: number;
    totalOverageCost: number;
  }> {
    const userPlan = await this.getUserSubscriptionPlan(userId);
    const currentUsage = await this.getMonthlyUsage(userId);

    if (!userPlan || !userPlan.overageRates) {
      return {
        tokenOverageCost: 0,
        transcriptionOverageCost: 0,
        totalOverageCost: 0
      };
    }

    const rates = userPlan.overageRates as { tokens: number; transcription: number };
    const tokenUsage = (currentUsage?.tokensUsed || 0) + additionalTokens;
    const transcriptionUsage = (currentUsage?.transcriptionMinutes || 0) + additionalMinutes;

    // Calculate token overage
    let tokenOverageCost = 0;
    if (userPlan.monthlyTokens !== -1 && tokenUsage > userPlan.monthlyTokens) {
      const overageTokens = tokenUsage - userPlan.monthlyTokens;
      tokenOverageCost = Math.floor((overageTokens / 1000) * rates.tokens * 100); // Convert to cents
    }

    // Calculate transcription overage
    let transcriptionOverageCost = 0;
    const transcriptionLimit = userPlan.transcriptionHours * 60;
    if (transcriptionLimit !== -1 && transcriptionUsage > transcriptionLimit) {
      const overageMinutes = transcriptionUsage - transcriptionLimit;
      transcriptionOverageCost = Math.floor(overageMinutes * rates.transcription * 100); // Convert to cents
    }

    return {
      tokenOverageCost,
      transcriptionOverageCost,
      totalOverageCost: tokenOverageCost + transcriptionOverageCost
    };
  }

  // Add overage charge record
  async addOverageCharge(
    userId: number,
    chargeType: string,
    amount: number,
    quantity: number,
    usageDetails?: any
  ): Promise<OverageCharge> {
    const monthYear = new Date().toISOString().slice(0, 7);
    const currentUsage = await this.getMonthlyUsage(userId, monthYear);

    if (!currentUsage) {
      throw new Error('No usage record found for current month');
    }

    const charge = await db.insert(overageCharges)
      .values({
        userId,
        usageId: currentUsage.id,
        chargeType,
        amount,
        quantity,
        usageDetails,
        billingPeriod: monthYear
      })
      .returning();

    return charge[0];
  }

  // Get user's overage charges for a billing period
  async getOverageCharges(userId: number, billingPeriod?: string): Promise<OverageCharge[]> {
    const targetPeriod = billingPeriod || new Date().toISOString().slice(0, 7);

    return await db.select().from(overageCharges).where(
      and(
        eq(overageCharges.userId, userId),
        eq(overageCharges.billingPeriod, targetPeriod)
      )
    ).orderBy(desc(overageCharges.createdAt));
  }

  // Get user's usage analytics
  async getUserUsageAnalytics(userId: number, months: number = 3): Promise<{
    monthlyUsage: MonthlyUsage[];
    aiUsageLog: AiUsageLog[];
    overageCharges: OverageCharge[];
  }> {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - months);

    const [monthlyUsageData, aiUsageData, overageChargeData] = await Promise.all([
      db.select().from(monthlyUsage).where(
        and(
          eq(monthlyUsage.userId, userId),
          gte(monthlyUsage.createdAt, startDate),
          lte(monthlyUsage.createdAt, endDate)
        )
      ).orderBy(desc(monthlyUsage.createdAt)),

      db.select().from(aiUsageLog).where(
        and(
          eq(aiUsageLog.userId, userId),
          gte(aiUsageLog.createdAt, startDate),
          lte(aiUsageLog.createdAt, endDate)
        )
      ).orderBy(desc(aiUsageLog.createdAt)),

      db.select().from(overageCharges).where(
        and(
          eq(overageCharges.userId, userId),
          gte(overageCharges.createdAt, startDate),
          lte(overageCharges.createdAt, endDate)
        )
      ).orderBy(desc(overageCharges.createdAt))
    ]);

    return {
      monthlyUsage: monthlyUsageData,
      aiUsageLog: aiUsageData,
      overageCharges: overageChargeData
    };
  }

  // Initialize free plan subscription for new users
  async initializeFreeSubscription(userId: number): Promise<UserSubscription> {
    const freePlan = await this.getSubscriptionPlanByName('free');
    if (!freePlan) {
      throw new Error('Free plan not found');
    }

    return await this.createOrUpdateUserSubscription(userId, freePlan.id, {
      status: 'active',
      currentPeriodStart: new Date(),
      currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days from now
    });
  }

  // Update user subscription
  async updateUserSubscription(
    userId: number, 
    subscriptionData: Partial<UserSubscription>
  ): Promise<UserSubscription> {
    const existingSubscription = await this.getUserSubscription(userId);

    if (!existingSubscription) {
      throw new Error('No subscription found for user');
    }

    // Update existing subscription
    await db.update(userSubscriptions)
      .set({
        ...subscriptionData,
        updatedAt: new Date()
      })
      .where(eq(userSubscriptions.id, existingSubscription.id));

    return { ...existingSubscription, ...subscriptionData };
  }

  // Reset monthly usage
  async resetMonthlyUsage(userId: number): Promise<void> {
    const monthYear = new Date().toISOString().slice(0, 7);

    await db.update(monthlyUsage)
      .set({
        tokensUsed: 0,
        transcriptionMinutes: 0,
        overageCharges: 0,
        updatedAt: new Date()
      })
      .where(and(
        eq(monthlyUsage.userId, userId),
        eq(monthlyUsage.monthYear, monthYear)
      ));
  }

  // Get subscription plan by ID
  async getSubscriptionPlan(planId: number): Promise<SubscriptionPlan | null> {
    const plans = await db.select().from(subscriptionPlans).where(
      and(
        eq(subscriptionPlans.id, planId),
        eq(subscriptionPlans.isActive, true)
      )
    );
    return plans[0] || null;
  }

  // Get user's subscription history
  async getSubscriptionHistory(userId: number): Promise<Array<{
    id: number;
    planName: string;
    amount: number;
    status: string;
    currentPeriodStart: Date;
    currentPeriodEnd: Date;
    createdAt: Date;
  }>> {
    const subscriptions = await db.select({
      id: userSubscriptions.id,
      planId: userSubscriptions.planId,
      status: userSubscriptions.status,
      currentPeriodStart: userSubscriptions.currentPeriodStart,
      currentPeriodEnd: userSubscriptions.currentPeriodEnd,
      createdAt: userSubscriptions.createdAt,
      planName: subscriptionPlans.name,
      planPrice: subscriptionPlans.price
    })
    .from(userSubscriptions)
    .innerJoin(subscriptionPlans, eq(userSubscriptions.planId, subscriptionPlans.id))
    .where(eq(userSubscriptions.userId, userId))
    .orderBy(desc(userSubscriptions.createdAt));

    return subscriptions.map(sub => ({
      id: sub.id,
      planName: sub.planName,
      amount: sub.planPrice, // This is already in dollars from the database
      status: sub.status,
      currentPeriodStart: sub.currentPeriodStart ? new Date(sub.currentPeriodStart) : new Date(),
      currentPeriodEnd: sub.currentPeriodEnd ? new Date(sub.currentPeriodEnd) : new Date(),
      createdAt: new Date(sub.createdAt)
    }));
  }
}

// Export singleton instance
export const subscriptionService = new SubscriptionService();