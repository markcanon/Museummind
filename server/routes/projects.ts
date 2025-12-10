import { Router, Request, Response } from "express";
import { z } from "zod";
import { storage } from "../storage";
import { requireAuth, requireSameMuseum } from "../lib/multi-tenant";
import { uploadLogo, uploadDocument, uploadContentImage } from "../lib/upload";
import { 
  insertProjectSchema, 
  insertDocumentSchema, 
  insertGeneratedQuestionSchema, 
  insertWebCrawlSchema, 
  insertInterviewSessionSchema, 
  brandingSchema 
} from "@shared/schema";
import { enqueueJob } from "../lib/job-queue";
import { trackDocumentUpload } from "../lib/usage-tracker";
import { asyncHandler } from "./middleware/error-handler";
import { generateSingleQuestionAnswer } from "../lib/answer-generation-processor";
import type { AudienceLevel } from "../lib/question-prompts";

const router = Router();

// ==================== PROJECTS ====================

router.get("/", requireAuth, requireSameMuseum, asyncHandler(async (req: Request, res: Response) => {
  try {
    const projects = await storage.getProjects(req.museum!.id);
    res.json(projects);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}));

router.get("/summary", requireAuth, requireSameMuseum, asyncHandler(async (req: Request, res: Response) => {
  try {
    const museumId = req.museum!.id;
    const projects = await storage.getProjects(museumId);
    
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
    
    const projectsWithQuestions = projectsWithCounts.filter(p => p.questionsCount > 0);
    
    res.json(projectsWithQuestions);
  } catch (error: any) {
    console.error("Error fetching projects summary:", error);
    res.status(500).json({ message: error.message });
  }
}));

router.get("/:id", requireAuth, requireSameMuseum, asyncHandler(async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    const project = await storage.getProject(id, req.museum!.id);
    
    if (!project) {
      res.status(404).json({ message: "Project not found" });
      return;
    }
    
    res.json(project);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}));

router.post("/", requireAuth, requireSameMuseum, asyncHandler(async (req: Request, res: Response) => {
  try {
    const data = insertProjectSchema.parse({
      ...req.body,
      museumId: req.museum!.id,
      createdBy: (req.user as any).id
    });

    const project = await storage.createProject(data);

    // Always trigger question generation on project creation
    // Questions are generated in the background (150 total: 50 per audience tier)
    try {
      await enqueueJob(
        "question-generation",
        "generate_questions",
        req.museum!.id,
        "project",
        project.id,
        {
          projectId: project.id,
          projectType: project.type,
          artistName: project.artistName,
          artistNames: project.artistNames,
          schoolName: project.schoolName,
          themeName: project.themeName,
          language: project.language
        }
      );
      console.log(`[Project Create] Queued question generation for project ${project.id}`);
    } catch (queueError: any) {
      console.error(`[Project Create] Failed to queue question generation:`, queueError.message);
      // Don't fail project creation if queue fails
    }

    res.status(201).json(project);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: "Validation error", errors: error.errors });
      return;
    }
    res.status(500).json({ message: error.message });
  }
}));

router.patch("/:id", requireAuth, requireSameMuseum, asyncHandler(async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    const updated = await storage.updateProject(id, req.museum!.id, req.body);
    res.json(updated);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}));

router.delete("/:id", requireAuth, requireSameMuseum, asyncHandler(async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    await storage.deleteProject(id, req.museum!.id);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}));

// ==================== BRANDING ====================

router.post("/branding/upload-logo", requireAuth, uploadLogo.single('logo'), asyncHandler(async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      res.status(400).json({ message: "No file uploaded" });
      return;
    }

    const logoUrl = `/uploads/branding/${req.file.filename}`;
    res.json({ logoUrl });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}));

router.patch("/:id/branding", requireAuth, requireSameMuseum, asyncHandler(async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    
    const validated = brandingSchema.parse(req.body);

    const colorTheme: any = {};
    
    if (validated.logoPlacement) colorTheme.logoPlacement = validated.logoPlacement;
    if (validated.slideBackgroundColor) colorTheme.slideBackgroundColor = validated.slideBackgroundColor;
    if (validated.infoPanelBackgroundColor) colorTheme.infoPanelBackgroundColor = validated.infoPanelBackgroundColor;
    if (validated.accentColor) colorTheme.accentColor = validated.accentColor;
    if (validated.buttonColor) colorTheme.buttonColor = validated.buttonColor;
    if (validated.textColor) colorTheme.textColor = validated.textColor;

    const brandingData: any = {
      colorTheme,
    };
    
    if (validated.logoUrl) brandingData.brandingLogoUrl = validated.logoUrl;
    if (validated.accentColor) brandingData.primaryColor = validated.accentColor;
    if (validated.buttonColor) brandingData.brandingColor = validated.buttonColor;

    const updated = await storage.updateProject(id, req.museum!.id, brandingData);
    res.json(updated);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: "Validation error", errors: error.errors });
      return;
    }
    res.status(500).json({ message: error.message });
  }
}));

