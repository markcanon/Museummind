import Bull from "bull";
import { db } from "../db";
import { backgroundJobs } from "@shared/schema";
import { eq } from "drizzle-orm";

// Check if Redis is configured
const hasRedis = !!(process.env.REDIS_URL || process.env.REDIS_HOST);

// Redis connection for Bull
const redisConfig = process.env.REDIS_URL 
  ? { redis: process.env.REDIS_URL }
  : {
      redis: {
        host: process.env.REDIS_HOST || "localhost",
        port: parseInt(process.env.REDIS_PORT || "6379"),
        password: process.env.REDIS_PASSWORD
      }
    };

// Create job queues only if Redis is available
export const questionGenerationQueue = hasRedis ? new Bull("question-generation", redisConfig) : null;
export const documentProcessingQueue = hasRedis ? new Bull("document-processing", redisConfig) : null;
export const embeddingGenerationQueue = hasRedis ? new Bull("embedding-generation", redisConfig) : null;
export const videoGenerationQueue = hasRedis ? new Bull("video-generation", redisConfig) : null;

/**
 * Add a job to the queue and track it in the database
 */
export async function enqueueJob(
  queueName: string,
  jobType: string,
  museumId: number,
  entityType?: string,
  entityId?: number,
  payload?: any
) {
  try {
    // Create database record for tracking
    const [job] = await db
      .insert(backgroundJobs)
      .values({
        museumId,
        jobType,
        entityType,
        entityId,
        status: hasRedis ? "queued" : "pending",
        progress: 0,
        payload,
        attempts: 0,
        maxAttempts: 3
      })
      .returning();

    // If no Redis, just track in database without queueing
    if (!hasRedis) {
      console.log(`[Job Queue] Redis not configured - job ${job.id} saved to database only`);
      return job;
    }

    // Add to Bull queue
    let queue: Bull.Queue | null;
    switch (queueName) {
      case "question-generation":
        queue = questionGenerationQueue;
        break;
      case "document-processing":
        queue = documentProcessingQueue;
        break;
      case "embedding-generation":
        queue = embeddingGenerationQueue;
        break;
      case "video-generation":
        queue = videoGenerationQueue;
        break;
      default:
        throw new Error(`Unknown queue: ${queueName}`);
    }

    if (queue) {
      await queue.add(
        {
          jobId: job.id,
          museumId,
          entityType,
          entityId,
          payload
        },
        {
          jobId: job.id.toString(),
          attempts: 3,
          backoff: {
            type: "exponential",
            delay: 5000
          }
        }
      );
    }

    return job;
  } catch (error: any) {
    console.error("Error enqueueing job:", error);
    throw new Error(`Failed to enqueue job: ${error.message}`);
  }
}

/**
 * Update job progress
 */
export async function updateJobProgress(
  jobId: number,
  progress: number,
  status?: string
) {
  await db
    .update(backgroundJobs)
    .set({
      progress,
      status: status || "processing",
      ...(status === "processing" && { startedAt: new Date() })
    })
    .where(eq(backgroundJobs.id, jobId));
}

/**
 * Mark job as completed
 */
export async function completeJob(
  jobId: number,
  result?: any
) {
  await db
    .update(backgroundJobs)
    .set({
      status: "completed",
      progress: 100,
      result,
      completedAt: new Date()
    })
    .where(eq(backgroundJobs.id, jobId));
}

/**
 * Mark job as failed
 */
export async function failJob(
  jobId: number,
  errorMessage: string
) {
  await db
    .update(backgroundJobs)
    .set({
      status: "failed",
      errorMessage,
      completedAt: new Date()
    })
    .where(eq(backgroundJobs.id, jobId));
}

// Job processors will be implemented in separate files
// For now, we'll just export the queues
export default {
  questionGenerationQueue,
  documentProcessingQueue,
  embeddingGenerationQueue,
  videoGenerationQueue
};
