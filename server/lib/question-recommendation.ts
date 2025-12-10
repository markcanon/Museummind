import { db } from "../db";
import { 
  generatedQuestions, 
  visitorSessions, 
  questionEvents,
  type GeneratedQuestion,
  type VisitorSession,
  type QuestionEvent
} from "@shared/schema";
import { eq, and, desc, sql, inArray, ne } from "drizzle-orm";

export type TierLevel = "casual_visitor" | "informed_viewer" | "scholar";

interface TierWeights {
  casual_visitor: number;
  informed_viewer: number;
  scholar: number;
}

const DEFAULT_TIER_WEIGHTS: Record<TierLevel, TierWeights> = {
  casual_visitor: { casual_visitor: 0.7, informed_viewer: 0.25, scholar: 0.05 },
  informed_viewer: { casual_visitor: 0.15, informed_viewer: 0.6, scholar: 0.25 },
  scholar: { casual_visitor: 0.05, informed_viewer: 0.25, scholar: 0.7 },
};

const PROFICIENCY_THRESHOLDS = {
  casual_to_informed: 25,
  informed_to_scholar: 60,
};

interface RecommendationOptions {
  sessionToken: string;
  projectId: number;
  limit?: number;
  excludeQuestionIds?: number[];
}

interface RecommendedQuestion {
  question: GeneratedQuestion;
  score: number;
  reason: string;
}

export async function startVisitorSession(
  projectId: number, 
  museumId: number,
  userAgent?: string,
  ipHash?: string
): Promise<VisitorSession> {
  const sessionToken = crypto.randomUUID();
  
  const [session] = await db.insert(visitorSessions).values({
    sessionToken,
    projectId,
    museumId,
    currentTier: "casual_visitor",
    proficiencyScore: 0,
    questionsViewed: 0,
    questionsAnswered: 0,
    userAgent,
    ipHash,
  }).returning();
  
  return session;
}

export async function getSession(sessionToken: string): Promise<VisitorSession | null> {
  const [session] = await db
    .select()
    .from(visitorSessions)
    .where(eq(visitorSessions.sessionToken, sessionToken));
  
  return session || null;
}

export async function updateSessionActivity(sessionToken: string): Promise<void> {
  await db
    .update(visitorSessions)
    .set({ lastActiveAt: new Date() })
    .where(eq(visitorSessions.sessionToken, sessionToken));
}

type QuestionEventType = "question_shown" | "question_selected" | "answer_viewed" | "followup_clicked" | "satisfaction_positive" | "satisfaction_negative";

export async function logQuestionEvent(
  sessionToken: string,
  questionId: number,
  projectId: number,
  museumId: number,
  eventType: QuestionEventType,
  timeSpentMs?: number
): Promise<QuestionEvent> {
  const session = await getSession(sessionToken);
  if (!session) {
    throw new Error("Session not found");
  }
  
  const [event] = await db.insert(questionEvents).values({
    sessionId: session.id,
    questionId,
    projectId,
    museumId,
    eventType,
    tierAtEvent: session.currentTier,
    proficiencyAtEvent: session.proficiencyScore,
    timeSpentMs,
  }).returning();
  
  if (eventType === "question_shown") {
    await db
      .update(visitorSessions)
      .set({ 
        questionsViewed: sql`COALESCE(${visitorSessions.questionsViewed}, 0) + 1`,
        lastActiveAt: new Date()
      })
      .where(eq(visitorSessions.sessionToken, sessionToken));
  }
  
  if (eventType === "question_selected" || eventType === "answer_viewed") {
    await db
      .update(visitorSessions)
      .set({ 
        questionsAnswered: sql`COALESCE(${visitorSessions.questionsAnswered}, 0) + 1`,
        lastActiveAt: new Date()
      })
      .where(eq(visitorSessions.sessionToken, sessionToken));
    
    if (timeSpentMs) {
      await updateProficiencyScore(sessionToken, timeSpentMs);
    }
  }
  
  if (eventType === "question_selected") {
    await updateQuestionEngagement(questionId);
  }
  
  if (eventType === "satisfaction_positive") {
    await updateProficiencyScore(sessionToken, 15000);
  }
  
  return event;
}

