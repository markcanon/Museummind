import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, real, boolean, pgEnum, uniqueIndex } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// NOTE: session table is managed by connect-pg-simple and not included in Drizzle schema
// to avoid type conflicts. It won't be dropped as long as we don't use --force.

// Enums for type safety
export const userRoleEnum = pgEnum("user_role", ["admin", "staff", "viewer"]);

// Museums table for multi-tenancy
export const museums = pgTable("museums", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull().unique(),
  displayName: text("display_name").notNull(),
  description: text("description"),
  
  // Subdomain routing for multi-tenant SaaS
  slug: text("slug").notNull().unique(), // URL-friendly identifier (e.g., 'moma', 'met')
  subdomain: text("subdomain").unique(), // Custom subdomain (e.g., 'moma.positivefriction.co')
  
  password: text("password"), // DEPRECATED: Use users table instead. Now nullable for backward compatibility.
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  // Denormalized counts for performance
  projectCount: integer("project_count").default(0).notNull(),
  activeProjectCount: integer("active_project_count").default(0).notNull(),
});

// Users table - dedicated authentication with role-based access
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull(),
  email: text("email"),
  passwordHash: text("password_hash").notNull(),
  passwordVersion: integer("password_version").default(1).notNull(), // Track hash algorithm changes
  museumId: varchar("museum_id").references(() => museums.id).notNull(), // Link to museum/tenant
  role: userRoleEnum("role").notNull().default("staff"),
  
  // Profile fields
  displayName: text("display_name"),
  language: varchar("language", { length: 10 }).default("en"),
  timezone: varchar("timezone", { length: 100 }).default("America/New_York"),
  dateFormat: varchar("date_format", { length: 20 }).default("MM/DD/YYYY"),
  
  // Security tracking
  failedAttempts: integer("failed_attempts").default(0).notNull(),
  lockedUntil: timestamp("locked_until"), // Account lockout timestamp
  lastLoginAt: timestamp("last_login_at"),
  lastPasswordChangedAt: timestamp("last_password_changed_at").defaultNow().notNull(),
  
  // Account management
  isActive: boolean("is_active").default(true).notNull(),
  resetToken: text("reset_token"), // For password reset
  resetTokenExpiry: timestamp("reset_token_expiry"), // Reset token expiration
  
  // Audit trail
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  createdBy: varchar("created_by"), // User who created this account
}, (table) => ({
  // Tenant-scoped uniqueness: same username allowed across museums
  museumUsernameIdx: uniqueIndex("users_museum_username_idx").on(table.museumId, table.username),
  museumEmailIdx: uniqueIndex("users_museum_email_idx").on(table.museumId, table.email),
}));

// Notification preferences table - stores user notification settings
export const notificationPreferences = pgTable("notification_preferences", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  notificationType: varchar("notification_type", { length: 100 }).notNull(), // 'visitor_questions', 'system_alerts', etc.
  frequency: varchar("frequency", { length: 50 }).notNull().default("off"), // 'immediate', 'daily', 'weekly', 'off'
  emailEnabled: boolean("email_enabled").default(true).notNull(),
  inAppEnabled: boolean("in_app_enabled").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  // One preference row per user per notification type
  userNotificationTypeIdx: uniqueIndex("notification_user_type_idx").on(table.userId, table.notificationType),
}));

// Templates table - stores slideshow layout structures (HTML/CSS)
// DEFINED BEFORE projects table to avoid forward reference issues
export const templates = pgTable("templates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  museumId: varchar("museum_id").references(() => museums.id), // Null for system templates, set for custom ones
  
  // Template metadata
  name: text("name").notNull(), // "Classic", "Minimal", "Immersive", etc.
  description: text("description"),
  category: text("category").default("general"), // 'general' | 'photography' | 'modern' | 'traditional'
  
  // Template content
  htmlContent: text("html_content").notNull(), // Full HTML template with {{slot}} placeholders
  cssContent: text("css_content").notNull(), // CSS styles with CSS variable support
  thumbnailUrl: text("thumbnail_url"), // Preview image for template gallery
  
  // Template configuration
  isSystemTemplate: boolean("is_system_template").default(false).notNull(), // True for built-in templates
  isActive: boolean("is_active").default(true).notNull(), // Can be disabled by admin
  usageCount: integer("usage_count").default(0).notNull(), // Track popularity
  
  // Metadata
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  // Ensure unique names for system templates
  systemTemplateNameIdx: uniqueIndex("templates_system_name_idx").on(table.name).where(sql`${table.isSystemTemplate} = true`),
}));

