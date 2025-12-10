import { sql, relations } from "drizzle-orm";
import { 
  pgTable, 
  text, 
  varchar, 
  timestamp, 
  integer, 
  boolean, 
  jsonb,
  serial,
  pgEnum,
  index,
  uniqueIndex
} from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";

// ==================== BRANDING VALIDATION ====================

const hexColorOrEmpty = z.string()
  .transform(val => val === "" ? undefined : val)
  .pipe(z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Must be a valid hex color").optional());

export const brandingSchema = z.object({
  logoUrl: z.string().transform(val => val === "" ? undefined : val).optional(),
  logoPlacement: z.enum(["top-left", "top-center", "top-right"]).optional(),
  slideBackgroundColor: hexColorOrEmpty,
  infoPanelBackgroundColor: hexColorOrEmpty,
  accentColor: hexColorOrEmpty,
  buttonColor: hexColorOrEmpty,
  textColor: hexColorOrEmpty,
});

// ==================== ENUMS ====================

export const userRoleEnum = pgEnum("user_role", ["CURATOR", "ADMIN", "SUPER_ADMIN"]);

export const projectTypeEnum = pgEnum("project_type", [
  "exhibition-artist",
  "exhibition-multi-artist",
  "exhibition-theme",
  "collection-artist",
  "collection-multi-artist",
  "collection-theme",
  "conservation",
  "educational"
]);

export const projectStatusEnum = pgEnum("project_status", [
  "draft",
  "content_upload",
  "programming",
  "configuring",
  "ready",
  "published",
  "archived"
]);

export const targetAudienceEnum = pgEnum("target_audience", [
  "casual_visitor",
  "informed_viewer",
  "scholar"
]);

export const documentStatusEnum = pgEnum("document_status", [
  "uploading",
  "processing",
  "ready",
  "failed"
]);

export const questionStatusEnum = pgEnum("question_status", [
  "pending",
  "pending_answer",
  "answered",
  "embedded",
  "failed"
]);

export const moduleTypeEnum = pgEnum("module_type", [
  "slideshow",
  "pwa",
  "video"
]);

// ==================== CORE TABLES ====================

// Museums (Multi-tenant root)
export const museums = pgTable("museums", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  subdomain: text("subdomain").notNull().unique(),
  customDomain: text("custom_domain"),
  brandColor: text("brand_color").default("#217bef"),
  secondaryColor: text("secondary_color").default("#6b7280"),
  buttonColor: text("button_color").default("#217bef"),
  headerColor: text("header_color"),
  fontFamily: text("font_family").default("Inter"),
  logo: text("logo"),
  contactEmail: text("contact_email"),
  enabledFeatures: jsonb("enabled_features").default({
    voiceCloning: true,
    heygenAvatars: true,
    vectorSearch: true,
    webCrawling: true
  }),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
}, (table) => ({
  subdomainIdx: uniqueIndex("museums_subdomain_idx").on(table.subdomain),
  customDomainIdx: index("museums_custom_domain_idx").on(table.customDomain)
}));

// Users
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  museumId: integer("museum_id").references(() => museums.id).notNull(),
  email: text("email").notNull(),
  password: text("password").notNull(),
  firstName: text("first_name"),
  lastName: text("last_name"),
  role: userRoleEnum("role").default("CURATOR").notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  lastLoginAt: timestamp("last_login_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
}, (table) => ({
  museumEmailIdx: uniqueIndex("users_museum_email_idx").on(table.museumId, table.email),
  museumIdIdx: index("users_museum_id_idx").on(table.museumId)
}));

// Notification Preferences (1:1 with users)
export const notificationPreferences = pgTable("notification_preferences", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull().unique(),
  projectUpdates: boolean("project_updates").default(true).notNull(),
  questionGeneration: boolean("question_generation").default(true).notNull(),
  visitorActivity: boolean("visitor_activity").default(true).notNull(),
  billingAlerts: boolean("billing_alerts").default(false).notNull(),
  marketing: boolean("marketing").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
}, (table) => ({
  userIdIdx: uniqueIndex("notification_prefs_user_id_idx").on(table.userId)
}));

// User Invitations
export const inviteStatusEnum = pgEnum("invite_status", ["pending", "accepted", "expired", "revoked"]);

export const userInvitations = pgTable("user_invitations", {
  id: serial("id").primaryKey(),
  museumId: integer("museum_id").references(() => museums.id).notNull(),
  email: text("email").notNull(),
  role: userRoleEnum("role").default("CURATOR").notNull(),
  token: text("token").notNull().unique(),
  status: inviteStatusEnum("status").default("pending").notNull(),
  invitedBy: integer("invited_by").references(() => users.id).notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  acceptedAt: timestamp("accepted_at"),
  createdAt: timestamp("created_at").defaultNow().notNull()
}, (table) => ({
  museumEmailIdx: uniqueIndex("invitations_museum_email_idx").on(table.museumId, table.email),
  tokenIdx: uniqueIndex("invitations_token_idx").on(table.token)
}));

// Templates (defined before projects for FK reference)
export const templates = pgTable("templates", {
  id: serial("id").primaryKey(),
  museumId: integer("museum_id").references(() => museums.id),
  
  name: text("name").notNull(),
  description: text("description"),
  category: text("category").default("general"),
  
  htmlContent: text("html_content").notNull(),
  cssContent: text("css_content").notNull(),
  thumbnailUrl: text("thumbnail_url"),
  
  isSystemTemplate: boolean("is_system_template").default(false).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  usageCount: integer("usage_count").default(0).notNull(),
  
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
});

// Themes (defined before projects for FK reference)
export const themes = pgTable("themes", {
  id: serial("id").primaryKey(),
  museumId: integer("museum_id").references(() => museums.id),
  templateId: integer("template_id").references(() => templates.id).notNull(),
  
  name: text("name").notNull(),
  description: text("description"),
  
  tokensJson: text("tokens_json").notNull(),
  
  isSystemTheme: boolean("is_system_theme").default(false).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  usageCount: integer("usage_count").default(0).notNull(),
  
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
});