async function updateProficiencyScore(sessionToken: string, timeSpentMs: number): Promise<void> {
  const proficiencyPoints = Math.min(10, Math.floor(timeSpentMs / 15000));
  
  const [session] = await db
    .update(visitorSessions)
    .set({ 
      proficiencyScore: sql`COALESCE(${visitorSessions.proficiencyScore}, 0) + ${proficiencyPoints}`,
      lastActiveAt: new Date()
    })
    .where(eq(visitorSessions.sessionToken, sessionToken))
    .returning();
  
  if (session) {
    await checkAndUpdateTier(session);
  }
}

async function updateQuestionEngagement(questionId: number): Promise<void> {
  await db
    .update(generatedQuestions)
    .set({ 
      engagementScore: sql`COALESCE(${generatedQuestions.engagementScore}, 0) + 1`
    })
    .where(eq(generatedQuestions.id, questionId));
}

async function checkAndUpdateTier(session: VisitorSession): Promise<void> {
  const proficiency = session.proficiencyScore || 0;
  let newTier: TierLevel = "casual_visitor";
  
  if (proficiency >= PROFICIENCY_THRESHOLDS.informed_to_scholar) {
    newTier = "scholar";
  } else if (proficiency >= PROFICIENCY_THRESHOLDS.casual_to_informed) {
    newTier = "informed_viewer";
  }
  
  if (newTier !== session.currentTier) {
    await db
      .update(visitorSessions)
      .set({ currentTier: newTier })
      .where(eq(visitorSessions.sessionToken, session.sessionToken));
  }
}

export async function getRecommendedQuestions(
  options: RecommendationOptions
): Promise<RecommendedQuestion[]> {
  const { sessionToken, projectId, limit = 5, excludeQuestionIds = [] } = options;
  
  const session = await getSession(sessionToken);
  if (!session) {
    throw new Error("Session not found");
  }
  
  const proficiency = session.currentTier as TierLevel;
  const tierWeights = DEFAULT_TIER_WEIGHTS[proficiency];
  
  let whereClause = and(
    eq(generatedQuestions.projectId, projectId),
    eq(generatedQuestions.isApproved, true)
  );
  
  if (excludeQuestionIds.length > 0) {
    whereClause = and(
      whereClause,
      sql`${generatedQuestions.id} NOT IN (${sql.join(excludeQuestionIds.map(id => sql`${id}`), sql`, `)})`
    );
  }
  
  const questions = await db
    .select()
    .from(generatedQuestions)
    .where(whereClause);
  
  const scoredQuestions = questions.map(q => {
    const tierWeight = tierWeights[q.targetAudience as TierLevel] || 0.1;
    const questionWeight = q.tierWeight ?? 1.0;
    const engagementBoost = Math.min(0.2, (q.engagementScore || 0) * 0.02);
    
    const randomFactor = Math.random() * 0.2;
    
    const score = tierWeight * questionWeight + engagementBoost + randomFactor;
    
    let reason = `Matched to ${proficiency} level`;
    if (q.targetAudience !== proficiency && tierWeight > 0.2) {
      reason = `Cross-tier recommendation for engagement variety`;
    }
    if (engagementBoost > 0.1) {
      reason = `Popular question with high engagement`;
    }
    
    return {
      question: q,
      score,
      reason,
    };
  });
  
  scoredQuestions.sort((a, b) => b.score - a.score);
  
  return scoredQuestions.slice(0, limit);
}

export async function getRelatedQuestions(
  questionId: number,
  projectId: number,
  limit = 3
): Promise<GeneratedQuestion[]> {
  const [currentQuestion] = await db
    .select()
    .from(generatedQuestions)
    .where(eq(generatedQuestions.id, questionId));
  
  if (!currentQuestion) {
    return [];
  }
  
  if (currentQuestion.relatedQuestionIds && currentQuestion.relatedQuestionIds.length > 0) {
    const relatedIds = currentQuestion.relatedQuestionIds.slice(0, limit);
    return db
      .select()
      .from(generatedQuestions)
      .where(inArray(generatedQuestions.id, relatedIds));
  }
  
  const currentTier = currentQuestion.targetAudience as TierLevel;
  const tierOrder: TierLevel[] = ["casual_visitor", "informed_viewer", "scholar"];
  const currentIndex = tierOrder.indexOf(currentTier);
  
  const nextTiers = tierOrder.slice(currentIndex);
  
  const related = await db
    .select()
    .from(generatedQuestions)
    .where(
      and(
        eq(generatedQuestions.projectId, projectId),
        eq(generatedQuestions.isApproved, true),
        ne(generatedQuestions.id, questionId),
        inArray(generatedQuestions.targetAudience, nextTiers)
      )
    )
    .orderBy(desc(generatedQuestions.engagementScore))
    .limit(limit);
  
  return related;
}

