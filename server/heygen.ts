import { storage } from "./storage";

const HEYGEN_API_BASE = "https://api.heygen.com";

interface HeyGenVideoInput {
  character: {
    type: "avatar";
    avatar_id: string;
    scale?: number;
  };
  voice: {
    type: "text";
    input_text: string;
    voice_id?: string;
    speed?: number;
  };
  background?: {
    type: "color" | "image";
    value: string;
  };
}

interface HeyGenVideoRequest {
  video_inputs: HeyGenVideoInput[];
  dimension?: {
    width: number;
    height: number;
  };
  aspect_ratio?: string;
  test?: boolean;
}

interface HeyGenVideoResponse {
  error: string | null;
  data: {
    video_id: string;
  };
}

interface HeyGenVideoStatusResponse {
  error: string | null;
  data: {
    video_id: string;
    status: "pending" | "processing" | "completed" | "failed";
    video_url?: string;
    thumbnail_url?: string;
    duration?: number;
    error?: string;
  };
}

interface HeyGenStreamingSessionResponse {
  error: string | null;
  data: {
    session_id: string;
    access_token: string;
    url: string;
    ice_servers: Array<{
      urls: string[];
      username?: string;
      credential?: string;
    }>;
  };
}

interface HeyGenAvatarListResponse {
  error: string | null;
  data: {
    avatars: Array<{
      avatar_id: string;
      avatar_name: string;
      gender: string;
      preview_image_url: string;
      preview_video_url: string;
    }>;
  };
}

class HeyGenService {
  private apiKey: string | undefined;

  constructor() {
    this.apiKey = process.env.HEYGEN_API_KEY;
  }

  private getHeaders(): Record<string, string> {
    if (!this.apiKey) {
      throw new Error("HEYGEN_API_KEY is not configured");
    }
    return {
      "X-Api-Key": this.apiKey,
      "Content-Type": "application/json",
    };
  }

  async listAvailableAvatars(): Promise<HeyGenAvatarListResponse["data"]["avatars"]> {
    const response = await fetch(`${HEYGEN_API_BASE}/v2/avatars`, {
      method: "GET",
      headers: this.getHeaders(),
    });

    const result: HeyGenAvatarListResponse = await response.json();
    
    if (result.error) {
      throw new Error(`HeyGen API error: ${result.error}`);
    }

    return result.data.avatars;
  }

  async createPhotoAvatar(
    name: string,
    imageUrl: string
  ): Promise<{ avatar_id: string }> {
    const response = await fetch(`${HEYGEN_API_BASE}/v2/photo_avatar`, {
      method: "POST",
      headers: this.getHeaders(),
      body: JSON.stringify({
        name,
        image_url: imageUrl,
      }),
    });

    const result = await response.json();
    
    if (result.error) {
      throw new Error(`HeyGen API error: ${result.error}`);
    }

    return { avatar_id: result.data.avatar_id };
  }

  async generateVideo(
    avatarId: string,
    text: string,
    options: {
      voiceId?: string;
      speed?: number;
      aspectRatio?: string;
      backgroundColor?: string;
      testMode?: boolean;
    } = {}
  ): Promise<string> {
    const videoInput: HeyGenVideoInput = {
      character: {
        type: "avatar",
        avatar_id: avatarId,
      },
      voice: {
        type: "text",
        input_text: text,
        ...(options.voiceId && { voice_id: options.voiceId }),
        ...(options.speed && { speed: options.speed }),
      },
    };

    if (options.backgroundColor) {
      videoInput.background = {
        type: "color",
        value: options.backgroundColor,
      };
    }

    const requestBody: HeyGenVideoRequest = {
      video_inputs: [videoInput],
      ...(options.aspectRatio && { aspect_ratio: options.aspectRatio }),
      test: options.testMode ?? false,
    };

    const response = await fetch(`${HEYGEN_API_BASE}/v2/video/generate`, {
      method: "POST",
      headers: this.getHeaders(),
      body: JSON.stringify(requestBody),
    });

    const result: HeyGenVideoResponse = await response.json();

    if (result.error) {
      throw new Error(`HeyGen API error: ${result.error}`);
    }

    return result.data.video_id;
  }

  async getVideoStatus(videoId: string): Promise<HeyGenVideoStatusResponse["data"]> {
    const response = await fetch(
      `${HEYGEN_API_BASE}/v1/video_status.get?video_id=${videoId}`,
      {
        method: "GET",
        headers: this.getHeaders(),
      }
    );

    const result: HeyGenVideoStatusResponse = await response.json();

    if (result.error) {
      throw new Error(`HeyGen API error: ${result.error}`);
    }

    return result.data;
  }