// Projects
export const projects = pgTable("projects", {
  id: serial("id").primaryKey(),
  museumId: integer("museum_id").references(() => museums.id).notNull(),
  name: text("name").notNull(),
  description: text("description"),
  type: projectTypeEnum("type").notNull(),
  status: projectStatusEnum("status").default("draft").notNull(),
  
  // Type-specific metadata
  artistName: text("artist_name"),
  artistNames: text("artist_names").array(),
  schoolName: text("school_name"),
  themeName: text("theme_name"),
  
  // Project settings
  targetAudience: targetAudienceEnum("target_audience").default("casual_visitor").notNull(),
  language: text("language").default("English").notNull(),
  
  // Dates
  startDate: timestamp("start_date"),
  endDate: timestamp("end_date"),
  
  // Branding (Step 2 of wizard)
  heroImage: text("hero_image"),
  primaryColor: text("primary_color"),
  brandingColor: text("branding_color"),
  brandingLogoUrl: text("branding_logo_url"),
  colorTheme: text("color_theme"),
  
  // Template & Theme Selection (for slideshow)
  templateId: integer("template_id").references(() => templates.id),
  themeId: integer("theme_id").references(() => themes.id),
  
  // Configuration
  chunkingStrategy: text("chunking_strategy").default("automatic"),
  chunkSize: integer("chunk_size").default(600).notNull(),
  chunkOverlap: integer("chunk_overlap").default(100).notNull(),
  retrievalCount: integer("retrieval_count").default(5).notNull(),
  voiceEnabled: boolean("voice_enabled").default(true).notNull(),
  audioResponsesEnabled: boolean("audio_responses_enabled").default(true).notNull(),
  voicePersonality: text("voice_personality").default("educational"),
  
  // Wizard settings
  owner: text("owner"),
  autoGenerateQuestions: boolean("auto_generate_questions").default(true).notNull(),
  followUpQuestionCount: integer("follow_up_question_count").default(2).notNull(),
  
  // Publishing & PWA
  isPublic: boolean("is_public").default(false).notNull(),
  publicSlug: text("public_slug"),
  publicViewCount: integer("public_view_count").default(0).notNull(),
  qrCodeUrl: text("qr_code_url"),
  lastPublicAccessAt: timestamp("last_public_access_at"),
  publishedAt: timestamp("published_at"),
  
  // Question & Answer Generation Status
  questionGenerationStatus: text("question_generation_status").default("pending"),
  questionGenerationError: text("question_generation_error"),
  answerGenerationStatus: text("answer_generation_status").default("pending"),
  answerGenerationProgress: integer("answer_generation_progress").default(0).notNull(),
  answerGenerationTotal: integer("answer_generation_total").default(0).notNull(),
  
  // Counts
  questionCount: integer("question_count").default(0),
  documentCount: integer("document_count").default(0),
  crawledPageCount: integer("crawled_page_count").default(0).notNull(),
  
  createdBy: integer("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
}, (table) => ({
  museumIdIdx: index("projects_museum_id_idx").on(table.museumId),
  statusIdx: index("projects_status_idx").on(table.status),
  typeIdx: index("projects_type_idx").on(table.type)
}));

// Documents
export const documents = pgTable("documents", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").references(() => projects.id, { onDelete: "cascade" }).notNull(),
  museumId: integer("museum_id").references(() => museums.id).notNull(),
  
  fileName: text("file_name").notNull(),
  fileType: text("file_type").notNull(),
  fileSize: integer("file_size").notNull(),
  fileUrl: text("file_url").notNull(),
  
  status: documentStatusEnum("status").default("uploading").notNull(),
  extractedText: text("extracted_text"),
  tokenCount: integer("token_count").default(0),
  
  metadata: jsonb("metadata").$type<{
    pageCount?: number;
    author?: string;
    createdDate?: string;
    dimensions?: { width: number; height: number };
  }>(),
  
  errorMessage: text("error_message"),
  uploadedBy: integer("uploaded_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  processedAt: timestamp("processed_at")
}, (table) => ({
  projectIdIdx: index("documents_project_id_idx").on(table.projectId),
  museumIdIdx: index("documents_museum_id_idx").on(table.museumId),
  statusIdx: index("documents_status_idx").on(table.status)
}));

// Project Images
export const projectImages = pgTable("project_images", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").references(() => projects.id, { onDelete: "cascade" }).notNull(),
  museumId: integer("museum_id").references(() => museums.id).notNull(),
  
  fileName: text("file_name").notNull(),
  fileType: text("file_type").notNull(),
  fileSize: integer("file_size").notNull(),
  fileUrl: text("file_url").notNull(),
  
  title: text("title"),
  description: text("description"),
  altText: text("alt_text"),
  
  category: text("category").default("general"),
  sortOrder: integer("sort_order").default(0),
  
  dimensions: jsonb("dimensions").$type<{
    width: number;
    height: number;
  }>(),
  
  // Dublin Core Metadata (with Collection Area extension)
  dublinCore: jsonb("dublin_core").$type<{
    collectionArea?: string; // Sub-collection identifier (e.g., "Impressionists")
    title?: string;
    creator?: string;
    subject?: string;
    description?: string;
    publisher?: string;
    contributor?: string;
    date?: string;
    type?: string;
    format?: string;
    identifier?: string;
    source?: string;
    language?: string;
    relation?: string;
    coverage?: string;
    rights?: string;
  }>(),
  
  uploadedBy: integer("uploaded_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull()
}, (table) => ({
  projectIdIdx: index("project_images_project_id_idx").on(table.projectId),
  museumIdIdx: index("project_images_museum_id_idx").on(table.museumId)
}));

// Web Crawls
export const webCrawls = pgTable("web_crawls", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").references(() => projects.id, { onDelete: "cascade" }).notNull(),
  museumId: integer("museum_id").references(() => museums.id).notNull(),
  
  url: text("url").notNull(),
  status: text("status").default("pending").notNull(),
  
  crawlOptions: jsonb("crawl_options").$type<{
    followLinks?: boolean;
    extractImages?: boolean;
    maxDepth?: number;
  }>(),
  
  extractedContent: text("extracted_content"),
  tokenCount: integer("token_count").default(0),
  
  errorMessage: text("error_message"),
  createdBy: integer("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  completedAt: timestamp("completed_at")
}, (table) => ({
  projectIdIdx: index("web_crawls_project_id_idx").on(table.projectId),
  museumIdIdx: index("web_crawls_museum_id_idx").on(table.museumId)
}));

// Interview Sessions
export const interviewSessions = pgTable("interview_sessions", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").references(() => projects.id, { onDelete: "cascade" }).notNull(),
  museumId: integer("museum_id").references(() => museums.id).notNull(),
  
  title: text("title"),
  transcript: jsonb("transcript").$type<Array<{
    role: "assistant" | "user";
    content: string;
    timestamp: string;
  }>>(),
  
  audioUrl: text("audio_url"),
  status: text("status").default("active").notNull(),
  
  createdBy: integer("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  completedAt: timestamp("completed_at")
}, (table) => ({
  projectIdIdx: index("interview_sessions_project_id_idx").on(table.projectId),
  museumIdIdx: index("interview_sessions_museum_id_idx").on(table.museumId)
}));

// Generated Questions
export const generatedQuestions = pgTable("generated_questions", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").references(() => projects.id, { onDelete: "cascade" }).notNull(),
  museumId: integer("museum_id").references(() => museums.id).notNull(),
  
  question: text("question").notNull(),
  answer: text("answer"),
  targetAudience: targetAudienceEnum("target_audience").notNull(),
  
  status: questionStatusEnum("status").default("pending").notNull(),
  source: text("source").notNull(), // 'prompt_generated', 'document', 'interview', 'web_crawl'
  sourceId: integer("source_id"),
  
  // RAG metadata
  embeddingId: text("embedding_id"), // Pinecone vector ID
  contextSnippets: text("context_snippets").array(),
  confidenceScore: integer("confidence_score"), // 0-100
  
  // Adaptive progression metadata
  tierWeight: integer("tier_weight").default(50), // 0-100 weight for selection algorithm
  relatedQuestionIds: integer("related_question_ids").array(), // IDs of related questions
  engagementScore: integer("engagement_score").default(0), // Tracks how engaging this question is
  
  isApproved: boolean("is_approved").default(false),
  approvedBy: integer("approved_by").references(() => users.id),
  approvedAt: timestamp("approved_at"),
  
  createdAt: timestamp("created_at").defaultNow().notNull(),
  answeredAt: timestamp("answered_at"),
  embeddedAt: timestamp("embedded_at")
}, (table) => ({
  projectIdIdx: index("generated_questions_project_id_idx").on(table.projectId),
  museumIdIdx: index("generated_questions_museum_id_idx").on(table.museumId),
  statusIdx: index("generated_questions_status_idx").on(table.status),
  embeddingIdIdx: index("generated_questions_embedding_id_idx").on(table.embeddingId)
}));

// Visitor Sessions - tracks anonymous visitor interactions for adaptive question progression
export const visitorSessions = pgTable("visitor_sessions", {
  id: serial("id").primaryKey(),
  sessionToken: text("session_token").notNull().unique(), // Anonymous session identifier
  projectId: integer("project_id").references(() => projects.id, { onDelete: "cascade" }).notNull(),
  museumId: integer("museum_id").references(() => museums.id).notNull(),
  
  // Progression state
  currentTier: targetAudienceEnum("current_tier").default("casual_visitor").notNull(),
  proficiencyScore: integer("proficiency_score").default(0), // 0-100, determines tier escalation
  questionsViewed: integer("questions_viewed").default(0),
  questionsAnswered: integer("questions_answered").default(0),
  
  // Session metadata
  userAgent: text("user_agent"),
  ipHash: text("ip_hash"), // Hashed IP for analytics, not tracking
  
  startedAt: timestamp("started_at").defaultNow().notNull(),
  lastActiveAt: timestamp("last_active_at").defaultNow().notNull(),
  endedAt: timestamp("ended_at")
}, (table) => ({
  sessionTokenIdx: index("visitor_sessions_token_idx").on(table.sessionToken),
  projectIdIdx: index("visitor_sessions_project_id_idx").on(table.projectId),
  museumIdIdx: index("visitor_sessions_museum_id_idx").on(table.museumId)
}));

// Question Events - logs visitor interactions for analytics and progression
export const questionEventTypeEnum = pgEnum("question_event_type", [
  "question_shown",
  "question_selected", 
  "answer_viewed",
  "followup_clicked",
  "satisfaction_positive",
  "satisfaction_negative"
]);