// ==================== DOCUMENTS ====================

router.get("/:id/documents", requireAuth, requireSameMuseum, asyncHandler(async (req: Request, res: Response) => {
  try {
    const projectId = parseInt(req.params.id);
    const documents = await storage.getDocumentsByProject(projectId, req.museum!.id);
    res.json(documents);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}));

router.post("/:id/documents", requireAuth, requireSameMuseum, uploadDocument.single('file'), asyncHandler(async (req: Request, res: Response) => {
  try {
    const projectId = parseInt(req.params.id);
    const file = req.file;
    
    if (!file) {
      res.status(400).json({ message: "No file uploaded" });
      return;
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

    await trackDocumentUpload(
      req.museum!.id, 
      projectId, 
      file.size, 
      file.originalname, 
      file.mimetype
    );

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
      res.status(400).json({ message: "Validation error", errors: error.errors });
      return;
    }
    res.status(500).json({ message: error.message });
  }
}));

// ==================== WEB CRAWLS ====================

router.get("/:id/web-crawls", requireAuth, requireSameMuseum, asyncHandler(async (req: Request, res: Response) => {
  try {
    const projectId = parseInt(req.params.id);
    const webCrawls = await storage.getWebCrawlsByProject(projectId, req.museum!.id);
    res.json(webCrawls);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}));

router.post("/:id/web-crawls", requireAuth, requireSameMuseum, asyncHandler(async (req: Request, res: Response) => {
  try {
    const projectId = parseInt(req.params.id);
    const { url, crawlOptions } = req.body;

    if (!url || typeof url !== "string") {
      res.status(400).json({ message: "URL is required" });
      return;
    }

    try {
      new URL(url);
    } catch {
      res.status(400).json({ message: "Invalid URL format" });
      return;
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
      res.status(400).json({ message: "Validation error", errors: error.errors });
      return;
    }
    res.status(500).json({ message: error.message });
  }
}));

// ==================== PROJECT IMAGES ====================

router.get("/:id/images", requireAuth, requireSameMuseum, asyncHandler(async (req: Request, res: Response) => {
  try {
    const projectId = parseInt(req.params.id);
    const images = await storage.getProjectImagesByProject(projectId, req.museum!.id);
    res.json(images);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}));

router.post("/:id/images", requireAuth, requireSameMuseum, uploadContentImage.single('file'), asyncHandler(async (req: Request, res: Response) => {
  console.log("[Image Upload] Starting upload for project", req.params.id);
  console.log("[Image Upload] File received:", req.file ? req.file.originalname : "NO FILE");
  try {
    const projectId = parseInt(req.params.id);
    const file = req.file;

    if (!file) {
      console.log("[Image Upload] No file in request");
      res.status(400).json({ message: "No file uploaded" });
      return;
    }

    const fileUrl = `/uploads/content/${file.filename}`;
    console.log("[Image Upload] File saved to:", fileUrl);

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
      uploadedBy: (req.user as any).id
    });

    console.log("[Image Upload] Image created in DB:", image.id);
    res.status(201).json(image);
  } catch (error: any) {
    console.error("[Image Upload] Error:", error);
    res.status(500).json({ message: error.message });
  }
}));

router.patch("/:id/images/:imageId", requireAuth, requireSameMuseum, asyncHandler(async (req: Request, res: Response) => {
  try {
    const imageId = parseInt(req.params.imageId);
    const { title, description, altText, category, sortOrder } = req.body;

    const image = await storage.updateProjectImage(imageId, req.museum!.id, {
      title,
      description,
      altText,
      category,
      sortOrder
    });

    res.json(image);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}));

router.delete("/:id/images/:imageId", requireAuth, requireSameMuseum, asyncHandler(async (req: Request, res: Response) => {
  try {
    const imageId = parseInt(req.params.imageId);
    await storage.deleteProjectImage(imageId, req.museum!.id);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}));

// ==================== INTERVIEW SESSIONS ====================

router.get("/:id/interviews", requireAuth, requireSameMuseum, asyncHandler(async (req: Request, res: Response) => {
  try {
    const projectId = parseInt(req.params.id);
    const sessions = await storage.getInterviewSessionsByProject(projectId, req.museum!.id);
    res.json(sessions);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}));

router.post("/:id/interviews", requireAuth, requireSameMuseum, asyncHandler(async (req: Request, res: Response) => {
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
      res.status(400).json({ message: "Validation error", errors: error.errors });
      return;
    }
    res.status(500).json({ message: error.message });
  }
}));

router.patch("/interviews/:id", requireAuth, requireSameMuseum, asyncHandler(async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    const updated = await storage.updateInterviewSession(id, req.museum!.id, req.body);
    res.json(updated);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}));

// ==================== QUESTIONS ====================

router.get("/questions", requireAuth, asyncHandler(async (req: Request, res: Response) => {
  try {
    const questions = await storage.getAllQuestionsByMuseum(req.museum!.id);
    res.json(questions);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}));

router.get("/:id/questions", requireAuth, requireSameMuseum, asyncHandler(async (req: Request, res: Response) => {
  try {
    const projectId = parseInt(req.params.id);
    const questions = await storage.getQuestionsByProject(projectId, req.museum!.id);
    res.json(questions);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}));

router.post("/:id/questions", requireAuth, requireSameMuseum, asyncHandler(async (req: Request, res: Response) => {
  try {
    const projectId = parseInt(req.params.id);
    
    const data = insertGeneratedQuestionSchema.parse({
      ...req.body,
      projectId,
      museumId: req.museum!.id,
      source: req.body.source || "manual",
      status: "pending_answer"
    });

    // Create the question first
    const question = await storage.createQuestion(data);

    // If generateAnswer flag is set, automatically generate an answer
    if (req.body.generateAnswer !== false) {
      try {
        const answer = await generateSingleQuestionAnswer(
          projectId,
          question.id,
          question.question,
          question.targetAudience as AudienceLevel
        );
        
        // Return the question with the generated answer
        res.status(201).json({ ...question, answer, status: "answered" });
        return;
      } catch (answerError: any) {
        console.error("[Question Create] Failed to generate answer:", answerError.message);
        // Still return the question, just without the answer
        res.status(201).json({ ...question, answerGenerationError: answerError.message });
        return;
      }
    }

    res.status(201).json(question);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: "Validation error", errors: error.errors });
      return;
    }
    res.status(500).json({ message: error.message });
  }
}));

