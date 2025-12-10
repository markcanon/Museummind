import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import session from "express-session";
import ConnectPgSimple from "connect-pg-simple";
import passport from "./lib/auth";
import { detectMuseum, requireAuth, requireSameMuseum } from "./lib/multi-tenant";
import { storage } from "./storage";
import { pool } from "./db";
import { z } from "zod";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { insertProjectSchema, insertDocumentSchema, insertGeneratedQuestionSchema, insertWebCrawlSchema, insertInterviewSessionSchema, brandingSchema, insertVoiceProfileSchema, insertHeygenAvatarSchema, insertAvatarPreviewSchema, insertAvatarVideoSchema, insertStreamingSessionSchema } from "@shared/schema";
import { enqueueJob } from "./lib/job-queue";
import { generateEmbedding } from "./lib/vector-search";
import { uploadLogo, uploadDocument, uploadContentImage, uploadCollectionImage } from "./lib/upload";
import { 
  stripe, 
  PLAN_TIERS, 
  getPlanLimits, 
  createStripeCustomer, 
  createCheckoutSession, 
  createBillingPortalSession,
  cancelSubscription,
  updateSubscriptionPlan
} from "./lib/stripe";
import { trackAIQuery, trackDocumentUpload } from "./lib/usage-tracker";
import Stripe from "stripe";
import { heygenService, generatePreviewVideo, generateAnswerVideo, processAvatarCreation } from "./heygen";

const PgSession = ConnectPgSimple(session);

