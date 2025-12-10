// Reference: javascript_database blueprint
import { db } from "./db";
import { 
  users, 
  projects, 
  documents,
  projectImages,
  webCrawls,
  interviewSessions,
  interviewResponses,
  generatedQuestions,
  modules,
  museums,
  queryLogs,
  contentModules,
  voiceProfiles,
  museumSubscriptions,
  usageEvents,
  billingInvoices,
  notificationPreferences,
  userInvitations,
  heygenAvatars,
  avatarPreviews,
  avatarVideos,
  streamingSessions,
  avatarProjects,
  mp4Projects,
  mp4Segments,
  mobileAppProjects,
  mobileAppSlides,
  interviewRecordings,
  collectionProjects,
  collectionSubCollections,
  collectionImages,
  type InsertUser,
  type User,
  type InsertProject,
  type Project,
  type InsertDocument,
  type Document,
  type InsertProjectImage,
  type ProjectImage,
  type InsertWebCrawl,
  type WebCrawl,
  type InsertInterviewSession,
  type InterviewSession,
  type InterviewResponse,
  type InsertGeneratedQuestion,
  type GeneratedQuestion,
  type InsertQueryLog,
  type QueryLog,
  type InsertContentModule,
  type ContentModule,
  type InsertVoiceProfile,
  type VoiceProfile,
  type InsertMuseumSubscription,
  type MuseumSubscription,
  type InsertUsageEvent,
  type UsageEvent,
  type InsertBillingInvoice,
  type BillingInvoice,
  type InsertNotificationPreferences,
  type NotificationPreferences,
  type InsertUserInvitation,
  type UserInvitation,
  type InsertHeygenAvatar,
  type HeygenAvatar,
  type InsertAvatarPreview,
  type AvatarPreview,
  type InsertAvatarVideo,
  type AvatarVideo,
  type InsertStreamingSession,
  type StreamingSession,
  type AvatarProject,
  type Museum,
  type InsertMp4Project,
  type Mp4Project,
  type InsertMp4Segment,
  type Mp4Segment,
  type InsertMobileAppProject,
  type MobileAppProject,
  type InsertMobileAppSlide,
  type MobileAppSlide,
  type InsertInterviewRecording,
  type InterviewRecording,
  type InsertCollectionProject,
  type CollectionProject,
  type InsertCollectionSubCollection,
  type CollectionSubCollection,
  type InsertCollectionImage,
  type CollectionImage
} from "@shared/schema";
import { eq, and, desc, sql, gte, lte, ne } from "drizzle-orm";

export interface IStorage {
  // Museums
  getMuseum(id: number): Promise<Museum | undefined>;
  updateMuseumSettings(id: number, data: Partial<Museum>): Promise<Museum>;
  getDataQualityMetrics(museumId: number): Promise<{
    documentsProcessing: number;
    documentsFailed: number;
    documentsReady: number;
    questionsTotal: number;
    questionsPendingAnswer: number;
    questionsEmbedded: number;
    questionsFailed: number;
    orphanedModules: number;
    healthScore: number;
  }>;

  // Users
  getUser(id: number): Promise<User | undefined>;
  getUserByEmail(email: string, museumId: number): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Projects
  getProject(id: number, museumId: number): Promise<Project | undefined>;
  getProjects(museumId: number): Promise<Project[]>;
  createProject(project: InsertProject): Promise<Project>;
  updateProject(id: number, museumId: number, data: Partial<Project>): Promise<Project>;
  deleteProject(id: number, museumId: number): Promise<void>;

  // Documents
  getDocument(id: number, museumId: number): Promise<Document | undefined>;
  getDocumentsByProject(projectId: number, museumId: number): Promise<Document[]>;
  createDocument(document: InsertDocument): Promise<Document>;
  updateDocument(id: number, museumId: number, data: Partial<Document>): Promise<Document>;

  // Project Images
  getProjectImage(id: number, museumId: number): Promise<ProjectImage | undefined>;
  getProjectImagesByProject(projectId: number, museumId: number): Promise<ProjectImage[]>;
  createProjectImage(image: InsertProjectImage): Promise<ProjectImage>;
  updateProjectImage(id: number, museumId: number, data: Partial<ProjectImage>): Promise<ProjectImage>;
  deleteProjectImage(id: number, museumId: number): Promise<void>;

  // Web Crawls
  getWebCrawl(id: number, museumId: number): Promise<WebCrawl | undefined>;
  getWebCrawlsByProject(projectId: number, museumId: number): Promise<WebCrawl[]>;
  createWebCrawl(webCrawl: InsertWebCrawl): Promise<WebCrawl>;
  updateWebCrawl(id: number, museumId: number, data: Partial<WebCrawl>): Promise<WebCrawl>;

  // Interview Sessions
  getInterviewSession(id: number, museumId: number): Promise<InterviewSession | undefined>;
  getInterviewSessionsByProject(projectId: number, museumId: number): Promise<InterviewSession[]>;
  createInterviewSession(session: InsertInterviewSession): Promise<InterviewSession>;
  updateInterviewSession(id: number, museumId: number, data: Partial<InterviewSession>): Promise<InterviewSession>;
  
  // Interview Responses with Audio (for voice cloning)
  getInterviewResponsesWithAudio(museumId: number): Promise<InterviewResponse[]>;

  // Questions
  getQuestion(id: number, museumId: number): Promise<GeneratedQuestion | undefined>;
  getQuestionsByProject(projectId: number, museumId: number): Promise<GeneratedQuestion[]>;
  getAllQuestionsByMuseum(museumId: number): Promise<GeneratedQuestion[]>;
  createQuestion(question: InsertGeneratedQuestion): Promise<GeneratedQuestion>;
  updateQuestion(id: number, museumId: number, data: Partial<GeneratedQuestion>): Promise<GeneratedQuestion>;

  // Content Modules (Image Gallery)
  getContentModule(id: number, museumId: number): Promise<ContentModule | undefined>;
  getContentModulesByProject(projectId: number, museumId: number): Promise<ContentModule[]>;
  createContentModule(module: InsertContentModule): Promise<ContentModule>;
  updateContentModule(id: number, museumId: number, data: Partial<ContentModule>): Promise<ContentModule>;
  deleteContentModule(id: number, museumId: number): Promise<void>;
  reorderContentModules(projectId: number, museumId: number, moduleIds: number[]): Promise<void>;

  // Voice Profiles
  getVoiceProfile(id: number, museumId: number): Promise<VoiceProfile | undefined>;
  getVoiceProfiles(museumId: number): Promise<VoiceProfile[]>;
  createVoiceProfile(profile: InsertVoiceProfile): Promise<VoiceProfile>;
  updateVoiceProfile(id: number, museumId: number, data: Partial<VoiceProfile>): Promise<VoiceProfile>;
  deleteVoiceProfile(id: number, museumId: number): Promise<boolean>;
  setDefaultVoiceProfile(id: number, museumId: number): Promise<VoiceProfile | undefined>;
  incrementVoiceProfileUsage(id: number, museumId: number): Promise<void>;

  // Analytics
  getDashboardStats(museumId: number): Promise<{
    totalProjects: number;
    activeProjects: number;
    totalQuestions: number;
    totalQueries: number;
  }>;
  logQuery(log: InsertQueryLog): Promise<QueryLog>;

  // Billing - Subscriptions
  getMuseumSubscription(museumId: number): Promise<MuseumSubscription | undefined>;
  getMuseumSubscriptionByStripeCustomer(stripeCustomerId: string): Promise<MuseumSubscription | undefined>;
  createMuseumSubscription(subscription: InsertMuseumSubscription): Promise<MuseumSubscription>;
  updateMuseumSubscription(museumId: number, data: Partial<MuseumSubscription>): Promise<MuseumSubscription>;

  // Billing - Usage Events
  createUsageEvent(event: InsertUsageEvent): Promise<UsageEvent>;
  getUsageEventsByMuseum(museumId: number, startDate: Date, endDate: Date): Promise<UsageEvent[]>;
  getUnreportedUsageEvents(limit?: number): Promise<UsageEvent[]>;
  markUsageEventsAsReported(eventIds: number[], stripeEventId: string): Promise<void>;
  getUsageSummary(museumId: number, startDate: Date, endDate: Date): Promise<{
    aiQueries: number;
    storageGb: number;
    videoMinutes: number;
    videoCount: number;
  }>;

  // Billing - Invoices
  getBillingInvoices(museumId: number): Promise<BillingInvoice[]>;
  getBillingInvoiceByStripeId(stripeInvoiceId: string): Promise<BillingInvoice | undefined>;
  createBillingInvoice(invoice: InsertBillingInvoice): Promise<BillingInvoice>;
  updateBillingInvoice(stripeInvoiceId: string, data: Partial<BillingInvoice>): Promise<BillingInvoice>;

  // Users Management
  getUsersByMuseum(museumId: number): Promise<User[]>;
  updateUserRole(userId: number, museumId: number, role: string): Promise<User>;
  deactivateUser(userId: number, museumId: number): Promise<void>;
  changeUserPassword(userId: number, newPasswordHash: string): Promise<void>;

