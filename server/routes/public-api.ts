import { Router, Request, Response } from "express";
import crypto from "crypto";
import { storage } from "../storage";
import { requireAuth } from "../lib/multi-tenant";
import { asyncHandler } from "./middleware/error-handler";
import { publicApiLimiter, askQuestionLimiter } from "./middleware/rate-limiter";
import { auditLogger } from "./middleware/audit-logger";

const router = Router();

router.use(auditLogger());

const EMBED_TOKEN_SECRET = process.env.SESSION_SECRET || 'museummind-embed-secret-key';
const EMBED_TOKEN_EXPIRY_DAYS = 365;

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
    
    if (!crypto.timingSafeEqual(Buffer.from(signature, 'hex'), Buffer.from(expectedSignature, 'hex'))) {
      return { museumId: 0, valid: false, error: 'Invalid token signature' };
    }
    
    const payload = JSON.parse(data);
    
    if (payload.exp < Date.now()) {
      return { museumId: 0, valid: false, error: 'Token expired' };
    }
    
    if (payload.p !== projectId) {
      return { museumId: 0, valid: false, error: 'Token not valid for this project' };
    }
    
    return { museumId: payload.m, valid: true };
  } catch (e) {
    return { museumId: 0, valid: false, error: 'Invalid token' };
  }
}

router.post("/projects/:id/embed-token", requireAuth, asyncHandler(async (req: Request, res: Response) => {
  const museumId = (req.user as any).museumId;
  const projectId = parseInt(req.params.id);
  
  const project = await storage.getProject(projectId, museumId);
  if (!project) {
    res.status(404).json({ message: "Project not found" });
    return;
  }

  const token = createEmbedToken(museumId, projectId);
  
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
}));

router.get("/public/projects/:id", publicApiLimiter, asyncHandler(async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.id);
  const token = req.query.token as string;
  
  if (!token) {
    res.status(401).json({ message: "Token required" });
    return;
  }

  const verification = verifyEmbedToken(token, projectId);
  if (!verification.valid) {
    res.status(401).json({ message: verification.error });
    return;
  }
  
  const project = await storage.getProject(projectId, verification.museumId);
  if (!project) {
    res.status(404).json({ message: "Project not found" });
    return;
  }

  res.json({
    id: project.id,
    name: project.name,
    type: project.type,
    colorTheme: project.colorTheme,
    primaryColor: project.primaryColor,
    brandingColor: project.brandingColor,
    brandingLogoUrl: project.brandingLogoUrl
  });
}));

router.get("/public/projects/:id/questions", publicApiLimiter, asyncHandler(async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.id);
  const token = req.query.token as string;
  
  if (!token) {
    res.status(401).json({ message: "Token required" });
    return;
  }

  const verification = verifyEmbedToken(token, projectId);
  if (!verification.valid) {
    res.status(401).json({ message: verification.error });
    return;
  }
  
  const questions = await storage.getQuestionsByProject(projectId, verification.museumId);
  const publicQuestions = questions
    .filter((q: any) => q.status === 'answered' && q.answer)
    .map((q: any) => ({
      id: q.id,
      question: q.question,
      answer: q.answer,
      targetAudience: q.targetAudience,
      status: q.status
    }));

  res.json(publicQuestions);
}));

router.get("/public/projects/:id/avatar", publicApiLimiter, asyncHandler(async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.id);
  const token = req.query.token as string;
  
  if (!token) {
    res.status(401).json({ message: "Token required" });
    return;
  }

  const verification = verifyEmbedToken(token, projectId);
  if (!verification.valid) {
    res.status(401).json({ message: verification.error });
    return;
  }
  
  const avatars = await storage.getHeygenAvatars(verification.museumId);
  const defaultAvatar = avatars.find((a: any) => a.isDefault && a.status === 'ready') || 
                       avatars.find((a: any) => a.status === 'ready');
  
  if (!defaultAvatar) {
    res.json(null);
    return;
  }

  res.json({
    id: defaultAvatar.id,
    name: defaultAvatar.name,
    sourceUrl: defaultAvatar.sourceUrl,
    status: defaultAvatar.status
  });
}));

router.get("/public/projects/:projectId/videos/:videoId", publicApiLimiter, asyncHandler(async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.projectId);
  const videoId = parseInt(req.params.videoId);
  const token = req.query.token as string;
  
  if (!token) {
    res.status(401).json({ message: "Token required" });
    return;
  }

  if (isNaN(projectId) || isNaN(videoId)) {
    res.status(400).json({ message: "Invalid project or video ID" });
    return;
  }

  const verification = verifyEmbedToken(token, projectId);
  if (!verification.valid) {
    res.status(401).json({ message: verification.error });
    return;
  }
  
  const video = await storage.getAvatarVideo(videoId, verification.museumId);
  if (!video || video.projectId !== projectId) {
    res.status(404).json({ message: "Video not found" });
    return;
  }

  if (video.status !== 'ready' || !video.mediaUrl) {
    res.status(404).json({ message: "Video not ready" });
    return;
  }

  res.json({
    id: video.id,
    mediaUrl: video.mediaUrl,
    thumbnailUrl: video.thumbnailUrl,
    duration: video.duration,
    answerText: video.answerText
  });
}));

router.get("/public/projects/:id/videos", publicApiLimiter, asyncHandler(async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.id);
  const token = req.query.token as string;
  
  if (!token) {
    res.status(401).json({ message: "Token required" });
    return;
  }

  const verification = verifyEmbedToken(token, projectId);
  if (!verification.valid) {
    res.status(401).json({ message: verification.error });
    return;
  }
  
  const videos = await storage.getAvatarVideosByProject(projectId, verification.museumId);
  const publicVideos = videos
    .filter((v: any) => v.status === 'ready' && v.mediaUrl)
    .map((v: any) => ({
      id: v.id,
      mediaUrl: v.mediaUrl,
      thumbnailUrl: v.thumbnailUrl,
      duration: v.duration,
      answerText: v.answerText,
      generatedQuestionId: v.generatedQuestionId
    }));

  res.json(publicVideos);
}));

router.post("/public/projects/:id/ask", askQuestionLimiter, asyncHandler(async (req: Request, res: Response) => {
  const projectId = parseInt(req.params.id);
  const token = req.query.token as string;
  const { question } = req.body;
  
  if (!token) {
    res.status(401).json({ message: "Token required" });
    return;
  }

  if (!question) {
    res.status(400).json({ message: "Question required" });
    return;
  }

  const verification = verifyEmbedToken(token, projectId);
  if (!verification.valid) {
    res.status(401).json({ message: verification.error });
    return;
  }
  
  const project = await storage.getProject(projectId, verification.museumId);
  if (!project) {
    res.status(404).json({ message: "Project not found" });
    return;
  }

  const questions = await storage.getQuestionsByProject(projectId, verification.museumId);
  const matchingQuestion = questions.find((q: any) => 
    q.question.toLowerCase().includes(question.toLowerCase()) ||
    question.toLowerCase().includes(q.question.toLowerCase())
  );

  if (matchingQuestion?.answer) {
    res.json({
      answer: matchingQuestion.answer,
      followUps: []
    });
    return;
  }

  res.json({
    answer: `Thank you for your question about ${project.name}. Our collection specialists are working to provide more detailed responses. Please try one of the suggested questions above.`,
    followUps: []
  });
}));

export default router;