export async function getSessionStats(sessionToken: string): Promise<{
  tier: TierLevel;
  proficiencyScore: number;
  questionsViewed: number;
  questionsAnswered: number;
} | null> {
  const session = await getSession(sessionToken);
  if (!session) return null;
  
  return {
    tier: session.currentTier as TierLevel,
    proficiencyScore: session.proficiencyScore || 0,
    questionsViewed: session.questionsViewed || 0,
    questionsAnswered: session.questionsAnswered || 0,
  };
}

export async function endSession(sessionToken: string): Promise<void> {
  await db
    .update(visitorSessions)
    .set({ endedAt: new Date() })
    .where(eq(visitorSessions.sessionToken, sessionToken));
}

export async function getQuestionsByTier(
  projectId: number, 
  tier: TierLevel, 
  limit = 20
): Promise<GeneratedQuestion[]> {
  return db
    .select()
    .from(generatedQuestions)
    .where(
      and(
        eq(generatedQuestions.projectId, projectId),
        eq(generatedQuestions.isApproved, true),
        eq(generatedQuestions.targetAudience, tier)
      )
    )
    .orderBy(desc(generatedQuestions.engagementScore))
    .limit(limit);
}

// Expertise levels for follow-up question generation in expert interview context
// All respondents are experts - we never show casual_visitor tier questions
// "engaged" = baseline expert engagement → informed_viewer tier questions
// "passionate" = deep dive with passion signals → scholar tier questions
export type ExpertiseLevel = "engaged" | "passionate";

interface ExpertiseAnalysis {
  level: ExpertiseLevel;
  confidence: number;
  signals: {
    nomenclatureScore: number; // 0-1: How much specialized vocabulary they use
    detailLevel: number; // 0-1: How thorough/complex their responses are
    speechSpeed: number | null; // Words per minute if voice used, null otherwise
    engagementDepth: number; // 0-1: Time spent, follow-ups requested
    passion: number; // 0-1: Enthusiasm and emotional investment in topic
  };
  compositeScore: number; // 0-1: Overall expertise indicator
  followUpCount: number; // 4-5 based on engagement signals (experts get more)
  questionComplexity: "informed" | "scholarly"; // Only expert-level complexity
}

// Common museum/art domain vocabulary for nomenclature detection
const DOMAIN_VOCABULARY = new Set([
  // Art terms
  "provenance", "patina", "impasto", "chiaroscuro", "sfumato", "tenebrism",
  "pentimento", "gesso", "tempera", "encaustic", "gouache", "fresco",
  "triptych", "diptych", "polyptych", "predella", "altarpiece", "iconography",
  "attribution", "catalogue", "raisonné", "verso", "recto", "watermark",
  // Historical terms  
  "epoch", "dynasty", "antiquity", "provenance", "artifact", "excavation",
  "stratigraphy", "chronology", "paleography", "epigraphy", "numismatic",
  // Conservation terms
  "conservation", "restoration", "stabilization", "deacidification", "inpainting",
  "varnish", "relining", "consolidation", "retouching", "foxing",
  // Cultural terms
  "iconoclasm", "syncretism", "diaspora", "patrimony", "repatriation",
  "authenticity", "attribution", "connoisseurship", "historiography",
  // Scientific terms
  "spectroscopy", "radiography", "dendrochronology", "thermoluminescence",
  "carbon-dating", "pigment", "binder", "substrate", "medium"
]);

