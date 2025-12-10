/**
 * MuseumMind V2 - Type-Specific Question & Answer Generation Prompts
 * 
 * Based on V1 specifications, this module generates questions AND answers
 * for three distinct audience levels (50 questions each = 150 total):
 * - casual_visitor: General visitors, families, first-time museum goers
 * - informed_viewer: Art enthusiasts, repeat visitors, educated general public  
 * - scholarly: Academics, researchers, art historians, conservators
 * 
 * Questions and answers are generated together, then embedded in the RAG database.
 */

export type ProjectType = 
  | "exhibition-artist"
  | "exhibition-multi-artist"
  | "exhibition-theme"
  | "collection-artist"
  | "collection-multi-artist"
  | "collection-theme"
  | "conservation"
  | "educational";

export type AudienceLevel = "casual_visitor" | "informed_viewer" | "scholar";

export interface ProjectContext {
  projectType: ProjectType;
  projectName: string;
  projectDescription?: string;
  artistName?: string;
  artistNames?: string;
  themeName?: string;
  schoolName?: string;
  targetAudience?: string;
  language?: string;
}

export const AUDIENCE_LEVELS: AudienceLevel[] = ["casual_visitor", "informed_viewer", "scholar"];

export const QUESTIONS_PER_AUDIENCE = 50;
export const TOTAL_QUESTIONS = QUESTIONS_PER_AUDIENCE * AUDIENCE_LEVELS.length; // 150

/**
 * Audience descriptions for answer generation
 */
export const AUDIENCE_DESCRIPTIONS: Record<AudienceLevel, { name: string; description: string }> = {
  casual_visitor: {
    name: "Casual Visitor",
    description: "general museum visitor with basic interest, prefers simple explanations and engaging narratives"
  },
  informed_viewer: {
    name: "Informed Viewer", 
    description: "art enthusiast with some background knowledge, interested in deeper insights and connections"
  },
  scholar: {
    name: "Scholar",
    description: "academic researcher or art professional, expects detailed analysis and scholarly context"
  }
};

/**
 * Project type-specific context templates with tailored research areas
 * Used as context for generating 150 questions total (50 per audience tier)
 */