  async pollVideoCompletion(
    videoId: string,
    maxAttempts: number = 60,
    intervalMs: number = 5000
  ): Promise<HeyGenVideoStatusResponse["data"]> {
    for (let i = 0; i < maxAttempts; i++) {
      const status = await this.getVideoStatus(videoId);

      if (status.status === "completed") {
        return status;
      }

      if (status.status === "failed") {
        throw new Error(`Video generation failed: ${status.error || "Unknown error"}`);
      }

      await new Promise((resolve) => setTimeout(resolve, intervalMs));
    }

    throw new Error("Video generation timed out");
  }

  async createStreamingSession(
    avatarId: string,
    options: {
      voiceId?: string;
      quality?: "low" | "medium" | "high";
    } = {}
  ): Promise<HeyGenStreamingSessionResponse["data"]> {
    const response = await fetch(`${HEYGEN_API_BASE}/v1/streaming.new`, {
      method: "POST",
      headers: this.getHeaders(),
      body: JSON.stringify({
        avatar_id: avatarId,
        ...(options.voiceId && { voice_id: options.voiceId }),
        quality: options.quality || "medium",
      }),
    });

    const result: HeyGenStreamingSessionResponse = await response.json();

    if (result.error) {
      throw new Error(`HeyGen API error: ${result.error}`);
    }

    return result.data;
  }

  async startStreamingSession(sessionId: string): Promise<void> {
    const response = await fetch(`${HEYGEN_API_BASE}/v1/streaming.start`, {
      method: "POST",
      headers: this.getHeaders(),
      body: JSON.stringify({ session_id: sessionId }),
    });

    const result = await response.json();

    if (result.error) {
      throw new Error(`HeyGen API error: ${result.error}`);
    }
  }

  async sendStreamingText(sessionId: string, text: string): Promise<void> {
    const response = await fetch(`${HEYGEN_API_BASE}/v1/streaming.task`, {
      method: "POST",
      headers: this.getHeaders(),
      body: JSON.stringify({
        session_id: sessionId,
        text,
        task_type: "talk",
      }),
    });

    const result = await response.json();

    if (result.error) {
      throw new Error(`HeyGen API error: ${result.error}`);
    }
  }

  async closeStreamingSession(sessionId: string): Promise<void> {
    const response = await fetch(`${HEYGEN_API_BASE}/v1/streaming.stop`, {
      method: "POST",
      headers: this.getHeaders(),
      body: JSON.stringify({ session_id: sessionId }),
    });

    const result = await response.json();

    if (result.error) {
      throw new Error(`HeyGen API error: ${result.error}`);
    }
  }

  async listVoices(): Promise<Array<{ voice_id: string; name: string; language: string }>> {
    const response = await fetch(`${HEYGEN_API_BASE}/v2/voices`, {
      method: "GET",
      headers: this.getHeaders(),
    });

    const result = await response.json();

    if (result.error) {
      throw new Error(`HeyGen API error: ${result.error}`);
    }

    return result.data.voices;
  }

  isConfigured(): boolean {
    return !!this.apiKey;
  }
}

export const heygenService = new HeyGenService();

function getPublicBaseUrl(): string {
  // Try multiple environment variables for the public base URL
  if (process.env.REPLIT_DEV_DOMAIN) {
    return `https://${process.env.REPLIT_DEV_DOMAIN}`;
  }
  if (process.env.REPLIT_DOMAINS) {
    // REPLIT_DOMAINS is comma-separated, take the first one
    const domain = process.env.REPLIT_DOMAINS.split(',')[0];
    return `https://${domain}`;
  }
  if (process.env.APP_URL) {
    return process.env.APP_URL;
  }
  if (process.env.PUBLIC_BASE_URL) {
    return process.env.PUBLIC_BASE_URL;
  }
  // Fallback - this won't work for external APIs but prevents crashes
  console.warn("No public base URL configured - HeyGen avatar creation may fail");
  return "";
}