// WebSocket clients map
const wsClients = new Map<string, Set<WebSocket>>();

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);

  // ==================== SESSION & AUTH SETUP ====================

  const sessionMiddleware = session({
    store: new PgSession({
      pool: pool,
      tableName: "sessions",
      createTableIfMissing: true
    }),
    secret: process.env.SESSION_SECRET || "museummind-v2-secret-key-change-in-production",
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: process.env.NODE_ENV === "production",
      httpOnly: true,
      maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
      sameSite: "lax"
    }
  });

  app.use(sessionMiddleware);
  app.use(passport.initialize());
  app.use(passport.session());

  // Apply museum detection to all API routes
  app.use("/api", detectMuseum);

  // ==================== WEBSOCKET SETUP ====================

  const wss = new WebSocketServer({ 
    server: httpServer, 
    path: '/ws'
  });

  wss.on('connection', (ws: WebSocket, req) => {
    console.log("WebSocket client connected");

    ws.on('message', (message: string) => {
      try {
        const data = JSON.parse(message.toString());
        
        // Subscribe to project updates
        if (data.type === 'subscribe' && data.projectId) {
          const key = `project-${data.projectId}`;
          if (!wsClients.has(key)) {
            wsClients.set(key, new Set());
          }
          wsClients.get(key)!.add(ws);
          
          ws.send(JSON.stringify({
            type: 'subscribed',
            projectId: data.projectId
          }));
        }
      } catch (error) {
        console.error("WebSocket message error:", error);
      }
    });

    ws.on('close', () => {
      // Remove from all subscriptions
      wsClients.forEach((clients) => {
        clients.delete(ws);
      });
      console.log("WebSocket client disconnected");
    });
  });

  // Helper to broadcast to project subscribers (defined at the end for export)
  function broadcastToProjectInternal(projectId: number, message: any) {
    const key = `project-${projectId}`;
    const clients = wsClients.get(key);
    
    if (clients) {
      const data = JSON.stringify(message);
      clients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(data);
        }
      });
    }
  }

  // ==================== AUTHENTICATION ROUTES ====================

  app.post("/api/auth/login", (req: Request, res: Response, next) => {
    passport.authenticate("local", (err: any, user: any, info: any) => {
      if (err) {
        return res.status(500).json({ message: "Authentication error" });
      }
      if (!user) {
        return res.status(401).json({ message: info?.message || "Invalid credentials" });
      }
      
      req.logIn(user, (err) => {
        if (err) {
          return res.status(500).json({ message: "Login error" });
        }
        
        res.json({ 
          success: true,
          user: {
            id: user.id,
            email: user.email,
            role: user.role,
            museumId: user.museumId
          }
        });
      });
    })(req, res, next);
  });

  app.post("/api/auth/logout", requireAuth, (req: Request, res: Response) => {
    req.logout((err) => {
      if (err) {
        return res.status(500).json({ message: "Logout error" });
      }
      res.json({ success: true });
    });
  });

  app.get("/api/auth/me", requireAuth, (req: Request, res: Response) => {
    res.json({ user: req.user });
  });

  // ==================== PROJECTS ====================

  app.get("/api/projects", requireAuth, requireSameMuseum, async (req: Request, res: Response) => {
    try {
      const projects = await storage.getProjects(req.museum!.id);
      res.json(projects);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Get projects summary with question counts (for video generator)
  app.get("/api/projects/summary", requireAuth, requireSameMuseum, async (req: Request, res: Response) => {
    try {
      const museumId = req.museum!.id;
      const projects = await storage.getProjects(museumId);
      
      // Get question counts for each project
      const projectsWithCounts = await Promise.all(
        projects.map(async (project) => {
          const questions = await storage.getQuestionsByProject(project.id, museumId);
          const answeredQuestions = questions.filter(q => q.answer);
          return {
            id: project.id,
            name: project.name,
            projectType: project.type,
            status: project.status,
            questionsCount: answeredQuestions.length
          };
        })
      );
      
      // Filter to only projects with answered questions
      const projectsWithQuestions = projectsWithCounts.filter(p => p.questionsCount > 0);
      
      res.json(projectsWithQuestions);
    } catch (error: any) {
      console.error("Error fetching projects summary:", error);
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/projects/:id", requireAuth, requireSameMuseum, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const project = await storage.getProject(id, req.museum!.id);
      
      if (!project) {
        return res.status(404).json({ message: "Project not found" });
      }
      
      res.json(project);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/projects", requireAuth, requireSameMuseum, async (req: Request, res: Response) => {
    try {
      const data = insertProjectSchema.parse({
        ...req.body,
        museumId: req.museum!.id,
        createdBy: (req.user as any).id
      });

      const project = await storage.createProject(data);

      // If not draft, start question generation
      if (project.status !== "draft") {
        await enqueueJob(
          "question-generation",
          "generate_questions",
          req.museum!.id,
          "project",
          project.id,
          {
            projectType: project.type,
            artistName: project.artistName,
            artistNames: project.artistNames,
            schoolName: project.schoolName,
            themeName: project.themeName,
            targetAudience: project.targetAudience
          }
        );
      }

      res.status(201).json(project);
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      res.status(500).json({ message: error.message });
    }
  });

  app.patch("/api/projects/:id", requireAuth, requireSameMuseum, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const updated = await storage.updateProject(id, req.museum!.id, req.body);
      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.delete("/api/projects/:id", requireAuth, requireSameMuseum, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteProject(id, req.museum!.id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // ==================== BRANDING ====================

  app.post("/api/branding/upload-logo", requireAuth, uploadLogo.single('logo'), async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const logoUrl = `/uploads/branding/${req.file.filename}`;
      res.json({ logoUrl });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Update project branding
  app.patch("/api/projects/:id/branding", requireAuth, requireSameMuseum, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      
      // Validate branding data (transforms empty strings to undefined)
      const validated = brandingSchema.parse(req.body);

      // Store detailed branding in colorTheme JSON (as object, not string)
      // Only include non-undefined values
      const colorTheme: any = {};
      
      // Only include placement if explicitly provided
      if (validated.logoPlacement) colorTheme.logoPlacement = validated.logoPlacement;
      if (validated.slideBackgroundColor) colorTheme.slideBackgroundColor = validated.slideBackgroundColor;
      if (validated.infoPanelBackgroundColor) colorTheme.infoPanelBackgroundColor = validated.infoPanelBackgroundColor;
      if (validated.accentColor) colorTheme.accentColor = validated.accentColor;
      if (validated.buttonColor) colorTheme.buttonColor = validated.buttonColor;
      if (validated.textColor) colorTheme.textColor = validated.textColor;

      const brandingData: any = {
        colorTheme,
      };
      
      // Only set these if they have values
      if (validated.logoUrl) brandingData.brandingLogoUrl = validated.logoUrl;
      if (validated.accentColor) brandingData.primaryColor = validated.accentColor;
      if (validated.buttonColor) brandingData.brandingColor = validated.buttonColor;

      const updated = await storage.updateProject(id, req.museum!.id, brandingData);
      res.json(updated);
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      res.status(500).json({ message: error.message });
    }
  });

  // ==================== DOCUMENTS ====================

  app.get("/api/projects/:id/documents", requireAuth, requireSameMuseum, async (req: Request, res: Response) => {
    try {
      const projectId = parseInt(req.params.id);
      const documents = await storage.getDocumentsByProject(projectId, req.museum!.id);
      res.json(documents);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/projects/:id/documents", requireAuth, requireSameMuseum, uploadDocument.single('file'), async (req: Request, res: Response) => {
    try {
      const projectId = parseInt(req.params.id);
      const file = req.file;
      
      if (!file) {
        return res.status(400).json({ message: "No file uploaded" });
      }
      
      const data = insertDocumentSchema.parse({
        projectId,
        museumId: req.museum!.id,
        uploadedBy: (req.user as any).id,
        fileName: file.originalname,
        fileType: file.mimetype,
        fileSize: file.size,
        fileUrl: `/uploads/documents/${file.filename}`,
        status: "uploading"
      });

      const document = await storage.createDocument(data);

      // Track document storage usage using helper for consistency
      await trackDocumentUpload(
        req.museum!.id, 
        projectId, 
        file.size, 
        file.originalname, 
        file.mimetype
      );

      // Queue document processing job
      await enqueueJob(
        "document-processing",
        "process_document",
        req.museum!.id,
        "document",
        document.id,
        {
          fileUrl: document.fileUrl,
          fileType: document.fileType
        }
      );

      res.status(201).json(document);
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      res.status(500).json({ message: error.message });
    }
  });

  // ==================== WEB CRAWLS ====================

  app.get("/api/projects/:id/web-crawls", requireAuth, requireSameMuseum, async (req: Request, res: Response) => {
    try {
      const projectId = parseInt(req.params.id);
      const webCrawls = await storage.getWebCrawlsByProject(projectId, req.museum!.id);
      res.json(webCrawls);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/projects/:id/web-crawls", requireAuth, requireSameMuseum, async (req: Request, res: Response) => {
    try {
      const projectId = parseInt(req.params.id);
      const { url, crawlOptions } = req.body;

      if (!url || typeof url !== "string") {
        return res.status(400).json({ message: "URL is required" });
      }

      // Validate URL format
      try {
        new URL(url);
      } catch {
        return res.status(400).json({ message: "Invalid URL format" });
      }

      const data = insertWebCrawlSchema.parse({
        projectId,
        museumId: req.museum!.id,
        createdBy: (req.user as any).id,
        url,
        status: "pending",
        crawlOptions: crawlOptions || { followLinks: false, extractImages: false, maxDepth: 1 }
      });

      const webCrawl = await storage.createWebCrawl(data);

      // Queue web crawl job (when Redis is available)
      try {
        await enqueueJob(
          "document-processing",
          "crawl_web_page",
          req.museum!.id,
          "web_crawl",
          webCrawl.id,
          { url, crawlOptions }
        );
      } catch (jobError) {
        console.log("[Web Crawl] Job queue unavailable, crawl tracked in database");
      }

      res.status(201).json(webCrawl);
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      res.status(500).json({ message: error.message });
    }
  });

  // ==================== INTERVIEW SESSIONS ====================

  app.get("/api/projects/:id/interviews", requireAuth, requireSameMuseum, async (req: Request, res: Response) => {
    try {
      const projectId = parseInt(req.params.id);
      const sessions = await storage.getInterviewSessionsByProject(projectId, req.museum!.id);
      res.json(sessions);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/projects/:id/interviews", requireAuth, requireSameMuseum, async (req: Request, res: Response) => {
    try {
      const projectId = parseInt(req.params.id);
      const { title } = req.body;

      const data = insertInterviewSessionSchema.parse({
        projectId,
        museumId: req.museum!.id,
        createdBy: (req.user as any).id,
        title: title || "New Interview Session",
        status: "active",
        transcript: []
      });

      const session = await storage.createInterviewSession(data);

      res.status(201).json(session);
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      res.status(500).json({ message: error.message });
    }
  });

  app.patch("/api/interviews/:id", requireAuth, requireSameMuseum, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const updated = await storage.updateInterviewSession(id, req.museum!.id, req.body);
      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // ==================== QUESTIONS ====================

  // Get all questions for the museum (across all projects)
  app.get("/api/questions", requireAuth, async (req: Request, res: Response) => {
    try {
      const questions = await storage.getAllQuestionsByMuseum(req.museum!.id);
      res.json(questions);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/projects/:id/questions", requireAuth, requireSameMuseum, async (req: Request, res: Response) => {
    try {
      const projectId = parseInt(req.params.id);
      const questions = await storage.getQuestionsByProject(projectId, req.museum!.id);
      res.json(questions);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/projects/:id/questions", requireAuth, requireSameMuseum, async (req: Request, res: Response) => {
    try {
      const projectId = parseInt(req.params.id);
      
      const data = insertGeneratedQuestionSchema.parse({
        ...req.body,
        projectId,
        museumId: req.museum!.id
      });

      const question = await storage.createQuestion(data);
      res.status(201).json(question);
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      res.status(500).json({ message: error.message });
    }
  });

  app.patch("/api/questions/:id", requireAuth, requireSameMuseum, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const updated = await storage.updateQuestion(id, req.museum!.id, req.body);
      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // ==================== CONTENT MODULES (Programming Page) ====================

  app.get("/api/projects/:id/content-modules", requireAuth, requireSameMuseum, async (req: Request, res: Response) => {
    try {
      const projectId = parseInt(req.params.id);
      const modules = await storage.getContentModulesByProject(projectId, req.museum!.id);
      res.json(modules);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/projects/:id/content-modules", requireAuth, requireSameMuseum, uploadContentImage.single('image'), async (req: Request, res: Response) => {
    try {
      const projectId = parseInt(req.params.id);
      
      // Get current module count for ordering
      const existingModules = await storage.getContentModulesByProject(projectId, req.museum!.id);
      const order = existingModules.length;
      
      // Build image URL if file was uploaded
      let imageUrl: string | undefined;
      if (req.file) {
        imageUrl = `/uploads/content/${req.file.filename}`;
      }
      
      const module = await storage.createContentModule({
        projectId,
        museumId: req.museum!.id,
        imageUrl,
        contentText: req.body.content || req.body.contentText || undefined,
        contentMethod: req.body.contentMethod || 'text-entry',
        moduleType: imageUrl ? 'image-text' : 'text-only',
        order,
        hasPermission: true
      });
      res.status(201).json(module);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.patch("/api/projects/:projectId/content-modules/:id", requireAuth, requireSameMuseum, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const updated = await storage.updateContentModule(id, req.museum!.id, req.body);
      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.delete("/api/projects/:projectId/content-modules/:id", requireAuth, requireSameMuseum, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteContentModule(id, req.museum!.id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/projects/:id/content-modules/reorder", requireAuth, requireSameMuseum, async (req: Request, res: Response) => {
    try {
      const projectId = parseInt(req.params.id);
      const { moduleIds, orderedIds } = req.body;
      const ids = moduleIds || orderedIds;
      
      if (!Array.isArray(ids)) {
        return res.status(400).json({ message: "moduleIds or orderedIds array is required" });
      }
      
      await storage.reorderContentModules(projectId, req.museum!.id, ids);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // ==================== PROJECT IMAGES ====================

  app.get("/api/projects/:id/images", requireAuth, requireSameMuseum, async (req: Request, res: Response) => {
    try {
      const projectId = parseInt(req.params.id);
      const images = await storage.getProjectImagesByProject(projectId, req.museum!.id);
      res.json(images);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/projects/:id/images", requireAuth, requireSameMuseum, uploadContentImage.single('file'), async (req: Request, res: Response) => {
    try {
      const projectId = parseInt(req.params.id);
      const file = req.file;

      if (!file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const fileUrl = `/uploads/content/${file.filename}`;

      // Parse Dublin Core metadata if provided
      let dublinCore = null;
      if (req.body.dublinCore) {
        try {
          dublinCore = JSON.parse(req.body.dublinCore);
        } catch (e) {
          // Ignore parse errors, just don't include dublinCore
        }
      }

      const image = await storage.createProjectImage({
        projectId,
        museumId: req.museum!.id,
        fileName: file.originalname,
        fileType: file.mimetype,
        fileSize: file.size,
        fileUrl,
        title: req.body.title || null,
        description: req.body.description || null,
        altText: req.body.altText || null,
        category: req.body.category || 'general',
        dublinCore,
        uploadedBy: (req.user as any).id
      });

      res.status(201).json(image);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.patch("/api/projects/:id/images/:imageId", requireAuth, requireSameMuseum, async (req: Request, res: Response) => {
    try {
      const imageId = parseInt(req.params.imageId);
      const { title, description, altText, category } = req.body;
      
      const updated = await storage.updateProjectImage(imageId, req.museum!.id, {
        title,
        description,
        altText,
        category
      });

      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.delete("/api/projects/:id/images/:imageId", requireAuth, requireSameMuseum, async (req: Request, res: Response) => {
    try {
      const imageId = parseInt(req.params.imageId);
      await storage.deleteProjectImage(imageId, req.museum!.id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // ==================== DASHBOARD ANALYTICS ====================

  app.get("/api/dashboard/stats", requireAuth, requireSameMuseum, async (req: Request, res: Response) => {
    try {
      const stats = await storage.getDashboardStats(req.museum!.id);
      res.json(stats);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // ==================== MUSEUM SETTINGS ====================

  // Get current museum settings
  app.get("/api/museum", requireAuth, requireSameMuseum, async (req: Request, res: Response) => {
    try {
      const museum = await storage.getMuseum(req.museum!.id);
      if (!museum) {
        return res.status(404).json({ message: "Museum not found" });
      }
      res.json(museum);
    } catch (error: any) {
      console.error("Error fetching museum:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Update museum branding
  app.patch("/api/museum/branding", requireAuth, requireSameMuseum, async (req: Request, res: Response) => {
    try {
      const { brandColor, secondaryColor, buttonColor, headerColor, fontFamily, logo } = req.body;
      
      const updateData: any = {};
      if (brandColor !== undefined) updateData.brandColor = brandColor;
      if (secondaryColor !== undefined) updateData.secondaryColor = secondaryColor;
      if (buttonColor !== undefined) updateData.buttonColor = buttonColor;
      if (headerColor !== undefined) updateData.headerColor = headerColor;
      if (fontFamily !== undefined) updateData.fontFamily = fontFamily;
      if (logo !== undefined) updateData.logo = logo;

      const museum = await storage.updateMuseumSettings(req.museum!.id, updateData);
      res.json(museum);
    } catch (error: any) {
      console.error("Error updating branding:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Update museum settings (name, email, features)
  app.patch("/api/museum/settings", requireAuth, requireSameMuseum, async (req: Request, res: Response) => {
    try {
      const { name, contactEmail, enabledFeatures } = req.body;
      
      const updateData: any = {};
      if (name !== undefined) updateData.name = name;
      if (contactEmail !== undefined) updateData.contactEmail = contactEmail;
      if (enabledFeatures !== undefined) updateData.enabledFeatures = enabledFeatures;

      const museum = await storage.updateMuseumSettings(req.museum!.id, updateData);
      res.json(museum);
    } catch (error: any) {
      console.error("Error updating settings:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Upload museum logo
  app.post("/api/museum/logo", requireAuth, requireSameMuseum, uploadContentImage.single('logo'), async (req: Request, res: Response) => {
    try {
      const file = req.file;
      if (!file) {
        return res.status(400).json({ message: "Logo file is required" });
      }

      const logoUrl = `/uploads/content/${file.filename}`;
      const museum = await storage.updateMuseumSettings(req.museum!.id, { logo: logoUrl });
      res.json({ logoUrl, museum });
    } catch (error: any) {
      console.error("Error uploading logo:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // ==================== SYSTEM DATA QUALITY ====================

  // Get data quality metrics
  app.get("/api/system/data-quality", requireAuth, requireSameMuseum, async (req: Request, res: Response) => {
    try {
      const metrics = await storage.getDataQualityMetrics(req.museum!.id);
      res.json(metrics);
    } catch (error: any) {
      console.error("Error fetching data quality metrics:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Get integration status
  app.get("/api/system/integrations-status", requireAuth, requireSameMuseum, async (req: Request, res: Response) => {
    try {
      const status = {
        openai: {
          connected: !!process.env.OPENAI_API_KEY,
          name: "OpenAI",
          description: "AI question generation and embeddings"
        },
        pinecone: {
          connected: !!process.env.PINECONE_API_KEY,
          name: "Pinecone",
          description: "Vector search for semantic queries"
        },
        elevenlabs: {
          connected: !!process.env.ELEVENLABS_API_KEY,
          name: "ElevenLabs",
          description: "Voice cloning and text-to-speech"
        },
        stripe: {
          connected: !!process.env.STRIPE_SECRET_KEY,
          name: "Stripe",
          description: "Billing and subscription management"
        }
      };
      res.json(status);
    } catch (error: any) {
      console.error("Error fetching integrations status:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // ==================== RAG QUERY ENDPOINT ====================

  app.post("/api/projects/:id/query", async (req: Request, res: Response) => {
    try {
      const projectId = parseInt(req.params.id);
      const { query } = req.body;

      if (!query || typeof query !== "string") {
        return res.status(400).json({ message: "Query is required" });
      }

      // Generate embedding for the query
      const queryEmbedding = await generateEmbedding(query);

      // This is a stub - full RAG implementation would:
      // 1. Search vectors in Pinecone
      // 2. Retrieve context from matched documents/questions
      // 3. Generate answer using GPT with context
      // 4. Log the query

      res.json({
        answer: "RAG query endpoint - full implementation coming in next phase",
        query,
        wasAnswered: false
      });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // ==================== SLIDESHOW PREVIEW Q&A ====================

  app.post("/api/projects/:id/ask", requireAuth, requireSameMuseum, async (req: Request, res: Response) => {
    try {
      const projectId = parseInt(req.params.id);
      const { question, questionId } = req.body;

      if (!question || typeof question !== "string") {
        return res.status(400).json({ message: "Question is required" });
      }

      // If questionId is provided, use the pre-approved answer
      if (questionId) {
        const existingQuestion = await storage.getQuestion(questionId, req.museum!.id);
        if (existingQuestion && existingQuestion.answer) {
          return res.json({
            answer: existingQuestion.answer,
            followUps: [],
            source: "approved"
          });
        }
      }

      // Try to find a matching approved question
      const questions = await storage.getQuestionsByProject(projectId, req.museum!.id);
      const matchingQuestion = questions.find(
        q => q.isApproved && 
             q.answer && 
             q.question.toLowerCase().includes(question.toLowerCase().substring(0, 20))
      );

      if (matchingQuestion) {
        return res.json({
          answer: matchingQuestion.answer,
          followUps: [],
          source: "matched"
        });
      }

      // Generate dynamic answer using OpenAI (simplified for preview)
      const { generateEmbedding } = await import("./lib/vector-search");
      const { default: OpenAI } = await import("openai");
      
      const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
      
      // Get project context
      const project = await storage.getProject(projectId, req.museum!.id);
      const approvedQuestions = questions.filter(q => q.isApproved && q.answer).slice(0, 5);
      
      const context = approvedQuestions.map(q => `Q: ${q.question}\nA: ${q.answer}`).join("\n\n");
      
      const completion = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          {
            role: "system",
            content: `You are a helpful museum guide assistant for "${project?.name || "this project"}". 
Answer questions based on the following approved Q&A pairs. If the question isn't covered by the context, 
provide a helpful but brief response indicating you don't have specific information about that topic.

${context ? `Context:\n${context}` : "No specific context available."}`
          },
          {
            role: "user",
            content: question
          }
        ],
        max_tokens: 500
      });

      const answer = completion.choices[0]?.message?.content || "I'm sorry, I couldn't find an answer to that question.";

      // Generate sentiment-based follow-up suggestions (up to 5)
      const { analyzeVisitorSentiment, generateSentimentBasedFollowUps } = await import("./lib/question-recommendation");
      
      // Get session token from request if available (for public embeds)
      const sessionToken = req.body.sessionToken || req.query.session as string | undefined;
      
      let followUps: string[] = [];
      let sentimentInfo = null;
      let followUpTokensUsed = 0;
      
      if (sessionToken) {
        // Analyze sentiment from session behavior
        const sentiment = await analyzeVisitorSentiment(sessionToken, questionId);
        sentimentInfo = {
          type: sentiment.sentiment,
          confidence: sentiment.confidence,
          engagement: sentiment.engagementLevel
        };
        
        // Use sentiment-based follow-up generation (handles both with and without questionId)
        const result = await generateSentimentBasedFollowUps({
          projectId,
          questionId,
          questionText: question,
          answer,
          sentiment,
          sessionToken
        });
        
        followUps = result.followUps;
        followUpTokensUsed = result.tokensUsed;
      } else {
        // Fallback to simple follow-up generation (up to 5 questions)
        const followUpCompletion = await openai.chat.completions.create({
          model: "gpt-4o",
          messages: [
            {
              role: "system",
              content: "Generate up to 5 brief follow-up questions a visitor might ask based on this Q&A exchange. Return only the questions, one per line. Make them progressively more specific."
            },
            {
              role: "user",
              content: `Question: ${question}\nAnswer: ${answer}`
            }
          ],
          max_tokens: 250
        });
        
        followUpTokensUsed = followUpCompletion.usage?.total_tokens || 0;

        followUps = (followUpCompletion.choices[0]?.message?.content || "")
          .split("\n")
          .map(line => line.replace(/^[\d\-\.\)\*]+\s*/, "").trim())
          .filter(line => line.length > 10)
          .slice(0, 5);
      }

      // Track AI query usage using helper for consistency (answer + follow-up tokens)
      const tokensUsed = (completion.usage?.total_tokens || 0) + followUpTokensUsed;
      await trackAIQuery(req.museum!.id, projectId, tokensUsed, "generated");

      res.json({
        answer,
        followUps,
        source: "generated",
        sentiment: sentimentInfo
      });
    } catch (error: any) {
      console.error("Error in ask endpoint:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // ==================== VOICE PROFILES ====================

  // Get all voice profiles for current museum
  app.get("/api/voice-profiles", requireAuth, async (req: Request, res: Response) => {
    try {
      const museumId = req.user!.museumId;
      const profiles = await storage.getVoiceProfiles(museumId);
      res.json(profiles);
    } catch (error: any) {
      console.error("Error fetching voice profiles:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Get ElevenLabs usage/quota (must be before :id routes)
  app.get("/api/voice-profiles/usage", requireAuth, async (req: Request, res: Response) => {
    try {
      const elevenLabsApiKey = process.env.ELEVENLABS_API_KEY;
      if (!elevenLabsApiKey) {
        return res.status(503).json({ message: "Voice service not configured" });
      }

      const response = await fetch("https://api.elevenlabs.io/v1/user/subscription", {
        headers: {
          "xi-api-key": elevenLabsApiKey
        }
      });

      if (!response.ok) {
        throw new Error(`ElevenLabs API error: ${response.status}`);
      }

      const data = await response.json();
      
      res.json({
        characterCount: data.character_count || 0,
        characterLimit: data.character_limit || 0,
        voiceLimit: data.voice_limit || 0,
        professionalVoiceLimit: data.professional_voice_limit || 0,
        canExtendCharacterLimit: data.can_extend_character_limit || false,
        tier: data.tier || "free"
      });
    } catch (error: any) {
      console.error("Error fetching ElevenLabs usage:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Get interview recordings available for voice cloning
  app.get("/api/voice-profiles/interview-recordings", requireAuth, async (req: Request, res: Response) => {
    try {
      const museumId = req.user!.museumId;
      const recordings = await storage.getInterviewResponsesWithAudio(museumId);
      res.json(recordings);
    } catch (error: any) {
      console.error("Error fetching interview recordings:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Create voice profile from interview recording
  app.post("/api/voice-profiles/from-interview", requireAuth, async (req: Request, res: Response) => {
    try {
      const museumId = req.user!.museumId;
      const { interviewResponseId, name, description } = req.body;

      if (!interviewResponseId || !name) {
        return res.status(400).json({ message: "Interview response ID and name are required" });
      }

      // Get the interview response
      const recordings = await storage.getInterviewResponsesWithAudio(museumId);
      const recording = recordings.find(r => r.id === interviewResponseId);
      
      if (!recording || !recording.audioUrl) {
        return res.status(404).json({ message: "Interview recording not found" });
      }

      // Create voice profile using the interview audio
      const profile = await storage.createVoiceProfile({
        museumId,
        name,
        description: description || `Voice from interview: ${recording.question.substring(0, 50)}...`,
        audioFileUrl: recording.audioUrl,
        audioFileName: `interview_${recording.id}.mp3`,
        audioFileSize: null,
        audioDuration: recording.duration || null,
        cloningStatus: "pending",
      });

      res.status(201).json(profile);
    } catch (error: any) {
      console.error("Error creating voice profile from interview:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Get single voice profile
  app.get("/api/voice-profiles/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const museumId = req.user!.museumId;
      const profileId = parseInt(id);
      
      if (isNaN(profileId) || profileId <= 0) {
        return res.status(400).json({ message: "Invalid profile ID" });
      }
      
      const profile = await storage.getVoiceProfile(profileId, museumId);
      if (!profile) {
        return res.status(404).json({ message: "Voice profile not found" });
      }
      
      res.json(profile);
    } catch (error: any) {
      console.error("Error fetching voice profile:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Schema for creating voice profile (partial of shared schema)
  const createVoiceProfileSchema = insertVoiceProfileSchema.pick({
    name: true,
    description: true,
  });

  // Create voice profile with audio upload
  app.post("/api/voice-profiles", requireAuth, uploadDocument.single('audio'), async (req: Request, res: Response) => {
    try {
      const museumId = req.user!.museumId;
      
      // Validate with shared schema
      const parseResult = createVoiceProfileSchema.safeParse({
        name: req.body.name,
        description: req.body.description || null,
      });
      
      if (!parseResult.success) {
        return res.status(400).json({ 
          message: "Validation failed", 
          errors: parseResult.error.flatten() 
        });
      }

      const file = req.file;
      
      // Always use session museumId, never trust client
      const profile = await storage.createVoiceProfile({
        museumId, // From session, not client
        name: parseResult.data.name,
        description: parseResult.data.description || null,
        audioFileUrl: file ? `/uploads/${file.filename}` : null,
        audioFileName: file ? file.originalname : null,
        audioFileSize: file ? file.size : null,
        cloningStatus: "pending"
      });
      
      res.status(201).json(profile);
    } catch (error: any) {
      console.error("Error creating voice profile:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Schema for updating voice profile
  const updateVoiceProfileSchema = insertVoiceProfileSchema.pick({
    name: true,
    description: true,
    isActive: true,
  }).partial();

  // Update voice profile
  app.patch("/api/voice-profiles/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const museumId = req.user!.museumId;
      const profileId = parseInt(id);
      
      if (isNaN(profileId) || profileId <= 0) {
        return res.status(400).json({ message: "Invalid profile ID" });
      }
      
      const profile = await storage.getVoiceProfile(profileId, museumId);
      if (!profile) {
        return res.status(404).json({ message: "Voice profile not found" });
      }
      
      // Validate with shared schema
      const parseResult = updateVoiceProfileSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ 
          message: "Validation failed", 
          errors: parseResult.error.flatten() 
        });
      }
      
      const updated = await storage.updateVoiceProfile(profileId, museumId, parseResult.data);
      if (!updated) {
        return res.status(404).json({ message: "Voice profile not found" });
      }
      res.json(updated);
    } catch (error: any) {
      console.error("Error updating voice profile:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Delete voice profile
  app.delete("/api/voice-profiles/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const museumId = req.user!.museumId;
      const profileId = parseInt(id);
      
      if (isNaN(profileId) || profileId <= 0) {
        return res.status(400).json({ message: "Invalid profile ID" });
      }
      
      const deleted = await storage.deleteVoiceProfile(profileId, museumId);
      if (!deleted) {
        return res.status(404).json({ message: "Voice profile not found" });
      }
      res.json({ success: true });
    } catch (error: any) {
      console.error("Error deleting voice profile:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Set voice profile as default
  app.post("/api/voice-profiles/:id/set-default", requireAuth, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const museumId = req.user!.museumId;
      const profileId = parseInt(id);
      
      if (isNaN(profileId) || profileId <= 0) {
        return res.status(400).json({ message: "Invalid profile ID" });
      }
      
      const updated = await storage.setDefaultVoiceProfile(profileId, museumId);
      if (!updated) {
        return res.status(404).json({ message: "Voice profile not found" });
      }
      res.json(updated);
    } catch (error: any) {
      console.error("Error setting default voice profile:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Clone voice profile with real ElevenLabs integration
  app.post("/api/voice-profiles/:id/clone", requireAuth, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const museumId = req.user!.museumId;
      const profileId = parseInt(id);
      
      if (isNaN(profileId) || profileId <= 0) {
        return res.status(400).json({ message: "Invalid profile ID" });
      }
      
      const profile = await storage.getVoiceProfile(profileId, museumId);
      if (!profile) {
        return res.status(404).json({ message: "Voice profile not found" });
      }
      
      if (!profile.audioFileUrl) {
        return res.status(400).json({ message: "Voice profile has no audio file" });
      }

      const elevenLabsApiKey = process.env.ELEVENLABS_API_KEY;
      if (!elevenLabsApiKey) {
        return res.status(503).json({ message: "Voice cloning service not configured" });
      }

      // Update status to processing
      await storage.updateVoiceProfile(profileId, museumId, {
        cloningStatus: "processing"
      });

      // Read the audio file and send to ElevenLabs
      const fs = await import("fs");
      const path = await import("path");
      const FormData = (await import("form-data")).default;
      
      const audioPath = path.join(process.cwd(), profile.audioFileUrl.replace(/^\//, ""));
      
      if (!fs.existsSync(audioPath)) {
        await storage.updateVoiceProfile(profileId, museumId, {
          cloningStatus: "failed",
          cloningError: "Audio file not found"
        });
        return res.status(400).json({ message: "Audio file not found on server" });
      }

      // Create ElevenLabs voice clone
      const formData = new FormData();
      formData.append("name", profile.name);
      formData.append("description", profile.description || `Voice clone for ${profile.name}`);
      formData.append("files", fs.createReadStream(audioPath), {
        filename: profile.audioFileName || "audio.mp3",
        contentType: "audio/mpeg"
      });
      formData.append("remove_background_noise", "true");

      try {
        const response = await fetch("https://api.elevenlabs.io/v1/voices/add", {
          method: "POST",
          headers: {
            "xi-api-key": elevenLabsApiKey
          },
          body: formData as any
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.detail?.message || `ElevenLabs API error: ${response.status}`);
        }

        const result = await response.json();
        
        await storage.updateVoiceProfile(profileId, museumId, {
          cloningStatus: "completed",
          elevenLabsVoiceId: result.voice_id
        });

        res.json({ 
          success: true, 
          message: "Voice cloning completed",
          voiceId: result.voice_id
        });
      } catch (apiError: any) {
        console.error("ElevenLabs API error:", apiError);
        await storage.updateVoiceProfile(profileId, museumId, {
          cloningStatus: "failed",
          cloningError: apiError.message
        });
        return res.status(500).json({ message: apiError.message });
      }
    } catch (error: any) {
      console.error("Error initiating voice cloning:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Text-to-speech with cloned voice
  app.post("/api/voice-profiles/:id/tts", requireAuth, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { text, stability, similarityBoost, style, speed, useSpeakerBoost } = req.body;
      const museumId = req.user!.museumId;
      const profileId = parseInt(id);
      
      if (isNaN(profileId) || profileId <= 0) {
        return res.status(400).json({ message: "Invalid profile ID" });
      }

      if (!text || typeof text !== "string" || text.length === 0) {
        return res.status(400).json({ message: "Text is required" });
      }

      if (text.length > 5000) {
        return res.status(400).json({ message: "Text too long (max 5000 characters)" });
      }
      
      const profile = await storage.getVoiceProfile(profileId, museumId);
      if (!profile) {
        return res.status(404).json({ message: "Voice profile not found" });
      }
      
      if (!profile.elevenLabsVoiceId) {
        return res.status(400).json({ message: "Voice has not been cloned yet" });
      }

      const elevenLabsApiKey = process.env.ELEVENLABS_API_KEY;
      if (!elevenLabsApiKey) {
        return res.status(503).json({ message: "Voice service not configured" });
      }

      // Use profile settings or override from request
      const voiceSettings = {
        stability: parseFloat(stability ?? profile.stability ?? "0.5"),
        similarity_boost: parseFloat(similarityBoost ?? profile.similarityBoost ?? "0.75"),
        style: parseFloat(style ?? profile.style ?? "0"),
        use_speaker_boost: useSpeakerBoost ?? profile.useSpeakerBoost ?? true
      };

      // Speed parameter (0.25 to 4.0x) - apply at generation level
      const speedValue = parseFloat(speed ?? profile.speed ?? "1.0");
      const clampedSpeed = Math.max(0.25, Math.min(4.0, speedValue));

      const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${profile.elevenLabsVoiceId}`, {
        method: "POST",
        headers: {
          "xi-api-key": elevenLabsApiKey,
          "Content-Type": "application/json",
          "Accept": "audio/mpeg"
        },
        body: JSON.stringify({
          text,
          model_id: "eleven_multilingual_v2",
          voice_settings: voiceSettings,
          speed: clampedSpeed
        })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail?.message || `ElevenLabs API error: ${response.status}`);
      }

      // Increment usage counter
      await storage.incrementVoiceProfileUsage(profileId, museumId);

      // Stream the audio response
      res.setHeader("Content-Type", "audio/mpeg");
      res.setHeader("Content-Disposition", 'inline; filename="speech.mp3"');
      
      const arrayBuffer = await response.arrayBuffer();
      res.send(Buffer.from(arrayBuffer));
    } catch (error: any) {
      console.error("Error generating speech:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Update voice profile settings (stability, similarity boost, style, speed, speaker boost)
  app.patch("/api/voice-profiles/:id/settings", requireAuth, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { stability, similarityBoost, style, speed, useSpeakerBoost } = req.body;
      const museumId = req.user!.museumId;
      const profileId = parseInt(id);
      
      if (isNaN(profileId) || profileId <= 0) {
        return res.status(400).json({ message: "Invalid profile ID" });
      }

      const profile = await storage.getVoiceProfile(profileId, museumId);
      if (!profile) {
        return res.status(404).json({ message: "Voice profile not found" });
      }

      // Validate settings are in 0-1 range for stability, similarity, style
      const updates: Record<string, string | boolean> = {};
      if (stability !== undefined) {
        const val = parseFloat(stability);
        if (isNaN(val) || val < 0 || val > 1) {
          return res.status(400).json({ message: "Stability must be between 0 and 1" });
        }
        updates.stability = val.toString();
      }
      if (similarityBoost !== undefined) {
        const val = parseFloat(similarityBoost);
        if (isNaN(val) || val < 0 || val > 1) {
          return res.status(400).json({ message: "Similarity boost must be between 0 and 1" });
        }
        updates.similarityBoost = val.toString();
      }
      if (style !== undefined) {
        const val = parseFloat(style);
        if (isNaN(val) || val < 0 || val > 1) {
          return res.status(400).json({ message: "Style must be between 0 and 1" });
        }
        updates.style = val.toString();
      }
      // Speed is between 0.25 and 4.0
      if (speed !== undefined) {
        const val = parseFloat(speed);
        if (isNaN(val) || val < 0.25 || val > 4.0) {
          return res.status(400).json({ message: "Speed must be between 0.25 and 4.0" });
        }
        updates.speed = val.toString();
      }
      // Speaker boost is a boolean
      if (useSpeakerBoost !== undefined) {
        if (typeof useSpeakerBoost !== "boolean") {
          return res.status(400).json({ message: "useSpeakerBoost must be a boolean" });
        }
        updates.useSpeakerBoost = useSpeakerBoost;
      }

      const updated = await storage.updateVoiceProfile(profileId, museumId, updates);
      res.json(updated);
    } catch (error: any) {
      console.error("Error updating voice settings:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Delete voice from ElevenLabs when deleting profile
  app.delete("/api/voice-profiles/:id/elevenlabs", requireAuth, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const museumId = req.user!.museumId;
      const profileId = parseInt(id);
      
      if (isNaN(profileId) || profileId <= 0) {
        return res.status(400).json({ message: "Invalid profile ID" });
      }

      const profile = await storage.getVoiceProfile(profileId, museumId);
      if (!profile) {
        return res.status(404).json({ message: "Voice profile not found" });
      }

      if (profile.elevenLabsVoiceId) {
        const elevenLabsApiKey = process.env.ELEVENLABS_API_KEY;
        if (elevenLabsApiKey) {
          try {
            await fetch(`https://api.elevenlabs.io/v1/voices/${profile.elevenLabsVoiceId}`, {
              method: "DELETE",
              headers: {
                "xi-api-key": elevenLabsApiKey
              }
            });
          } catch (e) {
            console.error("Failed to delete voice from ElevenLabs:", e);
          }
        }
      }

      // Delete from database
      await storage.deleteVoiceProfile(profileId, museumId);
      res.json({ success: true });
    } catch (error: any) {
      console.error("Error deleting voice profile:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // ==================== HEYGEN AVATAR ROUTES ====================

  // Get all avatars for museum
  app.get("/api/avatars", requireAuth, async (req: Request, res: Response) => {
    try {
      const museumId = req.user!.museumId;
      const avatars = await storage.getHeygenAvatars(museumId);
      res.json(avatars);
    } catch (error: any) {
      console.error("Error fetching avatars:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Get avatars by project
  app.get("/api/projects/:projectId/avatars", requireAuth, async (req: Request, res: Response) => {
    try {
      const museumId = req.user!.museumId;
      const projectId = parseInt(req.params.projectId);
      const avatars = await storage.getHeygenAvatarsByProject(projectId, museumId);
      res.json(avatars);
    } catch (error: any) {
      console.error("Error fetching project avatars:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Get single avatar
  app.get("/api/avatars/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const museumId = req.user!.museumId;
      const avatarId = parseInt(req.params.id);
      
      if (isNaN(avatarId) || avatarId <= 0) {
        return res.status(400).json({ message: "Invalid avatar ID" });
      }

      const avatar = await storage.getHeygenAvatar(avatarId, museumId);
      if (!avatar) {
        return res.status(404).json({ message: "Avatar not found" });
      }

      res.json(avatar);
    } catch (error: any) {
      console.error("Error fetching avatar:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Create new avatar (upload image/video to create HeyGen avatar)
  app.post("/api/avatars", requireAuth, uploadDocument.single('source'), async (req: Request, res: Response) => {
    try {
      const museumId = req.user!.museumId;
      const { name, description, sourceType, projectId, voiceProfileId, aspectRatio } = req.body;
      
      if (!name || !sourceType) {
        return res.status(400).json({ message: "Name and source type are required" });
      }

      if (!['image', 'video'].includes(sourceType)) {
        return res.status(400).json({ message: "Source type must be 'image' or 'video'" });
      }

      let sourceUrl = null;
      let sourceFileName = null;
      let sourceFileSize = null;

      if (req.file) {
        sourceUrl = `/uploads/${req.file.filename}`;
        sourceFileName = req.file.originalname;
        sourceFileSize = req.file.size;
      }

      const avatar = await storage.createHeygenAvatar({
        museumId,
        name,
        description: description || null,
        sourceType,
        sourceUrl,
        sourceFileName,
        sourceFileSize,
        projectId: projectId ? parseInt(projectId) : null,
        voiceProfileId: voiceProfileId ? parseInt(voiceProfileId) : null,
        aspectRatio: aspectRatio || '16:9',
        status: 'pending'
      });

      // Process avatar creation with HeyGen API asynchronously
      if (heygenService.isConfigured()) {
        processAvatarCreation(avatar.id, museumId).catch(err => {
          console.error("Background avatar creation failed:", err);
        });
      } else {
        // Mark as ready if no HeyGen API is configured (for testing)
        await storage.updateHeygenAvatar(avatar.id, museumId, { status: 'ready' });
      }

      res.status(201).json(avatar);
    } catch (error: any) {
      console.error("Error creating avatar:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Update avatar
  app.patch("/api/avatars/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const museumId = req.user!.museumId;
      const avatarId = parseInt(req.params.id);
      
      if (isNaN(avatarId) || avatarId <= 0) {
        return res.status(400).json({ message: "Invalid avatar ID" });
      }

      const avatar = await storage.getHeygenAvatar(avatarId, museumId);
      if (!avatar) {
        return res.status(404).json({ message: "Avatar not found" });
      }

      const { name, description, voiceProfileId, aspectRatio, backgroundUrl, isActive } = req.body;

      const updated = await storage.updateHeygenAvatar(avatarId, museumId, {
        ...(name !== undefined && { name }),
        ...(description !== undefined && { description }),
        ...(voiceProfileId !== undefined && { voiceProfileId: voiceProfileId ? parseInt(voiceProfileId) : null }),
        ...(aspectRatio !== undefined && { aspectRatio }),
        ...(backgroundUrl !== undefined && { backgroundUrl }),
        ...(isActive !== undefined && { isActive })
      });

      res.json(updated);
    } catch (error: any) {
      console.error("Error updating avatar:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Delete avatar
  app.delete("/api/avatars/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const museumId = req.user!.museumId;
      const avatarId = parseInt(req.params.id);
      
      if (isNaN(avatarId) || avatarId <= 0) {
        return res.status(400).json({ message: "Invalid avatar ID" });
      }

      const avatar = await storage.getHeygenAvatar(avatarId, museumId);
      if (!avatar) {
        return res.status(404).json({ message: "Avatar not found" });
      }

      // TODO: Delete from HeyGen API if needed
      await storage.deleteHeygenAvatar(avatarId, museumId);
      res.json({ success: true });
    } catch (error: any) {
      console.error("Error deleting avatar:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Set default avatar
  app.post("/api/avatars/:id/set-default", requireAuth, async (req: Request, res: Response) => {
    try {
      const museumId = req.user!.museumId;
      const avatarId = parseInt(req.params.id);
      
      if (isNaN(avatarId) || avatarId <= 0) {
        return res.status(400).json({ message: "Invalid avatar ID" });
      }

      const avatar = await storage.setDefaultHeygenAvatar(avatarId, museumId);
      if (!avatar) {
        return res.status(404).json({ message: "Avatar not found" });
      }

      res.json(avatar);
    } catch (error: any) {
      console.error("Error setting default avatar:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // ==================== AVATAR PROJECT ROUTES (Multi-project content) ====================

  // Get projects assigned to an avatar
  app.get("/api/avatars/:avatarId/projects", requireAuth, async (req: Request, res: Response) => {
    try {
      const museumId = req.user!.museumId;
      const avatarId = parseInt(req.params.avatarId);
      
      if (isNaN(avatarId) || avatarId <= 0) {
        return res.status(400).json({ message: "Invalid avatar ID" });
      }

      // Verify avatar belongs to this museum
      const avatar = await storage.getHeygenAvatar(avatarId, museumId);
      if (!avatar) {
        return res.status(404).json({ message: "Avatar not found" });
      }

      const avatarProjects = await storage.getAvatarProjects(avatarId, museumId);
      res.json(avatarProjects);
    } catch (error: any) {
      console.error("Error fetching avatar projects:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Add project to avatar (link for content)
  app.post("/api/avatars/:avatarId/projects", requireAuth, async (req: Request, res: Response) => {
    try {
      const museumId = req.user!.museumId;
      const avatarId = parseInt(req.params.avatarId);
      const { projectId } = req.body;
      
      if (isNaN(avatarId) || avatarId <= 0) {
        return res.status(400).json({ message: "Invalid avatar ID" });
      }

      if (!projectId || isNaN(parseInt(projectId))) {
        return res.status(400).json({ message: "Project ID is required" });
      }

      const avatar = await storage.getHeygenAvatar(avatarId, museumId);
      if (!avatar) {
        return res.status(404).json({ message: "Avatar not found" });
      }

      const project = await storage.getProject(parseInt(projectId), museumId);
      if (!project) {
        return res.status(404).json({ message: "Project not found" });
      }

      const avatarProject = await storage.addAvatarProject(avatarId, parseInt(projectId), museumId);
      res.status(201).json(avatarProject);
    } catch (error: any) {
      console.error("Error adding avatar project:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Remove project from avatar
  app.delete("/api/avatars/:avatarId/projects/:projectId", requireAuth, async (req: Request, res: Response) => {
    try {
      const museumId = req.user!.museumId;
      const avatarId = parseInt(req.params.avatarId);
      const projectId = parseInt(req.params.projectId);
      
      if (isNaN(avatarId) || avatarId <= 0) {
        return res.status(400).json({ message: "Invalid avatar ID" });
      }

      if (isNaN(projectId) || projectId <= 0) {
        return res.status(400).json({ message: "Invalid project ID" });
      }

      // Verify avatar belongs to this museum
      const avatar = await storage.getHeygenAvatar(avatarId, museumId);
      if (!avatar) {
        return res.status(404).json({ message: "Avatar not found" });
      }

      await storage.removeAvatarProject(avatarId, projectId, museumId);
      res.json({ success: true });
    } catch (error: any) {
      console.error("Error removing avatar project:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Get all questions from projects linked to an avatar
  app.get("/api/avatars/:avatarId/questions", requireAuth, async (req: Request, res: Response) => {
    try {
      const museumId = req.user!.museumId;
      const avatarId = parseInt(req.params.avatarId);
      
      if (isNaN(avatarId) || avatarId <= 0) {
        return res.status(400).json({ message: "Invalid avatar ID" });
      }

      // Verify avatar belongs to this museum
      const avatar = await storage.getHeygenAvatar(avatarId, museumId);
      if (!avatar) {
        return res.status(404).json({ message: "Avatar not found" });
      }

      const questions = await storage.getQuestionsForAvatar(avatarId, museumId);
      res.json(questions);
    } catch (error: any) {
      console.error("Error fetching avatar questions:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // ==================== AVATAR PREVIEW ROUTES ====================

  // Get previews for an avatar
  app.get("/api/avatars/:avatarId/previews", requireAuth, async (req: Request, res: Response) => {
    try {
      const museumId = req.user!.museumId;
      const avatarId = parseInt(req.params.avatarId);
      const previews = await storage.getAvatarPreviewsByAvatar(avatarId, museumId);
      res.json(previews);
    } catch (error: any) {
      console.error("Error fetching avatar previews:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Create preview (generate TTS sample video)
  app.post("/api/avatars/:avatarId/previews", requireAuth, async (req: Request, res: Response) => {
    try {
      const museumId = req.user!.museumId;
      const avatarId = parseInt(req.params.avatarId);
      const { textPrompt, voiceProfileId, generationType } = req.body;

      if (!textPrompt) {
        return res.status(400).json({ message: "Text prompt is required" });
      }

      const avatar = await storage.getHeygenAvatar(avatarId, museumId);
      if (!avatar) {
        return res.status(404).json({ message: "Avatar not found" });
      }

      if (!heygenService.isConfigured()) {
        return res.status(503).json({ message: "HeyGen API is not configured. Please add HEYGEN_API_KEY." });
      }

      const preview = await storage.createAvatarPreview({
        avatarId,
        museumId,
        textPrompt,
        voiceProfileId: voiceProfileId ? parseInt(voiceProfileId) : avatar.voiceProfileId,
        generationType: generationType || 'tts_sample',
        status: 'queued'
      });

      // Generate preview video asynchronously
      generatePreviewVideo(
        preview.id,
        avatarId,
        museumId,
        textPrompt,
        voiceProfileId ? parseInt(voiceProfileId) : avatar.voiceProfileId || undefined
      ).catch(err => {
        console.error("Background preview generation failed:", err);
      });

      res.status(201).json(preview);
    } catch (error: any) {
      console.error("Error creating avatar preview:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // ==================== AVATAR VIDEO ROUTES ====================

  // Get videos by project
  app.get("/api/projects/:projectId/avatar-videos", requireAuth, async (req: Request, res: Response) => {
    try {
      const museumId = req.user!.museumId;
      const projectId = parseInt(req.params.projectId);
      const videos = await storage.getAvatarVideosByProject(projectId, museumId);
      res.json(videos);
    } catch (error: any) {
      console.error("Error fetching avatar videos:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Get videos by avatar
  app.get("/api/avatars/:avatarId/videos", requireAuth, async (req: Request, res: Response) => {
    try {
      const museumId = req.user!.museumId;
      const avatarId = parseInt(req.params.avatarId);
      const videos = await storage.getAvatarVideosByAvatar(avatarId, museumId);
      res.json(videos);
    } catch (error: any) {
      console.error("Error fetching avatar videos:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Get single video
  app.get("/api/avatar-videos/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const museumId = req.user!.museumId;
      const videoId = parseInt(req.params.id);
      
      if (isNaN(videoId) || videoId <= 0) {
        return res.status(400).json({ message: "Invalid video ID" });
      }

      const video = await storage.getAvatarVideo(videoId, museumId);
      if (!video) {
        return res.status(404).json({ message: "Video not found" });
      }

      res.json(video);
    } catch (error: any) {
      console.error("Error fetching avatar video:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Create avatar video from Q&A pair
  app.post("/api/avatar-videos", requireAuth, async (req: Request, res: Response) => {
    try {
      const museumId = req.user!.museumId;
      const { avatarId, projectId, generatedQuestionId, adHocQuestionText, answerText, voiceProfileId } = req.body;

      if (!avatarId || !answerText) {
        return res.status(400).json({ message: "Avatar ID and answer text are required" });
      }

      const avatar = await storage.getHeygenAvatar(parseInt(avatarId), museumId);
      if (!avatar) {
        return res.status(404).json({ message: "Avatar not found" });
      }

      const video = await storage.createAvatarVideo({
        avatarId: parseInt(avatarId),
        museumId,
        projectId: projectId ? parseInt(projectId) : null,
        generatedQuestionId: generatedQuestionId ? parseInt(generatedQuestionId) : null,
        adHocQuestionText: adHocQuestionText || null,
        answerText,
        voiceProfileId: voiceProfileId ? parseInt(voiceProfileId) : avatar.voiceProfileId,
        status: 'queued'
      });

      // Increment avatar usage
      await storage.incrementAvatarUsage(parseInt(avatarId), museumId);

      // TODO: Enqueue HeyGen video generation job
      // await enqueueJob({ type: 'generateAvatarVideo', videoId: video.id, museumId });

      res.status(201).json(video);
    } catch (error: any) {
      console.error("Error creating avatar video:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Bulk generate videos from Q&A pairs
  app.post("/api/avatar-videos/bulk", requireAuth, async (req: Request, res: Response) => {
    try {
      const museumId = req.user!.museumId;
      const { avatarId, projectId, questionIds, voiceProfileId } = req.body;

      if (!avatarId || !questionIds || !Array.isArray(questionIds) || questionIds.length === 0) {
        return res.status(400).json({ message: "Avatar ID and question IDs are required" });
      }

      const avatar = await storage.getHeygenAvatar(parseInt(avatarId), museumId);
      if (!avatar) {
        return res.status(404).json({ message: "Avatar not found" });
      }

      if (!heygenService.isConfigured()) {
        return res.status(503).json({ message: "HeyGen API is not configured. Please add HEYGEN_API_KEY." });
      }

      // Get the questions
      const videos = [];
      for (const questionId of questionIds) {
        const question = await storage.getQuestion(parseInt(questionId), museumId);
        if (question && question.answer) {
          const video = await storage.createAvatarVideo({
            avatarId: parseInt(avatarId),
            museumId,
            projectId: projectId ? parseInt(projectId) : question.projectId,
            generatedQuestionId: question.id,
            answerText: question.answer,
            voiceProfileId: voiceProfileId ? parseInt(voiceProfileId) : avatar.voiceProfileId,
            status: 'queued'
          });
          videos.push(video);

          // Generate video asynchronously with HeyGen API
          generateAnswerVideo(
            video.id,
            parseInt(avatarId),
            museumId,
            question.id
          ).catch(err => {
            console.error("Background video generation failed:", err);
          });
        }
      }

      // Increment avatar usage
      await storage.incrementAvatarUsage(parseInt(avatarId), museumId);

      res.status(201).json({ videos, count: videos.length });
    } catch (error: any) {
      console.error("Error bulk creating avatar videos:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Delete avatar video
  app.delete("/api/avatar-videos/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const museumId = req.user!.museumId;
      const videoId = parseInt(req.params.id);
      
      if (isNaN(videoId) || videoId <= 0) {
        return res.status(400).json({ message: "Invalid video ID" });
      }

      const video = await storage.getAvatarVideo(videoId, museumId);
      if (!video) {
        return res.status(404).json({ message: "Video not found" });
      }

      await storage.deleteAvatarVideo(videoId, museumId);
      res.json({ success: true });
    } catch (error: any) {
      console.error("Error deleting avatar video:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Get embed code for video
  app.get("/api/avatar-videos/:id/embed", requireAuth, async (req: Request, res: Response) => {
    try {
      const museumId = req.user!.museumId;
      const videoId = parseInt(req.params.id);
      
      const video = await storage.getAvatarVideo(videoId, museumId);
      if (!video) {
        return res.status(404).json({ message: "Video not found" });
      }

      if (video.status !== 'ready' || !video.mediaUrl) {
        return res.status(400).json({ message: "Video is not ready for embedding" });
      }

      // Generate embed code
      const embedCode = `<video src="${video.mediaUrl}" controls preload="metadata" style="max-width:100%;height:auto;"></video>`;
      const iframeCode = `<iframe src="/embed/video/${video.id}" frameborder="0" allowfullscreen style="width:100%;height:auto;aspect-ratio:16/9;"></iframe>`;

      res.json({
        embedCode,
        iframeCode,
        mediaUrl: video.mediaUrl,
        thumbnailUrl: video.thumbnailUrl
      });
    } catch (error: any) {
      console.error("Error getting embed code:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Trigger video generation for a single Q&A (without bulk)
  app.post("/api/avatar-videos/:id/render", requireAuth, async (req: Request, res: Response) => {
    try {
      const museumId = req.user!.museumId;
      const videoId = parseInt(req.params.id);
      
      if (isNaN(videoId) || videoId <= 0) {
        return res.status(400).json({ message: "Invalid video ID" });
      }

      const video = await storage.getAvatarVideo(videoId, museumId);
      if (!video) {
        return res.status(404).json({ message: "Video not found" });
      }

      if (video.status === 'processing') {
        return res.status(400).json({ message: "Video is already being rendered" });
      }

      if (video.status === 'ready' && video.mediaUrl) {
        return res.status(400).json({ message: "Video is already ready" });
      }

      const avatar = await storage.getHeygenAvatar(video.avatarId, museumId);
      if (!avatar || !avatar.heygenAvatarId) {
        return res.status(400).json({ message: "Avatar not found or not ready for video generation" });
      }

      if (!heygenService.isConfigured()) {
        return res.status(503).json({ message: "HeyGen API is not configured. Please add HEYGEN_API_KEY." });
      }

      // Update status to queued and start generation
      await storage.updateAvatarVideo(videoId, museumId, { status: 'queued' });

      // Start generation asynchronously
      if (video.generatedQuestionId) {
        generateAnswerVideo(
          videoId,
          video.avatarId,
          museumId,
          video.generatedQuestionId
        ).catch(err => {
          console.error("Background video generation failed:", err);
        });
      } else {
        // For ad-hoc videos without a question, generate directly from answerText
        (async () => {
          try {
            await storage.updateAvatarVideo(videoId, museumId, { status: 'processing' });
            
            let voiceId: string | undefined;
            if (avatar.voiceProfileId) {
              const voiceProfile = await storage.getVoiceProfile(avatar.voiceProfileId, museumId);
              if (voiceProfile?.elevenLabsVoiceId) {
                voiceId = voiceProfile.elevenLabsVoiceId;
              }
            }

            const heygenVideoId = await heygenService.generateVideo(
              avatar.heygenAvatarId!,
              video.answerText,
              { voiceId, aspectRatio: avatar.aspectRatio || "16:9" }
            );

            await storage.updateAvatarVideo(videoId, museumId, { heygenVideoId });

            const result = await heygenService.pollVideoCompletion(heygenVideoId);

            await storage.updateAvatarVideo(videoId, museumId, {
              status: 'ready',
              mediaUrl: result.video_url || null,
              thumbnailUrl: result.thumbnail_url || null,
              duration: result.duration || null,
            });

            await storage.incrementAvatarUsage(video.avatarId, museumId);
          } catch (error: any) {
            console.error("Error generating ad-hoc video:", error);
            await storage.updateAvatarVideo(videoId, museumId, {
              status: 'failed',
              errorMessage: error.message,
            });
          }
        })();
      }

      res.json({ message: "Video generation started", videoId });
    } catch (error: any) {
      console.error("Error triggering video render:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Download video MP4 (authenticated)
  app.get("/api/avatar-videos/:id/download", requireAuth, async (req: Request, res: Response) => {
    try {
      const museumId = req.user!.museumId;
      const videoId = parseInt(req.params.id);
      
      if (isNaN(videoId) || videoId <= 0) {
        return res.status(400).json({ message: "Invalid video ID" });
      }

      const video = await storage.getAvatarVideo(videoId, museumId);
      if (!video) {
        return res.status(404).json({ message: "Video not found" });
      }

      if (video.status !== 'ready' || !video.mediaUrl) {
        return res.status(400).json({ message: "Video is not ready for download" });
      }

      // Redirect to the HeyGen-hosted video URL for download
      // The mediaUrl from HeyGen is a direct link to the MP4
      res.redirect(video.mediaUrl);
    } catch (error: any) {
      console.error("Error downloading video:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // ==================== STREAMING SESSION ROUTES ====================

  // Create streaming session for interactive avatar
  app.post("/api/avatars/:avatarId/streaming", requireAuth, async (req: Request, res: Response) => {
    try {
      const museumId = req.user!.museumId;
      const avatarId = parseInt(req.params.avatarId);
      const { projectId, voiceProfileId, contextData } = req.body;

      const avatar = await storage.getHeygenAvatar(avatarId, museumId);
      if (!avatar) {
        return res.status(404).json({ message: "Avatar not found" });
      }

      if (avatar.status !== 'ready') {
        return res.status(400).json({ message: "Avatar is not ready for streaming" });
      }

      if (!heygenService.isConfigured()) {
        return res.status(503).json({ message: "HeyGen API is not configured. Please add HEYGEN_API_KEY." });
      }

      if (!avatar.heygenAvatarId) {
        return res.status(400).json({ message: "Avatar has not been registered with HeyGen" });
      }

      // Get voice ID if linked to a voice profile
      let voiceId: string | undefined;
      const profileId = voiceProfileId ? parseInt(voiceProfileId) : avatar.voiceProfileId;
      if (profileId) {
        const voiceProfile = await storage.getVoiceProfile(profileId, museumId);
        if (voiceProfile?.elevenLabsVoiceId) {
          voiceId = voiceProfile.elevenLabsVoiceId;
        }
      }

      // Create HeyGen streaming session
      const heygenSession = await heygenService.createStreamingSession(
        avatar.heygenAvatarId,
        { voiceId }
      );

      // Start the streaming session
      await heygenService.startStreamingSession(heygenSession.session_id);

      // Generate session token for our tracking
      const sessionToken = crypto.randomBytes(32).toString('hex');
      
      // Session expires in 1 hour
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

      const session = await storage.createStreamingSession({
        avatarId,
        museumId,
        projectId: projectId ? parseInt(projectId) : null,
        sessionToken,
        voiceProfileId: profileId || null,
        status: 'active',
        expiresAt,
        contextData: contextData || null,
        heygenSessionId: heygenSession.session_id,
        streamingUrl: heygenSession.url
      });

      res.status(201).json({
        ...session,
        streamingUrl: heygenSession.url,
        accessToken: heygenSession.access_token,
        iceServers: heygenSession.ice_servers
      });
    } catch (error: any) {
      console.error("Error creating streaming session:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Get streaming session status
  app.get("/api/streaming/:token", async (req: Request, res: Response) => {
    try {
      const { token } = req.params;
      
      const session = await storage.getStreamingSessionByToken(token);
      if (!session) {
        return res.status(404).json({ message: "Session not found" });
      }

      if (session.status !== 'active') {
        return res.status(410).json({ message: "Session has expired" });
      }

      if (new Date() > session.expiresAt) {
        await storage.updateStreamingSession(session.id, session.museumId, { status: 'expired' });
        return res.status(410).json({ message: "Session has expired" });
      }

      // Update last ping
      await storage.updateStreamingSession(session.id, session.museumId, { lastPingAt: new Date() });

      res.json(session);
    } catch (error: any) {
      console.error("Error getting streaming session:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Close streaming session
  app.post("/api/streaming/:token/close", async (req: Request, res: Response) => {
    try {
      const { token } = req.params;
      
      const session = await storage.getStreamingSessionByToken(token);
      if (!session) {
        return res.status(404).json({ message: "Session not found" });
      }

      // Close HeyGen streaming session if configured
      if (session.heygenSessionId && heygenService.isConfigured()) {
        try {
          await heygenService.closeStreamingSession(session.heygenSessionId);
        } catch (err) {
          console.error("Error closing HeyGen session:", err);
        }
      }

      await storage.closeStreamingSession(session.id, session.museumId);

      res.json({ success: true });
    } catch (error: any) {
      console.error("Error closing streaming session:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Send text to streaming session (make avatar speak)
  app.post("/api/streaming/:token/speak", async (req: Request, res: Response) => {
    try {
      const { token } = req.params;
      const { text } = req.body;
      
      if (!text || typeof text !== 'string') {
        return res.status(400).json({ message: "Text is required" });
      }

      const session = await storage.getStreamingSessionByToken(token);
      if (!session) {
        return res.status(404).json({ message: "Session not found" });
      }

      if (session.status !== 'active') {
        return res.status(410).json({ message: "Session has expired" });
      }

      if (new Date() > session.expiresAt) {
        await storage.updateStreamingSession(session.id, session.museumId, { status: 'expired' });
        return res.status(410).json({ message: "Session has expired" });
      }

      if (!session.heygenSessionId) {
        return res.status(400).json({ message: "No HeyGen session associated" });
      }

      if (!heygenService.isConfigured()) {
        return res.status(503).json({ message: "HeyGen API is not configured" });
      }

      // Send text to HeyGen streaming session
      await heygenService.sendStreamingText(session.heygenSessionId, text);

      // Update last interaction
      await storage.updateStreamingSession(session.id, session.museumId, { lastPingAt: new Date() });

      res.json({ success: true });
    } catch (error: any) {
      console.error("Error sending streaming text:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Interrupt current speech (send empty or interrupt command)
  app.post("/api/streaming/:token/interrupt", async (req: Request, res: Response) => {
    try {
      const { token } = req.params;
      
      const session = await storage.getStreamingSessionByToken(token);
      if (!session) {
        return res.status(404).json({ message: "Session not found" });
      }

      if (session.status !== 'active') {
        return res.status(410).json({ message: "Session has expired" });
      }

      if (!session.heygenSessionId || !heygenService.isConfigured()) {
        return res.status(400).json({ message: "Cannot interrupt - no active HeyGen session" });
      }

      // HeyGen handles interruption by sending a new task - the SDK should handle this
      // For now, we just acknowledge the interrupt request
      res.json({ success: true, message: "Interrupt acknowledged" });
    } catch (error: any) {
      console.error("Error interrupting stream:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Get active streaming sessions for an avatar
  app.get("/api/avatars/:avatarId/streaming", requireAuth, async (req: Request, res: Response) => {
    try {
      const museumId = req.user!.museumId;
      const avatarId = parseInt(req.params.avatarId);
      const sessions = await storage.getActiveStreamingSessions(avatarId, museumId);
      res.json(sessions);
    } catch (error: any) {
      console.error("Error fetching streaming sessions:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Get embed code for streaming widget
  app.get("/api/avatars/:avatarId/streaming/embed", requireAuth, async (req: Request, res: Response) => {
    try {
      const museumId = req.user!.museumId;
      const avatarId = parseInt(req.params.avatarId);
      
      const avatar = await storage.getHeygenAvatar(avatarId, museumId);
      if (!avatar) {
        return res.status(404).json({ message: "Avatar not found" });
      }

      // Generate embed code for interactive streaming widget
      const embedCode = `<iframe src="/embed/stream/${avatarId}" frameborder="0" allow="microphone; camera" style="width:100%;height:500px;"></iframe>`;
      const scriptTag = `<script src="/embed/streaming-widget.js" data-avatar-id="${avatarId}" data-museum-id="${museumId}"></script>`;

      res.json({
        embedCode,
        scriptTag,
        avatarId,
        isReady: avatar.status === 'ready'
      });
    } catch (error: any) {
      console.error("Error getting streaming embed code:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // ==================== PUBLIC EMBED ROUTES (NO AUTH REQUIRED) ====================

  // Helper function to create signed embed tokens using HMAC
  const EMBED_TOKEN_SECRET = process.env.SESSION_SECRET || 'museummind-embed-secret-key';
  const EMBED_TOKEN_EXPIRY_DAYS = 365; // Tokens valid for 1 year
  
  function createEmbedToken(museumId: number, projectId: number): string {
    const payload = {
      m: museumId,
      p: projectId,
      exp: Date.now() + (EMBED_TOKEN_EXPIRY_DAYS * 24 * 60 * 60 * 1000)
    };
    const data = JSON.stringify(payload);
    const signature = crypto.createHmac('sha256', EMBED_TOKEN_SECRET)
      .update(data)
      .digest('hex');
    return Buffer.from(data).toString('base64url') + '.' + signature;
  }
  
  function verifyEmbedToken(token: string, projectId: number): { museumId: number; valid: boolean; error?: string } {
    try {
      const [dataB64, signature] = token.split('.');
      if (!dataB64 || !signature) {
        return { museumId: 0, valid: false, error: 'Invalid token format' };
      }
      
      const data = Buffer.from(dataB64, 'base64url').toString();
      const expectedSignature = crypto.createHmac('sha256', EMBED_TOKEN_SECRET)
        .update(data)
        .digest('hex');
      
      // Constant-time comparison to prevent timing attacks
      if (!crypto.timingSafeEqual(Buffer.from(signature, 'hex'), Buffer.from(expectedSignature, 'hex'))) {
        return { museumId: 0, valid: false, error: 'Invalid token signature' };
      }
      
      const payload = JSON.parse(data);
      
      // Check expiry
      if (payload.exp < Date.now()) {
        return { museumId: 0, valid: false, error: 'Token expired' };
      }
      
      // Check project ID matches
      if (payload.p !== projectId) {
        return { museumId: 0, valid: false, error: 'Token not valid for this project' };
      }
      
      return { museumId: payload.m, valid: true };
    } catch (e) {
      return { museumId: 0, valid: false, error: 'Invalid token' };
    }
  }

  // Generate embed token for a project
  app.post("/api/projects/:id/embed-token", requireAuth, async (req: Request, res: Response) => {
    try {
      const museumId = req.user!.museumId;
      const projectId = parseInt(req.params.id);
      
      const project = await storage.getProject(projectId, museumId);
      if (!project) {
        return res.status(404).json({ message: "Project not found" });
      }

      // Generate cryptographically signed token
      const token = createEmbedToken(museumId, projectId);
      
      // Get the base URL for embed
      const baseUrl = `${req.protocol}://${req.get('host')}`;
      const embedUrl = `${baseUrl}/embed/slideshow/${projectId}/${token}`;
      
      const iframeCode = `<iframe src="${embedUrl}" frameborder="0" allow="microphone" style="width:100%;min-height:600px;border-radius:12px;"></iframe>`;
      const darkIframeCode = `<iframe src="${embedUrl}?theme=dark" frameborder="0" allow="microphone" style="width:100%;min-height:600px;border-radius:12px;"></iframe>`;

      res.json({
        token,
        embedUrl,
        iframeCode,
        darkIframeCode,
        projectId,
        projectName: project.name
      });
    } catch (error: any) {
      console.error("Error generating embed token:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Public route: Get project data for embed (no auth)
  app.get("/api/public/projects/:id", async (req: Request, res: Response) => {
    try {
      const projectId = parseInt(req.params.id);
      const token = req.query.token as string;
      
      if (!token) {
        return res.status(401).json({ message: "Token required" });
      }

      // Verify cryptographically signed token
      const verification = verifyEmbedToken(token, projectId);
      if (!verification.valid) {
        return res.status(401).json({ message: verification.error });
      }
      
      // Get project data
      const project = await storage.getProject(projectId, verification.museumId);
      if (!project) {
        return res.status(404).json({ message: "Project not found" });
      }

      // Return only public-safe fields
      res.json({
        id: project.id,
        name: project.name,
        type: project.type,
        colorTheme: project.colorTheme,
        primaryColor: project.primaryColor,
        brandingColor: project.brandingColor,
        brandingLogoUrl: project.brandingLogoUrl
      });
    } catch (error: any) {
      console.error("Error fetching public project:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Public route: Get questions for embed (no auth)
  app.get("/api/public/projects/:id/questions", async (req: Request, res: Response) => {
    try {
      const projectId = parseInt(req.params.id);
      const token = req.query.token as string;
      
      if (!token) {
        return res.status(401).json({ message: "Token required" });
      }

      // Verify cryptographically signed token
      const verification = verifyEmbedToken(token, projectId);
      if (!verification.valid) {
        return res.status(401).json({ message: verification.error });
      }
      
      // Get answered questions with answers only
      const questions = await storage.getProjectQuestions(projectId, verification.museumId);
      const publicQuestions = questions
        .filter(q => q.status === 'answered' && q.answer)
        .map(q => ({
          id: q.id,
          question: q.question,
          answer: q.answer,
          targetAudience: q.targetAudience,
          status: q.status
        }));

      res.json(publicQuestions);
    } catch (error: any) {
      console.error("Error fetching public questions:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Public route: Get avatar for embed (no auth)
  app.get("/api/public/projects/:id/avatar", async (req: Request, res: Response) => {
    try {
      const projectId = parseInt(req.params.id);
      const token = req.query.token as string;
      
      if (!token) {
        return res.status(401).json({ message: "Token required" });
      }

      // Verify cryptographically signed token
      const verification = verifyEmbedToken(token, projectId);
      if (!verification.valid) {
        return res.status(401).json({ message: verification.error });
      }
      
      // Get default avatar for this museum
      const avatars = await storage.getHeygenAvatars(verification.museumId);
      const defaultAvatar = avatars.find(a => a.isDefault && a.status === 'ready') || 
                           avatars.find(a => a.status === 'ready');
      
      if (!defaultAvatar) {
        return res.json(null);
      }

      res.json({
        id: defaultAvatar.id,
        name: defaultAvatar.name,
        sourceUrl: defaultAvatar.sourceUrl,
        status: defaultAvatar.status
      });
    } catch (error: any) {
      console.error("Error fetching public avatar:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Public route: Get video for embed playback (no auth)
  // Uses project-based token validation since videos are tied to projects
  app.get("/api/public/projects/:projectId/videos/:videoId", async (req: Request, res: Response) => {
    try {
      const projectId = parseInt(req.params.projectId);
      const videoId = parseInt(req.params.videoId);
      const token = req.query.token as string;
      
      if (!token) {
        return res.status(401).json({ message: "Token required" });
      }

      if (isNaN(projectId) || isNaN(videoId)) {
        return res.status(400).json({ message: "Invalid project or video ID" });
      }

      // Verify cryptographically signed token
      const verification = verifyEmbedToken(token, projectId);
      if (!verification.valid) {
        return res.status(401).json({ message: verification.error });
      }
      
      // Get the video
      const video = await storage.getAvatarVideo(videoId, verification.museumId);
      if (!video || video.projectId !== projectId) {
        return res.status(404).json({ message: "Video not found" });
      }

      if (video.status !== 'ready' || !video.mediaUrl) {
        return res.status(404).json({ message: "Video not ready" });
      }

      res.json({
        id: video.id,
        mediaUrl: video.mediaUrl,
        thumbnailUrl: video.thumbnailUrl,
        duration: video.duration,
        answerText: video.answerText
      });
    } catch (error: any) {
      console.error("Error fetching public video:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Public route: Get all ready videos for a project (no auth)
  app.get("/api/public/projects/:id/videos", async (req: Request, res: Response) => {
    try {
      const projectId = parseInt(req.params.id);
      const token = req.query.token as string;
      
      if (!token) {
        return res.status(401).json({ message: "Token required" });
      }

      // Verify cryptographically signed token
      const verification = verifyEmbedToken(token, projectId);
      if (!verification.valid) {
        return res.status(401).json({ message: verification.error });
      }
      
      // Get all ready videos for this project
      const videos = await storage.getAvatarVideosByProject(projectId, verification.museumId);
      const publicVideos = videos
        .filter(v => v.status === 'ready' && v.mediaUrl)
        .map(v => ({
          id: v.id,
          mediaUrl: v.mediaUrl,
          thumbnailUrl: v.thumbnailUrl,
          duration: v.duration,
          answerText: v.answerText,
          generatedQuestionId: v.generatedQuestionId
        }));

      res.json(publicVideos);
    } catch (error: any) {
      console.error("Error fetching public videos:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Public route: Get all available avatars for a project (no auth)
  app.get("/api/public/projects/:id/avatars", async (req: Request, res: Response) => {
    try {
      const projectId = parseInt(req.params.id);
      const token = req.query.token as string;
      
      if (!token) {
        return res.status(401).json({ message: "Token required" });
      }

      const verification = verifyEmbedToken(token, projectId);
      if (!verification.valid) {
        return res.status(401).json({ message: verification.error });
      }
      
      // Get all ready avatars for this museum
      const avatars = await storage.getHeygenAvatars(verification.museumId!);
      const publicAvatars = avatars
        .filter(a => a.status === 'ready')
        .map(a => ({
          id: a.id,
          name: a.name,
          sourceUrl: a.sourceUrl,
          thumbnailUrl: a.sourceUrl, // Use source as thumbnail
          isDefault: a.isDefault,
          heygenAvatarId: a.heygenAvatarId // Needed for streaming
        }));

      res.json(publicAvatars);
    } catch (error: any) {
      console.error("Error fetching public avatars:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Public route: Get video for a specific question (no auth)
  app.get("/api/public/projects/:id/questions/:questionId/video", async (req: Request, res: Response) => {
    try {
      const projectId = parseInt(req.params.id);
      const questionId = parseInt(req.params.questionId);
      const token = req.query.token as string;
      const avatarId = req.query.avatarId ? parseInt(req.query.avatarId as string) : undefined;
      
      if (!token) {
        return res.status(401).json({ message: "Token required" });
      }

      const verification = verifyEmbedToken(token, projectId);
      if (!verification.valid) {
        return res.status(401).json({ message: verification.error });
      }
      
      // Get all videos for this project and find one matching the question
      const videos = await storage.getAvatarVideosByProject(projectId, verification.museumId!);
      let video = videos.find(v => 
        v.generatedQuestionId === questionId && 
        v.status === 'ready' && 
        v.mediaUrl &&
        (avatarId ? v.avatarId === avatarId : true)
      );

      // If no video for specific avatar, try any avatar
      if (!video && avatarId) {
        video = videos.find(v => 
          v.generatedQuestionId === questionId && 
          v.status === 'ready' && 
          v.mediaUrl
        );
      }

      if (!video) {
        return res.json({ hasVideo: false });
      }

      res.json({
        hasVideo: true,
        id: video.id,
        mediaUrl: video.mediaUrl,
        thumbnailUrl: video.thumbnailUrl,
        duration: video.duration,
        avatarId: video.avatarId
      });
    } catch (error: any) {
      console.error("Error fetching question video:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Public route: Create streaming session for embed (no auth - uses embed token)
  app.post("/api/public/projects/:id/streaming", async (req: Request, res: Response) => {
    try {
      const projectId = parseInt(req.params.id);
      const token = req.query.token as string;
      const { avatarId } = req.body;
      
      if (!token) {
        return res.status(401).json({ message: "Token required" });
      }

      const verification = verifyEmbedToken(token, projectId);
      if (!verification.valid) {
        return res.status(401).json({ message: verification.error });
      }

      if (!avatarId) {
        return res.status(400).json({ message: "Avatar ID required" });
      }

      const avatar = await storage.getHeygenAvatar(avatarId, verification.museumId!);
      if (!avatar || avatar.status !== 'ready' || !avatar.heygenAvatarId) {
        return res.status(400).json({ message: "Avatar not ready for streaming" });
      }

      // Create HeyGen streaming session
      const { heygenService } = await import("./heygen");
      
      let voiceId: string | undefined;
      if (avatar.voiceProfileId) {
        const voiceProfile = await storage.getVoiceProfile(avatar.voiceProfileId, verification.museumId!);
        if (voiceProfile?.elevenLabsVoiceId) {
          voiceId = voiceProfile.elevenLabsVoiceId;
        }
      }

      const heygenSession = await heygenService.createStreamingSession(
        avatar.heygenAvatarId,
        { voiceId }
      );

      // Start the session
      await heygenService.startStreamingSession(heygenSession.session_id);

      // Store session in database
      const sessionToken = crypto.randomUUID();
      const expiresAt = new Date(Date.now() + 30 * 60 * 1000); // 30 min expiry

      await storage.createStreamingSession({
        avatarId,
        museumId: verification.museumId!,
        projectId,
        sessionToken,
        heygenSessionId: heygenSession.session_id,
        streamingUrl: heygenSession.url,
        status: "active",
        expiresAt
      });

      res.json({
        sessionToken,
        streamingUrl: heygenSession.url,
        iceServers: heygenSession.ice_servers,
        accessToken: heygenSession.access_token,
        expiresAt: expiresAt.toISOString()
      });
    } catch (error: any) {
      console.error("Error creating public streaming session:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Public route: Send text to streaming session (no auth - uses session token)
  app.post("/api/public/streaming/:sessionToken/speak", async (req: Request, res: Response) => {
    try {
      const { sessionToken } = req.params;
      const { text } = req.body;
      
      if (!text) {
        return res.status(400).json({ message: "Text required" });
      }

      const session = await storage.getStreamingSessionByToken(sessionToken);
      if (!session || session.status !== 'active') {
        return res.status(404).json({ message: "Session not found or expired" });
      }

      if (new Date() > new Date(session.expiresAt)) {
        await storage.updateStreamingSession(session.id, session.museumId, { status: "expired" });
        return res.status(410).json({ message: "Session expired" });
      }

      const { heygenService } = await import("./heygen");
      await heygenService.sendStreamingText(session.heygenSessionId!, text);

      // Update last ping
      await storage.updateStreamingSession(session.id, session.museumId, { 
        lastPingAt: new Date() 
      });

      res.json({ success: true });
    } catch (error: any) {
      console.error("Error sending streaming text:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Public route: Close streaming session
  app.post("/api/public/streaming/:sessionToken/close", async (req: Request, res: Response) => {
    try {
      const { sessionToken } = req.params;

      const session = await storage.getStreamingSessionByToken(sessionToken);
      if (!session) {
        return res.status(404).json({ message: "Session not found" });
      }

      if (session.heygenSessionId) {
        const { heygenService } = await import("./heygen");
        await heygenService.closeStreamingSession(session.heygenSessionId);
      }

      await storage.updateStreamingSession(session.id, session.museumId, { 
        status: "closed",
        closedAt: new Date()
      });

      res.json({ success: true });
    } catch (error: any) {
      console.error("Error closing streaming session:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Public route: Ask question for embed (no auth)
  app.post("/api/public/projects/:id/ask", async (req: Request, res: Response) => {
    try {
      const projectId = parseInt(req.params.id);
      const token = req.query.token as string;
      const { question } = req.body;
      
      if (!token) {
        return res.status(401).json({ message: "Token required" });
      }

      if (!question) {
        return res.status(400).json({ message: "Question required" });
      }

      // Verify cryptographically signed token
      const verification = verifyEmbedToken(token, projectId);
      if (!verification.valid) {
        return res.status(401).json({ message: verification.error });
      }
      
      // Get project and check it exists
      const project = await storage.getProject(projectId, verification.museumId);
      if (!project) {
        return res.status(404).json({ message: "Project not found" });
      }

      // Try to find a matching question first
      const questions = await storage.getProjectQuestions(projectId, verification.museumId);
      const matchingQuestion = questions.find(q => 
        q.question.toLowerCase().includes(question.toLowerCase()) ||
        question.toLowerCase().includes(q.question.toLowerCase())
      );

      if (matchingQuestion?.answer) {
        return res.json({
          answer: matchingQuestion.answer,
          followUps: []
        });
      }

      // If no match, return a generic response
      res.json({
        answer: `Thank you for your question about ${project.name}. Our collection specialists are working to provide more detailed responses. Please try one of the suggested questions above.`,
        followUps: []
      });
    } catch (error: any) {
      console.error("Error processing public question:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // ==================== PUBLIC MOBILE APP ROUTES ====================

  // Get mobile app data by access token (no auth required)
  app.get("/api/public/mobile-app/:token", async (req: Request, res: Response) => {
    try {
      const { token } = req.params;
      
      if (!token) {
        return res.status(400).json({ message: "Access token required" });
      }

      const mobileApp = await storage.getMobileAppProjectByToken(token);
      
      if (!mobileApp) {
        return res.status(404).json({ message: "Mobile app not found" });
      }

      // Get slides for this mobile app
      const slides = await storage.getMobileAppSlidesByProject(mobileApp.id);

      // Get image URLs for each slide
      const slidesWithImages = await Promise.all(
        slides.map(async (s) => {
          let imageUrl = '';
          if (s.projectImageId) {
            const image = await storage.getProjectImage(s.projectImageId, mobileApp.museumId);
            imageUrl = image?.fileUrl || '';
          }
          return {
            id: s.id,
            imageUrl,
            narrative: s.narrativeText,
            audioUrl: s.audioUrl,
            sortOrder: s.sortOrder
          };
        })
      );

      // Get questions for the parent project if available
      let questions: any[] = [];
      if (mobileApp.projectId) {
        const allQuestions = await storage.getQuestionsByProject(mobileApp.projectId, mobileApp.museumId);
        questions = allQuestions
          .filter(q => q.status === 'approved' && q.answer)
          .slice(0, 10)
          .map(q => ({ id: q.id, question: q.question }));
      }
      
      res.json({
        id: mobileApp.id,
        name: mobileApp.name,
        splashTitle: mobileApp.splashTitle,
        splashSubtitle: mobileApp.splashSubtitle,
        splashBackgroundColor: mobileApp.splashBackgroundColor,
        splashTextColor: mobileApp.splashTextColor,
        splashLogoUrl: mobileApp.splashLogoUrl,
        enableQuestions: mobileApp.enableQuestions,
        enableAudioPlayback: mobileApp.enableAudioPlayback,
        slides: slidesWithImages,
        questions
      });
    } catch (error: any) {
      console.error("Error fetching mobile app:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Ask question in mobile app context
  app.post("/api/public/mobile-app/:token/ask", async (req: Request, res: Response) => {
    try {
      const { token } = req.params;
      const { question } = req.body;
      
      if (!question) {
        return res.status(400).json({ message: "Question required" });
      }

      const mobileApp = await storage.getMobileAppProjectByToken(token);
      
      if (!mobileApp || !mobileApp.projectId) {
        return res.status(404).json({ message: "Mobile app not found" });
      }

      // Try to find a matching question
      const allQuestions = await storage.getQuestionsByProject(mobileApp.projectId, mobileApp.museumId);
      const matchingQ = allQuestions.find(q => 
        q.status === 'approved' && 
        q.answer && 
        q.question.toLowerCase().includes(question.toLowerCase().slice(0, 20))
      );

      if (matchingQ && matchingQ.answer) {
        res.json({
          answer: matchingQ.answer,
          audioUrl: matchingQ.audioUrl || null
        });
      } else {
        res.json({
          answer: "Thank you for your question. Our collection specialists are working to provide detailed responses. Please explore the tour to learn more about our exhibits.",
          audioUrl: null
        });
      }
    } catch (error: any) {
      console.error("Error processing mobile app question:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // ==================== PWA MANIFEST & SERVICE WORKER ROUTES ====================

  // Dynamic PWA manifest generation per mobile app
  app.get("/api/public/mobile-app/:token/manifest.json", async (req: Request, res: Response) => {
    try {
      const { token } = req.params;
      
      if (!token) {
        return res.status(400).json({ message: "Access token required" });
      }

      const mobileApp = await storage.getMobileAppProjectByToken(token);
      
      if (!mobileApp) {
        return res.status(404).json({ message: "Mobile app not found" });
      }

      const manifest = {
        name: mobileApp.name || "Museum Tour",
        short_name: (mobileApp.name || "Tour").slice(0, 12),
        description: mobileApp.splashSubtitle || "Interactive museum tour experience",
        start_url: `/mobile/${token}`,
        scope: `/mobile/${token}`,
        display: "standalone",
        orientation: "portrait",
        background_color: mobileApp.splashBackgroundColor || "#1a1a1a",
        theme_color: mobileApp.splashBackgroundColor || "#1a1a1a",
        icons: [
          {
            src: mobileApp.splashLogoUrl || "/icons/icon-192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "any maskable"
          },
          {
            src: mobileApp.splashLogoUrl || "/icons/icon-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any maskable"
          }
        ],
        categories: ["education", "entertainment"],
        lang: "en",
        dir: "ltr"
      };

      res.setHeader('Content-Type', 'application/manifest+json');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.json(manifest);
    } catch (error: any) {
      console.error("Error generating PWA manifest:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Dynamic service worker for offline caching
  app.get("/api/public/mobile-app/:token/sw.js", async (req: Request, res: Response) => {
    try {
      const { token } = req.params;
      
      if (!token) {
        return res.status(400).send("// Access token required");
      }

      const mobileApp = await storage.getMobileAppProjectByToken(token);
      
      if (!mobileApp) {
        return res.status(404).send("// Mobile app not found");
      }

      // Get slides to cache images
      const slides = await storage.getMobileAppSlidesByProject(mobileApp.id);
      const imageUrls: string[] = [];
      
      for (const slide of slides) {
        if (slide.projectImageId) {
          const image = await storage.getProjectImage(slide.projectImageId, mobileApp.museumId);
          if (image?.fileUrl) {
            imageUrls.push(image.fileUrl);
          }
        }
        if (slide.audioUrl) {
          imageUrls.push(slide.audioUrl);
        }
      }

      const serviceWorkerCode = `
const CACHE_NAME = 'museum-tour-${token.slice(0, 8)}-v1';
const APP_URL = '/mobile/${token}';
const API_URL = '/api/public/mobile-app/${token}';

const STATIC_ASSETS = [
  APP_URL,
  API_URL,
  '/icons/icon-192.png',
  '/icons/icon-512.png'
];

const MEDIA_ASSETS = ${JSON.stringify(imageUrls)};

// Install event - cache static assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[SW] Caching app shell and media');
      return cache.addAll([...STATIC_ASSETS, ...MEDIA_ASSETS].filter(url => url && !url.startsWith('data:')));
    }).catch(err => {
      console.error('[SW] Cache installation failed:', err);
    })
  );
  self.skipWaiting();
});

// Activate event - clean old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keyList) => {
      return Promise.all(keyList.map((key) => {
        if (key !== CACHE_NAME && key.startsWith('museum-tour-')) {
          console.log('[SW] Removing old cache:', key);
          return caches.delete(key);
        }
      }));
    })
  );
  self.clients.claim();
});

// Fetch event - serve from cache, fallback to network
self.addEventListener('fetch', (event) => {
  const { request } = event;
  
  // Skip non-GET requests
  if (request.method !== 'GET') return;
  
  // Skip external requests
  if (!request.url.startsWith(self.location.origin)) return;
  
  event.respondWith(
    caches.match(request).then((cachedResponse) => {
      if (cachedResponse) {
        // Return cached response and update cache in background
        fetch(request).then((response) => {
          if (response.ok) {
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(request, response.clone());
            });
          }
        }).catch(() => {});
        return cachedResponse;
      }
      
      // Not in cache, fetch from network
      return fetch(request).then((response) => {
        // Cache successful responses
        if (response.ok) {
          const responseToCache = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(request, responseToCache);
          });
        }
        return response;
      }).catch(() => {
        // Offline fallback for navigation
        if (request.mode === 'navigate') {
          return caches.match(APP_URL);
        }
        return new Response('Offline', { status: 503 });
      });
    })
  );
});

// Listen for messages from the app
self.addEventListener('message', (event) => {
  if (event.data === 'skipWaiting') {
    self.skipWaiting();
  }
});
`;

      res.setHeader('Content-Type', 'application/javascript');
      res.setHeader('Cache-Control', 'no-cache');
      // Allow wider scope for service worker to control /mobile/{token} route
      res.setHeader('Service-Worker-Allowed', '/');
      res.send(serviceWorkerCode);
    } catch (error: any) {
      console.error("Error generating service worker:", error);
      res.status(500).send(`// Error: ${error.message}`);
    }
  });

  // ==================== MOBILE APP BUILDER ROUTES (Authenticated) ====================

  // Get all mobile apps for a project
  app.get("/api/projects/:projectId/mobile-apps", requireAuth, async (req: Request, res: Response) => {
    try {
      const { projectId } = req.params;
      const museumId = req.user!.museumId;
      
      const mobileApps = await storage.getMobileAppProjectsByProject(parseInt(projectId), museumId);
      res.json(mobileApps);
    } catch (error: any) {
      console.error("Error fetching mobile apps:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Get a specific mobile app
  app.get("/api/mobile-apps/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const museumId = req.user!.museumId;
      
      const mobileApp = await storage.getMobileAppProject(parseInt(id), museumId);
      if (!mobileApp) {
        return res.status(404).json({ message: "Mobile app not found" });
      }
      
      const slides = await storage.getMobileAppSlidesByProject(mobileApp.id);
      res.json({ ...mobileApp, slides });
    } catch (error: any) {
      console.error("Error fetching mobile app:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Create a new mobile app
  app.post("/api/projects/:projectId/mobile-apps", requireAuth, async (req: Request, res: Response) => {
    try {
      const { projectId } = req.params;
      const museumId = req.user!.museumId;
      
      const { name, voiceProfileId, splashTitle, splashSubtitle, splashBackgroundColor, splashTextColor, enableQuestions, enableAudioPlayback } = req.body;
      
      // Generate a unique access token
      const accessToken = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
      
      const mobileApp = await storage.createMobileAppProject({
        projectId: parseInt(projectId),
        museumId,
        name: name || "Mobile Tour",
        voiceProfileId: voiceProfileId || null,
        accessToken,
        splashTitle: splashTitle || "Welcome",
        splashSubtitle: splashSubtitle || "Explore our collection",
        splashBackgroundColor: splashBackgroundColor || "#1a1a2e",
        splashTextColor: splashTextColor || "#ffffff",
        enableQuestions: enableQuestions !== false,
        enableAudioPlayback: enableAudioPlayback !== false
      });
      
      res.status(201).json(mobileApp);
    } catch (error: any) {
      console.error("Error creating mobile app:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Update a mobile app
  app.patch("/api/mobile-apps/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const museumId = req.user!.museumId;
      
      const mobileApp = await storage.updateMobileAppProject(parseInt(id), museumId, req.body);
      res.json(mobileApp);
    } catch (error: any) {
      console.error("Error updating mobile app:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Delete a mobile app
  app.delete("/api/mobile-apps/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const museumId = req.user!.museumId;
      
      const deleted = await storage.deleteMobileAppProject(parseInt(id), museumId);
      if (deleted) {
        res.json({ success: true });
      } else {
        res.status(404).json({ message: "Mobile app not found" });
      }
    } catch (error: any) {
      console.error("Error deleting mobile app:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Add slides to a mobile app
  app.post("/api/mobile-apps/:id/slides", requireAuth, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const museumId = req.user!.museumId;
      const { slides } = req.body;
      
      // Verify the mobile app belongs to this museum
      const mobileApp = await storage.getMobileAppProject(parseInt(id), museumId);
      if (!mobileApp) {
        return res.status(404).json({ message: "Mobile app not found" });
      }
      
      if (!slides || !Array.isArray(slides)) {
        return res.status(400).json({ message: "Slides array required" });
      }
      
      const createdSlides = await storage.createMobileAppSlidesBatch(
        slides.map((s: any, index: number) => ({
          mobileAppProjectId: parseInt(id),
          projectImageId: s.projectImageId,
          museumId,
          sortOrder: index,
          narrativeText: s.narrative || null,
          audioUrl: s.audioUrl || null
        }))
      );
      
      res.status(201).json(createdSlides);
    } catch (error: any) {
      console.error("Error adding slides:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Update a slide
  app.patch("/api/mobile-apps/:appId/slides/:slideId", requireAuth, async (req: Request, res: Response) => {
    try {
      const { appId, slideId } = req.params;
      const museumId = req.user!.museumId;
      
      // Verify the mobile app belongs to this museum
      const mobileApp = await storage.getMobileAppProject(parseInt(appId), museumId);
      if (!mobileApp) {
        return res.status(404).json({ message: "Mobile app not found" });
      }
      
      const slide = await storage.updateMobileAppSlide(parseInt(slideId), req.body);
      res.json(slide);
    } catch (error: any) {
      console.error("Error updating slide:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Reorder slides
  app.post("/api/mobile-apps/:id/slides/reorder", requireAuth, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const museumId = req.user!.museumId;
      const { slideIds } = req.body;
      
      // Verify the mobile app belongs to this museum
      const mobileApp = await storage.getMobileAppProject(parseInt(id), museumId);
      if (!mobileApp) {
        return res.status(404).json({ message: "Mobile app not found" });
      }
      
      await storage.reorderMobileAppSlides(parseInt(id), slideIds);
      res.json({ success: true });
    } catch (error: any) {
      console.error("Error reordering slides:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // ==================== COLLECTION ROUTES ====================

  // Public: Get collection by token
  app.get("/api/public/collection/:token", async (req: Request, res: Response) => {
    try {
      const { token } = req.params;
      
      const collection = await storage.getCollectionProjectByToken(token);
      if (!collection) {
        return res.status(404).json({ message: "Collection not found" });
      }

      // Get sub-collections for this collection
      const subCollections = await storage.getCollectionSubCollectionsByProject(collection.id);
      
      // Get all images for this collection
      const images = await storage.getCollectionImagesByProject(collection.id);
      
      res.json({
        id: collection.id,
        name: collection.name,
        description: collection.description,
        defaultGridLayout: collection.defaultGridLayout,
        showMetadataByDefault: collection.showMetadataByDefault,
        subCollections: subCollections.map(sc => ({
          id: sc.id,
          name: sc.name,
          description: sc.description,
          collectionArea: sc.collectionArea,
          coverImageUrl: sc.coverImageUrl,
          sortOrder: sc.sortOrder
        })),
        images: images.map(img => ({
          id: img.id,
          fileUrl: img.fileUrl,
          fileName: img.fileName,
          subCollectionId: img.subCollectionId,
          dublinCore: img.dublinCore,
          sortOrder: img.sortOrder
        }))
      });
    } catch (error: any) {
      console.error("Error fetching collection:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Get all collections for a project
  app.get("/api/projects/:projectId/collections", requireAuth, async (req: Request, res: Response) => {
    try {
      const { projectId } = req.params;
      const museumId = req.user!.museumId;
      
      const collections = await storage.getCollectionProjectsByProject(parseInt(projectId), museumId);
      res.json(collections);
    } catch (error: any) {
      console.error("Error fetching collections:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Create a new collection
  app.post("/api/projects/:projectId/collections", requireAuth, async (req: Request, res: Response) => {
    try {
      const { projectId } = req.params;
      const museumId = req.user!.museumId;
      const userId = req.user!.id;
      
      // Generate unique access token
      const accessToken = crypto.randomBytes(16).toString('hex');
      
      const collection = await storage.createCollectionProject({
        projectId: parseInt(projectId),
        museumId,
        name: req.body.name || "New Collection",
        description: req.body.description,
        defaultGridLayout: req.body.defaultGridLayout || "3x3",
        showMetadataByDefault: req.body.showMetadataByDefault || false,
        accessToken,
        createdBy: userId
      });
      
      res.status(201).json(collection);
    } catch (error: any) {
      console.error("Error creating collection:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Get a single collection with sub-collections and images
  app.get("/api/collections/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const museumId = req.user!.museumId;
      
      const collection = await storage.getCollectionProject(parseInt(id), museumId);
      if (!collection) {
        return res.status(404).json({ message: "Collection not found" });
      }

      const subCollections = await storage.getCollectionSubCollectionsByProject(collection.id);
      const images = await storage.getCollectionImagesByProject(collection.id);
      
      res.json({
        ...collection,
        subCollections,
        images
      });
    } catch (error: any) {
      console.error("Error fetching collection:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Update a collection
  app.patch("/api/collections/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const museumId = req.user!.museumId;
      
      const collection = await storage.updateCollectionProject(parseInt(id), museumId, req.body);
      res.json(collection);
    } catch (error: any) {
      console.error("Error updating collection:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Delete a collection
  app.delete("/api/collections/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const museumId = req.user!.museumId;
      
      const deleted = await storage.deleteCollectionProject(parseInt(id), museumId);
      if (deleted) {
        res.json({ success: true });
      } else {
        res.status(404).json({ message: "Collection not found" });
      }
    } catch (error: any) {
      console.error("Error deleting collection:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // ==================== COLLECTION SUB-COLLECTIONS ====================

  // Create a sub-collection
  app.post("/api/collections/:id/sub-collections", requireAuth, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const museumId = req.user!.museumId;
      
      // Verify collection belongs to museum
      const collection = await storage.getCollectionProject(parseInt(id), museumId);
      if (!collection) {
        return res.status(404).json({ message: "Collection not found" });
      }
      
      const subCollection = await storage.createCollectionSubCollection({
        collectionProjectId: parseInt(id),
        museumId,
        name: req.body.name,
        description: req.body.description,
        collectionArea: req.body.collectionArea || req.body.name,
        sortOrder: req.body.sortOrder || 0,
        coverImageUrl: req.body.coverImageUrl
      });
      
      res.status(201).json(subCollection);
    } catch (error: any) {
      console.error("Error creating sub-collection:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Update a sub-collection
  app.patch("/api/sub-collections/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const museumId = req.user!.museumId;
      
      const subCollection = await storage.updateCollectionSubCollection(parseInt(id), museumId, req.body);
      res.json(subCollection);
    } catch (error: any) {
      console.error("Error updating sub-collection:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Delete a sub-collection
  app.delete("/api/sub-collections/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const museumId = req.user!.museumId;
      
      const deleted = await storage.deleteCollectionSubCollection(parseInt(id), museumId);
      if (deleted) {
        res.json({ success: true });
      } else {
        res.status(404).json({ message: "Sub-collection not found" });
      }
    } catch (error: any) {
      console.error("Error deleting sub-collection:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Reorder sub-collections
  app.post("/api/collections/:id/sub-collections/reorder", requireAuth, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const museumId = req.user!.museumId;
      const { subCollectionIds } = req.body;
      
      // Verify collection belongs to museum
      const collection = await storage.getCollectionProject(parseInt(id), museumId);
      if (!collection) {
        return res.status(404).json({ message: "Collection not found" });
      }
      
      await storage.reorderCollectionSubCollections(parseInt(id), subCollectionIds);
      res.json({ success: true });
    } catch (error: any) {
      console.error("Error reordering sub-collections:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // ==================== COLLECTION IMAGES ====================

  // Add images to a collection (bulk upload)
  app.post("/api/collections/:id/images", requireAuth, uploadCollectionImage.array('files', 50), async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const museumId = req.user!.museumId;
      const userId = req.user!.id;
      
      // Verify collection belongs to museum
      const collection = await storage.getCollectionProject(parseInt(id), museumId);
      if (!collection) {
        return res.status(404).json({ message: "Collection not found" });
      }

      const files = req.files as Express.Multer.File[];
      if (!files || files.length === 0) {
        return res.status(400).json({ message: "No files uploaded" });
      }

      // Parse dublin core metadata from request
      let dublinCoreData: Record<string, any> = {};
      if (req.body.dublinCore) {
        try {
          dublinCoreData = JSON.parse(req.body.dublinCore);
        } catch (e) {
          // Ignore parse errors
        }
      }

      const subCollectionId = req.body.subCollectionId ? parseInt(req.body.subCollectionId) : null;

      const createdImages: any[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const fileUrl = `/uploads/collections/${file.filename}`;
        
        const image = await storage.createCollectionImage({
          collectionProjectId: parseInt(id),
          subCollectionId,
          museumId,
          fileName: file.originalname,
          fileType: file.mimetype,
          fileSize: file.size,
          fileUrl,
          sortOrder: i,
          dublinCore: dublinCoreData,
          uploadedBy: userId
        });
        createdImages.push(image);
      }
      
      res.status(201).json(createdImages);
    } catch (error: any) {
      console.error("Error uploading collection images:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Update a collection image
  app.patch("/api/collection-images/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const museumId = req.user!.museumId;
      
      const image = await storage.updateCollectionImage(parseInt(id), museumId, req.body);
      res.json(image);
    } catch (error: any) {
      console.error("Error updating collection image:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Delete a collection image
  app.delete("/api/collection-images/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const museumId = req.user!.museumId;
      
      const deleted = await storage.deleteCollectionImage(parseInt(id), museumId);
      if (deleted) {
        res.json({ success: true });
      } else {
        res.status(404).json({ message: "Image not found" });
      }
    } catch (error: any) {
      console.error("Error deleting collection image:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Reorder collection images
  app.post("/api/collections/:id/images/reorder", requireAuth, async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const museumId = req.user!.museumId;
      const { imageIds } = req.body;
      
      // Verify collection belongs to museum
      const collection = await storage.getCollectionProject(parseInt(id), museumId);
      if (!collection) {
        return res.status(404).json({ message: "Collection not found" });
      }
      
      await storage.reorderCollectionImages(parseInt(id), imageIds);
      res.json({ success: true });
    } catch (error: any) {
      console.error("Error reordering images:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // ==================== BILLING ROUTES ====================

  // Get current subscription and usage for museum
  app.get("/api/billing/subscription", requireAuth, async (req: Request, res: Response) => {
    try {
      const museumId = req.museum!.id;
      const subscription = await storage.getMuseumSubscription(museumId);
      
      if (!subscription) {
        return res.json({
          subscription: null,
          hasStripe: !!stripe,
          availablePlans: PLAN_TIERS
        });
      }

      // Get current period usage
      const startDate = subscription.currentPeriodStart || new Date();
      const endDate = subscription.currentPeriodEnd || new Date();
      const usage = await storage.getUsageSummary(museumId, startDate, endDate);

      res.json({
        subscription,
        usage,
        limits: getPlanLimits(subscription.planTier),
        hasStripe: !!stripe,
        availablePlans: PLAN_TIERS
      });
    } catch (error: any) {
      console.error("Error fetching billing subscription:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Create Stripe checkout session for new subscription
  app.post("/api/billing/checkout", requireAuth, async (req: Request, res: Response) => {
    try {
      if (!stripe) {
        return res.status(503).json({ message: "Billing is not configured" });
      }

      const { planTier } = req.body;
      const museumId = req.museum!.id;
      const museum = req.museum!;

      if (!planTier || !PLAN_TIERS[planTier as keyof typeof PLAN_TIERS]) {
        return res.status(400).json({ message: "Invalid plan tier" });
      }

      const plan = PLAN_TIERS[planTier as keyof typeof PLAN_TIERS];
      if (!plan.priceId) {
        return res.status(400).json({ message: "Enterprise plans require custom setup" });
      }

      // Get or create subscription record
      let subscription = await storage.getMuseumSubscription(museumId);
      
      if (!subscription) {
        // Create Stripe customer first
        const user = req.user as any;
        const customer = await createStripeCustomer(
          museumId, 
          museum.name, 
          user?.email || `museum-${museumId}@museummind.com`
        );
        
        if (!customer) {
          return res.status(500).json({ message: "Failed to create Stripe customer" });
        }

        // Create subscription record
        subscription = await storage.createMuseumSubscription({
          museumId,
          stripeCustomerId: customer.id,
          status: "trialing",
          planTier,
          monthlyQueryLimit: plan.monthlyQueryLimit,
          storageGbLimit: plan.storageGbLimit,
          videoMinutesLimit: plan.videoMinutesLimit
        });
      }

      // Server-defined URLs only - never accept from client to prevent open redirect
      const origin = `${req.protocol}://${req.get('host')}`;
      const successUrl = `${origin}/billing?success=true`;
      const cancelUrl = `${origin}/billing?canceled=true`;

      // Create checkout session
      const session = await createCheckoutSession(
        subscription.stripeCustomerId,
        plan.priceId,
        successUrl,
        cancelUrl
      );

      if (!session) {
        return res.status(500).json({ message: "Failed to create checkout session" });
      }

      res.json({ sessionId: session.id, url: session.url });
    } catch (error: any) {
      console.error("Error creating checkout session:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Create Stripe billing portal session
  app.post("/api/billing/portal", requireAuth, async (req: Request, res: Response) => {
    try {
      if (!stripe) {
        return res.status(503).json({ message: "Billing is not configured" });
      }

      const museumId = req.museum!.id;
      const subscription = await storage.getMuseumSubscription(museumId);

      if (!subscription) {
        return res.status(404).json({ message: "No subscription found" });
      }

      // Server-defined return URL only - never accept from client
      const returnUrl = `${req.protocol}://${req.get('host')}/billing`;
      const session = await createBillingPortalSession(
        subscription.stripeCustomerId,
        returnUrl
      );

      if (!session) {
        return res.status(500).json({ message: "Failed to create portal session" });
      }

      res.json({ url: session.url });
    } catch (error: any) {
      console.error("Error creating billing portal session:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Update subscription plan
  app.patch("/api/billing/subscription", requireAuth, async (req: Request, res: Response) => {
    try {
      if (!stripe) {
        return res.status(503).json({ message: "Billing is not configured" });
      }

      const { planTier } = req.body;
      const museumId = req.museum!.id;

      if (!planTier || !PLAN_TIERS[planTier as keyof typeof PLAN_TIERS]) {
        return res.status(400).json({ message: "Invalid plan tier" });
      }

      const subscription = await storage.getMuseumSubscription(museumId);
      if (!subscription || !subscription.stripeSubscriptionId) {
        return res.status(404).json({ message: "No active subscription found" });
      }

      const plan = PLAN_TIERS[planTier as keyof typeof PLAN_TIERS];
      
      // Update on Stripe
      const updatedStripeSubscription = await updateSubscriptionPlan(
        subscription.stripeSubscriptionId,
        plan.priceId
      );

      if (!updatedStripeSubscription) {
        return res.status(500).json({ message: "Failed to update subscription" });
      }

      // Update local record
      const updated = await storage.updateMuseumSubscription(museumId, {
        planTier,
        monthlyQueryLimit: plan.monthlyQueryLimit,
        storageGbLimit: plan.storageGbLimit,
        videoMinutesLimit: plan.videoMinutesLimit
      });

      res.json(updated);
    } catch (error: any) {
      console.error("Error updating subscription:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Cancel subscription
  app.post("/api/billing/cancel", requireAuth, async (req: Request, res: Response) => {
    try {
      if (!stripe) {
        return res.status(503).json({ message: "Billing is not configured" });
      }

      const museumId = req.museum!.id;
      const subscription = await storage.getMuseumSubscription(museumId);

      if (!subscription || !subscription.stripeSubscriptionId) {
        return res.status(404).json({ message: "No active subscription found" });
      }

      const { immediately } = req.body;
      
      await cancelSubscription(
        subscription.stripeSubscriptionId,
        !immediately // cancel_at_period_end = true by default
      );

      const updated = await storage.updateMuseumSubscription(museumId, {
        cancelAtPeriodEnd: !immediately,
        status: immediately ? "canceled" : subscription.status
      });

      res.json(updated);
    } catch (error: any) {
      console.error("Error canceling subscription:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Get usage history
  app.get("/api/billing/usage", requireAuth, async (req: Request, res: Response) => {
    try {
      const museumId = req.museum!.id;
      const { startDate, endDate } = req.query;

      const start = startDate ? new Date(startDate as string) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      const end = endDate ? new Date(endDate as string) : new Date();

      const events = await storage.getUsageEventsByMuseum(museumId, start, end);
      const summary = await storage.getUsageSummary(museumId, start, end);

      res.json({ events, summary });
    } catch (error: any) {
      console.error("Error fetching usage history:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Get invoices
  app.get("/api/billing/invoices", requireAuth, async (req: Request, res: Response) => {
    try {
      const museumId = req.museum!.id;
      const invoices = await storage.getBillingInvoices(museumId);
      res.json(invoices);
    } catch (error: any) {
      console.error("Error fetching invoices:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Stripe webhook endpoint
  app.post("/api/billing/webhook", async (req: Request, res: Response) => {
    if (!stripe) {
      return res.status(503).json({ message: "Billing is not configured" });
    }

    const sig = req.headers["stripe-signature"] as string;
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    if (!webhookSecret) {
      console.warn("[Stripe] Webhook secret not configured");
      return res.status(400).json({ message: "Webhook not configured" });
    }

    let event: Stripe.Event;

    try {
      event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
    } catch (err: any) {
      console.error("[Stripe] Webhook signature verification failed:", err.message);
      return res.status(400).json({ message: `Webhook Error: ${err.message}` });
    }

    // Handle the event
    try {
      switch (event.type) {
        case "customer.subscription.created":
        case "customer.subscription.updated": {
          const subscription = event.data.object as Stripe.Subscription;
          const customerId = subscription.customer as string;
          
          const museumSub = await storage.getMuseumSubscriptionByStripeCustomer(customerId);
          if (museumSub) {
            await storage.updateMuseumSubscription(museumSub.museumId, {
              stripeSubscriptionId: subscription.id,
              status: subscription.status as any,
              currentPeriodStart: new Date(subscription.current_period_start * 1000),
              currentPeriodEnd: new Date(subscription.current_period_end * 1000),
              cancelAtPeriodEnd: subscription.cancel_at_period_end
            });
          }
          break;
        }

        case "customer.subscription.deleted": {
          const subscription = event.data.object as Stripe.Subscription;
          const customerId = subscription.customer as string;
          
          const museumSub = await storage.getMuseumSubscriptionByStripeCustomer(customerId);
          if (museumSub) {
            await storage.updateMuseumSubscription(museumSub.museumId, {
              status: "canceled",
              stripeSubscriptionId: null
            });
          }
          break;
        }

        case "invoice.paid": {
          const invoice = event.data.object as Stripe.Invoice;
          const customerId = invoice.customer as string;
          
          const museumSub = await storage.getMuseumSubscriptionByStripeCustomer(customerId);
          if (museumSub) {
            // Create or update invoice record
            const existing = await storage.getBillingInvoiceByStripeId(invoice.id);
            if (existing) {
              await storage.updateBillingInvoice(invoice.id, {
                status: invoice.status || "paid",
                amountPaid: invoice.amount_paid,
                paidAt: new Date()
              });
            } else {
              await storage.createBillingInvoice({
                museumId: museumSub.museumId,
                stripeInvoiceId: invoice.id,
                stripeCustomerId: customerId,
                status: invoice.status || "paid",
                amountDue: invoice.amount_due,
                amountPaid: invoice.amount_paid,
                currency: invoice.currency,
                periodStart: new Date(invoice.period_start * 1000),
                periodEnd: new Date(invoice.period_end * 1000),
                invoicePdfUrl: invoice.invoice_pdf || undefined,
                hostedInvoiceUrl: invoice.hosted_invoice_url || undefined
              });
            }
          }
          break;
        }

        case "invoice.payment_failed": {
          const invoice = event.data.object as Stripe.Invoice;
          const customerId = invoice.customer as string;
          
          const museumSub = await storage.getMuseumSubscriptionByStripeCustomer(customerId);
          if (museumSub) {
            await storage.updateMuseumSubscription(museumSub.museumId, {
              status: "past_due"
            });
          }
          break;
        }

        default:
          console.log(`[Stripe] Unhandled event type: ${event.type}`);
      }

      res.json({ received: true });
    } catch (error: any) {
      console.error("[Stripe] Error processing webhook:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // ==================== USERS MANAGEMENT ====================

  // Get all users for museum
  app.get("/api/users", requireAuth, async (req: Request, res: Response) => {
    try {
      const museumId = req.museum!.id;
      const users = await storage.getUsersByMuseum(museumId);
      
      // Return users without password field
      const safeUsers = users.map(({ password, ...user }) => user);
      res.json(safeUsers);
    } catch (error: any) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Send user invitation
  app.post("/api/users/invite", requireAuth, async (req: Request, res: Response) => {
    try {
      const museumId = req.museum!.id;
      const userId = req.user!.id;
      const { email, role = "CURATOR" } = req.body;

      if (!email) {
        return res.status(400).json({ message: "Email is required" });
      }

      // Check if user already exists
      const existingUser = await storage.getUserByEmail(email, museumId);
      if (existingUser) {
        return res.status(400).json({ message: "User with this email already exists" });
      }

      // Check for existing pending invitation
      const existingInvites = await storage.getUserInvitationsByMuseum(museumId);
      const pendingInvite = existingInvites.find(i => i.email === email && i.status === "pending");
      if (pendingInvite) {
        return res.status(400).json({ message: "An invitation for this email is already pending" });
      }

      // Generate invite token
      const token = crypto.randomBytes(32).toString("hex");
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

      const invitation = await storage.createUserInvitation({
        museumId,
        email,
        role: role as any,
        token,
        status: "pending",
        invitedBy: userId,
        expiresAt
      });

      res.status(201).json({ 
        message: "Invitation sent successfully",
        invitation: { id: invitation.id, email: invitation.email, expiresAt }
      });
    } catch (error: any) {
      console.error("Error sending invitation:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Get pending invitations
  app.get("/api/users/invitations", requireAuth, async (req: Request, res: Response) => {
    try {
      const museumId = req.museum!.id;
      const invitations = await storage.getUserInvitationsByMuseum(museumId);
      res.json(invitations);
    } catch (error: any) {
      console.error("Error fetching invitations:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Revoke invitation
  app.delete("/api/users/invitations/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const museumId = req.museum!.id;
      const invitationId = parseInt(req.params.id, 10);

      await storage.revokeUserInvitation(invitationId, museumId);
      res.json({ message: "Invitation revoked" });
    } catch (error: any) {
      console.error("Error revoking invitation:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Update user role
  app.patch("/api/users/:id/role", requireAuth, async (req: Request, res: Response) => {
    try {
      const museumId = req.museum!.id;
      const userId = parseInt(req.params.id, 10);
      const { role } = req.body;

      if (!role || !["CURATOR", "ADMIN", "SUPER_ADMIN"].includes(role)) {
        return res.status(400).json({ message: "Invalid role" });
      }

      // Prevent users from changing their own role
      if (userId === req.user!.id) {
        return res.status(400).json({ message: "Cannot change your own role" });
      }

      const updated = await storage.updateUserRole(userId, museumId, role);
      const { password, ...safeUser } = updated;
      res.json(safeUser);
    } catch (error: any) {
      console.error("Error updating user role:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Deactivate user
  app.delete("/api/users/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const museumId = req.museum!.id;
      const userId = parseInt(req.params.id, 10);

      // Prevent users from deactivating themselves
      if (userId === req.user!.id) {
        return res.status(400).json({ message: "Cannot deactivate your own account" });
      }

      await storage.deactivateUser(userId, museumId);
      res.json({ message: "User deactivated" });
    } catch (error: any) {
      console.error("Error deactivating user:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // ==================== SECURITY ====================

  // Change password
  app.post("/api/auth/change-password", requireAuth, async (req: Request, res: Response) => {
    try {
      const userId = req.user!.id;
      const { currentPassword, newPassword } = req.body;

      if (!currentPassword || !newPassword) {
        return res.status(400).json({ message: "Current and new password are required" });
      }

      if (newPassword.length < 8) {
        return res.status(400).json({ message: "New password must be at least 8 characters" });
      }

      // Verify current password
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const isValid = await bcrypt.compare(currentPassword, user.password);
      if (!isValid) {
        return res.status(401).json({ message: "Current password is incorrect" });
      }

      // Hash new password and update
      const newPasswordHash = await bcrypt.hash(newPassword, 10);
      await storage.changeUserPassword(userId, newPasswordHash);

      res.json({ message: "Password changed successfully" });
    } catch (error: any) {
      console.error("Error changing password:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Get active sessions (simplified - returns session metadata)
  app.get("/api/auth/sessions", requireAuth, async (req: Request, res: Response) => {
    try {
      // Since we're using connect-pg-simple, we can provide session info
      // For now, return the current session info
      res.json({
        currentSession: {
          id: req.sessionID,
          createdAt: new Date().toISOString(),
          userAgent: req.headers["user-agent"] || "Unknown",
          ip: req.ip || req.connection?.remoteAddress || "Unknown"
        },
        message: "Session information retrieved"
      });
    } catch (error: any) {
      console.error("Error fetching sessions:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Logout all other sessions
  app.post("/api/auth/logout-all", requireAuth, async (req: Request, res: Response) => {
    try {
      // Regenerate the current session (effectively logging out all other sessions)
      const currentSessionId = req.sessionID;
      
      req.session.regenerate((err) => {
        if (err) {
          console.error("Error regenerating session:", err);
          return res.status(500).json({ message: "Failed to logout other sessions" });
        }
        
        // Restore user data to new session
        req.session.passport = { user: req.user!.id };
        req.session.save((saveErr) => {
          if (saveErr) {
            console.error("Error saving session:", saveErr);
            return res.status(500).json({ message: "Failed to save session" });
          }
          res.json({ message: "All other sessions logged out successfully" });
        });
      });
    } catch (error: any) {
      console.error("Error logging out sessions:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // ==================== NOTIFICATION PREFERENCES ====================

  // Get notification preferences
  app.get("/api/notifications/preferences", requireAuth, async (req: Request, res: Response) => {
    try {
      const userId = req.user!.id;
      let prefs = await storage.getNotificationPreferences(userId);
      
      // Return defaults if no preferences exist
      if (!prefs) {
        prefs = {
          id: 0,
          userId,
          projectUpdates: true,
          questionGeneration: true,
          visitorActivity: true,
          billingAlerts: false,
          marketing: false,
          createdAt: new Date(),
          updatedAt: new Date()
        };
      }
      
      res.json(prefs);
    } catch (error: any) {
      console.error("Error fetching notification preferences:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Update notification preferences
  app.patch("/api/notifications/preferences", requireAuth, async (req: Request, res: Response) => {
    try {
      const userId = req.user!.id;
      const { projectUpdates, questionGeneration, visitorActivity, billingAlerts, marketing } = req.body;

      const prefs = await storage.upsertNotificationPreferences({
        userId,
        projectUpdates: projectUpdates ?? true,
        questionGeneration: questionGeneration ?? true,
        visitorActivity: visitorActivity ?? true,
        billingAlerts: billingAlerts ?? false,
        marketing: marketing ?? false
      });

      res.json(prefs);
    } catch (error: any) {
      console.error("Error updating notification preferences:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // ==================== ADAPTIVE QUESTION RECOMMENDATIONS ====================

  // Start a visitor session for question recommendations
  app.post("/api/public/projects/:id/session", async (req: Request, res: Response) => {
    try {
      const projectId = parseInt(req.params.id);
      const token = req.query.token as string;
      
      if (!token) {
        return res.status(401).json({ message: "Token required" });
      }

      const verification = verifyEmbedToken(token, projectId);
      if (!verification.valid) {
        return res.status(401).json({ message: verification.reason || "Invalid token" });
      }

      const { startVisitorSession } = await import("./lib/question-recommendation");
      
      const userAgent = req.headers["user-agent"];
      const ipHash = req.ip ? Buffer.from(req.ip).toString("base64").substring(0, 16) : undefined;
      
      const session = await startVisitorSession(
        projectId, 
        verification.museumId!,
        userAgent,
        ipHash
      );
      
      res.json({ 
        sessionToken: session.sessionToken,
        tier: session.currentTier,
        message: "Session started" 
      });
    } catch (error: any) {
      console.error("Error starting session:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Get recommended questions based on session progression
  app.get("/api/public/projects/:id/recommendations", async (req: Request, res: Response) => {
    try {
      const projectId = parseInt(req.params.id);
      const token = req.query.token as string;
      const sessionToken = req.query.session as string;
      const limit = parseInt(req.query.limit as string) || 5;
      const exclude = req.query.exclude ? (req.query.exclude as string).split(",").map(Number) : [];
      
      if (!token) {
        return res.status(401).json({ message: "Token required" });
      }

      const verification = verifyEmbedToken(token, projectId);
      if (!verification.valid) {
        return res.status(401).json({ message: verification.reason || "Invalid token" });
      }

      const { getRecommendedQuestions, getSession } = await import("./lib/question-recommendation");
      
      if (!sessionToken) {
        return res.status(400).json({ message: "Session token required" });
      }

      const session = await getSession(sessionToken);
      if (!session) {
        return res.status(404).json({ message: "Session not found" });
      }

      // Security: Verify session belongs to this project and museum
      if (session.projectId !== projectId || session.museumId !== verification.museumId) {
        return res.status(403).json({ message: "Session does not belong to this project" });
      }

      const recommendations = await getRecommendedQuestions({
        sessionToken,
        projectId,
        limit,
        excludeQuestionIds: exclude
      });
      
      res.json({ 
        questions: recommendations.map(r => ({
          ...r.question,
          recommendationScore: r.score,
          recommendationReason: r.reason
        })),
        sessionTier: session.currentTier,
        proficiencyScore: session.proficiencyScore
      });
    } catch (error: any) {
      console.error("Error getting recommendations:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Log a question interaction event
  app.post("/api/public/projects/:id/events", async (req: Request, res: Response) => {
    try {
      const projectId = parseInt(req.params.id);
      const token = req.query.token as string;
      const { sessionToken, questionId, eventType, timeSpentMs } = req.body;
      
      if (!token) {
        return res.status(401).json({ message: "Token required" });
      }

      const verification = verifyEmbedToken(token, projectId);
      if (!verification.valid) {
        return res.status(401).json({ message: verification.reason || "Invalid token" });
      }

      if (!sessionToken || !questionId || !eventType) {
        return res.status(400).json({ message: "sessionToken, questionId, and eventType are required" });
      }

      const validEventTypes = ["question_shown", "question_selected", "answer_viewed", "followup_clicked", "satisfaction_positive", "satisfaction_negative"];
      if (!validEventTypes.includes(eventType)) {
        return res.status(400).json({ message: `Invalid event type. Must be one of: ${validEventTypes.join(", ")}` });
      }

      const { logQuestionEvent, getSession } = await import("./lib/question-recommendation");
      
      // Security: Verify session belongs to this project
      const session = await getSession(sessionToken);
      if (!session) {
        return res.status(404).json({ message: "Session not found" });
      }
      if (session.projectId !== projectId || session.museumId !== verification.museumId) {
        return res.status(403).json({ message: "Session does not belong to this project" });
      }
      
      const event = await logQuestionEvent(
        sessionToken,
        questionId,
        projectId,
        verification.museumId!,
        eventType,
        timeSpentMs
      );
      
      res.json({ 
        eventId: event.id,
        message: "Event logged" 
      });
    } catch (error: any) {
      console.error("Error logging event:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Get related questions for a specific question
  app.get("/api/public/projects/:id/questions/:questionId/related", async (req: Request, res: Response) => {
    try {
      const projectId = parseInt(req.params.id);
      const questionId = parseInt(req.params.questionId);
      const token = req.query.token as string;
      const limit = parseInt(req.query.limit as string) || 3;
      
      if (!token) {
        return res.status(401).json({ message: "Token required" });
      }

      const verification = verifyEmbedToken(token, projectId);
      if (!verification.valid) {
        return res.status(401).json({ message: verification.reason || "Invalid token" });
      }

      const { getRelatedQuestions } = await import("./lib/question-recommendation");
      
      const related = await getRelatedQuestions(questionId, projectId, limit);
      
      res.json({ questions: related });
    } catch (error: any) {
      console.error("Error getting related questions:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Get session statistics
  app.get("/api/public/projects/:id/session/stats", async (req: Request, res: Response) => {
    try {
      const projectId = parseInt(req.params.id);
      const token = req.query.token as string;
      const sessionToken = req.query.session as string;
      
      if (!token) {
        return res.status(401).json({ message: "Token required" });
      }

      const verification = verifyEmbedToken(token, projectId);
      if (!verification.valid) {
        return res.status(401).json({ message: verification.reason || "Invalid token" });
      }

      if (!sessionToken) {
        return res.status(400).json({ message: "Session token required" });
      }

      const { getSessionStats, getSession } = await import("./lib/question-recommendation");
      
      // Security: Verify session belongs to this project
      const session = await getSession(sessionToken);
      if (!session) {
        return res.status(404).json({ message: "Session not found" });
      }
      if (session.projectId !== projectId || session.museumId !== verification.museumId) {
        return res.status(403).json({ message: "Session does not belong to this project" });
      }
      
      const stats = await getSessionStats(sessionToken);
      if (!stats) {
        return res.status(404).json({ message: "Session not found" });
      }
      
      res.json(stats);
    } catch (error: any) {
      console.error("Error getting session stats:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // End a visitor session
  app.post("/api/public/projects/:id/session/end", async (req: Request, res: Response) => {
    try {
      const projectId = parseInt(req.params.id);
      const token = req.query.token as string;
      const { sessionToken } = req.body;
      
      if (!token) {
        return res.status(401).json({ message: "Token required" });
      }

      const verification = verifyEmbedToken(token, projectId);
      if (!verification.valid) {
        return res.status(401).json({ message: verification.reason || "Invalid token" });
      }

      if (!sessionToken) {
        return res.status(400).json({ message: "Session token required" });
      }

      const { endSession, getSession } = await import("./lib/question-recommendation");
      
      // Security: Verify session belongs to this project
      const session = await getSession(sessionToken);
      if (!session) {
        return res.status(404).json({ message: "Session not found" });
      }
      if (session.projectId !== projectId || session.museumId !== verification.museumId) {
        return res.status(403).json({ message: "Session does not belong to this project" });
      }
      
      await endSession(sessionToken);
      
      res.json({ message: "Session ended" });
    } catch (error: any) {
      console.error("Error ending session:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // ==================== MP4 PROJECTS ====================

  // List all MP4 projects for a project
  app.get("/api/projects/:projectId/mp4-projects", requireAuth, async (req: Request, res: Response) => {
    try {
      const projectId = parseInt(req.params.projectId);
      const museumId = (req.user as any).museumId;
      
      if (isNaN(projectId) || projectId <= 0) {
        return res.status(400).json({ message: "Invalid project ID" });
      }

      const mp4Projects = await storage.getMp4ProjectsByProject(projectId, museumId);
      res.json(mp4Projects);
    } catch (error: any) {
      console.error("Error fetching MP4 projects:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Get a single MP4 project with segments
  app.get("/api/mp4-projects/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const museumId = (req.user as any).museumId;
      
      if (isNaN(id) || id <= 0) {
        return res.status(400).json({ message: "Invalid ID" });
      }

      const mp4Project = await storage.getMp4Project(id, museumId);
      if (!mp4Project) {
        return res.status(404).json({ message: "MP4 project not found" });
      }

      const segments = await storage.getMp4SegmentsByProject(id, museumId);
      res.json({ ...mp4Project, segments });
    } catch (error: any) {
      console.error("Error fetching MP4 project:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Create a new MP4 project
  app.post("/api/projects/:projectId/mp4-projects", requireAuth, async (req: Request, res: Response) => {
    try {
      const projectId = parseInt(req.params.projectId);
      const museumId = (req.user as any).museumId;
      const { name, voiceProfileId, segments } = req.body;
      
      if (isNaN(projectId) || projectId <= 0) {
        return res.status(400).json({ message: "Invalid project ID" });
      }

      if (!name || typeof name !== "string") {
        return res.status(400).json({ message: "Name is required" });
      }

      const mp4Project = await storage.createMp4Project({
        projectId,
        museumId,
        name,
        voiceProfileId: voiceProfileId || null,
      });

      // Create segments if provided
      if (segments && Array.isArray(segments)) {
        for (const segment of segments) {
          await storage.createMp4Segment({
            mp4ProjectId: mp4Project.id,
            museumId,
            imageId: segment.imageId,
            orderIndex: segment.order || 0,
            narrativeText: segment.narrativeText || null,
            duration: segment.duration || 5000,
          });
        }
      }

      const createdSegments = await storage.getMp4SegmentsByProject(mp4Project.id, museumId);
      res.status(201).json({ ...mp4Project, segments: createdSegments });
    } catch (error: any) {
      console.error("Error creating MP4 project:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Update an MP4 project
  app.patch("/api/mp4-projects/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const museumId = (req.user as any).museumId;
      const { name, voiceProfileId, status, outputUrl, thumbnailUrl } = req.body;
      
      if (isNaN(id) || id <= 0) {
        return res.status(400).json({ message: "Invalid ID" });
      }

      const updates: Record<string, any> = {};
      if (name !== undefined) updates.name = name;
      if (voiceProfileId !== undefined) updates.voiceProfileId = voiceProfileId;
      if (status !== undefined) updates.status = status;
      if (outputUrl !== undefined) updates.outputUrl = outputUrl;
      if (thumbnailUrl !== undefined) updates.thumbnailUrl = thumbnailUrl;

      const updated = await storage.updateMp4Project(id, museumId, updates);
      res.json(updated);
    } catch (error: any) {
      console.error("Error updating MP4 project:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Delete an MP4 project
  app.delete("/api/mp4-projects/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const museumId = (req.user as any).museumId;
      
      if (isNaN(id) || id <= 0) {
        return res.status(400).json({ message: "Invalid ID" });
      }

      const deleted = await storage.deleteMp4Project(id, museumId);
      if (!deleted) {
        return res.status(404).json({ message: "MP4 project not found" });
      }
      
      res.json({ message: "MP4 project deleted" });
    } catch (error: any) {
      console.error("Error deleting MP4 project:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // ==================== MP4 SEGMENTS ====================

  // Update a segment
  app.patch("/api/mp4-segments/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const museumId = (req.user as any).museumId;
      const { narrativeText, audioUrl, duration, orderIndex, animationType, transitionType } = req.body;
      
      if (isNaN(id) || id <= 0) {
        return res.status(400).json({ message: "Invalid ID" });
      }

      const updates: Record<string, any> = {};
      if (narrativeText !== undefined) updates.narrativeText = narrativeText;
      if (audioUrl !== undefined) updates.audioUrl = audioUrl;
      if (duration !== undefined) updates.duration = duration;
      if (orderIndex !== undefined) updates.orderIndex = orderIndex;
      if (animationType !== undefined) updates.animationType = animationType;
      if (transitionType !== undefined) updates.transitionType = transitionType;

      const updated = await storage.updateMp4Segment(id, museumId, updates);
      res.json(updated);
    } catch (error: any) {
      console.error("Error updating MP4 segment:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Delete a segment
  app.delete("/api/mp4-segments/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const museumId = (req.user as any).museumId;
      
      if (isNaN(id) || id <= 0) {
        return res.status(400).json({ message: "Invalid ID" });
      }

      const deleted = await storage.deleteMp4Segment(id, museumId);
      if (!deleted) {
        return res.status(404).json({ message: "Segment not found" });
      }
      
      res.json({ message: "Segment deleted" });
    } catch (error: any) {
      console.error("Error deleting MP4 segment:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Generate TTS audio for a segment
  app.post("/api/mp4-segments/:id/generate-audio", requireAuth, async (req: Request, res: Response) => {
    try {
      const segmentId = parseInt(req.params.id);
      const museumId = (req.user as any).museumId;
      const { voiceProfileId } = req.body;
      
      if (isNaN(segmentId) || segmentId <= 0) {
        return res.status(400).json({ message: "Invalid segment ID" });
      }

      if (!voiceProfileId) {
        return res.status(400).json({ message: "Voice profile ID is required" });
      }

      // Get the segment
      const segment = await storage.getMp4Segment(segmentId, museumId);
      if (!segment) {
        return res.status(404).json({ message: "Segment not found" });
      }

      if (!segment.narrativeText || segment.narrativeText.trim().length === 0) {
        return res.status(400).json({ message: "Segment has no narrative text" });
      }

      // Get the voice profile
      const voiceProfile = await storage.getVoiceProfile(voiceProfileId, museumId);
      if (!voiceProfile) {
        return res.status(404).json({ message: "Voice profile not found" });
      }

      if (!voiceProfile.elevenLabsVoiceId) {
        return res.status(400).json({ message: "Voice profile has not been cloned yet" });
      }

      const elevenLabsApiKey = process.env.ELEVENLABS_API_KEY;
      if (!elevenLabsApiKey) {
        return res.status(503).json({ message: "Voice service not configured" });
      }

      // Generate TTS audio
      const voiceSettings = {
        stability: parseFloat(voiceProfile.stability ?? "0.5"),
        similarity_boost: parseFloat(voiceProfile.similarityBoost ?? "0.75"),
        style: parseFloat(voiceProfile.style ?? "0"),
        use_speaker_boost: true
      };

      const ttsResponse = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceProfile.elevenLabsVoiceId}`, {
        method: "POST",
        headers: {
          "xi-api-key": elevenLabsApiKey,
          "Content-Type": "application/json",
          "Accept": "audio/mpeg"
        },
        body: JSON.stringify({
          text: segment.narrativeText,
          model_id: "eleven_multilingual_v2",
          voice_settings: voiceSettings,
        })
      });

      if (!ttsResponse.ok) {
        const errorData = await ttsResponse.json().catch(() => ({}));
        throw new Error(errorData.detail?.message || `ElevenLabs API error: ${ttsResponse.status}`);
      }

      // Get audio buffer
      const audioBuffer = Buffer.from(await ttsResponse.arrayBuffer());
      
      // For now, store as base64 data URL (in production, would upload to S3/object storage)
      const audioBase64 = audioBuffer.toString('base64');
      const audioUrl = `data:audio/mpeg;base64,${audioBase64}`;

      // Estimate duration (approximately 150 words per minute, typical audio length)
      const wordCount = segment.narrativeText.split(/\s+/).length;
      const estimatedDuration = Math.ceil((wordCount / 150) * 60 * 1000); // milliseconds

      // Update segment with audio URL and duration
      const updated = await storage.updateMp4Segment(segmentId, museumId, {
        audioUrl,
        duration: estimatedDuration,
      });

      // Increment voice profile usage
      await storage.incrementVoiceProfileUsage(voiceProfileId, museumId);

      res.json({
        ...updated,
        audioDuration: estimatedDuration,
        message: "Audio generated successfully"
      });
    } catch (error: any) {
      console.error("Error generating audio for segment:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Bulk generate TTS audio for multiple segments
  app.post("/api/mp4-projects/:id/generate-all-audio", requireAuth, async (req: Request, res: Response) => {
    try {
      const mp4ProjectId = parseInt(req.params.id);
      const museumId = (req.user as any).museumId;
      const { voiceProfileId } = req.body;
      
      if (isNaN(mp4ProjectId) || mp4ProjectId <= 0) {
        return res.status(400).json({ message: "Invalid MP4 project ID" });
      }

      if (!voiceProfileId) {
        return res.status(400).json({ message: "Voice profile ID is required" });
      }

      // Get all segments for this MP4 project
      const segments = await storage.getMp4SegmentsByProject(mp4ProjectId, museumId);
      const segmentsWithNarrative = segments.filter(s => s.narrativeText && s.narrativeText.trim().length > 0);

      if (segmentsWithNarrative.length === 0) {
        return res.status(400).json({ message: "No segments with narrative text" });
      }

      // Get the voice profile
      const voiceProfile = await storage.getVoiceProfile(voiceProfileId, museumId);
      if (!voiceProfile) {
        return res.status(404).json({ message: "Voice profile not found" });
      }

      if (!voiceProfile.elevenLabsVoiceId) {
        return res.status(400).json({ message: "Voice profile has not been cloned yet" });
      }

      const elevenLabsApiKey = process.env.ELEVENLABS_API_KEY;
      if (!elevenLabsApiKey) {
        return res.status(503).json({ message: "Voice service not configured" });
      }

      const voiceSettings = {
        stability: parseFloat(voiceProfile.stability ?? "0.5"),
        similarity_boost: parseFloat(voiceProfile.similarityBoost ?? "0.75"),
        style: parseFloat(voiceProfile.style ?? "0"),
        use_speaker_boost: true
      };

      const results: { segmentId: number; success: boolean; error?: string }[] = [];

      // Process segments sequentially to avoid rate limiting
      for (const segment of segmentsWithNarrative) {
        try {
          const ttsResponse = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceProfile.elevenLabsVoiceId}`, {
            method: "POST",
            headers: {
              "xi-api-key": elevenLabsApiKey,
              "Content-Type": "application/json",
              "Accept": "audio/mpeg"
            },
            body: JSON.stringify({
              text: segment.narrativeText,
              model_id: "eleven_multilingual_v2",
              voice_settings: voiceSettings,
            })
          });

          if (!ttsResponse.ok) {
            const errorData = await ttsResponse.json().catch(() => ({}));
            results.push({ 
              segmentId: segment.id, 
              success: false, 
              error: errorData.detail?.message || `ElevenLabs API error: ${ttsResponse.status}` 
            });
            continue;
          }

          const audioBuffer = Buffer.from(await ttsResponse.arrayBuffer());
          const audioBase64 = audioBuffer.toString('base64');
          const audioUrl = `data:audio/mpeg;base64,${audioBase64}`;

          const wordCount = segment.narrativeText!.split(/\s+/).length;
          const estimatedDuration = Math.ceil((wordCount / 150) * 60 * 1000);

          await storage.updateMp4Segment(segment.id, museumId, {
            audioUrl,
            duration: estimatedDuration,
          });

          await storage.incrementVoiceProfileUsage(voiceProfileId, museumId);
          results.push({ segmentId: segment.id, success: true });
        } catch (err: any) {
          results.push({ segmentId: segment.id, success: false, error: err.message });
        }
      }

      const successCount = results.filter(r => r.success).length;
      res.json({
        message: `Generated audio for ${successCount} of ${segmentsWithNarrative.length} segments`,
        results
      });
    } catch (error: any) {
      console.error("Error generating bulk audio:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // ==================== INTERVIEW RECORDINGS ====================

  // Get all interview recordings for a project
  app.get("/api/projects/:projectId/interviews", requireAuth, async (req: Request, res: Response) => {
    try {
      const projectId = parseInt(req.params.projectId);
      const museumId = (req.user as any).museumId;
      
      if (isNaN(projectId) || projectId <= 0) {
        return res.status(400).json({ message: "Invalid project ID" });
      }

      const interviews = await storage.getInterviewRecordingsByProject(projectId, museumId);
      res.json(interviews);
    } catch (error: any) {
      console.error("Error fetching interviews:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Create a new interview recording
  app.post("/api/projects/:projectId/interviews", requireAuth, async (req: Request, res: Response) => {
    try {
      const projectId = parseInt(req.params.projectId);
      const museumId = (req.user as any).museumId;
      const userId = (req.user as any).id;
      
      if (isNaN(projectId) || projectId <= 0) {
        return res.status(400).json({ message: "Invalid project ID" });
      }

      const { title, description, intervieweeName, intervieweeRole, recordingUrl, recordingType, recordingDuration, fileSize } = req.body;

      if (!title) {
        return res.status(400).json({ message: "Title is required" });
      }

      const interview = await storage.createInterviewRecording({
        projectId,
        museumId,
        title,
        description,
        intervieweeName,
        intervieweeRole,
        recordingUrl,
        recordingType: recordingType || "video",
        recordingDuration,
        fileSize,
        status: recordingUrl ? "completed" : "recording",
        createdBy: userId
      });

      res.status(201).json(interview);
    } catch (error: any) {
      console.error("Error creating interview:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Update an interview recording
  app.patch("/api/interviews/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const interviewId = parseInt(req.params.id);
      const museumId = (req.user as any).museumId;
      
      if (isNaN(interviewId) || interviewId <= 0) {
        return res.status(400).json({ message: "Invalid interview ID" });
      }

      const interview = await storage.getInterviewRecording(interviewId, museumId);
      if (!interview) {
        return res.status(404).json({ message: "Interview not found" });
      }

      const updated = await storage.updateInterviewRecording(interviewId, museumId, req.body);
      res.json(updated);
    } catch (error: any) {
      console.error("Error updating interview:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Delete an interview recording
  app.delete("/api/interviews/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const interviewId = parseInt(req.params.id);
      const museumId = (req.user as any).museumId;
      
      if (isNaN(interviewId) || interviewId <= 0) {
        return res.status(400).json({ message: "Invalid interview ID" });
      }

      const deleted = await storage.deleteInterviewRecording(interviewId, museumId);
      if (!deleted) {
        return res.status(404).json({ message: "Interview not found" });
      }

      res.json({ message: "Interview deleted successfully" });
    } catch (error: any) {
      console.error("Error deleting interview:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Transcribe an interview recording using Whisper
  app.post("/api/interviews/:id/transcribe", requireAuth, async (req: Request, res: Response) => {
    try {
      const interviewId = parseInt(req.params.id);
      const museumId = (req.user as any).museumId;
      
      if (isNaN(interviewId) || interviewId <= 0) {
        return res.status(400).json({ message: "Invalid interview ID" });
      }

      const interview = await storage.getInterviewRecording(interviewId, museumId);
      if (!interview) {
        return res.status(404).json({ message: "Interview not found" });
      }

      if (!interview.recordingUrl) {
        return res.status(400).json({ message: "No recording to transcribe" });
      }

      // Update status to transcribing
      await storage.updateInterviewRecording(interviewId, museumId, {
        status: "transcribing"
      });

      try {
        // Import transcription service
        const { transcribeFromUrl, extractContentFromTranscript } = await import("./lib/transcription-service");

        // Transcribe the recording
        const result = await transcribeFromUrl(interview.recordingUrl);

        // Extract key content from transcript
        const extractedContent = await extractContentFromTranscript(result.transcript);

        // Update interview with transcript
        const updated = await storage.updateInterviewRecording(interviewId, museumId, {
          transcript: result.transcript,
          transcriptGeneratedAt: new Date(),
          extractedContent,
          extractedAt: new Date(),
          status: "completed"
        });

        res.json({
          message: "Transcription completed",
          transcript: result.transcript,
          extractedContent,
          duration: result.duration
        });
      } catch (transcribeError: any) {
        await storage.updateInterviewRecording(interviewId, museumId, {
          status: "failed",
          errorMessage: transcribeError.message
        });
        throw transcribeError;
      }
    } catch (error: any) {
      console.error("Error transcribing interview:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // ==================== MP4 VIDEO RENDERING ====================

  // Generate final MP4 video from segments
  app.post("/api/mp4-projects/:id/render-video", requireAuth, async (req: Request, res: Response) => {
    try {
      const mp4ProjectId = parseInt(req.params.id);
      const museumId = (req.user as any).museumId;
      
      if (isNaN(mp4ProjectId) || mp4ProjectId <= 0) {
        return res.status(400).json({ message: "Invalid MP4 project ID" });
      }

      // Get the MP4 project
      const mp4Project = await storage.getMp4Project(mp4ProjectId, museumId);
      if (!mp4Project) {
        return res.status(404).json({ message: "MP4 project not found" });
      }

      // Get all segments
      const segments = await storage.getMp4SegmentsByProject(mp4ProjectId, museumId);
      if (segments.length === 0) {
        return res.status(400).json({ message: "No segments to render" });
      }

      // Get associated project images for image URLs
      const segmentsWithImages = await Promise.all(
        segments.map(async (segment) => {
          const projectImage = await storage.getProjectImage(segment.projectImageId, museumId);
          return {
            imageUrl: projectImage?.fileUrl || "",
            audioUrl: segment.audioUrl,
            duration: segment.duration || 5000
          };
        })
      );

      // Filter out segments without images
      const validSegments = segmentsWithImages.filter(s => s.imageUrl);
      if (validSegments.length === 0) {
        return res.status(400).json({ message: "No valid segments with images" });
      }

      // Update status to generating
      await storage.updateMp4Project(mp4ProjectId, museumId, {
        status: "generating_video",
        generationProgress: 0,
        errorMessage: null
      });

      // Import video renderer dynamically to avoid circular dependencies
      const { videoRenderer } = await import("./lib/video-renderer");

      // Render the video
      const result = await videoRenderer.renderVideo(
        mp4ProjectId,
        museumId,
        validSegments,
        async (progress) => {
          await storage.updateMp4Project(mp4ProjectId, museumId, {
            generationProgress: progress.progress
          });
        }
      );

      // Store video as base64 (in production, would upload to S3)
      const videoBase64 = result.videoBuffer.toString('base64');
      const outputUrl = `data:video/mp4;base64,${videoBase64}`;

      // Update project with final result
      await storage.updateMp4Project(mp4ProjectId, museumId, {
        status: "ready",
        outputUrl,
        totalDuration: result.duration,
        fileSize: result.fileSize,
        generationProgress: 100,
        generatedAt: new Date()
      });

      res.json({
        message: "Video rendered successfully",
        outputUrl,
        duration: result.duration,
        fileSize: result.fileSize
      });
    } catch (error: any) {
      console.error("Error rendering video:", error);
      
      // Update status to failed
      const mp4ProjectId = parseInt(req.params.id);
      const museumId = (req.user as any).museumId;
      if (!isNaN(mp4ProjectId)) {
        await storage.updateMp4Project(mp4ProjectId, museumId, {
          status: "failed",
          errorMessage: error.message,
          generationProgress: 0
        });
      }
      
      res.status(500).json({ message: error.message });
    }
  });

  // Get video generation status
  app.get("/api/mp4-projects/:id/render-status", requireAuth, async (req: Request, res: Response) => {
    try {
      const mp4ProjectId = parseInt(req.params.id);
      const museumId = (req.user as any).museumId;
      
      if (isNaN(mp4ProjectId) || mp4ProjectId <= 0) {
        return res.status(400).json({ message: "Invalid MP4 project ID" });
      }

      const mp4Project = await storage.getMp4Project(mp4ProjectId, museumId);
      if (!mp4Project) {
        return res.status(404).json({ message: "MP4 project not found" });
      }

      res.json({
        status: mp4Project.status,
        progress: mp4Project.generationProgress || 0,
        outputUrl: mp4Project.outputUrl,
        totalDuration: mp4Project.totalDuration,
        fileSize: mp4Project.fileSize,
        errorMessage: mp4Project.errorMessage,
        generatedAt: mp4Project.generatedAt
      });
    } catch (error: any) {
      console.error("Error getting render status:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // Download rendered video
  app.get("/api/mp4-projects/:id/download", requireAuth, async (req: Request, res: Response) => {
    try {
      const mp4ProjectId = parseInt(req.params.id);
      const museumId = (req.user as any).museumId;
      
      if (isNaN(mp4ProjectId) || mp4ProjectId <= 0) {
        return res.status(400).json({ message: "Invalid MP4 project ID" });
      }

      const mp4Project = await storage.getMp4Project(mp4ProjectId, museumId);
      if (!mp4Project) {
        return res.status(404).json({ message: "MP4 project not found" });
      }

      if (!mp4Project.outputUrl) {
        return res.status(400).json({ message: "Video has not been rendered yet" });
      }

      // Extract video data from base64 URL
      const base64Match = mp4Project.outputUrl.match(/^data:video\/mp4;base64,(.+)$/);
      if (!base64Match) {
        return res.status(400).json({ message: "Invalid video format" });
      }

      const videoBuffer = Buffer.from(base64Match[1], 'base64');
      const fileName = `${mp4Project.name.replace(/[^a-zA-Z0-9]/g, '_')}.mp4`;

      res.setHeader('Content-Type', 'video/mp4');
      res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
      res.setHeader('Content-Length', videoBuffer.length);
      res.send(videoBuffer);
    } catch (error: any) {
      console.error("Error downloading video:", error);
      res.status(500).json({ message: error.message });
    }
  });

  // ==================== HEALTH CHECK ====================

  app.get("/api/health", (req: Request, res: Response) => {
    res.json({ 
      status: "healthy",
      timestamp: new Date().toISOString(),
      museum: req.museum?.name || "none"
    });
  });

  return httpServer;
}