// Analyze text for specialized vocabulary usage
function analyzeNomenclature(text: string): number {
  if (!text || text.length < 10) return 0;
  
  const words = text.toLowerCase().split(/\s+/);
  const uniqueWords = new Set(words);
  let domainTermCount = 0;
  
  const uniqueWordsArray = Array.from(uniqueWords);
  const domainTermsArray = Array.from(DOMAIN_VOCABULARY);
  
  for (let i = 0; i < uniqueWordsArray.length; i++) {
    const word = uniqueWordsArray[i];
    // Check exact matches
    if (DOMAIN_VOCABULARY.has(word)) {
      domainTermCount++;
      continue;
    }
    // Check if word contains domain terms (e.g., "iconographic" matches "iconography")
    for (let j = 0; j < domainTermsArray.length; j++) {
      const term = domainTermsArray[j];
      if (word.includes(term) || term.includes(word)) {
        domainTermCount += 0.5;
        break;
      }
    }
  }
  
  // Score based on domain term density (normalize by text length)
  const density = domainTermCount / Math.max(uniqueWords.size, 1);
  return Math.min(1, density * 10); // Scale up, cap at 1
}

// Analyze text for detail and complexity level
function analyzeDetailLevel(text: string): number {
  if (!text || text.length < 10) return 0;
  
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
  const words = text.split(/\s+/);
  
  // Factors that indicate detailed responses:
  // 1. Response length (more words = more detail)
  const lengthScore = Math.min(1, words.length / 100); // 100+ words = max
  
  // 2. Sentence complexity (avg words per sentence)
  const avgWordsPerSentence = words.length / Math.max(sentences.length, 1);
  const complexityScore = Math.min(1, avgWordsPerSentence / 20); // 20+ words/sentence = max
  
  // 3. Use of specific details (numbers, dates, proper nouns)
  const hasNumbers = /\d{2,}/.test(text);
  const hasYears = /\b(1[0-9]{3}|20[0-2][0-9])\b/.test(text);
  const hasProperNouns = /\b[A-Z][a-z]+\s+[A-Z][a-z]+/.test(text);
  const specificityScore = (hasNumbers ? 0.3 : 0) + (hasYears ? 0.4 : 0) + (hasProperNouns ? 0.3 : 0);
  
  // 4. Use of comparative/analytical language
  const analyticalPatterns = [
    /compared to|in contrast|whereas|similarly|however|therefore|consequently/i,
    /significant because|important due to|notable for|characterized by/i,
    /according to|research shows|evidence suggests|scholars argue/i
  ];
  const analyticalScore = analyticalPatterns.filter(p => p.test(text)).length / analyticalPatterns.length;
  
  // Weighted composite
  return (lengthScore * 0.25) + (complexityScore * 0.25) + (specificityScore * 0.25) + (analyticalScore * 0.25);
}

// Analyze speech patterns (words per minute)
function analyzeSpeechSpeed(wordsPerMinute: number | null): { score: number; interpretation: string } {
  if (wordsPerMinute === null) {
    return { score: 0.5, interpretation: "not_available" };
  }
  
  // Normal conversational speech: 120-150 wpm
  // Slower (thoughtful/careful): 80-120 wpm → indicates careful consideration
  // Faster (confident/expert): 150-180 wpm → indicates familiarity with subject
  
  if (wordsPerMinute < 80) {
    return { score: 0.3, interpretation: "very_slow" }; // May be struggling
  } else if (wordsPerMinute < 120) {
    return { score: 0.6, interpretation: "thoughtful" }; // Careful consideration
  } else if (wordsPerMinute < 150) {
    return { score: 0.7, interpretation: "conversational" }; // Normal engagement
  } else if (wordsPerMinute < 180) {
    return { score: 0.9, interpretation: "confident" }; // Expert familiarity
  } else {
    return { score: 0.8, interpretation: "rapid" }; // Very fast, still engaged
  }
}