export async function processAvatarCreation(avatarId: number, museumId: number): Promise<void> {
  const avatar = await storage.getHeygenAvatar(avatarId, museumId);
  if (!avatar) {
    throw new Error("Avatar not found");
  }

  try {
    await storage.updateHeygenAvatar(avatarId, museumId, { status: "processing" });

    if (avatar.sourceType === "image" && avatar.sourceUrl) {
      const baseUrl = getPublicBaseUrl();
      if (!baseUrl) {
        throw new Error("No public base URL configured. Set REPLIT_DEV_DOMAIN, APP_URL, or PUBLIC_BASE_URL environment variable.");
      }
      
      // Build fully-qualified public URL for the image
      const fullUrl = new URL(avatar.sourceUrl, baseUrl).toString();
      console.log(`Registering avatar with HeyGen using image URL: ${fullUrl}`);
      
      const result = await heygenService.createPhotoAvatar(avatar.name, fullUrl);
      
      await storage.updateHeygenAvatar(avatarId, museumId, {
        heygenAvatarId: result.avatar_id,
        status: "ready",
      });
    } else {
      // For video avatars or avatars without source, mark as ready
      // Video avatar registration would require different HeyGen API
      await storage.updateHeygenAvatar(avatarId, museumId, { status: "ready" });
    }
  } catch (error: any) {
    console.error("Error processing avatar creation:", error);
    await storage.updateHeygenAvatar(avatarId, museumId, {
      status: "failed",
      lastError: error.message,
    });
    throw error;
  }
}

export async function generatePreviewVideo(
  previewId: number,
  avatarId: number,
  museumId: number,
  text: string,
  voiceProfileId?: number
): Promise<void> {
  const avatar = await storage.getHeygenAvatar(avatarId, museumId);
  if (!avatar || !avatar.heygenAvatarId) {
    throw new Error("Avatar not found or not ready");
  }

  try {
    await storage.updateAvatarPreview(previewId, museumId, { status: "processing" });

    let voiceId: string | undefined;
    if (voiceProfileId) {
      const voiceProfile = await storage.getVoiceProfile(voiceProfileId, museumId);
      if (voiceProfile?.elevenLabsVoiceId) {
        voiceId = voiceProfile.elevenLabsVoiceId;
      }
    }

    const heygenJobId = await heygenService.generateVideo(
      avatar.heygenAvatarId,
      text,
      { voiceId, testMode: true }
    );

    await storage.updateAvatarPreview(previewId, museumId, { heygenJobId });

    const result = await heygenService.pollVideoCompletion(heygenJobId);

    await storage.updateAvatarPreview(previewId, museumId, {
      status: "ready",
      mediaUrl: result.video_url || null,
      duration: result.duration || null,
    });

    await storage.incrementAvatarUsage(avatarId, museumId);
  } catch (error: any) {
    console.error("Error generating preview video:", error);
    await storage.updateAvatarPreview(previewId, museumId, {
      status: "failed",
      errorMessage: error.message,
    });
    throw error;
  }
}

export async function generateAnswerVideo(
  videoId: number,
  avatarId: number,
  museumId: number,
  questionId: number
): Promise<void> {
  const avatar = await storage.getHeygenAvatar(avatarId, museumId);
  if (!avatar || !avatar.heygenAvatarId) {
    throw new Error("Avatar not found or not ready");
  }

  const question = await storage.getQuestion(questionId, museumId);
  if (!question || !question.answer) {
    throw new Error("Question not found or has no answer");
  }

  try {
    await storage.updateAvatarVideo(videoId, museumId, { status: "processing" });

    let voiceId: string | undefined;
    if (avatar.voiceProfileId) {
      const voiceProfile = await storage.getVoiceProfile(avatar.voiceProfileId, museumId);
      if (voiceProfile?.elevenLabsVoiceId) {
        voiceId = voiceProfile.elevenLabsVoiceId;
      }
    }

    const heygenVideoId = await heygenService.generateVideo(
      avatar.heygenAvatarId,
      question.answer,
      { voiceId, aspectRatio: avatar.aspectRatio || "16:9" }
    );

    await storage.updateAvatarVideo(videoId, museumId, { heygenVideoId });

    const result = await heygenService.pollVideoCompletion(heygenVideoId);

    await storage.updateAvatarVideo(videoId, museumId, {
      status: "ready",
      mediaUrl: result.video_url || null,
      thumbnailUrl: result.thumbnail_url || null,
      duration: result.duration || null,
    });

    await storage.incrementAvatarUsage(avatarId, museumId);
  } catch (error: any) {
    console.error("Error generating answer video:", error);
    await storage.updateAvatarVideo(videoId, museumId, {
      status: "failed",
      errorMessage: error.message,
    });
    throw error;
  }
}