router.patch("/questions/:id", requireAuth, requireSameMuseum, asyncHandler(async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    const updated = await storage.updateQuestion(id, req.museum!.id, req.body);
    res.json(updated);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}));

// ==================== QUESTION/ANSWER GENERATION ====================

/**
 * Trigger question generation for a project
 * POST /api/projects/:id/generate-questions
 * 
 * Generates 150 questions (50 per audience tier) without answers
 * Questions are needed for the Interview section
 */
router.post("/:id/generate-questions", requireAuth, requireSameMuseum, asyncHandler(async (req: Request, res: Response) => {
  try {
    const projectId = parseInt(req.params.id);
    const museumId = req.museum!.id;

    // Get project details
    const project = await storage.getProject(projectId, museumId);
    if (!project) {
      res.status(404).json({ message: "Project not found" });
      return;
    }

    // Check if already processing
    if (project.questionGenerationStatus === "processing") {
      res.status(409).json({ 
        message: "Question generation is already in progress",
        status: project.questionGenerationStatus
      });
      return;
    }

    // Queue the question generation job
    const job = await enqueueJob(
      "question-generation",
      "generate_questions",
      museumId,
      "project",
      projectId,
      {
        projectId,
        projectType: project.type,
        artistName: project.artistName,
        artistNames: project.artistNames,
        schoolName: project.schoolName,
        themeName: project.themeName,
        language: project.language
      }
    );

    res.status(202).json({
      message: "Question generation started",
      jobId: job.id,
      projectId,
      expectedQuestions: 150
    });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}));

/**
 * Trigger answer generation for a project
 * POST /api/projects/:id/generate-answers
 * 
 * Generates 150-180 word answers for questions without answers
 * Answers are needed for video generation
 */
router.post("/:id/generate-answers", requireAuth, requireSameMuseum, asyncHandler(async (req: Request, res: Response) => {
  try {
    const projectId = parseInt(req.params.id);
    const museumId = req.museum!.id;
    const { questionIds } = req.body;

    // Get project details
    const project = await storage.getProject(projectId, museumId);
    if (!project) {
      res.status(404).json({ message: "Project not found" });
      return;
    }

    // Check if already processing
    if (project.answerGenerationStatus === "processing") {
      res.status(409).json({ 
        message: "Answer generation is already in progress",
        status: project.answerGenerationStatus,
        progress: project.answerGenerationProgress,
        total: project.answerGenerationTotal
      });
      return;
    }

    // Count pending questions
    const questions = await storage.getQuestionsByProject(projectId, museumId);
    const pendingQuestions = questions.filter(q => q.status === "pending_answer");

    if (pendingQuestions.length === 0) {
      res.status(400).json({ 
        message: "No questions pending answers",
        totalQuestions: questions.length
      });
      return;
    }

    // Queue the answer generation job
    const job = await enqueueJob(
      "embedding-generation",
      "generate_answers",
      museumId,
      "project",
      projectId,
      {
        projectId,
        questionIds: questionIds || undefined
      }
    );

    res.status(202).json({
      message: "Answer generation started",
      jobId: job.id,
      projectId,
      pendingQuestions: pendingQuestions.length
    });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}));

/**
 * Get generation status for a project
 * GET /api/projects/:id/generation-status
 */
router.get("/:id/generation-status", requireAuth, requireSameMuseum, asyncHandler(async (req: Request, res: Response) => {
  try {
    const projectId = parseInt(req.params.id);
    const museumId = req.museum!.id;

    const project = await storage.getProject(projectId, museumId);
    if (!project) {
      res.status(404).json({ message: "Project not found" });
      return;
    }

    // Get question counts by status
    const questions = await storage.getQuestionsByProject(projectId, museumId);
    const statusCounts = {
      pending: questions.filter(q => q.status === "pending").length,
      pending_answer: questions.filter(q => q.status === "pending_answer").length,
      answered: questions.filter(q => q.status === "answered").length,
      embedded: questions.filter(q => q.status === "embedded").length,
      failed: questions.filter(q => q.status === "failed").length
    };

    res.json({
      projectId,
      questionGeneration: {
        status: project.questionGenerationStatus,
        error: project.questionGenerationError,
        totalQuestions: project.questionCount
      },
      answerGeneration: {
        status: project.answerGenerationStatus,
        progress: project.answerGenerationProgress,
        total: project.answerGenerationTotal
      },
      questionCounts: statusCounts,
      totalQuestions: questions.length
    });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}));

// ==================== CONTENT MODULES ====================

router.get("/:id/content-modules", requireAuth, requireSameMuseum, asyncHandler(async (req: Request, res: Response) => {
  try {
    const projectId = parseInt(req.params.id);
    const modules = await storage.getContentModulesByProject(projectId, req.museum!.id);
    res.json(modules);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}));

router.post("/:id/content-modules", requireAuth, requireSameMuseum, uploadContentImage.single('image'), asyncHandler(async (req: Request, res: Response) => {
  try {
    const projectId = parseInt(req.params.id);
    
    const existingModules = await storage.getContentModulesByProject(projectId, req.museum!.id);
    const order = existingModules.length;
    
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
}));

router.patch("/:projectId/content-modules/:id", requireAuth, requireSameMuseum, asyncHandler(async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    const updated = await storage.updateContentModule(id, req.museum!.id, req.body);
    res.json(updated);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}));

router.delete("/:projectId/content-modules/:id", requireAuth, requireSameMuseum, asyncHandler(async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    await storage.deleteContentModule(id, req.museum!.id);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}));

router.post("/:id/content-modules/reorder", requireAuth, requireSameMuseum, asyncHandler(async (req: Request, res: Response) => {
  try {
    const projectId = parseInt(req.params.id);
    const { moduleIds, orderedIds } = req.body;
    const ids = moduleIds || orderedIds;
    
    if (!Array.isArray(ids)) {
      res.status(400).json({ message: "moduleIds or orderedIds array is required" });
      return;
    }
    
    await storage.reorderContentModules(projectId, req.museum!.id, ids);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}));

export default router;
