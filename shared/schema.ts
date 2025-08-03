import { pgTable, text, serial, integer, boolean, timestamp, varchar, jsonb, decimal, bigint, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  password: text("password"),
  phone: text("phone"),
  googleId: text("google_id").unique(),
  avatar: text("avatar"),
  isEmailVerified: boolean("is_email_verified").default(false),
  verificationCode: text("verification_code"),
  verificationCodeExpiry: timestamp("verification_code_expiry"),
  resetPasswordToken: text("reset_password_token"),
  resetPasswordExpiry: timestamp("reset_password_expiry"),
  subscriptionTier: text("subscription_tier").notNull().default("free"), // free, premium, enterprise
  monthlyUsage: integer("monthly_usage").notNull().default(0), // in seconds
  stripeCustomerId: text("stripe_customer_id").unique(), // Stripe customer ID for payments
  role: text("role").notNull().default("user"), // user, admin, super_admin
  isActive: boolean("is_active").default(true).notNull(), // For admin panel user management
  lastLoginAt: timestamp("last_login_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const transcriptions = pgTable("transcriptions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  folderId: integer("folder_id").references(() => folders.id), // Optional folder assignment
  filename: text("filename").notNull(),
  originalText: text("original_text").notNull(),
  duration: integer("duration").notNull(), // in seconds
  wordCount: integer("word_count").notNull(),
  processingTime: integer("processing_time").notNull(), // in milliseconds
  createdAt: timestamp("created_at").defaultNow(),
  audioUrl: varchar("audio_url"), // For recorded audio files
  mp3Path: varchar("mp3_path"), // Path to converted MP3 file for playback
  shareToken: varchar("share_token").unique(), // For sharing transcriptions
  isPublic: boolean("is_public").default(false),
  wordTimings: jsonb("word_timings"), // Store word-level timing data as JSON
  sourceType: varchar("source_type").notNull().default("file_upload"), // "file_upload" or "audio_recording"
  // AWS S3 + AI integration fields
  s3Url: varchar("s3_url"), // URL of file stored in AWS S3
  s3AudioUrl: varchar("s3_audio_url"), // Audio-optimized URL for streaming playback via CloudFront
  assemblyAiId: varchar("assembly_ai_id"), // AssemblyAI transcription job ID
  processingStatus: varchar("processing_status").default("pending"), // pending, processing, completed, failed
  confidence: real("confidence"), // AssemblyAI confidence score (0.0 to 1.0)
  speakerData: jsonb("speaker_data"), // Speaker identification data from AssemblyAI
  sentimentData: jsonb("sentiment_data"), // Sentiment analysis data from AssemblyAI
});