// Analyze passion and enthusiasm in text responses
function analyzePassion(text: string): number {
  if (!text || text.length < 10) return 0.3; // Default moderate passion
  
  // Enthusiasm indicators
  const passionIndicators = [
    /\b(fascinating|amazing|incredible|remarkable|extraordinary)\b/i,
    /\b(love|passion|deeply|truly|absolutely)\b/i,
    /\b(excited|thrilled|eager|enthusiastic)\b/i,
    /\b(important|significant|crucial|essential|vital)\b/i,
    /\!{1,2}/g, // Exclamation marks (moderate)
    /\b(personal|meaningful|moved|touched|inspired)\b/i
  ];
  
  // Engagement indicators - shows they care deeply about the topic
  const engagementIndicators = [
    /\b(spent years|devoted|dedicated|committed)\b/i,
    /\b(always wondered|always wanted|dream|aspiration)\b/i,
    /\b(my favorite|particularly|especially|specifically)\b/i,
    /\b(reminds me|brings back|connects to|relates to)\b/i
  ];
  
  // Deep dive indicators - going beyond the question
  const deepDiveIndicators = [
    /\b(furthermore|moreover|additionally|what's more)\b/i,
    /\b(for example|for instance|such as|like when)\b/i,
    /\b(in my experience|from what I've seen|I've noticed)\b/i
  ];
  
  let passionScore = 0;
  
  passionIndicators.forEach(pattern => {
    if (pattern.test(text)) passionScore += 0.15;
  });
  
  engagementIndicators.forEach(pattern => {
    if (pattern.test(text)) passionScore += 0.12;
  });
  
  deepDiveIndicators.forEach(pattern => {
    if (pattern.test(text)) passionScore += 0.1;
  });
  
  // Longer responses often indicate more passion
  const words = text.split(/\s+/);
  if (words.length > 50) passionScore += 0.1;
  if (words.length > 100) passionScore += 0.15;
  
  return Math.min(1, passionScore);
}

// Main expertise analysis function for expert interviews
// All respondents are experts - baseline is informed_viewer, passionate gets scholar
export async function analyzeVisitorExpertise(
  sessionToken: string,
  visitorAnswer?: string,
  speechWordsPerMinute?: number | null
): Promise<ExpertiseAnalysis> {
  const session = await getSession(sessionToken);
  
  // Default for expert interviews - baseline is "engaged" (never casual)
  const defaultAnalysis: ExpertiseAnalysis = {
    level: "engaged",
    confidence: 0.6,
    signals: {
      nomenclatureScore: 0.3, // Experts have baseline knowledge
      detailLevel: 0.3,
      speechSpeed: null,
      engagementDepth: 0.4,
      passion: 0.3
    },
    compositeScore: 0.4,
    followUpCount: 4, // Experts get 4-5 follow-ups
    questionComplexity: "informed"
  };
  
  if (!session) {
    return defaultAnalysis;
  }

  // Get recent events for engagement depth
  const recentEvents = await db
    .select()
    .from(questionEvents)
    .where(eq(questionEvents.sessionId, session.id))
    .orderBy(desc(questionEvents.createdAt))
    .limit(30);

  // Calculate engagement depth from behavioral signals
  const followUpClicks = recentEvents.filter(e => e.eventType === "followup_clicked").length;
  const answersViewed = recentEvents.filter(e => e.eventType === "answer_viewed").length;
  
  // Time spent signals - only count events with actual time data
  const timeEvents = recentEvents.filter(e => e.timeSpentMs && e.timeSpentMs > 0);
  const avgTimeSpent = timeEvents.length > 0 
    ? timeEvents.reduce((sum, e) => sum + (e.timeSpentMs || 0), 0) / timeEvents.length 
    : 0;
  
  // Engagement depth with capped contributions
  const followUpContrib = Math.min(0.3, followUpClicks * 0.1);
  const answersContrib = Math.min(0.2, answersViewed * 0.05);
  const timeContrib = timeEvents.length > 0 ? Math.min(0.3, avgTimeSpent / 60000) : 0;
  const proficiencyContrib = session.proficiencyScore ? Math.min(0.2, session.proficiencyScore / 100 * 0.2) : 0;
  
  const engagementDepth = Math.min(1, 0.3 + followUpContrib + answersContrib + timeContrib + proficiencyContrib);
  
  // Analyze visitor's answer if provided
  let nomenclatureScore = 0.3; // Baseline for experts
  let detailLevel = 0.3;
  let passion = 0.3;
  
  if (visitorAnswer && visitorAnswer.length > 10) {
    nomenclatureScore = Math.max(0.3, analyzeNomenclature(visitorAnswer)); // Never below baseline
    detailLevel = Math.max(0.3, analyzeDetailLevel(visitorAnswer));
    passion = analyzePassion(visitorAnswer);
  }
  
  // Boost from historical proficiency
  if (session.proficiencyScore && session.proficiencyScore > 0) {
    const proficiencyBoost = session.proficiencyScore / 100;
    nomenclatureScore = Math.max(nomenclatureScore, proficiencyBoost * 0.6);
    detailLevel = Math.max(detailLevel, proficiencyBoost * 0.6);
  }
  
  // Analyze speech speed
  const speechAnalysis = analyzeSpeechSpeed(speechWordsPerMinute || null);
  
  // Calculate composite score for passion level
  // Higher passion + engagement = scholar-level questions
  const compositeScore = (
    (nomenclatureScore * 0.25) + // Domain expertise
    (detailLevel * 0.20) + // Thoroughness
    (passion * 0.30) + // Passion is key for escalating to scholar
    (speechAnalysis.score * 0.10) + // Confidence
    (engagementDepth * 0.15) // Sustained interest
  );
  
  // Determine level: engaged (informed_viewer) or passionate (scholar)
  // Higher threshold since all are experts
  let level: ExpertiseLevel;
  let questionComplexity: "informed" | "scholarly";
  let followUpCount: number;
  
  if (compositeScore >= 0.55 || passion >= 0.6) {
    // Passionate experts get scholar-level deep dives
    level = "passionate";
    questionComplexity = "scholarly";
    followUpCount = 5;
  } else {
    // Engaged experts get informed_viewer level
    level = "engaged";
    questionComplexity = "informed";
    followUpCount = 4;
  }
  
  return {
    level,
    confidence: Math.min(0.95, 0.6 + compositeScore * 0.4),
    signals: {
      nomenclatureScore,
      detailLevel,
      speechSpeed: speechWordsPerMinute || null,
      engagementDepth,
      passion
    },
    compositeScore,
    followUpCount,
    questionComplexity
  };
}

// Legacy function for backward compatibility
export async function analyzeVisitorSentiment(
  sessionToken: string,
  questionId?: number
): Promise<{ sentiment: string; confidence: number; engagementLevel: string; followUpCount: number }> {
  const expertise = await analyzeVisitorExpertise(sessionToken);
  
  // Map new expertise levels to legacy sentiment format
  const sentimentMap: Record<ExpertiseLevel, string> = {
    engaged: "positive", // Engaged experts
    passionate: "deep_dive" // Passionate experts diving deep
  };
  
  return {
    sentiment: sentimentMap[expertise.level],
    confidence: expertise.confidence,
    engagementLevel: expertise.compositeScore > 0.6 ? "high" : "medium", // Always at least medium for experts
    followUpCount: expertise.followUpCount
  };
}

interface ExpertiseBasedFollowUpOptions {
  projectId: number;
  questionId?: number;
  questionText?: string;
  answer: string;
  expertise: ExpertiseAnalysis;
  sessionToken?: string;
}

export interface ExpertiseFollowUpResult {
  followUps: string[];
  tokensUsed: number;
  expertiseLevel: ExpertiseLevel;
  signals: ExpertiseAnalysis["signals"];
}

// Generate expertise-based follow-up questions (3-5 based on visitor knowledge)
export async function generateExpertiseBasedFollowUps(
  options: ExpertiseBasedFollowUpOptions
): Promise<ExpertiseFollowUpResult> {
  const { projectId, questionId, questionText, answer, expertise } = options;

  let originalQuestionText = questionText || "the topic";
  let targetAudience = "informed_viewer"; // Expert interviews baseline - never casual
  let relatedQuestions: GeneratedQuestion[] = [];
  
  // Get original question if questionId provided
  if (questionId) {
    const [found] = await db
      .select()
      .from(generatedQuestions)
      .where(eq(generatedQuestions.id, questionId));
    if (found) {
      originalQuestionText = found.question;
      targetAudience = found.targetAudience || "casual_visitor";
    }
    // Get related questions only if we have a valid questionId
    relatedQuestions = await getRelatedQuestions(questionId, projectId, 10);
  }

  // Build prompt based on expertise level and signals
  let promptStyle = "";
  let signalContext = "";
  
  // Add context about what signals we detected
  if (expertise.signals.nomenclatureScore > 0.5) {
    signalContext += "The visitor uses specialized vocabulary, suggesting domain knowledge. ";
  }
  if (expertise.signals.detailLevel > 0.5) {
    signalContext += "Their responses are detailed and thorough. ";
  }
  if (expertise.signals.speechSpeed && expertise.signals.speechSpeed > 150) {
    signalContext += "They speak confidently and fluently about the topic. ";
  }
  if (expertise.signals.engagementDepth > 0.6) {
    signalContext += "They show deep engagement through extended exploration. ";
  }

  // Add passion signal context if detected
  if (expertise.signals.passion > 0.5) {
    signalContext += "They show genuine passion and enthusiasm for the subject. ";
  }

  switch (expertise.level) {
    case "passionate":
      promptStyle = `This expert shows passionate engagement and deep interest. ${signalContext}
Generate scholarly follow-up questions that:
- Reference specific techniques, periods, or methodologies
- Invite comparative analysis with related works or movements
- Explore historiographical debates or current research
- Challenge them to share their own insights and interpretations
- Match their enthusiasm with intellectually stimulating depth`;
      break;
    case "engaged":
    default:
      promptStyle = `This expert is professionally engaged with the topic. ${signalContext}
Generate informed follow-up questions that:
- Build on demonstrated expertise and interest
- Introduce nuanced aspects of the topic
- Connect to broader scholarly themes
- Encourage thoughtful exploration and analysis`;
      break;
  }

  // Filter related questions by target audience - NEVER casual_visitor for expert interviews
  const audienceMap: Record<ExpertiseLevel, string[]> = {
    engaged: ["informed_viewer"], // Baseline expert level
    passionate: ["informed_viewer", "scholar"] // Deep dive gets scholar-level
  };
  const targetAudiences = audienceMap[expertise.level];
  const filteredRelated = relatedQuestions.filter(q => 
    targetAudiences.includes(q.targetAudience || "casual_visitor")
  );
  
  // If we have enough related questions at the right complexity, use them
  if (filteredRelated.length >= expertise.followUpCount) {
    return {
      followUps: filteredRelated.slice(0, expertise.followUpCount).map(q => q.question),
      tokensUsed: 0,
      expertiseLevel: expertise.level,
      signals: expertise.signals
    };
  }

  // Generate follow-ups via OpenAI
  try {
    const OpenAI = (await import("openai")).default;
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `You are generating follow-up questions for a museum exhibit Q&A system.
          
${promptStyle}

Original question: "${originalQuestionText}"
Answer provided: "${answer.substring(0, 500)}"
Visitor expertise level: ${expertise.level} (composite score: ${expertise.compositeScore.toFixed(2)})
Question complexity target: ${expertise.questionComplexity}

Generate exactly ${expertise.followUpCount} follow-up questions, one per line. Do not number them.
Match the complexity to the visitor's demonstrated expertise level.`
        },
        {
          role: "user",
          content: "Generate the follow-up questions now."
        }
      ],
      max_tokens: 400,
      temperature: 0.7
    });

    const tokensUsed = completion.usage?.total_tokens || 0;

    const aiFollowUps = (completion.choices[0]?.message?.content || "")
      .split("\n")
      .map(line => line.replace(/^[\d\-\.\)\*]+\s*/, "").trim())
      .filter(line => line.length > 10);

    // Build final list with deduplication using helper
    const followUps = buildFollowUpList(
      aiFollowUps,
      filteredRelated.map(q => q.question),
      generateExpertiseBasedFallbacks(originalQuestionText, 10, expertise.level),
      expertise.followUpCount
    );

    return { 
      followUps, 
      tokensUsed,
      expertiseLevel: expertise.level,
      signals: expertise.signals
    };
  } catch (error) {
    console.error("Error generating expertise-based follow-ups:", error);
    // Fall back to filtered related questions + deterministic padding
    const followUps = buildFollowUpList(
      [],
      filteredRelated.map(q => q.question),
      generateExpertiseBasedFallbacks(originalQuestionText, 10, expertise.level),
      expertise.followUpCount
    );
    return { 
      followUps, 
      tokensUsed: 0,
      expertiseLevel: expertise.level,
      signals: expertise.signals
    };
  }
}