export const questionEvents = pgTable("question_events", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id").references(() => visitorSessions.id, { onDelete: "cascade" }).notNull(),
  questionId: integer("question_id").references(() => generatedQuestions.id, { onDelete: "cascade" }).notNull(),
  projectId: integer("project_id").references(() => projects.id, { onDelete: "cascade" }).notNull(),
  museumId: integer("museum_id").references(() => museums.id).notNull(),
  
  eventType: questionEventTypeEnum("event_type").notNull(),
  
  // Context for the event
  tierAtEvent: targetAudienceEnum("tier_at_event"), // What tier the visitor was at
  proficiencyAtEvent: integer("proficiency_at_event"), // Proficiency score when event occurred
  
  // Timing
  timeSpentMs: integer("time_spent_ms"), // How long user engaged with question/answer
  
  createdAt: timestamp("created_at").defaultNow().notNull()
}, (table) => ({
  sessionIdIdx: index("question_events_session_id_idx").on(table.sessionId),
  questionIdIdx: index("question_events_question_id_idx").on(table.questionId),
  projectIdIdx: index("question_events_project_id_idx").on(table.projectId),
  eventTypeIdx: index("question_events_event_type_idx").on(table.eventType)
}));

// Content Modules (Image Gallery for Programming Page)
export const contentModules = pgTable("content_modules", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").references(() => projects.id, { onDelete: "cascade" }).notNull(),
  museumId: integer("museum_id").references(() => museums.id).notNull(),
  
  imageUrl: text("image_url"),
  imageCaption: text("image_caption"),
  contentText: text("content_text"),
  contentMethod: text("content_method").default("text-entry"),
  audioTranscript: text("audio_transcript"),
  order: integer("order").default(0).notNull(),
  moduleType: text("module_type").default("image-text"),
  
  // Google Cloud Vision AI Analysis
  imageAnalysis: text("image_analysis"),
  copyrightInfo: text("copyright_info"),
  hasPermission: boolean("has_permission").default(false).notNull(),
  
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
}, (table) => ({
  projectIdIdx: index("content_modules_project_id_idx").on(table.projectId),
  museumIdIdx: index("content_modules_museum_id_idx").on(table.museumId)
}));

// Interview Responses
export const interviewResponses = pgTable("interview_responses", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id").references(() => interviewSessions.id, { onDelete: "cascade" }).notNull(),
  questionId: integer("question_id").references(() => generatedQuestions.id),
  museumId: integer("museum_id").references(() => museums.id).notNull(),
  
  question: text("question").notNull(),
  answer: text("answer").notNull(),
  transcription: text("transcription"),
  audioUrl: text("audio_url"),
  responseMethod: text("response_method").notNull().default("text"),
  duration: integer("duration"),
  order: integer("order").default(0).notNull(),
  isFollowUp: boolean("is_follow_up").default(false).notNull(),
  parentResponseId: integer("parent_response_id"),
  responseAnalysis: text("response_analysis"),
  
  createdAt: timestamp("created_at").defaultNow().notNull()
}, (table) => ({
  sessionIdIdx: index("interview_responses_session_id_idx").on(table.sessionId),
  museumIdIdx: index("interview_responses_museum_id_idx").on(table.museumId)
}));

// Voice Profiles (ElevenLabs Integration)
export const voiceProfiles = pgTable("voice_profiles", {
  id: serial("id").primaryKey(),
  museumId: integer("museum_id").references(() => museums.id).notNull(),
  
  name: text("name").notNull(),
  description: text("description"),
  
  // Voice sample files
  audioFileUrl: text("audio_file_url"),
  audioFileName: text("audio_file_name"),
  audioFileSize: integer("audio_file_size"),
  audioDuration: integer("audio_duration"),
  
  // ElevenLabs integration
  elevenLabsVoiceId: text("eleven_labs_voice_id"),
  cloningStatus: text("cloning_status").notNull().default("pending"),
  cloningError: text("cloning_error"),
  
  // Voice settings (0-1 range)
  stability: text("stability").default("0.5"),
  similarityBoost: text("similarity_boost").default("0.75"),
  style: text("style").default("0"),
  speed: text("speed").default("1.0"),
  useSpeakerBoost: boolean("use_speaker_boost").default(true),
  
  // Voice quality metadata
  sampleRate: integer("sample_rate"),
  sampleQuality: text("sample_quality"),
  
  // Usage settings
  isDefault: boolean("is_default").default(false).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  usageCount: integer("usage_count").default(0).notNull(),
  lastUsedAt: timestamp("last_used_at"),
  
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
}, (table) => ({
  museumIdIdx: index("voice_profiles_museum_id_idx").on(table.museumId)
}));

// HeyGen Avatars
export const avatarSourceTypeEnum = pgEnum("avatar_source_type", ["image", "video"]);
export const avatarStatusEnum = pgEnum("avatar_status", ["pending", "processing", "ready", "failed"]);

export const heygenAvatars = pgTable("heygen_avatars", {
  id: serial("id").primaryKey(),
  museumId: integer("museum_id").references(() => museums.id).notNull(),
  projectId: integer("project_id").references(() => projects.id, { onDelete: "set null" }),
  
  name: text("name").notNull(),
  description: text("description"),
  
  // Source file
  sourceType: avatarSourceTypeEnum("source_type").notNull(),
  sourceUrl: text("source_url"),
  sourceFileName: text("source_file_name"),
  sourceFileSize: integer("source_file_size"),
  
  // HeyGen integration
  heygenAvatarId: text("heygen_avatar_id"),
  status: avatarStatusEnum("status").default("pending").notNull(),
  lastError: text("last_error"),
  
  // Associated voice profile
  voiceProfileId: integer("voice_profile_id").references(() => voiceProfiles.id, { onDelete: "set null" }),
  
  // Settings
  aspectRatio: text("aspect_ratio").default("16:9"),
  backgroundUrl: text("background_url"),
  
  // Usage tracking
  isDefault: boolean("is_default").default(false).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  usageCount: integer("usage_count").default(0).notNull(),
  lastUsedAt: timestamp("last_used_at"),
  
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
}, (table) => ({
  museumIdIdx: index("heygen_avatars_museum_id_idx").on(table.museumId),
  projectIdIdx: index("heygen_avatars_project_id_idx").on(table.projectId),
  statusIdx: index("heygen_avatars_status_idx").on(table.status)
}));

// Avatar Preview Videos (short test clips)
export const previewGenerationTypeEnum = pgEnum("preview_generation_type", ["tts_sample", "qa_answer", "ad_hoc"]);
export const previewStatusEnum = pgEnum("preview_status", ["queued", "processing", "ready", "failed"]);

export const avatarPreviews = pgTable("avatar_previews", {
  id: serial("id").primaryKey(),
  avatarId: integer("avatar_id").references(() => heygenAvatars.id, { onDelete: "cascade" }).notNull(),
  voiceProfileId: integer("voice_profile_id").references(() => voiceProfiles.id, { onDelete: "set null" }),
  museumId: integer("museum_id").references(() => museums.id).notNull(),
  
  textPrompt: text("text_prompt").notNull(),
  mediaUrl: text("media_url"),
  thumbnailUrl: text("thumbnail_url"),
  duration: integer("duration"), // seconds
  
  status: previewStatusEnum("status").default("queued").notNull(),
  generationType: previewGenerationTypeEnum("generation_type").default("tts_sample").notNull(),
  
  // Job tracking
  heygenJobId: text("heygen_job_id"),
  errorMessage: text("error_message"),
  
  createdAt: timestamp("created_at").defaultNow().notNull(),
  completedAt: timestamp("completed_at")
}, (table) => ({
  avatarIdIdx: index("avatar_previews_avatar_id_idx").on(table.avatarId),
  museumIdIdx: index("avatar_previews_museum_id_idx").on(table.museumId),
  statusIdx: index("avatar_previews_status_idx").on(table.status)
}));

// Generated Avatar Videos (Q&A answer videos)
export const avatarVideoStatusEnum = pgEnum("avatar_video_status", ["queued", "processing", "ready", "failed"]);

