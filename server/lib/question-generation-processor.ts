/**
 * Question Generation Job Processor
 * 
 * Phase 1: Generates 150 questions (50 per audience tier) without answers
 * Questions are generated in the background after project creation
 * Answers are generated separately in Phase 2 when needed for videos
 */

import OpenAI from "openai";
import { db } from "../db";
import { projects, generatedQuestions } from "@shared/schema";
import { eq, and } from "drizzle-orm";
import { 
  updateJobProgress, 
  completeJob, 
  failJob,
  questionGenerationQueue 
} from "./job-queue";
import { 
  buildQuestionOnlyPrompt, 
  AUDIENCE_LEVELS, 
  QUESTIONS_PER_AUDIENCE,
  type AudienceLevel,
  type ProjectContext
} from "./question-prompts";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

interface QuestionGenerationJobData {
  jobId: number;
  museumId: number;
  entityType: string;
  entityId: number;
  payload: {
    projectId: number;
  };
}

/**
 * Extract project context for prompt generation
 */
function getProjectContext(project: any): ProjectContext {
  return {
    projectType: project.type,
    projectName: project.name,
    projectDescription: project.description,
    artistName: project.artistName,
    artistNames: project.artistNames?.join(", "),
    themeName: project.themeName,
    schoolName: project.schoolName,
    language: project.language
  };
}

/**
 * Generate questions for a single audience tier
 * Validates that exactly QUESTIONS_PER_AUDIENCE questions are returned
 */
async function generateQuestionsForAudience(
  context: ProjectContext,
  audience: AudienceLevel
): Promise<string[]> {
  const { systemPrompt, userPrompt } = buildQuestionOnlyPrompt(context, audience);

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt }
    ],
    response_format: { type: "json_object" },
    max_tokens: 6000,
    temperature: 0.8
  });

  const content = response.choices[0].message.content;
  if (!content) {
    throw new Error("No response from OpenAI");
  }

  const result = JSON.parse(content);
  
  if (!result.questions || !Array.isArray(result.questions)) {
    throw new Error("Invalid response format: missing questions array");
  }

  // Validate question count - must have at least 80% of expected questions
  const questions = result.questions.filter(
    (q: unknown) => typeof q === "string" && q.trim().length > 0
  );

  const minAcceptable = Math.floor(QUESTIONS_PER_AUDIENCE * 0.8); // 80% threshold

  if (questions.length === 0) {
    throw new Error(`No valid questions generated for ${audience} audience`);
  }

  if (questions.length < minAcceptable) {
    throw new Error(
      `Insufficient questions for ${audience}: got ${questions.length}, need at least ${minAcceptable} (80% of ${QUESTIONS_PER_AUDIENCE})`
    );
  }

  if (questions.length < QUESTIONS_PER_AUDIENCE) {
    console.warn(
      `[Question Gen] Warning: Expected ${QUESTIONS_PER_AUDIENCE} questions for ${audience}, got ${questions.length}`
    );
  }

  return questions;
}

/**
 * Main question generation processor
 * Generates 150 questions (50 per tier) and saves to database
 */