// Themes table - stores design tokens (colors, typography, spacing, effects) as JSON
// DEFINED BEFORE projects table to avoid forward reference issues
export const themes = pgTable("themes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  museumId: varchar("museum_id").references(() => museums.id), // Null for system themes, set for custom ones
  templateId: varchar("template_id").references(() => templates.id).notNull(), // Which template this theme is designed for
  
  // Theme metadata
  name: text("name").notNull(), // "Classic Default", "Dark Mode", "High Contrast", etc.
  description: text("description"),
  
  // Design tokens stored as JSON
  tokensJson: text("tokens_json").notNull(), // JSON: {colors, typography, spacing, effects}
  
  // Theme configuration
  isSystemTheme: boolean("is_system_theme").default(false).notNull(), // True for built-in themes
  isActive: boolean("is_active").default(true).notNull(),
  usageCount: integer("usage_count").default(0).notNull(),
  
  // Metadata
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Projects table - user-friendly wrapper over artists for staff interface
export const projects = pgTable("projects", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  museumId: varchar("museum_id").references(() => museums.id).notNull(), // Multiple projects per artist
  
  // Step 1: Project Basics
  projectType: text("project_type").notNull().default('educational'), // Format: 'exhibition-artist' | 'exhibition-multiartist' | 'exhibition-theme' | 'collection-artist' | 'collection-multiartist' | 'collection-theme' | 'conservation' | 'educational'
  name: text("name").notNull(),
  authorName: text("author_name"), // Artist/curator name
  description: text("description"),
  startDate: timestamp("start_date"),
  endDate: timestamp("end_date"),
  
  // Dynamic project type fields
  artistName: text("artist_name"), // For Exhibition-Artist, Collection-Artist
  artistNames: text("artist_names"), // For Multi Artist (comma-separated)
  schoolName: text("school_name"), // For Multi Artist projects
  themeName: text("theme_name"), // For Theme-based projects
  
  // Step 2: Branding & Audience
  heroImageUrl: text("hero_image_url"),
  colorTheme: text("color_theme"),
  targetAudience: text("target_audience"), // 'general' | 'students' | 'researchers'
  language: text("language").notNull().default("english"),
  
  // Step 3: Content (counts - actual content stored in documents/crawledPages)
  documentCount: integer("document_count").default(0).notNull(),
  crawledPageCount: integer("crawled_page_count").default(0).notNull(),
  
  // Step 4: Configuration
  chunkingStrategy: text("chunking_strategy").default("automatic"), // 'automatic' | 'token' | 'llm'
  chunkSize: integer("chunk_size").default(600).notNull(),
  chunkOverlap: integer("chunk_overlap").default(100).notNull(),
  retrievalCount: integer("retrieval_count").default(5).notNull(),
  voiceEnabled: boolean("voice_enabled").default(true).notNull(),
  audioResponsesEnabled: boolean("audio_responses_enabled").default(true).notNull(),
  voicePersonality: text("voice_personality").default("educational"), // 'professional' | 'friendly' | 'educational'
  
  // New wizard fields
  owner: text("owner"), // Museum staff or group name
  brandingColor: text("branding_color"), // Hex color
  brandingLogoUrl: text("branding_logo_url"), // Logo image path
  autoGenerateQuestions: boolean("auto_generate_questions").default(true).notNull(),
  followUpQuestionCount: integer("follow_up_question_count").default(2).notNull(), // 1-3
  
  // Publishing & Status
  status: text("status").notNull().default("draft"), // 'draft' | 'published' | 'archived'
  publishedAt: timestamp("published_at"),
  publicSlug: text("public_slug"), // URL slug for visitor access
  
  // PWA Public Access
  isPublic: boolean("is_public").default(false).notNull(), // Enable public PWA access
  publicViewCount: integer("public_view_count").default(0).notNull(), // Track visitor views
  qrCodeUrl: text("qr_code_url"), // Path to generated QR code image
  lastPublicAccessAt: timestamp("last_public_access_at"), // Last visitor access timestamp
  
  // Template & Theme Selection (for slideshow presentation)
  templateId: text("template_id"), // Template selection: 'classic' | 'modern' | 'minimal' (nullable, defaults to system Classic template)
  themeId: varchar("theme_id").references(() => themes.id), // FK to themes table (nullable, falls back to project branding settings)
  
  // Question Generation Status
  questionGenerationStatus: text("question_generation_status").notNull().default("pending"), // 'pending' | 'generating' | 'completed' | 'failed'
  questionGenerationError: text("question_generation_error"), // Error message if generation failed
  
  // Answer Generation Status (two-phase: questions first, then answers)
  answerGenerationStatus: text("answer_generation_status").notNull().default("pending"), // 'pending' | 'generating' | 'completed' | 'failed'
  answerGenerationProgress: integer("answer_generation_progress").default(0).notNull(), // Count of answers generated
  answerGenerationTotal: integer("answer_generation_total").default(0).notNull(), // Total answers to generate
  
  // Metadata
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  createdBy: text("created_by"), // Future: user ID who created project
});

export const documents = pgTable("documents", {
  museumId: varchar("museum_id").references(() => museums.id),
  projectId: varchar("project_id").references(() => projects.id), // Link to project
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  filename: text("filename").notNull(),
  originalName: text("original_name").notNull(),
  fileType: text("file_type").notNull(),
  fileSize: integer("file_size").notNull(),
  content: text("content").notNull(),
  uploadedAt: timestamp("uploaded_at").defaultNow().notNull(),
  processed: boolean("processed").default(false).notNull(),
  chunkCount: integer("chunk_count").default(0).notNull(),
  sourceType: text("source_type").notNull().default("upload"), // 'upload', 'web', or 'qa' (synthetic doc for Q&A embeddings)
  sourceUrl: text("source_url"), // URL for web-crawled content, null for uploads
  // Auto-generated questions tracking
  questionsGenerated: boolean("questions_generated").default(false).notNull(),
  questionCount: integer("question_count").default(0).notNull(),
});

export const documentChunks = pgTable("document_chunks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  documentId: varchar("document_id").references(() => documents.id).notNull(),
  content: text("content").notNull(),
  chunkIndex: integer("chunk_index").notNull(),
  embedding: text("embedding").notNull(), // JSON string of number array
  tokenCount: integer("token_count").notNull(),
});

export const searchQueries = pgTable("search_queries", {
  museumId: varchar("museum_id").references(() => museums.id),
  projectId: varchar("project_id").references(() => projects.id), // Link to project
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  query: text("query").notNull(),
  answer: text("answer").notNull(),
  sources: text("sources").notNull(), // JSON string of source objects
  timestamp: timestamp("timestamp").defaultNow().notNull(),
  chunkSize: integer("chunk_size"), // Chunk size used for this query
  chunkOverlap: integer("chunk_overlap"), // Chunk overlap used for this query
  // Analytics fields
  sessionId: varchar("session_id"), // Group queries by visitor session
  responseTime: integer("response_time"), // milliseconds
  userRating: integer("user_rating"), // 1-5 star rating (optional)
  userFeedback: text("user_feedback"), // Optional text feedback
  voiceUsed: boolean("voice_used").default(false), // Was voice output used?
  sourcesClicked: text("sources_clicked"), // JSON array of clicked source IDs
  // Interview context
  interviewSessionId: varchar("interview_session_id"), // Link to interview if applicable
  isFollowUp: boolean("is_follow_up").default(false).notNull(),
  parentQueryId: varchar("parent_query_id"), // For tracking follow-up chains
});