  // User Invitations
  createUserInvitation(invitation: InsertUserInvitation): Promise<UserInvitation>;
  getUserInvitation(token: string): Promise<UserInvitation | undefined>;
  getUserInvitationsByMuseum(museumId: number): Promise<UserInvitation[]>;
  updateUserInvitation(id: number, data: Partial<UserInvitation>): Promise<UserInvitation>;
  revokeUserInvitation(id: number, museumId: number): Promise<void>;

  // Notification Preferences
  getNotificationPreferences(userId: number): Promise<NotificationPreferences | undefined>;
  upsertNotificationPreferences(prefs: InsertNotificationPreferences): Promise<NotificationPreferences>;

  // HeyGen Avatars
  getHeygenAvatar(id: number, museumId: number): Promise<HeygenAvatar | undefined>;
  getHeygenAvatars(museumId: number): Promise<HeygenAvatar[]>;
  getHeygenAvatarsByProject(projectId: number, museumId: number): Promise<HeygenAvatar[]>;
  createHeygenAvatar(avatar: InsertHeygenAvatar): Promise<HeygenAvatar>;
  updateHeygenAvatar(id: number, museumId: number, data: Partial<HeygenAvatar>): Promise<HeygenAvatar>;
  deleteHeygenAvatar(id: number, museumId: number): Promise<boolean>;
  setDefaultHeygenAvatar(id: number, museumId: number): Promise<HeygenAvatar | undefined>;
  incrementAvatarUsage(id: number, museumId: number): Promise<void>;

  // Avatar Previews
  getAvatarPreview(id: number, museumId: number): Promise<AvatarPreview | undefined>;
  getAvatarPreviewsByAvatar(avatarId: number, museumId: number): Promise<AvatarPreview[]>;
  createAvatarPreview(preview: InsertAvatarPreview): Promise<AvatarPreview>;
  updateAvatarPreview(id: number, museumId: number, data: Partial<AvatarPreview>): Promise<AvatarPreview>;

  // Avatar Videos
  getAvatarVideo(id: number, museumId: number): Promise<AvatarVideo | undefined>;
  getAvatarVideosByProject(projectId: number, museumId: number): Promise<AvatarVideo[]>;
  getAvatarVideosByAvatar(avatarId: number, museumId: number): Promise<AvatarVideo[]>;
  createAvatarVideo(video: InsertAvatarVideo): Promise<AvatarVideo>;
  updateAvatarVideo(id: number, museumId: number, data: Partial<AvatarVideo>): Promise<AvatarVideo>;
  deleteAvatarVideo(id: number, museumId: number): Promise<boolean>;

  // Streaming Sessions
  getStreamingSession(id: number, museumId: number): Promise<StreamingSession | undefined>;
  getStreamingSessionByToken(token: string): Promise<StreamingSession | undefined>;
  getActiveStreamingSessions(avatarId: number, museumId: number): Promise<StreamingSession[]>;
  createStreamingSession(session: InsertStreamingSession): Promise<StreamingSession>;
  updateStreamingSession(id: number, museumId: number, data: Partial<StreamingSession>): Promise<StreamingSession>;
  closeStreamingSession(id: number, museumId: number): Promise<void>;
  cleanupExpiredSessions(): Promise<number>;

  // Avatar Projects (multi-project content support)
  getAvatarProjects(avatarId: number, museumId: number): Promise<(AvatarProject & { project?: { id: number; name: string; projectType: string } })[]>;
  getAvatarsForProject(projectId: number, museumId: number): Promise<HeygenAvatar[]>;
  addAvatarProject(avatarId: number, projectId: number, museumId: number): Promise<AvatarProject>;
  removeAvatarProject(avatarId: number, projectId: number, museumId: number): Promise<boolean>;
  getQuestionsForAvatar(avatarId: number, museumId: number): Promise<GeneratedQuestion[]>;

  // MP4 Projects
  getMp4Project(id: number, museumId: number): Promise<Mp4Project | undefined>;
  getMp4ProjectsByProject(projectId: number, museumId: number): Promise<Mp4Project[]>;
  createMp4Project(mp4Project: InsertMp4Project): Promise<Mp4Project>;
  updateMp4Project(id: number, museumId: number, data: Partial<Mp4Project>): Promise<Mp4Project>;
  deleteMp4Project(id: number, museumId: number): Promise<boolean>;

  // MP4 Segments
  getMp4Segment(id: number, museumId: number): Promise<Mp4Segment | undefined>;
  getMp4SegmentsByProject(mp4ProjectId: number, museumId: number): Promise<Mp4Segment[]>;
  createMp4Segment(segment: InsertMp4Segment): Promise<Mp4Segment>;
  createMp4SegmentsBatch(segments: InsertMp4Segment[]): Promise<Mp4Segment[]>;
  updateMp4Segment(id: number, museumId: number, data: Partial<Mp4Segment>): Promise<Mp4Segment>;
  deleteMp4Segment(id: number, museumId: number): Promise<boolean>;
  reorderMp4Segments(mp4ProjectId: number, museumId: number, segmentIds: number[]): Promise<void>;

  // Mobile App Projects
  getMobileAppProject(id: number, museumId: number): Promise<MobileAppProject | undefined>;
  getMobileAppProjectByToken(token: string): Promise<MobileAppProject | undefined>;
  getMobileAppProjectsByProject(projectId: number, museumId: number): Promise<MobileAppProject[]>;
  createMobileAppProject(project: InsertMobileAppProject): Promise<MobileAppProject>;
  updateMobileAppProject(id: number, museumId: number, data: Partial<MobileAppProject>): Promise<MobileAppProject>;
  deleteMobileAppProject(id: number, museumId: number): Promise<boolean>;

  // Mobile App Slides
  getMobileAppSlide(id: number): Promise<MobileAppSlide | undefined>;
  getMobileAppSlidesByProject(mobileAppProjectId: number): Promise<MobileAppSlide[]>;
  createMobileAppSlide(slide: InsertMobileAppSlide): Promise<MobileAppSlide>;
  createMobileAppSlidesBatch(slides: InsertMobileAppSlide[]): Promise<MobileAppSlide[]>;
  updateMobileAppSlide(id: number, data: Partial<MobileAppSlide>): Promise<MobileAppSlide>;
  deleteMobileAppSlide(id: number): Promise<boolean>;
  reorderMobileAppSlides(mobileAppProjectId: number, slideIds: number[]): Promise<void>;

  // Interview Recordings
  getInterviewRecording(id: number, museumId: number): Promise<InterviewRecording | undefined>;
  getInterviewRecordingsByProject(projectId: number, museumId: number): Promise<InterviewRecording[]>;
  createInterviewRecording(recording: InsertInterviewRecording): Promise<InterviewRecording>;
  updateInterviewRecording(id: number, museumId: number, data: Partial<InterviewRecording>): Promise<InterviewRecording>;
  deleteInterviewRecording(id: number, museumId: number): Promise<boolean>;

  // Collection Projects
  getCollectionProject(id: number, museumId: number): Promise<CollectionProject | undefined>;
  getCollectionProjectByToken(token: string): Promise<CollectionProject | undefined>;
  getCollectionProjectsByProject(projectId: number, museumId: number): Promise<CollectionProject[]>;
  createCollectionProject(project: InsertCollectionProject): Promise<CollectionProject>;
  updateCollectionProject(id: number, museumId: number, data: Partial<CollectionProject>): Promise<CollectionProject>;
  deleteCollectionProject(id: number, museumId: number): Promise<boolean>;

  // Collection Sub-Collections
  getCollectionSubCollection(id: number, museumId: number): Promise<CollectionSubCollection | undefined>;
  getCollectionSubCollectionsByProject(collectionProjectId: number): Promise<CollectionSubCollection[]>;
  createCollectionSubCollection(subCollection: InsertCollectionSubCollection): Promise<CollectionSubCollection>;
  updateCollectionSubCollection(id: number, museumId: number, data: Partial<CollectionSubCollection>): Promise<CollectionSubCollection>;
  deleteCollectionSubCollection(id: number, museumId: number): Promise<boolean>;
  reorderCollectionSubCollections(collectionProjectId: number, subCollectionIds: number[]): Promise<void>;

  // Collection Images
  getCollectionImage(id: number, museumId: number): Promise<CollectionImage | undefined>;
  getCollectionImagesByProject(collectionProjectId: number): Promise<CollectionImage[]>;
  getCollectionImagesBySubCollection(subCollectionId: number): Promise<CollectionImage[]>;
  createCollectionImage(image: InsertCollectionImage): Promise<CollectionImage>;
  createCollectionImagesBatch(images: InsertCollectionImage[]): Promise<CollectionImage[]>;
  updateCollectionImage(id: number, museumId: number, data: Partial<CollectionImage>): Promise<CollectionImage>;
  deleteCollectionImage(id: number, museumId: number): Promise<boolean>;
  reorderCollectionImages(collectionProjectId: number, imageIds: number[]): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // ==================== MUSEUMS ====================

  async getMuseum(id: number): Promise<Museum | undefined> {
    const [museum] = await db.select().from(museums).where(eq(museums.id, id));
    return museum || undefined;
  }