export const avatarVideos = pgTable("avatar_videos", {
  id: serial("id").primaryKey(),
  avatarId: integer("avatar_id").references(() => heygenAvatars.id, { onDelete: "cascade" }).notNull(),
  projectId: integer("project_id").references(() => projects.id, { onDelete: "cascade" }),
  museumId: integer("museum_id").references(() => museums.id).notNull(),
  
  // Source content
  generatedQuestionId: integer("generated_question_id").references(() => generatedQuestions.id, { onDelete: "set null" }),
  adHocQuestionText: text("ad_hoc_question_text"),
  answerText: text("answer_text").notNull(),
  
  // Voice settings (override avatar default if specified)
  voiceProfileId: integer("voice_profile_id").references(() => voiceProfiles.id, { onDelete: "set null" }),
  
  // Generated video
  mediaUrl: text("media_url"),
  thumbnailUrl: text("thumbnail_url"),
  duration: integer("duration"), // seconds
  transcript: text("transcript"),
  
  status: avatarVideoStatusEnum("status").default("queued").notNull(),
  
  // HeyGen tracking
  heygenJobId: text("heygen_job_id"),
  heygenVideoId: text("heygen_video_id"),
  errorMessage: text("error_message"),
  
  // Template/embed support
  templateId: integer("template_id").references(() => templates.id, { onDelete: "set null" }),
  embedCode: text("embed_code"),
  
  createdAt: timestamp("created_at").defaultNow().notNull(),
  completedAt: timestamp("completed_at")
}, (table) => ({
  avatarIdIdx: index("avatar_videos_avatar_id_idx").on(table.avatarId),
  projectIdIdx: index("avatar_videos_project_id_idx").on(table.projectId),
  museumIdIdx: index("avatar_videos_museum_id_idx").on(table.museumId),
  questionIdIdx: index("avatar_videos_question_id_idx").on(table.generatedQuestionId),
  statusIdx: index("avatar_videos_status_idx").on(table.status)
}));

// Streaming Sessions (for HeyGen Interactive Avatar API)
export const streamingSessionStatusEnum = pgEnum("streaming_session_status", ["active", "expired", "closed"]);

export const streamingSessions = pgTable("streaming_sessions", {
  id: serial("id").primaryKey(),
  avatarId: integer("avatar_id").references(() => heygenAvatars.id, { onDelete: "cascade" }).notNull(),
  museumId: integer("museum_id").references(() => museums.id).notNull(),
  projectId: integer("project_id").references(() => projects.id, { onDelete: "set null" }),
  
  // HeyGen session details
  sessionToken: text("session_token").notNull(),
  heygenSessionId: text("heygen_session_id"),
  streamingUrl: text("streaming_url"),
  
  // Voice settings for the session
  voiceProfileId: integer("voice_profile_id").references(() => voiceProfiles.id, { onDelete: "set null" }),
  
  status: streamingSessionStatusEnum("status").default("active").notNull(),
  
  // Session lifecycle
  expiresAt: timestamp("expires_at").notNull(),
  lastPingAt: timestamp("last_ping_at"),
  closedAt: timestamp("closed_at"),
  
  // Context for ad-hoc questions
  contextData: jsonb("context_data").$type<{
    projectName?: string;
    allowedTopics?: string[];
    maxDuration?: number;
  }>(),
  
  createdAt: timestamp("created_at").defaultNow().notNull()
}, (table) => ({
  avatarIdIdx: index("streaming_sessions_avatar_id_idx").on(table.avatarId),
  museumIdIdx: index("streaming_sessions_museum_id_idx").on(table.museumId),
  statusIdx: index("streaming_sessions_status_idx").on(table.status),
  sessionTokenIdx: index("streaming_sessions_token_idx").on(table.sessionToken)
}));

// Avatar Projects Join Table (allows avatars to use content from multiple projects)
export const avatarProjects = pgTable("avatar_projects", {
  id: serial("id").primaryKey(),
  avatarId: integer("avatar_id").references(() => heygenAvatars.id, { onDelete: "cascade" }).notNull(),
  projectId: integer("project_id").references(() => projects.id, { onDelete: "cascade" }).notNull(),
  museumId: integer("museum_id").references(() => museums.id).notNull(),
  
  // Whether to include Q&A from this project
  includeQuestions: boolean("include_questions").default(true).notNull(),
  
  createdAt: timestamp("created_at").defaultNow().notNull()
}, (table) => ({
  avatarIdIdx: index("avatar_projects_avatar_id_idx").on(table.avatarId),
  projectIdIdx: index("avatar_projects_project_id_idx").on(table.projectId),
  museumIdIdx: index("avatar_projects_museum_id_idx").on(table.museumId),
  uniqueIdx: index("avatar_projects_unique_idx").on(table.avatarId, table.projectId)
}));

// MP4 Video Projects (Timeline-based video editor)
export const mp4ProjectStatusEnum = pgEnum("mp4_project_status", [
  "draft",
  "generating_audio",
  "generating_video",
  "ready",
  "failed"
]);

export const mp4Projects = pgTable("mp4_projects", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").references(() => projects.id, { onDelete: "cascade" }).notNull(),
  museumId: integer("museum_id").references(() => museums.id).notNull(),
  
  name: text("name").notNull(),
  description: text("description"),
  
  // Voice settings
  voiceProfileId: integer("voice_profile_id").references(() => voiceProfiles.id, { onDelete: "set null" }),
  
  // Video settings
  aspectRatio: text("aspect_ratio").default("16:9").notNull(),
  transitionStyle: text("transition_style").default("fade"),
  transitionDuration: integer("transition_duration").default(500), // milliseconds
  
  // Generated output
  status: mp4ProjectStatusEnum("status").default("draft").notNull(),
  outputUrl: text("output_url"),
  thumbnailUrl: text("thumbnail_url"),
  totalDuration: integer("total_duration"), // milliseconds
  fileSize: integer("file_size"), // bytes
  
  // Generation metadata
  errorMessage: text("error_message"),
  generationProgress: integer("generation_progress").default(0),
  
  createdBy: integer("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  generatedAt: timestamp("generated_at")
}, (table) => ({
  projectIdIdx: index("mp4_projects_project_id_idx").on(table.projectId),
  museumIdIdx: index("mp4_projects_museum_id_idx").on(table.museumId),
  statusIdx: index("mp4_projects_status_idx").on(table.status)
}));

// MP4 Segments (Individual slides with narrative)
export const mp4Segments = pgTable("mp4_segments", {
  id: serial("id").primaryKey(),
  mp4ProjectId: integer("mp4_project_id").references(() => mp4Projects.id, { onDelete: "cascade" }).notNull(),
  projectImageId: integer("project_image_id").references(() => projectImages.id, { onDelete: "cascade" }).notNull(),
  museumId: integer("museum_id").references(() => museums.id).notNull(),
  
  // Ordering
  sortOrder: integer("sort_order").default(0).notNull(),
  
  // Narrative content
  narrativeText: text("narrative_text"),
  
  // Generated audio
  audioUrl: text("audio_url"),
  audioDuration: integer("audio_duration"), // milliseconds
  audioGeneratedAt: timestamp("audio_generated_at"),
  
  // Timing (auto-calculated from narrative length or audio duration)
  duration: integer("duration").default(5000).notNull(), // milliseconds, default 5 seconds
  
  // Ken Burns effect settings
  animationSettings: jsonb("animation_settings").$type<{
    zoomStart?: number;
    zoomEnd?: number;
    panX?: number;
    panY?: number;
    effect?: "none" | "zoom-in" | "zoom-out" | "pan-left" | "pan-right";
  }>(),
  
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
}, (table) => ({
  mp4ProjectIdIdx: index("mp4_segments_mp4_project_id_idx").on(table.mp4ProjectId),
  projectImageIdIdx: index("mp4_segments_project_image_id_idx").on(table.projectImageId),
  sortOrderIdx: index("mp4_segments_sort_order_idx").on(table.mp4ProjectId, table.sortOrder)
}));

// Mobile App status enum
export const mobileAppStatusEnum = pgEnum("mobile_app_status", ["draft", "published"]);

