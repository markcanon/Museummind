/**
 * Answer Generation Job Processor
 * 
 * Phase 2: Generates answers for existing questions
 * Answers are 150-180 words for optimal HeyGen video generation
 * This runs separately from question generation, typically when preparing for video creation
 */

import OpenAI from "openai";
import { db } from "../db";
import { projects, generatedQuestions } from "@shared/schema";
import { eq, and, inArray } from "drizzle-orm";
import { 
  updateJobProgress, 
  completeJob, 
  failJob,
  embeddingGenerationQueue 
} from "./job-queue";
import { 
  buildAnswerGenerationPrompt,
  AUDIENCE_DESCRIPTIONS,
  type AudienceLevel,
  type ProjectContext
} from "./question-prompts";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

interface AnswerGenerationJobData {
  jobId: number;
  museumId: number;
  entityType: string;
  entityId: number;
  payload: {
    projectId: number;
    questionIds?: number[];
  };
}

interface GeneratedAnswer {
  id: number;
  answer: string;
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
 * Generate answers for a batch of questions
 */
async function generateAnswersForBatch(
  questions: Array<{ id: number; question: string }>,
  audience: AudienceLevel,
  context: ProjectContext
): Promise<GeneratedAnswer[]> {
  const { systemPrompt, userPrompt } = buildAnswerGenerationPrompt(questions, audience, context);

  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt }
    ],
    response_format: { type: "json_object" },
    max_tokens: questions.length * 300,
    temperature: 0.7
  });

  const content = response.choices[0].message.content;
  if (!content) {
    throw new Error("No response from OpenAI");
  }

  const result = JSON.parse(content);
  
  if (!result.answers || !Array.isArray(result.answers)) {
    throw new Error("Invalid response format: missing answers array");
  }

  // Validate word counts and return
  return result.answers.map((a: any) => {
    const wordCount = a.answer?.split(/\s+/).length || 0;
    
    if (wordCount < 140 || wordCount > 190) {
      console.warn(`[Answer Gen] Answer for question ${a.id} has ${wordCount} words (expected 150-180)`);
    }

    return {
      id: a.id,
      answer: a.answer
    };
  });
}

/**
 * Main answer generation processor
 * Generates answers for all pending questions in a project
 */
export async function processAnswerGeneration(jobData: AnswerGenerationJobData): Promise<void> {
  const { jobId, museumId, payload } = jobData;
  const { projectId, questionIds } = payload;

  console.log(`[Answer Gen] Starting job ${jobId} for project ${projectId}`);

  try {
    // Update job status to processing
    await updateJobProgress(jobId, 0, "processing");

    // Update project status
    await db.update(projects)
      .set({ answerGenerationStatus: "processing" })
      .where(eq(projects.id, projectId));

    // Fetch project details
    const [project] = await db.select()
      .from(projects)
      .where(eq(projects.id, projectId));

    if (!project) {
      throw new Error(`Project ${projectId} not found`);
    }

    const context = getProjectContext(project);

    // Fetch questions that need answers
    let questionsToAnswer;
    if (questionIds && questionIds.length > 0) {
      // Specific questions requested
      questionsToAnswer = await db.select()
        .from(generatedQuestions)
        .where(
          and(
            eq(generatedQuestions.projectId, projectId),
            inArray(generatedQuestions.id, questionIds),
            eq(generatedQuestions.status, "pending_answer")
          )
        );
    } else {
      // All pending questions
      questionsToAnswer = await db.select()
        .from(generatedQuestions)
        .where(
          and(
            eq(generatedQuestions.projectId, projectId),
            eq(generatedQuestions.status, "pending_answer")
          )
        );
    }

    console.log(`[Answer Gen] Found ${questionsToAnswer.length} questions needing answers`);

    // Update project with total count
    await db.update(projects)
      .set({ 
        answerGenerationTotal: questionsToAnswer.length,
        answerGenerationProgress: 0
      })
      .where(eq(projects.id, projectId));

    // Group questions by audience for batch processing
    const questionsByAudience: Record<AudienceLevel, typeof questionsToAnswer> = {
      casual_visitor: [],
      informed_viewer: [],
      scholar: []
    };

    for (const q of questionsToAnswer) {
      const audience = q.targetAudience as AudienceLevel;
      if (questionsByAudience[audience]) {
        questionsByAudience[audience].push(q);
      }
    }

    let totalAnswered = 0;
    const BATCH_SIZE = 10;

    // Process each audience
    for (const [audience, questions] of Object.entries(questionsByAudience)) {
      if (questions.length === 0) continue;

      console.log(`[Answer Gen] Processing ${questions.length} ${audience} questions`);

      // Process in batches
      for (let i = 0; i < questions.length; i += BATCH_SIZE) {
        const batch = questions.slice(i, i + BATCH_SIZE);
        const batchData = batch.map(q => ({ id: q.id, question: q.question }));

        try {
          // Generate answers for batch
          const answers = await generateAnswersForBatch(
            batchData,
            audience as AudienceLevel,
            context
          );

          // Save answers to database
          for (const answer of answers) {
            await db.update(generatedQuestions)
              .set({
                answer: answer.answer,
                status: "answered",
                answeredAt: new Date()
              })
              .where(eq(generatedQuestions.id, answer.id));

            totalAnswered++;
          }

          // Update progress
          const progress = Math.round((totalAnswered / questionsToAnswer.length) * 100);
          await updateJobProgress(jobId, progress);
          
          await db.update(projects)
            .set({ answerGenerationProgress: totalAnswered })
            .where(eq(projects.id, projectId));

          console.log(`[Answer Gen] Generated ${answers.length} answers (${totalAnswered}/${questionsToAnswer.length})`);

          // Rate limiting delay
          await new Promise(resolve => setTimeout(resolve, 2000));

        } catch (error: any) {
          console.error(`[Answer Gen] Batch error for ${audience}:`, error.message);
          // Continue with other batches
        }
      }
    }

    // Update project with final status
    await db.update(projects)
      .set({
        answerGenerationStatus: "completed",
        answerGenerationProgress: totalAnswered,
        updatedAt: new Date()
      })
      .where(eq(projects.id, projectId));

    // Mark job as complete
    await completeJob(jobId, {
      totalAnswered,
      totalQuestions: questionsToAnswer.length
    });

    console.log(`[Answer Gen] Complete! Generated ${totalAnswered}/${questionsToAnswer.length} answers for project ${projectId}`);

  } catch (error: any) {
    console.error(`[Answer Gen] Job ${jobId} failed:`, error);

    // Update project with error
    await db.update(projects)
      .set({ answerGenerationStatus: "failed" })
      .where(eq(projects.id, projectId));

    // Mark job as failed
    await failJob(jobId, error.message);

    throw error;
  }
}

