import { Router, Request, Response } from "express";
import { storage } from "../storage";
import { requireAuth, requireSameMuseum } from "../lib/multi-tenant";
import { uploadContentImage } from "../lib/upload";
import { asyncHandler } from "./middleware/error-handler";

const router = Router();

router.get("/dashboard/stats", requireAuth, requireSameMuseum, asyncHandler(async (req: Request, res: Response) => {
  try {
    const stats = await storage.getDashboardStats(req.museum!.id);
    res.json(stats);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
}));

router.get("/museum", requireAuth, requireSameMuseum, asyncHandler(async (req: Request, res: Response) => {
  try {
    const museum = await storage.getMuseum(req.museum!.id);
    if (!museum) {
      res.status(404).json({ message: "Museum not found" });
      return;
    }
    res.json(museum);
  } catch (error: any) {
    console.error("Error fetching museum:", error);
    res.status(500).json({ message: error.message });
  }
}));

router.patch("/museum/branding", requireAuth, requireSameMuseum, asyncHandler(async (req: Request, res: Response) => {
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
}));

router.patch("/museum/settings", requireAuth, requireSameMuseum, asyncHandler(async (req: Request, res: Response) => {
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
}));

router.post("/museum/logo", requireAuth, requireSameMuseum, uploadContentImage.single('logo'), asyncHandler(async (req: Request, res: Response) => {
  try {
    const file = req.file;
    if (!file) {
      res.status(400).json({ message: "Logo file is required" });
      return;
    }

    const logoUrl = `/uploads/content/${file.filename}`;
    const museum = await storage.updateMuseumSettings(req.museum!.id, { logo: logoUrl });
    res.json({ logoUrl, museum });
  } catch (error: any) {
    console.error("Error uploading logo:", error);
    res.status(500).json({ message: error.message });
  }
}));

router.get("/system/data-quality", requireAuth, requireSameMuseum, asyncHandler(async (req: Request, res: Response) => {
  try {
    const metrics = await storage.getDataQualityMetrics(req.museum!.id);
    res.json(metrics);
  } catch (error: any) {
    console.error("Error fetching data quality metrics:", error);
    res.status(500).json({ message: error.message });
  }
}));

router.get("/system/integrations-status", requireAuth, requireSameMuseum, asyncHandler(async (req: Request, res: Response) => {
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
}));

export default router;