// Mobile App Projects (PWA-style apps for visitors)
export const mobileAppProjects = pgTable("mobile_app_projects", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").references(() => projects.id, { onDelete: "cascade" }).notNull(),
  museumId: integer("museum_id").references(() => museums.id).notNull(),
  
  name: text("name").notNull(),
  description: text("description"),
  
  // Splash screen settings
  splashTitle: text("splash_title"),
  splashSubtitle: text("splash_subtitle"),
  splashBackgroundColor: text("splash_background_color").default("#1a1a2e"),
  splashTextColor: text("splash_text_color").default("#ffffff"),
  splashLogoUrl: text("splash_logo_url"),
  
  // Voice settings for audio playback
  voiceProfileId: integer("voice_profile_id").references(() => voiceProfiles.id, { onDelete: "set null" }),
  
  // QR code and access
  accessToken: text("access_token").notNull(),
  qrCodeUrl: text("qr_code_url"),
  
  // App settings
  enableQuestions: boolean("enable_questions").default(true),
  enableAudioPlayback: boolean("enable_audio_playback").default(true),
  
  // Status
  status: mobileAppStatusEnum("status").default("draft").notNull(),
  publishedUrl: text("published_url"),
  
  createdBy: integer("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  publishedAt: timestamp("published_at")
}, (table) => ({
  projectIdIdx: index("mobile_app_projects_project_id_idx").on(table.projectId),
  museumIdIdx: index("mobile_app_projects_museum_id_idx").on(table.museumId),
  accessTokenIdx: index("mobile_app_projects_access_token_idx").on(table.accessToken)
}));

// Mobile App Slides (Individual slides with narrative for swiping)
export const mobileAppSlides = pgTable("mobile_app_slides", {
  id: serial("id").primaryKey(),
  mobileAppProjectId: integer("mobile_app_project_id").references(() => mobileAppProjects.id, { onDelete: "cascade" }).notNull(),
  projectImageId: integer("project_image_id").references(() => projectImages.id, { onDelete: "cascade" }).notNull(),
  museumId: integer("museum_id").references(() => museums.id).notNull(),
  
  // Ordering
  sortOrder: integer("sort_order").default(0).notNull(),
  
  // Narrative content
  narrativeText: text("narrative_text"),
  
  // Generated audio
  audioUrl: text("audio_url"),
  audioDuration: integer("audio_duration"), // milliseconds
  audioGeneratedAt: timestamp("audio_generated_at"),
  
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
}, (table) => ({
  mobileAppProjectIdIdx: index("mobile_app_slides_mobile_app_project_id_idx").on(table.mobileAppProjectId),
  projectImageIdIdx: index("mobile_app_slides_project_image_id_idx").on(table.projectImageId),
  sortOrderIdx: index("mobile_app_slides_sort_order_idx").on(table.mobileAppProjectId, table.sortOrder)
}));

// Interview status enum
export const interviewStatusEnum = pgEnum("interview_status", ["recording", "transcribing", "completed", "failed"]);

// Interview Recordings (Video/audio recordings for expert interviews)
export const interviewRecordings = pgTable("interview_recordings", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").references(() => projects.id, { onDelete: "cascade" }).notNull(),
  museumId: integer("museum_id").references(() => museums.id).notNull(),
  
  // Recording metadata
  title: text("title").notNull(),
  description: text("description"),
  intervieweeName: text("interviewee_name"),
  intervieweeRole: text("interviewee_role"),
  
  // Recording file info
  recordingUrl: text("recording_url"),
  recordingType: text("recording_type").default("video"), // video or audio
  recordingDuration: integer("recording_duration"), // milliseconds
  fileSize: integer("file_size"), // bytes
  
  // Transcript
  transcript: text("transcript"),
  transcriptGeneratedAt: timestamp("transcript_generated_at"),
  
  // Extracted content for Q&A generation
  extractedContent: text("extracted_content"),
  extractedAt: timestamp("extracted_at"),
  
  // Status tracking
  status: interviewStatusEnum("status").default("recording").notNull(),
  errorMessage: text("error_message"),
  
  createdBy: integer("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
}, (table) => ({
  projectIdIdx: index("interview_recordings_project_id_idx").on(table.projectId),
  museumIdIdx: index("interview_recordings_museum_id_idx").on(table.museumId),
  statusIdx: index("interview_recordings_status_idx").on(table.status)
}));

// Collection status enum
export const collectionStatusEnum = pgEnum("collection_status", ["draft", "published"]);

// Collection Projects (Multiple collections per project)
export const collectionProjects = pgTable("collection_projects", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").references(() => projects.id, { onDelete: "cascade" }).notNull(),
  museumId: integer("museum_id").references(() => museums.id).notNull(),
  
  name: text("name").notNull(),
  description: text("description"),
  
  // Display settings
  defaultGridLayout: text("default_grid_layout").default("3x3"), // 1, 2x2, 3x3, 4x4, 5x5
  showMetadataByDefault: boolean("show_metadata_by_default").default(false),
  
  // Public access
  accessToken: text("access_token").notNull(),
  
  // Status
  status: collectionStatusEnum("status").default("draft").notNull(),
  publishedUrl: text("published_url"),
  
  createdBy: integer("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  publishedAt: timestamp("published_at")
}, (table) => ({
  projectIdIdx: index("collection_projects_project_id_idx").on(table.projectId),
  museumIdIdx: index("collection_projects_museum_id_idx").on(table.museumId),
  accessTokenIdx: index("collection_projects_access_token_idx").on(table.accessToken)
}));

// Collection Sub-Collections (Sub-areas within a collection)
export const collectionSubCollections = pgTable("collection_sub_collections", {
  id: serial("id").primaryKey(),
  collectionProjectId: integer("collection_project_id").references(() => collectionProjects.id, { onDelete: "cascade" }).notNull(),
  museumId: integer("museum_id").references(() => museums.id).notNull(),
  
  name: text("name").notNull(), // e.g., "Impressionists"
  description: text("description"),
  
  // The Collection Area value that links images to this sub-collection
  collectionArea: text("collection_area").notNull(),
  
  // Display order
  sortOrder: integer("sort_order").default(0).notNull(),
  
  // Optional cover image
  coverImageUrl: text("cover_image_url"),
  
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
}, (table) => ({
  collectionProjectIdIdx: index("collection_sub_collections_collection_project_id_idx").on(table.collectionProjectId),
  museumIdIdx: index("collection_sub_collections_museum_id_idx").on(table.museumId),
  sortOrderIdx: index("collection_sub_collections_sort_order_idx").on(table.collectionProjectId, table.sortOrder)
}));

// Collection Images (Images added to a collection with their Dublin Core metadata)
export const collectionImages = pgTable("collection_images", {
  id: serial("id").primaryKey(),
  collectionProjectId: integer("collection_project_id").references(() => collectionProjects.id, { onDelete: "cascade" }).notNull(),
  subCollectionId: integer("sub_collection_id").references(() => collectionSubCollections.id, { onDelete: "set null" }),
  museumId: integer("museum_id").references(() => museums.id).notNull(),
  
  // Image file info
  fileName: text("file_name").notNull(),
  fileType: text("file_type").notNull(),
  fileSize: integer("file_size").notNull(),
  fileUrl: text("file_url").notNull(),
  
  // Display order within sub-collection
  sortOrder: integer("sort_order").default(0).notNull(),
  
  // Full Dublin Core metadata for this collection item
  dublinCore: jsonb("dublin_core").$type<{
    collectionArea?: string;
    title?: string;
    creator?: string;
    subject?: string;
    description?: string;
    publisher?: string;
    contributor?: string;
    date?: string;
    type?: string;
    format?: string;
    identifier?: string;
    source?: string;
    language?: string;
    relation?: string;
    coverage?: string;
    rights?: string;
  }>(),
  
  uploadedBy: integer("uploaded_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
}, (table) => ({
  collectionProjectIdIdx: index("collection_images_collection_project_id_idx").on(table.collectionProjectId),
  subCollectionIdIdx: index("collection_images_sub_collection_id_idx").on(table.subCollectionId),
  museumIdIdx: index("collection_images_museum_id_idx").on(table.museumId),
  sortOrderIdx: index("collection_images_sort_order_idx").on(table.collectionProjectId, table.sortOrder)
}));

// Export Jobs (Distribution Page)
export const exportJobs = pgTable("export_jobs", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").references(() => projects.id, { onDelete: "cascade" }).notNull(),
  museumId: integer("museum_id").references(() => museums.id).notNull(),
  
  exportType: text("export_type").notNull(),
  status: text("status").notNull().default("queued"),
  outputUrl: text("output_url"),
  embedCode: text("embed_code"),
  errorMessage: text("error_message"),
  progress: integer("progress").default(0).notNull(),
  
  // MP4 video export fields
  audioUrl: text("audio_url"),
  videoSettings: text("video_settings"),
  
  createdAt: timestamp("created_at").defaultNow().notNull(),
  completedAt: timestamp("completed_at"),
  expiresAt: timestamp("expires_at")
}, (table) => ({
  projectIdIdx: index("export_jobs_project_id_idx").on(table.projectId),
  museumIdIdx: index("export_jobs_museum_id_idx").on(table.museumId),
  statusIdx: index("export_jobs_status_idx").on(table.status)
}));

