import { storage } from "../storage";

export type UsageEventType = "ai_query" | "document_storage" | "video_generation";

export interface UsageTrackingOptions {
  museumId: number;
  projectId?: number;
  eventType: UsageEventType;
  eventName: string;
  quantity?: number;
  metadata?: Record<string, any>;
}

export async function trackUsage(options: UsageTrackingOptions): Promise<void> {
  const { museumId, projectId, eventType, eventName, quantity = 1, metadata } = options;
  
  try {
    await storage.createUsageEvent({
      museumId,
      projectId: projectId || null,
      eventType,
      eventName,
      quantity,
      metadata: metadata || null
    });
  } catch (error) {
    console.error(`[UsageTracker] Error tracking ${eventType} usage:`, error);
  }
}

export async function trackAIQuery(
  museumId: number, 
  projectId: number, 
  tokensUsed: number = 0,
  source: string = "generated"
): Promise<void> {
  await trackUsage({
    museumId,
    projectId,
    eventType: "ai_query",
    eventName: `ai_query_${source}`,
    quantity: 1,
    metadata: { source, tokensUsed }
  });
}

export async function trackDocumentUpload(
  museumId: number,
  projectId: number,
  fileSizeBytes: number,
  fileName: string,
  fileType: string
): Promise<void> {
  await trackUsage({
    museumId,
    projectId,
    eventType: "document_storage",
    eventName: "document_uploaded",
    quantity: Math.ceil(fileSizeBytes / (1024 * 1024)), // Convert to MB
    metadata: { fileName, fileType, fileSize: fileSizeBytes }
  });
}

export async function trackVideoGeneration(
  museumId: number,
  projectId: number,
  durationMinutes: number,
  videoType: string = "avatar"
): Promise<void> {
  await trackUsage({
    museumId,
    projectId,
    eventType: "video_generation",
    eventName: `video_${videoType}_generated`,
    quantity: Math.ceil(durationMinutes),
    metadata: { videoType, durationMinutes }
  });
}

export async function checkUsageLimits(
  museumId: number
): Promise<{
  withinLimits: boolean;
  usage: { aiQueries: number; storageGb: number; videoMinutes: number };
  limits: { monthlyQueryLimit: number; storageGbLimit: number; videoMinutesLimit: number };
  warnings: string[];
}> {
  const subscription = await storage.getMuseumSubscription(museumId);
  
  if (!subscription) {
    return {
      withinLimits: true,
      usage: { aiQueries: 0, storageGb: 0, videoMinutes: 0 },
      limits: { monthlyQueryLimit: 1000, storageGbLimit: 10, videoMinutesLimit: 60 },
      warnings: ["No active subscription - using default limits"]
    };
  }
  
  const startDate = subscription.currentPeriodStart || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const endDate = subscription.currentPeriodEnd || new Date();
  
  const usage = await storage.getUsageSummary(museumId, startDate, endDate);
  
  const limits = {
    monthlyQueryLimit: subscription.monthlyQueryLimit,
    storageGbLimit: subscription.storageGbLimit,
    videoMinutesLimit: subscription.videoMinutesLimit
  };
  
  const warnings: string[] = [];
  let withinLimits = true;
  
  if (limits.monthlyQueryLimit !== -1 && usage.aiQueries >= limits.monthlyQueryLimit) {
    warnings.push("AI query limit reached");
    withinLimits = false;
  } else if (limits.monthlyQueryLimit !== -1 && usage.aiQueries >= limits.monthlyQueryLimit * 0.8) {
    warnings.push("Approaching AI query limit (80%+)");
  }
  
  if (limits.storageGbLimit !== -1 && usage.storageGb >= limits.storageGbLimit) {
    warnings.push("Storage limit reached");
    withinLimits = false;
  } else if (limits.storageGbLimit !== -1 && usage.storageGb >= limits.storageGbLimit * 0.8) {
    warnings.push("Approaching storage limit (80%+)");
  }
  
  if (limits.videoMinutesLimit !== -1 && usage.videoMinutes >= limits.videoMinutesLimit) {
    warnings.push("Video generation limit reached");
    withinLimits = false;
  } else if (limits.videoMinutesLimit !== -1 && usage.videoMinutes >= limits.videoMinutesLimit * 0.8) {
    warnings.push("Approaching video generation limit (80%+)");
  }
  
  return { withinLimits, usage, limits, warnings };
}