export function getProjectTypeContext(context: ProjectContext): string {
  const { projectType, artistName, artistNames, themeName, schoolName, projectName } = context;

  switch (projectType) {
    case "exhibition-artist":
      return `I am building a conversational AI application focused on ${artistName}. Generate questions for visitors about ${artistName} covering:

1. Casual viewers - casual visitors to the museum without much knowledge about the artist, likely encountering his/her work for the first time

2. Informed viewers - a well informed user with a working understanding of the artist's background, body of work, technique and use of technology, reception by critics and contemporaries, artistic influences and legacy

3. Scholarly viewers - viewers with a deep understanding of the artist's background, body of work, technique and use of technology, reception by critics and contemporaries, provenance and attribution scholarship, conservation history, and art historical debates`;

    case "exhibition-multi-artist":
      const artistsAndSchool = [artistNames, schoolName].filter(Boolean).join(", ");
      return `I am building a conversational AI application focused on ${artistsAndSchool}. Generate questions for visitors about these artists and/or school covering:

1. Casual viewers - casual visitors to the museum without much knowledge about the artists and/or school, likely encountering their work for the first time

2. Informed viewers - a well informed user with a working understanding of the artists and/or school, including: relationships and influences between artists, the historic milieu and cultural context of the period, comparative techniques and stylistic evolution, reception by critics and contemporaries, and the movement's broader impact on art history

3. Scholarly viewers - viewers with a deep understanding of the artists and/or school, including: cross-pollination of ideas between artists, socioeconomic and political contexts, theoretical underpinnings of the movement, patronage networks and market dynamics, comparative iconography, archival documentation, and ongoing scholarly debates about attribution and periodization`;

    case "exhibition-theme":
      return `I am building a conversational AI application focused on exploring the theme "${themeName}" as it relates to artists, schools, materials, and techniques. Generate questions for visitors about the theme covering:

1. Casual viewers - casual visitors to the museum without much knowledge about the theme and/or milieu, likely encountering this combination of works for the first time

2. Informed viewers - a well informed user with a working understanding of how the theme manifests across different artists and periods, including: thematic connections between diverse works, evolution of the theme through art history, symbolic and iconographic traditions, material and technical approaches to expressing the theme, and cultural/social contexts that shaped artistic responses

3. Scholarly viewers - viewers with a deep understanding of how the theme has been interpreted across time, including: historiography of the theme in art historical scholarship, comparative analysis across cultures and periods, theoretical frameworks for understanding thematic content, curatorial decisions in exhibition narrative, and contemporary reinterpretations and critical perspectives`;

    case "collection-artist":
      return `I am building a conversational AI application focused on the museum's collection of ${artistName}'s work. Generate questions for visitors about the artist's works in the collection covering:

1. Casual viewers - casual visitors to the museum without much knowledge about the artist, likely encountering his/her work for the first time

2. Informed viewers - a well informed user with a working understanding of the artist's background, body of work, technique and use of technology, reception by critics and contemporaries, and the significance of specific works within the collection

3. Scholarly viewers - viewers with a deep understanding of the artist's background, body of work, technique and use of technology, reception by critics and contemporaries, provenance and acquisition history of collection pieces, conservation status and treatment history, and the collection's role in broader scholarship on the artist`;

    case "collection-multi-artist":
      const collectionArtistsSchool = [artistNames, schoolName].filter(Boolean).join(", ");
      return `I am building a conversational AI application focused on the museum's collection of works by ${collectionArtistsSchool}. Generate questions for visitors about the collection covering:

1. Casual viewers - casual visitors to the museum without much knowledge about the artists and/or school, likely encountering their work for the first time

2. Informed viewers - a well informed user with a working understanding of the artists and/or school, including: relationships between artists in the collection, the historic context and artistic milieu, comparative techniques and materials, how the collection represents the movement or period, and curatorial organization of works

3. Scholarly viewers - viewers with a deep understanding of the artists and/or school, including: acquisition history and collection development, provenance research and gaps, comparative analysis with other institutional holdings, conservation challenges specific to this period/movement, and the collection's significance for research and scholarship`;

    case "collection-theme":
      return `I am building a conversational AI application focused on exploring "${themeName}" as it relates to the museum's collection. Generate questions for visitors about the theme covering:

1. Casual viewers - casual visitors to the museum without much knowledge about the theme and/or the collection, likely encountering this combination of works for the first time

2. Informed viewers - a well informed user with a working understanding of museum collection organizing principles, including: how the theme connects works across the collection, historical and cultural contexts represented, curatorial narratives and interpretive approaches, and the collection's strengths in representing this theme

3. Scholarly viewers - viewers with a deep understanding of museum collection organizing principles, including: collection development history related to this theme, comparative analysis with other institutions, deaccessioning and acquisition decisions, theoretical frameworks for thematic interpretation, and research opportunities within the collection`;

    case "conservation":
      return `I am building a conversational AI application focused on conservation of ${projectName}. Generate questions for visitors about conservation covering:

1. Casual viewers - visitors interested in how artworks are preserved, without technical conservation knowledge, curious about: why conservation matters, visible signs of aging and damage, basic preservation practices, and the human stories behind restoration efforts

2. Informed viewers - art professionals or enthusiasts with understanding of basic conservation principles, interested in: materials analysis and identification, specific treatment methodologies, preventive conservation strategies, ethical considerations in restoration decisions, and documentation practices

3. Scholarly viewers - conservation professionals, researchers, and museum staff with deep technical expertise, interested in: advanced analytical techniques (XRF, FTIR, cross-sections), treatment case studies and outcomes, materials degradation mechanisms, conservation science research, ethical debates in the field, and standards/protocols development`;

    case "educational":
      return `I am building a conversational AI application for an educational program: ${projectName}. Generate questions for visitors about the educational content covering:

1. Casual viewers - students and general visitors learning about this topic for the first time, interested in: accessible introductions to key concepts, engaging stories and examples, connections to contemporary life, and interactive learning opportunities

2. Informed viewers - educators and enthusiasts with foundational knowledge seeking deeper understanding, interested in: pedagogical approaches and learning outcomes, curriculum connections and standards alignment, discussion prompts and critical thinking exercises, and resources for further exploration

3. Scholarly viewers - researchers, curriculum developers, and subject matter experts, interested in: theoretical frameworks for museum education, assessment methodologies and impact evaluation, accessibility and inclusive practices, digital learning innovations, and research on visitor engagement and learning outcomes`;

    default:
      throw new Error(`Unknown project type: ${projectType}`);
  }
}

/**
 * Alias for backward compatibility
 * @deprecated Use getProjectTypeContext instead
 */
export const getProjectTypePrompt = getProjectTypeContext;

/**
 * System prompt for question generation
 */
export const QUESTION_GENERATION_SYSTEM_PROMPT = `You are an expert museum educator creating questions and answers for a museum conversational AI application.`;

/**
 * Build the complete prompt for generating questions for a specific audience
 * This generates QUESTIONS ONLY (Phase 1) - no answers
 */