export const crawledPages = pgTable("crawled_pages", {
  museumId: varchar("museum_id").references(() => museums.id),
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  url: text("url").notNull(),
  title: text("title"),
  content: text("content").notNull(),
  crawledAt: timestamp("crawled_at").defaultNow().notNull(),
  processed: boolean("processed").default(false).notNull(),
  documentId: varchar("document_id").references(() => documents.id), // Link to document for RAG processing
});

export const systemSettings = pgTable("system_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  key: text("key").notNull().unique(),
  value: text("value").notNull(),
  description: text("description"),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const providerKeys = pgTable("provider_keys", {
  museumId: varchar("museum_id").references(() => museums.id),
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  provider: text("provider").notNull(),
  keyName: text("key_name").notNull(),
  value: text("value").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const unansweredQuestions = pgTable("unanswered_questions", {
  museumId: varchar("museum_id").references(() => museums.id),
  projectId: varchar("project_id").references(() => projects.id), // Link to specific project
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  question: text("question").notNull(),
  retrievalScore: real("retrieval_score").notNull(),
  retrievalEvidence: text("retrieval_evidence").notNull(),
  status: text("status").notNull().default("pending"), // 'pending' | 'answered' | 'dismissed'
  answeredDocId: varchar("answered_doc_id").references(() => documents.id),
  category: text("category"), // Question category for analytics
  timesAsked: integer("times_asked").default(1).notNull(), // How many times this question was asked
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const benchmarkRuns = pgTable("benchmark_runs", {
  museumId: varchar("museum_id").references(() => museums.id),
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  combo: text("combo").notNull(), // JSON string of adapter combination
  metrics: text("metrics").notNull(), // JSON string of BenchmarkMetrics
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const testRuns = pgTable("test_runs", {
  museumId: varchar("museum_id").references(() => museums.id),
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(), // User-provided name or auto-generated
  chunkSize: integer("chunk_size").notNull(),
  chunkOverlap: integer("chunk_overlap").notNull(),
  chunkingStrategy: text("chunking_strategy").notNull(), // 'token' or 'llm'
  retrievalCount: integer("retrieval_count").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const testResults = pgTable("test_results", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  testRunId: varchar("test_run_id").references(() => testRuns.id).notNull(),
  question: text("question").notNull(),
  answer: text("answer").notNull(),
  sources: text("sources").notNull(), // JSON string of source objects
  error: text("error"), // Error message if any
});

export const generatedQuestions = pgTable("generated_questions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  projectId: varchar("project_id").references(() => projects.id), // Nullable for backward compatibility
  museumId: varchar("museum_id").references(() => museums.id), // Nullable for backward compatibility
  documentId: varchar("document_id").references(() => documents.id),
  crawledPageId: varchar("crawled_page_id").references(() => crawledPages.id),
  question: text("question").notNull(),
  answer: text("answer"), // Automated/generated answer based on content
  authoredAnswer: text("authored_answer"), // Author's custom answer (preserves both for RAG)
  source: text("source").notNull().default("auto-content"), // 'auto-content' | 'auto-expert' | 'manual' | 'interview'
  expertiseLevel: text("expertise_level").default("casual"), // 'casual' | 'knowledgeable' | 'expert'
  targetAudience: text("target_audience"), // 'Casual Visitor' | 'Student' | 'Informed Viewer' | 'Scholar'
  status: text("status").notNull().default("pending"), // 'pending' | 'answered' | 'deleted' | 'archived'
  isProcessed: boolean("is_processed").default(false).notNull(), // Added to RAG DB
  order: integer("order").default(0).notNull(), // For display ordering
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// ===== NEW WIZARD TABLES =====

// Interview Sessions for staff interviews (Page 2 & 3)
export const interviewSessions = pgTable("interview_sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  projectId: varchar("project_id").references(() => projects.id).notNull(),
  museumId: varchar("museum_id").references(() => museums.id).notNull(),
  interviewType: text("interview_type").notNull(), // 'expert' | 'staff'
  interviewerName: text("interviewer_name"),
  startTime: timestamp("start_time").defaultNow().notNull(),
  endTime: timestamp("end_time"),
  status: text("status").notNull().default("in-progress"), // 'in-progress' | 'completed' | 'paused'
  totalQuestions: integer("total_questions").default(0).notNull(),
  answeredQuestions: integer("answered_questions").default(0).notNull(),
  currentQuestionIndex: integer("current_question_index").default(0).notNull(),
  baseQuestionsCompleted: integer("base_questions_completed").default(0).notNull(),
  followUpQuestionsGenerated: integer("follow_up_questions_generated").default(0).notNull(),
  conversationHistory: text("conversation_history"), // JSON array of conversation exchanges
  questionSetVersion: text("question_set_version").default("v1"), // Track which questions were used
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Interview Responses (answers to interview questions)
export const interviewResponses = pgTable("interview_responses", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionId: varchar("session_id").references(() => interviewSessions.id).notNull(),
  questionId: varchar("question_id").references(() => generatedQuestions.id),
  artistId: varchar("artist_id").references(() => museums.id).notNull(),
  museumId: varchar("museum_id").references(() => museums.id),
  question: text("question").notNull(),
  answer: text("answer").notNull(),
  transcription: text("transcription"), // If voice input
  audioUrl: text("audio_url"), // Stored audio file
  responseMethod: text("response_method").notNull().default("text"), // 'text' | 'voice'
  duration: integer("duration"), // seconds
  order: integer("order").default(0).notNull(),
  isFollowUp: boolean("is_follow_up").default(false).notNull(), // Is this a follow-up question?
  parentResponseId: varchar("parent_response_id").references((): any => interviewResponses.id), // Link to parent response if follow-up
  responseAnalysis: text("response_analysis"), // JSON: { clarity, depth, themes, sentiment, needsFollowUp }
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Content Modules for Page 4 - Programming
export const contentModules = pgTable("content_modules", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  projectId: varchar("project_id").references(() => projects.id).notNull(),
  museumId: varchar("museum_id").references(() => museums.id).notNull(),
  imageUrl: text("image_url"),
  imageCaption: text("image_caption"),
  contentText: text("content_text"),
  contentMethod: text("content_method").default("text-entry"), // 'text-entry' | 'voice-entry'
  audioTranscript: text("audio_transcript"),
  order: integer("order").default(0).notNull(),
  moduleType: text("module_type").default("image-text"), // 'image-text' | 'text-only' | 'image-only'
  // Google Cloud Vision AI Analysis
  imageAnalysis: text("image_analysis"), // JSON: { labels, landmarks, webEntities, description }
  copyrightInfo: text("copyright_info"), // JSON: { artist, copyright, credit, source, exifData }
  hasPermission: boolean("has_permission").default(false).notNull(), // User-confirmed permission to use image
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Export Jobs for background export processing
export const exportJobs = pgTable("export_jobs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  projectId: varchar("project_id").references(() => projects.id).notNull(),
  museumId: varchar("museum_id").references(() => museums.id).notNull(),
  exportType: text("export_type").notNull(), // 'html-download' | 'embed-code' | 'pwa' | 'responsive-site' | 'mp4'
  status: text("status").notNull().default("queued"), // 'queued' | 'processing' | 'completed' | 'failed'
  outputUrl: text("output_url"), // Download link when ready
  embedCode: text("embed_code"), // For embed exports
  errorMessage: text("error_message"),
  progress: integer("progress").default(0).notNull(), // 0-100
  
  // MP4 video export fields
  audioUrl: text("audio_url"), // Generated audio narration file (for mp4 exports)
  videoSettings: text("video_settings"), // JSON: { secondsPerSlide, resolution, voiceProfileId, quality }
  
  createdAt: timestamp("created_at").defaultNow().notNull(),
  completedAt: timestamp("completed_at"),
  expiresAt: timestamp("expires_at"), // For temporary downloads
});

// Video Help Documentation
export const videoDocumentation = pgTable("video_documentation", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  pageName: text("page_name").notNull().unique(), // 'page-1-create', 'page-2-content', etc.
  title: text("title").notNull(),
  description: text("description"),
  videoUrl: text("video_url").notNull(),
  thumbnailUrl: text("thumbnail_url"),
  duration: integer("duration"), // seconds
  transcript: text("transcript"),
  chapters: text("chapters"), // JSON array of {time, title}
  version: integer("version").default(1).notNull(),
  viewCount: integer("view_count").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Voice Profiles for voice cloning with ElevenLabs
export const voiceProfiles = pgTable("voice_profiles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  museumId: varchar("museum_id").references(() => museums.id).notNull(),
  name: text("name").notNull(), // Display name (e.g., "Dr. Sarah Johnson - Lead Curator")
  description: text("description"), // Optional context about the voice
  
  // Voice sample files
  audioFileUrl: text("audio_file_url"), // Path to uploaded audio sample
  audioFileName: text("audio_file_name"),
  audioFileSize: integer("audio_file_size"), // bytes
  audioDuration: integer("audio_duration"), // seconds
  
  // ElevenLabs integration
  elevenLabsVoiceId: text("eleven_labs_voice_id"), // ElevenLabs voice ID after cloning
  cloningStatus: text("cloning_status").notNull().default("pending"), // 'pending' | 'processing' | 'completed' | 'failed'
  cloningError: text("cloning_error"), // Error message if cloning failed
  
  // Voice quality metadata
  sampleRate: integer("sample_rate"), // Hz (e.g., 44100)
  sampleQuality: text("sample_quality"), // 'low' | 'medium' | 'high' | 'professional'
  
  // Usage settings
  isDefault: boolean("is_default").default(false).notNull(), // Default voice for this artist
  isActive: boolean("is_active").default(true).notNull(),
  usageCount: integer("usage_count").default(0).notNull(), // Track how many times used
  
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// ===== ANALYTICS TABLES =====

// Visitor sessions for tracking engagement (PUBLIC ANALYTICS)
export const visitorSessions = pgTable("visitor_sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  museumId: varchar("museum_id").references(() => museums.id),
  sessionId: varchar("session_id").notNull().unique(),
  startTime: timestamp("start_time").defaultNow().notNull(),
  endTime: timestamp("end_time"),
  queryCount: integer("query_count").default(0).notNull(),
  avgResponseTime: integer("avg_response_time"), // milliseconds
  satisfactionRating: real("satisfaction_rating"), // Average rating 0-5
  deviceType: text("device_type"), // 'mobile' | 'tablet' | 'desktop'
  referrer: text("referrer"), // How they arrived
});

// Document-level analytics for content performance (PUBLIC ANALYTICS)
export const documentAnalytics = pgTable("document_analytics", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  museumId: varchar("museum_id").references(() => museums.id),
  documentId: varchar("document_id").references(() => documents.id).notNull(),
  totalRetrievals: integer("total_retrievals").default(0).notNull(),
  uniqueQueries: integer("unique_queries").default(0).notNull(), // Distinct questions
  avgRelevanceScore: real("avg_relevance_score"),
  avgUserRating: real("avg_user_rating"),
  lastRetrieved: timestamp("last_retrieved"),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// System metrics for performance tracking (SENSITIVE ANALYTICS - ADMIN ONLY)
export const systemMetrics = pgTable("system_metrics", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  museumId: varchar("museum_id").references(() => museums.id),
  timestamp: timestamp("timestamp").defaultNow().notNull(),
  avgQueryResponseTime: integer("avg_query_response_time"), // ms
  p50ResponseTime: integer("p50_response_time"), // 50th percentile
  p95ResponseTime: integer("p95_response_time"), // 95th percentile
  p99ResponseTime: integer("p99_response_time"), // 99th percentile
  errorRate: real("error_rate"), // % of failed queries
  timeoutRate: real("timeout_rate"), // % of queries that timed out
  avgEmbeddingTime: integer("avg_embedding_time"), // ms
  avgVectorSearchTime: integer("avg_vector_search_time"), // ms
  avgLLMTime: integer("avg_llm_time"), // ms
  openaiCost: real("openai_cost"), // $ spent in this period
  totalQueries: integer("total_queries"),
  costPerQuery: real("cost_per_query"),
});

// Error logs for debugging (SENSITIVE ANALYTICS - ADMIN ONLY)
export const errorLogs = pgTable("error_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  museumId: varchar("museum_id").references(() => museums.id),
  timestamp: timestamp("timestamp").defaultNow().notNull(),
  errorType: text("error_type").notNull(), // 'timeout', 'api_error', 'embedding_failed', etc.
  errorMessage: text("error_message").notNull(),
  query: text("query"), // The query that caused the error
  stack: text("stack"), // Stack trace
  resolved: boolean("resolved").default(false).notNull(),
});

// Project Analytics - Aggregated metrics per project (PUBLIC ANALYTICS - Per Museum)
export const projectAnalytics = pgTable("project_analytics", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  projectId: varchar("project_id").references(() => projects.id).notNull(),
  museumId: varchar("museum_id").references(() => museums.id).notNull(),
  date: timestamp("date").notNull(), // Hourly snapshots
  
  // Query metrics
  totalQueries: integer("total_queries").default(0).notNull(),
  uniqueVisitors: integer("unique_visitors").default(0).notNull(),
  avgQueriesPerVisitor: real("avg_queries_per_visitor"),
  
  // Response quality
  avgConfidence: real("avg_confidence"),
  avgResponseTime: integer("avg_response_time"), // milliseconds
  successRate: real("success_rate"), // % of successful queries
  failedQueries: integer("failed_queries").default(0).notNull(),
  
  // Content usage
  documentsUsed: integer("documents_used"), // Number of distinct documents retrieved
  avgChunksPerQuery: real("avg_chunks_per_query"),
  
  // User engagement
  avgSessionDuration: integer("avg_session_duration"), // seconds
  voiceQueryCount: integer("voice_query_count").default(0).notNull(),
  textQueryCount: integer("text_query_count").default(0).notNull(),
  
  // Device breakdown
  mobileCount: integer("mobile_count").default(0).notNull(),
  desktopCount: integer("desktop_count").default(0).notNull(),
  tabletCount: integer("tablet_count").default(0).notNull(),
  
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Question popularity tracking for project analytics
export const questionPopularity = pgTable("question_popularity", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  projectId: varchar("project_id").references(() => projects.id).notNull(),
  museumId: varchar("museum_id").references(() => museums.id).notNull(),
  question: text("question").notNull(),
  category: text("category"), // 'artist_bio' | 'artwork_details' | 'historical_context' | 'technique' | 'other'
  timesAsked: integer("times_asked").default(1).notNull(),
  avgConfidence: real("avg_confidence"),
  lastAsked: timestamp("last_asked").defaultNow().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Gallery analytics for image programming content
export const galleryAnalytics = pgTable("gallery_analytics", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  projectId: varchar("project_id").references(() => projects.id).notNull(),
  museumId: varchar("museum_id").references(() => museums.id).notNull(),
  moduleId: varchar("module_id").references(() => contentModules.id),
  
  // View metrics
  totalViews: integer("total_views").default(0).notNull(),
  uniqueViewers: integer("unique_viewers").default(0).notNull(),
  avgViewDuration: integer("avg_view_duration"), // seconds
  
  // Engagement
  narrationListenRate: real("narration_listen_rate"), // % who listened to voice
  skipRate: real("skip_rate"), // % who skipped this image
  
  lastViewed: timestamp("last_viewed"),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// PWA Visitor analytics for slideshow tracking
export const visitorAnalytics = pgTable("visitor_analytics", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  projectId: varchar("project_id").references(() => projects.id).notNull(),
  museumId: varchar("museum_id").references(() => museums.id).notNull(),
  sessionId: varchar("session_id").notNull(), // Anonymous UUID from browser
  
  // Event tracking
  event: text("event").notNull(), // 'view_slide' | 'ask_question' | 'install_app' | 'session_start' | 'session_end'
  slideId: varchar("slide_id"), // For view_slide events
  questionId: varchar("question_id"), // For ask_question events
  
  // Device & context
  userAgent: text("user_agent"),
  deviceType: text("device_type"), // 'mobile' | 'tablet' | 'desktop'
  isOffline: boolean("is_offline").default(false).notNull(),
  
  // Timestamp
  timestamp: timestamp("timestamp").defaultNow().notNull(),
});

// API usage tracking for detailed cost analysis (SENSITIVE ANALYTICS - ADMIN ONLY)
export const apiUsage = pgTable("api_usage", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  museumId: varchar("museum_id").references(() => museums.id),
  projectId: varchar("project_id").references(() => projects.id),
  timestamp: timestamp("timestamp").defaultNow().notNull(),
  
  // API service
  service: text("service").notNull(), // 'openai' | 'elevenlabs' | 'google-vision' | 'heygen'
  endpoint: text("endpoint"), // Specific API endpoint called
  
  // Usage metrics
  requestCount: integer("request_count").default(1).notNull(),
  tokenCount: integer("token_count"), // For OpenAI
  characterCount: integer("character_count"), // For ElevenLabs
  imageCount: integer("image_count"), // For Google Vision/HeyGen
  
  // Costs
  cost: real("cost").notNull(), // USD
  
  // Context
  operation: text("operation"), // 'embedding' | 'chat-completion' | 'tts' | 'image-analysis' | 'avatar-generation'
  model: text("model"), // 'gpt-4' | 'text-embedding-ada-002' | 'eleven_multilingual_v2' | etc.
  
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertMuseumSchema = createInsertSchema(museums).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  isActive: true,
  projectCount: true,
  activeProjectCount: true,
}).extend({
  password: z.string().nullable().optional(), // DEPRECATED field - now nullable for backward compatibility
});

// Platform provisioning schema with admin password validation
export const provisionMuseumSchema = z.object({
  // Museum fields
  name: z.string().min(1),
  displayName: z.string().min(1),
  slug: z.string().regex(/^[a-z0-9-]+$/, 'Slug must contain only lowercase letters, numbers, and hyphens'),
  subdomain: z.string().regex(/^[a-z0-9-]+$/, 'Subdomain must contain only lowercase letters, numbers, and hyphens').optional().nullable(),
  description: z.string().optional().nullable(),
  
  // Admin user fields (optional)
  adminUsername: z.string().min(1).optional(),
  adminPassword: z.string().optional(),
}).refine(
  (data) => {
    // If adminUsername provided, adminPassword is required
    if (data.adminUsername && !data.adminPassword) {
      return false;
    }
    return true;
  },
  {
    message: 'Admin password required when adminUsername is provided',
    path: ['adminPassword'],
  }
).refine(
  (data) => {
    // If adminPassword provided, enforce strong password policy
    if (data.adminPassword) {
      if (data.adminPassword.length < 12) {
        return false;
      }
      
      const hasUppercase = /[A-Z]/.test(data.adminPassword);
      const hasLowercase = /[a-z]/.test(data.adminPassword);
      const hasNumber = /[0-9]/.test(data.adminPassword);
      const hasSpecial = /[^A-Za-z0-9]/.test(data.adminPassword);
      
      return hasUppercase && hasLowercase && hasNumber && hasSpecial;
    }
    return true;
  },
  {
    message: 'Admin password must be at least 12 characters and contain uppercase, lowercase, number, and special character',
    path: ['adminPassword'],
  }
);

export type ProvisionMuseumInput = z.infer<typeof provisionMuseumSchema>;

// User schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  failedAttempts: true,
  lockedUntil: true,
  lastLoginAt: true,
  resetToken: true,
  resetTokenExpiry: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type SelectUser = typeof users.$inferSelect;

export const insertProjectSchema = createInsertSchema(projects).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  documentCount: true,
  crawledPageCount: true,
  publishedAt: true,
});

export type InsertProject = z.infer<typeof insertProjectSchema>;
export type SelectProject = typeof projects.$inferSelect;

export const insertDocumentSchema = createInsertSchema(documents).omit({
  id: true,
  uploadedAt: true,
  processed: true,
  chunkCount: true,
});

export const insertDocumentChunkSchema = createInsertSchema(documentChunks).omit({
  id: true,
});

export const insertSearchQuerySchema = createInsertSchema(searchQueries).omit({
  id: true,
  timestamp: true,
});

export const insertCrawledPageSchema = createInsertSchema(crawledPages).omit({
  id: true,
  crawledAt: true,
}).extend({
  processed: z.boolean().optional(), // Allow setting processed status
});

export const insertSystemSettingSchema = createInsertSchema(systemSettings).omit({
  id: true,
  updatedAt: true,
});

export const insertProviderKeySchema = createInsertSchema(providerKeys).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertUnansweredQuestionSchema = createInsertSchema(unansweredQuestions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertBenchmarkRunSchema = createInsertSchema(benchmarkRuns).omit({
  id: true,
  createdAt: true,
});

export const insertTestRunSchema = createInsertSchema(testRuns).omit({
  id: true,
  createdAt: true,
});

export const insertTestResultSchema = createInsertSchema(testResults).omit({
  id: true,
});

export const insertGeneratedQuestionSchema = createInsertSchema(generatedQuestions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// New wizard table schemas
export const insertInterviewSessionSchema = createInsertSchema(interviewSessions).omit({
  id: true,
  createdAt: true,
  startTime: true,
  museumId: true,
});

export const insertInterviewResponseSchema = createInsertSchema(interviewResponses).omit({
  id: true,
  createdAt: true,
  museumId: true,
  artistId: true,
});

export const insertContentModuleSchema = createInsertSchema(contentModules).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertExportJobSchema = createInsertSchema(exportJobs).omit({
  id: true,
  createdAt: true,
});

export const insertVideoDocumentationSchema = createInsertSchema(videoDocumentation).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertVoiceProfileSchema = createInsertSchema(voiceProfiles).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertVisitorSessionSchema = createInsertSchema(visitorSessions).omit({
  id: true,
  startTime: true,
});

export const insertDocumentAnalyticsSchema = createInsertSchema(documentAnalytics).omit({
  id: true,
  updatedAt: true,
});

export const insertSystemMetricsSchema = createInsertSchema(systemMetrics).omit({
  id: true,
  timestamp: true,
});

export const insertErrorLogSchema = createInsertSchema(errorLogs).omit({
  id: true,
  timestamp: true,
});

export const insertProjectAnalyticsSchema = createInsertSchema(projectAnalytics).omit({
  id: true,
  createdAt: true,
});

export const insertQuestionPopularitySchema = createInsertSchema(questionPopularity).omit({
  id: true,
  createdAt: true,
  lastAsked: true,
});

export const insertGalleryAnalyticsSchema = createInsertSchema(galleryAnalytics).omit({
  id: true,
  updatedAt: true,
});

export const insertVisitorAnalyticsSchema = createInsertSchema(visitorAnalytics).omit({
  id: true,
  timestamp: true,
});

export const insertApiUsageSchema = createInsertSchema(apiUsage).omit({
  id: true,
  timestamp: true,
  createdAt: true,
});

export type InsertMuseum = z.infer<typeof insertMuseumSchema>;
export type Museum = typeof museums.$inferSelect;
export type InsertDocument = z.infer<typeof insertDocumentSchema>;
export type Document = typeof documents.$inferSelect;
export type InsertDocumentChunk = z.infer<typeof insertDocumentChunkSchema>;
export type DocumentChunk = typeof documentChunks.$inferSelect;
export type InsertSearchQuery = z.infer<typeof insertSearchQuerySchema>;
export type SearchQuery = typeof searchQueries.$inferSelect;
export type InsertCrawledPage = z.infer<typeof insertCrawledPageSchema>;
export type CrawledPage = typeof crawledPages.$inferSelect;
export type InsertSystemSetting = z.infer<typeof insertSystemSettingSchema>;
export type SystemSetting = typeof systemSettings.$inferSelect;
export type InsertProviderKey = z.infer<typeof insertProviderKeySchema>;
export type ProviderKey = typeof providerKeys.$inferSelect;
export type InsertUnansweredQuestion = z.infer<typeof insertUnansweredQuestionSchema>;
export type UnansweredQuestion = typeof unansweredQuestions.$inferSelect;
export type InsertBenchmarkRun = z.infer<typeof insertBenchmarkRunSchema>;
export type BenchmarkRun = typeof benchmarkRuns.$inferSelect;
export type InsertTestRun = z.infer<typeof insertTestRunSchema>;
export type TestRun = typeof testRuns.$inferSelect;
export type InsertTestResult = z.infer<typeof insertTestResultSchema>;
export type TestResult = typeof testResults.$inferSelect;
export type InsertGeneratedQuestion = z.infer<typeof insertGeneratedQuestionSchema>;
export type GeneratedQuestion = typeof generatedQuestions.$inferSelect;
export type InsertInterviewSession = z.infer<typeof insertInterviewSessionSchema>;
export type InterviewSession = typeof interviewSessions.$inferSelect;
export type InsertInterviewResponse = z.infer<typeof insertInterviewResponseSchema>;
export type InterviewResponse = typeof interviewResponses.$inferSelect;
export type InsertContentModule = z.infer<typeof insertContentModuleSchema>;
export type ContentModule = typeof contentModules.$inferSelect;
export type InsertExportJob = z.infer<typeof insertExportJobSchema>;
export type ExportJob = typeof exportJobs.$inferSelect;

export const videoExportSettingsSchema = z.object({
  voiceProfileId: z.string().optional(),
  secondsPerSlide: z.number().min(1).max(30).default(10),
  resolution: z.enum(['720p', '1080p']).default('1080p'),
  quality: z.enum(['low', 'medium', 'high']).default('high'),
});

export type VideoExportSettings = z.infer<typeof videoExportSettingsSchema>;

export type InsertVideoDocumentation = z.infer<typeof insertVideoDocumentationSchema>;
export type VideoDocumentation = typeof videoDocumentation.$inferSelect;
export type InsertVoiceProfile = z.infer<typeof insertVoiceProfileSchema>;
export type VoiceProfile = typeof voiceProfiles.$inferSelect;
export type InsertVisitorSession = z.infer<typeof insertVisitorSessionSchema>;
export type VisitorSession = typeof visitorSessions.$inferSelect;
export type InsertDocumentAnalytics = z.infer<typeof insertDocumentAnalyticsSchema>;
export type DocumentAnalytics = typeof documentAnalytics.$inferSelect;
export type InsertSystemMetrics = z.infer<typeof insertSystemMetricsSchema>;
export type SystemMetrics = typeof systemMetrics.$inferSelect;
export type InsertErrorLog = z.infer<typeof insertErrorLogSchema>;
export type ErrorLog = typeof errorLogs.$inferSelect;
export type InsertProjectAnalytics = z.infer<typeof insertProjectAnalyticsSchema>;
export type ProjectAnalytics = typeof projectAnalytics.$inferSelect;
export type InsertQuestionPopularity = z.infer<typeof insertQuestionPopularitySchema>;
export type QuestionPopularity = typeof questionPopularity.$inferSelect;
export type InsertGalleryAnalytics = z.infer<typeof insertGalleryAnalyticsSchema>;
export type GalleryAnalytics = typeof galleryAnalytics.$inferSelect;
export type InsertVisitorAnalytics = z.infer<typeof insertVisitorAnalyticsSchema>;
export type VisitorAnalytics = typeof visitorAnalytics.$inferSelect;
export type InsertApiUsage = z.infer<typeof insertApiUsageSchema>;
export type ApiUsage = typeof apiUsage.$inferSelect;

// API response types
export interface SearchResult {
  question: string;
  answer: string;
  sources: Array<{
    id: string;
    filename: string;
    chunkIndex: number;
    uploadDate: string;
    similarity: number;
    content?: string; // Chunk content for enhanced display
  }>;
  retrievalChunks?: Array<{
    content: string;
    filename: string;
    chunkIndex: number;
    similarity: number;
    documentId: string;
  }>;
  followUpQuestions?: string[];
}

export interface SystemStats {
  totalDocuments: number;
  totalChunks: number;
  queriesProcessed: number;
  memoryUsage: number;
  storageUsed: number;
  crawledPages: number;
  processedCrawledPages: number;
  vectorSearch?: {
    totalChunks: number;
    avgTokenCount: number;
  };
}

export interface UploadProgress {
  filename: string;
  size: number;
  status: 'uploading' | 'processing' | 'complete' | 'error';
  progress: number;
  message: string;
}

export interface AuthStatus {
  authenticated: boolean;
}

export interface ChunkConfiguration {
  maxChunkSize: number;
  chunkOverlap: number;
}

// Conversation sessions for slideshow preview tracking
export const conversationSessions = pgTable("conversation_sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  museumId: varchar("museum_id").references(() => museums.id).notNull(),
  projectId: varchar("project_id").references(() => projects.id).notNull(),
  sessionId: varchar("session_id").notNull(), // Browser session identifier
  
  // Question selection tracking for adaptive algorithm
  questionHistory: text("question_history").notNull().default("[]"), // JSON array of {questionId, difficulty, timestamp}
  currentDifficultyLevel: real("current_difficulty_level").default(1.0), // 1=Casual, 2=Student, 3=Informed, 4=Scholar
  
  // Conversation thread tracking
  conversationThread: text("conversation_thread").notNull().default("[]"), // JSON array of {question, answer, followUps, timestamp}
  questionCount: integer("question_count").default(0).notNull(),
  
  // Feedback tracking
  usefulAnswerCount: integer("useful_answer_count").default(0).notNull(),
  notUsefulAnswerCount: integer("not_useful_answer_count").default(0).notNull(),
  
  // Session metadata
  startedAt: timestamp("started_at").defaultNow().notNull(),
  lastActivityAt: timestamp("last_activity_at").defaultNow().notNull(),
  isActive: boolean("is_active").default(true).notNull(),
});

// Branding settings for landing page customization
export const brandingSettings = pgTable("branding_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  museumId: varchar("museum_id").references(() => museums.id), // Multi-tenant isolation (nullable for migration)
  logoUrl: text("logo_url"), // URL to uploaded logo in object storage
  backgroundColor: text("background_color").default("#ffffff"), // Hex or RGB color
  buttonColor: text("button_color").default("#000000"), // Login button color
  cardColor: text("card_color").default("#ffffff"), // Content boxes/cards background color
  moduleBackgroundColor: text("module_background_color").default("#f8f9fa"), // Content programming module cards background
  imageContainerBackground: text("image_container_background").default("#ffffff"), // Background behind images in module cards
  iconColor: text("icon_color").default("#000000"), // Icon color for module controls
  progressActiveColor: text("progress_active_color").default("#000000"), // Active/completed step color in progress bar
  progressInactiveColor: text("progress_inactive_color").default("#e5e7eb"), // Inactive/pending step color in progress bar
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Project-specific slideshow branding (overrides artist-level defaults)
export const projectBrandingSettings = pgTable("project_branding_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  projectId: varchar("project_id").references(() => projects.id).notNull().unique(), // One branding config per project
  museumId: varchar("museum_id").references(() => museums.id).notNull(), // Multi-tenant isolation
  
  // Logo configuration
  logoUrl: text("logo_url"), // Project-specific logo (overrides artist logo)
  logoPlacement: text("logo_placement").default("top-left"), // 'top-left' | 'top-center' | 'top-right'
  
  // Slideshow color scheme
  slideBackgroundColor: text("slide_background_color"), // Background behind the slide image
  infoPanelBackgroundColor: text("info_panel_background_color"), // Description/answer panel background
  accentColor: text("accent_color"), // Borders, highlights, accents
  buttonColor: text("button_color"), // Interactive buttons (zoom, navigation, etc.)
  textColor: text("text_color"), // Text color for descriptions and answers
  
  // Metadata
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Insert and select schemas for conversation sessions
export const insertConversationSessionSchema = createInsertSchema(conversationSessions).omit({ id: true, startedAt: true, lastActivityAt: true });
export type InsertConversationSession = z.infer<typeof insertConversationSessionSchema>;
export type ConversationSession = typeof conversationSessions.$inferSelect;

// Insert and select schemas for branding settings
export const insertBrandingSettingsSchema = createInsertSchema(brandingSettings).omit({ id: true, updatedAt: true, museumId: true });
export type InsertBrandingSettings = z.infer<typeof insertBrandingSettingsSchema>;
export type BrandingSettings = typeof brandingSettings.$inferSelect;

// Insert and select schemas for project branding settings
export const insertProjectBrandingSettingsSchema = createInsertSchema(projectBrandingSettings).omit({ id: true, createdAt: true, updatedAt: true, museumId: true });
export type InsertProjectBrandingSettings = z.infer<typeof insertProjectBrandingSettingsSchema>;
export type ProjectBrandingSettings = typeof projectBrandingSettings.$inferSelect;

// Effective branding settings - fully resolved project branding with artist defaults
export interface EffectiveBrandingSettings {
  // Logo configuration (project-specific or artist default)
  logoUrl: string | null;
  logoPlacement: string; // 'top-left' | 'top-center' | 'top-right'
  
  // Slideshow colors (project-specific or artist default)
  slideBackgroundColor: string; // Background behind the slide image
  infoPanelBackgroundColor: string; // Description/answer panel background
  accentColor: string; // Borders, highlights, accents
  buttonColor: string; // Interactive buttons
  textColor: string; // Text color for descriptions
  
  // Metadata
  hasProjectOverrides: boolean; // Whether project has custom branding
  overrideFields: string[]; // Which fields are overridden from artist defaults
}

// Insert and select schemas for templates
export const insertTemplateSchema = createInsertSchema(templates).omit({ id: true, createdAt: true, updatedAt: true, usageCount: true });
export type InsertTemplate = z.infer<typeof insertTemplateSchema>;
export type Template = typeof templates.$inferSelect;

// Insert and select schemas for themes
export const insertThemeSchema = createInsertSchema(themes).omit({ id: true, createdAt: true, updatedAt: true, usageCount: true });
export type InsertTheme = z.infer<typeof insertThemeSchema>;
export type Theme = typeof themes.$inferSelect;

// Design tokens structure for validation
export interface DesignTokens {
  colors: {
    primary: string;
    secondary: string;
    background: string;
    text: string;
    textMuted: string;
    border?: string;
    accent?: string;
    overlay?: string;
  };
  typography: {
    headingFont: string;
    bodyFont: string;
    headingSize: string;
    bodySize: string;
    captionSize: string;
    headingWeight?: string;
    bodyWeight?: string;
  };
  spacing: {
    unit: string;
    containerPadding: string;
    sectionGap: string;
    elementGap: string;
  };
  effects?: {
    borderRadius?: string;
    boxShadow?: string;
    transition?: string;
    backdropBlur?: string;
  };
}

// Account management schemas
export const updateProfileSchema = z.object({
  displayName: z.string().max(255).optional(),
  email: z.string().email().max(255).optional(),
  language: z.string().max(10).optional(),
  timezone: z.string().max(100).optional(),
  dateFormat: z.string().max(20).optional(),
});
export type UpdateProfile = z.infer<typeof updateProfileSchema>;

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(8, "Password must be at least 8 characters"),
});
export type ChangePassword = z.infer<typeof changePasswordSchema>;

export const notificationPreferenceSchema = z.object({
  notificationType: z.string().max(100),
  frequency: z.enum(["immediate", "daily", "weekly", "monthly", "off"]),
  emailEnabled: z.boolean().optional().default(true),
  inAppEnabled: z.boolean().optional().default(true),
});
export type NotificationPreference = z.infer<typeof notificationPreferenceSchema>;

export const updateNotificationPreferencesSchema = z.object({
  preferences: z.array(notificationPreferenceSchema),
});
export type UpdateNotificationPreferences = z.infer<typeof updateNotificationPreferencesSchema>;