// Legacy wrapper for backward compatibility
interface SentimentBasedFollowUpOptions {
  projectId: number;
  questionId?: number;
  questionText?: string;
  answer: string;
  sentiment: { sentiment: string; confidence: number; engagementLevel: string; followUpCount: number };
  sessionToken?: string;
}

export interface SentimentFollowUpResult {
  followUps: string[];
  tokensUsed: number;
}

export async function generateSentimentBasedFollowUps(
  options: SentimentBasedFollowUpOptions
): Promise<SentimentFollowUpResult> {
  // Convert legacy sentiment to expertise analysis (expert interviews only)
  const expertiseLevelMap: Record<string, ExpertiseLevel> = {
    "curious": "engaged",
    "positive": "engaged",
    "deep_dive": "passionate",
    "neutral": "engaged",
    "negative": "engaged"
  };
  
  const level = expertiseLevelMap[options.sentiment.sentiment] || "engaged";
  const engagementValue = options.sentiment.engagementLevel === "high" ? 0.8 : options.sentiment.engagementLevel === "medium" ? 0.5 : 0.4;
  const expertise: ExpertiseAnalysis = {
    level,
    confidence: options.sentiment.confidence,
    signals: {
      nomenclatureScore: 0.3, // Expert baseline
      detailLevel: 0.3,
      speechSpeed: null,
      engagementDepth: engagementValue,
      passion: level === "passionate" ? 0.7 : 0.3
    },
    compositeScore: level === "passionate" ? 0.7 : 0.5,
    followUpCount: Math.max(4, options.sentiment.followUpCount), // At least 4 for experts
    questionComplexity: level === "passionate" ? "scholarly" : "informed"
  };
  
  const result = await generateExpertiseBasedFollowUps({
    ...options,
    expertise
  });
  
  return {
    followUps: result.followUps,
    tokensUsed: result.tokensUsed
  };
}