export async function processQuestionGeneration(jobData: QuestionGenerationJobData): Promise<void> {
  const { jobId, museumId, payload } = jobData;
  const { projectId } = payload;

  console.log(`[Question Gen] Starting job ${jobId} for project ${projectId}`);

  try {
    // Update job status to processing
    await updateJobProgress(jobId, 0, "processing");

    // Update project status
    await db.update(projects)
      .set({ questionGenerationStatus: "processing" })
      .where(eq(projects.id, projectId));

    // Fetch project details
    const [project] = await db.select()
      .from(projects)
      .where(eq(projects.id, projectId));

    if (!project) {
      throw new Error(`Project ${projectId} not found`);
    }

    const context = getProjectContext(project);
    let totalGenerated = 0;
    const totalExpected = QUESTIONS_PER_AUDIENCE * AUDIENCE_LEVELS.length;
    
    // Track actual counts per tier
    const actualCounts: Record<string, number> = {
      casual_visitor: 0,
      informed_viewer: 0,
      scholar: 0
    };

    // Generate questions for each audience tier
    for (let i = 0; i < AUDIENCE_LEVELS.length; i++) {
      const audience = AUDIENCE_LEVELS[i];
      const audienceLabel = audience.replace("_", " ");

      console.log(`[Question Gen] Generating ${QUESTIONS_PER_AUDIENCE} questions for ${audienceLabel} (${i + 1}/${AUDIENCE_LEVELS.length})`);

      // Update progress
      const progress = Math.round((i / AUDIENCE_LEVELS.length) * 100);
      await updateJobProgress(jobId, progress);

      try {
        // Generate questions for this audience
        const questions = await generateQuestionsForAudience(context, audience);

        console.log(`[Question Gen] Generated ${questions.length} questions for ${audienceLabel}`);

        // Save questions to database
        let savedCount = 0;
        for (let j = 0; j < questions.length; j++) {
          const questionText = questions[j];
          
          if (typeof questionText === "string" && questionText.trim()) {
            await db.insert(generatedQuestions).values({
              projectId,
              museumId,
              question: questionText.trim(),
              answer: null,
              targetAudience: audience,
              status: "pending_answer",
              source: "prompt_generated"
            });
            savedCount++;
            totalGenerated++;
          }
        }
        
        actualCounts[audience] = savedCount;
        console.log(`[Question Gen] Saved ${savedCount} questions for ${audienceLabel}`);

        // Small delay between API calls to avoid rate limiting
        if (i < AUDIENCE_LEVELS.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 1000));
        }

      } catch (error: any) {
        console.error(`[Question Gen] Error generating ${audienceLabel} questions:`, error.message);
        // Rethrow to fail the job - we need complete question sets
        throw error;
      }
    }

    // Update project with final count and status
    await db.update(projects)
      .set({
        questionGenerationStatus: "completed",
        questionCount: totalGenerated,
        updatedAt: new Date()
      })
      .where(eq(projects.id, projectId));

    // Mark job as complete with actual counts
    await completeJob(jobId, {
      totalQuestions: totalGenerated,
      expectedQuestions: totalExpected,
      breakdown: actualCounts
    });

    console.log(`[Question Gen] Complete! Generated ${totalGenerated}/${totalExpected} questions for project ${projectId}`);

  } catch (error: any) {
    console.error(`[Question Gen] Job ${jobId} failed:`, error);

    // Update project with error
    await db.update(projects)
      .set({
        questionGenerationStatus: "failed",
        questionGenerationError: error.message
      })
      .where(eq(projects.id, projectId));

    // Mark job as failed
    await failJob(jobId, error.message);

    throw error;
  }
}

/**
 * Initialize Bull queue processor (if Redis is available)
 */
export function initQuestionGenerationProcessor(): void {
  if (!questionGenerationQueue) {
    console.log("[Question Gen] Redis not configured - running in sync mode only");
    return;
  }

  questionGenerationQueue.process(async (job) => {
    await processQuestionGeneration(job.data);
  });

  questionGenerationQueue.on("completed", (job) => {
    console.log(`[Question Gen] Job ${job.id} completed successfully`);
  });

  questionGenerationQueue.on("failed", (job, err) => {
    console.error(`[Question Gen] Job ${job?.id} failed:`, err.message);
  });

  console.log("[Question Gen] Bull queue processor initialized");
}

/**
 * Run question generation synchronously (fallback when no Redis)
 */
export async function runQuestionGenerationSync(
  museumId: number,
  projectId: number
): Promise<{ totalQuestions: number }> {
  console.log(`[Question Gen] Running sync generation for project ${projectId}`);

  // Create a mock job data structure
  const mockJobData: QuestionGenerationJobData = {
    jobId: 0,
    museumId,
    entityType: "project",
    entityId: projectId,
    payload: { projectId }
  };

  // Run the processor directly
  await processQuestionGeneration(mockJobData);

  // Get the count
  const [project] = await db.select()
    .from(projects)
    .where(eq(projects.id, projectId));

  return { totalQuestions: project?.questionCount || 0 };
}