/**
 * Initialize Bull queue processor for answer generation
 * Uses embedding queue since answer generation precedes embedding
 */
export function initAnswerGenerationProcessor(): void {
  if (!embeddingGenerationQueue) {
    console.log("[Answer Gen] Redis not configured - running in sync mode only");
    return;
  }

  embeddingGenerationQueue.process("answer-generation", async (job) => {
    await processAnswerGeneration(job.data);
  });

  embeddingGenerationQueue.on("completed", (job) => {
    if (job.name === "answer-generation") {
      console.log(`[Answer Gen] Job ${job.id} completed successfully`);
    }
  });

  embeddingGenerationQueue.on("failed", (job, err) => {
    if (job?.name === "answer-generation") {
      console.error(`[Answer Gen] Job ${job.id} failed:`, err.message);
    }
  });

  console.log("[Answer Gen] Bull queue processor initialized");
}

/**
 * Run answer generation synchronously (fallback when no Redis)
 */
export async function runAnswerGenerationSync(
  museumId: number,
  projectId: number,
  questionIds?: number[]
): Promise<{ totalAnswered: number }> {
  console.log(`[Answer Gen] Running sync generation for project ${projectId}`);

  // Create a mock job data structure
  const mockJobData: AnswerGenerationJobData = {
    jobId: 0,
    museumId,
    entityType: "project",
    entityId: projectId,
    payload: { projectId, questionIds }
  };

  // Run the processor directly
  await processAnswerGeneration(mockJobData);

  // Count answered questions
  const answered = await db.select()
    .from(generatedQuestions)
    .where(
      and(
        eq(generatedQuestions.projectId, projectId),
        eq(generatedQuestions.status, "answered")
      )
    );

  return { totalAnswered: answered.length };
}

/**
 * Generate an answer for a single question directly (used for manually added questions)
 * This is a lightweight synchronous operation that doesn't use the job queue
 */
export async function generateSingleQuestionAnswer(
  projectId: number,
  questionId: number,
  questionText: string,
  audience: AudienceLevel
): Promise<string> {
  console.log(`[Answer Gen] Generating answer for single question ${questionId}`);

  // Fetch project details
  const [project] = await db.select()
    .from(projects)
    .where(eq(projects.id, projectId));

  if (!project) {
    throw new Error(`Project ${projectId} not found`);
  }

  const context = getProjectContext(project);
  const { name, description } = AUDIENCE_DESCRIPTIONS[audience];

  // Create a simple prompt for a single question
  const systemPrompt = `You are an expert museum educator creating an answer for a ${name} audience.`;
  
  const userPrompt = `Generate a detailed answer for this question for a ${name} audience.

**AUDIENCE DESCRIPTION:**
${name} - ${description}

**REQUIREMENTS:**
1. Answer must be 150-180 words (strict requirement for video generation)
2. Tone and complexity appropriate for ${name}
3. Factually accurate and well-researched
4. Engaging and conversational

${context.language && context.language !== "English" 
  ? `IMPORTANT: Generate the answer in ${context.language}.` 
  : ""}

**QUESTION:**
${questionText}

Return as valid JSON:
{
  "answer": "Your detailed answer here..."
}`;

  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt }
    ],
    response_format: { type: "json_object" },
    max_tokens: 500,
    temperature: 0.7
  });

  const content = response.choices[0].message.content;
  if (!content) {
    throw new Error("No response from OpenAI");
  }

  const result = JSON.parse(content);
  
  if (!result.answer || typeof result.answer !== "string") {
    throw new Error("Invalid response format: missing answer");
  }

  // Update the question in the database
  await db.update(generatedQuestions)
    .set({
      answer: result.answer,
      status: "answered",
      answeredAt: new Date()
    })
    .where(eq(generatedQuestions.id, questionId));

  console.log(`[Answer Gen] Generated answer for question ${questionId}`);

  return result.answer;
}