export const audioRecordings = pgTable("audio_recordings", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  folderId: integer("folder_id").references(() => folders.id), // Optional folder assignment
  filename: varchar("filename").notNull(),
  filePath: varchar("file_path").notNull(),
  duration: integer("duration").notNull(), // in seconds
  fileSize: integer("file_size").notNull(), // in bytes
  transcriptionId: integer("transcription_id").references(() => transcriptions.id),
  shareToken: varchar("share_token").unique(),
  isPublic: boolean("is_public").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

// AWS S3-based audio recordings table
export const awsAudioRecordings = pgTable("aws_audio_recordings", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  folderId: integer("folder_id").references(() => folders.id), // Optional folder assignment
  s3Url: varchar("s3_url").notNull(), // Full S3 URL
  s3AudioUrl: varchar("s3_audio_url").notNull(), // Audio-optimized URL for playback via CloudFront
  s3Key: varchar("s3_key").notNull(), // AWS S3 key
  filename: varchar("filename").notNull(),
  duration: integer("duration").notNull().default(0), // in seconds
  fileSize: bigint("file_size", { mode: 'number' }).notNull().default(0), // in bytes
  transcriptionId: integer("transcription_id").references(() => transcriptions.id),
  shareToken: varchar("share_token").unique(),
  isPublic: boolean("is_public").default(false),
  folderPath: varchar("folder_path").default("recordings"), // S3 folder path
  recordingDate: timestamp("recording_date").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const folders = pgTable("folders", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  name: text("name").notNull(),
  type: text("type").notNull().default("transcriptions"), // "transcriptions" or "recordings"
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const templates = pgTable("templates", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  name: text("name").notNull(),
  type: text("type").notNull(), // 'summary' or 'chat'
  content: text("content").notNull(),
  isDefault: boolean("is_default").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const sais = pgTable("sais", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  name: text("name").notNull(),
  description: text("description").default(""),
  color: text("color").notNull().default("#3b82f6"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const subjects = pgTable("subjects", {
  id: serial("id").primaryKey(),
  saiId: integer("sai_id").references(() => sais.id).notNull(),
  userId: integer("user_id").references(() => users.id).notNull(),
  name: text("name").notNull(),
  description: text("description").default(""),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const documents = pgTable("documents", {
  id: serial("id").primaryKey(),
  subjectId: integer("subject_id").references(() => subjects.id).notNull(),
  userId: integer("user_id").references(() => users.id).notNull(),
  filename: text("filename").notNull(),
  originalName: text("original_name").notNull(),
  filePath: text("file_path").notNull(),
  fileType: text("file_type").notNull(),
  fileSize: integer("file_size").notNull(),
  processingStatus: text("processing_status").default("completed").notNull(), // 'processing', 'completed', 'failed'
  isYoutubeContent: boolean("is_youtube_content").default(false), // Legacy field for YouTube content
  // Phase 1A: AWS S3 Integration Fields
  s3Url: text("s3_url"),
  s3Key: text("s3_key"),
  contentType: text("content_type").default('documents'), // 'documents' or 'generated-content'
  originalText: text("original_text"), // Extracted text content
  wordCount: integer("word_count").default(0),
  processingTime: integer("processing_time").default(0), // in milliseconds
  extractedAt: timestamp("extracted_at"), // When text extraction completed
  // Phase 3: Archive System Fields
  archived: boolean("archived").default(false),
  archivedAt: timestamp("archived_at"),
  updatedAt: timestamp("updated_at").defaultNow(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const savedContent = pgTable("saved_content", {
  id: serial("id").primaryKey(),
  subjectId: integer("subject_id").references(() => subjects.id).notNull(),
  userId: integer("user_id").references(() => users.id).notNull(),
  contentType: text("content_type").notNull(), // 'quiz', 'flashcards', 'notes'
  title: text("title").notNull(),
  content: jsonb("content").notNull(), // Store the full content as JSON
  metadata: jsonb("metadata"), // Store additional metadata like scores, difficulty, etc.
  sourceDocumentId: integer("source_document_id").references(() => documents.id), // Phase 2: Link to source document
  lastAccessed: timestamp("last_accessed").defaultNow(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// New tables for enhanced quiz anti-duplicate system
export const questionConcepts = pgTable("question_concepts", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  subjectId: integer("subject_id").references(() => subjects.id).notNull(),
  conceptFingerprint: text("concept_fingerprint").notNull(),
  questionText: text("question_text").notNull(),
  sourceDocument: text("source_document"),
  difficultyLevel: text("difficulty_level"),
  topicCategory: text("topic_category"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const usedContentSegments = pgTable("used_content_segments", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  subjectId: integer("subject_id").references(() => subjects.id).notNull(),
  documentId: integer("document_id").references(() => documents.id),
  contentHash: text("content_hash").notNull(),
  paragraphStart: integer("paragraph_start"),
  paragraphEnd: integer("paragraph_end"),
  usageCount: integer("usage_count").notNull().default(1),
  importance: integer("importance").notNull().default(50), // 0-100 scale
  lastUsed: timestamp("last_used").defaultNow(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Admin action logging table
export const adminActions = pgTable("admin_actions", {
  id: serial("id").primaryKey(),
  adminId: integer("admin_id").references(() => users.id).notNull(),
  actionType: text("action_type").notNull(), // 'user_suspend', 'role_change', etc.
  targetType: text("target_type"), // 'user', 'subscription', 'content'
  targetId: integer("target_id"),
  details: jsonb("details"), // Additional action details
  ipAddress: text("ip_address"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// System announcements table
export const systemAnnouncements = pgTable("system_announcements", {
  id: serial("id").primaryKey(),
  adminId: integer("admin_id").references(() => users.id).notNull(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  targetUsers: text("target_users").default("all"), // 'all', 'free', 'premium', 'enterprise'
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Feature flags table
export const featureFlags = pgTable("feature_flags", {
  id: serial("id").primaryKey(),
  flagName: text("flag_name").notNull().unique(),
  isEnabled: boolean("is_enabled").default(false),
  description: text("description"),
  createdBy: integer("created_by").references(() => users.id),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Zod schemas for admin tables
export const insertAdminActionSchema = createInsertSchema(adminActions).omit({
  id: true,
  createdAt: true,
});

export const insertSystemAnnouncementSchema = createInsertSchema(systemAnnouncements).omit({
  id: true,
  createdAt: true,
});

export const insertFeatureFlagSchema = createInsertSchema(featureFlags).omit({
  id: true,
  updatedAt: true,
});

// Admin action types
export type AdminAction = typeof adminActions.$inferSelect;
export type InsertAdminAction = z.infer<typeof insertAdminActionSchema>;
export type SystemAnnouncement = typeof systemAnnouncements.$inferSelect;
export type InsertSystemAnnouncement = z.infer<typeof insertSystemAnnouncementSchema>;
export type FeatureFlag = typeof featureFlags.$inferSelect;
export type InsertFeatureFlag = z.infer<typeof insertFeatureFlagSchema>;

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  subscriptionTier: true,
  monthlyUsage: true,
  createdAt: true,
  isEmailVerified: true,
  verificationCode: true,
  verificationCodeExpiry: true,
  resetPasswordToken: true,
  resetPasswordExpiry: true,
});

// Internal schema for user creation with verification fields
export const insertUserInternalSchema = createInsertSchema(users).omit({
  id: true,
  subscriptionTier: true,
  monthlyUsage: true,
  createdAt: true,
  resetPasswordToken: true,
  resetPasswordExpiry: true,
});

export const signupUserSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  confirmPassword: z.string(),
  phone: z.string().optional(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

export const loginUserSchema = z.object({
  email: z.string().email("Please enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

export const verifyCodeSchema = z.object({
  email: z.string().email(),
  code: z.string().length(6, "Verification code must be 6 digits"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email("Please enter a valid email"),
});

export const resetPasswordSchema = z.object({
  token: z.string().length(6, "Reset code must be 6 digits"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

export const googleAuthSchema = z.object({
  idToken: z.string(),
});

export const insertTranscriptionSchema = createInsertSchema(transcriptions).omit({
  id: true,
  createdAt: true,
});

export const insertAudioRecordingSchema = createInsertSchema(audioRecordings).omit({
  id: true,
  createdAt: true,
});

export const insertAwsAudioRecordingSchema = createInsertSchema(awsAudioRecordings).omit({
  id: true,
  createdAt: true,
  recordingDate: true,
});

// Subscription Plans Table
export const subscriptionPlans = pgTable("subscription_plans", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(), // 'free', 'starter', 'premium', 'enterprise'
  displayName: text("display_name").notNull(), // 'Free', 'Starter Pack', 'Premium', 'Enterprise'
  price: integer("price").notNull().default(0), // Price in cents
  stripePriceId: text("stripe_price_id"), // Stripe price ID for this plan
  monthlyTokens: integer("monthly_tokens").notNull().default(0),
  transcriptionHours: integer("transcription_hours").notNull().default(0),
  features: jsonb("features").notNull().default('[]'), // Array of feature names
  overageRates: jsonb("overage_rates"), // {tokens: 0.00002, transcription: 0.15}
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// User Subscriptions Table
export const userSubscriptions = pgTable("user_subscriptions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  planId: integer("plan_id").references(() => subscriptionPlans.id).notNull(),
  stripeCustomerId: text("stripe_customer_id"),
  stripeSubscriptionId: text("stripe_subscription_id"),
  status: text("status").notNull().default("active"), // active, canceled, past_due, unpaid, pending_cancellation, reactivated
  currentPeriodStart: timestamp("current_period_start"),
  currentPeriodEnd: timestamp("current_period_end"),
  cancelAtPeriodEnd: boolean("cancel_at_period_end").default(false),
  // Grace period fields for resubscription logic
  cancellationDate: timestamp("cancellation_date"),
  gracePeriodEnd: timestamp("grace_period_end"),
  originalSubscriptionId: integer("original_subscription_id"),
  reactivationCount: integer("reactivation_count").default(0),
  usageSnapshotAtCancellation: jsonb("usage_snapshot_at_cancellation"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Monthly Usage Tracking Table
export const monthlyUsage = pgTable("monthly_usage", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  monthYear: varchar("month_year", { length: 7 }).notNull(), // '2025-01'
  tokensUsed: integer("tokens_used").notNull().default(0),
  transcriptionMinutes: integer("transcription_minutes").notNull().default(0),
  overageCharges: integer("overage_charges").notNull().default(0), // in cents
  lastCalculated: timestamp("last_calculated").defaultNow(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Overage Charges Table
export const overageCharges = pgTable("overage_charges", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  usageId: integer("usage_id").references(() => monthlyUsage.id).notNull(),
  chargeType: text("charge_type").notNull(), // 'token_overage', 'transcription_overage'
  amount: integer("amount").notNull(), // in cents
  quantity: integer("quantity").notNull(), // tokens or minutes over limit
  usageDetails: jsonb("usage_details"), // Additional context
  billingPeriod: varchar("billing_period", { length: 7 }).notNull(),
  isBilled: boolean("is_billed").default(false),
  stripeInvoiceId: text("stripe_invoice_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// AI Usage Log Table (for detailed tracking)
export const aiUsageLog = pgTable("ai_usage_log", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  operationType: text("operation_type").notNull(), // 'quiz_generation', 'ai_chat', 'flashcard_generation', etc.
  modelUsed: text("model_used").notNull(), // 'gpt-4o-mini', 'deepgram-nova-2'
  inputTokens: integer("input_tokens").notNull().default(0),
  outputTokens: integer("output_tokens").notNull().default(0),
  totalTokens: integer("total_tokens").notNull().default(0),
  estimatedCost: integer("estimated_cost").notNull().default(0), // in cents
  processingTime: integer("processing_time"), // in milliseconds
  success: boolean("success").notNull().default(true),
  errorMessage: text("error_message"),
  metadata: jsonb("metadata"), // Additional operation-specific data
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const subscriptionLimits = {
  free: { monthlySeconds: 18000 }, // 5 hours - DEPRECATED, keeping for backward compatibility
  premium: { monthlySeconds: 180000 }, // 50 hours - DEPRECATED, keeping for backward compatibility
  enterprise: { monthlySeconds: -1 }, // unlimited - DEPRECATED, keeping for backward compatibility
} as const;

export const insertFolderSchema = createInsertSchema(folders).omit({
  id: true,
  createdAt: true,
});

export const insertTemplateSchema = createInsertSchema(templates).omit({
  id: true,
  isDefault: true,
  createdAt: true,
});

export const insertSaiSchema = createInsertSchema(sais).omit({
  id: true,
  createdAt: true,
});

export const insertSubjectSchema = createInsertSchema(subjects).omit({
  id: true,
  createdAt: true,
});

export const insertDocumentSchema = createInsertSchema(documents).omit({
  id: true,
  createdAt: true,
});

export const insertSavedContentSchema = createInsertSchema(savedContent).omit({
  id: true,
  lastAccessed: true,
  createdAt: true,
});

// Subscription-related schemas
export const insertSubscriptionPlanSchema = createInsertSchema(subscriptionPlans).omit({
  id: true,
  createdAt: true,
});

export const insertUserSubscriptionSchema = createInsertSchema(userSubscriptions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertMonthlyUsageSchema = createInsertSchema(monthlyUsage).omit({
  id: true,
  lastCalculated: true,
  createdAt: true,
  updatedAt: true,
});

export const insertOverageChargeSchema = createInsertSchema(overageCharges).omit({
  id: true,
  createdAt: true,
});

export const insertAiUsageLogSchema = createInsertSchema(aiUsageLog).omit({
  id: true,
  createdAt: true,
});

// Phase 1A: Enhanced Stripe Webhook System
export const webhookEvents = pgTable("webhook_events", {
  id: serial("id").primaryKey(),
  stripeEventId: text("stripe_event_id").notNull().unique(),
  eventType: text("event_type").notNull(), // customer.subscription.updated, invoice.payment_succeeded, etc.
  eventData: jsonb("event_data").notNull(), // Full webhook payload
  processed: boolean("processed").notNull().default(false),
  processingError: text("processing_error"),
  customerId: text("customer_id"), // Stripe customer ID
  subscriptionId: text("subscription_id"), // Stripe subscription ID
  invoiceId: text("invoice_id"), // Stripe invoice ID
  retryCount: integer("retry_count").notNull().default(0),
  lastRetryAt: timestamp("last_retry_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Phase 1B: Subscription State Tracking
export const subscriptionHistory = pgTable("subscription_history", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  subscriptionId: text("stripe_subscription_id"),
  oldPlanId: integer("old_plan_id").references(() => subscriptionPlans.id),
  newPlanId: integer("new_plan_id").references(() => subscriptionPlans.id).notNull(),
  changeReason: text("change_reason").notNull(), // 'upgrade', 'downgrade', 'cancelled', 'renewed', 'created'
  prorationAmount: integer("proration_amount").default(0), // in cents, positive for charges, negative for credits
  effectiveDate: timestamp("effective_date").notNull(),
  billingCycleStart: timestamp("billing_cycle_start"),
  billingCycleEnd: timestamp("billing_cycle_end"),
  stripeEventId: text("stripe_event_id"), // Reference to webhook event that triggered this
  metadata: jsonb("metadata"), // Additional data like usage at time of change, etc.
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const billingEvents = pgTable("billing_events", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  eventType: text("event_type").notNull(), // 'invoice_created', 'payment_succeeded', 'payment_failed', 'proration_created'
  stripeEventId: text("stripe_event_id"),
  stripeObjectId: text("stripe_object_id"), // ID of the Stripe object (invoice, subscription, etc.)
  amount: integer("amount"), // in cents
  currency: text("currency").default("usd"),
  description: text("description"),
  status: text("status"), // 'succeeded', 'failed', 'pending'
  failureReason: text("failure_reason"),
  eventData: jsonb("event_data"), // Relevant data from the Stripe event
  processedAt: timestamp("processed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Phase 1C: Proration Preview System
export const prorationPreviews = pgTable("proration_previews", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  currentPlanId: integer("current_plan_id").references(() => subscriptionPlans.id).notNull(),
  targetPlanId: integer("target_plan_id").references(() => subscriptionPlans.id).notNull(),
  previewData: jsonb("preview_data").notNull(), // Stripe upcoming invoice data
  prorationAmount: integer("proration_amount").notNull(), // in cents
  immediateCharge: integer("immediate_charge").notNull(), // in cents
  nextInvoiceAmount: integer("next_invoice_amount").notNull(), // in cents
  effectiveDate: timestamp("effective_date").notNull(),
  expiresAt: timestamp("expires_at").notNull(), // Preview expires after 30 minutes
  applied: boolean("applied").default(false), // Whether this preview was actually applied
  appliedAt: timestamp("applied_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Zod schemas for new tables
export const insertWebhookEventSchema = createInsertSchema(webhookEvents).omit({
  id: true,
  createdAt: true,
});

export const insertSubscriptionHistorySchema = createInsertSchema(subscriptionHistory).omit({
  id: true,
  createdAt: true,
});

export const insertBillingEventSchema = createInsertSchema(billingEvents).omit({
  id: true,
  createdAt: true,
});

export const insertProrationPreviewSchema = createInsertSchema(prorationPreviews).omit({
  id: true,
  createdAt: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type InsertUserInternal = z.infer<typeof insertUserInternalSchema>;
export type User = typeof users.$inferSelect;
export type InsertFolder = z.infer<typeof insertFolderSchema>;
export type Folder = typeof folders.$inferSelect;
export type InsertTranscription = z.infer<typeof insertTranscriptionSchema>;
export type Transcription = typeof transcriptions.$inferSelect;
export type InsertAudioRecording = z.infer<typeof insertAudioRecordingSchema>;
export type AudioRecording = typeof audioRecordings.$inferSelect;
export type InsertAwsAudioRecording = z.infer<typeof insertAwsAudioRecordingSchema>;
export type AwsAudioRecording = typeof awsAudioRecordings.$inferSelect;
export type InsertTemplate = z.infer<typeof insertTemplateSchema>;

// Phase 1 Types
export type WebhookEvent = typeof webhookEvents.$inferSelect;
export type InsertWebhookEvent = z.infer<typeof insertWebhookEventSchema>;
export type SubscriptionHistory = typeof subscriptionHistory.$inferSelect;
export type InsertSubscriptionHistory = z.infer<typeof insertSubscriptionHistorySchema>;
export type BillingEvent = typeof billingEvents.$inferSelect;
export type InsertBillingEvent = z.infer<typeof insertBillingEventSchema>;
export type ProrationPreview = typeof prorationPreviews.$inferSelect;
export type InsertProrationPreview = z.infer<typeof insertProrationPreviewSchema>;
export type Template = typeof templates.$inferSelect;
export type InsertSai = z.infer<typeof insertSaiSchema>;
export type Sai = typeof sais.$inferSelect;
export type InsertSubject = z.infer<typeof insertSubjectSchema>;
export type Subject = typeof subjects.$inferSelect;
export type InsertDocument = z.infer<typeof insertDocumentSchema>;
export type Document = typeof documents.$inferSelect;
export type InsertSavedContent = z.infer<typeof insertSavedContentSchema>;
export type SavedContent = typeof savedContent.$inferSelect;

// Subscription-related types
export type InsertSubscriptionPlan = z.infer<typeof insertSubscriptionPlanSchema>;
export type SubscriptionPlan = typeof subscriptionPlans.$inferSelect;
export type InsertUserSubscription = z.infer<typeof insertUserSubscriptionSchema>;
export type UserSubscription = typeof userSubscriptions.$inferSelect;
export type InsertMonthlyUsage = z.infer<typeof insertMonthlyUsageSchema>;
export type MonthlyUsage = typeof monthlyUsage.$inferSelect;
export type InsertOverageCharge = z.infer<typeof insertOverageChargeSchema>;
export type OverageCharge = typeof overageCharges.$inferSelect;
export type InsertAiUsageLog = z.infer<typeof insertAiUsageLogSchema>;
export type AiUsageLog = typeof aiUsageLog.$inferSelect;

// Phase 4B: Enhanced User Management Tables
export const userSessionsTable = pgTable('user_sessions', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  sessionId: text('session_id').notNull().unique(),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  deviceFingerprint: text('device_fingerprint'), // Enhanced device tracking
  location: jsonb('location'), // Geographic data {country, city, region, timezone}
  loginAt: timestamp('login_at').defaultNow(),
  lastActivityAt: timestamp('last_activity_at').defaultNow(),
  logoutAt: timestamp('logout_at'),
  sessionDuration: integer('session_duration'), // in seconds
  isActive: boolean('is_active').default(true),
  isSecure: boolean('is_secure').default(false), // HTTPS connection
  pageViews: integer('page_views').default(0),
  actionsCount: integer('actions_count').default(0),
  isSuspicious: boolean('is_suspicious').default(false), // Security flag
  suspiciousReason: text('suspicious_reason'), // Why marked as suspicious
  createdAt: timestamp('created_at').defaultNow()
});

export const userActivityLogsTable = pgTable('user_activity_logs', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  sessionId: text('session_id').references(() => userSessionsTable.sessionId),
  activityType: text('activity_type').notNull(), // login, logout, page_view, transcription_upload, ai_chat, etc
  pagePath: text('page_path'), // URL path for page views
  featureUsed: text('feature_used'), // Feature name for tracking usage patterns
  timeSpent: integer('time_spent'), // Time spent on page/feature in seconds
  details: jsonb('details'), // Additional activity context
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  createdAt: timestamp('created_at').defaultNow()
});

// New table for session security tracking
export const sessionSecurityLogs = pgTable('session_security_logs', {
  id: serial('id').primaryKey(),
  sessionId: text('session_id').references(() => userSessionsTable.sessionId).notNull(),
  userId: integer('user_id').references(() => users.id).notNull(),
  securityEventType: text('security_event_type').notNull(), // 'suspicious_location', 'multiple_devices', 'unusual_activity'
  severity: text('severity').notNull().default('medium'), // 'low', 'medium', 'high', 'critical'
  description: text('description').notNull(),
  metadata: jsonb('metadata'), // Additional security context
  resolved: boolean('resolved').default(false),
  resolvedBy: integer('resolved_by').references(() => users.id),
  resolvedAt: timestamp('resolved_at'),
  createdAt: timestamp('created_at').defaultNow()
});

// New table for concurrent session limits tracking
export const sessionLimits = pgTable('session_limits', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull().unique(),
  maxConcurrentSessions: integer('max_concurrent_sessions').default(5), // Based on subscription tier
  currentActiveSessions: integer('current_active_sessions').default(0),
  lastLimitCheck: timestamp('last_limit_check').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow()
});

export const userStatisticsTable = pgTable('user_statistics', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull().unique(),
  totalTranscriptions: integer('total_transcriptions').default(0),
  totalMinutesTranscribed: integer('total_minutes_transcribed').default(0),
  totalTokensUsed: integer('total_tokens_used').default(0),
  lastTranscriptionAt: timestamp('last_transcription_at'),
  averageFileSize: integer('average_file_size').default(0),
  preferredLanguage: text('preferred_language').default('en'),
  accountCreatedAt: timestamp('account_created_at').defaultNow(),
  lastUpdatedAt: timestamp('last_updated_at').defaultNow()
});

// Phase 4D: Content Moderation Tables
export const contentFlags = pgTable("content_flags", {
  id: serial("id").primaryKey(),
  contentType: text("content_type").notNull(), // 'transcription', 'document', 'saved_content'
  contentId: integer("content_id").notNull(),
  userId: integer("user_id").references(() => users.id).notNull(),
  flaggedById: integer("flagged_by_id").references(() => users.id), // Admin who flagged it
  flagReason: text("flag_reason").notNull(), // 'inappropriate', 'spam', 'copyright', 'other'
  flagDescription: text("flag_description"),
  status: text("status").notNull().default("pending"), // 'pending', 'resolved', 'dismissed'
  reviewedById: integer("reviewed_by_id").references(() => users.id),
  reviewNotes: text("review_notes"),
  createdAt: timestamp("created_at").defaultNow(),
  reviewedAt: timestamp("reviewed_at"),
});

export const systemMetrics = pgTable("system_metrics", {
  id: serial("id").primaryKey(),
  metricType: text("metric_type").notNull(), // 'error_rate', 'response_time', 'storage_usage', 'api_calls'
  metricValue: integer("metric_value").notNull(),
  metricUnit: text("metric_unit").notNull(), // 'percentage', 'milliseconds', 'bytes', 'count'
  collectedAt: timestamp("collected_at").defaultNow(),
  metadata: jsonb("metadata"), // Additional metric data
});

export const errorLogs = pgTable("error_logs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  errorType: text("error_type").notNull(), // 'api_error', 'database_error', 'validation_error'
  errorMessage: text("error_message").notNull(),
  stackTrace: text("stack_trace"),
  requestPath: text("request_path"),
  requestMethod: text("request_method"),
  userAgent: text("user_agent"),
  ipAddress: text("ip_address"),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Phase 4D: Content Moderation Schemas
export const insertContentFlagSchema = createInsertSchema(contentFlags).omit({
  id: true,
  createdAt: true,
});

export const insertSystemMetricSchema = createInsertSchema(systemMetrics).omit({
  id: true,
  collectedAt: true,
});

export const insertErrorLogSchema = createInsertSchema(errorLogs).omit({
  id: true,
  createdAt: true,
});

// Phase 4B Types - Enhanced Session Tracking
export type UserSession = typeof userSessionsTable.$inferSelect;
export type InsertUserSession = typeof userSessionsTable.$inferInsert;
export type UserActivityLog = typeof userActivityLogsTable.$inferSelect;
export type InsertUserActivityLog = typeof userActivityLogsTable.$inferInsert;
export type UserStatistics = typeof userStatisticsTable.$inferSelect;
export type InsertUserStatistics = typeof userStatisticsTable.$inferInsert;

// New Session Security Types
export type SessionSecurityLog = typeof sessionSecurityLogs.$inferSelect;
export type InsertSessionSecurityLog = typeof sessionSecurityLogs.$inferInsert;
export type SessionLimit = typeof sessionLimits.$inferSelect;
export type InsertSessionLimit = typeof sessionLimits.$inferInsert;

// Zod schemas for new tables
export const insertSessionSecurityLogSchema = createInsertSchema(sessionSecurityLogs).omit({
  id: true,
  createdAt: true,
});

export const insertSessionLimitSchema = createInsertSchema(sessionLimits).omit({
  id: true,
  lastLimitCheck: true,
  updatedAt: true,
});

// Phase 4D Types
export type ContentFlag = typeof contentFlags.$inferSelect;
export type InsertContentFlag = z.infer<typeof insertContentFlagSchema>;
export type SystemMetric = typeof systemMetrics.$inferSelect;
export type InsertSystemMetric = z.infer<typeof insertSystemMetricSchema>;
export type ErrorLog = typeof errorLogs.$inferSelect;
export type InsertErrorLog = z.infer<typeof insertErrorLogSchema>;

// Phase 4F: Security & Advanced Features Tables
export const adminSecuritySettings = pgTable("admin_security_settings", {
  id: serial("id").primaryKey(),
  adminId: integer("admin_id").references(() => users.id).notNull().unique(),
  twoFactorEnabled: boolean("two_factor_enabled").default(false),
  twoFactorSecret: text("two_factor_secret"),
  backupCodes: jsonb("backup_codes"), // Array of backup codes
  ipRestrictions: jsonb("ip_restrictions"), // Array of allowed IPs
  lastTwoFactorSetup: timestamp("last_two_factor_setup"),
  lastBackupCodeUsed: timestamp("last_backup_code_used"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const apiRateLimits = pgTable("api_rate_limits", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  endpoint: text("endpoint").notNull(), // e.g., '/api/transcribe', '/api/chat'
  requestsPerMinute: integer("requests_per_minute").default(60),
  requestsPerHour: integer("requests_per_hour").default(1000),
  requestsPerDay: integer("requests_per_day").default(10000),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const apiRateLimitLog = pgTable("api_rate_limit_log", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  endpoint: text("endpoint").notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  requestCount: integer("request_count").default(1),
  timeWindow: text("time_window").notNull(), // 'minute', 'hour', 'day'
  limitExceeded: boolean("limit_exceeded").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const systemAutomationRules = pgTable("system_automation_rules", {
  id: serial("id").primaryKey(),
  ruleName: text("rule_name").notNull(),
  ruleType: text("rule_type").notNull(), // 'user_lifecycle', 'subscription_reminder', 'cleanup'
  conditions: jsonb("conditions").notNull(), // Rule conditions
  actions: jsonb("actions").notNull(), // Actions to perform
  isActive: boolean("is_active").default(true),
  lastExecuted: timestamp("last_executed"),
  executionCount: integer("execution_count").default(0),
  createdById: integer("created_by_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const customReports = pgTable("custom_reports", {
  id: serial("id").primaryKey(),
  reportName: text("report_name").notNull(),
  reportType: text("report_type").notNull(), // 'user_analytics', 'revenue', 'system_health'
  parameters: jsonb("parameters").notNull(), // Report parameters
  schedule: text("schedule"), // 'daily', 'weekly', 'monthly', null for on-demand
  recipientEmails: jsonb("recipient_emails"), // Array of email addresses
  isActive: boolean("is_active").default(true),
  lastGenerated: timestamp("last_generated"),
  createdById: integer("created_by_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const loginAttempts = pgTable("login_attempts", {
  id: serial("id").primaryKey(),
  email: text("email").notNull(),
  ipAddress: text("ip_address").notNull(),
  userAgent: text("user_agent"),
  success: boolean("success").default(false),
  failureReason: text("failure_reason"), // 'invalid_credentials', 'account_locked', 'ip_blocked'
  attemptedAt: timestamp("attempted_at").defaultNow(),
  userId: integer("user_id").references(() => users.id),
});

// =================== PHASE 4: AUTOMATION & WORKFLOWS ===================

export const automationWorkflows = pgTable("automation_workflows", {
  id: serial("id").primaryKey(),
  workflowName: text("workflow_name").notNull(),
  workflowType: text("workflow_type").notNull(), // 'proration_processing', 'subscription_change', 'notification', 'cleanup'
  triggerConditions: jsonb("trigger_conditions").notNull(), // Conditions that trigger this workflow
  workflowSteps: jsonb("workflow_steps").notNull(), // Array of workflow steps
  isActive: boolean("is_active").default(true),
  priority: integer("priority").default(5), // 1-10, higher = more priority
  timeoutMinutes: integer("timeout_minutes").default(30),
  retryAttempts: integer("retry_attempts").default(3),
  retryDelayMinutes: integer("retry_delay_minutes").default(5),
  createdById: integer("created_by_id").references(() => users.id),
  lastExecuted: timestamp("last_executed"),
  executionCount: integer("execution_count").default(0),
  successCount: integer("success_count").default(0),
  failureCount: integer("failure_count").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const workflowExecutions = pgTable("workflow_executions", {
  id: serial("id").primaryKey(),
  workflowId: integer("workflow_id").references(() => automationWorkflows.id).notNull(),
  triggeredBy: text("triggered_by").notNull(), // 'subscription_change', 'admin_action', 'scheduled', 'webhook'
  triggerData: jsonb("trigger_data"), // Data that triggered the workflow
  status: text("status").default('pending'), // 'pending', 'running', 'completed', 'failed', 'cancelled'
  currentStep: integer("current_step").default(0),
  totalSteps: integer("total_steps").notNull(),
  executionLog: jsonb("execution_log").default('[]'), // Array of step execution logs
  errorMessage: text("error_message"),
  startedAt: timestamp("started_at").defaultNow(),
  completedAt: timestamp("completed_at"),
  executionTimeMs: integer("execution_time_ms"),
  retryCount: integer("retry_count").default(0),
  metadata: jsonb("metadata"), // Additional execution data
});

export const notificationTemplates = pgTable("notification_templates", {
  id: serial("id").primaryKey(),
  templateName: text("template_name").notNull(),
  templateType: text("template_type").notNull(), // 'email', 'sms', 'push', 'webhook'
  eventTrigger: text("event_trigger").notNull(), // 'proration_calculated', 'subscription_changed', 'payment_failed'
  subject: text("subject"), // For email notifications
  htmlContent: text("html_content"),
  textContent: text("text_content").notNull(),
  variables: jsonb("variables").default('[]'), // Available template variables
  isActive: boolean("is_active").default(true),
  sendToUser: boolean("send_to_user").default(true),
  sendToAdmin: boolean("send_to_admin").default(false),
  adminRoles: jsonb("admin_roles").default('[]'), // Which admin roles should receive this
  deliverySettings: jsonb("delivery_settings"), // Delivery preferences
  createdById: integer("created_by_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const notificationQueue = pgTable("notification_queue", {
  id: serial("id").primaryKey(),
  templateId: integer("template_id").references(() => notificationTemplates.id).notNull(),
  recipientUserId: integer("recipient_user_id").references(() => users.id),
  recipientEmail: text("recipient_email"),
  recipientPhone: text("recipient_phone"),
  notificationType: text("notification_type").notNull(), // 'email', 'sms', 'push'
  subject: text("subject"),
  content: text("content").notNull(),
  templateData: jsonb("template_data"), // Data to populate template variables
  priority: integer("priority").default(5), // 1-10, higher = more priority
  status: text("status").default('pending'), // 'pending', 'sent', 'failed', 'cancelled'
  scheduledFor: timestamp("scheduled_for").defaultNow(),
  sentAt: timestamp("sent_at"),
  deliveryAttempts: integer("delivery_attempts").default(0),
  maxAttempts: integer("max_attempts").default(3),
  errorMessage: text("error_message"),
  externalId: text("external_id"), // ID from external service (SendGrid, Twilio, etc.)
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const approvalWorkflows = pgTable("approval_workflows", {
  id: serial("id").primaryKey(),
  workflowName: text("workflow_name").notNull(),
  approvalType: text("approval_type").notNull(), // 'subscription_change', 'refund_request', 'proration_adjustment'
  requiredApprovals: integer("required_approvals").default(1),
  approverRoles: jsonb("approver_roles").default('["admin"]'), // Roles that can approve
  autoApprovalRules: jsonb("auto_approval_rules"), // Conditions for automatic approval
  escalationRules: jsonb("escalation_rules"), // Rules for escalating approvals
  timeoutHours: integer("timeout_hours").default(24),
  isActive: boolean("is_active").default(true),
  createdById: integer("created_by_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const approvalRequests = pgTable("approval_requests", {
  id: serial("id").primaryKey(),
  workflowId: integer("workflow_id").references(() => approvalWorkflows.id).notNull(),
  requestType: text("request_type").notNull(), // 'subscription_change', 'refund', 'proration_adjustment'
  requestData: jsonb("request_data").notNull(), // The data being requested for approval
  requestedBy: integer("requested_by").references(() => users.id).notNull(),
  requestedFor: integer("requested_for").references(() => users.id), // User affected by the request
  priority: integer("priority").default(5),
  status: text("status").default('pending'), // 'pending', 'approved', 'rejected', 'expired', 'cancelled'
  approvals: jsonb("approvals").default('[]'), // Array of approval records
  rejectionReason: text("rejection_reason"),
  autoApproved: boolean("auto_approved").default(false),
  expiresAt: timestamp("expires_at"),
  approvedAt: timestamp("approved_at"),
  completedAt: timestamp("completed_at"),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const scheduledTasks = pgTable("scheduled_tasks", {
  id: serial("id").primaryKey(),
  taskName: text("task_name").notNull(),
  taskType: text("task_type").notNull(), // 'cleanup', 'reminder', 'report_generation', 'data_sync'
  cronExpression: text("cron_expression"), // For cron-style scheduling
  intervalMinutes: integer("interval_minutes"), // For simple interval scheduling
  taskData: jsonb("task_data"), // Configuration for the task
  isActive: boolean("is_active").default(true),
  nextRunAt: timestamp("next_run_at"),
  lastRunAt: timestamp("last_run_at"),
  lastRunStatus: text("last_run_status"), // 'success', 'failed', 'skipped'
  lastRunDuration: integer("last_run_duration"), // Duration in milliseconds
  runCount: integer("run_count").default(0),
  successCount: integer("success_count").default(0),
  failureCount: integer("failure_count").default(0),
  lastError: text("last_error"),
  createdById: integer("created_by_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// =================== PHASE 5: REPORTING & BUSINESS INTELLIGENCE ===================

// Phase 5: Report Templates & Configurations
export const reportTemplates = pgTable("report_templates", {
  id: serial("id").primaryKey(),
  templateName: text("template_name").notNull(),
  templateDescription: text("template_description"),
  reportType: text("report_type").notNull(), // 'dashboard', 'scheduled', 'ad_hoc', 'kpi'
  category: text("category").notNull(), // 'user_analytics', 'revenue', 'usage', 'content', 'performance', 'subscription'
  dataSource: text("data_source").notNull(), // 'users', 'subscriptions', 'transcriptions', 'usage', 'billing'
  queryConfig: jsonb("query_config").notNull(), // SQL/filter configuration
  chartConfig: jsonb("chart_config"), // Chart type, styling, dimensions
  layout: jsonb("layout"), // Dashboard layout configuration
  parameters: jsonb("parameters"), // User-configurable parameters
  accessLevel: text("access_level").notNull().default('admin'), // 'admin', 'super_admin', 'user'
  isActive: boolean("is_active").default(true),
  isBuiltIn: boolean("is_built_in").default(false), // System templates vs user-created
  createdBy: integer("created_by").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Phase 5: Generated Reports & Instances
export const reportInstances = pgTable("report_instances", {
  id: serial("id").primaryKey(),
  templateId: integer("template_id").references(() => reportTemplates.id).notNull(),
  reportName: text("report_name").notNull(),
  reportDescription: text("report_description"),
  generationType: text("generation_type").notNull(), // 'manual', 'scheduled', 'triggered'
  status: text("status").notNull().default('generating'), // 'generating', 'completed', 'failed', 'cancelled'
  parameters: jsonb("parameters"), // Runtime parameters used
  dataQuery: text("data_query"), // Generated SQL query
  resultData: jsonb("result_data"), // Report data/results
  chartData: jsonb("chart_data"), // Processed chart data
  exportFormats: text("export_formats").array(), // ['pdf', 'csv', 'xlsx', 'json']
  filePath: text("file_path"), // Path to generated report file
  fileSize: integer("file_size"), // File size in bytes
  executionTime: integer("execution_time"), // Generation time in milliseconds
  rowCount: integer("row_count"), // Number of rows in result
  errorMessage: text("error_message"),
  scheduledFor: timestamp("scheduled_for"),
  generatedBy: integer("generated_by").references(() => users.id).notNull(),
  generatedAt: timestamp("generated_at"),
  expiresAt: timestamp("expires_at"), // Auto-cleanup date
  createdAt: timestamp("created_at").defaultNow(),
});

// Phase 5: Report Scheduling & Automation
export const reportSchedules = pgTable("report_schedules", {
  id: serial("id").primaryKey(),
  templateId: integer("template_id").references(() => reportTemplates.id).notNull(),
  scheduleName: text("schedule_name").notNull(),
  scheduleDescription: text("schedule_description"),
  cronExpression: text("cron_expression").notNull(), // Cron schedule
  timezone: text("timezone").notNull().default('UTC'),
  isActive: boolean("is_active").default(true),
  parameters: jsonb("parameters"), // Default parameters for scheduled runs
  emailRecipients: text("email_recipients").array(), // Email list for delivery
  exportFormats: text("export_formats").array().notNull().default(['pdf']),
  lastRunAt: timestamp("last_run_at"),
  nextRunAt: timestamp("next_run_at"),
  lastRunStatus: text("last_run_status"), // 'success', 'failed', 'skipped'
  runCount: integer("run_count").default(0),
  successCount: integer("success_count").default(0),
  failureCount: integer("failure_count").default(0),
  lastErrorMessage: text("last_error_message"),
  retryCount: integer("retry_count").default(0),
  maxRetries: integer("max_retries").default(3),
  createdBy: integer("created_by").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Phase 5: Business Intelligence Metrics
export const biMetrics = pgTable("bi_metrics", {
  id: serial("id").primaryKey(),
  metricName: text("metric_name").notNull(),
  metricCategory: text("metric_category").notNull(), // 'kpi', 'performance', 'usage', 'financial', 'user_behavior'
  metricType: text("metric_type").notNull(), // 'count', 'sum', 'average', 'percentage', 'ratio', 'trend'
  description: text("description"),
  calculationQuery: text("calculation_query").notNull(), // SQL for metric calculation
  aggregationPeriod: text("aggregation_period").notNull(), // 'daily', 'weekly', 'monthly', 'quarterly', 'yearly'
  targetValue: decimal("target_value", { precision: 15, scale: 4 }), // Goal/target for this metric
  thresholds: jsonb("thresholds"), // Warning/critical thresholds
  unit: text("unit"), // 'count', 'percentage', 'currency', 'time', 'bytes'
  displayFormat: text("display_format").default('number'), // 'number', 'currency', 'percentage', 'duration'
  isActive: boolean("is_active").default(true),
  isKpi: boolean("is_kpi").default(false), // Key Performance Indicator
  refreshFrequency: integer("refresh_frequency").default(3600), // Seconds between updates
  lastCalculatedAt: timestamp("last_calculated_at"),
  lastValue: decimal("last_value", { precision: 15, scale: 4 }),
  previousValue: decimal("previous_value", { precision: 15, scale: 4 }),
  changePercentage: decimal("change_percentage", { precision: 8, scale: 4 }),
  trend: text("trend"), // 'up', 'down', 'stable'
  createdBy: integer("created_by").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Phase 5: Metric Values History
export const metricValues = pgTable("metric_values", {
  id: serial("id").primaryKey(),
  metricId: integer("metric_id").references(() => biMetrics.id).notNull(),
  periodStart: timestamp("period_start").notNull(),
  periodEnd: timestamp("period_end").notNull(),
  value: decimal("value", { precision: 15, scale: 4 }).notNull(),
  calculationData: jsonb("calculation_data"), // Raw data used in calculation
  metadata: jsonb("metadata"), // Additional context (filters, segments, etc.)
  calculatedAt: timestamp("calculated_at").defaultNow(),
});

// Phase 5: Dashboard Configurations
export const dashboardConfigs = pgTable("dashboard_configs", {
  id: serial("id").primaryKey(),
  dashboardName: text("dashboard_name").notNull(),
  dashboardDescription: text("dashboard_description"),
  dashboardType: text("dashboard_type").notNull(), // 'executive', 'operational', 'analytical', 'custom'
  category: text("category").notNull(), // 'overview', 'user_analytics', 'revenue', 'usage', 'performance'
  layout: jsonb("layout").notNull(), // Grid layout configuration
  widgets: jsonb("widgets").notNull(), // Widget configurations and positions
  filters: jsonb("filters"), // Dashboard-level filters
  refreshInterval: integer("refresh_interval").default(300), // Auto-refresh in seconds
  accessLevel: text("access_level").notNull().default('admin'),
  isDefault: boolean("is_default").default(false),
  isPublic: boolean("is_public").default(false),
  isActive: boolean("is_active").default(true),
  viewCount: integer("view_count").default(0),
  lastViewedAt: timestamp("last_viewed_at"),
  createdBy: integer("created_by").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Phase 5: Data Warehouse & Analytics Processing
export const dataWarehouseJobs = pgTable("data_warehouse_jobs", {
  id: serial("id").primaryKey(),
  jobName: text("job_name").notNull(),
  jobType: text("job_type").notNull(), // 'etl', 'aggregation', 'cleanup', 'sync', 'calculation'
  jobDescription: text("job_description"),
  sourceTable: text("source_table"),
  targetTable: text("target_table"),
  transformationQuery: text("transformation_query"),
  schedule: text("schedule"), // Cron expression
  status: text("status").notNull().default('scheduled'), // 'scheduled', 'running', 'completed', 'failed', 'cancelled'
  priority: integer("priority").default(5), // 1-10 priority
  dependsOn: integer("depends_on").array(), // Job IDs this depends on
  configuration: jsonb("configuration"), // Job-specific config
  lastRunAt: timestamp("last_run_at"),
  nextRunAt: timestamp("next_run_at"),
  runCount: integer("run_count").default(0),
  successCount: integer("success_count").default(0),
  failureCount: integer("failure_count").default(0),
  averageRunTime: integer("average_run_time"), // Milliseconds
  lastRunDuration: integer("last_run_duration"), // Milliseconds
  recordsProcessed: bigint("records_processed", { mode: 'number' }).default(0),
  lastErrorMessage: text("last_error_message"),
  retryCount: integer("retry_count").default(0),
  maxRetries: integer("max_retries").default(3),
  isActive: boolean("is_active").default(true),
  createdBy: integer("created_by").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// =================== PHASE 2: ENHANCED PRORATION SYSTEM ===================

export const prorationCalculations = pgTable("proration_calculations", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  subscriptionId: text("subscription_id").notNull(), // Stripe subscription ID
  oldPlanId: integer("old_plan_id").notNull(),
  newPlanId: integer("new_plan_id").notNull(),
  calculationType: text("calculation_type").notNull(), // 'upgrade', 'downgrade', 'same_tier'
  billingCycleStart: timestamp("billing_cycle_start").notNull(),
  billingCycleEnd: timestamp("billing_cycle_end").notNull(),
  daysUsed: integer("days_used").notNull(),
  daysRemaining: integer("days_remaining").notNull(),
  oldPlanDailyRate: decimal("old_plan_daily_rate", { precision: 10, scale: 4 }).notNull(),
  newPlanDailyRate: decimal("new_plan_daily_rate", { precision: 10, scale: 4 }).notNull(),
  usedAmount: decimal("used_amount", { precision: 10, scale: 2 }).notNull(), // Amount for days used
  remainingCredit: decimal("remaining_credit", { precision: 10, scale: 2 }).notNull(), // Credit for unused days
  prorationAmount: decimal("proration_amount", { precision: 10, scale: 2 }).notNull(), // Net amount (positive = charge, negative = credit)
  immediateCharge: decimal("immediate_charge", { precision: 10, scale: 2 }).default('0.00'),
  nextInvoiceAdjustment: decimal("next_invoice_adjustment", { precision: 10, scale: 2 }).default('0.00'),
  taxAmount: decimal("tax_amount", { precision: 10, scale: 2 }).default('0.00'),
  finalAmount: decimal("final_amount", { precision: 10, scale: 2 }).notNull(),
  currency: text("currency").default('usd'),
  calculationData: jsonb("calculation_data"), // Detailed calculation breakdown
  status: text("status").default('calculated'), // 'calculated', 'applied', 'failed', 'cancelled'
  appliedAt: timestamp("applied_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const subscriptionChangeRequests = pgTable("subscription_change_requests", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  currentPlanId: integer("current_plan_id").notNull(),
  requestedPlanId: integer("requested_plan_id").notNull(),
  changeType: text("change_type").notNull(), // 'upgrade', 'downgrade', 'lateral'
  changeReason: text("change_reason"), // 'user_requested', 'admin_action', 'failed_payment'
  requestedEffectiveDate: timestamp("requested_effective_date"),
  scheduledDate: timestamp("scheduled_date"), // For scheduled changes
  prorationCalculationId: integer("proration_calculation_id").references(() => prorationCalculations.id),
  estimatedProrationAmount: decimal("estimated_proration_amount", { precision: 10, scale: 2 }),
  actualProrationAmount: decimal("actual_proration_amount", { precision: 10, scale: 2 }),
  status: text("status").default('pending'), // 'pending', 'approved', 'processing', 'completed', 'failed', 'cancelled'
  approvedBy: integer("approved_by").references(() => users.id), // Admin who approved
  approvedAt: timestamp("approved_at"),
  processedAt: timestamp("processed_at"),
  errorMessage: text("error_message"),
  stripeInvoiceId: text("stripe_invoice_id"),
  metadata: jsonb("metadata"), // Additional data like user notes, admin comments
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const refundCalculations = pgTable("refund_calculations", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  subscriptionId: text("subscription_id").notNull(),
  refundType: text("refund_type").notNull(), // 'full_refund', 'partial_refund', 'prorated_refund', 'goodwill_credit'
  refundReason: text("refund_reason").notNull(), // 'cancelled_immediately', 'service_issue', 'billing_error', 'customer_request'
  originalPaymentAmount: decimal("original_payment_amount", { precision: 10, scale: 2 }).notNull(),
  serviceStartDate: timestamp("service_start_date").notNull(),
  serviceEndDate: timestamp("service_end_date").notNull(),
  refundRequestDate: timestamp("refund_request_date").notNull(),
  daysUsed: integer("days_used").notNull(),
  totalServiceDays: integer("total_service_days").notNull(),
  usagePercentage: decimal("usage_percentage", { precision: 5, scale: 2 }).notNull(),
  baseProratedAmount: decimal("base_prorated_amount", { precision: 10, scale: 2 }).notNull(),
  adjustmentAmount: decimal("adjustment_amount", { precision: 10, scale: 2 }).default('0.00'), // Additional adjustments
  feeDeduction: decimal("fee_deduction", { precision: 10, scale: 2 }).default('0.00'), // Processing fees deducted
  finalRefundAmount: decimal("final_refund_amount", { precision: 10, scale: 2 }).notNull(),
  currency: text("currency").default('usd'),
  stripeRefundId: text("stripe_refund_id"),
  refundStatus: text("refund_status").default('calculated'), // 'calculated', 'processing', 'succeeded', 'failed', 'cancelled'
  processedAt: timestamp("processed_at"),
  calculationData: jsonb("calculation_data"), // Detailed breakdown
  adminNotes: text("admin_notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const subscriptionTiers = pgTable("subscription_tiers", {
  id: serial("id").primaryKey(),
  planId: integer("plan_id").references(() => subscriptionPlans.id).notNull(),
  tierName: text("tier_name").notNull(), // 'starter', 'professional', 'enterprise'
  tierLevel: integer("tier_level").notNull(), // 1, 2, 3, 4 (for upgrade/downgrade logic)
  upgradeRules: jsonb("upgrade_rules"), // Rules for upgrading to this tier
  downgradeRules: jsonb("downgrade_rules"), // Rules for downgrading from this tier
  prorationPolicy: text("proration_policy").default('standard'), // 'standard', 'immediate_charge', 'next_cycle', 'no_proration'
  minimumCommitmentDays: integer("minimum_commitment_days").default(0), // Minimum days before tier change allowed
  changeCooldownDays: integer("change_cooldown_days").default(0), // Days to wait between changes
  allowedChangeTypes: jsonb("allowed_change_types").default('["upgrade", "downgrade"]'), // Which changes are allowed
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const prorationAdjustments = pgTable("proration_adjustments", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  prorationCalculationId: integer("proration_calculation_id").references(() => prorationCalculations.id),
  adjustmentType: text("adjustment_type").notNull(), // 'discount', 'credit', 'fee_waiver', 'goodwill', 'tax_adjustment'
  adjustmentReason: text("adjustment_reason").notNull(),
  originalAmount: decimal("original_amount", { precision: 10, scale: 2 }).notNull(),
  adjustmentAmount: decimal("adjustment_amount", { precision: 10, scale: 2 }).notNull(),
  finalAmount: decimal("final_amount", { precision: 10, scale: 2 }).notNull(),
  adjustmentPercentage: decimal("adjustment_percentage", { precision: 5, scale: 2 }),
  appliedBy: integer("applied_by").references(() => users.id), // Admin who applied adjustment
  approvalRequired: boolean("approval_required").default(false),
  isApproved: boolean("is_approved").default(false),
  approvedBy: integer("approved_by").references(() => users.id),
  approvedAt: timestamp("approved_at"),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Phase 4F Schemas
export const insertAdminSecuritySettingsSchema = createInsertSchema(adminSecuritySettings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertApiRateLimitSchema = createInsertSchema(apiRateLimits).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertApiRateLimitLogSchema = createInsertSchema(apiRateLimitLog).omit({
  id: true,
  createdAt: true,
});

export const insertSystemAutomationRuleSchema = createInsertSchema(systemAutomationRules).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCustomReportSchema = createInsertSchema(customReports).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertLoginAttemptSchema = createInsertSchema(loginAttempts).omit({
  id: true,
  attemptedAt: true,
});

// Phase 4F Types
export type AdminSecuritySettings = typeof adminSecuritySettings.$inferSelect;
export type InsertAdminSecuritySettings = z.infer<typeof insertAdminSecuritySettingsSchema>;
export type ApiRateLimit = typeof apiRateLimits.$inferSelect;
export type InsertApiRateLimit = z.infer<typeof insertApiRateLimitSchema>;
export type ApiRateLimitLog = typeof apiRateLimitLog.$inferSelect;
export type InsertApiRateLimitLog = z.infer<typeof insertApiRateLimitLogSchema>;
export type SystemAutomationRule = typeof systemAutomationRules.$inferSelect;
export type InsertSystemAutomationRule = z.infer<typeof insertSystemAutomationRuleSchema>;
export type CustomReport = typeof customReports.$inferSelect;
export type InsertCustomReport = z.infer<typeof insertCustomReportSchema>;
export type LoginAttempt = typeof loginAttempts.$inferSelect;
export type InsertLoginAttempt = z.infer<typeof insertLoginAttemptSchema>;

// =================== PHASE 2 SCHEMAS ===================

// Phase 2: Proration Calculations
export const insertProrationCalculationSchema = createInsertSchema(prorationCalculations).omit({
  id: true,
  createdAt: true,
});

// Phase 2: Subscription Change Requests
export const insertSubscriptionChangeRequestSchema = createInsertSchema(subscriptionChangeRequests).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Phase 2: Refund Calculations
export const insertRefundCalculationSchema = createInsertSchema(refundCalculations).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Phase 2: Subscription Tiers
export const insertSubscriptionTierSchema = createInsertSchema(subscriptionTiers).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertSubscriptionTier = z.infer<typeof insertSubscriptionTierSchema>;
export type SubscriptionTier = typeof subscriptionTiers.$inferSelect;

// Phase 2: Proration Adjustments
export const insertProrationAdjustmentSchema = createInsertSchema(prorationAdjustments).omit({
  id: true,
  createdAt: true,
});

// =================== PHASE 2 TYPES ===================

export type ProrationCalculation = typeof prorationCalculations.$inferSelect;
export type InsertProrationCalculation = z.infer<typeof insertProrationCalculationSchema>;

export type SubscriptionChangeRequest = typeof subscriptionChangeRequests.$inferSelect;
export type InsertSubscriptionChangeRequest = z.infer<typeof insertSubscriptionChangeRequestSchema>;

export type RefundCalculation = typeof refundCalculations.$inferSelect;
export type InsertRefundCalculation = z.infer<typeof insertRefundCalculationSchema>;

export type ProrationAdjustment = typeof prorationAdjustments.$inferSelect;
export type InsertProrationAdjustment = z.infer<typeof insertProrationAdjustmentSchema>;

// =================== PHASE 4 SCHEMAS ===================

// Phase 4: Automation Workflows
export const insertAutomationWorkflowSchema = createInsertSchema(automationWorkflows).omit({
  id: true,
  lastExecuted: true,
  executionCount: true,
  successCount: true,
  failureCount: true,
  createdAt: true,
  updatedAt: true,
});

export const insertWorkflowExecutionSchema = createInsertSchema(workflowExecutions).omit({
  id: true,
  startedAt: true,
  completedAt: true,
  executionTimeMs: true,
  retryCount: true,
});

// Phase 4: Notification Templates
export const insertNotificationTemplateSchema = createInsertSchema(notificationTemplates).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertNotificationQueueSchema = createInsertSchema(notificationQueue).omit({
  id: true,
  sentAt: true,
  deliveryAttempts: true,
  createdAt: true,
});

// Phase 4: Approval Workflows
export const insertApprovalWorkflowSchema = createInsertSchema(approvalWorkflows).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertApprovalRequestSchema = createInsertSchema(approvalRequests).omit({
  id: true,
  approvedAt: true,
  completedAt: true,
  createdAt: true,
});

// Phase 4: Scheduled Tasks
export const insertScheduledTaskSchema = createInsertSchema(scheduledTasks).omit({
  id: true,
  nextRunAt: true,
  lastRunAt: true,
  lastRunStatus: true,
  lastRunDuration: true,
  runCount: true,
  successCount: true,
  failureCount: true,
  lastError: true,
  createdAt: true,
  updatedAt: true,
});

// =================== PHASE 4 TYPES ===================

export type AutomationWorkflow = typeof automationWorkflows.$inferSelect;
export type InsertAutomationWorkflow = z.infer<typeof insertAutomationWorkflowSchema>;

export type WorkflowExecution = typeof workflowExecutions.$inferSelect;
export type InsertWorkflowExecution = z.infer<typeof insertWorkflowExecutionSchema>;

export type NotificationTemplate = typeof notificationTemplates.$inferSelect;
export type InsertNotificationTemplate = z.infer<typeof insertNotificationTemplateSchema>;

export type NotificationQueue = typeof notificationQueue.$inferSelect;
export type InsertNotificationQueue = z.infer<typeof insertNotificationQueueSchema>;

export type ApprovalWorkflow = typeof approvalWorkflows.$inferSelect;
export type InsertApprovalWorkflow = z.infer<typeof insertApprovalWorkflowSchema>;

export type ApprovalRequest = typeof approvalRequests.$inferSelect;
export type InsertApprovalRequest = z.infer<typeof insertApprovalRequestSchema>;

export type ScheduledTask = typeof scheduledTasks.$inferSelect;
export type InsertScheduledTask = z.infer<typeof insertScheduledTaskSchema>;

// =================== PHASE 5: REPORTING & BUSINESS INTELLIGENCE SCHEMAS ===================

// Phase 5: Report Templates
export const insertReportTemplateSchema = createInsertSchema(reportTemplates).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Phase 5: Report Instances
export const insertReportInstanceSchema = createInsertSchema(reportInstances).omit({
  id: true,
  generatedAt: true,
  createdAt: true,
});

// Phase 5: Report Schedules
export const insertReportScheduleSchema = createInsertSchema(reportSchedules).omit({
  id: true,
  lastRunAt: true,
  nextRunAt: true,
  lastRunStatus: true,
  runCount: true,
  successCount: true,
  failureCount: true,
  lastErrorMessage: true,
  retryCount: true,
  createdAt: true,
  updatedAt: true,
});

// Phase 5: BI Metrics
export const insertBiMetricSchema = createInsertSchema(biMetrics).omit({
  id: true,
  lastCalculatedAt: true,
  lastValue: true,
  previousValue: true,
  changePercentage: true,
  trend: true,
  createdAt: true,
  updatedAt: true,
});

// Phase 5: Metric Values
export const insertMetricValueSchema = createInsertSchema(metricValues).omit({
  id: true,
  calculatedAt: true,
});

// Phase 5: Dashboard Configurations
export const insertDashboardConfigSchema = createInsertSchema(dashboardConfigs).omit({
  id: true,
  viewCount: true,
  lastViewedAt: true,
  createdAt: true,
  updatedAt: true,
});

// Phase 5: Data Warehouse Jobs
export const insertDataWarehouseJobSchema = createInsertSchema(dataWarehouseJobs).omit({
  id: true,
  lastRunAt: true,
  nextRunAt: true,
  runCount: true,
  successCount: true,
  failureCount: true,
  averageRunTime: true,
  lastRunDuration: true,
  recordsProcessed: true,
  lastErrorMessage: true,
  retryCount: true,
  createdAt: true,
  updatedAt: true,
});

// =================== PHASE 5: REPORTING & BUSINESS INTELLIGENCE TYPES ===================

export type ReportTemplate = typeof reportTemplates.$inferSelect;
export type InsertReportTemplate = z.infer<typeof insertReportTemplateSchema>;

export type ReportInstance = typeof reportInstances.$inferSelect;
export type InsertReportInstance = z.infer<typeof insertReportInstanceSchema>;

export type ReportSchedule = typeof reportSchedules.$inferSelect;
export type InsertReportSchedule = z.infer<typeof insertReportScheduleSchema>;

export type BiMetric = typeof biMetrics.$inferSelect;
export type InsertBiMetric = z.infer<typeof insertBiMetricSchema>;

export type MetricValue = typeof metricValues.$inferSelect;
export type InsertMetricValue = z.infer<typeof insertMetricValueSchema>;

export type DashboardConfig = typeof dashboardConfigs.$inferSelect;
export type InsertDashboardConfig = z.infer<typeof insertDashboardConfigSchema>;

export type DataWarehouseJob = typeof dataWarehouseJobs.$inferSelect;
export type InsertDataWarehouseJob = z.infer<typeof insertDataWarehouseJobSchema>;

// =================== CHUNKING SYSTEM TABLES ===================

// Transcription Processing Status Table
export const transcriptionProcessingStatus = pgTable("transcription_processing_status", {
  id: serial("id").primaryKey(),
  transcriptionId: integer("transcription_id").references(() => transcriptions.id).notNull(),
  userId: integer("user_id").references(() => users.id).notNull(),
  originalFilename: text("original_filename").notNull(),
  originalFileSize: integer("original_file_size").notNull(), // in bytes
  totalChunks: integer("total_chunks").notNull(),
  completedChunks: integer("completed_chunks").default(0),
  failedChunks: integer("failed_chunks").default(0),
  processingStatus: text("processing_status").default("pending"), // 'pending', 'processing', 'assembling', 'completed', 'failed'
  assemblyStatus: text("assembly_status").default("pending"), // 'pending', 'in_progress', 'completed', 'failed'
  startedAt: timestamp("started_at").defaultNow(),
  completedAt: timestamp("completed_at"),
  errorMessage: text("error_message"),
  metadata: jsonb("metadata"), // Additional processing data
});

// Individual Transcription Chunks Table  
export const transcriptionChunks = pgTable("transcription_chunks", {
  id: serial("id").primaryKey(),
  transcriptionId: integer("transcription_id").references(() => transcriptions.id).notNull(),
  chunkNumber: integer("chunk_number").notNull(), // Order: 1, 2, 3, etc.
  chunkFilename: text("chunk_filename").notNull(),
  chunkFileSize: integer("chunk_file_size").notNull(), // in bytes
  chunkStartTime: integer("chunk_start_time").notNull(), // in seconds
  chunkEndTime: integer("chunk_end_time").notNull(), // in seconds
  chunkDuration: integer("chunk_duration").notNull(), // in seconds
  transcribedText: text("transcribed_text"), // Individual chunk transcription
  processingStatus: text("processing_status").default("pending"), // 'pending', 'processing', 'completed', 'failed'
  processingStartedAt: timestamp("processing_started_at"),
  processingCompletedAt: timestamp("processing_completed_at"),
  processingTimeMs: integer("processing_time_ms"), // Processing time in milliseconds
  retryCount: integer("retry_count").default(0),
  errorMessage: text("error_message"),
  transcriptionService: text("transcription_service").default("deepgram"), // 'deepgram', 'openai', 'assemblyai'
  transcriptionCost: decimal("transcription_cost", { precision: 10, scale: 4 }), // Cost in dollars
  wordTimings: jsonb("word_timings"), // Word-level timing data for this chunk
  createdAt: timestamp("created_at").defaultNow(),
});

// Chunk Assembly Log Table
export const chunkAssemblyLog = pgTable("chunk_assembly_log", {
  id: serial("id").primaryKey(),
  transcriptionId: integer("transcription_id").references(() => transcriptions.id).notNull(),
  assemblyStep: text("assembly_step").notNull(), // 'chunk_ordering', 'text_joining', 'timestamp_adjustment', 'validation'
  stepStatus: text("step_status").notNull(), // 'pending', 'in_progress', 'completed', 'failed'
  stepStartedAt: timestamp("step_started_at").defaultNow(),
  stepCompletedAt: timestamp("step_completed_at"),
  stepDuration: integer("step_duration"), // in milliseconds
  stepDetails: text("step_details"), // Description of what happened in this step
  errorMessage: text("error_message"),
  metadata: jsonb("metadata"), // Additional step data
});

// Chunking Processing Errors Table
export const chunkProcessingErrors = pgTable("chunk_processing_errors", {
  id: serial("id").primaryKey(),
  transcriptionId: integer("transcription_id").references(() => transcriptions.id),
  chunkId: integer("chunk_id").references(() => transcriptionChunks.id),
  errorType: text("error_type").notNull(), // 'file_splitting', 'transcription_api', 'assembly', 'memory_limit', 'timeout'
  errorMessage: text("error_message").notNull(),
  errorDetails: text("error_details"), // Detailed error information
  stackTrace: text("stack_trace"),
  retryAttempt: integer("retry_attempt").default(0),
  isResolved: boolean("is_resolved").default(false),
  resolutionMethod: text("resolution_method"), // How the error was resolved
  createdAt: timestamp("created_at").defaultNow(),
  resolvedAt: timestamp("resolved_at"),
});

// Chunking schemas
export const insertTranscriptionProcessingStatusSchema = createInsertSchema(transcriptionProcessingStatus).omit({
  id: true,
  startedAt: true,
});

export const insertTranscriptionChunkSchema = createInsertSchema(transcriptionChunks).omit({
  id: true,
  createdAt: true,
});

export const insertChunkAssemblyLogSchema = createInsertSchema(chunkAssemblyLog).omit({
  id: true,
  stepStartedAt: true,
});

export const insertChunkProcessingErrorSchema = createInsertSchema(chunkProcessingErrors).omit({
  id: true,
  createdAt: true,
});

// Chunking types
export type TranscriptionProcessingStatus = typeof transcriptionProcessingStatus.$inferSelect;
export type InsertTranscriptionProcessingStatus = z.infer<typeof insertTranscriptionProcessingStatusSchema>;

export type TranscriptionChunk = typeof transcriptionChunks.$inferSelect;
export type InsertTranscriptionChunk = z.infer<typeof insertTranscriptionChunkSchema>;

export type ChunkAssemblyLog = typeof chunkAssemblyLog.$inferSelect;
export type InsertChunkAssemblyLog = z.infer<typeof insertChunkAssemblyLogSchema>;

export type ChunkProcessingError = typeof chunkProcessingErrors.$inferSelect;
export type InsertChunkProcessingError = z.infer<typeof insertChunkProcessingErrorSchema>;