// Helper to build a deduplicated follow-up list that always reaches targetCount
function buildFollowUpList(
  aiQuestions: string[],
  relatedQuestions: string[],
  fallbackQuestions: string[],
  targetCount: number
): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  
  // Add from AI first (highest quality)
  for (const q of aiQuestions) {
    const normalized = q.toLowerCase().trim();
    if (!seen.has(normalized) && result.length < targetCount) {
      seen.add(normalized);
      result.push(q);
    }
  }
  
  // Add from related database questions
  for (const q of relatedQuestions) {
    const normalized = q.toLowerCase().trim();
    if (!seen.has(normalized) && result.length < targetCount) {
      seen.add(normalized);
      result.push(q);
    }
  }
  
  // Add from deterministic fallbacks until we hit target
  for (const q of fallbackQuestions) {
    const normalized = q.toLowerCase().trim();
    if (!seen.has(normalized) && result.length < targetCount) {
      seen.add(normalized);
      result.push(q);
    }
  }
  
  return result;
}

// Generate expertise-based fallback follow-up questions when OpenAI fails
// For expert interviews: only informed_viewer and scholar level templates
function generateExpertiseBasedFallbacks(questionText: string, count: number, level: ExpertiseLevel): string[] {
  // Templates for engaged experts (informed_viewer level)
  const engagedTemplates = [
    `How does this compare to similar works from the same period?`,
    `What techniques were particularly innovative here?`,
    `How did this influence later developments in the field?`,
    `What context is essential to understanding this fully?`,
    `What aspects would a specialist highlight about this?`,
    `How has interpretation of this changed over time?`,
    `What connections exist to other works in this collection?`,
    `What materials and methods were used in its creation?`,
    `How does this reflect the culture of its time?`,
    `What details reveal the creator's intentions and expertise?`
  ];
  
  // Templates for passionate experts (scholar level deep dives)
  const passionateTemplates = [
    `What are the current scholarly debates surrounding ${questionText}?`,
    `How does recent research challenge traditional interpretations?`,
    `What primary sources have been most influential in shaping our understanding?`,
    `How does this fit within the broader historiographical context?`,
    `What methodological approaches have scholars used to study this?`,
    `How do different schools of thought interpret this differently?`,
    `What conservation or authenticity questions remain unresolved?`,
    `How has provenance research affected our understanding?`,
    `What interdisciplinary perspectives have proven most valuable?`,
    `What questions remain unanswered in current scholarship?`
  ];
  
  // For expert interviews: use engaged (informed) as baseline, passionate for deep dives
  const templates = level === "passionate" ? passionateTemplates : engagedTemplates;
  
  return templates.slice(0, Math.max(count, 1));
}

// Legacy function for backward compatibility
function generateDeterministicFollowUps(questionText: string, count: number, sentiment?: string): string[] {
  const levelMap: Record<string, ExpertiseLevel> = {
    "curious": "engaged",
    "positive": "engaged",
    "deep_dive": "passionate",
    "neutral": "engaged",
    "negative": "engaged"
  };
  return generateExpertiseBasedFallbacks(questionText, count, levelMap[sentiment || "neutral"] || "engaged");
}