// Modules (Slideshow, PWA, Video)
export const modules = pgTable("modules", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").references(() => projects.id, { onDelete: "cascade" }).notNull(),
  museumId: integer("museum_id").references(() => museums.id).notNull(),
  
  type: moduleTypeEnum("type").notNull(),
  templateId: integer("template_id").references(() => templates.id),
  
  branding: jsonb("branding").$type<{
    primaryColor?: string;
    secondaryColor?: string;
    logo?: string;
    fontFamily?: string;
  }>(),
  
  configuration: jsonb("configuration").$type<{
    aspectRatio?: string;
    transitionStyle?: string;
    avatarId?: string;
    voiceId?: string;
  }>(),
  
  status: text("status").default("draft").notNull(),
  publishedUrl: text("published_url"),
  embedCode: text("embed_code"),
  
  createdBy: integer("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  publishedAt: timestamp("published_at")
}, (table) => ({
  projectIdIdx: index("modules_project_id_idx").on(table.projectId),
  museumIdIdx: index("modules_museum_id_idx").on(table.museumId),
  typeIdx: index("modules_type_idx").on(table.type)
}));

// Video Generation Jobs (HeyGen integration)
export const videoGenerationJobs = pgTable("video_generation_jobs", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").references(() => projects.id, { onDelete: "cascade" }).notNull(),
  museumId: integer("museum_id").references(() => museums.id).notNull(),
  questionId: integer("question_id").references(() => generatedQuestions.id),
  
  status: text("status").default("pending").notNull(),
  heygenVideoId: text("heygen_video_id"),
  youtubeVideoId: text("youtube_video_id"),
  videoUrl: text("video_url"),
  
  avatarConfig: jsonb("avatar_config").$type<{
    avatarId: string;
    voiceId: string;
    emotion?: string;
    quality?: string;
  }>(),
  
  cost: integer("cost"), // in cents
  errorMessage: text("error_message"),
  
  createdAt: timestamp("created_at").defaultNow().notNull(),
  generatedAt: timestamp("generated_at"),
  uploadedAt: timestamp("uploaded_at")
}, (table) => ({
  projectIdIdx: index("video_jobs_project_id_idx").on(table.projectId),
  statusIdx: index("video_jobs_status_idx").on(table.status)
}));

// Analytics - Query Logs
export const queryLogs = pgTable("query_logs", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").references(() => projects.id, { onDelete: "cascade" }).notNull(),
  museumId: integer("museum_id").references(() => museums.id).notNull(),
  
  query: text("query").notNull(),
  answer: text("answer"),
  wasAnswered: boolean("was_answered").default(true).notNull(),
  
  responseTime: integer("response_time"), // milliseconds
  tokensUsed: integer("tokens_used"),
  cost: integer("cost"), // in cents
  
  // RAG metadata
  retrievedChunks: integer("retrieved_chunks"),
  confidenceScore: integer("confidence_score"),
  
  userAgent: text("user_agent"),
  ipAddress: text("ip_address"),
  sessionId: text("session_id"),
  
  createdAt: timestamp("created_at").defaultNow().notNull()
}, (table) => ({
  projectIdIdx: index("query_logs_project_id_idx").on(table.projectId),
  museumIdIdx: index("query_logs_museum_id_idx").on(table.museumId),
  wasAnsweredIdx: index("query_logs_was_answered_idx").on(table.wasAnswered),
  createdAtIdx: index("query_logs_created_at_idx").on(table.createdAt)
}));

// Analytics - Engagement Metrics
export const engagementMetrics = pgTable("engagement_metrics", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").references(() => projects.id, { onDelete: "cascade" }).notNull(),
  museumId: integer("museum_id").references(() => museums.id).notNull(),
  
  date: timestamp("date").notNull(),
  
  totalQueries: integer("total_queries").default(0).notNull(),
  uniqueUsers: integer("unique_users").default(0).notNull(),
  avgSessionDuration: integer("avg_session_duration").default(0).notNull(), // seconds
  
  totalCost: integer("total_cost").default(0).notNull(), // cents
  tokensUsed: integer("tokens_used").default(0).notNull(),
  
  createdAt: timestamp("created_at").defaultNow().notNull()
}, (table) => ({
  projectDateIdx: uniqueIndex("engagement_metrics_project_date_idx").on(table.projectId, table.date),
  museumDateIdx: index("engagement_metrics_museum_date_idx").on(table.museumId, table.date)
}));

// Background Jobs
export const backgroundJobs = pgTable("background_jobs", {
  id: serial("id").primaryKey(),
  museumId: integer("museum_id").references(() => museums.id).notNull(),
  
  jobType: text("job_type").notNull(), // 'generate_questions', 'process_document', 'generate_embeddings', etc.
  entityType: text("entity_type"), // 'project', 'document', 'question'
  entityId: integer("entity_id"),
  
  status: text("status").default("queued").notNull(),
  progress: integer("progress").default(0).notNull(), // 0-100
  
  payload: jsonb("payload"),
  result: jsonb("result"),
  errorMessage: text("error_message"),
  
  attempts: integer("attempts").default(0).notNull(),
  maxAttempts: integer("max_attempts").default(3).notNull(),
  
  createdAt: timestamp("created_at").defaultNow().notNull(),
  startedAt: timestamp("started_at"),
  completedAt: timestamp("completed_at")
}, (table) => ({
  museumIdIdx: index("background_jobs_museum_id_idx").on(table.museumId),
  statusIdx: index("background_jobs_status_idx").on(table.status),
  entityIdx: index("background_jobs_entity_idx").on(table.entityType, table.entityId)
}));

// ==================== STRIPE BILLING ====================

// Subscription status enum
export const subscriptionStatusEnum = pgEnum("subscription_status", [
  "trialing",
  "active",
  "past_due",
  "canceled",
  "unpaid"
]);

// Museum Subscriptions - Stores Stripe subscription details per museum
export const museumSubscriptions = pgTable("museum_subscriptions", {
  id: serial("id").primaryKey(),
  museumId: integer("museum_id").references(() => museums.id).notNull().unique(),
  
  // Stripe IDs
  stripeCustomerId: varchar("stripe_customer_id", { length: 255 }).notNull().unique(),
  stripeSubscriptionId: varchar("stripe_subscription_id", { length: 255 }).unique(),
  
  // Subscription details
  status: subscriptionStatusEnum("status").default("trialing").notNull(),
  planTier: varchar("plan_tier", { length: 50 }).default("starter").notNull(), // starter, pro, enterprise
  
  // Billing cycle
  currentPeriodStart: timestamp("current_period_start"),
  currentPeriodEnd: timestamp("current_period_end"),
  cancelAtPeriodEnd: boolean("cancel_at_period_end").default(false).notNull(),
  
  // Limits (from plan tier)
  monthlyQueryLimit: integer("monthly_query_limit").default(1000).notNull(),
  storageGbLimit: integer("storage_gb_limit").default(10).notNull(),
  videoMinutesLimit: integer("video_minutes_limit").default(60).notNull(),
  
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
}, (table) => ({
  museumIdIdx: uniqueIndex("museum_subscriptions_museum_id_idx").on(table.museumId),
  stripeCustomerIdx: uniqueIndex("museum_subscriptions_stripe_customer_idx").on(table.stripeCustomerId)
}));

// Usage Events - Real-time usage tracking for Stripe metering
export const usageEvents = pgTable("usage_events", {
  id: serial("id").primaryKey(),
  museumId: integer("museum_id").references(() => museums.id).notNull(),
  projectId: integer("project_id").references(() => projects.id),
  
  // Event details
  eventType: varchar("event_type", { length: 50 }).notNull(), // ai_query, document_storage, video_generation
  eventName: varchar("event_name", { length: 100 }).notNull(), // Stripe meter event name
  quantity: integer("quantity").default(1).notNull(),
  
  // Context
  metadata: jsonb("metadata"), // Additional event details
  
  // Stripe reporting
  reportedToStripe: boolean("reported_to_stripe").default(false).notNull(),
  stripeEventId: varchar("stripe_event_id", { length: 255 }), // Idempotency tracking
  
  createdAt: timestamp("created_at").defaultNow().notNull()
}, (table) => ({
  museumIdIdx: index("usage_events_museum_id_idx").on(table.museumId),
  eventTypeIdx: index("usage_events_event_type_idx").on(table.eventType),
  reportedIdx: index("usage_events_reported_idx").on(table.reportedToStripe),
  createdAtIdx: index("usage_events_created_at_idx").on(table.createdAt)
}));