  async updateMuseumSettings(id: number, data: Partial<Museum>): Promise<Museum> {
    const [museum] = await db
      .update(museums)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(museums.id, id))
      .returning();
    return museum;
  }

  async getDataQualityMetrics(museumId: number): Promise<{
    documentsProcessing: number;
    documentsFailed: number;
    documentsReady: number;
    questionsTotal: number;
    questionsPendingAnswer: number;
    questionsEmbedded: number;
    questionsFailed: number;
    orphanedModules: number;
    healthScore: number;
  }> {
    // Get document stats
    const docStats = await db
      .select({
        status: documents.status,
        count: sql<number>`count(*)::int`
      })
      .from(documents)
      .where(eq(documents.museumId, museumId))
      .groupBy(documents.status);

    const docCounts = {
      processing: 0,
      failed: 0,
      ready: 0
    };
    docStats.forEach(stat => {
      if (stat.status === 'processing' || stat.status === 'uploading') {
        docCounts.processing += stat.count;
      } else if (stat.status === 'failed') {
        docCounts.failed = stat.count;
      } else if (stat.status === 'ready') {
        docCounts.ready = stat.count;
      }
    });

    // Get question stats
    const questionStats = await db
      .select({
        status: generatedQuestions.status,
        count: sql<number>`count(*)::int`
      })
      .from(generatedQuestions)
      .where(eq(generatedQuestions.museumId, museumId))
      .groupBy(generatedQuestions.status);

    const questionCounts = {
      total: 0,
      pendingAnswer: 0,
      embedded: 0,
      failed: 0
    };
    questionStats.forEach(stat => {
      questionCounts.total += stat.count;
      if (stat.status === 'pending_answer') {
        questionCounts.pendingAnswer = stat.count;
      } else if (stat.status === 'embedded') {
        questionCounts.embedded = stat.count;
      } else if (stat.status === 'failed') {
        questionCounts.failed = stat.count;
      }
    });

    // Count orphaned modules (modules with no project or disabled project)
    const orphanedCount = 0; // Simplified - can be enhanced later

    // Calculate health score (0-100)
    const totalItems = docCounts.ready + docCounts.processing + docCounts.failed + questionCounts.total;
    const healthyItems = docCounts.ready + questionCounts.embedded;
    const healthScore = totalItems > 0 ? Math.round((healthyItems / totalItems) * 100) : 100;

    return {
      documentsProcessing: docCounts.processing,
      documentsFailed: docCounts.failed,
      documentsReady: docCounts.ready,
      questionsTotal: questionCounts.total,
      questionsPendingAnswer: questionCounts.pendingAnswer,
      questionsEmbedded: questionCounts.embedded,
      questionsFailed: questionCounts.failed,
      orphanedModules: orphanedCount,
      healthScore
    };
  }

  // ==================== USERS ====================

  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByEmail(email: string, museumId: number): Promise<User | undefined> {
    const [user] = await db
      .select()
      .from(users)
      .where(and(eq(users.email, email), eq(users.museumId, museumId)));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  // ==================== PROJECTS ====================

  async getProject(id: number, museumId: number): Promise<Project | undefined> {
    const [project] = await db
      .select()
      .from(projects)
      .where(and(eq(projects.id, id), eq(projects.museumId, museumId)));
    return project || undefined;
  }

  async getProjects(museumId: number): Promise<Project[]> {
    return await db
      .select()
      .from(projects)
      .where(eq(projects.museumId, museumId))
      .orderBy(desc(projects.createdAt));
  }

  async createProject(project: InsertProject): Promise<Project> {
    const [newProject] = await db
      .insert(projects)
      .values({
        ...project,
        questionCount: 0,
        documentCount: 0,
        questionGenerationStatus: "pending"
      })
      .returning();
    return newProject;
  }

  async updateProject(id: number, museumId: number, data: Partial<Project>): Promise<Project> {
    const [updated] = await db
      .update(projects)
      .set({ ...data, updatedAt: new Date() })
      .where(and(eq(projects.id, id), eq(projects.museumId, museumId)))
      .returning();
    
    if (!updated) {
      throw new Error("Project not found or access denied");
    }
    
    return updated;
  }

  async deleteProject(id: number, museumId: number): Promise<void> {
    await db
      .delete(projects)
      .where(and(eq(projects.id, id), eq(projects.museumId, museumId)));
  }

  // ==================== DOCUMENTS ====================

  async getDocument(id: number, museumId: number): Promise<Document | undefined> {
    const [document] = await db
      .select()
      .from(documents)
      .where(and(eq(documents.id, id), eq(documents.museumId, museumId)));
    return document || undefined;
  }

  async getDocumentsByProject(projectId: number, museumId: number): Promise<Document[]> {
    return await db
      .select()
      .from(documents)
      .where(and(eq(documents.projectId, projectId), eq(documents.museumId, museumId)))
      .orderBy(desc(documents.createdAt));
  }

  async createDocument(document: InsertDocument): Promise<Document> {
    const [newDocument] = await db
      .insert(documents)
      .values([document])
      .returning();
    
    // Update project document count
    if (newDocument.projectId) {
      await db
        .update(projects)
        .set({ 
          documentCount: sql`${projects.documentCount} + 1` 
        })
        .where(eq(projects.id, newDocument.projectId));
    }
    
    return newDocument;
  }

  async updateDocument(id: number, museumId: number, data: Partial<Document>): Promise<Document> {
    const [updated] = await db
      .update(documents)
      .set(data)
      .where(and(eq(documents.id, id), eq(documents.museumId, museumId)))
      .returning();
    
    if (!updated) {
      throw new Error("Document not found or access denied");
    }
    
    return updated;
  }

  // ==================== PROJECT IMAGES ====================

  async getProjectImage(id: number, museumId: number): Promise<ProjectImage | undefined> {
    const [image] = await db
      .select()
      .from(projectImages)
      .where(and(eq(projectImages.id, id), eq(projectImages.museumId, museumId)));
    return image;
  }

  async getProjectImagesByProject(projectId: number, museumId: number): Promise<ProjectImage[]> {
    return db
      .select()
      .from(projectImages)
      .where(and(eq(projectImages.projectId, projectId), eq(projectImages.museumId, museumId)))
      .orderBy(projectImages.sortOrder, desc(projectImages.createdAt));
  }

  async createProjectImage(image: InsertProjectImage): Promise<ProjectImage> {
    const [created] = await db.insert(projectImages).values(image).returning();
    return created;
  }

  async updateProjectImage(id: number, museumId: number, data: Partial<ProjectImage>): Promise<ProjectImage> {
    const [updated] = await db
      .update(projectImages)
      .set(data)
      .where(and(eq(projectImages.id, id), eq(projectImages.museumId, museumId)))
      .returning();
    
    if (!updated) {
      throw new Error("Image not found or access denied");
    }
    
    return updated;
  }

  async deleteProjectImage(id: number, museumId: number): Promise<void> {
    await db
      .delete(projectImages)
      .where(and(eq(projectImages.id, id), eq(projectImages.museumId, museumId)));
  }

  // ==================== WEB CRAWLS ====================

  async getWebCrawl(id: number, museumId: number): Promise<WebCrawl | undefined> {
    const [webCrawl] = await db
      .select()
      .from(webCrawls)
      .where(and(eq(webCrawls.id, id), eq(webCrawls.museumId, museumId)));
    return webCrawl || undefined;
  }

  async getWebCrawlsByProject(projectId: number, museumId: number): Promise<WebCrawl[]> {
    return await db
      .select()
      .from(webCrawls)
      .where(and(eq(webCrawls.projectId, projectId), eq(webCrawls.museumId, museumId)))
      .orderBy(desc(webCrawls.createdAt));
  }

  async createWebCrawl(webCrawl: InsertWebCrawl): Promise<WebCrawl> {
    const [newWebCrawl] = await db
      .insert(webCrawls)
      .values([webCrawl])
      .returning();
    
    // Update project crawled page count
    if (newWebCrawl.projectId) {
      await db
        .update(projects)
        .set({ 
          crawledPageCount: sql`${projects.crawledPageCount} + 1` 
        })
        .where(eq(projects.id, newWebCrawl.projectId));
    }
    
    return newWebCrawl;
  }

  async updateWebCrawl(id: number, museumId: number, data: Partial<WebCrawl>): Promise<WebCrawl> {
    const [updated] = await db
      .update(webCrawls)
      .set(data)
      .where(and(eq(webCrawls.id, id), eq(webCrawls.museumId, museumId)))
      .returning();
    
    if (!updated) {
      throw new Error("Web crawl not found or access denied");
    }
    
    return updated;
  }

  // ==================== INTERVIEW SESSIONS ====================

  async getInterviewSession(id: number, museumId: number): Promise<InterviewSession | undefined> {
    const [session] = await db
      .select()
      .from(interviewSessions)
      .where(and(eq(interviewSessions.id, id), eq(interviewSessions.museumId, museumId)));
    return session || undefined;
  }

  async getInterviewSessionsByProject(projectId: number, museumId: number): Promise<InterviewSession[]> {
    return await db
      .select()
      .from(interviewSessions)
      .where(and(eq(interviewSessions.projectId, projectId), eq(interviewSessions.museumId, museumId)))
      .orderBy(desc(interviewSessions.createdAt));
  }

  async createInterviewSession(session: InsertInterviewSession): Promise<InterviewSession> {
    const [newSession] = await db
      .insert(interviewSessions)
      .values([session])
      .returning();
    
    return newSession;
  }

  async updateInterviewSession(id: number, museumId: number, data: Partial<InterviewSession>): Promise<InterviewSession> {
    const [updated] = await db
      .update(interviewSessions)
      .set(data)
      .where(and(eq(interviewSessions.id, id), eq(interviewSessions.museumId, museumId)))
      .returning();
    
    if (!updated) {
      throw new Error("Interview session not found or access denied");
    }
    
    return updated;
  }

  async getInterviewResponsesWithAudio(museumId: number): Promise<InterviewResponse[]> {
    return await db
      .select()
      .from(interviewResponses)
      .where(
        and(
          eq(interviewResponses.museumId, museumId),
          sql`${interviewResponses.audioUrl} IS NOT NULL AND ${interviewResponses.audioUrl} != ''`
        )
      )
      .orderBy(desc(interviewResponses.createdAt));
  }

  // ==================== QUESTIONS ====================

  async getQuestion(id: number, museumId: number): Promise<GeneratedQuestion | undefined> {
    const [question] = await db
      .select()
      .from(generatedQuestions)
      .where(and(eq(generatedQuestions.id, id), eq(generatedQuestions.museumId, museumId)));
    return question || undefined;
  }

  async getQuestionsByProject(projectId: number, museumId: number): Promise<GeneratedQuestion[]> {
    return await db
      .select()
      .from(generatedQuestions)
      .where(and(
        eq(generatedQuestions.projectId, projectId), 
        eq(generatedQuestions.museumId, museumId)
      ))
      .orderBy(desc(generatedQuestions.createdAt));
  }

  async getAllQuestionsByMuseum(museumId: number): Promise<GeneratedQuestion[]> {
    return await db
      .select()
      .from(generatedQuestions)
      .where(eq(generatedQuestions.museumId, museumId))
      .orderBy(desc(generatedQuestions.createdAt));
  }

  async createQuestion(question: InsertGeneratedQuestion): Promise<GeneratedQuestion> {
    const [newQuestion] = await db
      .insert(generatedQuestions)
      .values(question)
      .returning();
    
    // Update project question count
    if (newQuestion.projectId) {
      await db
        .update(projects)
        .set({ 
          questionCount: sql`${projects.questionCount} + 1` 
        })
        .where(eq(projects.id, newQuestion.projectId));
    }
    
    return newQuestion;
  }

  async updateQuestion(id: number, museumId: number, data: Partial<GeneratedQuestion>): Promise<GeneratedQuestion> {
    const [updated] = await db
      .update(generatedQuestions)
      .set(data)
      .where(and(eq(generatedQuestions.id, id), eq(generatedQuestions.museumId, museumId)))
      .returning();
    
    if (!updated) {
      throw new Error("Question not found or access denied");
    }
    
    return updated;
  }

  // ==================== CONTENT MODULES ====================

  async getContentModule(id: number, museumId: number): Promise<ContentModule | undefined> {
    const [module] = await db
      .select()
      .from(contentModules)
      .where(and(eq(contentModules.id, id), eq(contentModules.museumId, museumId)));
    return module || undefined;
  }

  async getContentModulesByProject(projectId: number, museumId: number): Promise<ContentModule[]> {
    return db
      .select()
      .from(contentModules)
      .where(
        and(
          eq(contentModules.projectId, projectId), 
          eq(contentModules.museumId, museumId)
        )
      )
      .orderBy(contentModules.order);
  }

  async createContentModule(module: InsertContentModule): Promise<ContentModule> {
    const [newModule] = await db
      .insert(contentModules)
      .values(module)
      .returning();
    return newModule;
  }

  async updateContentModule(id: number, museumId: number, data: Partial<ContentModule>): Promise<ContentModule> {
    const [updated] = await db
      .update(contentModules)
      .set({ ...data, updatedAt: new Date() })
      .where(and(eq(contentModules.id, id), eq(contentModules.museumId, museumId)))
      .returning();
    
    if (!updated) {
      throw new Error("Content module not found or access denied");
    }
    return updated;
  }

  async deleteContentModule(id: number, museumId: number): Promise<void> {
    await db
      .delete(contentModules)
      .where(and(eq(contentModules.id, id), eq(contentModules.museumId, museumId)));
  }

  async reorderContentModules(projectId: number, museumId: number, moduleIds: number[]): Promise<void> {
    for (let i = 0; i < moduleIds.length; i++) {
      await db
        .update(contentModules)
        .set({ order: i, updatedAt: new Date() })
        .where(
          and(
            eq(contentModules.id, moduleIds[i]),
            eq(contentModules.projectId, projectId),
            eq(contentModules.museumId, museumId)
          )
        );
    }
  }

  // ==================== VOICE PROFILES ====================

  async getVoiceProfile(id: number, museumId: number): Promise<VoiceProfile | undefined> {
    const [profile] = await db
      .select()
      .from(voiceProfiles)
      .where(and(eq(voiceProfiles.id, id), eq(voiceProfiles.museumId, museumId)));
    return profile || undefined;
  }

  async getVoiceProfiles(museumId: number): Promise<VoiceProfile[]> {
    return await db
      .select()
      .from(voiceProfiles)
      .where(eq(voiceProfiles.museumId, museumId))
      .orderBy(desc(voiceProfiles.createdAt));
  }

  async createVoiceProfile(profile: InsertVoiceProfile): Promise<VoiceProfile> {
    const [newProfile] = await db
      .insert(voiceProfiles)
      .values(profile)
      .returning();
    return newProfile;
  }

  async updateVoiceProfile(id: number, museumId: number, data: Partial<VoiceProfile>): Promise<VoiceProfile> {
    const [updated] = await db
      .update(voiceProfiles)
      .set({ ...data, updatedAt: new Date() })
      .where(and(eq(voiceProfiles.id, id), eq(voiceProfiles.museumId, museumId)))
      .returning();
    return updated;
  }

  async deleteVoiceProfile(id: number, museumId: number): Promise<boolean> {
    const result = await db
      .delete(voiceProfiles)
      .where(and(eq(voiceProfiles.id, id), eq(voiceProfiles.museumId, museumId)))
      .returning({ id: voiceProfiles.id });
    return result.length > 0;
  }

  async setDefaultVoiceProfile(id: number, museumId: number): Promise<VoiceProfile | undefined> {
    // Use a single atomic CTE: set the target as default AND unset others in one statement
    // This ensures either both happen or neither happens
    const result = await db.execute(sql`
      WITH target_update AS (
        UPDATE voice_profiles
        SET is_default = true, updated_at = NOW()
        WHERE id = ${id} AND museum_id = ${museumId}
        RETURNING *
      ),
      others_update AS (
        UPDATE voice_profiles
        SET is_default = false
        WHERE museum_id = ${museumId} 
          AND id != ${id}
          AND EXISTS (SELECT 1 FROM target_update)
        RETURNING id
      )
      SELECT * FROM target_update
    `);
    
    // If no rows returned, the target profile didn't exist
    if (!result.rows || result.rows.length === 0) {
      return undefined;
    }
    
    // Convert the raw result to VoiceProfile type
    const row = result.rows[0] as any;
    return {
      id: row.id,
      museumId: row.museum_id,
      name: row.name,
      description: row.description,
      audioFileUrl: row.audio_file_url,
      audioFileName: row.audio_file_name,
      audioFileSize: row.audio_file_size,
      audioDuration: row.audio_duration,
      elevenLabsVoiceId: row.eleven_labs_voice_id,
      cloningStatus: row.cloning_status,
      cloningError: row.cloning_error,
      stability: row.stability,
      similarityBoost: row.similarity_boost,
      style: row.style,
      sampleRate: row.sample_rate,
      sampleQuality: row.sample_quality,
      isDefault: row.is_default,
      isActive: row.is_active,
      usageCount: row.usage_count,
      lastUsedAt: row.last_used_at,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    } as VoiceProfile;
  }

  async incrementVoiceProfileUsage(id: number, museumId: number): Promise<void> {
    await db
      .update(voiceProfiles)
      .set({ 
        usageCount: sql`${voiceProfiles.usageCount} + 1`,
        lastUsedAt: new Date(),
        updatedAt: new Date()
      })
      .where(and(eq(voiceProfiles.id, id), eq(voiceProfiles.museumId, museumId)));
  }

  // ==================== ANALYTICS ====================

  async getDashboardStats(museumId: number): Promise<{
    totalProjects: number;
    activeProjects: number;
    totalQuestions: number;
    totalQueries: number;
  }> {
    const [projectStats] = await db
      .select({
        total: sql<number>`count(*)`,
        active: sql<number>`count(*) filter (where ${projects.status} in ('ready', 'published'))`
      })
      .from(projects)
      .where(eq(projects.museumId, museumId));

    const [questionStats] = await db
      .select({
        total: sql<number>`count(*)`
      })
      .from(generatedQuestions)
      .where(eq(generatedQuestions.museumId, museumId));

    const [queryStats] = await db
      .select({
        total: sql<number>`count(*)`
      })
      .from(queryLogs)
      .where(eq(queryLogs.museumId, museumId));

    return {
      totalProjects: Number(projectStats?.total || 0),
      activeProjects: Number(projectStats?.active || 0),
      totalQuestions: Number(questionStats?.total || 0),
      totalQueries: Number(queryStats?.total || 0)
    };
  }

  async logQuery(log: InsertQueryLog): Promise<QueryLog> {
    const [newLog] = await db
      .insert(queryLogs)
      .values(log)
      .returning();
    return newLog;
  }

  // ==================== BILLING - SUBSCRIPTIONS ====================

  async getMuseumSubscription(museumId: number): Promise<MuseumSubscription | undefined> {
    const [subscription] = await db
      .select()
      .from(museumSubscriptions)
      .where(eq(museumSubscriptions.museumId, museumId));
    return subscription || undefined;
  }

  async getMuseumSubscriptionByStripeCustomer(stripeCustomerId: string): Promise<MuseumSubscription | undefined> {
    const [subscription] = await db
      .select()
      .from(museumSubscriptions)
      .where(eq(museumSubscriptions.stripeCustomerId, stripeCustomerId));
    return subscription || undefined;
  }

  async createMuseumSubscription(subscription: InsertMuseumSubscription): Promise<MuseumSubscription> {
    const [newSubscription] = await db
      .insert(museumSubscriptions)
      .values(subscription)
      .returning();
    return newSubscription;
  }

  async updateMuseumSubscription(museumId: number, data: Partial<MuseumSubscription>): Promise<MuseumSubscription> {
    const [updated] = await db
      .update(museumSubscriptions)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(museumSubscriptions.museumId, museumId))
      .returning();
    return updated;
  }

  // ==================== BILLING - USAGE EVENTS ====================

  async createUsageEvent(event: InsertUsageEvent): Promise<UsageEvent> {
    const [newEvent] = await db
      .insert(usageEvents)
      .values(event)
      .returning();
    return newEvent;
  }

  async getUsageEventsByMuseum(museumId: number, startDate: Date, endDate: Date): Promise<UsageEvent[]> {
    return db
      .select()
      .from(usageEvents)
      .where(
        and(
          eq(usageEvents.museumId, museumId),
          gte(usageEvents.createdAt, startDate),
          lte(usageEvents.createdAt, endDate)
        )
      )
      .orderBy(desc(usageEvents.createdAt));
  }

  async getUnreportedUsageEvents(limit: number = 100): Promise<UsageEvent[]> {
    return db
      .select()
      .from(usageEvents)
      .where(eq(usageEvents.reportedToStripe, false))
      .orderBy(usageEvents.createdAt)
      .limit(limit);
  }

  async markUsageEventsAsReported(eventIds: number[], stripeEventId: string): Promise<void> {
    if (eventIds.length === 0) return;
    
    await db
      .update(usageEvents)
      .set({ 
        reportedToStripe: true,
        stripeEventId
      })
      .where(sql`${usageEvents.id} = ANY(${eventIds})`);
  }

  async getUsageSummary(museumId: number, startDate: Date, endDate: Date): Promise<{
    aiQueries: number;
    storageGb: number;
    videoMinutes: number;
    videoCount: number;
  }> {
    const events = await this.getUsageEventsByMuseum(museumId, startDate, endDate);
    
    const summary = {
      aiQueries: 0,
      storageGb: 0,
      videoMinutes: 0,
      videoCount: 0
    };
    
    for (const event of events) {
      switch (event.eventType) {
        case 'ai_query':
          summary.aiQueries += event.quantity;
          break;
        case 'document_storage':
          summary.storageGb += event.quantity / 1024; // Convert MB to GB
          break;
        case 'video_generation':
          summary.videoMinutes += event.quantity;
          summary.videoCount += 1; // Count each video generation event
          break;
      }
    }
    
    return summary;
  }

  // ==================== BILLING - INVOICES ====================

  async getBillingInvoices(museumId: number): Promise<BillingInvoice[]> {
    return db
      .select()
      .from(billingInvoices)
      .where(eq(billingInvoices.museumId, museumId))
      .orderBy(desc(billingInvoices.createdAt));
  }

  async getBillingInvoiceByStripeId(stripeInvoiceId: string): Promise<BillingInvoice | undefined> {
    const [invoice] = await db
      .select()
      .from(billingInvoices)
      .where(eq(billingInvoices.stripeInvoiceId, stripeInvoiceId));
    return invoice || undefined;
  }

  async createBillingInvoice(invoice: InsertBillingInvoice): Promise<BillingInvoice> {
    const [newInvoice] = await db
      .insert(billingInvoices)
      .values(invoice)
      .returning();
    return newInvoice;
  }

  async updateBillingInvoice(stripeInvoiceId: string, data: Partial<BillingInvoice>): Promise<BillingInvoice> {
    const [updated] = await db
      .update(billingInvoices)
      .set(data)
      .where(eq(billingInvoices.stripeInvoiceId, stripeInvoiceId))
      .returning();
    return updated;
  }

  // ==================== USERS MANAGEMENT ====================

  async getUsersByMuseum(museumId: number): Promise<User[]> {
    return db
      .select()
      .from(users)
      .where(eq(users.museumId, museumId))
      .orderBy(desc(users.createdAt));
  }

  async updateUserRole(userId: number, museumId: number, role: string): Promise<User> {
    const [updated] = await db
      .update(users)
      .set({ role: role as any, updatedAt: new Date() })
      .where(and(eq(users.id, userId), eq(users.museumId, museumId)))
      .returning();
    return updated;
  }

  async deactivateUser(userId: number, museumId: number): Promise<void> {
    await db
      .update(users)
      .set({ isActive: false, updatedAt: new Date() })
      .where(and(eq(users.id, userId), eq(users.museumId, museumId)));
  }

  async changeUserPassword(userId: number, newPasswordHash: string): Promise<void> {
    await db
      .update(users)
      .set({ password: newPasswordHash, updatedAt: new Date() })
      .where(eq(users.id, userId));
  }

  // ==================== USER INVITATIONS ====================

  async createUserInvitation(invitation: InsertUserInvitation): Promise<UserInvitation> {
    const [newInvite] = await db
      .insert(userInvitations)
      .values(invitation)
      .returning();
    return newInvite;
  }

  async getUserInvitation(token: string): Promise<UserInvitation | undefined> {
    const [invite] = await db
      .select()
      .from(userInvitations)
      .where(eq(userInvitations.token, token));
    return invite || undefined;
  }

  async getUserInvitationsByMuseum(museumId: number): Promise<UserInvitation[]> {
    return db
      .select()
      .from(userInvitations)
      .where(eq(userInvitations.museumId, museumId))
      .orderBy(desc(userInvitations.createdAt));
  }

  async updateUserInvitation(id: number, data: Partial<UserInvitation>): Promise<UserInvitation> {
    const [updated] = await db
      .update(userInvitations)
      .set(data)
      .where(eq(userInvitations.id, id))
      .returning();
    return updated;
  }

  async revokeUserInvitation(id: number, museumId: number): Promise<void> {
    await db
      .update(userInvitations)
      .set({ status: 'revoked' as any })
      .where(and(eq(userInvitations.id, id), eq(userInvitations.museumId, museumId)));
  }

  // ==================== NOTIFICATION PREFERENCES ====================

  async getNotificationPreferences(userId: number): Promise<NotificationPreferences | undefined> {
    const [prefs] = await db
      .select()
      .from(notificationPreferences)
      .where(eq(notificationPreferences.userId, userId));
    return prefs || undefined;
  }

  async upsertNotificationPreferences(prefs: InsertNotificationPreferences): Promise<NotificationPreferences> {
    const existing = await this.getNotificationPreferences(prefs.userId);
    
    if (existing) {
      const [updated] = await db
        .update(notificationPreferences)
        .set({ ...prefs, updatedAt: new Date() })
        .where(eq(notificationPreferences.userId, prefs.userId))
        .returning();
      return updated;
    } else {
      const [created] = await db
        .insert(notificationPreferences)
        .values(prefs)
        .returning();
      return created;
    }
  }

  // ==================== HEYGEN AVATARS ====================

  async getHeygenAvatar(id: number, museumId: number): Promise<HeygenAvatar | undefined> {
    const [avatar] = await db
      .select()
      .from(heygenAvatars)
      .where(and(eq(heygenAvatars.id, id), eq(heygenAvatars.museumId, museumId)));
    return avatar || undefined;
  }

  async getHeygenAvatars(museumId: number): Promise<HeygenAvatar[]> {
    return db
      .select()
      .from(heygenAvatars)
      .where(eq(heygenAvatars.museumId, museumId))
      .orderBy(desc(heygenAvatars.createdAt));
  }

  async getHeygenAvatarsByProject(projectId: number, museumId: number): Promise<HeygenAvatar[]> {
    return db
      .select()
      .from(heygenAvatars)
      .where(and(eq(heygenAvatars.projectId, projectId), eq(heygenAvatars.museumId, museumId)))
      .orderBy(desc(heygenAvatars.createdAt));
  }

  async createHeygenAvatar(avatar: InsertHeygenAvatar): Promise<HeygenAvatar> {
    const [created] = await db
      .insert(heygenAvatars)
      .values(avatar)
      .returning();
    return created;
  }

  async updateHeygenAvatar(id: number, museumId: number, data: Partial<HeygenAvatar>): Promise<HeygenAvatar> {
    const [updated] = await db
      .update(heygenAvatars)
      .set({ ...data, updatedAt: new Date() })
      .where(and(eq(heygenAvatars.id, id), eq(heygenAvatars.museumId, museumId)))
      .returning();
    return updated;
  }

  async deleteHeygenAvatar(id: number, museumId: number): Promise<boolean> {
    const result = await db
      .delete(heygenAvatars)
      .where(and(eq(heygenAvatars.id, id), eq(heygenAvatars.museumId, museumId)));
    return true;
  }

  async setDefaultHeygenAvatar(id: number, museumId: number): Promise<HeygenAvatar | undefined> {
    await db
      .update(heygenAvatars)
      .set({ isDefault: false })
      .where(eq(heygenAvatars.museumId, museumId));

    const [updated] = await db
      .update(heygenAvatars)
      .set({ isDefault: true, updatedAt: new Date() })
      .where(and(eq(heygenAvatars.id, id), eq(heygenAvatars.museumId, museumId)))
      .returning();
    return updated || undefined;
  }

  async incrementAvatarUsage(id: number, museumId: number): Promise<void> {
    await db
      .update(heygenAvatars)
      .set({ 
        usageCount: sql`${heygenAvatars.usageCount} + 1`,
        lastUsedAt: new Date()
      })
      .where(and(eq(heygenAvatars.id, id), eq(heygenAvatars.museumId, museumId)));
  }

  // ==================== AVATAR PREVIEWS ====================

  async getAvatarPreview(id: number, museumId: number): Promise<AvatarPreview | undefined> {
    const [preview] = await db
      .select()
      .from(avatarPreviews)
      .where(and(eq(avatarPreviews.id, id), eq(avatarPreviews.museumId, museumId)));
    return preview || undefined;
  }

  async getAvatarPreviewsByAvatar(avatarId: number, museumId: number): Promise<AvatarPreview[]> {
    return db
      .select()
      .from(avatarPreviews)
      .where(and(eq(avatarPreviews.avatarId, avatarId), eq(avatarPreviews.museumId, museumId)))
      .orderBy(desc(avatarPreviews.createdAt));
  }

  async createAvatarPreview(preview: InsertAvatarPreview): Promise<AvatarPreview> {
    const [created] = await db
      .insert(avatarPreviews)
      .values(preview)
      .returning();
    return created;
  }

  async updateAvatarPreview(id: number, museumId: number, data: Partial<AvatarPreview>): Promise<AvatarPreview> {
    const [updated] = await db
      .update(avatarPreviews)
      .set(data)
      .where(and(eq(avatarPreviews.id, id), eq(avatarPreviews.museumId, museumId)))
      .returning();
    return updated;
  }

  // ==================== AVATAR VIDEOS ====================

  async getAvatarVideo(id: number, museumId: number): Promise<AvatarVideo | undefined> {
    const [video] = await db
      .select()
      .from(avatarVideos)
      .where(and(eq(avatarVideos.id, id), eq(avatarVideos.museumId, museumId)));
    return video || undefined;
  }

  async getAvatarVideosByProject(projectId: number, museumId: number): Promise<AvatarVideo[]> {
    return db
      .select()
      .from(avatarVideos)
      .where(and(eq(avatarVideos.projectId, projectId), eq(avatarVideos.museumId, museumId)))
      .orderBy(desc(avatarVideos.createdAt));
  }

  async getAvatarVideosByAvatar(avatarId: number, museumId: number): Promise<AvatarVideo[]> {
    return db
      .select()
      .from(avatarVideos)
      .where(and(eq(avatarVideos.avatarId, avatarId), eq(avatarVideos.museumId, museumId)))
      .orderBy(desc(avatarVideos.createdAt));
  }

  async createAvatarVideo(video: InsertAvatarVideo): Promise<AvatarVideo> {
    const [created] = await db
      .insert(avatarVideos)
      .values(video)
      .returning();
    return created;
  }

  async updateAvatarVideo(id: number, museumId: number, data: Partial<AvatarVideo>): Promise<AvatarVideo> {
    const [updated] = await db
      .update(avatarVideos)
      .set(data)
      .where(and(eq(avatarVideos.id, id), eq(avatarVideos.museumId, museumId)))
      .returning();
    return updated;
  }

  async deleteAvatarVideo(id: number, museumId: number): Promise<boolean> {
    await db
      .delete(avatarVideos)
      .where(and(eq(avatarVideos.id, id), eq(avatarVideos.museumId, museumId)));
    return true;
  }

  // ==================== STREAMING SESSIONS ====================

  async getStreamingSession(id: number, museumId: number): Promise<StreamingSession | undefined> {
    const [session] = await db
      .select()
      .from(streamingSessions)
      .where(and(eq(streamingSessions.id, id), eq(streamingSessions.museumId, museumId)));
    return session || undefined;
  }

  async getStreamingSessionByToken(token: string): Promise<StreamingSession | undefined> {
    const [session] = await db
      .select()
      .from(streamingSessions)
      .where(eq(streamingSessions.sessionToken, token));
    return session || undefined;
  }

  async getActiveStreamingSessions(avatarId: number, museumId: number): Promise<StreamingSession[]> {
    return db
      .select()
      .from(streamingSessions)
      .where(and(
        eq(streamingSessions.avatarId, avatarId),
        eq(streamingSessions.museumId, museumId),
        eq(streamingSessions.status, 'active')
      ))
      .orderBy(desc(streamingSessions.createdAt));
  }

  async createStreamingSession(session: InsertStreamingSession): Promise<StreamingSession> {
    const [created] = await db
      .insert(streamingSessions)
      .values(session)
      .returning();
    return created;
  }

  async updateStreamingSession(id: number, museumId: number, data: Partial<StreamingSession>): Promise<StreamingSession> {
    const [updated] = await db
      .update(streamingSessions)
      .set(data)
      .where(and(eq(streamingSessions.id, id), eq(streamingSessions.museumId, museumId)))
      .returning();
    return updated;
  }

  async closeStreamingSession(id: number, museumId: number): Promise<void> {
    await db
      .update(streamingSessions)
      .set({ status: 'closed', closedAt: new Date() })
      .where(and(eq(streamingSessions.id, id), eq(streamingSessions.museumId, museumId)));
  }

  async cleanupExpiredSessions(): Promise<number> {
    const result = await db
      .update(streamingSessions)
      .set({ status: 'expired' })
      .where(and(
        eq(streamingSessions.status, 'active'),
        lte(streamingSessions.expiresAt, new Date())
      ));
    return 0;
  }

  // ==================== AVATAR PROJECTS (Multi-project content) ====================

  async getAvatarProjects(avatarId: number, museumId: number): Promise<(AvatarProject & { project?: { id: number; name: string; projectType: string } })[]> {
    const avatarProjectsData = await db
      .select()
      .from(avatarProjects)
      .where(and(
        eq(avatarProjects.avatarId, avatarId),
        eq(avatarProjects.museumId, museumId)
      ))
      .orderBy(desc(avatarProjects.createdAt));
    
    // Fetch project details for each assignment
    const result = await Promise.all(avatarProjectsData.map(async (ap) => {
      const [project] = await db
        .select({ id: projects.id, name: projects.name, projectType: projects.projectType })
        .from(projects)
        .where(eq(projects.id, ap.projectId));
      return { ...ap, project };
    }));
    
    return result;
  }

  async getAvatarsForProject(projectId: number, museumId: number): Promise<HeygenAvatar[]> {
    // Get avatars that are linked to this project via avatarProjects
    const linkedAvatarIds = await db
      .select({ avatarId: avatarProjects.avatarId })
      .from(avatarProjects)
      .where(and(
        eq(avatarProjects.projectId, projectId),
        eq(avatarProjects.museumId, museumId)
      ));
    
    if (linkedAvatarIds.length === 0) {
      // Fallback: return avatars that have this project as their primary projectId
      return db
        .select()
        .from(heygenAvatars)
        .where(and(
          eq(heygenAvatars.projectId, projectId),
          eq(heygenAvatars.museumId, museumId),
          eq(heygenAvatars.isActive, true)
        ));
    }
    
    const ids = linkedAvatarIds.map(a => a.avatarId);
    return db
      .select()
      .from(heygenAvatars)
      .where(and(
        sql`${heygenAvatars.id} = ANY(${ids})`,
        eq(heygenAvatars.museumId, museumId),
        eq(heygenAvatars.isActive, true)
      ));
  }

  async addAvatarProject(avatarId: number, projectId: number, museumId: number): Promise<AvatarProject> {
    // Check if already exists
    const [existing] = await db
      .select()
      .from(avatarProjects)
      .where(and(
        eq(avatarProjects.avatarId, avatarId),
        eq(avatarProjects.projectId, projectId),
        eq(avatarProjects.museumId, museumId)
      ));
    
    if (existing) {
      return existing;
    }
    
    const [created] = await db
      .insert(avatarProjects)
      .values({ avatarId, projectId, museumId })
      .returning();
    return created;
  }

  async removeAvatarProject(avatarId: number, projectId: number, museumId: number): Promise<boolean> {
    const result = await db
      .delete(avatarProjects)
      .where(and(
        eq(avatarProjects.avatarId, avatarId),
        eq(avatarProjects.projectId, projectId),
        eq(avatarProjects.museumId, museumId)
      ));
    return true;
  }

  async getQuestionsForAvatar(avatarId: number, museumId: number): Promise<GeneratedQuestion[]> {
    // Get all project IDs linked to this avatar
    const linkedProjects = await db
      .select({ projectId: avatarProjects.projectId })
      .from(avatarProjects)
      .where(and(
        eq(avatarProjects.avatarId, avatarId),
        eq(avatarProjects.museumId, museumId),
        eq(avatarProjects.includeQuestions, true)
      ));
    
    // Also get the avatar's primary project
    const [avatar] = await db
      .select({ projectId: heygenAvatars.projectId })
      .from(heygenAvatars)
      .where(and(
        eq(heygenAvatars.id, avatarId),
        eq(heygenAvatars.museumId, museumId)
      ));
    
    const projectIds = new Set<number>();
    linkedProjects.forEach(p => {
      if (p.projectId) projectIds.add(p.projectId);
    });
    if (avatar?.projectId) {
      projectIds.add(avatar.projectId);
    }
    
    if (projectIds.size === 0) {
      return [];
    }
    
    const ids = Array.from(projectIds);
    return db
      .select()
      .from(generatedQuestions)
      .where(and(
        sql`${generatedQuestions.projectId} = ANY(${ids})`,
        eq(generatedQuestions.museumId, museumId),
        eq(generatedQuestions.isApproved, true)
      ))
      .orderBy(desc(generatedQuestions.createdAt));
  }

  // ==================== MP4 PROJECTS ====================

  async getMp4Project(id: number, museumId: number): Promise<Mp4Project | undefined> {
    const [project] = await db
      .select()
      .from(mp4Projects)
      .where(and(eq(mp4Projects.id, id), eq(mp4Projects.museumId, museumId)));
    return project || undefined;
  }

  async getMp4ProjectsByProject(projectId: number, museumId: number): Promise<Mp4Project[]> {
    return db
      .select()
      .from(mp4Projects)
      .where(and(eq(mp4Projects.projectId, projectId), eq(mp4Projects.museumId, museumId)))
      .orderBy(desc(mp4Projects.createdAt));
  }

  async createMp4Project(mp4Project: InsertMp4Project): Promise<Mp4Project> {
    const [created] = await db
      .insert(mp4Projects)
      .values(mp4Project)
      .returning();
    return created;
  }

  async updateMp4Project(id: number, museumId: number, data: Partial<Mp4Project>): Promise<Mp4Project> {
    const [updated] = await db
      .update(mp4Projects)
      .set({ ...data, updatedAt: new Date() })
      .where(and(eq(mp4Projects.id, id), eq(mp4Projects.museumId, museumId)))
      .returning();
    
    if (!updated) {
      throw new Error("MP4 project not found or access denied");
    }
    return updated;
  }

  async deleteMp4Project(id: number, museumId: number): Promise<boolean> {
    const result = await db
      .delete(mp4Projects)
      .where(and(eq(mp4Projects.id, id), eq(mp4Projects.museumId, museumId)))
      .returning({ id: mp4Projects.id });
    return result.length > 0;
  }

  // ==================== MP4 SEGMENTS ====================

  async getMp4Segment(id: number, museumId: number): Promise<Mp4Segment | undefined> {
    const [segment] = await db
      .select()
      .from(mp4Segments)
      .where(and(eq(mp4Segments.id, id), eq(mp4Segments.museumId, museumId)));
    return segment || undefined;
  }

  async getMp4SegmentsByProject(mp4ProjectId: number, museumId: number): Promise<Mp4Segment[]> {
    return db
      .select()
      .from(mp4Segments)
      .where(and(eq(mp4Segments.mp4ProjectId, mp4ProjectId), eq(mp4Segments.museumId, museumId)))
      .orderBy(mp4Segments.sortOrder);
  }

  async createMp4Segment(segment: InsertMp4Segment): Promise<Mp4Segment> {
    const [created] = await db
      .insert(mp4Segments)
      .values([segment])
      .returning();
    return created;
  }

  async createMp4SegmentsBatch(segments: InsertMp4Segment[]): Promise<Mp4Segment[]> {
    if (segments.length === 0) return [];
    return db
      .insert(mp4Segments)
      .values(segments as any)
      .returning();
  }

  async updateMp4Segment(id: number, museumId: number, data: Partial<Mp4Segment>): Promise<Mp4Segment> {
    const [updated] = await db
      .update(mp4Segments)
      .set({ ...data, updatedAt: new Date() })
      .where(and(eq(mp4Segments.id, id), eq(mp4Segments.museumId, museumId)))
      .returning();
    
    if (!updated) {
      throw new Error("MP4 segment not found or access denied");
    }
    return updated;
  }

  async deleteMp4Segment(id: number, museumId: number): Promise<boolean> {
    const result = await db
      .delete(mp4Segments)
      .where(and(eq(mp4Segments.id, id), eq(mp4Segments.museumId, museumId)))
      .returning({ id: mp4Segments.id });
    return result.length > 0;
  }

  async reorderMp4Segments(mp4ProjectId: number, museumId: number, segmentIds: number[]): Promise<void> {
    for (let i = 0; i < segmentIds.length; i++) {
      await db
        .update(mp4Segments)
        .set({ sortOrder: i, updatedAt: new Date() })
        .where(and(
          eq(mp4Segments.id, segmentIds[i]),
          eq(mp4Segments.mp4ProjectId, mp4ProjectId),
          eq(mp4Segments.museumId, museumId)
        ));
    }
  }

  // ==================== MOBILE APP PROJECTS ====================

  async getMobileAppProject(id: number, museumId: number): Promise<MobileAppProject | undefined> {
    const [project] = await db
      .select()
      .from(mobileAppProjects)
      .where(and(eq(mobileAppProjects.id, id), eq(mobileAppProjects.museumId, museumId)));
    return project || undefined;
  }

  async getMobileAppProjectByToken(token: string): Promise<MobileAppProject | undefined> {
    const [project] = await db
      .select()
      .from(mobileAppProjects)
      .where(eq(mobileAppProjects.accessToken, token));
    return project || undefined;
  }

  async getMobileAppProjectsByProject(projectId: number, museumId: number): Promise<MobileAppProject[]> {
    return db
      .select()
      .from(mobileAppProjects)
      .where(and(eq(mobileAppProjects.projectId, projectId), eq(mobileAppProjects.museumId, museumId)))
      .orderBy(desc(mobileAppProjects.createdAt));
  }

  async createMobileAppProject(project: InsertMobileAppProject): Promise<MobileAppProject> {
    const [created] = await db
      .insert(mobileAppProjects)
      .values([project])
      .returning();
    return created;
  }

  async updateMobileAppProject(id: number, museumId: number, data: Partial<MobileAppProject>): Promise<MobileAppProject> {
    const [updated] = await db
      .update(mobileAppProjects)
      .set({ ...data, updatedAt: new Date() })
      .where(and(eq(mobileAppProjects.id, id), eq(mobileAppProjects.museumId, museumId)))
      .returning();
    
    if (!updated) {
      throw new Error("Mobile app project not found or access denied");
    }
    return updated;
  }

  async deleteMobileAppProject(id: number, museumId: number): Promise<boolean> {
    const result = await db
      .delete(mobileAppProjects)
      .where(and(eq(mobileAppProjects.id, id), eq(mobileAppProjects.museumId, museumId)))
      .returning({ id: mobileAppProjects.id });
    return result.length > 0;
  }

  // ==================== MOBILE APP SLIDES ====================

  async getMobileAppSlide(id: number): Promise<MobileAppSlide | undefined> {
    const [slide] = await db
      .select()
      .from(mobileAppSlides)
      .where(eq(mobileAppSlides.id, id));
    return slide || undefined;
  }

  async getMobileAppSlidesByProject(mobileAppProjectId: number): Promise<MobileAppSlide[]> {
    return db
      .select()
      .from(mobileAppSlides)
      .where(eq(mobileAppSlides.mobileAppProjectId, mobileAppProjectId))
      .orderBy(mobileAppSlides.sortOrder);
  }

  async createMobileAppSlide(slide: InsertMobileAppSlide): Promise<MobileAppSlide> {
    const [created] = await db
      .insert(mobileAppSlides)
      .values([slide])
      .returning();
    return created;
  }

  async createMobileAppSlidesBatch(slides: InsertMobileAppSlide[]): Promise<MobileAppSlide[]> {
    if (slides.length === 0) return [];
    return db
      .insert(mobileAppSlides)
      .values(slides as any)
      .returning();
  }

  async updateMobileAppSlide(id: number, data: Partial<MobileAppSlide>): Promise<MobileAppSlide> {
    const [updated] = await db
      .update(mobileAppSlides)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(mobileAppSlides.id, id))
      .returning();
    
    if (!updated) {
      throw new Error("Mobile app slide not found");
    }
    return updated;
  }

  async deleteMobileAppSlide(id: number): Promise<boolean> {
    const result = await db
      .delete(mobileAppSlides)
      .where(eq(mobileAppSlides.id, id))
      .returning({ id: mobileAppSlides.id });
    return result.length > 0;
  }

  async reorderMobileAppSlides(mobileAppProjectId: number, slideIds: number[]): Promise<void> {
    for (let i = 0; i < slideIds.length; i++) {
      await db
        .update(mobileAppSlides)
        .set({ sortOrder: i, updatedAt: new Date() })
        .where(and(
          eq(mobileAppSlides.id, slideIds[i]),
          eq(mobileAppSlides.mobileAppProjectId, mobileAppProjectId)
        ));
    }
  }

  // ==================== INTERVIEW RECORDINGS ====================

  async getInterviewRecording(id: number, museumId: number): Promise<InterviewRecording | undefined> {
    const [recording] = await db
      .select()
      .from(interviewRecordings)
      .where(and(eq(interviewRecordings.id, id), eq(interviewRecordings.museumId, museumId)));
    return recording || undefined;
  }

  async getInterviewRecordingsByProject(projectId: number, museumId: number): Promise<InterviewRecording[]> {
    return db
      .select()
      .from(interviewRecordings)
      .where(and(eq(interviewRecordings.projectId, projectId), eq(interviewRecordings.museumId, museumId)))
      .orderBy(desc(interviewRecordings.createdAt));
  }

  async createInterviewRecording(recording: InsertInterviewRecording): Promise<InterviewRecording> {
    const [created] = await db
      .insert(interviewRecordings)
      .values([recording])
      .returning();
    return created;
  }

  async updateInterviewRecording(id: number, museumId: number, data: Partial<InterviewRecording>): Promise<InterviewRecording> {
    const [updated] = await db
      .update(interviewRecordings)
      .set({ ...data, updatedAt: new Date() })
      .where(and(eq(interviewRecordings.id, id), eq(interviewRecordings.museumId, museumId)))
      .returning();
    
    if (!updated) {
      throw new Error("Interview recording not found");
    }
    return updated;
  }

  async deleteInterviewRecording(id: number, museumId: number): Promise<boolean> {
    const result = await db
      .delete(interviewRecordings)
      .where(and(eq(interviewRecordings.id, id), eq(interviewRecordings.museumId, museumId)))
      .returning({ id: interviewRecordings.id });
    return result.length > 0;
  }

  // ==================== COLLECTION PROJECTS ====================

  async getCollectionProject(id: number, museumId: number): Promise<CollectionProject | undefined> {
    const [project] = await db
      .select()
      .from(collectionProjects)
      .where(and(eq(collectionProjects.id, id), eq(collectionProjects.museumId, museumId)));
    return project || undefined;
  }

  async getCollectionProjectByToken(token: string): Promise<CollectionProject | undefined> {
    const [project] = await db
      .select()
      .from(collectionProjects)
      .where(eq(collectionProjects.accessToken, token));
    return project || undefined;
  }

  async getCollectionProjectsByProject(projectId: number, museumId: number): Promise<CollectionProject[]> {
    return db
      .select()
      .from(collectionProjects)
      .where(and(eq(collectionProjects.projectId, projectId), eq(collectionProjects.museumId, museumId)))
      .orderBy(desc(collectionProjects.createdAt));
  }

  async createCollectionProject(project: InsertCollectionProject): Promise<CollectionProject> {
    const [created] = await db
      .insert(collectionProjects)
      .values([project])
      .returning();
    return created;
  }

  async updateCollectionProject(id: number, museumId: number, data: Partial<CollectionProject>): Promise<CollectionProject> {
    const [updated] = await db
      .update(collectionProjects)
      .set({ ...data, updatedAt: new Date() })
      .where(and(eq(collectionProjects.id, id), eq(collectionProjects.museumId, museumId)))
      .returning();
    
    if (!updated) {
      throw new Error("Collection project not found");
    }
    return updated;
  }

  async deleteCollectionProject(id: number, museumId: number): Promise<boolean> {
    const result = await db
      .delete(collectionProjects)
      .where(and(eq(collectionProjects.id, id), eq(collectionProjects.museumId, museumId)))
      .returning({ id: collectionProjects.id });
    return result.length > 0;
  }

  // ==================== COLLECTION SUB-COLLECTIONS ====================

  async getCollectionSubCollection(id: number, museumId: number): Promise<CollectionSubCollection | undefined> {
    const [subCollection] = await db
      .select()
      .from(collectionSubCollections)
      .where(and(eq(collectionSubCollections.id, id), eq(collectionSubCollections.museumId, museumId)));
    return subCollection || undefined;
  }

  async getCollectionSubCollectionsByProject(collectionProjectId: number): Promise<CollectionSubCollection[]> {
    return db
      .select()
      .from(collectionSubCollections)
      .where(eq(collectionSubCollections.collectionProjectId, collectionProjectId))
      .orderBy(collectionSubCollections.sortOrder);
  }

  async createCollectionSubCollection(subCollection: InsertCollectionSubCollection): Promise<CollectionSubCollection> {
    const [created] = await db
      .insert(collectionSubCollections)
      .values([subCollection])
      .returning();
    return created;
  }

  async updateCollectionSubCollection(id: number, museumId: number, data: Partial<CollectionSubCollection>): Promise<CollectionSubCollection> {
    const [updated] = await db
      .update(collectionSubCollections)
      .set({ ...data, updatedAt: new Date() })
      .where(and(eq(collectionSubCollections.id, id), eq(collectionSubCollections.museumId, museumId)))
      .returning();
    
    if (!updated) {
      throw new Error("Collection sub-collection not found");
    }
    return updated;
  }

  async deleteCollectionSubCollection(id: number, museumId: number): Promise<boolean> {
    const result = await db
      .delete(collectionSubCollections)
      .where(and(eq(collectionSubCollections.id, id), eq(collectionSubCollections.museumId, museumId)))
      .returning({ id: collectionSubCollections.id });
    return result.length > 0;
  }

  async reorderCollectionSubCollections(collectionProjectId: number, subCollectionIds: number[]): Promise<void> {
    for (let i = 0; i < subCollectionIds.length; i++) {
      await db
        .update(collectionSubCollections)
        .set({ sortOrder: i, updatedAt: new Date() })
        .where(and(
          eq(collectionSubCollections.id, subCollectionIds[i]),
          eq(collectionSubCollections.collectionProjectId, collectionProjectId)
        ));
    }
  }

  // ==================== COLLECTION IMAGES ====================

  async getCollectionImage(id: number, museumId: number): Promise<CollectionImage | undefined> {
    const [image] = await db
      .select()
      .from(collectionImages)
      .where(and(eq(collectionImages.id, id), eq(collectionImages.museumId, museumId)));
    return image || undefined;
  }

  async getCollectionImagesByProject(collectionProjectId: number): Promise<CollectionImage[]> {
    return db
      .select()
      .from(collectionImages)
      .where(eq(collectionImages.collectionProjectId, collectionProjectId))
      .orderBy(collectionImages.sortOrder);
  }

  async getCollectionImagesBySubCollection(subCollectionId: number): Promise<CollectionImage[]> {
    return db
      .select()
      .from(collectionImages)
      .where(eq(collectionImages.subCollectionId, subCollectionId))
      .orderBy(collectionImages.sortOrder);
  }

  async createCollectionImage(image: InsertCollectionImage): Promise<CollectionImage> {
    const [created] = await db
      .insert(collectionImages)
      .values([image])
      .returning();
    return created;
  }

  async createCollectionImagesBatch(images: InsertCollectionImage[]): Promise<CollectionImage[]> {
    if (images.length === 0) return [];
    return db
      .insert(collectionImages)
      .values(images as any)
      .returning();
  }

  async updateCollectionImage(id: number, museumId: number, data: Partial<CollectionImage>): Promise<CollectionImage> {
    const [updated] = await db
      .update(collectionImages)
      .set({ ...data, updatedAt: new Date() })
      .where(and(eq(collectionImages.id, id), eq(collectionImages.museumId, museumId)))
      .returning();
    
    if (!updated) {
      throw new Error("Collection image not found");
    }
    return updated;
  }

  async deleteCollectionImage(id: number, museumId: number): Promise<boolean> {
    const result = await db
      .delete(collectionImages)
      .where(and(eq(collectionImages.id, id), eq(collectionImages.museumId, museumId)))
      .returning({ id: collectionImages.id });
    return result.length > 0;
  }

  async reorderCollectionImages(collectionProjectId: number, imageIds: number[]): Promise<void> {
    for (let i = 0; i < imageIds.length; i++) {
      await db
        .update(collectionImages)
        .set({ sortOrder: i, updatedAt: new Date() })
        .where(and(
          eq(collectionImages.id, imageIds[i]),
          eq(collectionImages.collectionProjectId, collectionProjectId)
        ));
    }
  }
}

export const storage = new DatabaseStorage();