export function buildQuestionOnlyPrompt(
  context: ProjectContext,
  audience: AudienceLevel
): { systemPrompt: string; userPrompt: string } {
  const contextPrompt = getProjectTypeContext(context);
  
  const audienceLabel = {
    casual_visitor: "Casual Viewer",
    informed_viewer: "Informed Viewer", 
    scholar: "Scholar"
  }[audience];

  const audienceNumber = {
    casual_visitor: 1,
    informed_viewer: 2, 
    scholar: 3
  }[audience];

  const systemPrompt = `You are an expert museum educator. Generate exactly ${QUESTIONS_PER_AUDIENCE} thoughtful, engaging questions appropriate for a ${audienceLabel} audience. Return ONLY questions, no answers.`;

  const userPrompt = `${contextPrompt}

Generate exactly ${QUESTIONS_PER_AUDIENCE} questions for audience level ${audienceNumber} (${audienceLabel}) ONLY.

IMPORTANT:
- Generate ONLY questions - do NOT include answers
- Generate exactly ${QUESTIONS_PER_AUDIENCE} questions, no more, no less
- Questions should be open-ended and encourage curiosity
- Questions should be appropriate for the ${audienceLabel} knowledge level
${context.language && context.language !== "English" 
  ? `- Generate all questions in ${context.language}` 
  : ""}

Return as valid JSON with exactly ${QUESTIONS_PER_AUDIENCE} questions:
{
  "questions": [
    "Question 1 text here",
    "Question 2 text here"
  ]
}`;

  return { systemPrompt, userPrompt };
}

/**
 * Build the prompt for generating answers for a batch of questions (Phase 2)
 * Answers are 150-180 words for optimal video generation
 */
export function buildAnswerGenerationPrompt(
  questions: Array<{ id: number; question: string }>,
  audience: AudienceLevel,
  context: ProjectContext
): { systemPrompt: string; userPrompt: string } {
  const { name, description } = AUDIENCE_DESCRIPTIONS[audience];

  const systemPrompt = `You are an expert museum educator creating answers for a ${name} audience.`;

  const userPrompt = `Generate detailed answers for the following ${questions.length} questions for a ${name} audience.

**AUDIENCE DESCRIPTION:**
${name} - ${description}

**REQUIREMENTS:**
1. Each answer must be 150-180 words (strict requirement for video generation)
2. Tone and complexity appropriate for ${name}
3. Factually accurate and well-researched
4. Engaging and conversational
5. Use proper JSON escaping

${context.language && context.language !== "English" 
  ? `IMPORTANT: Generate all answers in ${context.language}.` 
  : ""}

**QUESTIONS:**
${questions.map((q, i) => `${i+1}. [ID: ${q.id}] ${q.question}`).join('\n')}

Return as valid JSON:
{
  "answers": [
    {"id": ${questions[0]?.id || 0}, "answer": "Your 150-180 word answer here..."},
    {"id": ${questions[1]?.id || 0}, "answer": "Your 150-180 word answer here..."}
  ]
}`;

  return { systemPrompt, userPrompt };
}

/**
 * Build prompt for generating BOTH questions AND answers together
 * This is the original V1 approach - generates complete Q&A pairs
 */
export function buildFullQAPrompt(
  context: ProjectContext,
  audience: AudienceLevel
): { systemPrompt: string; userPrompt: string } {
  const basePrompt = getProjectTypePrompt(context);
  const { name, description } = AUDIENCE_DESCRIPTIONS[audience];

  const systemPrompt = `You are an expert museum educator creating questions and detailed answers for a museum conversational AI application.`;

  const userPrompt = `${basePrompt}

Generate ${QUESTIONS_PER_AUDIENCE} questions with 1-2 paragraph answers for the ${name} audience only.

**AUDIENCE DESCRIPTION:**
${name} - ${description}

**REQUIREMENTS:**
1. Generate exactly ${QUESTIONS_PER_AUDIENCE} question-answer pairs
2. Each answer must be 150-180 words (strict requirement for video generation)
3. Tone and complexity appropriate for ${name}
4. Factually accurate and well-researched
5. Engaging and conversational

${context.language && context.language !== "English" 
  ? `IMPORTANT: Generate all content in ${context.language}.` 
  : ""}

Return as valid JSON:
{
  "qa_pairs": [
    {
      "question": "What is...",
      "answer": "Your 150-180 word answer here...",
      "category": "Brief category label"
    }
  ]
}`;

  return { systemPrompt, userPrompt };
}

/**
 * Example usage for preview/testing
 */
export function previewPrompts(context: ProjectContext): void {
  console.log("=== PROJECT TYPE PROMPT ===\n");
  console.log(getProjectTypePrompt(context));
  
  for (const audience of AUDIENCE_LEVELS) {
    console.log(`\n=== ${audience.toUpperCase()} - QUESTION GENERATION ===\n`);
    const { systemPrompt, userPrompt } = buildQuestionOnlyPrompt(context, audience);
    console.log("SYSTEM:", systemPrompt);
    console.log("\nUSER:", userPrompt);
  }
}