// Billing Invoices - Track Stripe invoices for historical records
export const billingInvoices = pgTable("billing_invoices", {
  id: serial("id").primaryKey(),
  museumId: integer("museum_id").references(() => museums.id).notNull(),
  
  // Stripe details
  stripeInvoiceId: varchar("stripe_invoice_id", { length: 255 }).notNull().unique(),
  stripeCustomerId: varchar("stripe_customer_id", { length: 255 }).notNull(),
  
  // Invoice details
  status: varchar("status", { length: 50 }).notNull(), // draft, open, paid, void, uncollectible
  amountDue: integer("amount_due").notNull(), // cents
  amountPaid: integer("amount_paid").default(0).notNull(),
  currency: varchar("currency", { length: 3 }).default("usd").notNull(),
  
  // Billing period
  periodStart: timestamp("period_start").notNull(),
  periodEnd: timestamp("period_end").notNull(),
  
  // Usage breakdown
  usageBreakdown: jsonb("usage_breakdown"), // { ai_queries: 150, storage_gb: 5.2, video_minutes: 30 }
  
  // URLs
  invoicePdfUrl: text("invoice_pdf_url"),
  hostedInvoiceUrl: text("hosted_invoice_url"),
  
  createdAt: timestamp("created_at").defaultNow().notNull(),
  paidAt: timestamp("paid_at")
}, (table) => ({
  museumIdIdx: index("billing_invoices_museum_id_idx").on(table.museumId),
  stripeInvoiceIdx: uniqueIndex("billing_invoices_stripe_invoice_idx").on(table.stripeInvoiceId),
  statusIdx: index("billing_invoices_status_idx").on(table.status)
}));

// ==================== RELATIONS ====================

export const museumsRelations = relations(museums, ({ many }) => ({
  users: many(users),
  projects: many(projects)
}));

export const usersRelations = relations(users, ({ one, many }) => ({
  museum: one(museums, {
    fields: [users.museumId],
    references: [museums.id]
  }),
  createdProjects: many(projects, { relationName: "creator" }),
  approvedQuestions: many(generatedQuestions, { relationName: "approver" })
}));

export const projectsRelations = relations(projects, ({ one, many }) => ({
  museum: one(museums, {
    fields: [projects.museumId],
    references: [museums.id]
  }),
  creator: one(users, {
    fields: [projects.createdBy],
    references: [users.id],
    relationName: "creator"
  }),
  documents: many(documents),
  questions: many(generatedQuestions),
  modules: many(modules),
  webCrawls: many(webCrawls),
  interviewSessions: many(interviewSessions),
  queryLogs: many(queryLogs),
  engagementMetrics: many(engagementMetrics)
}));

export const documentsRelations = relations(documents, ({ one }) => ({
  project: one(projects, {
    fields: [documents.projectId],
    references: [projects.id]
  }),
  museum: one(museums, {
    fields: [documents.museumId],
    references: [museums.id]
  }),
  uploader: one(users, {
    fields: [documents.uploadedBy],
    references: [users.id]
  })
}));

export const generatedQuestionsRelations = relations(generatedQuestions, ({ one }) => ({
  project: one(projects, {
    fields: [generatedQuestions.projectId],
    references: [projects.id]
  }),
  museum: one(museums, {
    fields: [generatedQuestions.museumId],
    references: [museums.id]
  }),
  approver: one(users, {
    fields: [generatedQuestions.approvedBy],
    references: [users.id],
    relationName: "approver"
  })
}));

export const modulesRelations = relations(modules, ({ one }) => ({
  project: one(projects, {
    fields: [modules.projectId],
    references: [projects.id]
  }),
  museum: one(museums, {
    fields: [modules.museumId],
    references: [museums.id]
  })
}));

// ==================== SCHEMAS ====================

// Museums
export const insertMuseumSchema = createInsertSchema(museums).omit({ 
  id: true, 
  createdAt: true, 
  updatedAt: true 
});
export type InsertMuseum = z.infer<typeof insertMuseumSchema>;
export type Museum = typeof museums.$inferSelect;

// Users
export const insertUserSchema = createInsertSchema(users).omit({ 
  id: true, 
  createdAt: true, 
  updatedAt: true,
  lastLoginAt: true
});
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// Projects
export const insertProjectSchema = createInsertSchema(projects).omit({ 
  id: true, 
  createdAt: true, 
  updatedAt: true,
  questionGenerationStatus: true,
  questionCount: true,
  documentCount: true
});
export type InsertProject = z.infer<typeof insertProjectSchema>;
export type Project = typeof projects.$inferSelect;

// Documents
export const insertDocumentSchema = createInsertSchema(documents).omit({ 
  id: true, 
  createdAt: true,
  processedAt: true
});
export type InsertDocument = z.infer<typeof insertDocumentSchema>;
export type Document = typeof documents.$inferSelect;

// Project Images
export const insertProjectImageSchema = createInsertSchema(projectImages).omit({ 
  id: true, 
  createdAt: true
});
export type InsertProjectImage = z.infer<typeof insertProjectImageSchema>;
export type ProjectImage = typeof projectImages.$inferSelect;

// Web Crawls
export const insertWebCrawlSchema = createInsertSchema(webCrawls).omit({ 
  id: true, 
  createdAt: true,
  completedAt: true
});
export type InsertWebCrawl = z.infer<typeof insertWebCrawlSchema>;
export type WebCrawl = typeof webCrawls.$inferSelect;

// Interview Sessions
export const insertInterviewSessionSchema = createInsertSchema(interviewSessions).omit({ 
  id: true, 
  createdAt: true,
  completedAt: true
});
export type InsertInterviewSession = z.infer<typeof insertInterviewSessionSchema>;
export type InterviewSession = typeof interviewSessions.$inferSelect;

// Generated Questions
export const insertGeneratedQuestionSchema = createInsertSchema(generatedQuestions).omit({ 
  id: true, 
  createdAt: true,
  answeredAt: true,
  embeddedAt: true,
  approvedAt: true
});
export type InsertGeneratedQuestion = z.infer<typeof insertGeneratedQuestionSchema>;
export type GeneratedQuestion = typeof generatedQuestions.$inferSelect;

// Visitor Sessions
export const insertVisitorSessionSchema = createInsertSchema(visitorSessions).omit({ 
  id: true, 
  startedAt: true,
  lastActiveAt: true,
  endedAt: true
});
export type InsertVisitorSession = z.infer<typeof insertVisitorSessionSchema>;
export type VisitorSession = typeof visitorSessions.$inferSelect;

// Question Events
export const insertQuestionEventSchema = createInsertSchema(questionEvents).omit({ 
  id: true, 
  createdAt: true
});
export type InsertQuestionEvent = z.infer<typeof insertQuestionEventSchema>;
export type QuestionEvent = typeof questionEvents.$inferSelect;

// Modules
export const insertModuleSchema = createInsertSchema(modules).omit({ 
  id: true, 
  createdAt: true,
  publishedAt: true
});
export type InsertModule = z.infer<typeof insertModuleSchema>;
export type Module = typeof modules.$inferSelect;

// Background Jobs
export const insertBackgroundJobSchema = createInsertSchema(backgroundJobs).omit({ 
  id: true, 
  createdAt: true,
  startedAt: true,
  completedAt: true
});
export type InsertBackgroundJob = z.infer<typeof insertBackgroundJobSchema>;
export type BackgroundJob = typeof backgroundJobs.$inferSelect;

// Query Logs
export const insertQueryLogSchema = createInsertSchema(queryLogs).omit({ 
  id: true, 
  createdAt: true
});
export type InsertQueryLog = z.infer<typeof insertQueryLogSchema>;
export type QueryLog = typeof queryLogs.$inferSelect;

// Templates
export const insertTemplateSchema = createInsertSchema(templates).omit({ 
  id: true, 
  createdAt: true,
  updatedAt: true,
  usageCount: true
});
export type InsertTemplate = z.infer<typeof insertTemplateSchema>;
export type Template = typeof templates.$inferSelect;

// Themes
export const insertThemeSchema = createInsertSchema(themes).omit({ 
  id: true, 
  createdAt: true,
  updatedAt: true,
  usageCount: true
});
export type InsertTheme = z.infer<typeof insertThemeSchema>;
export type Theme = typeof themes.$inferSelect;

// Content Modules
export const insertContentModuleSchema = createInsertSchema(contentModules).omit({ 
  id: true, 
  createdAt: true,
  updatedAt: true
});
export type InsertContentModule = z.infer<typeof insertContentModuleSchema>;
export type ContentModule = typeof contentModules.$inferSelect;

// Interview Responses
export const insertInterviewResponseSchema = createInsertSchema(interviewResponses).omit({ 
  id: true, 
  createdAt: true
});
export type InsertInterviewResponse = z.infer<typeof insertInterviewResponseSchema>;
export type InterviewResponse = typeof interviewResponses.$inferSelect;

// Voice Profiles
export const insertVoiceProfileSchema = createInsertSchema(voiceProfiles).omit({ 
  id: true, 
  createdAt: true,
  updatedAt: true,
  usageCount: true
});
export type InsertVoiceProfile = z.infer<typeof insertVoiceProfileSchema>;
export type VoiceProfile = typeof voiceProfiles.$inferSelect;

// Export Jobs
export const insertExportJobSchema = createInsertSchema(exportJobs).omit({ 
  id: true, 
  createdAt: true,
  completedAt: true,
  expiresAt: true
});
export type InsertExportJob = z.infer<typeof insertExportJobSchema>;
export type ExportJob = typeof exportJobs.$inferSelect;

// Museum Subscriptions
export const insertMuseumSubscriptionSchema = createInsertSchema(museumSubscriptions).omit({ 
  id: true, 
  createdAt: true,
  updatedAt: true
});
export type InsertMuseumSubscription = z.infer<typeof insertMuseumSubscriptionSchema>;
export type MuseumSubscription = typeof museumSubscriptions.$inferSelect;

// Usage Events
export const insertUsageEventSchema = createInsertSchema(usageEvents).omit({ 
  id: true, 
  createdAt: true
});
export type InsertUsageEvent = z.infer<typeof insertUsageEventSchema>;
export type UsageEvent = typeof usageEvents.$inferSelect;

// Billing Invoices
export const insertBillingInvoiceSchema = createInsertSchema(billingInvoices).omit({ 
  id: true, 
  createdAt: true,
  paidAt: true
});
export type InsertBillingInvoice = z.infer<typeof insertBillingInvoiceSchema>;
export type BillingInvoice = typeof billingInvoices.$inferSelect;

// Notification Preferences
export const insertNotificationPreferencesSchema = createInsertSchema(notificationPreferences).omit({ 
  id: true, 
  createdAt: true,
  updatedAt: true
});
export type InsertNotificationPreferences = z.infer<typeof insertNotificationPreferencesSchema>;
export type NotificationPreferences = typeof notificationPreferences.$inferSelect;

// User Invitations
export const insertUserInvitationSchema = createInsertSchema(userInvitations).omit({ 
  id: true, 
  createdAt: true,
  acceptedAt: true
});
export type InsertUserInvitation = z.infer<typeof insertUserInvitationSchema>;
export type UserInvitation = typeof userInvitations.$inferSelect;

// HeyGen Avatars
export const insertHeygenAvatarSchema = createInsertSchema(heygenAvatars).omit({ 
  id: true, 
  createdAt: true,
  updatedAt: true,
  usageCount: true,
  lastUsedAt: true
});
export type InsertHeygenAvatar = z.infer<typeof insertHeygenAvatarSchema>;
export type HeygenAvatar = typeof heygenAvatars.$inferSelect;

// Avatar Previews
export const insertAvatarPreviewSchema = createInsertSchema(avatarPreviews).omit({ 
  id: true, 
  createdAt: true,
  completedAt: true
});
export type InsertAvatarPreview = z.infer<typeof insertAvatarPreviewSchema>;
export type AvatarPreview = typeof avatarPreviews.$inferSelect;

// Avatar Videos
export const insertAvatarVideoSchema = createInsertSchema(avatarVideos).omit({ 
  id: true, 
  createdAt: true,
  completedAt: true
});
export type InsertAvatarVideo = z.infer<typeof insertAvatarVideoSchema>;
export type AvatarVideo = typeof avatarVideos.$inferSelect;

// Streaming Sessions
export const insertStreamingSessionSchema = createInsertSchema(streamingSessions).omit({ 
  id: true, 
  createdAt: true,
  lastPingAt: true,
  closedAt: true
});
export type InsertStreamingSession = z.infer<typeof insertStreamingSessionSchema>;
export type StreamingSession = typeof streamingSessions.$inferSelect;

// Avatar Projects (multi-project content support)
export const insertAvatarProjectSchema = createInsertSchema(avatarProjects).omit({ 
  id: true, 
  createdAt: true
});
export type InsertAvatarProject = z.infer<typeof insertAvatarProjectSchema>;
export type AvatarProject = typeof avatarProjects.$inferSelect;

// MP4 Projects
export const insertMp4ProjectSchema = createInsertSchema(mp4Projects).omit({ 
  id: true, 
  createdAt: true,
  updatedAt: true,
  generatedAt: true,
  generationProgress: true
});
export type InsertMp4Project = z.infer<typeof insertMp4ProjectSchema>;
export type Mp4Project = typeof mp4Projects.$inferSelect;

// MP4 Segments
export const insertMp4SegmentSchema = createInsertSchema(mp4Segments).omit({ 
  id: true, 
  createdAt: true,
  updatedAt: true,
  audioGeneratedAt: true
});
export type InsertMp4Segment = z.infer<typeof insertMp4SegmentSchema>;
export type Mp4Segment = typeof mp4Segments.$inferSelect;

// Mobile App Projects
export const insertMobileAppProjectSchema = createInsertSchema(mobileAppProjects).omit({ 
  id: true, 
  createdAt: true,
  updatedAt: true,
  publishedAt: true,
  qrCodeUrl: true
});
export type InsertMobileAppProject = z.infer<typeof insertMobileAppProjectSchema>;
export type MobileAppProject = typeof mobileAppProjects.$inferSelect;

// Mobile App Slides
export const insertMobileAppSlideSchema = createInsertSchema(mobileAppSlides).omit({ 
  id: true, 
  createdAt: true,
  updatedAt: true,
  audioGeneratedAt: true
});
export type InsertMobileAppSlide = z.infer<typeof insertMobileAppSlideSchema>;
export type MobileAppSlide = typeof mobileAppSlides.$inferSelect;

// Interview Recordings
export const insertInterviewRecordingSchema = createInsertSchema(interviewRecordings).omit({ 
  id: true, 
  createdAt: true,
  updatedAt: true,
  transcriptGeneratedAt: true,
  extractedAt: true
});
export type InsertInterviewRecording = z.infer<typeof insertInterviewRecordingSchema>;
export type InterviewRecording = typeof interviewRecordings.$inferSelect;

// Collection Projects
export const insertCollectionProjectSchema = createInsertSchema(collectionProjects).omit({ 
  id: true, 
  createdAt: true,
  updatedAt: true,
  publishedAt: true
});
export type InsertCollectionProject = z.infer<typeof insertCollectionProjectSchema>;
export type CollectionProject = typeof collectionProjects.$inferSelect;

// Collection Sub-Collections
export const insertCollectionSubCollectionSchema = createInsertSchema(collectionSubCollections).omit({ 
  id: true, 
  createdAt: true,
  updatedAt: true
});
export type InsertCollectionSubCollection = z.infer<typeof insertCollectionSubCollectionSchema>;
export type CollectionSubCollection = typeof collectionSubCollections.$inferSelect;

// Collection Images
export const insertCollectionImageSchema = createInsertSchema(collectionImages).omit({ 
  id: true, 
  createdAt: true,
  updatedAt: true
});
export type InsertCollectionImage = z.infer<typeof insertCollectionImageSchema>;
export type CollectionImage = typeof collectionImages.$inferSelect;
