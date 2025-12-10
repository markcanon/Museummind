# MuseumMind V2: Detailed Process Workflows & Business Logic

**Version:** 2.0  
**Date:** November 21, 2025  
**Purpose:** Complete process-level documentation capturing all underlying workflows, triggers, and system behaviors

---

## Table of Contents

### Core Workflows
1. [Project Creation & Type-Specific Question Generation](#project-creation--type-specific-question-generation)
2. [Document Upload & Background Processing Pipeline](#document-upload--background-processing-pipeline)
3. [Question Generation Workflow](#question-generation-workflow)
4. [Answer Generation Workflow](#answer-generation-workflow)
5. [Interview Tab Initialization](#interview-tab-initialization)
6. [Web Crawling Workflow](#web-crawling-workflow)
7. [Vector Embedding & Search Indexing](#vector-embedding--search-indexing)
8. [Module Configuration & Code Generation](#module-configuration--code-generation)
9. [HeyGen Video Generation Pipeline](#heygen-video-generation-pipeline)
10. [Real-Time Progress Updates via WebSocket](#real-time-progress-updates-via-websocket)

### Complete Wizard Step Workflows
11. [Step 1: Create Project - Complete UX Flow](#step-1-create-project---complete-ux-flow)
12. [Step 2: Content Upload & Interview - Complete UX Flow](#step-2-content-upload--interview---complete-ux-flow)
13. [Step 3: Content Programming - Complete UX Flow](#step-3-content-programming---complete-ux-flow)
14. [Step 4: Configure Modules - Complete UX Flow](#step-4-configure-modules---complete-ux-flow)
15. [Step 5: Distribute - Complete UX Flow](#step-5-distribute---complete-ux-flow)

---

## Project Creation & Type-Specific Question Generation

### Overview
When a curator creates a new project, the system captures project-type-specific information (artist names, themes, schools, etc.) and uses it to construct custom prompts that generate tailored Q&A pairs for three distinct audience levels. This happens **immediately after** the "Create Project" button is clicked, before the user sees Step 2.

### Project Types & Custom Prompts

#### 1. Exhibition - Artist

**User Interface Flow:**
1. Curator selects "Exhibition - Artist" from dropdown
2. System shows "Artist Name" text field with asterisk (required)
3. Field validates on blur: cannot be empty
4. Curator enters artist name (e.g., "Vincent van Gogh")
5. Curator clicks "Create Project" button

**Backend Process Triggered:**
```typescript
// Step 1: Capture project data
const projectData = {
  name: "Van Gogh Exhibition",
  type: "exhibition-artist",
  artistName: "Vincent van Gogh",
  targetAudience: "General Public", // From dropdown
  status: "draft"
};

// Step 2: Create project record in database
const project = await db.insert(projects).values(projectData).returning();

// Step 3: Construct custom prompt for this project type
const customPrompt = `I am building a conversational AI application focused on ${project.artistName}. Please create 3 lists of 25 questions and 1-2 paragraph answers for each question related to ${project.artistName} for the following audiences:

1. Casual viewers - casual visitors to the museum without much knowledge about the artist, likely encountering his/her work for the first time

2. Informed viewers - a well informed user of the app with a working understanding the artists background, body of work, technique and use of technology, reception by critics and contemporaries etc

3. Scholarly viewers - viewers with a deep understanding the artists background, body of work, technique and use of technology, reception by critics and contemporaries etc`;

// Step 4: Queue background job for question generation
await queueJob('generate-questions', {
  projectId: project.id,
  prompt: customPrompt,
  audiences: ['casual_visitor', 'informed_viewer', 'scholar'],
  questionsPerAudience: 25
});
```

**Question Generation Job (Background Worker):**
```typescript
// Worker processes this job asynchronously
async function generateQuestionsJob(jobData) {
  const { projectId, prompt, audiences, questionsPerAudience } = jobData;
  
  // Phase 1: Generate QUESTIONS ONLY for all 3 audiences
  const allQuestions = [];
  
  for (const audience of audiences) {
    // Call OpenAI GPT-4o with custom prompt
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: "You are an expert museum educator creating questions."
        },
        {
          role: "user",
          content: prompt + `\n\nGenerate ONLY the ${questionsPerAudience} questions for ${audience} audience. Do not include answers yet.`
        }
      ],
      response_format: { type: "json_object" }
    });
    
    const questions = JSON.parse(response.choices[0].message.content).questions;
    
    // Save questions to database with status "pending_answer"
    for (const question of questions) {
      const savedQuestion = await db.insert(generatedQuestions).values({
        projectId,
        question: question.text,
        targetAudience: audience,
        status: 'pending_answer', // Not answered yet!
        source: 'prompt_generated'
      }).returning();
      
      allQuestions.push(savedQuestion);
    }
  }
  
  // Phase 1 complete: 75 questions generated (25 per audience)
  console.log(`Generated ${allQuestions.length} questions for project ${projectId}`);
  
  // Update project status
  await db.update(projects)
    .set({ 
      questionGenerationStatus: 'completed',
      questionCount: allQuestions.length
    })
    .where(eq(projects.id, projectId));
  
  // Notify frontend via WebSocket
  io.to(`project-${projectId}`).emit('questions-generated', {
    count: allQuestions.length,
    breakdown: {
      casual_visitor: 25,
      informed_viewer: 25,
      scholar: 25
    }
  });
}
```

**Critical Timing:**
- Questions are generated in the **background** while curator proceeds to Step 2
- Generation takes approximately 2-3 minutes for 75 questions
- Curator can start uploading documents immediately (Step 2) without waiting
- Questions appear in Step 3 interface once generation completes

#### 2. Exhibition - Multi Artist and/or School

**User Interface Flow:**
1. Curator selects "Exhibition - Multi Artist and/or School"
2. System shows two fields:
   - "Artist Names" (required, asterisk, placeholder: "e.g., Claude Monet, Pierre-Auguste Renoir")
   - "School Name" (optional, placeholder: "e.g., Impressionism")
3. Curator enters: "Claude Monet, Pierre-Auguste Renoir" and "Impressionism"
4. System validates: at least 2 artists required
5. Curator clicks "Create Project"

**Custom Prompt Generated:**
```
I am building a conversational AI application focused on Claude Monet, Pierre-Auguste Renoir, Impressionism. Please create 3 lists of 25 questions about the artists names & school and 1-2 paragraph answers for each question for the following audiences:

1. Casual viewers - casual visitors to the museum without much knowledge about the artists and/or school, likely encountering their work for the first time
2. Informed viewers - a well informed user of the app with a working understanding the artists and/or school, background, body of work, technique and use of technology, reception by critics and contemporaries etc
3. Scholarly viewers - viewers with a deep understanding the artists and/or school, background, body of work, technique and use of technology, reception by critics and contemporaries etc
```

**Questions Generated (Examples):**

*Casual Visitor:*
- "What is Impressionism?"
- "Why did Monet paint water lilies?"
- "How are Monet and Renoir's styles similar?"

*Informed Viewer:*
- "How did the Impressionists' use of light differ from academic painting?"
- "What role did plein air painting play in Impressionist technique?"

*Scholar:*
- "Analyze the chromatic theories underlying Impressionist color application"
- "How did Monet's late work anticipate Abstract Expressionism?"

#### 3. Exhibition - Theme

**User Interface Flow:**
1. Curator selects "Exhibition - Theme"
2. System shows "Theme Name" field (required, asterisk)
3. Curator enters: "Women in Renaissance Art"
4. Curator clicks "Create Project"

**Custom Prompt Generated:**
```
I am building a conversational AI application focused on exploring Women in Renaissance Art as it relates to [Artist(s), Schools, Materials, Techniques]. Please create 3 lists of 25 questions and 1-2 paragraph answers for each question about the theme for the following audiences:

1. Casual viewers - casual visitors to the museum without much knowledge about the theme and/or milieu likely encountering the combination of work for the first time
2. Informed viewers - a well informed user of the app with a working understanding the artists and/or school, background, body of work, technique and use of technology, reception by critics and contemporaries etc
3. Scholarly viewers - viewers with a deep understanding the artists and/or school, background, body of work, technique, use of technology, reception by critics and contemporaries etc
```

#### 4. Collection - Artist

**Custom Prompt Generated:**
```
I am building a conversational AI application focused on the museums collection of [Artist name] work. Please create 3 lists of 25 questions and 1-2 paragraph answers for each question related to the artists work for the following audiences:

1. Casual viewers - casual visitors to the museum without much knowledge about the artist, likely encountering his/her work for the first time
2. Informed viewers - a well informed user of the app with a working understanding the artists background, body of work, technique and use of technology, reception by critics and contemporaries etc
3. Scholarly viewers - viewers with a deep understanding the artists background, body of work, technique, use of technology, reception by critics and contemporaries etc
```

#### 5. Collection - Multi Artist and/or School

**Custom Prompt Generated:**
```
I am building a conversational AI application focused on the museums collection of [Artist(s), School name]. Please create 3 lists of 25 questions and 1-2 paragraph answers for each question about the artists &or school for the following audiences:

1. Casual viewers - casual visitors to the museum without much knowledge about the artists and/or school, likely encountering their work for the first time
2. Informed viewers - a well informed user of the app with a working understanding the artists and/or schools background, body of work, technique, use of technology, reception by critics and contemporaries etc
3. Scholarly viewers - viewers with a deep understanding the artists and/or school, background, body of work, technique and use of technology, reception by critics and contemporaries etc
```

#### 6. Collection - Theme

**Custom Prompt Generated:**
```
I am building a conversational AI application focused on exploring [Theme name] as it relates to the museums Collection. Please create 3 lists of 25 questions and 1-2 paragraph answers for each question about the theme for the following audiences:

1. Casual viewers - casual visitors to the museum without much knowledge about the theme and/or milieu likely encountering the combination of work for the first time
2. Informed viewers - a well informed user of the app with a working understanding typical museum collections organizing principles background, bodies of work, techniques and use of technology, and reception by critics and contemporaries
3. Scholarly viewers - viewers with a deep understanding typical museum collections organizing principles background, bodies of work, techniques and use of technology, and reception by critics and contemporaries
```

#### 7. Conservation

**Custom Prompt Generated:**
```
I am building a conversational AI application focused on conservation of [Artwork/Collection name]. Please create 3 lists of 25 questions and 1-2 paragraph answers for each question related to conservation techniques, challenges, and processes for the following audiences:

1. Casual viewers - visitors interested in how artworks are preserved, without technical conservation knowledge
2. Informed viewers - art professionals or enthusiasts with understanding of basic conservation principles and techniques
3. Scholarly viewers - conservation professionals, researchers, and museum staff with deep technical expertise
```

---

## Question Generation Workflow

### Complete Question Generation Process

**Phase 1: Generate Questions ONLY (No Answers Yet)**

This is a **critical distinction** from V1. The system now generates questions in one phase and answers in a completely separate phase.

#### Step-by-Step Process

**1. Job Initialization**
```typescript
// After project creation, queue the question generation job
const job = await jobQueue.add('generate-questions-batch', {
  projectId: project.id,
  projectType: project.type,
  artistName: project.artistName,
  artistNames: project.artistNames,
  schoolName: project.schoolName,
  themeName: project.themeName,
  audiences: ['casual_visitor', 'informed_viewer', 'scholar'],
  questionsPerAudience: 25
}, {
  attempts: 3, // Retry up to 3 times on failure
  backoff: {
    type: 'exponential',
    delay: 5000
  }
});
```

**2. Batch Generation (Audience by Audience)**

The system generates questions **one audience at a time** to:
- Prevent API rate limiting
- Allow progressive saving (if one audience fails, others are preserved)
- Enable real-time progress updates

```typescript
async function generateQuestionsBatch(jobData) {
  const { projectId, audiences, questionsPerAudience } = jobData;
  
  let totalGenerated = 0;
  
  for (let i = 0; i < audiences.length; i++) {
    const audience = audiences[i];
    
    console.log(`[Question Gen] Starting audience ${i+1}/${audiences.length}: ${audience}`);
    
    // Update progress
    io.to(`project-${projectId}`).emit('question-generation-progress', {
      current: i + 1,
      total: audiences.length,
      audience: audience,
      status: 'generating'
    });
    
    try {
      // Call OpenAI with custom prompt for this audience
      const prompt = constructPrompt(jobData, audience);
      
      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: `You are an expert museum educator. Generate exactly ${questionsPerAudience} questions appropriate for ${audience} audience.`
          },
          {
            role: "user",
            content: prompt
          }
        ],
        response_format: { type: "json_object" },
        max_tokens: 2000
      });
      
      const result = JSON.parse(response.choices[0].message.content);
      const questions = result.questions; // Array of question strings
      
      // Save each question to database
      for (let j = 0; j < questions.length; j++) {
        await db.insert(generatedQuestions).values({
          projectId,
          question: questions[j],
          targetAudience: audience,
          status: 'pending_answer', // Key: No answer yet!
          source: 'prompt_generated',
          displayOrder: totalGenerated + j
        });
      }
      
      totalGenerated += questions.length;
      
      console.log(`[Question Gen] ✅ Generated ${questions.length} questions for ${audience}`);
      
      // Wait 1 second before next audience to avoid rate limiting
      await sleep(1000);
      
    } catch (error) {
      console.error(`[Question Gen] ❌ Failed to generate ${audience} questions:`, error);
      
      // Mark this audience batch as failed but continue with others
      io.to(`project-${projectId}`).emit('question-generation-error', {
        audience,
        error: error.message
      });
    }
  }
  
  // Update project with final count
  await db.update(projects)
    .set({
      questionGenerationStatus: 'completed',
      questionCount: totalGenerated,
      questionGeneratedAt: new Date()
    })
    .where(eq(projects.id, projectId));
  
  // Notify frontend that questions are ready
  io.to(`project-${projectId}`).emit('questions-ready', {
    total: totalGenerated,
    breakdown: {
      casual_visitor: totalGenerated / 3,
      informed_viewer: totalGenerated / 3,
      scholar: totalGenerated / 3
    }
  });
  
  console.log(`[Question Gen] 🎉 Complete! Generated ${totalGenerated} questions for project ${projectId}`);
}
```

**3. Database State After Question Generation**

At this point, the database looks like:

```
generatedQuestions table:
┌────┬────────────┬──────────────────────────────────┬─────────────────┬────────────────┬────────┐
│ id │ projectId  │ question                         │ targetAudience  │ status         │ answer │
├────┼────────────┼──────────────────────────────────┼─────────────────┼────────────────┼────────┤
│ 1  │ abc-123    │ What is Impressionism?           │ casual_visitor  │ pending_answer │ NULL   │
│ 2  │ abc-123    │ Why did Monet paint water lilies?│ casual_visitor  │ pending_answer │ NULL   │
│ 3  │ abc-123    │ How did Impressionists use light?│ informed_viewer │ pending_answer │ NULL   │
│ 4  │ abc-123    │ Analyze Monet's chromatic theory │ scholar         │ pending_answer │ NULL   │
└────┴────────────┴──────────────────────────────────┴─────────────────┴────────────────┴────────┘
```

**Key Point:** At this stage, **NO ANSWERS EXIST YET**. All questions have status "pending_answer" and the answer column is NULL.

---

## Answer Generation Workflow

### Phase 2: Generate Answers for All Questions

This happens **separately** from question generation and can be triggered in multiple ways:

#### Trigger Points

**A. Automatic After Question Generation**
```typescript
// After questions are generated, auto-trigger answer generation
if (projectSettings.autoGenerateAnswers === true) {
  await queueJob('generate-answers-batch', {
    projectId: project.id,
    questionIds: allGeneratedQuestionIds
  });
}
```

**B. Manual Trigger from UI**
Curator clicks "Generate Answers" button in Step 3 (Content Programming)

**C. Incremental (After Document Upload)**
When new documents are uploaded and generate new questions, answers are generated for just those new questions

#### Answer Generation Process

**1. Job Initialization**
```typescript
async function generateAnswersBatch(jobData) {
  const { projectId, questionIds } = jobData;
  
  // Fetch all questions without answers
  const questions = await db.select()
    .from(generatedQuestions)
    .where(
      and(
        eq(generatedQuestions.projectId, projectId),
        eq(generatedQuestions.status, 'pending_answer')
      )
    );
  
  console.log(`[Answer Gen] Starting answer generation for ${questions.length} questions`);
  
  // Group questions by audience for better prompting
  const questionsByAudience = {
    casual_visitor: questions.filter(q => q.targetAudience === 'casual_visitor'),
    informed_viewer: questions.filter(q => q.targetAudience === 'informed_viewer'),
    scholar: questions.filter(q => q.targetAudience === 'scholar')
  };
  
  // Process each audience separately
  for (const [audience, audienceQuestions] of Object.entries(questionsByAudience)) {
    console.log(`[Answer Gen] Processing ${audienceQuestions.length} ${audience} questions`);
    
    // Process in smaller batches to avoid token limits
    const batchSize = 10; // 10 questions at a time
    
    for (let i = 0; i < audienceQuestions.length; i += batchSize) {
      const batch = audienceQuestions.slice(i, i + batchSize);
      
      // Generate answers for this batch
      const answers = await generateAnswersForBatch(batch, audience);
      
      // Save answers to database
      for (const answer of answers) {
        await db.update(generatedQuestions)
          .set({
            answer: answer.text,
            status: 'answered',
            confidence: answer.confidence,
            answeredAt: new Date()
          })
          .where(eq(generatedQuestions.id, answer.questionId));
      }
      
      // Update progress
      const progress = Math.round((i + batch.length) / audienceQuestions.length * 100);
      io.to(`project-${projectId}`).emit('answer-generation-progress', {
        audience,
        progress,
        completed: i + batch.length,
        total: audienceQuestions.length
      });
      
      // Wait 2 seconds between batches to avoid rate limiting
      await sleep(2000);
    }
  }
  
  // All answers generated
  await db.update(projects)
    .set({
      answerGenerationStatus: 'completed',
      answerGeneratedAt: new Date()
    })
    .where(eq(projects.id, projectId));
  
  io.to(`project-${projectId}`).emit('answers-complete', {
    total: questions.length
  });
}
```

**2. Batch Answer Generation (OpenAI Call)**
```typescript
async function generateAnswersForBatch(questions, audience) {
  const audienceName = {
    'casual_visitor': 'Casual Visitor',
    'informed_viewer': 'Informed Viewer',
    'scholar': 'Scholar'
  }[audience];
  
  const audienceDescription = {
    'casual_visitor': 'general museum visitor with basic interest, prefers simple explanations and engaging narratives',
    'informed_viewer': 'art enthusiast with some background knowledge, interested in deeper insights and connections',
    'scholar': 'academic researcher or art professional, expects detailed analysis and scholarly context'
  }[audience];
  
  const prompt = `Generate detailed answers for the following ${questions.length} questions for a ${audienceName} audience.

**AUDIENCE DESCRIPTION:**
${audienceName} - ${audienceDescription}

**REQUIREMENTS:**
1. Each answer must be 150-180 words (strict requirement for video generation)
2. Tone and complexity appropriate for ${audienceName}
3. Factually accurate and well-researched
4. Engaging and conversational
5. Use proper JSON escaping

**QUESTIONS:**
${questions.map((q, i) => `${i+1}. ${q.question}`).join('\n')}

Return as valid JSON:
{
  "answers": [
    {"id": "${questions[0].id}", "answer": "..."},
    {"id": "${questions[1].id}", "answer": "..."},
    ...
  ]
}`;

  const response = await openai.chat.completions.create({
    model: "gpt-4o", // Using GPT-4o for higher quality answers
    messages: [
      {
        role: "system",
        content: `You are an expert museum educator creating answers for a ${audienceName} audience.`
      },
      {
        role: "user",
        content: prompt
      }
    ],
    response_format: { type: "json_object" },
    max_completion_tokens: questions.length * 250 // ~200 words per answer
  });
  
  const result = JSON.parse(response.choices[0].message.content);
  
  // Validate word counts
  const answers = result.answers.map((a, index) => {
    const wordCount = a.answer.split(/\s+/).length;
    
    if (wordCount < 140 || wordCount > 190) {
      console.warn(`⚠️ Answer ${index + 1} has ${wordCount} words (expected 150-180)`);
    }
    
    return {
      questionId: a.id,
      text: a.answer,
      confidence: wordCount >= 140 && wordCount <= 190 ? 'high' : 'medium',
      wordCount
    };
  });
  
  return answers;
}
```

**3. Database State After Answer Generation**

```
generatedQuestions table:
┌────┬────────────┬──────────────────────────────────┬─────────────────┬──────────┬────────────────────────────────────────────────────┐
│ id │ projectId  │ question                         │ targetAudience  │ status   │ answer                                             │
├────┼────────────┼──────────────────────────────────┼─────────────────┼──────────┼────────────────────────────────────────────────────┤
│ 1  │ abc-123    │ What is Impressionism?           │ casual_visitor  │ answered │ Impressionism was a 19th-century art movement...  │
│ 2  │ abc-123    │ Why did Monet paint water lilies?│ casual_visitor  │ answered │ Monet's water lily series was created in...       │
│ 3  │ abc-123    │ How did Impressionists use light?│ informed_viewer │ answered │ Impressionist painters revolutionized the use...  │
│ 4  │ abc-123    │ Analyze Monet's chromatic theory │ scholar         │ answered │ Monet's approach to color theory was grounded...  │
└────┴────────────┴──────────────────────────────────┴─────────────────┴──────────┴────────────────────────────────────────────────────┘
```

**Critical Timing:**
- Answer generation takes 5-7 minutes for 75 questions
- Curator can continue working while this happens in background
- Real-time progress updates via WebSocket
- Curator can review/edit answers after generation completes

---

## Interview Tab Initialization

### How the First Question Appears in Interview Tab

This is one of the most important nuances in the system: **What does the curator see when they first open the Interview tab?**

#### Scenario A: Questions Already Generated (Common Path)

**Timeline:**
1. Curator creates project (Monday 10:00 AM)
2. Question generation starts in background (Monday 10:00 AM)
3. Question generation completes (Monday 10:03 AM) - **75 questions now in database**
4. Curator uploads documents (Monday 10:05 AM)
5. Curator clicks on "Interview" tab (Monday 10:10 AM)

**What Curator Sees:**

```typescript
// Frontend fetches questions when Interview tab loads
const response = await fetch(`/api/projects/${projectId}/questions?limit=1&status=pending_answer`);
const firstQuestion = response.data[0];

if (firstQuestion) {
  // Show the FIRST generated question as the interview starter
  displayInterviewQuestion({
    question: firstQuestion.question,
    targetAudience: firstQuestion.targetAudience,
    questionId: firstQuestion.id
  });
}
```

**Interview Tab UI:**
```
┌────────────────────────────────────────────────────┐
│ 🎤 AI Interview in Progress                       │
│                                                    │
│  🤖 AI Interviewer                                │
│  ┌─────────────────────────────────────────────┐ │
│  │ What is Impressionism?                      │ │
│  │                                             │ │
│  │ This question is for Casual Visitors       │ │
│  └─────────────────────────────────────────────┘ │
│                                                    │
│  Your answer:                                      │
│  ┌─────────────────────────────────────────────┐ │
│  │ Type your response here...                  │ │
│  │                                             │ │
│  │                                             │ │
│  └─────────────────────────────────────────────┘ │
│                                                    │
│  💡 Tip: Be specific and detailed. The AI will   │
│     generate follow-up questions based on your    │
│     responses.                                     │
│                                                    │
│  [🎙️ Voice Input]              [Submit Answer →] │
│                                                    │
│  Progress: 0/75 questions answered                │
└────────────────────────────────────────────────────┘
```

**Key Insight:** The first question shown is NOT randomly generated on the spot. It's the **first question from the batch that was generated when the project was created**.

#### Scenario B: No Questions Generated Yet (Edge Case)

**Timeline:**
1. Curator creates project (Monday 10:00 AM)
2. Question generation starts but **fails** or curator navigates away
3. Curator opens Interview tab before questions finish (Monday 10:01 AM)

**What Curator Sees:**

```
┌────────────────────────────────────────────────────┐
│ 🎤 AI Interview                                   │
│                                                    │
│        ⏳                                          │
│    Preparing Interview Questions...               │
│                                                    │
│    We're analyzing your project to create         │
│    personalized interview questions.              │
│                                                    │
│    Estimated time: 2-3 minutes                    │
│                                                    │
│    [████████████░░░░] 75% (56/75 questions)       │
│                                                    │
│    You can continue uploading content while       │
│    we finish generating questions.                │
└────────────────────────────────────────────────────┘
```

Once questions are ready:
```typescript
// WebSocket notification
socket.on('questions-ready', (data) => {
  // Refresh interview tab to show first question
  loadFirstInterviewQuestion();
});
```

#### Interview Answer Submission Flow

**1. Curator Types/Speaks Answer**
```typescript
// Curator submits answer
const answerData = {
  questionId: currentQuestion.id,
  answer: curatorAnswer,
  method: 'typed', // or 'voice'
  duration: 120 // seconds spent answering
};

await fetch(`/api/projects/${projectId}/interview/answer`, {
  method: 'POST',
  body: JSON.stringify(answerData)
});
```

**2. Backend Processes Answer**
```typescript
app.post('/api/projects/:projectId/interview/answer', async (req, res) => {
  const { questionId, answer } = req.body;
  
  // Save curator's answer to the question
  await db.update(generatedQuestions)
    .set({
      curatorAnswer: answer,
      answeredByInterviewAt: new Date(),
      status: 'answered_by_interview'
    })
    .where(eq(generatedQuestions.id, questionId));
  
  // Generate embedding for this Q&A pair
  const embedding = await generateEmbedding(`Q: ${question.question}\nA: ${answer}`);
  
  // Store in vector search
  await vectorSearch.upsert({
    id: questionId,
    vector: embedding,
    metadata: {
      projectId,
      questionId,
      content: answer,
      type: 'interview_qa'
    }
  });
  
  // Get next unanswered question
  const nextQuestion = await db.select()
    .from(generatedQuestions)
    .where(
      and(
        eq(generatedQuestions.projectId, projectId),
        eq(generatedQuestions.status, 'pending_answer')
      )
    )
    .orderBy(generatedQuestions.displayOrder)
    .limit(1);
  
  res.json({
    success: true,
    nextQuestion: nextQuestion[0] || null,
    progress: {
      answered: totalAnswered,
      remaining: totalQuestions - totalAnswered
    }
  });
});
```

**3. Next Question Appears**
```
┌────────────────────────────────────────────────────┐
│ 🎤 AI Interview in Progress                       │
│                                                    │
│  ✅ Previous Answer Saved                         │
│                                                    │
│  🤖 AI Interviewer                                │
│  ┌─────────────────────────────────────────────┐ │
│  │ Why did Monet paint water lilies?           │ │
│  │                                             │ │
│  │ This question is for Casual Visitors       │ │
│  └─────────────────────────────────────────────┘ │
│                                                    │
│  Your answer:                                      │
│  ┌─────────────────────────────────────────────┐ │
│  │ Type your response here...                  │ │
│  └─────────────────────────────────────────────┘ │
│                                                    │
│  [🎙️ Voice Input]              [Submit Answer →] │
│                                                    │
│  Progress: 1/75 questions answered                │
└────────────────────────────────────────────────────┘
```

---

## Document Upload & Background Processing Pipeline

### Complete Pipeline from Upload to Searchable Content

This is the **most complex workflow** in the system because it involves multiple asynchronous stages.

#### Stage 1: File Upload (Synchronous)

**Frontend Upload:**
```typescript
// User drags file or clicks browse
const fileInput = document.getElementById('file-upload');
fileInput.addEventListener('change', async (e) => {
  const file = e.target.files[0];
  
  // Validate file client-side
  const maxSize = 50 * 1024 * 1024; // 50MB
  if (file.size > maxSize) {
    showError('File too large. Maximum size is 50MB.');
    return;
  }
  
  const allowedTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain', 'image/jpeg', 'image/png'];
  if (!allowedTypes.includes(file.type)) {
    showError('Unsupported file type.');
    return;
  }
  
  // Create FormData
  const formData = new FormData();
  formData.append('document', file);
  formData.append('originalName', file.name);
  
  // Show upload progress
  showUploadProgress(file.name, 0);
  
  // Upload with progress tracking
  const response = await fetch(`/api/projects/${projectId}/documents`, {
    method: 'POST',
    body: formData,
    onUploadProgress: (progressEvent) => {
      const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
      updateUploadProgress(file.name, percentCompleted);
    }
  });
  
  const result = await response.json();
  
  if (result.success) {
    showUploadComplete(file.name, result.documentId);
    
    // Subscribe to processing updates via WebSocket
    socket.on(`document-${result.documentId}-processing`, (status) => {
      updateProcessingStatus(file.name, status);
    });
  }
});
```

**Backend Upload Endpoint:**
```typescript
app.post('/api/projects/:projectId/documents', 
  requireAuth, 
  upload.single('document'), // multer middleware
  async (req, res) => {
    const { projectId } = req.params;
    const file = req.file;
    
    if (!file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    
    // Validate file
    const validation = validateFile(file.originalname, file.size);
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }
    
    // Create document record immediately
    const document = await db.insert(documents).values({
      projectId,
      filename: file.filename,
      originalName: file.originalname,
      fileType: path.extname(file.originalname).slice(1).toLowerCase(),
      fileSize: file.size,
      uploadedAt: new Date(),
      status: 'uploaded', // Not processed yet
      processed: false
    }).returning();
    
    // Respond immediately to user
    res.json({
      success: true,
      documentId: document.id,
      message: 'Upload successful. Processing started...'
    });
    
    // Queue background processing job
    // This is NON-BLOCKING - API returns before processing starts
    setImmediate(async () => {
      await processDocumentPipeline(document.id, file.path);
    });
  }
);
```

**Critical Point:** The API responds **immediately** with status 200 and document ID. The actual processing (text extraction, chunking, embedding) happens **after** the response is sent.

#### Stage 2: Text Extraction (Background, Async)

```typescript
async function processDocumentPipeline(documentId, filePath) {
  try {
    // Update status
    await updateDocumentStatus(documentId, 'extracting');
    emitProgress(documentId, 'extracting', 10);
    
    // Step 1: Extract text from file
    const fileType = path.extname(filePath).slice(1).toLowerCase();
    let extractedText = '';
    
    switch (fileType) {
      case 'pdf':
        extractedText = await extractPdfText(filePath);
        break;
      case 'docx':
        extractedText = await extractDocxText(filePath);
        break;
      case 'txt':
        extractedText = await fs.readFile(filePath, 'utf-8');
        break;
      case 'jpg':
      case 'jpeg':
      case 'png':
        extractedText = await extractImageText(filePath); // OCR if enabled
        break;
      default:
        throw new Error(`Unsupported file type: ${fileType}`);
    }
    
    console.log(`[Document ${documentId}] Extracted ${extractedText.length} characters`);
    
    // Update document with extracted content
    await db.update(documents)
      .set({ 
        content: extractedText,
        extractedAt: new Date()
      })
      .where(eq(documents.id, documentId));
    
    emitProgress(documentId, 'extracted', 25);
    
    // Proceed to chunking
    await chunkDocument(documentId, extractedText);
    
  } catch (error) {
    console.error(`[Document ${documentId}] Extraction failed:`, error);
    await updateDocumentStatus(documentId, 'failed', error.message);
    emitProgress(documentId, 'failed', 0);
  }
}
```

**PDF Text Extraction (Special Case):**
```typescript
async function extractPdfText(filePath) {
  try {
    // Load pdf-parse library dynamically
    const pdfParse = await import('pdf-parse');
    
    // Read PDF file
    const buffer = await fs.readFile(filePath);
    
    // Parse PDF
    const data = await pdfParse.default(buffer);
    
    console.log(`PDF parsed: ${data.numpages} pages, ${data.text.length} characters`);
    
    return data.text;
    
  } catch (error) {
    console.error('PDF parsing failed:', error);
    
    // Fallback: return file metadata instead of failing completely
    const stats = await fs.stat(filePath);
    const filename = path.basename(filePath);
    
    return `PDF Document: ${filename} (${Math.round(stats.size / 1024)} KB) - Text extraction failed, but document has been processed.`;
  }
}
```

#### Stage 3: Intelligent Chunking (Background, Async)

```typescript
async function chunkDocument(documentId, text) {
  try {
    await updateDocumentStatus(documentId, 'chunking');
    emitProgress(documentId, 'chunking', 30);
    
    // Get chunking settings from system configuration
    const chunkSettings = await db.select()
      .from(systemSettings)
      .where(eq(systemSettings.key, 'chunking_strategy'));
    
    const strategy = chunkSettings[0]?.value || 'token'; // 'token' or 'llm'
    
    let chunks = [];
    
    if (strategy === 'llm') {
      // Use GPT-4o-mini to intelligently split content
      chunks = await llmBasedChunking(text);
    } else {
      // Use token-based recursive chunking (default)
      chunks = await tokenBasedChunking(text);
    }
    
    console.log(`[Document ${documentId}] Created ${chunks.length} chunks`);
    
    // Update document
    await db.update(documents)
      .set({ 
        chunkCount: chunks.length,
        chunkedAt: new Date()
      })
      .where(eq(documents.id, documentId));
    
    emitProgress(documentId, 'chunked', 50);
    
    // Proceed to embedding generation
    await generateChunkEmbeddings(documentId, chunks);
    
  } catch (error) {
    console.error(`[Document ${documentId}] Chunking failed:`, error);
    await updateDocumentStatus(documentId, 'failed', error.message);
  }
}
```

**Token-Based Recursive Chunking (Default):**
```typescript
async function tokenBasedChunking(text) {
  const chunkSize = 600; // tokens
  const chunkOverlap = 100; // tokens
  
  // Normalize text
  const normalized = text
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  
  // Recursive split with boundary priorities
  return recursiveSplit(normalized, chunkSize, chunkOverlap);
}

function recursiveSplit(text, chunkSize, chunkOverlap, level = 0) {
  const tokenCount = countTokens(text);
  
  // Base case: fits in chunk size
  if (tokenCount <= chunkSize) {
    return text.trim() ? [text.trim()] : [];
  }
  
  // Try splitting by different boundaries (in priority order)
  const separators = [
    { pattern: /\n\n+/g, name: 'paragraph' },  // 1. Paragraphs
    { pattern: /\n/g, name: 'newline' },       // 2. Lines
    { pattern: /([.!?]+\s+)/g, name: 'sentence' }, // 3. Sentences
    { pattern: /([,;:]\s+)/g, name: 'clause' },    // 4. Clauses
    { pattern: /\s+/g, name: 'word' }          // 5. Words
  ];
  
  for (const separator of separators) {
    const parts = text.split(separator.pattern);
    
    if (parts.length > 1) {
      // Successfully split - merge parts into chunks with overlap
      const chunks = mergePartsIntoChunks(parts, chunkSize, chunkOverlap);
      
      if (chunks.length > 0) {
        console.log(`[Chunking L${level}] Split by ${separator.name}: ${chunks.length} chunks`);
        return chunks;
      }
    }
  }
  
  // Fallback: force split by token count
  console.warn(`[Chunking L${level}] Force splitting ${tokenCount} tokens`);
  return forceSplitByTokens(text, chunkSize, chunkOverlap);
}

function mergePartsIntoChunks(parts, chunkSize, chunkOverlap) {
  const chunks = [];
  let currentChunk = '';
  let currentTokens = 0;
  
  for (const part of parts) {
    const partTokens = countTokens(part);
    
    // If part alone exceeds chunk size, recursively split it
    if (partTokens > chunkSize) {
      if (currentChunk.trim()) {
        chunks.push(currentChunk.trim());
      }
      
      const subChunks = recursiveSplit(part, chunkSize, chunkOverlap, 1);
      chunks.push(...subChunks);
      
      currentChunk = '';
      currentTokens = 0;
      continue;
    }
    
    // Check if adding this part would exceed chunk size
    if (currentTokens + partTokens > chunkSize && currentChunk.trim()) {
      // Save current chunk
      chunks.push(currentChunk.trim());
      
      // Create overlap: take last portion of previous chunk
      const overlap = extractOverlap(currentChunk, chunkOverlap);
      currentChunk = overlap + part;
      currentTokens = countTokens(currentChunk);
    } else {
      // Add part to current chunk
      currentChunk += part;
      currentTokens += partTokens;
    }
  }
  
  // Add final chunk
  if (currentChunk.trim()) {
    chunks.push(currentChunk.trim());
  }
  
  return chunks;
}

function extractOverlap(text, overlapTokens) {
  if (overlapTokens === 0) return '';
  
  const words = text.split(/\s+/);
  let overlap = '';
  
  // Build overlap from end of text
  for (let i = words.length - 1; i >= 0; i--) {
    const candidate = words.slice(i).join(' ');
    const candidateTokens = countTokens(candidate);
    
    if (candidateTokens <= overlapTokens) {
      overlap = candidate;
    } else {
      break;
    }
  }
  
  return overlap ? overlap + ' ' : '';
}

function countTokens(text) {
  // Use tiktoken for accurate GPT token counting
  const encoding = encodingForModel('gpt-4');
  const tokens = encoding.encode(text);
  return tokens.length;
}
```

**LLM-Based Semantic Chunking (Advanced):**
```typescript
async function llmBasedChunking(text) {
  console.log('Using LLM-based semantic chunking...');
  
  const prompt = `Analyze this text and split it into semantic chunks that maintain coherent ideas. Each chunk should:
- Represent a complete concept or topic
- Be 400-800 tokens in length
- Have natural boundaries (paragraph breaks, topic shifts)
- Preserve context and meaning

Text to chunk:
${text.substring(0, 8000)} // Limit for GPT context

Return as JSON: {"chunks": ["chunk 1 text", "chunk 2 text", ...]}`;

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: "You are a text chunking expert. Split text into semantically meaningful chunks."
      },
      {
        role: "user",
        content: prompt
      }
    ],
    response_format: { type: "json_object" }
  });
  
  const result = JSON.parse(response.choices[0].message.content);
  
  if (!Array.isArray(result.chunks) || result.chunks.length === 0) {
    console.log('LLM chunking failed, falling back to token-based');
    return tokenBasedChunking(text);
  }
  
  console.log(`LLM chunking created ${result.chunks.length} semantic chunks`);
  return result.chunks.filter(chunk => chunk.length > 50);
}
```

#### Stage 4: Embedding Generation (Background, Batch Processed)

```typescript
async function generateChunkEmbeddings(documentId, chunks) {
  try {
    await updateDocumentStatus(documentId, 'embedding');
    emitProgress(documentId, 'embedding', 60);
    
    // Generate embeddings in batches for efficiency
    const embeddings = await generateEmbeddingBatch(chunks.map(c => c.content));
    
    console.log(`[Document ${documentId}] Generated ${embeddings.length} embeddings`);
    
    // Save chunks with embeddings to database
    for (let i = 0; i < chunks.length; i++) {
      await db.insert(documentChunks).values({
        documentId,
        content: chunks[i].content,
        chunkIndex: i,
        tokenCount: chunks[i].tokenCount,
        embedding: JSON.stringify(embeddings[i]) // Store as JSON array
      });
    }
    
    emitProgress(documentId, 'embedded', 80);
    
    // Update vector search index
    await updateVectorSearchIndex(documentId, chunks, embeddings);
    
  } catch (error) {
    console.error(`[Document ${documentId}] Embedding failed:`, error);
    await updateDocumentStatus(documentId, 'failed', error.message);
  }
}
```

**Batch Embedding with Rate Limiting:**
```typescript
// Embedding queue to batch requests and avoid rate limits
class EmbeddingQueue {
  private queue = [];
  private processing = false;
  private readonly BATCH_SIZE = 10; // Process 10 at a time
  private readonly BATCH_DELAY_MS = 100; // Wait 100ms between batches
  
  async enqueue(text) {
    return new Promise((resolve, reject) => {
      this.queue.push({ text, resolve, reject });
      this.processQueue();
    });
  }
  
  private async processQueue() {
    if (this.processing || this.queue.length === 0) {
      return;
    }
    
    this.processing = true;
    
    try {
      while (this.queue.length > 0) {
        const batch = this.queue.splice(0, this.BATCH_SIZE);
        
        try {
          const texts = batch.map(req => req.text.substring(0, 8000));
          
          // Call OpenAI with batch
          const response = await openai.embeddings.create({
            model: "text-embedding-ada-002",
            input: texts
          });
          
          // Resolve promises with embeddings
          batch.forEach((req, index) => {
            req.resolve(response.data[index].embedding);
          });
          
        } catch (error) {
          // Reject all in batch
          batch.forEach(req => req.reject(error));
        }
        
        // Wait before next batch
        if (this.queue.length > 0) {
          await sleep(this.BATCH_DELAY_MS);
        }
      }
    } finally {
      this.processing = false;
    }
  }
}

const embeddingQueue = new EmbeddingQueue();

async function generateEmbeddingBatch(texts) {
  const promises = texts.map(text => embeddingQueue.enqueue(text));
  return await Promise.all(promises);
}
```

#### Stage 5: Vector Index Update (Background, In-Memory)

```typescript
async function updateVectorSearchIndex(documentId, chunks, embeddings) {
  try {
    await updateDocumentStatus(documentId, 'indexing');
    emitProgress(documentId, 'indexing', 90);
    
    const document = await db.select()
      .from(documents)
      .where(eq(documents.id, documentId))
      .limit(1);
    
    const project = await db.select()
      .from(projects)
      .where(eq(projects.id, document[0].projectId))
      .limit(1);
    
    const museumId = project[0].museumId;
    
    // Update in-memory vector search (V1 approach)
    // OR upsert to Pinecone (V2 approach)
    
    if (USE_PINECONE) {
      // V2: Upsert to Pinecone
      const vectors = chunks.map((chunk, i) => ({
        id: `${documentId}-chunk-${i}`,
        values: embeddings[i],
        metadata: {
          museumId,
          projectId: project[0].id,
          documentId,
          content: chunk.content,
          chunkIndex: i
        }
      }));
      
      await pineconeIndex
        .namespace(`museum-${museumId}`)
        .upsert(vectors);
        
    } else {
      // V1: Update in-memory search
      const allChunks = await db.select()
        .from(documentChunks)
        .where(eq(documentChunks.projectId, project[0].id));
      
      vectorSearchManager.updateChunks(museumId, allChunks);
    }
    
    // Mark document as complete
    await db.update(documents)
      .set({
        processed: true,
        processedAt: new Date(),
        status: 'completed'
      })
      .where(eq(documents.id, documentId));
    
    emitProgress(documentId, 'completed', 100);
    
    console.log(`[Document ${documentId}] ✅ Processing complete!`);
    
  } catch (error) {
    console.error(`[Document ${documentId}] Indexing failed:`, error);
    await updateDocumentStatus(documentId, 'failed', error.message);
  }
}
```

**Total Processing Time:**
- Small PDF (10 pages): ~30 seconds
- Medium PDF (100 pages): ~2-3 minutes
- Large PDF (500 pages): ~10-15 minutes

**User Experience:**
- Upload completes instantly (file saved to disk)
- Progress bar shows: Uploading → Extracting → Chunking → Embedding → Indexing → Complete
- User can upload multiple files simultaneously (processed in parallel)
- User can navigate away and come back (processing continues in background)

---

## Web Crawling Workflow

### Complete Web Crawling Pipeline

Web crawling follows a similar but distinct pipeline from document upload.

#### Stage 1: URL Submission & Validation

**Frontend:**
```typescript
// User enters URL
const url = 'https://example.com/collection/van-gogh-exhibition';

// Validate URL format
if (!isValidUrl(url)) {
  showError('Please enter a valid URL');
  return;
}

// Submit crawl request
const response = await fetch(`/api/projects/${projectId}/crawl`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    url,
    options: {
      followLinks: true,
      maxDepth: 2,
      maxPages: 10,
      extractImages: false
    }
  })
});

const result = await response.json();

if (result.success) {
  // Subscribe to crawl progress
  socket.on(`crawl-${result.crawlId}-progress`, (progress) => {
    updateCrawlProgress(url, progress);
  });
}
```

**Backend Crawl Initialization:**
```typescript
app.post('/api/projects/:projectId/crawl', requireAuth, async (req, res) => {
  const { projectId } = req.params;
  const { url, options } = req.body;
  
  // Create crawl job record
  const crawlJob = await db.insert(crawlJobs).values({
    projectId,
    url,
    status: 'queued',
    options: JSON.stringify(options),
    pagesQueued: 1,
    pagesCrawled: 0,
    createdAt: new Date()
  }).returning();
  
  // Respond immediately
  res.json({
    success: true,
    crawlId: crawlJob.id,
    message: 'Crawl started'
  });
  
  // Start crawling in background
  setImmediate(async () => {
    await crawlWebsite(crawlJob.id, url, options);
  });
});
```

#### Stage 2: Page Crawling (Recursive)

```typescript
async function crawlWebsite(crawlId, startUrl, options) {
  const { followLinks, maxDepth, maxPages } = options;
  
  const visited = new Set();
  const queue = [{ url: startUrl, depth: 0 }];
  let pagesCrawled = 0;
  
  await updateCrawlStatus(crawlId, 'crawling');
  
  while (queue.length > 0 && pagesCrawled < maxPages) {
    const { url, depth } = queue.shift();
    
    // Skip if already visited
    if (visited.has(url)) continue;
    visited.add(url);
    
    try {
      console.log(`[Crawl ${crawlId}] Crawling: ${url} (depth ${depth})`);
      
      // Fetch page
      const response = await fetch(url);
      const html = await response.text();
      
      // Parse HTML
      const dom = new JSDOM(html);
      const document = dom.window.document;
      
      // Extract text content
      const textContent = extractTextFromHtml(document);
      
      // Save page
      const page = await db.insert(crawledPages).values({
        crawlId,
        url,
        title: document.title,
        content: textContent,
        depth,
        status: 'crawled',
        crawledAt: new Date()
      }).returning();
      
      pagesCrawled++;
      
      // Emit progress
      emitCrawlProgress(crawlId, {
        pagesCrawled,
        pagesQueued: queue.length,
        currentUrl: url
      });
      
      // Extract links if followLinks enabled and within depth limit
      if (followLinks && depth < maxDepth) {
        const links = extractLinks(document, startUrl);
        
        for (const link of links) {
          if (!visited.has(link) && isSameDomain(link, startUrl)) {
            queue.push({ url: link, depth: depth + 1 });
          }
        }
      }
      
      // Process page content (chunking + embedding)
      await processPageContent(page.id, textContent);
      
      // Respectful crawling: wait 1 second between requests
      await sleep(1000);
      
    } catch (error) {
      console.error(`[Crawl ${crawlId}] Error crawling ${url}:`, error);
      
      await db.insert(crawledPages).values({
        crawlId,
        url,
        status: 'failed',
        errorMessage: error.message,
        crawledAt: new Date()
      });
    }
  }
  
  // Mark crawl complete
  await db.update(crawlJobs)
    .set({
      status: 'completed',
      pagesCrawled,
      completedAt: new Date()
    })
    .where(eq(crawlJobs.id, crawlId));
  
  emitCrawlProgress(crawlId, {
    status: 'completed',
    pagesCrawled,
    pagesQueued: 0
  });
  
  console.log(`[Crawl ${crawlId}] ✅ Complete! Crawled ${pagesCrawled} pages`);
}
```

**HTML Text Extraction:**
```typescript
function extractTextFromHtml(document) {
  // Remove script and style elements
  const scripts = document.querySelectorAll('script, style');
  scripts.forEach(el => el.remove());
  
  // Extract main content (prioritize semantic tags)
  const mainContent = 
    document.querySelector('main')?.textContent ||
    document.querySelector('article')?.textContent ||
    document.querySelector('.content')?.textContent ||
    document.body.textContent;
  
  // Clean up whitespace
  return mainContent
    .replace(/\s+/g, ' ')
    .trim();
}

function extractLinks(document, baseUrl) {
  const links = [];
  const anchors = document.querySelectorAll('a[href]');
  
  for (const anchor of anchors) {
    const href = anchor.getAttribute('href');
    
    // Convert relative URLs to absolute
    const absoluteUrl = new URL(href, baseUrl).href;
    
    // Filter out non-HTTP(S) links
    if (absoluteUrl.startsWith('http')) {
      links.push(absoluteUrl);
    }
  }
  
  return [...new Set(links)]; // Remove duplicates
}

function isSameDomain(url, baseUrl) {
  const urlObj = new URL(url);
  const baseObj = new URL(baseUrl);
  return urlObj.hostname === baseObj.hostname;
}
```

#### Stage 3: Page Content Processing

```typescript
async function processPageContent(pageId, textContent) {
  try {
    // Same pipeline as document processing:
    // 1. Chunk text
    const chunks = await tokenBasedChunking(textContent);
    
    // 2. Generate embeddings
    const embeddings = await generateEmbeddingBatch(chunks.map(c => c.content));
    
    // 3. Save chunks
    for (let i = 0; i < chunks.length; i++) {
      await db.insert(crawledPageChunks).values({
        pageId,
        content: chunks[i].content,
        chunkIndex: i,
        tokenCount: chunks[i].tokenCount,
        embedding: JSON.stringify(embeddings[i])
      });
    }
    
    // 4. Update vector search index
    const page = await db.select()
      .from(crawledPages)
      .where(eq(crawledPages.id, pageId))
      .limit(1);
    
    const crawlJob = await db.select()
      .from(crawlJobs)
      .where(eq(crawlJobs.id, page[0].crawlId))
      .limit(1);
    
    await updateVectorSearchIndexForPage(
      crawlJob[0].projectId,
      pageId,
      chunks,
      embeddings
    );
    
    // Mark page as processed
    await db.update(crawledPages)
      .set({ processed: true, processedAt: new Date() })
      .where(eq(crawledPages.id, pageId));
    
  } catch (error) {
    console.error(`[Page ${pageId}] Processing failed:`, error);
    await db.update(crawledPages)
      .set({ status: 'processing_failed' })
      .where(eq(crawledPages.id, pageId));
  }
}
```

---

## Vector Embedding & Search Indexing

### How Vector Search Works (V1 In-Memory vs V2 Pinecone)

#### V1 Approach: In-Memory Vector Search

```typescript
class VectorSearchManager {
  private indexes: Map<string, MuseumVectorIndex> = new Map();
  
  // Update chunks for a specific museum
  updateChunks(museumId: string, chunks: DocumentChunk[]) {
    let index = this.indexes.get(museumId);
    
    if (!index) {
      index = new MuseumVectorIndex(museumId);
      this.indexes.set(museumId, index);
    }
    
    // Rebuild index with all chunks
    index.rebuild(chunks);
    
    console.log(`[Vector Search] Updated index for museum ${museumId}: ${chunks.length} chunks`);
  }
  
  // Search within a museum's content
  async search(museumId: string, queryVector: number[], topK: number = 10) {
    const index = this.indexes.get(museumId);
    
    if (!index) {
      return [];
    }
    
    return index.search(queryVector, topK);
  }
}

class MuseumVectorIndex {
  private chunks: Array<{
    id: string;
    content: string;
    embedding: number[];
    documentId: string;
    metadata: any;
  }> = [];
  
  constructor(private museumId: string) {}
  
  rebuild(chunks: DocumentChunk[]) {
    this.chunks = chunks.map(chunk => ({
      id: chunk.id,
      content: chunk.content,
      embedding: JSON.parse(chunk.embedding),
      documentId: chunk.documentId,
      metadata: {
        chunkIndex: chunk.chunkIndex,
        tokenCount: chunk.tokenCount
      }
    }));
  }
  
  search(queryVector: number[], topK: number) {
    // Calculate cosine similarity for each chunk
    const results = this.chunks.map(chunk => ({
      ...chunk,
      similarity: cosineSimilarity(queryVector, chunk.embedding)
    }));
    
    // Sort by similarity (descending)
    results.sort((a, b) => b.similarity - a.similarity);
    
    // Return top K
    return results.slice(0, topK);
  }
}

function cosineSimilarity(a: number[], b: number[]): number {
  const dotProduct = a.reduce((sum, val, i) => sum + val * b[i], 0);
  const magnitudeA = Math.sqrt(a.reduce((sum, val) => sum + val * val, 0));
  const magnitudeB = Math.sqrt(b.reduce((sum, val) => sum + val * val, 0));
  return dotProduct / (magnitudeA * magnitudeB);
}
```

**Limitations of V1 Approach:**
- **O(n) search complexity**: Every query compares against ALL chunks
- **Memory intensive**: All embeddings loaded in RAM
- **Single-instance only**: Doesn't scale horizontally
- **Slow at scale**: 50K+ chunks = 500ms+ per query
- **No persistence**: Data lost if process restarts

#### V2 Approach: Pinecone Vector Database

```typescript
import { Pinecone } from '@pinecone-database/pinecone';

const pinecone = new Pinecone({
  apiKey: process.env.PINECONE_API_KEY
});

const index = pinecone.index('museummind-prod');

// Upsert vectors to Pinecone (during document processing)
async function upsertToPinecone(museumId, projectId, documentId, chunks, embeddings) {
  const namespace = index.namespace(`museum-${museumId}`);
  
  const vectors = chunks.map((chunk, i) => ({
    id: `${documentId}-chunk-${i}`,
    values: embeddings[i],
    metadata: {
      museumId,
      projectId,
      documentId,
      content: chunk.content,
      chunkIndex: i,
      tokenCount: chunk.tokenCount
    }
  }));
  
  // Batch upsert (Pinecone handles 100 vectors per request)
  const batchSize = 100;
  for (let i = 0; i < vectors.length; i += batchSize) {
    const batch = vectors.slice(i, i + batchSize);
    await namespace.upsert(batch);
  }
  
  console.log(`[Pinecone] Upserted ${vectors.length} vectors for museum ${museumId}`);
}

// Search in Pinecone
async function searchPinecone(museumId, projectId, queryVector, topK = 10) {
  const namespace = index.namespace(`museum-${museumId}`);
  
  const results = await namespace.query({
    vector: queryVector,
    topK,
    filter: {
      projectId: { $eq: projectId } // Filter to specific project
    },
    includeMetadata: true
  });
  
  return results.matches.map(match => ({
    id: match.id,
    content: match.metadata.content,
    similarity: match.score,
    documentId: match.metadata.documentId,
    chunkIndex: match.metadata.chunkIndex
  }));
}
```

**Benefits of V2 Approach:**
- **Logarithmic search**: ~100ms for billions of vectors
- **Managed infrastructure**: Auto-scaling, replication, backups
- **Horizontal scaling**: Multiple application instances can share index
- **Persistent**: Data survives restarts
- **Advanced filtering**: Metadata-based filtering (projectId, documentId, etc.)

---

## Module Configuration & Code Generation

### How Code Generation Works (Dynamic Template System)

When a curator configures a module (Slideshow, PWA, or MP4), the system **dynamically generates** embed codes, URLs, and API documentation **on-the-fly** based on the project's configuration.

#### Example: Slideshow Direct Link Generation

**Frontend Request:**
```typescript
// User clicks "Copy Link" in Slideshow configuration
const response = await fetch(`/api/projects/${projectId}/modules/slideshow/generate-link`);
const result = await response.json();

// Returns: https://museummind.app/m/moma/van-gogh-exhibition
copyToClipboard(result.link);
```

**Backend Generation:**
```typescript
app.get('/api/projects/:projectId/modules/slideshow/generate-link', async (req, res) => {
  const { projectId } = req.params;
  
  const project = await db.select()
    .from(projects)
    .where(eq(projects.id, projectId))
    .limit(1);
  
  const museum = await db.select()
    .from(museums)
    .where(eq(museums.id, project[0].museumId))
    .limit(1);
  
  // Generate public URL
  const museumSlug = museum[0].slug; // e.g., 'moma'
  const projectSlug = slugify(project[0].name); // e.g., 'van-gogh-exhibition'
  
  const link = `https://${museumSlug}.${BASE_DOMAIN}/slideshow/${projectSlug}`;
  // or: https://museummind.app/m/${museumSlug}/${projectSlug}
  
  res.json({ link });
});
```

#### Example: Iframe Embed Code Generation

**Backend Generation:**
```typescript
app.get('/api/projects/:projectId/modules/slideshow/generate-embed', async (req, res) => {
  const { projectId } = req.params;
  const { width = 800, height = 600, responsive = false } = req.query;
  
  const project = await db.select()
    .from(projects)
    .where(eq(projects.id, projectId))
    .limit(1);
  
  const museum = await db.select()
    .from(museums)
    .where(eq(museums.id, project[0].museumId))
    .limit(1);
  
  const museumSlug = museum[0].slug;
  const projectSlug = slugify(project[0].name);
  
  const embedUrl = `https://${museumSlug}.${BASE_DOMAIN}/embed/${projectSlug}`;
  
  let embedCode;
  
  if (responsive) {
    embedCode = `<div style="position: relative; padding-bottom: 75%; height: 0; overflow: hidden;">
  <iframe 
    src="${embedUrl}"
    style="position: absolute; top: 0; left: 0; width: 100%; height: 100%;"
    frameborder="0"
    allowfullscreen>
  </iframe>
</div>`;
  } else {
    embedCode = `<iframe 
  src="${embedUrl}"
  width="${width}"
  height="${height}"
  frameborder="0"
  allowfullscreen>
</iframe>`;
  }
  
  res.json({ embedCode, embedUrl });
});
```

#### Example: JavaScript Widget Code

**Backend Generation:**
```typescript
app.get('/api/projects/:projectId/modules/slideshow/generate-widget', async (req, res) => {
  const { projectId } = req.params;
  const { position = 'bottom-right', trigger = 'button', buttonText = 'Ask about this exhibition' } = req.query;
  
  const project = await db.select()
    .from(projects)
    .where(eq(projects.id, projectId))
    .limit(1);
  
  const widgetCode = `<!-- MuseumMind Widget -->
<script>
  (function() {
    window.MuseumMindConfig = {
      projectId: '${projectId}',
      position: '${position}',
      trigger: '${trigger}',
      buttonText: '${buttonText}'
    };
    var script = document.createElement('script');
    script.src = 'https://cdn.museummind.app/widget.js';
    script.async = true;
    document.body.appendChild(script);
  })();
</script>`;

  res.json({ widgetCode });
});
```

#### Example: REST API Documentation

**Backend Generation:**
```typescript
app.get('/api/projects/:projectId/modules/slideshow/api-docs', async (req, res) => {
  const { projectId } = req.params;
  
  const project = await db.select()
    .from(projects)
    .where(eq(projects.id, projectId))
    .limit(1);
  
  const museum = await db.select()
    .from(museums)
    .where(eq(museums.id, project[0].museumId))
    .limit(1);
  
  const apiDocs = {
    baseUrl: `https://api.museummind.app/v1`,
    endpoints: [
      {
        method: 'GET',
        path: `/projects/${projectId}/questions`,
        description: 'Get all questions for this project',
        parameters: [
          { name: 'limit', type: 'integer', default: 50 },
          { name: 'offset', type: 'integer', default: 0 },
          { name: 'audience', type: 'string', enum: ['casual_visitor', 'informed_viewer', 'scholar'] }
        ],
        example: `curl -H "Authorization: Bearer YOUR_API_KEY" \\
     https://api.museummind.app/v1/projects/${projectId}/questions?limit=10`
      },
      {
        method: 'POST',
        path: `/projects/${projectId}/query`,
        description: 'Ask a question and get an AI-generated answer',
        body: {
          question: 'string (required)',
          audience: 'string (optional)'
        },
        example: `curl -X POST \\
     -H "Authorization: Bearer YOUR_API_KEY" \\
     -H "Content-Type: application/json" \\
     -d '{"question": "What influenced Van Gogh?"}' \\
     https://api.museummind.app/v1/projects/${projectId}/query`
      }
    ]
  };
  
  res.json(apiDocs);
});
```

---

## HeyGen Video Generation Pipeline

### Bulk MP4 Generation with Parallel Processing

This is the most complex workflow in V2 because it involves:
1. Parallel API calls to HeyGen
2. Progress tracking for multiple concurrent jobs
3. YouTube upload integration
4. Cost estimation and optimization

#### Step 1: User Initiates Batch Generation

**Frontend:**
```typescript
// User selects questions and clicks "Generate Videos"
const selectedQuestions = [/* array of question IDs */];
const avatarConfig = {
  avatarId: 'heygen-avatar-123',
  voiceId: 'voice-456',
  emotion: 'friendly',
  quality: 'high' // 720p
};

const videoConfig = {
  aspectRatio: '16:9',
  transitionStyle: 'fade'
};

const response = await fetch(`/api/projects/${projectId}/videos/generate-batch`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    questionIds: selectedQuestions,
    avatarConfig,
    videoConfig,
    uploadToYoutube: true,
    youtubePlaylistId: 'PLxxx'
  })
});

const result = await response.json();

// Subscribe to batch progress
socket.on(`video-batch-${result.batchId}-progress`, (progress) => {
  updateBatchProgress(progress);
});
```

**Backend Batch Job Creation:**
```typescript
app.post('/api/projects/:projectId/videos/generate-batch', requireAuth, async (req, res) => {
  const { projectId } = req.params;
  const { questionIds, avatarConfig, videoConfig, uploadToYoutube, youtubePlaylistId } = req.body;
  
  // Fetch questions
  const questions = await db.select()
    .from(generatedQuestions)
    .where(
      and(
        eq(generatedQuestions.projectId, projectId),
        inArray(generatedQuestions.id, questionIds)
      )
    );
  
  // Estimate cost
  const avgDuration = 60; // seconds per video (based on 150-180 word answers)
  const costPerMinute = 0.50; // HeyGen pricing
  const totalCost = questions.length * (avgDuration / 60) * costPerMinute;
  
  // Create batch job
  const batch = await db.insert(videoGenerationBatches).values({
    projectId,
    totalVideos: questions.length,
    estimatedCost: totalCost,
    estimatedDuration: questions.length * 2, // 2 minutes per video (including processing)
    status: 'queued',
    avatarConfig: JSON.stringify(avatarConfig),
    videoConfig: JSON.stringify(videoConfig),
    uploadToYoutube,
    youtubePlaylistId
  }).returning();
  
  // Create individual video jobs
  for (const question of questions) {
    await db.insert(videoGenerationJobs).values({
      batchId: batch.id,
      projectId,
      questionId: question.id,
      status: 'pending',
      avatarProfileId: avatarConfig.avatarId
    });
  }
  
  res.json({
    batchId: batch.id,
    totalVideos: questions.length,
    estimatedCost: totalCost,
    estimatedDuration: batch.estimatedDuration
  });
  
  // Start batch processing in background
  setImmediate(async () => {
    await processBatchVideoGeneration(batch.id);
  });
});
```

#### Step 2: Parallel Video Generation

```typescript
async function processBatchVideoGeneration(batchId) {
  const batch = await db.select()
    .from(videoGenerationBatches)
    .where(eq(videoGenerationBatches.id, batchId))
    .limit(1);
  
  const jobs = await db.select()
    .from(videoGenerationJobs)
    .where(eq(videoGenerationJobs.batchId, batchId));
  
  const avatarConfig = JSON.parse(batch[0].avatarConfig);
  const videoConfig = JSON.parse(batch[0].videoConfig);
  
  // Update batch status
  await db.update(videoGenerationBatches)
    .set({ status: 'processing', startedAt: new Date() })
    .where(eq(videoGenerationBatches.id, batchId));
  
  console.log(`[Video Batch ${batchId}] Starting generation of ${jobs.length} videos`);
  
  // Process videos in parallel (limit to 5 concurrent to avoid HeyGen rate limits)
  const concurrencyLimit = 5;
  const results = await processInBatches(
    jobs,
    concurrencyLimit,
    async (job) => await generateSingleVideo(job, avatarConfig, videoConfig, batchId)
  );
  
  // Count successes and failures
  const succeeded = results.filter(r => r.success).length;
  const failed = results.filter(r => !r.success).length;
  
  console.log(`[Video Batch ${batchId}] Complete: ${succeeded} succeeded, ${failed} failed`);
  
  // Update batch status
  await db.update(videoGenerationBatches)
    .set({
      status: succeeded === jobs.length ? 'completed' : 'partially_completed',
      completedAt: new Date(),
      successCount: succeeded,
      failureCount: failed
    })
    .where(eq(videoGenerationBatches.id, batchId));
  
  // Upload to YouTube if requested
  if (batch[0].uploadToYoutube) {
    await uploadBatchToYouTube(batchId, batch[0].youtubePlaylistId);
  }
  
  // Emit completion event
  io.to(`project-${batch[0].projectId}`).emit(`video-batch-${batchId}-complete`, {
    succeeded,
    failed,
    total: jobs.length
  });
}

async function processInBatches(items, concurrency, processFn) {
  const results = [];
  
  for (let i = 0; i < items.length; i += concurrency) {
    const batch = items.slice(i, i + concurrency);
    const batchResults = await Promise.allSettled(batch.map(processFn));
    results.push(...batchResults.map(r => 
      r.status === 'fulfilled' ? r.value : { success: false, error: r.reason }
    ));
  }
  
  return results;
}
```

#### Step 3: Single Video Generation (HeyGen API)

```typescript
async function generateSingleVideo(job, avatarConfig, videoConfig, batchId) {
  try {
    // Fetch question and answer
    const question = await db.select()
      .from(generatedQuestions)
      .where(eq(generatedQuestions.id, job.questionId))
      .limit(1);
    
    if (!question[0].answer) {
      throw new Error('Question has no answer');
    }
    
    // Update job status
    await db.update(videoGenerationJobs)
      .set({ status: 'generating', startedAt: new Date() })
      .where(eq(videoGenerationJobs.id, job.id));
    
    // Emit progress
    emitBatchProgress(batchId, { jobId: job.id, status: 'generating' });
    
    // Call HeyGen API
    const heygenResponse = await fetch('https://api.heygen.com/v1/video.generate', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.HEYGEN_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        video_inputs: [{
          character: {
            type: 'avatar',
            avatar_id: avatarConfig.avatarId,
            avatar_style: 'normal'
          },
          voice: {
            type: 'text',
            input_text: question[0].answer,
            voice_id: avatarConfig.voiceId,
            speed: 1.0
          },
          background: {
            type: 'color',
            value: '#f3f4f6'
          }
        }],
        dimension: videoConfig.aspectRatio === '16:9' ? { width: 1280, height: 720 } : { width: 720, height: 1280 },
        aspect_ratio: videoConfig.aspectRatio,
        test: false
      })
    });
    
    const heygenResult = await heygenResponse.json();
    
    if (!heygenResult.data.video_id) {
      throw new Error('HeyGen API did not return video_id');
    }
    
    const videoId = heygenResult.data.video_id;
    
    console.log(`[Video ${job.id}] HeyGen video created: ${videoId}`);
    
    // Poll for video completion
    const videoUrl = await pollForVideoCompletion(videoId);
    
    // Calculate cost
    const duration = heygenResult.data.duration || 60; // seconds
    const cost = (duration / 60) * 0.50; // $0.50 per minute
    
    // Update job with success
    await db.update(videoGenerationJobs)
      .set({
        status: 'completed',
        heygenVideoId: videoId,
        videoUrl,
        videoDuration: duration,
        heygenCost: cost,
        completedAt: new Date()
      })
      .where(eq(videoGenerationJobs.id, job.id));
    
    // Emit progress
    emitBatchProgress(batchId, { jobId: job.id, status: 'completed', videoUrl });
    
    console.log(`[Video ${job.id}] ✅ Complete: ${videoUrl}`);
    
    return { success: true, videoUrl, cost };
    
  } catch (error) {
    console.error(`[Video ${job.id}] ❌ Failed:`, error);
    
    // Update job with failure
    await db.update(videoGenerationJobs)
      .set({
        status: 'failed',
        errorMessage: error.message,
        completedAt: new Date()
      })
      .where(eq(videoGenerationJobs.id, job.id));
    
    // Emit progress
    emitBatchProgress(batchId, { jobId: job.id, status: 'failed', error: error.message });
    
    return { success: false, error: error.message };
  }
}

async function pollForVideoCompletion(videoId, maxAttempts = 60) {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const response = await fetch(`https://api.heygen.com/v1/video.status?video_id=${videoId}`, {
      headers: {
        'Authorization': `Bearer ${process.env.HEYGEN_API_KEY}`
      }
    });
    
    const result = await response.json();
    
    if (result.data.status === 'completed') {
      return result.data.video_url;
    } else if (result.data.status === 'failed') {
      throw new Error('HeyGen video generation failed');
    }
    
    // Wait 5 seconds before next poll
    await sleep(5000);
  }
  
  throw new Error('Video generation timeout (5 minutes)');
}
```

#### Step 4: YouTube Upload

```typescript
async function uploadBatchToYouTube(batchId, playlistId) {
  const jobs = await db.select()
    .from(videoGenerationJobs)
    .where(
      and(
        eq(videoGenerationJobs.batchId, batchId),
        eq(videoGenerationJobs.status, 'completed')
      )
    );
  
  console.log(`[YouTube] Uploading ${jobs.length} videos to playlist ${playlistId}`);
  
  for (const job of jobs) {
    try {
      const question = await db.select()
        .from(generatedQuestions)
        .where(eq(generatedQuestions.id, job.questionId))
        .limit(1);
      
      // Download video from HeyGen
      const videoBuffer = await downloadVideo(job.videoUrl);
      
      // Upload to YouTube
      const youtubeResponse = await youtube.videos.insert({
        part: ['snippet', 'status'],
        requestBody: {
          snippet: {
            title: question[0].question,
            description: question[0].answer,
            categoryId: '27', // Education
            tags: ['museum', 'art', 'education']
          },
          status: {
            privacyStatus: 'unlisted'
          }
        },
        media: {
          body: videoBuffer
        }
      });
      
      const youtubeVideoId = youtubeResponse.data.id;
      const youtubeUrl = `https://www.youtube.com/watch?v=${youtubeVideoId}`;
      
      // Add to playlist
      await youtube.playlistItems.insert({
        part: ['snippet'],
        requestBody: {
          snippet: {
            playlistId,
            resourceId: {
              kind: 'youtube#video',
              videoId: youtubeVideoId
            }
          }
        }
      });
      
      // Update job
      await db.update(videoGenerationJobs)
        .set({
          youtubeVideoId,
          youtubeUrl,
          uploadedToYoutube: true
        })
        .where(eq(videoGenerationJobs.id, job.id));
      
      console.log(`[YouTube] ✅ Uploaded: ${youtubeUrl}`);
      
    } catch (error) {
      console.error(`[YouTube] Failed to upload job ${job.id}:`, error);
    }
  }
}
```

---

## Real-Time Progress Updates via WebSocket

### How Progress Tracking Works

All long-running background jobs emit real-time progress updates via Socket.io WebSocket connections.

#### Server-Side Progress Emission

```typescript
// WebSocket setup
import { Server } from 'socket.io';

const io = new Server(httpServer, {
  cors: {
    origin: process.env.FRONTEND_URL,
    credentials: true
  }
});

// Authentication middleware for WebSocket
io.use(async (socket, next) => {
  const token = socket.handshake.auth.token;
  
  if (!token) {
    return next(new Error('Authentication required'));
  }
  
  try {
    const user = await verifyToken(token);
    socket.data.user = user;
    next();
  } catch (error) {
    next(new Error('Invalid token'));
  }
});

// Connection handler
io.on('connection', (socket) => {
  console.log(`User ${socket.data.user.id} connected`);
  
  // Subscribe to project updates
  socket.on('subscribe-project', (projectId) => {
    socket.join(`project-${projectId}`);
    console.log(`User subscribed to project-${projectId}`);
  });
  
  socket.on('disconnect', () => {
    console.log(`User ${socket.data.user.id} disconnected`);
  });
});

// Helper function to emit progress
function emitProgress(entityType, entityId, eventName, data) {
  io.to(`${entityType}-${entityId}`).emit(eventName, data);
}

// Usage examples:

// Document processing progress
emitProgress('document', documentId, 'processing-progress', {
  stage: 'chunking',
  progress: 50,
  message: 'Splitting document into chunks...'
});

// Question generation progress
emitProgress('project', projectId, 'question-generation-progress', {
  current: 2,
  total: 3,
  audience: 'informed_viewer',
  completed: 25,
  message: 'Generating informed viewer questions (25/25)...'
});

// Video batch progress
emitProgress('project', projectId, `video-batch-${batchId}-progress`, {
  completed: 18,
  total: 42,
  current: {
    jobId: 'job-123',
    question: 'What influenced Van Gogh?',
    status: 'generating'
  }
});
```

#### Client-Side Progress Subscription

```typescript
import { io } from 'socket.io-client';

// Connect to WebSocket server
const socket = io('https://api.museummind.app', {
  auth: {
    token: localStorage.getItem('auth_token')
  }
});

// Subscribe to project updates
const projectId = 'abc-123';
socket.emit('subscribe-project', projectId);

// Listen for document processing updates
socket.on('processing-progress', (data) => {
  console.log(`Document processing: ${data.stage} - ${data.progress}%`);
  updateProgressBar(data.stage, data.progress);
});

// Listen for question generation updates
socket.on('question-generation-progress', (data) => {
  console.log(`Generating ${data.audience} questions: ${data.completed} complete`);
  updateQuestionProgress(data);
});

// Listen for video batch updates
socket.on(`video-batch-${batchId}-progress`, (data) => {
  console.log(`Video generation: ${data.completed}/${data.total}`);
  updateVideoBatchProgress(data);
});

// Listen for completion events
socket.on('questions-ready', (data) => {
  console.log(`✅ ${data.total} questions generated!`);
  showSuccessNotification('Questions ready for review');
  refreshQuestionsList();
});

socket.on(`video-batch-${batchId}-complete`, (data) => {
  console.log(`✅ Video batch complete: ${data.succeeded} succeeded, ${data.failed} failed`);
  showSuccessNotification(`${data.succeeded} videos ready`);
  refreshVideosList();
});
```

---

## Summary of Critical Process Flows

### 1. Project Creation → Question Generation
- **Trigger**: Curator clicks "Create Project"
- **Process**: Captures project type (artist/theme/etc.) → Constructs custom prompt → Queues background job → Generates 75 questions (25 per audience) in ~2-3 minutes
- **State**: Questions have status "pending_answer", no answers yet
- **User Experience**: Proceeds to Step 2 immediately, questions appear when ready

### 2. Document Upload → Embedding Generation
- **Trigger**: Curator uploads PDF/DOCX/TXT
- **Process**: File saved → Returns 200 immediately → Background: Extract text → Chunk (token-based recursive) → Generate embeddings (batch) → Update vector index
- **Duration**: 30 seconds to 15 minutes depending on file size
- **User Experience**: Upload completes instantly, processing happens in background with real-time progress updates

### 3. Question Display → Answer Generation
- **Trigger**: Curator navigates to Step 3 OR clicks "Generate Answers"
- **Process**: Questions already exist → Batch answer generation (10 questions at a time) → 150-180 word answers → Update status to "answered"
- **Duration**: 5-7 minutes for 75 questions
- **User Experience**: Can continue working, answers populate progressively

### 4. Interview Tab Initialization
- **What Curator Sees**: FIRST question from the batch generated during project creation (NOT randomly generated on-the-spot)
- **Fallback**: If questions not ready yet, shows loading state with progress
- **Answer Submission**: Saves curator answer → Generates embedding → Gets next unanswered question → Repeats

### 5. Video Batch Generation
- **Trigger**: Curator selects questions and clicks "Generate Videos"
- **Process**: Creates batch job → Processes 5 videos in parallel → Polls HeyGen for completion → Optional YouTube upload
- **Duration**: ~2 minutes per video (42 videos = ~80 minutes with parallelization)
- **User Experience**: Real-time progress showing current video being generated, videos appear as they complete

---

## Step 1: Create Project - Complete UX Flow

### Overview
Step 1 is the entry point to the entire project creation wizard. It captures essential project metadata, determines the project type (which drives custom prompt generation), and initiates background question generation before the curator moves to Step 2.

### Page Load Sequence

**1. Initial Page Render**
```typescript
// Frontend loads Step 1
async function loadStep1() {
  // Check if user has permission to create projects
  const permissions = await checkUserPermissions();
  
  if (!permissions.canCreateProjects) {
    showError('You do not have permission to create projects.');
    redirectTo('/dashboard');
    return;
  }
  
  // Render empty form
  renderProjectCreationForm({
    projectTypes: [
      { value: 'exhibition-artist', label: 'Exhibition - Artist' },
      { value: 'exhibition-multi-artist', label: 'Exhibition - Multi Artist and/or School' },
      { value: 'exhibition-theme', label: 'Exhibition - Theme' },
      { value: 'collection-artist', label: 'Collection - Artist' },
      { value: 'collection-multi-artist', label: 'Collection - Multi Artist and/or School' },
      { value: 'collection-theme', label: 'Collection - Theme' },
      { value: 'conservation', label: 'Conservation' }
    ],
    targetAudiences: ['General Public', 'Students (K-12)', 'University Students', 'Researchers', 'Art Enthusiasts'],
    languages: ['English', 'Spanish', 'French', 'German', 'Italian']
  });
  
  // Set focus on project name field
  document.getElementById('project-name').focus();
}
```

### Form Interaction: Project Type Selection

**User Action**: Curator clicks on "Project Type" dropdown

**System Response:**
```typescript
// Dropdown opens with 7 options
showProjectTypeDropdown([
  'Exhibition - Artist',
  'Exhibition - Multi Artist and/or School',
  'Exhibition - Theme',
  'Collection - Artist',
  'Collection - Multi Artist and/or School',
  'Collection - Theme',
  'Conservation'
]);
```

**User Action**: Curator selects "Exhibition - Artist"

**System Response:**
```typescript
function onProjectTypeChange(selectedType) {
  // Hide all dynamic fields
  hideAllDynamicFields();
  
  // Show relevant fields based on selection
  switch (selectedType) {
    case 'exhibition-artist':
    case 'collection-artist':
      showField('artistName', {
        label: 'Artist Name',
        placeholder: 'e.g., Vincent van Gogh',
        required: true,
        maxLength: 200
      });
      break;
      
    case 'exhibition-multi-artist':
    case 'collection-multi-artist':
      showField('artistNames', {
        label: 'Artist Names',
        placeholder: 'e.g., Claude Monet, Pierre-Auguste Renoir (separate with commas)',
        required: true,
        helperText: 'Enter at least 2 artist names'
      });
      showField('schoolName', {
        label: 'School or Movement (Optional)',
        placeholder: 'e.g., Impressionism',
        required: false
      });
      break;
      
    case 'exhibition-theme':
    case 'collection-theme':
      showField('themeName', {
        label: 'Theme Name',
        placeholder: 'e.g., Women in Renaissance Art',
        required: true,
        maxLength: 200
      });
      break;
      
    case 'conservation':
      showField('artworkName', {
        label: 'Artwork or Collection Name',
        placeholder: 'e.g., The Starry Night Restoration',
        required: true,
        maxLength: 200
      });
      break;
  }
  
  // Re-validate form
  validateForm();
}
```

### Form Validation (Real-Time)

**Field: Project Name**
```typescript
const projectNameInput = document.getElementById('project-name');

projectNameInput.addEventListener('blur', async (e) => {
  const value = e.target.value.trim();
  
  // Validation 1: Required field
  if (!value) {
    showFieldError('project-name', 'Project name is required');
    return;
  }
  
  // Validation 2: Length check
  if (value.length > 200) {
    showFieldError('project-name', 'Project name must be 200 characters or less');
    return;
  }
  
  // Validation 3: Uniqueness check (async)
  const exists = await checkProjectNameExists(value);
  if (exists) {
    showFieldError('project-name', 'A project with this name already exists');
    return;
  }
  
  // Valid
  clearFieldError('project-name');
  showFieldSuccess('project-name');
});
```

**Field: Artist Names (Multi-Artist)**
```typescript
const artistNamesInput = document.getElementById('artist-names');

artistNamesInput.addEventListener('blur', (e) => {
  const value = e.target.value.trim();
  
  if (!value) {
    showFieldError('artist-names', 'Please enter at least 2 artist names');
    return;
  }
  
  // Split by comma
  const artists = value.split(',').map(name => name.trim()).filter(name => name);
  
  if (artists.length < 2) {
    showFieldError('artist-names', 'Please enter at least 2 artist names separated by commas');
    return;
  }
  
  // Valid
  clearFieldError('artist-names');
  showFieldSuccess('artist-names');
  
  // Show preview
  showArtistPreview(artists);
});

function showArtistPreview(artists) {
  const previewEl = document.getElementById('artist-preview');
  previewEl.innerHTML = `
    <div class="artist-preview">
      <strong>Artists (${artists.length}):</strong>
      <ul>
        ${artists.map(name => `<li>${name}</li>`).join('')}
      </ul>
    </div>
  `;
}
```

### Form Submission Flow

**User Action**: Curator clicks "Create Project" button

**Frontend Validation:**
```typescript
async function handleCreateProjectSubmit(e) {
  e.preventDefault();
  
  // Disable button to prevent double-submit
  const submitButton = e.target.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  submitButton.textContent = 'Creating...';
  
  // Gather form data
  const formData = {
    name: document.getElementById('project-name').value.trim(),
    description: document.getElementById('project-description').value.trim(),
    type: document.getElementById('project-type').value,
    targetAudience: document.getElementById('target-audience').value,
    language: document.getElementById('language').value,
    
    // Dynamic fields based on project type
    artistName: document.getElementById('artist-name')?.value?.trim(),
    artistNames: document.getElementById('artist-names')?.value?.trim(),
    schoolName: document.getElementById('school-name')?.value?.trim(),
    themeName: document.getElementById('theme-name')?.value?.trim(),
    artworkName: document.getElementById('artwork-name')?.value?.trim(),
    
    // Optional fields
    startDate: document.getElementById('start-date')?.value,
    endDate: document.getElementById('end-date')?.value,
    owner: document.getElementById('owner')?.value?.trim(),
    heroImage: uploadedHeroImage?.id
  };
  
  // Client-side validation
  const errors = validateProjectData(formData);
  if (errors.length > 0) {
    // Show errors
    errors.forEach(error => {
      showFieldError(error.field, error.message);
    });
    
    // Re-enable button
    submitButton.disabled = false;
    submitButton.textContent = 'Create Project';
    return;
  }
  
  try {
    // Submit to backend
    const response = await fetch('/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData)
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to create project');
    }
    
    const result = await response.json();
    
    // Success!
    showSuccessNotification('Project created successfully!');
    
    // Subscribe to question generation progress
    socket.emit('subscribe-project', result.projectId);
    socket.on('question-generation-progress', (progress) => {
      showGenerationProgress(progress);
    });
    
    // Navigate to Step 2 immediately (don't wait for questions)
    navigateToStep2(result.projectId);
    
  } catch (error) {
    console.error('Failed to create project:', error);
    showError(error.message);
    
    // Re-enable button
    submitButton.disabled = false;
    submitButton.textContent = 'Create Project';
  }
}

function validateProjectData(data) {
  const errors = [];
  
  // Required: Project name
  if (!data.name) {
    errors.push({ field: 'project-name', message: 'Project name is required' });
  }
  
  // Required: Project type
  if (!data.type) {
    errors.push({ field: 'project-type', message: 'Please select a project type' });
  }
  
  // Type-specific validation
  if (data.type === 'exhibition-artist' || data.type === 'collection-artist') {
    if (!data.artistName) {
      errors.push({ field: 'artist-name', message: 'Artist name is required' });
    }
  }
  
  if (data.type === 'exhibition-multi-artist' || data.type === 'collection-multi-artist') {
    if (!data.artistNames) {
      errors.push({ field: 'artist-names', message: 'At least 2 artist names are required' });
    } else {
      const artists = data.artistNames.split(',').map(n => n.trim()).filter(n => n);
      if (artists.length < 2) {
        errors.push({ field: 'artist-names', message: 'Please enter at least 2 artist names' });
      }
    }
  }
  
  if (data.type === 'exhibition-theme' || data.type === 'collection-theme') {
    if (!data.themeName) {
      errors.push({ field: 'theme-name', message: 'Theme name is required' });
    }
  }
  
  if (data.type === 'conservation') {
    if (!data.artworkName) {
      errors.push({ field: 'artwork-name', message: 'Artwork or collection name is required' });
    }
  }
  
  // Date validation
  if (data.startDate && data.endDate) {
    if (new Date(data.endDate) < new Date(data.startDate)) {
      errors.push({ field: 'end-date', message: 'End date must be after start date' });
    }
  }
  
  return errors;
}
```

**Backend Processing:**
```typescript
app.post('/api/projects', requireAuth, async (req, res) => {
  try {
    const ctx = getTenantContext(req);
    const userId = req.user.id;
    
    // Validate request body with Zod
    const projectData = insertProjectSchema.parse(req.body);
    
    // Check for duplicate name (museum-scoped)
    const existing = await db.select()
      .from(projects)
      .where(
        and(
          eq(projects.museumId, ctx.museumId),
          eq(projects.name, projectData.name)
        )
      )
      .limit(1);
    
    if (existing.length > 0) {
      return res.status(400).json({ error: 'A project with this name already exists' });
    }
    
    // Create project record
    const project = await db.insert(projects).values({
      ...projectData,
      museumId: ctx.museumId,
      createdBy: userId,
      status: 'draft',
      questionGenerationStatus: 'queued',
      createdAt: new Date()
    }).returning();
    
    // Construct custom prompt based on project type
    const customPrompt = constructCustomPrompt(project[0]);
    
    // Queue question generation job (non-blocking)
    await queueJob('generate-questions-batch', {
      projectId: project[0].id,
      projectType: project[0].type,
      artistName: project[0].artistName,
      artistNames: project[0].artistNames,
      schoolName: project[0].schoolName,
      themeName: project[0].themeName,
      artworkName: project[0].artworkName,
      customPrompt,
      audiences: ['casual_visitor', 'informed_viewer', 'scholar'],
      questionsPerAudience: 25
    });
    
    // Respond immediately (don't wait for question generation)
    res.json({
      success: true,
      projectId: project[0].id,
      message: 'Project created successfully. Generating questions in background...'
    });
    
  } catch (error) {
    console.error('Project creation error:', error);
    
    if (error instanceof ZodError) {
      return res.status(400).json({ error: 'Invalid project data', details: error.errors });
    }
    
    res.status(500).json({ error: 'Failed to create project' });
  }
});
```

### Transition to Step 2

**Frontend Navigation:**
```typescript
function navigateToStep2(projectId) {
  // Update wizard progress indicator
  updateWizardProgress(2); // Step 2 of 5
  
  // Save project ID to session
  sessionStorage.setItem('currentProjectId', projectId);
  
  // Show Step 2 UI
  hideStep(1);
  showStep(2);
  
  // Load Step 2 content (tabs: Documents, Web Pages, Interview)
  loadStep2Content(projectId);
  
  // Show notification about background question generation
  showInfoNotification('Your questions are being generated in the background. You can continue uploading content.');
}
```

### Background: Question Generation Status Updates

**WebSocket Event Stream:**
```typescript
// Curator sees these notifications while working on Step 2
socket.on('question-generation-progress', (data) => {
  // data: { current: 1, total: 3, audience: 'casual_visitor', completed: 25 }
  
  showProgressNotification(`Generating questions: ${data.audience} (${data.current}/${data.total})`);
  
  // Update progress bar in header
  updateQuestionGenerationProgress(data.current / data.total * 100);
});

socket.on('questions-ready', (data) => {
  // data: { total: 75, breakdown: { casual_visitor: 25, informed_viewer: 25, scholar: 25 } }
  
  hideProgressNotification();
  showSuccessNotification(`✅ ${data.total} questions generated! You can now review them in Step 3.`);
  
  // Enable "Interview" tab (may have been disabled while generating)
  enableInterviewTab();
});

socket.on('question-generation-error', (data) => {
  // data: { audience: 'scholar', error: 'API timeout' }
  
  showError(`Failed to generate ${data.audience} questions: ${data.error}`);
  
  // Offer retry
  showRetryButton('Retry Question Generation', async () => {
    await retryQuestionGeneration(projectId, data.audience);
  });
});
```

### Edge Cases & Error Handling

**Case 1: User Navigates Away Mid-Creation**
```typescript
window.addEventListener('beforeunload', (e) => {
  const formData = getFormData();
  
  if (hasUnsavedChanges(formData)) {
    // Warn user
    e.preventDefault();
    e.returnValue = 'You have unsaved changes. Are you sure you want to leave?';
  }
});

// Auto-save draft every 30 seconds
setInterval(() => {
  const formData = getFormData();
  if (hasUnsavedChanges(formData)) {
    saveDraft(formData);
  }
}, 30000);
```

**Case 2: Network Error During Submission**
```typescript
async function handleSubmitWithRetry(formData, maxRetries = 3) {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await submitProject(formData);
    } catch (error) {
      if (attempt === maxRetries) {
        // Final attempt failed
        showError('Failed to create project after 3 attempts. Please try again later.');
        throw error;
      }
      
      // Retry with exponential backoff
      const backoffMs = Math.pow(2, attempt) * 1000;
      showWarning(`Connection error. Retrying in ${backoffMs / 1000} seconds... (Attempt ${attempt}/${maxRetries})`);
      await sleep(backoffMs);
    }
  }
}
```

**Case 3: Hero Image Upload Fails**
```typescript
async function uploadHeroImage(file) {
  try {
    const formData = new FormData();
    formData.append('image', file);
    
    const response = await fetch('/api/upload/hero-image', {
      method: 'POST',
      body: formData
    });
    
    if (!response.ok) {
      throw new Error('Upload failed');
    }
    
    const result = await response.json();
    return result.imageId;
    
  } catch (error) {
    console.error('Hero image upload failed:', error);
    showWarning('Hero image upload failed. You can continue without it or try again.');
    
    return null; // Project can still be created without hero image
  }
}
```

---

## Step 2: Content Upload & Interview - Complete UX Flow

### Overview
Step 2 is where curators provide the content that will power their AI project. It has **3 tabs**: Documents, Web Pages, and Interview. Each tab handles content differently, but all contribute to the project's knowledge base.

### Page Load & Tab Structure

**Initial Load:**
```typescript
async function loadStep2(projectId) {
  // Fetch project data
  const project = await fetchProject(projectId);
  
  // Render 3-tab interface
  renderTabNavigation([
    { id: 'documents', label: '📄 Documents', badge: project.documentCount || 0 },
    { id: 'web-pages', label: '🌐 Web Pages', badge: project.crawledPageCount || 0 },
    { id: 'interview', label: '🎤 Interview', badge: project.interviewQACount || 0 }
  ]);
  
  // Load first tab by default (Documents)
  loadDocumentsTab(projectId);
  
  // Check if questions are ready for interview
  if (project.questionGenerationStatus === 'completed') {
    enableInterviewTab();
  } else {
    disableInterviewTab('Questions are being generated...');
  }
}
```

### Tab 1: Documents - Complete Flow

#### Upload Initiation

**User Action**: Curator drags PDF file onto drop zone

**System Response:**
```typescript
const dropZone = document.getElementById('file-drop-zone');

dropZone.addEventListener('dragover', (e) => {
  e.preventDefault();
  dropZone.classList.add('drag-over'); // Visual highlight
});

dropZone.addEventListener('dragleave', (e) => {
  e.preventDefault();
  dropZone.classList.remove('drag-over');
});

dropZone.addEventListener('drop', async (e) => {
  e.preventDefault();
  dropZone.classList.remove('drag-over');
  
  const files = Array.from(e.dataTransfer.files);
  
  // Validate files
  const validFiles = files.filter(file => {
    const valid = validateFileForUpload(file);
    if (!valid.success) {
      showError(`${file.name}: ${valid.error}`);
    }
    return valid.success;
  });
  
  // Upload all valid files
  for (const file of validFiles) {
    await uploadDocument(file);
  }
});

function validateFileForUpload(file) {
  // Check file type
  const allowedTypes = [
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain',
    'image/jpeg',
    'image/png'
  ];
  
  if (!allowedTypes.includes(file.type)) {
    return { success: false, error: 'Unsupported file type. Please upload PDF, DOCX, TXT, or images.' };
  }
  
  // Check file size (50MB limit)
  const maxSize = 50 * 1024 * 1024;
  if (file.size > maxSize) {
    return { success: false, error: `File too large. Maximum size is 50MB. (${Math.round(file.size / 1024 / 1024)}MB)` };
  }
  
  return { success: true };
}
```

#### Upload Progress Display

**Upload Queue UI:**
```typescript
async function uploadDocument(file) {
  // Create upload item in UI
  const uploadId = nanoid();
  createUploadItem(uploadId, {
    filename: file.name,
    size: formatFileSize(file.size),
    status: 'uploading',
    progress: 0
  });
  
  try {
    // Create FormData
    const formData = new FormData();
    formData.append('document', file);
    formData.append('originalName', file.name);
    
    // Upload with progress tracking
    const xhr = new XMLHttpRequest();
    
    xhr.upload.addEventListener('progress', (e) => {
      if (e.lengthComputable) {
        const percentComplete = Math.round((e.loaded / e.total) * 100);
        updateUploadProgress(uploadId, percentComplete);
      }
    });
    
    xhr.addEventListener('load', async () => {
      if (xhr.status === 200) {
        const result = JSON.parse(xhr.responseText);
        
        // Upload complete - now processing starts
        updateUploadStatus(uploadId, 'processing', {
          message: 'Extracting text...',
          documentId: result.documentId
        });
        
        // Subscribe to processing progress
        subscribeToDocumentProcessing(result.documentId, uploadId);
        
      } else {
        throw new Error('Upload failed');
      }
    });
    
    xhr.addEventListener('error', () => {
      throw new Error('Network error during upload');
    });
    
    xhr.open('POST', `/api/projects/${projectId}/documents`);
    xhr.send(formData);
    
  } catch (error) {
    console.error('Upload failed:', error);
    updateUploadStatus(uploadId, 'failed', {
      message: error.message,
      retryable: true
    });
  }
}

function createUploadItem(uploadId, data) {
  const uploadList = document.getElementById('upload-queue');
  
  const item = document.createElement('div');
  item.id = `upload-${uploadId}`;
  item.className = 'upload-item';
  item.innerHTML = `
    <div class="upload-header">
      <span class="filename">📄 ${data.filename}</span>
      <span class="file-size">${data.size}</span>
    </div>
    <div class="upload-progress">
      <div class="progress-bar">
        <div class="progress-fill" style="width: ${data.progress}%"></div>
      </div>
      <span class="progress-text">${data.progress}% - Uploading...</span>
    </div>
    <div class="upload-actions">
      <button class="cancel-btn" onclick="cancelUpload('${uploadId}')">Cancel</button>
    </div>
  `;
  
  uploadList.appendChild(item);
}

function updateUploadProgress(uploadId, progress) {
  const item = document.getElementById(`upload-${uploadId}`);
  if (!item) return;
  
  const progressFill = item.querySelector('.progress-fill');
  const progressText = item.querySelector('.progress-text');
  
  progressFill.style.width = `${progress}%`;
  progressText.textContent = `${progress}% - Uploading...`;
}

function updateUploadStatus(uploadId, status, data) {
  const item = document.getElementById(`upload-${uploadId}`);
  if (!item) return;
  
  const progressText = item.querySelector('.progress-text');
  const actions = item.querySelector('.upload-actions');
  
  switch (status) {
    case 'processing':
      progressText.textContent = `Processing - ${data.message}`;
      actions.innerHTML = ''; // Remove cancel button
      break;
      
    case 'completed':
      item.classList.add('upload-success');
      progressText.innerHTML = `✅ Ready - ${data.tokenCount} tokens`;
      actions.innerHTML = `
        <button onclick="viewDocument('${data.documentId}')">View</button>
        <button onclick="deleteDocument('${data.documentId}')">Delete</button>
      `;
      
      // Move to main documents list
      setTimeout(() => {
        item.remove();
        addToDocumentsList(data);
      }, 2000);
      break;
      
    case 'failed':
      item.classList.add('upload-error');
      progressText.innerHTML = `❌ Failed - ${data.message}`;
      
      if (data.retryable) {
        actions.innerHTML = `
          <button onclick="retryUpload('${uploadId}')">Retry</button>
          <button onclick="removeUpload('${uploadId}')">Remove</button>
        `;
      } else {
        actions.innerHTML = `<button onclick="removeUpload('${uploadId}')">Remove</button>`;
      }
      break;
  }
}
```

#### Background Processing Progress

**WebSocket Subscription:**
```typescript
function subscribeToDocumentProcessing(documentId, uploadId) {
  socket.on(`document-${documentId}-processing`, (data) => {
    // data: { stage: 'extracting' | 'chunking' | 'embedding' | 'indexing' | 'completed', progress: 0-100, message: '...' }
    
    const item = document.getElementById(`upload-${uploadId}`);
    if (!item) return;
    
    const progressFill = item.querySelector('.progress-fill');
    const progressText = item.querySelector('.progress-text');
    
    // Update progress bar
    progressFill.style.width = `${data.progress}%`;
    
    // Update status message based on stage
    const stageMessages = {
      'extracting': '📄 Extracting text...',
      'chunking': '✂️ Splitting into chunks...',
      'embedding': '🔢 Generating embeddings...',
      'indexing': '🔍 Updating search index...',
      'completed': '✅ Processing complete!'
    };
    
    progressText.textContent = stageMessages[data.stage] || data.message;
    
    // Handle completion
    if (data.stage === 'completed') {
      updateUploadStatus(uploadId, 'completed', {
        documentId,
        tokenCount: data.tokenCount,
        chunkCount: data.chunkCount
      });
      
      // Unsubscribe
      socket.off(`document-${documentId}-processing`);
      
      // Show success notification
      showSuccessNotification(`${data.filename} processed successfully!`);
      
      // Update content summary
      refreshContentSummary();
    }
  });
  
  socket.on(`document-${documentId}-error`, (error) => {
    updateUploadStatus(uploadId, 'failed', {
      message: error.message,
      retryable: error.retryable
    });
    
    socket.off(`document-${documentId}-processing`);
    socket.off(`document-${documentId}-error`);
  });
}
```

#### Documents List View

**After Upload Complete:**
```typescript
function addToDocumentsList(document) {
  const documentsList = document.getElementById('documents-list');
  
  // If empty state visible, hide it
  const emptyState = document.getElementById('documents-empty-state');
  if (emptyState) {
    emptyState.style.display = 'none';
  }
  
  // Create table row
  const row = document.createElement('tr');
  row.id = `document-row-${document.id}`;
  row.innerHTML = `
    <td>
      <input type="checkbox" class="document-checkbox" data-document-id="${document.id}">
    </td>
    <td>
      <div class="document-info">
        <span class="document-icon">${getFileIcon(document.fileType)}</span>
        <span class="document-name">${document.originalName}</span>
      </div>
    </td>
    <td>${document.fileType.toUpperCase()}</td>
    <td>${formatFileSize(document.fileSize)}</td>
    <td>
      <span class="status-badge status-ready">✅ Ready</span>
    </td>
    <td>${formatNumber(document.tokenCount)} tokens</td>
    <td>${formatDate(document.uploadedAt)}</td>
    <td>
      <div class="actions">
        <button onclick="viewDocument('${document.id}')" title="View content">👁️</button>
        <button onclick="downloadDocument('${document.id}')" title="Download">⬇️</button>
        <button onclick="deleteDocument('${document.id}')" title="Delete">🗑️</button>
      </div>
    </td>
  `;
  
  documentsList.appendChild(row);
  
  // Update document count badge
  updateTabBadge('documents', documentsList.children.length);
}

function getFileIcon(fileType) {
  const icons = {
    'pdf': '📕',
    'docx': '📘',
    'txt': '📄',
    'jpg': '🖼️',
    'jpeg': '🖼️',
    'png': '🖼️'
  };
  return icons[fileType] || '📄';
}
```

#### Bulk Actions

**User Action**: Curator selects multiple documents and clicks "Delete"

**System Response:**
```typescript
// Checkbox selection
document.addEventListener('change', (e) => {
  if (e.target.classList.contains('document-checkbox')) {
    updateBulkActionsBar();
  }
});

function updateBulkActionsBar() {
  const checkboxes = document.querySelectorAll('.document-checkbox:checked');
  const count = checkboxes.length;
  
  const bulkActionsBar = document.getElementById('bulk-actions-bar');
  
  if (count > 0) {
    bulkActionsBar.style.display = 'flex';
    bulkActionsBar.innerHTML = `
      <span class="selected-count">${count} document${count > 1 ? 's' : ''} selected</span>
      <button onclick="bulkDeleteDocuments()">Delete</button>
      <button onclick="bulkDownloadDocuments()">Download ZIP</button>
      <button onclick="clearSelection()">Clear Selection</button>
    `;
  } else {
    bulkActionsBar.style.display = 'none';
  }
}

async function bulkDeleteDocuments() {
  const checkboxes = document.querySelectorAll('.document-checkbox:checked');
  const documentIds = Array.from(checkboxes).map(cb => cb.dataset.documentId);
  
  // Confirm deletion
  const confirmed = await showConfirmDialog({
    title: 'Delete Documents',
    message: `Are you sure you want to delete ${documentIds.length} document(s)? This cannot be undone.`,
    confirmText: 'Delete',
    cancelText: 'Cancel',
    destructive: true
  });
  
  if (!confirmed) return;
  
  // Show progress
  showProgressNotification(`Deleting ${documentIds.length} documents...`);
  
  try {
    const response = await fetch(`/api/projects/${projectId}/documents/bulk-delete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ documentIds })
    });
    
    if (!response.ok) {
      throw new Error('Bulk delete failed');
    }
    
    // Remove from UI
    documentIds.forEach(id => {
      const row = document.getElementById(`document-row-${id}`);
      if (row) row.remove();
    });
    
    hideProgressNotification();
    showSuccessNotification(`Deleted ${documentIds.length} documents`);
    
    // Update count
    updateTabBadge('documents', document.querySelectorAll('#documents-list tr').length);
    
    // Refresh content summary
    refreshContentSummary();
    
  } catch (error) {
    hideProgressNotification();
    showError('Failed to delete documents: ' + error.message);
  }
}
```

### Tab 2: Web Pages - Complete Flow

#### URL Submission

**User Action**: Curator enters URL and clicks "Add"

**System Response:**
```typescript
async function handleAddUrl(e) {
  e.preventDefault();
  
  const urlInput = document.getElementById('url-input');
  const url = urlInput.value.trim();
  
  // Validate URL
  if (!isValidUrl(url)) {
    showFieldError('url-input', 'Please enter a valid URL (e.g., https://example.com)');
    return;
  }
  
  // Get crawl options
  const options = {
    followLinks: document.getElementById('follow-links').checked,
    maxDepth: parseInt(document.getElementById('max-depth').value),
    maxPages: parseInt(document.getElementById('max-pages').value),
    extractImages: document.getElementById('extract-images').checked
  };
  
  // Clear input
  urlInput.value = '';
  clearFieldError('url-input');
  
  // Start crawl
  await startWebCrawl(url, options);
}

async function startWebCrawl(url, options) {
  try {
    // Submit crawl request
    const response = await fetch(`/api/projects/${projectId}/crawl`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url, options })
    });
    
    if (!response.ok) {
      throw new Error('Failed to start crawl');
    }
    
    const result = await response.json();
    
    // Add to crawl queue UI
    addToCrawlQueue(result.crawlId, url, options);
    
    // Subscribe to progress
    socket.on(`crawl-${result.crawlId}-progress`, (progress) => {
      updateCrawlProgress(result.crawlId, progress);
    });
    
    socket.on(`crawl-${result.crawlId}-complete`, (data) => {
      markCrawlComplete(result.crawlId, data);
      socket.off(`crawl-${result.crawlId}-progress`);
      socket.off(`crawl-${result.crawlId}-complete`);
    });
    
  } catch (error) {
    showError('Failed to start crawl: ' + error.message);
  }
}
```

#### Crawl Progress Display

**Real-Time Progress UI:**
```typescript
function addToCrawlQueue(crawlId, url, options) {
  const crawlList = document.getElementById('crawl-list');
  
  const item = document.createElement('div');
  item.id = `crawl-${crawlId}`;
  item.className = 'crawl-item crawling';
  item.innerHTML = `
    <div class="crawl-header">
      <span class="crawl-url">🌐 ${url}</span>
      <span class="crawl-status">Crawling...</span>
    </div>
    <div class="crawl-info">
      <span>Max depth: ${options.maxDepth}</span>
      <span>Max pages: ${options.maxPages}</span>
      ${options.followLinks ? '<span>✓ Following links</span>' : ''}
    </span>
    <div class="crawl-progress">
      <div class="progress-text">
        <span id="crawl-${crawlId}-current">Initializing...</span>
      </div>
      <div class="progress-stats">
        <span id="crawl-${crawlId}-stats">0 pages crawled</span>
      </div>
    </div>
    <div class="crawl-actions">
      <button onclick="cancelCrawl('${crawlId}')">Cancel</button>
    </div>
  `;
  
  crawlList.prepend(item);
}

function updateCrawlProgress(crawlId, progress) {
  // progress: { pagesCrawled: 3, pagesQueued: 7, currentUrl: '...', status: 'crawling' }
  
  const currentEl = document.getElementById(`crawl-${crawlId}-current`);
  const statsEl = document.getElementById(`crawl-${crawlId}-stats`);
  
  if (currentEl) {
    currentEl.textContent = `Crawling: ${truncateUrl(progress.currentUrl, 60)}`;
  }
  
  if (statsEl) {
    statsEl.textContent = `${progress.pagesCrawled} page(s) crawled, ${progress.pagesQueued} in queue`;
  }
}

function markCrawlComplete(crawlId, data) {
  // data: { status: 'completed', pagesCrawled: 10, successCount: 9, failureCount: 1 }
  
  const item = document.getElementById(`crawl-${crawlId}`);
  if (!item) return;
  
  item.classList.remove('crawling');
  item.classList.add('completed');
  
  const statusEl = item.querySelector('.crawl-status');
  statusEl.textContent = '✅ Complete';
  
  const currentEl = item.querySelector(`#crawl-${crawlId}-current`);
  currentEl.textContent = `Completed: ${data.successCount} pages successfully crawled`;
  
  if (data.failureCount > 0) {
    currentEl.textContent += `, ${data.failureCount} failed`;
  }
  
  const actionsEl = item.querySelector('.crawl-actions');
  actionsEl.innerHTML = `
    <button onclick="viewCrawledPages('${crawlId}')">View Pages</button>
    <button onclick="deleteCrawl('${crawlId}')">Delete</button>
  `;
  
  // Show success notification
  showSuccessNotification(`Crawl complete! ${data.successCount} pages added to knowledge base.`);
  
  // Refresh content summary
  refreshContentSummary();
  
  // Update tab badge
  updateTabBadge('web-pages', data.successCount);
}
```

#### Crawled Pages List

**View Crawled Pages:**
```typescript
async function viewCrawledPages(crawlId) {
  // Fetch pages from this crawl
  const response = await fetch(`/api/projects/${projectId}/crawl/${crawlId}/pages`);
  const pages = await response.json();
  
  // Show modal with table
  showModal({
    title: 'Crawled Pages',
    content: `
      <table class="pages-table">
        <thead>
          <tr>
            <th>Page Title</th>
            <th>URL</th>
            <th>Word Count</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          ${pages.map(page => `
            <tr>
              <td>${escapeHtml(page.title || 'Untitled')}</td>
              <td><a href="${page.url}" target="_blank">${truncateUrl(page.url, 40)}</a></td>
              <td>${formatNumber(page.wordCount)}</td>
              <td>
                ${page.processed ? 
                  '<span class="status-ready">✅ Processed</span>' : 
                  '<span class="status-processing">⏳ Processing...</span>'
                }
              </td>
              <td>
                <button onclick="viewPageContent('${page.id}')">View</button>
                <button onclick="deletePage('${page.id}')">Delete</button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `,
    width: 900
  });
}
```

### Tab 3: Interview - Complete Flow

#### Tab Load & Question Availability Check

**Tab Click Handler:**
```typescript
document.getElementById('interview-tab').addEventListener('click', async () => {
  // Check if questions are ready
  const project = await fetchProject(projectId);
  
  if (project.questionGenerationStatus !== 'completed') {
    // Questions not ready yet
    showInterviewLoadingState(project.questionGenerationStatus);
    return;
  }
  
  // Questions ready - load interview
  await loadInterviewTab(projectId);
});

function showInterviewLoadingState(status) {
  const interviewContent = document.getElementById('interview-content');
  
  if (status === 'queued' || status === 'generating') {
    interviewContent.innerHTML = `
      <div class="interview-loading">
        <div class="loading-icon">⏳</div>
        <h3>Preparing Interview Questions...</h3>
        <p>We're analyzing your project to create personalized interview questions.</p>
        <div class="loading-progress">
          <div class="progress-bar" id="question-gen-progress">
            <div class="progress-fill" style="width: 0%"></div>
          </div>
          <p id="question-gen-status">Initializing...</p>
        </div>
        <p class="loading-hint">You can continue uploading content while we finish generating questions.</p>
      </div>
    `;
    
    // Subscribe to progress updates
    socket.on('question-generation-progress', (data) => {
      const progressFill = document.querySelector('#question-gen-progress .progress-fill');
      const statusText = document.getElementById('question-gen-status');
      
      const progress = (data.current / data.total) * 100;
      progressFill.style.width = `${progress}%`;
      statusText.textContent = `Generating ${data.audience} questions (${data.completed} complete)...`;
    });
    
    socket.on('questions-ready', () => {
      // Questions ready - reload interview tab
      socket.off('question-generation-progress');
      socket.off('questions-ready');
      loadInterviewTab(projectId);
    });
    
  } else if (status === 'failed') {
    interviewContent.innerHTML = `
      <div class="interview-error">
        <div class="error-icon">❌</div>
        <h3>Question Generation Failed</h3>
        <p>We encountered an error generating interview questions.</p>
        <button onclick="retryQuestionGeneration('${projectId}')">Retry</button>
      </div>
    `;
  }
}
```

#### Interview Initialization

**Load First Question:**
```typescript
async function loadInterviewTab(projectId) {
  // Fetch first unanswered question
  const response = await fetch(`/api/projects/${projectId}/interview/next-question`);
  
  if (!response.ok) {
    showError('Failed to load interview');
    return;
  }
  
  const data = await response.json();
  
  if (!data.question) {
    // No unanswered questions
    showInterviewComplete(data.stats);
    return;
  }
  
  // Show interview UI with first question
  renderInterviewQuestion(data.question, data.progress);
}

function renderInterviewQuestion(question, progress) {
  const interviewContent = document.getElementById('interview-content');
  
  interviewContent.innerHTML = `
    <div class="interview-active">
      <div class="interview-header">
        <h3>🎤 AI Interview in Progress</h3>
        <div class="interview-progress">
          <span>${progress.answered} / ${progress.total} questions answered</span>
          <button onclick="endInterview()">End Interview</button>
        </div>
      </div>
      
      <div class="interview-conversation">
        <div class="ai-question">
          <div class="avatar">🤖</div>
          <div class="message-bubble">
            <div class="message-header">
              <span class="speaker">AI Interviewer</span>
              <span class="audience-badge">${question.targetAudience}</span>
            </div>
            <div class="message-text">${escapeHtml(question.question)}</div>
          </div>
        </div>
      </div>
      
      <div class="interview-input">
        <label>Your answer:</label>
        <textarea 
          id="interview-answer" 
          placeholder="Type your response here..."
          rows="6"
        ></textarea>
        <div class="interview-tips">
          💡 Tip: Be specific and detailed. The AI will use your answer to create searchable content.
        </div>
        <div class="interview-actions">
          <button class="voice-input-btn" onclick="toggleVoiceInput()">
            🎙️ Voice Input
          </button>
          <button class="skip-btn" onclick="skipQuestion('${question.id}')">
            Skip Question
          </button>
          <button class="submit-btn primary" onclick="submitAnswer('${question.id}')">
            Submit Answer →
          </button>
        </div>
      </div>
    </div>
  `;
  
  // Focus on answer textarea
  document.getElementById('interview-answer').focus();
}
```

#### Answer Submission

**User Action**: Curator types answer and clicks "Submit Answer"

**System Response:**
```typescript
async function submitAnswer(questionId) {
  const answerText = document.getElementById('interview-answer').value.trim();
  
  // Validate answer
  if (!answerText) {
    showFieldError('interview-answer', 'Please provide an answer before submitting');
    return;
  }
  
  if (answerText.length < 50) {
    showFieldError('interview-answer', 'Please provide a more detailed answer (at least 50 characters)');
    return;
  }
  
  // Disable submit button
  const submitBtn = document.querySelector('.submit-btn');
  submitBtn.disabled = true;
  submitBtn.textContent = 'Saving...';
  
  try {
    // Submit answer to backend
    const response = await fetch(`/api/projects/${projectId}/interview/answer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        questionId,
        answer: answerText,
        method: 'typed',
        duration: calculateAnswerDuration() // Time spent on this question
      })
    });
    
    if (!response.ok) {
      throw new Error('Failed to save answer');
    }
    
    const result = await response.json();
    
    // Show success animation
    showAnswerSavedAnimation();
    
    // Wait 1 second, then load next question
    setTimeout(() => {
      if (result.nextQuestion) {
        renderInterviewQuestion(result.nextQuestion, result.progress);
      } else {
        // Interview complete
        showInterviewComplete(result.stats);
      }
    }, 1000);
    
  } catch (error) {
    console.error('Failed to submit answer:', error);
    showError('Failed to save answer. Please try again.');
    
    // Re-enable button
    submitBtn.disabled = false;
    submitBtn.textContent = 'Submit Answer →';
  }
}

function showAnswerSavedAnimation() {
  const conversation = document.querySelector('.interview-conversation');
  
  // Add curator's answer to conversation
  const curatorAnswer = document.createElement('div');
  curatorAnswer.className = 'curator-answer fade-in';
  curatorAnswer.innerHTML = `
    <div class="message-bubble">
      <div class="message-header">
        <span class="speaker">You</span>
        <span class="save-status">✅ Saved</span>
      </div>
      <div class="message-text">${escapeHtml(document.getElementById('interview-answer').value)}</div>
    </div>
    <div class="avatar">👤</div>
  `;
  
  conversation.appendChild(curatorAnswer);
  
  // Scroll to bottom
  conversation.scrollTop = conversation.scrollHeight;
}
```

#### Voice Input (Optional Feature)

**Voice Input Flow:**
```typescript
let voiceRecognition = null;
let isRecording = false;

function toggleVoiceInput() {
  if (!voiceRecognition) {
    initVoiceRecognition();
  }
  
  if (isRecording) {
    stopVoiceInput();
  } else {
    startVoiceInput();
  }
}

function initVoiceRecognition() {
  if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
    showWarning('Voice input is not supported in this browser. Please use Chrome or Edge.');
    return;
  }
  
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  voiceRecognition = new SpeechRecognition();
  
  voiceRecognition.continuous = true;
  voiceRecognition.interimResults = true;
  voiceRecognition.lang = 'en-US';
  
  voiceRecognition.onresult = (event) => {
    const textarea = document.getElementById('interview-answer');
    let interimTranscript = '';
    let finalTranscript = textarea.value;
    
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const transcript = event.results[i][0].transcript;
      
      if (event.results[i].isFinal) {
        finalTranscript += transcript + ' ';
      } else {
        interimTranscript += transcript;
      }
    }
    
    textarea.value = finalTranscript;
    
    // Show interim results in placeholder or overlay
    if (interimTranscript) {
      showInterimTranscript(interimTranscript);
    }
  };
  
  voiceRecognition.onerror = (event) => {
    console.error('Voice recognition error:', event.error);
    stopVoiceInput();
    
    if (event.error === 'no-speech') {
      showWarning('No speech detected. Please speak into your microphone.');
    } else {
      showError('Voice input error: ' + event.error);
    }
  };
}

function startVoiceInput() {
  voiceRecognition.start();
  isRecording = true;
  
  const voiceBtn = document.querySelector('.voice-input-btn');
  voiceBtn.classList.add('recording');
  voiceBtn.innerHTML = '🔴 Recording...';
  
  showInfo('Listening... Speak your answer.');
}

function stopVoiceInput() {
  voiceRecognition.stop();
  isRecording = false;
  
  const voiceBtn = document.querySelector('.voice-input-btn');
  voiceBtn.classList.remove('recording');
  voiceBtn.innerHTML = '🎙️ Voice Input';
  
  hideInfo();
}
```

#### Interview Complete State

**All Questions Answered:**
```typescript
function showInterviewComplete(stats) {
  // stats: { totalQuestions: 75, answered: 75, skipped: 0, averageAnswerLength: 150 }
  
  const interviewContent = document.getElementById('interview-content');
  
  interviewContent.innerHTML = `
    <div class="interview-complete">
      <div class="complete-icon">🎉</div>
      <h2>Interview Complete!</h2>
      <p>You've answered all ${stats.answered} questions. Your responses have been added to the knowledge base.</p>
      
      <div class="interview-stats">
        <div class="stat-card">
          <div class="stat-value">${stats.answered}</div>
          <div class="stat-label">Questions Answered</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">${stats.averageAnswerLength}</div>
          <div class="stat-label">Avg Answer Length (words)</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">${formatDuration(stats.totalDuration)}</div>
          <div class="stat-label">Total Time</div>
        </div>
      </div>
      
      <div class="next-steps">
        <h3>What's Next?</h3>
        <button onclick="navigateToStep3()" class="primary">
          Review Q&A Pairs in Step 3 →
        </button>
        <button onclick="restartInterview()">
          Start New Interview
        </button>
      </div>
    </div>
  `;
}
```

### Content Summary Panel (Shared Across All Tabs)

**Right Sidebar Display:**
```typescript
async function refreshContentSummary() {
  const response = await fetch(`/api/projects/${projectId}/content-summary`);
  const summary = await response.json();
  
  // summary: { documents: 5, webPages: 3, interviewQAs: 14, totalTokens: 45230 }
  
  const summaryPanel = document.getElementById('content-summary-panel');
  
  summaryPanel.innerHTML = `
    <div class="content-summary">
      <h3>📊 Content Summary</h3>
      <div class="summary-divider"></div>
      
      <div class="summary-item">
        <span class="summary-label">Documents:</span>
        <span class="summary-value">${summary.documents}</span>
      </div>
      
      <div class="summary-item">
        <span class="summary-label">Web Pages:</span>
        <span class="summary-value">${summary.webPages}</span>
      </div>
      
      <div class="summary-item">
        <span class="summary-label">Interview Q&As:</span>
        <span class="summary-value">${summary.interviewQAs}</span>
      </div>
      
      <div class="summary-divider"></div>
      
      <div class="summary-total">
        <span class="summary-label">Total Tokens:</span>
        <span class="summary-value">${formatNumber(summary.totalTokens)}</span>
      </div>
      
      ${summary.totalTokens > 0 ? `
        <div class="summary-status">
          <div class="status-icon">✅</div>
          <div class="status-text">Ready to generate questions</div>
        </div>
      ` : `
        <div class="summary-warning">
          <div class="warning-icon">⚠️</div>
          <div class="warning-text">
            No content uploaded yet. Please add at least one document, web page, or complete an interview.
          </div>
        </div>
      `}
    </div>
  `;
}
```

### Step 2 Navigation

**Continue to Step 3:**
```typescript
function handleStep2Continue() {
  // Check minimum content requirement
  if (!hasMinimumContent()) {
    showError('Please add at least one document, web page, or complete an interview before continuing.');
    return;
  }
  
  // Navigate to Step 3
  navigateToStep3(projectId);
}

function hasMinimumContent() {
  // At least 1 of: document, web page, or 5 interview Q&As
  const summary = getContentSummary();
  return summary.documents > 0 || summary.webPages > 0 || summary.interviewQAs >= 5;
}
```

---

## Step 3: Content Programming - Complete UX Flow

### Overview
Step 3 is where curators review, edit, and refine the Q&A content that will power their project. This includes questions generated from prompts (Step 1) and interview answers (Step 2). Curators can filter by audience level, edit questions/answers, add new Q&As manually, and trigger bulk answer generation.

### Page Load & Initial Data Fetch

**Step 3 Entry:**
```typescript
async function loadStep3(projectId) {
  // Fetch project data
  const project = await fetchProject(projectId);
  
  // Fetch all questions with their status
  const response = await fetch(`/api/projects/${projectId}/questions?includeAnswers=true`);
  const questions = await response.json();
  
  // Group questions by status
  const groupedQuestions = {
    answered: questions.filter(q => q.status === 'answered'),
    pending_answer: questions.filter(q => q.status === 'pending_answer'),
    answered_by_interview: questions.filter(q => q.status === 'answered_by_interview')
  };
  
  // Render Step 3 UI
  renderContentProgrammingPage({
    project,
    questions,
    groupedQuestions,
    stats: {
      total: questions.length,
      answered: groupedQuestions.answered.length,
      pending: groupedQuestions.pending_answer.length,
      interview: groupedQuestions.answered_by_interview.length
    }
  });
  
  // Check if answer generation is needed
  if (groupedQuestions.pending_answer.length > 0) {
    showGenerateAnswersBanner(groupedQuestions.pending_answer.length);
  }
}
```

### Top Action Bar

**Primary Actions:**
```typescript
function renderActionBar(stats) {
  const actionBar = document.getElementById('content-programming-actions');
  
  actionBar.innerHTML = `
    <div class="action-bar">
      <div class="left-actions">
        <button onclick="addNewQA()" class="btn-secondary">
          ➕ Add Question Manually
        </button>
        
        ${stats.pending > 0 ? `
          <button onclick="generateAllAnswers()" class="btn-primary">
            🤖 Generate Answers (${stats.pending} questions)
          </button>
        ` : ''}
      </div>
      
      <div class="right-actions">
        <div class="search-box">
          <input 
            type="text" 
            id="question-search" 
            placeholder="Search questions..."
            oninput="filterQuestions(this.value)"
          />
        </div>
        
        <select id="audience-filter" onchange="filterByAudience(this.value)">
          <option value="all">All Audiences (${stats.total})</option>
          <option value="casual_visitor">Casual Visitors (${stats.casual})</option>
          <option value="informed_viewer">Informed Viewers (${stats.informed})</option>
          <option value="scholar">Scholars (${stats.scholar})</option>
        </select>
        
        <select id="status-filter" onchange="filterByStatus(this.value)">
          <option value="all">All Status (${stats.total})</option>
          <option value="answered">Answered (${stats.answered})</option>
          <option value="pending_answer">Pending Answer (${stats.pending})</option>
          <option value="answered_by_interview">Interview (${stats.interview})</option>
        </select>
      </div>
    </div>
  `;
}
```

### Questions Table View

**Main Table Display:**
```typescript
function renderQuestionsTable(questions, filters) {
  const table = document.getElementById('questions-table');
  
  // Apply filters
  let filteredQuestions = questions;
  
  if (filters.audience !== 'all') {
    filteredQuestions = filteredQuestions.filter(q => q.targetAudience === filters.audience);
  }
  
  if (filters.status !== 'all') {
    filteredQuestions = filteredQuestions.filter(q => q.status === filters.status);
  }
  
  if (filters.searchTerm) {
    filteredQuestions = filteredQuestions.filter(q => 
      q.question.toLowerCase().includes(filters.searchTerm.toLowerCase()) ||
      (q.answer && q.answer.toLowerCase().includes(filters.searchTerm.toLowerCase()))
    );
  }
  
  // Render table
  table.innerHTML = `
    <table class="questions-data-table">
      <thead>
        <tr>
          <th width="40">
            <input 
              type="checkbox" 
              id="select-all-questions"
              onchange="toggleSelectAll(this.checked)"
            />
          </th>
          <th width="50%">Question</th>
          <th width="150">Audience</th>
          <th width="120">Status</th>
          <th width="100">Word Count</th>
          <th width="150">Actions</th>
        </tr>
      </thead>
      <tbody>
        ${filteredQuestions.map(q => renderQuestionRow(q)).join('')}
      </tbody>
    </table>
    
    ${filteredQuestions.length === 0 ? `
      <div class="no-results">
        <p>No questions match your filters</p>
        <button onclick="clearFilters()">Clear Filters</button>
      </div>
    ` : ''}
    
    <div class="table-footer">
      <span>Showing ${filteredQuestions.length} of ${questions.length} questions</span>
    </div>
  `;
}

function renderQuestionRow(question) {
  const statusBadges = {
    'answered': '<span class="status-badge status-answered">✅ Answered</span>',
    'pending_answer': '<span class="status-badge status-pending">⏳ Pending</span>',
    'answered_by_interview': '<span class="status-badge status-interview">🎤 Interview</span>'
  };
  
  const audienceLabels = {
    'casual_visitor': 'Casual',
    'informed_viewer': 'Informed',
    'scholar': 'Scholar'
  };
  
  const wordCount = question.answer ? question.answer.split(/\s+/).length : 0;
  const wordCountColor = wordCount >= 140 && wordCount <= 190 ? 'green' : 
                         wordCount > 0 ? 'orange' : 'gray';
  
  return `
    <tr id="question-row-${question.id}" class="question-row">
      <td>
        <input 
          type="checkbox" 
          class="question-checkbox"
          data-question-id="${question.id}"
          onchange="updateBulkActions()"
        />
      </td>
      <td>
        <div class="question-text">${escapeHtml(question.question)}</div>
        ${question.answer ? `
          <div class="answer-preview">
            ${escapeHtml(truncateText(question.answer, 100))}
          </div>
        ` : ''}
      </td>
      <td>
        <span class="audience-badge">${audienceLabels[question.targetAudience]}</span>
      </td>
      <td>${statusBadges[question.status]}</td>
      <td>
        <span style="color: ${wordCountColor}">${wordCount || '-'}</span>
      </td>
      <td>
        <div class="row-actions">
          <button 
            onclick="editQuestion('${question.id}')"
            title="Edit"
          >✏️</button>
          
          ${question.status === 'pending_answer' ? `
            <button 
              onclick="generateSingleAnswer('${question.id}')"
              title="Generate answer"
            >🤖</button>
          ` : ''}
          
          <button 
            onclick="deleteQuestion('${question.id}')"
            title="Delete"
          >🗑️</button>
        </div>
      </td>
    </tr>
  `;
}
```

### Bulk Answer Generation

**User Action**: Curator clicks "Generate Answers" button

**System Response:**
```typescript
async function generateAllAnswers() {
  // Get all pending questions
  const pendingQuestions = questions.filter(q => q.status === 'pending_answer');
  
  if (pendingQuestions.length === 0) {
    showInfo('All questions already have answers!');
    return;
  }
  
  // Confirm action
  const confirmed = await showConfirmDialog({
    title: 'Generate Answers',
    message: `Generate AI answers for ${pendingQuestions.length} questions?
    
This will use GPT-4o and may take 5-7 minutes.
Estimated cost: $${(pendingQuestions.length * 0.02).toFixed(2)}`,
    confirmText: 'Generate Answers',
    cancelText: 'Cancel'
  });
  
  if (!confirmed) return;
  
  // Show progress modal
  showGenerationProgressModal(pendingQuestions.length);
  
  try {
    // Trigger answer generation
    const response = await fetch(`/api/projects/${projectId}/answers/generate-batch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        questionIds: pendingQuestions.map(q => q.id)
      })
    });
    
    if (!response.ok) {
      throw new Error('Failed to start answer generation');
    }
    
    const result = await response.json();
    
    // Subscribe to progress updates
    socket.on('answer-generation-progress', (progress) => {
      updateGenerationProgress(progress);
    });
    
    socket.on('answer-generation-complete', (data) => {
      hideGenerationProgressModal();
      showSuccessNotification(`✅ Generated ${data.successCount} answers!`);
      
      // Refresh questions list
      loadStep3(projectId);
      
      // Unsubscribe
      socket.off('answer-generation-progress');
      socket.off('answer-generation-complete');
    });
    
  } catch (error) {
    hideGenerationProgressModal();
    showError('Failed to generate answers: ' + error.message);
  }
}

function showGenerationProgressModal(total) {
  const modal = document.getElementById('generation-progress-modal');
  
  modal.innerHTML = `
    <div class="modal-content">
      <h3>Generating Answers</h3>
      <p>AI is creating detailed answers for your questions...</p>
      
      <div class="progress-details">
        <div class="progress-bar">
          <div class="progress-fill" id="answer-gen-progress" style="width: 0%"></div>
        </div>
        <div class="progress-stats">
          <span id="answer-gen-completed">0</span> / <span id="answer-gen-total">${total}</span> complete
        </div>
        <div class="progress-current" id="answer-gen-current">
          Starting...
        </div>
      </div>
      
      <p class="progress-note">
        ℹ️ This process runs in the background. You can close this window and continue working.
      </p>
      
      <button onclick="hideGenerationProgressModal()">Close</button>
    </div>
  `;
  
  modal.style.display = 'flex';
}

function updateGenerationProgress(progress) {
  // progress: { audience: 'casual_visitor', completed: 10, total: 25, current: 'Question text...' }
  
  const progressFill = document.getElementById('answer-gen-progress');
  const completedEl = document.getElementById('answer-gen-completed');
  const currentEl = document.getElementById('answer-gen-current');
  
  const percentage = (progress.completed / progress.total) * 100;
  
  progressFill.style.width = `${percentage}%`;
  completedEl.textContent = progress.completed;
  currentEl.textContent = `Processing ${progress.audience}: "${truncateText(progress.current, 60)}"`;
}
```

### Edit Question Modal

**User Action**: Curator clicks edit button on a question

**System Response:**
```typescript
async function editQuestion(questionId) {
  // Fetch full question data
  const response = await fetch(`/api/projects/${projectId}/questions/${questionId}`);
  const question = await response.json();
  
  // Show edit modal
  showModal({
    title: 'Edit Question & Answer',
    content: renderEditQuestionForm(question),
    width: 800,
    actions: [
      {
        label: 'Cancel',
        onClick: () => hideModal()
      },
      {
        label: 'Save Changes',
        primary: true,
        onClick: () => saveQuestionEdits(questionId)
      }
    ]
  });
}

function renderEditQuestionForm(question) {
  const audienceLabels = {
    'casual_visitor': 'Casual Visitor',
    'informed_viewer': 'Informed Viewer',
    'scholar': 'Scholar'
  };
  
  return `
    <form id="edit-question-form" class="edit-question-form">
      <div class="form-group">
        <label>Question *</label>
        <textarea 
          id="edit-question-text"
          rows="3"
          required
        >${escapeHtml(question.question)}</textarea>
        <span class="helper-text">Clear, engaging question that visitors would ask</span>
      </div>
      
      <div class="form-group">
        <label>Target Audience *</label>
        <select id="edit-question-audience">
          ${Object.entries(audienceLabels).map(([value, label]) => `
            <option value="${value}" ${question.targetAudience === value ? 'selected' : ''}>
              ${label}
            </option>
          `).join('')}
        </select>
      </div>
      
      <div class="form-group">
        <label>Answer *</label>
        <textarea 
          id="edit-question-answer"
          rows="8"
          required
        >${escapeHtml(question.answer || '')}</textarea>
        <div class="word-count-display">
          <span id="edit-answer-word-count">0</span> words
          <span class="word-count-hint">(Recommended: 150-180 words for video generation)</span>
        </div>
      </div>
      
      <div class="form-group">
        <label>
          <input 
            type="checkbox" 
            id="edit-featured"
            ${question.featured ? 'checked' : ''}
          />
          Mark as featured (appears in top recommendations)
        </label>
      </div>
    </form>
  `;
}

async function saveQuestionEdits(questionId) {
  const questionText = document.getElementById('edit-question-text').value.trim();
  const audience = document.getElementById('edit-question-audience').value;
  const answerText = document.getElementById('edit-question-answer').value.trim();
  const featured = document.getElementById('edit-featured').checked;
  
  // Validate
  if (!questionText) {
    showFieldError('edit-question-text', 'Question is required');
    return;
  }
  
  if (!answerText) {
    showFieldError('edit-question-answer', 'Answer is required');
    return;
  }
  
  const wordCount = answerText.split(/\s+/).length;
  if (wordCount < 50) {
    showFieldError('edit-question-answer', 'Answer is too short (minimum 50 words)');
    return;
  }
  
  try {
    // Save changes
    const response = await fetch(`/api/projects/${projectId}/questions/${questionId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question: questionText,
        targetAudience: audience,
        answer: answerText,
        featured,
        status: 'answered' // Mark as answered since we have an answer now
      })
    });
    
    if (!response.ok) {
      throw new Error('Failed to save changes');
    }
    
    hideModal();
    showSuccessNotification('Question updated successfully');
    
    // Refresh the row in the table
    const updated = await response.json();
    updateQuestionRow(questionId, updated);
    
  } catch (error) {
    showError('Failed to save changes: ' + error.message);
  }
}

// Real-time word count
document.addEventListener('DOMContentLoaded', () => {
  const answerTextarea = document.getElementById('edit-question-answer');
  const wordCountEl = document.getElementById('edit-answer-word-count');
  
  if (answerTextarea && wordCountEl) {
    answerTextarea.addEventListener('input', () => {
      const wordCount = answerTextarea.value.trim().split(/\s+/).filter(w => w).length;
      wordCountEl.textContent = wordCount;
      
      // Color code based on recommended range
      if (wordCount >= 140 && wordCount <= 190) {
        wordCountEl.style.color = 'green';
      } else if (wordCount >= 100 && wordCount < 140) {
        wordCountEl.style.color = 'orange';
      } else if (wordCount > 190) {
        wordCountEl.style.color = 'red';
      } else {
        wordCountEl.style.color = 'gray';
      }
    });
    
    // Trigger initial count
    answerTextarea.dispatchEvent(new Event('input'));
  }
});
```

### Add New Q&A Manually

**User Action**: Curator clicks "Add Question Manually"

**System Response:**
```typescript
function addNewQA() {
  showModal({
    title: 'Add New Question & Answer',
    content: renderNewQAForm(),
    width: 800,
    actions: [
      {
        label: 'Cancel',
        onClick: () => hideModal()
      },
      {
        label: 'Add Question',
        primary: true,
        onClick: () => saveNewQA()
      }
    ]
  });
}

function renderNewQAForm() {
  return `
    <form id="new-qa-form" class="new-qa-form">
      <div class="form-group">
        <label>Question *</label>
        <textarea 
          id="new-question-text"
          rows="3"
          placeholder="What question would visitors ask?"
          required
        ></textarea>
      </div>
      
      <div class="form-group">
        <label>Target Audience *</label>
        <select id="new-question-audience">
          <option value="casual_visitor">Casual Visitor</option>
          <option value="informed_viewer" selected>Informed Viewer</option>
          <option value="scholar">Scholar</option>
        </select>
        <span class="helper-text">Choose the knowledge level this Q&A is designed for</span>
      </div>
      
      <div class="form-group">
        <label>Answer *</label>
        <textarea 
          id="new-question-answer"
          rows="8"
          placeholder="Provide a detailed, informative answer..."
          required
        ></textarea>
        <div class="word-count-display">
          <span id="new-answer-word-count">0</span> words
          <span class="word-count-hint">(Recommended: 150-180 words)</span>
        </div>
      </div>
      
      <div class="form-group">
        <label>
          <input type="checkbox" id="new-featured" />
          Mark as featured
        </label>
      </div>
    </form>
  `;
}

async function saveNewQA() {
  const questionText = document.getElementById('new-question-text').value.trim();
  const audience = document.getElementById('new-question-audience').value;
  const answerText = document.getElementById('new-question-answer').value.trim();
  const featured = document.getElementById('new-featured').checked;
  
  // Validate
  if (!questionText || !answerText) {
    showError('Both question and answer are required');
    return;
  }
  
  const wordCount = answerText.split(/\s+/).length;
  if (wordCount < 50) {
    showError('Answer is too short (minimum 50 words)');
    return;
  }
  
  try {
    const response = await fetch(`/api/projects/${projectId}/questions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question: questionText,
        targetAudience: audience,
        answer: answerText,
        featured,
        status: 'answered',
        source: 'manual'
      })
    });
    
    if (!response.ok) {
      throw new Error('Failed to add question');
    }
    
    const newQuestion = await response.json();
    
    hideModal();
    showSuccessNotification('Question added successfully');
    
    // Add to table
    prependQuestionToTable(newQuestion);
    
  } catch (error) {
    showError('Failed to add question: ' + error.message);
  }
}
```

### Bulk Selection & Actions

**User Action**: Curator selects multiple questions using checkboxes

**System Response:**
```typescript
function updateBulkActions() {
  const checkboxes = document.querySelectorAll('.question-checkbox:checked');
  const count = checkboxes.length;
  
  const bulkBar = document.getElementById('bulk-actions-bar');
  
  if (count > 0) {
    bulkBar.style.display = 'flex';
    bulkBar.innerHTML = `
      <div class="bulk-selection-info">
        <span class="selected-count">${count} question${count > 1 ? 's' : ''} selected</span>
        <button onclick="clearBulkSelection()">Clear</button>
      </div>
      
      <div class="bulk-actions">
        <button onclick="bulkGenerateAnswers()">
          🤖 Generate Answers
        </button>
        
        <button onclick="bulkChangeAudience()">
          👥 Change Audience
        </button>
        
        <button onclick="bulkExport()">
          📥 Export Selected
        </button>
        
        <button onclick="bulkDelete()" class="danger">
          🗑️ Delete
        </button>
      </div>
    `;
  } else {
    bulkBar.style.display = 'none';
  }
}

async function bulkGenerateAnswers() {
  const selected = getSelectedQuestions();
  
  // Filter to only pending questions
  const pending = selected.filter(q => q.status === 'pending_answer');
  
  if (pending.length === 0) {
    showInfo('All selected questions already have answers');
    return;
  }
  
  const confirmed = await showConfirmDialog({
    title: 'Generate Answers',
    message: `Generate AI answers for ${pending.length} selected question(s)?`,
    confirmText: 'Generate',
    cancelText: 'Cancel'
  });
  
  if (!confirmed) return;
  
  // Trigger generation for selected questions only
  await fetch(`/api/projects/${projectId}/answers/generate-batch`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      questionIds: pending.map(q => q.id)
    })
  });
  
  showProgressNotification('Generating answers...');
}

async function bulkDelete() {
  const selected = getSelectedQuestions();
  
  const confirmed = await showConfirmDialog({
    title: 'Delete Questions',
    message: `Are you sure you want to delete ${selected.length} question(s)? This cannot be undone.`,
    confirmText: 'Delete',
    cancelText: 'Cancel',
    destructive: true
  });
  
  if (!confirmed) return;
  
  try {
    await fetch(`/api/projects/${projectId}/questions/bulk-delete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        questionIds: selected.map(q => q.id)
      })
    });
    
    // Remove from UI
    selected.forEach(q => {
      document.getElementById(`question-row-${q.id}`)?.remove();
    });
    
    showSuccessNotification(`Deleted ${selected.length} questions`);
    clearBulkSelection();
    
  } catch (error) {
    showError('Failed to delete questions: ' + error.message);
  }
}
```

### Step 3 Navigation to Step 4

**Continue Button:**
```typescript
function handleStep3Continue() {
  // Validate: At least some questions should have answers
  const answeredCount = questions.filter(q => 
    q.status === 'answered' || q.status === 'answered_by_interview'
  ).length;
  
  if (answeredCount === 0) {
    showError('Please generate or add at least one answered question before continuing');
    return;
  }
  
  if (answeredCount < 10) {
    // Warning but allow to continue
    showWarning('You have fewer than 10 answered questions. We recommend having at least 25 for a good experience.');
  }
  
  // Navigate to Step 4
  navigateToStep4(projectId);
}
```

---

## Step 4: Configure Modules - Complete UX Flow

### Overview
Step 4 is where curators configure presentation modules for their content. There are **3 module types**: Slideshow (web-based), PWA Mobile App (installable), and MP4 Video (rendered export). Each module follows a consistent **3-tab configuration pattern**: Select Template → Apply Branding → Generate Code/Export.

### Module Selection Screen

**Initial Load:**
```typescript
async function loadStep4(projectId) {
  const project = await fetchProject(projectId);
  
  renderModuleSelectionScreen({
    modules: [
      {
        id: 'slideshow',
        name: 'Slideshow',
        icon: '🖥️',
        description: 'Web-based interactive slideshow for embedding on your website',
        templates: 2,
        configured: project.slideshowConfigured
      },
      {
        id: 'pwa',
        name: 'PWA Mobile App',
        icon: '📱',
        description: 'Installable mobile app for iOS/Android with offline support',
        templates: 2,
        configured: project.pwaConfigured
      },
      {
        id: 'video',
        name: 'MP4 Video',
        icon: '🎬',
        description: 'Downloadable video with HeyGen AI avatar narration',
        templates: 3,
        configured: project.videoConfigured
      }
    ]
  });
}

function renderModuleSelectionScreen(data) {
  const container = document.getElementById('step4-content');
  
  container.innerHTML = `
    <div class="module-selection">
      <h2>Configure Presentation Modules</h2>
      <p>Choose how you want to present your content to visitors</p>
      
      <div class="module-grid">
        ${data.modules.map(module => `
          <div class="module-card" onclick="openModuleConfig('${module.id}')">
            <div class="module-icon">${module.icon}</div>
            <h3>${module.name}</h3>
            <p>${module.description}</p>
            <div class="module-meta">
              <span>${module.templates} template${module.templates > 1 ? 's' : ''}</span>
              ${module.configured ? 
                '<span class="configured-badge">✓ Configured</span>' : 
                '<span class="not-configured">Not configured</span>'
              }
            </div>
            <button class="configure-btn">
              ${module.configured ? 'Edit Configuration' : 'Configure Module'}
            </button>
          </div>
        `).join('')}
      </div>
      
      <div class="step-navigation">
        <button onclick="navigateToStep3()" class="btn-secondary">← Back to Content</button>
        <button onclick="navigateToStep5()" class="btn-primary">Continue to Distribute →</button>
      </div>
    </div>
  `;
}
```

### Module Configuration: Slideshow

**Tab 1: Select Template:**
```typescript
function openModuleConfig(moduleId) {
  if (moduleId === 'slideshow') {
    renderSlideshowConfiguration();
  } else if (moduleId === 'pwa') {
    renderPWAConfiguration();
  } else if (moduleId === 'video') {
    renderVideoConfiguration();
  }
}

function renderSlideshowConfiguration() {
  const container = document.getElementById('step4-content');
  
  container.innerHTML = `
    <div class="module-config-page">
      <div class="config-header">
        <button onclick="backToModuleSelection()" class="back-btn">← Back</button>
        <h2>🖥️ Configure Slideshow Module</h2>
      </div>
      
      <div class="config-tabs">
        <button class="tab-btn active" data-tab="template">1. Select Template</button>
        <button class="tab-btn" data-tab="branding">2. Apply Branding</button>
        <button class="tab-btn" data-tab="code">3. Generate Code</button>
      </div>
      
      <div class="tab-content active" id="slideshow-template-tab">
        ${renderSlideshowTemplateSelection()}
      </div>
      
      <div class="tab-content" id="slideshow-branding-tab">
        ${renderSlideshowBrandingSettings()}
      </div>
      
      <div class="tab-content" id="slideshow-code-tab">
        ${renderSlideshowCodeGeneration()}
      </div>
    </div>
  `;
  
  // Attach tab click handlers
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => switchSlideshowTab(btn.dataset.tab));
  });
}

function renderSlideshowTemplateSelection() {
  return `
    <div class="template-selection">
      <h3>Choose a Slideshow Template</h3>
      
      <div class="template-grid">
        <div class="template-card" onclick="selectSlideshowTemplate('horizontal')">
          <div class="template-preview">
            <img src="/templates/slideshow-horizontal-preview.png" alt="Horizontal Layout" />
          </div>
          <h4>Horizontal Layout</h4>
          <p>Classic slideshow with left/right navigation</p>
          <ul class="template-features">
            <li>✓ Question-answer cards</li>
            <li>✓ Swipe navigation</li>
            <li>✓ Progress indicator</li>
          </ul>
          <button class="select-template-btn">Select Template</button>
        </div>
        
        <div class="template-card" onclick="selectSlideshowTemplate('avatar')">
          <div class="template-preview">
            <img src="/templates/slideshow-avatar-preview.png" alt="Avatar Layout" />
          </div>
          <h4>Avatar Layout</h4>
          <p>Slideshow with AI avatar video narration</p>
          <ul class="template-features">
            <li>✓ HeyGen avatar videos</li>
            <li>✓ Auto-play with voice</li>
            <li>✓ Captions included</li>
          </ul>
          <button class="select-template-btn">Select Template</button>
        </div>
      </div>
    </div>
  `;
}

async function selectSlideshowTemplate(templateId) {
  // Save template choice
  await fetch(`/api/projects/${projectId}/modules/slideshow/template`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ templateId })
  });
  
  showSuccessNotification('Template selected');
  
  // Move to next tab
  switchSlideshowTab('branding');
}
```

**Tab 2: Apply Branding:**
```typescript
function renderSlideshowBrandingSettings() {
  return `
    <div class="branding-settings">
      <h3>Customize Slideshow Branding</h3>
      
      <form id="slideshow-branding-form">
        <div class="form-row">
          <div class="form-group">
            <label>Primary Color</label>
            <input 
              type="color" 
              id="slideshow-primary-color"
              value="#3b82f6"
            />
          </div>
          
          <div class="form-group">
            <label>Background Color</label>
            <input 
              type="color" 
              id="slideshow-bg-color"
              value="#ffffff"
            />
          </div>
        </div>
        
        <div class="form-group">
          <label>Logo Upload (Optional)</label>
          <input 
            type="file" 
            id="slideshow-logo"
            accept="image/png,image/jpeg,image/svg+xml"
            onchange="uploadSlideshowLogo(this.files[0])"
          />
          <div id="logo-preview"></div>
        </div>
        
        <div class="form-group">
          <label>Header Text</label>
          <input 
            type="text" 
            id="slideshow-header"
            placeholder="e.g., Van Gogh Exhibition"
            maxlength="50"
          />
        </div>
        
        <div class="form-group">
          <label>Font Family</label>
          <select id="slideshow-font">
            <option value="inter">Inter (Modern Sans)</option>
            <option value="roboto">Roboto</option>
            <option value="georgia">Georgia (Serif)</option>
            <option value="playfair">Playfair Display</option>
          </select>
        </div>
        
        <div class="preview-section">
          <h4>Live Preview</h4>
          <div id="slideshow-preview" class="slideshow-preview-frame">
            <!-- Live preview iframe -->
            <iframe 
              src="/preview/slideshow?projectId=${projectId}"
              width="100%"
              height="400"
            ></iframe>
          </div>
        </div>
        
        <div class="form-actions">
          <button type="button" onclick="switchSlideshowTab('template')" class="btn-secondary">
            ← Back
          </button>
          <button type="submit" onclick="saveSlideshowBranding(event)" class="btn-primary">
            Save & Continue →
          </button>
        </div>
      </form>
    </div>
  `;
}

async function saveSlideshowBranding(e) {
  e.preventDefault();
  
  const brandingData = {
    primaryColor: document.getElementById('slideshow-primary-color').value,
    backgroundColor: document.getElementById('slideshow-bg-color').value,
    header: document.getElementById('slideshow-header').value,
    font: document.getElementById('slideshow-font').value,
    logo: uploadedLogoId // Set by uploadSlideshowLogo()
  };
  
  await fetch(`/api/projects/${projectId}/modules/slideshow/branding`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(brandingData)
  });
  
  showSuccessNotification('Branding saved');
  switchSlideshowTab('code');
}
```

**Tab 3: Generate Code:**
```typescript
function renderSlideshowCodeGeneration() {
  return `
    <div class="code-generation">
      <h3>Integration Options</h3>
      <p>Choose how you want to integrate the slideshow</p>
      
      <div class="integration-options">
        <div class="option-card active" onclick="selectIntegration('direct-link')">
          <h4>🔗 Direct Link</h4>
          <p>Standalone URL for sharing</p>
        </div>
        
        <div class="option-card" onclick="selectIntegration('iframe')">
          <h4>🖼️ iFrame Embed</h4>
          <p>Embed in your website</p>
        </div>
        
        <div class="option-card" onclick="selectIntegration('widget')">
          <h4>🔧 JavaScript Widget</h4>
          <p>Interactive floating widget</p>
        </div>
        
        <div class="option-card" onclick="selectIntegration('api')">
          <h4>⚙️ REST API</h4>
          <p>Custom integration via API</p>
        </div>
      </div>
      
      <div id="integration-code-display">
        ${renderDirectLinkIntegration()}
      </div>
    </div>
  `;
}

function renderDirectLinkIntegration() {
  const museumSlug = currentMuseum.slug;
  const projectSlug = slugify(currentProject.name);
  const directUrl = `https://${museumSlug}.museummind.app/slideshow/${projectSlug}`;
  
  return `
    <div class="integration-details">
      <h4>Direct Link URL</h4>
      <p>Share this URL directly with visitors or link from your website</p>
      
      <div class="code-block">
        <code>${directUrl}</code>
        <button onclick="copyToClipboard('${directUrl}')" class="copy-btn">Copy</button>
      </div>
      
      <div class="integration-actions">
        <a href="${directUrl}" target="_blank" class="btn-secondary">
          🔍 Preview
        </a>
        <button onclick="generateQRCode('${directUrl}')" class="btn-secondary">
          📱 Generate QR Code
        </button>
      </div>
    </div>
  `;
}

function selectIntegration(type) {
  // Update active state
  document.querySelectorAll('.option-card').forEach(card => card.classList.remove('active'));
  event.target.closest('.option-card').classList.add('active');
  
  // Render appropriate code
  const display = document.getElementById('integration-code-display');
  
  switch (type) {
    case 'direct-link':
      display.innerHTML = renderDirectLinkIntegration();
      break;
    case 'iframe':
      display.innerHTML = renderIframeIntegration();
      break;
    case 'widget':
      display.innerHTML = renderWidgetIntegration();
      break;
    case 'api':
      display.innerHTML = renderAPIIntegration();
      break;
  }
}

function renderIframeIntegration() {
  const embedUrl = `https://${currentMuseum.slug}.museummind.app/embed/${slugify(currentProject.name)}`;
  const iframeCode = `<iframe 
  src="${embedUrl}"
  width="800"
  height="600"
  frameborder="0"
  allowfullscreen>
</iframe>`;
  
  return `
    <div class="integration-details">
      <h4>iFrame Embed Code</h4>
      <p>Copy this code and paste it into your website HTML</p>
      
      <div class="code-block">
        <pre><code>${escapeHtml(iframeCode)}</code></pre>
        <button onclick="copyToClipboard(\`${iframeCode}\`)" class="copy-btn">Copy Code</button>
      </div>
      
      <div class="customization-options">
        <h5>Customize Size</h5>
        <div class="size-controls">
          <label>Width: <input type="number" value="800" id="iframe-width" onchange="updateIframeCode()" /></label>
          <label>Height: <input type="number" value="600" id="iframe-height" onchange="updateIframeCode()" /></label>
          <label><input type="checkbox" id="iframe-responsive" onchange="updateIframeCode()" /> Responsive</label>
        </div>
      </div>
    </div>
  `;
}
```

### Module Configuration: PWA Mobile App

**(Similar 3-tab pattern as Slideshow)**

**Tab 1: Select Template:**
```typescript
function renderPWATemplateSelection() {
  return `
    <div class="template-selection">
      <h3>Choose a PWA Template</h3>
      
      <div class="template-grid">
        <div class="template-card">
          <div class="template-preview">
            <img src="/templates/pwa-standard-preview.png" alt="Standard PWA" />
          </div>
          <h4>Standard Layout</h4>
          <p>Card-based Q&A with expandable answers</p>
          <button onclick="selectPWATemplate('standard')">Select</button>
        </div>
        
        <div class="template-card">
          <div class="template-preview">
            <img src="/templates/pwa-avatar-preview.png" alt="Avatar PWA" />
          </div>
          <h4>Avatar Layout</h4>
          <p>Video avatar narration with text</p>
          <button onclick="selectPWATemplate('avatar')">Select</button>
        </div>
      </div>
    </div>
  `;
}
```

**Tab 3: Generate Code (PWA-specific):**
```typescript
function renderPWACodeGeneration() {
  const installUrl = `https://${currentMuseum.slug}.museummind.app/pwa/${slugify(currentProject.name)}`;
  
  return `
    <div class="pwa-generation">
      <h3>PWA Installation</h3>
      
      <div class="pwa-info">
        <h4>📱 Installation URL</h4>
        <p>Visitors can install the app by visiting this URL on their mobile device</p>
        
        <div class="code-block">
          <code>${installUrl}</code>
          <button onclick="copyToClipboard('${installUrl}')">Copy</button>
        </div>
      </div>
      
      <div class="pwa-assets">
        <h4>Generated Assets</h4>
        <ul>
          <li>✓ manifest.json (app metadata)</li>
          <li>✓ service-worker.js (offline support)</li>
          <li>✓ App icons (192x192, 512x512)</li>
          <li>✓ Splash screens (iOS/Android)</li>
        </ul>
        
        <button onclick="downloadPWAAssets()" class="btn-secondary">
          📥 Download All Assets
        </button>
      </div>
      
      <div class="pwa-preview">
        <h4>Test Installation</h4>
        <div class="qr-code-container">
          <canvas id="pwa-qr-code"></canvas>
          <p>Scan with your phone to test installation</p>
        </div>
      </div>
    </div>
  `;
}
```

### Module Configuration: MP4 Video

**Tab 1: Select Template:**
```typescript
function renderVideoTemplateSelection() {
  return `
    <div class="template-selection">
      <h3>Choose Video Format</h3>
      
      <div class="format-grid">
        <div class="format-card" onclick="selectVideoFormat('16:9')">
          <div class="aspect-ratio-preview" style="padding-bottom: 56.25%"></div>
          <h4>16:9 Landscape</h4>
          <p>Standard YouTube/web format</p>
        </div>
        
        <div class="format-card" onclick="selectVideoFormat('9:16')">
          <div class="aspect-ratio-preview" style="padding-bottom: 177.78%"></div>
          <h4>9:16 Portrait</h4>
          <p>Instagram/TikTok/Stories format</p>
        </div>
        
        <div class="format-card" onclick="selectVideoFormat('1:1')">
          <div class="aspect-ratio-preview" style="padding-bottom: 100%"></div>
          <h4>1:1 Square</h4>
          <p>Social media posts</p>
        </div>
      </div>
      
      <div class="video-options">
        <h4>Video Options</h4>
        
        <div class="form-group">
          <label>Video Quality</label>
          <select id="video-quality">
            <option value="720p">720p HD</option>
            <option value="1080p" selected>1080p Full HD</option>
            <option value="4k">4K Ultra HD</option>
          </select>
        </div>
        
        <div class="form-group">
          <label>Questions to Include</label>
          <select id="video-question-count">
            <option value="10">10 questions</option>
            <option value="25" selected>25 questions</option>
            <option value="50">50 questions</option>
            <option value="all">All questions</option>
          </select>
        </div>
        
        <div class="form-group">
          <label>Transition Style</label>
          <select id="video-transition">
            <option value="fade">Fade</option>
            <option value="slide">Slide</option>
            <option value="none">None (instant)</option>
          </select>
        </div>
      </div>
    </div>
  `;
}
```

**Tab 3: Generate Video:**
```typescript
function renderVideoGeneration() {
  return `
    <div class="video-generation">
      <h3>Generate MP4 Video</h3>
      
      <div class="generation-summary">
        <h4>Video Specification</h4>
        <ul>
          <li>Format: <strong id="summary-format">16:9 Landscape</strong></li>
          <li>Quality: <strong id="summary-quality">1080p</strong></li>
          <li>Questions: <strong id="summary-count">25</strong></li>
          <li>Est. Duration: <strong id="summary-duration">25 minutes</strong></li>
          <li>Est. Cost: <strong id="summary-cost">$12.50</strong></li>
        </ul>
      </div>
      
      <div class="cost-warning">
        ⚠️ <strong>Note:</strong> Video generation uses HeyGen credits ($0.50/minute). 
        This estimate is based on 150-180 word answers (~60 seconds each).
      </div>
      
      <div class="generation-actions">
        <button onclick="startVideoGeneration()" class="btn-primary btn-large">
          🎬 Generate Video
        </button>
      </div>
      
      <div id="video-generation-progress" style="display: none">
        <h4>Generation Progress</h4>
        <div class="progress-bar">
          <div class="progress-fill" id="video-progress-fill"></div>
        </div>
        <p id="video-progress-text">Starting...</p>
        <div class="video-queue" id="video-queue-list"></div>
      </div>
      
      <div id="video-generation-complete" style="display: none">
        <h4>✅ Video Generation Complete!</h4>
        <video controls width="100%" id="generated-video">
          <source src="" type="video/mp4" />
        </video>
        <div class="video-actions">
          <button onclick="downloadVideo()" class="btn-primary">
            📥 Download MP4
          </button>
          <button onclick="uploadToYouTube()" class="btn-secondary">
            📺 Upload to YouTube
          </button>
        </div>
      </div>
    </div>
  `;
}

async function startVideoGeneration() {
  const format = document.getElementById('video-format').value;
  const quality = document.getElementById('video-quality').value;
  const questionCount = document.getElementById('video-question-count').value;
  
  // Show progress section
  document.getElementById('video-generation-progress').style.display = 'block';
  
  // Start generation
  const response = await fetch(`/api/projects/${projectId}/modules/video/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      format,
      quality,
      questionCount: questionCount === 'all' ? null : parseInt(questionCount)
    })
  });
  
  const result = await response.json();
  
  // Subscribe to progress
  socket.on(`video-batch-${result.batchId}-progress`, (progress) => {
    updateVideoGenerationProgress(progress);
  });
  
  socket.on(`video-batch-${result.batchId}-complete`, (data) => {
    showVideoComplete(data);
  });
}

function updateVideoGenerationProgress(progress) {
  const progressFill = document.getElementById('video-progress-fill');
  const progressText = document.getElementById('video-progress-text');
  const queueList = document.getElementById('video-queue-list');
  
  const percentage = (progress.completed / progress.total) * 100;
  progressFill.style.width = `${percentage}%`;
  progressText.textContent = `${progress.completed} / ${progress.total} videos complete`;
  
  // Show current video being generated
  if (progress.current) {
    queueList.innerHTML = `
      <div class="current-video">
        <strong>Currently generating:</strong>
        <p>"${progress.current.question}"</p>
      </div>
    `;
  }
}
```

---

## Step 5: Distribute - Complete UX Flow

### Overview
Step 5 is the final step where curators review their configured modules, access distribution channels, generate QR codes, view analytics setup, and publish their project.

### Page Load & Distribution Dashboard

**Initial Load:**
```typescript
async function loadStep5(projectId) {
  const project = await fetchProject(projectId);
  const modules = await fetchConfiguredModules(projectId);
  
  renderDistributionDashboard({
    project,
    modules,
    publishStatus: project.publishStatus || 'draft'
  });
}

function renderDistributionDashboard(data) {
  const container = document.getElementById('step5-content');
  
  container.innerHTML = `
    <div class="distribution-dashboard">
      <div class="dashboard-header">
        <h2>📡 Distribute Your Project</h2>
        <p>Your project is ready to share with the world</p>
      </div>
      
      <div class="publish-status-card ${data.publishStatus}">
        ${renderPublishStatus(data.publishStatus)}
      </div>
      
      <div class="distribution-sections">
        <div class="section configured-modules">
          <h3>Configured Modules</h3>
          ${renderConfiguredModulesList(data.modules)}
        </div>
        
        <div class="section distribution-channels">
          <h3>Distribution Channels</h3>
          ${renderDistributionChannels(data.project)}
        </div>
        
        <div class="section analytics-preview">
          <h3>Analytics Preview</h3>
          ${renderAnalyticsPreview(data.project)}
        </div>
      </div>
      
      <div class="final-actions">
        <button onclick="navigateToStep4()" class="btn-secondary">
          ← Back to Modules
        </button>
        
        ${data.publishStatus === 'draft' ? `
          <button onclick="publishProject()" class="btn-primary btn-large">
            🚀 Publish Project
          </button>
        ` : `
          <button onclick="unpublishProject()" class="btn-secondary">
            📴 Unpublish
          </button>
          <button onclick="updatePublishedProject()" class="btn-primary">
            🔄 Update Published Version
          </button>
        `}
      </div>
    </div>
  `;
}
```

### Configured Modules List

```typescript
function renderConfiguredModulesList(modules) {
  if (modules.length === 0) {
    return `
      <div class="empty-state">
        <p>No modules configured yet</p>
        <button onclick="navigateToStep4()">← Configure Modules</button>
      </div>
    `;
  }
  
  return `
    <div class="modules-list">
      ${modules.map(module => `
        <div class="module-item">
          <div class="module-info">
            <span class="module-icon">${getModuleIcon(module.type)}</span>
            <div>
              <h4>${module.name}</h4>
              <p class="module-url">${module.publicUrl}</p>
            </div>
          </div>
          <div class="module-actions">
            <button onclick="copyToClipboard('${module.publicUrl}')" title="Copy URL">
              📋
            </button>
            <button onclick="previewModule('${module.id}')" title="Preview">
              👁️
            </button>
            <button onclick="generateQRCode('${module.publicUrl}')" title="QR Code">
              📱
            </button>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

function getModuleIcon(type) {
  const icons = {
    'slideshow': '🖥️',
    'pwa': '📱',
    'video': '🎬'
  };
  return icons[type] || '📦';
}
```

### Distribution Channels

```typescript
function renderDistributionChannels(project) {
  return `
    <div class="channels-grid">
      <div class="channel-card">
        <h4>🔗 Direct Links</h4>
        <p>Share URLs directly with visitors</p>
        <button onclick="showDirectLinks()">View Links</button>
      </div>
      
      <div class="channel-card">
        <h4>📱 QR Codes</h4>
        <p>Generate downloadable QR codes</p>
        <button onclick="showQRCodeGenerator()">Generate QR</button>
      </div>
      
      <div class="channel-card">
        <h4>📧 Email Campaign</h4>
        <p>Send to your mailing list</p>
        <button onclick="showEmailCampaign()">Create Campaign</button>
      </div>
      
      <div class="channel-card">
        <h4>🌐 Social Media</h4>
        <p>Share on Facebook, Twitter, Instagram</p>
        <button onclick="showSocialSharing()">Share</button>
      </div>
      
      <div class="channel-card">
        <h4>🖼️ Embed Code</h4>
        <p>Add to your website</p>
        <button onclick="showEmbedCode()">Get Code</button>
      </div>
      
      <div class="channel-card">
        <h4>🎯 Targeted Distribution</h4>
        <p>Audience-specific links</p>
        <button onclick="showTargetedLinks()">Configure</button>
      </div>
    </div>
  `;
}
```

### QR Code Generator

**User Action**: Curator clicks "Generate QR"

**System Response:**
```typescript
function showQRCodeGenerator() {
  showModal({
    title: '📱 QR Code Generator',
    content: renderQRCodeGenerator(),
    width: 700
  });
}

function renderQRCodeGenerator() {
  const modules = getConfiguredModules();
  
  return `
    <div class="qr-generator">
      <div class="form-group">
        <label>Select Module</label>
        <select id="qr-module-select" onchange="updateQRPreview()">
          ${modules.map(m => `
            <option value="${m.publicUrl}">${m.name}</option>
          `).join('')}
        </select>
      </div>
      
      <div class="form-group">
        <label>QR Code Size</label>
        <select id="qr-size" onchange="updateQRPreview()">
          <option value="256">Small (256x256)</option>
          <option value="512" selected>Medium (512x512)</option>
          <option value="1024">Large (1024x1024)</option>
        </select>
      </div>
      
      <div class="form-group">
        <label>Include Logo</label>
        <input 
          type="checkbox" 
          id="qr-logo"
          onchange="updateQRPreview()"
        /> Add museum logo to center
      </div>
      
      <div class="qr-preview">
        <h4>Preview</h4>
        <canvas id="qr-canvas" width="512" height="512"></canvas>
      </div>
      
      <div class="qr-actions">
        <button onclick="downloadQRCode('png')" class="btn-primary">
          📥 Download PNG
        </button>
        <button onclick="downloadQRCode('svg')" class="btn-secondary">
          📥 Download SVG
        </button>
        <button onclick="downloadQRCode('pdf')" class="btn-secondary">
          📄 Download PDF
        </button>
      </div>
    </div>
  `;
}

async function updateQRPreview() {
  const url = document.getElementById('qr-module-select').value;
  const size = parseInt(document.getElementById('qr-size').value);
  const includeLogo = document.getElementById('qr-logo').checked;
  
  // Generate QR code using library (e.g., qrcode.js)
  const canvas = document.getElementById('qr-canvas');
  const ctx = canvas.getContext('2d');
  
  canvas.width = size;
  canvas.height = size;
  
  // Generate QR code
  await QRCode.toCanvas(canvas, url, {
    width: size,
    margin: 2,
    color: {
      dark: '#000000',
      light: '#FFFFFF'
    }
  });
  
  // Add logo if requested
  if (includeLogo && currentMuseum.logo) {
    const logo = new Image();
    logo.src = currentMuseum.logo;
    logo.onload = () => {
      const logoSize = size * 0.2;
      const logoX = (size - logoSize) / 2;
      const logoY = (size - logoSize) / 2;
      
      // Draw white background for logo
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(logoX - 5, logoY - 5, logoSize + 10, logoSize + 10);
      
      // Draw logo
      ctx.drawImage(logo, logoX, logoY, logoSize, logoSize);
    };
  }
}

function downloadQRCode(format) {
  const canvas = document.getElementById('qr-canvas');
  const url = document.getElementById('qr-module-select').value;
  const filename = `qr-code-${slugify(currentProject.name)}.${format}`;
  
  if (format === 'png') {
    canvas.toBlob(blob => {
      saveAs(blob, filename);
    });
  } else if (format === 'svg') {
    // Convert canvas to SVG
    const svgData = canvasToSVG(canvas, url);
    const blob = new Blob([svgData], { type: 'image/svg+xml' });
    saveAs(blob, filename);
  } else if (format === 'pdf') {
    // Generate PDF with QR code
    const pdf = new jsPDF();
    const imgData = canvas.toDataURL('image/png');
    pdf.addImage(imgData, 'PNG', 10, 10, 100, 100);
    pdf.text(url, 10, 120);
    pdf.save(filename);
  }
}
```

### Analytics Preview

```typescript
function renderAnalyticsPreview(project) {
  return `
    <div class="analytics-preview">
      <p>Once published, you'll have access to:</p>
      
      <div class="analytics-features">
        <div class="feature-item">
          <span class="feature-icon">👥</span>
          <div>
            <h5>Visitor Analytics</h5>
            <p>Track unique visitors, sessions, and engagement</p>
          </div>
        </div>
        
        <div class="feature-item">
          <span class="feature-icon">❓</span>
          <div>
            <h5>Popular Questions</h5>
            <p>See which questions visitors ask most</p>
          </div>
        </div>
        
        <div class="feature-item">
          <span class="feature-icon">📊</span>
          <div>
            <h5>Engagement Metrics</h5>
            <p>Time spent, completion rates, feedback</p>
          </div>
        </div>
        
        <div class="feature-item">
          <span class="feature-icon">🌍</span>
          <div>
            <h5>Geographic Data</h5>
            <p>Where your visitors are coming from</p>
          </div>
        </div>
      </div>
      
      ${project.publishStatus === 'published' ? `
        <button onclick="viewFullAnalytics()" class="btn-primary">
          📈 View Full Analytics
        </button>
      ` : `
        <p class="preview-note">
          Analytics will be available after publishing
        </p>
      `}
    </div>
  `;
}
```

### Publish Project Flow

**User Action**: Curator clicks "Publish Project"

**System Response:**
```typescript
async function publishProject() {
  // Pre-publish validation
  const validation = await validateProjectForPublishing();
  
  if (!validation.valid) {
    showValidationErrors(validation.errors);
    return;
  }
  
  // Confirm publish
  const confirmed = await showConfirmDialog({
    title: 'Publish Project',
    message: `Are you sure you want to publish "${currentProject.name}"?
    
Your project will be publicly accessible at:
${getPublicUrl()}

You can unpublish or update it at any time.`,
    confirmText: 'Publish',
    cancelText: 'Cancel'
  });
  
  if (!confirmed) return;
  
  // Show publishing progress
  showPublishingModal();
  
  try {
    const response = await fetch(`/api/projects/${projectId}/publish`, {
      method: 'POST'
    });
    
    if (!response.ok) {
      throw new Error('Publishing failed');
    }
    
    const result = await response.json();
    
    hidePublishingModal();
    
    // Show success with celebration
    showPublishSuccessModal(result);
    
    // Reload Step 5 to show published state
    loadStep5(projectId);
    
  } catch (error) {
    hidePublishingModal();
    showError('Failed to publish project: ' + error.message);
  }
}

function showPublishSuccessModal(result) {
  showModal({
    title: '🎉 Project Published!',
    content: `
      <div class="publish-success">
        <div class="success-animation">🚀</div>
        <h3>Your project is now live!</h3>
        
        <div class="publish-urls">
          <h4>Public URLs:</h4>
          ${result.urls.map(url => `
            <div class="url-item">
              <code>${url}</code>
              <button onclick="copyToClipboard('${url}')">Copy</button>
            </div>
          `).join('')}
        </div>
        
        <div class="next-steps">
          <h4>Next Steps:</h4>
          <ul>
            <li>Share your project using the distribution channels</li>
            <li>Monitor visitor engagement in Analytics</li>
            <li>Update content anytime and republish</li>
          </ul>
        </div>
        
        <div class="share-actions">
          <button onclick="generateQRCode('${result.urls[0]}')" class="btn-primary">
            📱 Generate QR Code
          </button>
          <button onclick="showSocialSharing()" class="btn-secondary">
            🌐 Share on Social Media
          </button>
        </div>
      </div>
    `,
    width: 600,
    actions: [
      {
        label: 'View Project',
        primary: true,
        onClick: () => {
          window.open(result.urls[0], '_blank');
          hideModal();
        }
      },
      {
        label: 'Done',
        onClick: () => hideModal()
      }
    ]
  });
}
```

### Validation Before Publishing

```typescript
async function validateProjectForPublishing() {
  const errors = [];
  
  // Check: Has answered questions
  const answeredCount = questions.filter(q => 
    q.status === 'answered' || q.status === 'answered_by_interview'
  ).length;
  
  if (answeredCount < 5) {
    errors.push({
      field: 'questions',
      message: 'You need at least 5 answered questions to publish'
    });
  }
  
  // Check: At least one module configured
  const modules = await fetchConfiguredModules(projectId);
  if (modules.length === 0) {
    errors.push({
      field: 'modules',
      message: 'You must configure at least one module (Slideshow, PWA, or Video)'
    });
  }
  
  // Check: Project has content source
  const summary = await fetchContentSummary(projectId);
  if (summary.documents === 0 && summary.webPages === 0 && summary.interviewQAs === 0) {
    errors.push({
      field: 'content',
      message: 'You must add at least one content source (document, web page, or interview)'
    });
  }
  
  return {
    valid: errors.length === 0,
    errors
  };
}

function showValidationErrors(errors) {
  showModal({
    title: '⚠️ Cannot Publish Yet',
    content: `
      <div class="validation-errors">
        <p>Please fix the following issues before publishing:</p>
        <ul>
          ${errors.map(err => `<li>${err.message}</li>`).join('')}
        </ul>
      </div>
    `,
    actions: [
      {
        label: 'OK',
        onClick: () => hideModal()
      }
    ]
  });
}
```

---

## Admin Menu - Complete UX Flow

### Overview
The Admin menu provides institution-level administrative functions including branding customization, user management, museum settings, and access control. Admin-level users can configure the overall appearance and behavior of their MuseumMind instance.

### Admin Menu Structure

**Main Navigation:**
```typescript
function renderAdminMenu() {
  return `
    <div class="admin-menu">
      <div class="admin-tabs">
        <button class="admin-tab active" data-tab="branding">🎨 Branding</button>
        <button class="admin-tab" data-tab="users">👥 Users & Roles</button>
        <button class="admin-tab" data-tab="settings">⚙️ Museum Settings</button>
        <button class="admin-tab" data-tab="integrations">🔌 Integrations</button>
        <button class="admin-tab" data-tab="billing">💳 Billing & Usage</button>
      </div>
      
      <div class="admin-content">
        <div id="admin-branding-tab" class="admin-tab-content active">
          ${renderBrandingTab()}
        </div>
        <div id="admin-users-tab" class="admin-tab-content">
          ${renderUsersTab()}
        </div>
        <div id="admin-settings-tab" class="admin-tab-content">
          ${renderSettingsTab()}
        </div>
        <div id="admin-integrations-tab" class="admin-tab-content">
          ${renderIntegrationsTab()}
        </div>
        <div id="admin-billing-tab" class="admin-tab-content">
          ${renderBillingTab()}
        </div>
      </div>
    </div>
  `;
}
```

### Admin Tab 1: Branding

**Page Load & Current Settings:**
```typescript
async function renderBrandingTab() {
  // Fetch current branding settings
  const branding = await fetch('/api/admin/branding').then(r => r.json());
  
  return `
    <div class="branding-tab">
      <h2>Museum Branding</h2>
      <p>Customize the appearance of your MuseumMind instance</p>
      
      <form id="branding-form" class="branding-form">
        <div class="form-section">
          <h3>Basic Information</h3>
          
          <div class="form-group">
            <label>Museum Name *</label>
            <input 
              type="text" 
              id="museum-name"
              value="${escapeHtml(branding.name)}"
              required
              maxlength="100"
            />
          </div>
          
          <div class="form-group">
            <label>Museum Slug (URL identifier) *</label>
            <input 
              type="text" 
              id="museum-slug"
              value="${branding.slug}"
              pattern="[a-z0-9-]+"
              required
            />
            <span class="helper-text">
              Your projects will be accessible at: https://${branding.slug}.museummind.app
            </span>
          </div>
          
          <div class="form-group">
            <label>Tagline (Optional)</label>
            <input 
              type="text" 
              id="museum-tagline"
              value="${escapeHtml(branding.tagline || '')}"
              placeholder="e.g., Discover art through AI"
              maxlength="200"
            />
          </div>
        </div>
        
        <div class="form-section">
          <h3>Visual Identity</h3>
          
          <div class="form-row">
            <div class="form-group">
              <label>Primary Brand Color</label>
              <input 
                type="color" 
                id="brand-primary-color"
                value="${branding.colors.primary}"
              />
              <input 
                type="text" 
                id="brand-primary-hex"
                value="${branding.colors.primary}"
                pattern="#[0-9A-Fa-f]{6}"
                maxlength="7"
              />
            </div>
            
            <div class="form-group">
              <label>Secondary Color</label>
              <input 
                type="color" 
                id="brand-secondary-color"
                value="${branding.colors.secondary}"
              />
              <input 
                type="text" 
                id="brand-secondary-hex"
                value="${branding.colors.secondary}"
                pattern="#[0-9A-Fa-f]{6}"
                maxlength="7"
              />
            </div>
            
            <div class="form-group">
              <label>Accent Color</label>
              <input 
                type="color" 
                id="brand-accent-color"
                value="${branding.colors.accent}"
              />
              <input 
                type="text" 
                id="brand-accent-hex"
                value="${branding.colors.accent}"
                pattern="#[0-9A-Fa-f]{6}"
                maxlength="7"
              />
            </div>
          </div>
          
          <div class="form-group">
            <label>Logo Upload</label>
            <div class="logo-upload-area">
              ${branding.logo ? `
                <div class="current-logo">
                  <img src="${branding.logo}" alt="Current logo" />
                  <button type="button" onclick="removeLogo()">Remove</button>
                </div>
              ` : ''}
              <input 
                type="file" 
                id="logo-upload"
                accept="image/png,image/jpeg,image/svg+xml"
                onchange="handleLogoUpload(this.files[0])"
              />
              <div class="upload-requirements">
                <p>Requirements:</p>
                <ul>
                  <li>Format: PNG, JPG, or SVG</li>
                  <li>Recommended size: 200x200px minimum</li>
                  <li>Max file size: 2MB</li>
                </ul>
              </div>
            </div>
          </div>
          
          <div class="form-group">
            <label>Favicon Upload (Optional)</label>
            <input 
              type="file" 
              id="favicon-upload"
              accept="image/x-icon,image/png"
              onchange="handleFaviconUpload(this.files[0])"
            />
            <span class="helper-text">32x32px ICO or PNG format</span>
          </div>
        </div>
        
        <div class="form-section">
          <h3>Typography</h3>
          
          <div class="form-group">
            <label>Primary Font</label>
            <select id="font-primary">
              <option value="inter" ${branding.fonts.primary === 'inter' ? 'selected' : ''}>Inter (Modern Sans)</option>
              <option value="roboto" ${branding.fonts.primary === 'roboto' ? 'selected' : ''}>Roboto</option>
              <option value="open-sans" ${branding.fonts.primary === 'open-sans' ? 'selected' : ''}>Open Sans</option>
              <option value="lato" ${branding.fonts.primary === 'lato' ? 'selected' : ''}>Lato</option>
              <option value="georgia" ${branding.fonts.primary === 'georgia' ? 'selected' : ''}>Georgia (Serif)</option>
              <option value="merriweather" ${branding.fonts.primary === 'merriweather' ? 'selected' : ''}>Merriweather (Serif)</option>
              <option value="playfair" ${branding.fonts.primary === 'playfair' ? 'selected' : ''}>Playfair Display</option>
            </select>
          </div>
          
          <div class="form-group">
            <label>Heading Font (Optional - defaults to primary)</label>
            <select id="font-heading">
              <option value="">Same as primary</option>
              <option value="montserrat" ${branding.fonts.heading === 'montserrat' ? 'selected' : ''}>Montserrat</option>
              <option value="raleway" ${branding.fonts.heading === 'raleway' ? 'selected' : ''}>Raleway</option>
              <option value="playfair" ${branding.fonts.heading === 'playfair' ? 'selected' : ''}>Playfair Display</option>
            </select>
          </div>
        </div>
        
        <div class="form-section">
          <h3>Social Media & Contact</h3>
          
          <div class="form-group">
            <label>Website URL</label>
            <input 
              type="url" 
              id="museum-website"
              value="${branding.website || ''}"
              placeholder="https://example.com"
            />
          </div>
          
          <div class="form-row">
            <div class="form-group">
              <label>Facebook</label>
              <input 
                type="text" 
                id="social-facebook"
                value="${branding.social?.facebook || ''}"
                placeholder="@museumname"
              />
            </div>
            
            <div class="form-group">
              <label>Twitter/X</label>
              <input 
                type="text" 
                id="social-twitter"
                value="${branding.social?.twitter || ''}"
                placeholder="@museumname"
              />
            </div>
            
            <div class="form-group">
              <label>Instagram</label>
              <input 
                type="text" 
                id="social-instagram"
                value="${branding.social?.instagram || ''}"
                placeholder="@museumname"
              />
            </div>
          </div>
          
          <div class="form-group">
            <label>Contact Email</label>
            <input 
              type="email" 
              id="contact-email"
              value="${branding.contactEmail || ''}"
              placeholder="info@museum.org"
            />
          </div>
        </div>
        
        <div class="preview-section">
          <h3>Live Preview</h3>
          <div class="branding-preview">
            <iframe 
              id="branding-preview-frame"
              src="/preview/branding"
              width="100%"
              height="600"
            ></iframe>
          </div>
        </div>
        
        <div class="form-actions">
          <button type="button" onclick="resetBranding()" class="btn-secondary">
            Reset to Defaults
          </button>
          <button type="submit" class="btn-primary">
            Save Branding Settings
          </button>
        </div>
      </form>
    </div>
  `;
}

// Handle branding form submission
document.getElementById('branding-form')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const brandingData = {
    name: document.getElementById('museum-name').value,
    slug: document.getElementById('museum-slug').value,
    tagline: document.getElementById('museum-tagline').value,
    colors: {
      primary: document.getElementById('brand-primary-hex').value,
      secondary: document.getElementById('brand-secondary-hex').value,
      accent: document.getElementById('brand-accent-hex').value
    },
    fonts: {
      primary: document.getElementById('font-primary').value,
      heading: document.getElementById('font-heading').value
    },
    website: document.getElementById('museum-website').value,
    social: {
      facebook: document.getElementById('social-facebook').value,
      twitter: document.getElementById('social-twitter').value,
      instagram: document.getElementById('social-instagram').value
    },
    contactEmail: document.getElementById('contact-email').value,
    logo: uploadedLogoId,
    favicon: uploadedFaviconId
  };
  
  try {
    const response = await fetch('/api/admin/branding', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(brandingData)
    });
    
    if (!response.ok) {
      throw new Error('Failed to save branding');
    }
    
    showSuccessNotification('Branding settings saved successfully!');
    
    // Refresh preview
    document.getElementById('branding-preview-frame').src += '';
    
  } catch (error) {
    showError('Failed to save branding: ' + error.message);
  }
});

// Real-time preview updates
['brand-primary-color', 'brand-secondary-color', 'brand-accent-color'].forEach(id => {
  document.getElementById(id)?.addEventListener('change', (e) => {
    document.getElementById(id.replace('-color', '-hex')).value = e.target.value;
    updatePreview();
  });
});

function updatePreview() {
  const iframe = document.getElementById('branding-preview-frame');
  iframe.contentWindow.postMessage({
    type: 'update-branding',
    branding: getCurrentBrandingFormData()
  }, '*');
}
```

### Admin Tab 2: Users & Roles

**User Management Interface:**
```typescript
function renderUsersTab() {
  return `
    <div class="users-tab">
      <div class="users-header">
        <h2>Users & Access Control</h2>
        <button onclick="inviteNewUser()" class="btn-primary">
          ➕ Invite User
        </button>
      </div>
      
      <div class="users-filters">
        <input 
          type="text" 
          id="user-search"
          placeholder="Search users..."
          oninput="filterUsers(this.value)"
        />
        
        <select id="role-filter" onchange="filterByRole(this.value)">
          <option value="all">All Roles</option>
          <option value="admin">Admin</option>
          <option value="curator">Curator</option>
          <option value="viewer">Viewer</option>
        </select>
        
        <select id="status-filter" onchange="filterByStatus(this.value)">
          <option value="all">All Status</option>
          <option value="active">Active</option>
          <option value="pending">Pending Invitation</option>
          <option value="suspended">Suspended</option>
        </select>
      </div>
      
      <div id="users-table-container">
        ${renderUsersTable()}
      </div>
    </div>
  `;
}

function renderUsersTable() {
  return `
    <table class="users-table">
      <thead>
        <tr>
          <th>Name</th>
          <th>Email</th>
          <th>Role</th>
          <th>Status</th>
          <th>Last Active</th>
          <th>Projects</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody id="users-table-body">
        <!-- Populated dynamically -->
      </tbody>
    </table>
  `;
}

async function inviteNewUser() {
  showModal({
    title: 'Invite New User',
    content: `
      <form id="invite-user-form">
        <div class="form-group">
          <label>Email Address *</label>
          <input 
            type="email" 
            id="invite-email"
            required
            placeholder="curator@museum.org"
          />
        </div>
        
        <div class="form-group">
          <label>First Name *</label>
          <input 
            type="text" 
            id="invite-firstname"
            required
          />
        </div>
        
        <div class="form-group">
          <label>Last Name *</label>
          <input 
            type="text" 
            id="invite-lastname"
            required
          />
        </div>
        
        <div class="form-group">
          <label>Role *</label>
          <select id="invite-role" required>
            <option value="">Select a role...</option>
            <option value="curator">Curator - Can create and manage projects</option>
            <option value="admin">Admin - Full access including user management</option>
            <option value="viewer">Viewer - Read-only access</option>
          </select>
        </div>
        
        <div class="form-group">
          <label>
            <input type="checkbox" id="invite-send-email" checked />
            Send invitation email
          </label>
        </div>
      </form>
    `,
    actions: [
      { label: 'Cancel', onClick: () => hideModal() },
      { 
        label: 'Send Invitation', 
        primary: true, 
        onClick: () => submitUserInvitation() 
      }
    ]
  });
}

async function submitUserInvitation() {
  const inviteData = {
    email: document.getElementById('invite-email').value,
    firstName: document.getElementById('invite-firstname').value,
    lastName: document.getElementById('invite-lastname').value,
    role: document.getElementById('invite-role').value,
    sendEmail: document.getElementById('invite-send-email').checked
  };
  
  try {
    const response = await fetch('/api/admin/users/invite', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(inviteData)
    });
    
    if (!response.ok) {
      throw new Error('Failed to send invitation');
    }
    
    hideModal();
    showSuccessNotification('Invitation sent successfully!');
    
    // Refresh users table
    refreshUsersTable();
    
  } catch (error) {
    showError('Failed to invite user: ' + error.message);
  }
}
```

### Admin Tab 3: Museum Settings

**Global Settings Configuration:**
```typescript
function renderSettingsTab() {
  return `
    <div class="settings-tab">
      <h2>Museum Settings</h2>
      
      <div class="settings-sections">
        <div class="settings-section">
          <h3>General Settings</h3>
          
          <div class="form-group">
            <label>Default Language</label>
            <select id="default-language">
              <option value="en">English</option>
              <option value="es">Spanish</option>
              <option value="fr">French</option>
              <option value="de">German</option>
              <option value="it">Italian</option>
            </select>
          </div>
          
          <div class="form-group">
            <label>Timezone</label>
            <select id="timezone">
              <option value="America/New_York">Eastern Time (ET)</option>
              <option value="America/Chicago">Central Time (CT)</option>
              <option value="America/Denver">Mountain Time (MT)</option>
              <option value="America/Los_Angeles">Pacific Time (PT)</option>
              <option value="Europe/London">London (GMT)</option>
              <option value="Europe/Paris">Paris (CET)</option>
            </select>
          </div>
          
          <div class="form-group">
            <label>Date Format</label>
            <select id="date-format">
              <option value="MM/DD/YYYY">MM/DD/YYYY (US)</option>
              <option value="DD/MM/YYYY">DD/MM/YYYY (EU)</option>
              <option value="YYYY-MM-DD">YYYY-MM-DD (ISO)</option>
            </select>
          </div>
        </div>
        
        <div class="settings-section">
          <h3>Project Defaults</h3>
          
          <div class="form-group">
            <label>Default Target Audience</label>
            <select id="default-audience">
              <option value="general">General Public</option>
              <option value="students-k12">Students (K-12)</option>
              <option value="university">University Students</option>
              <option value="researchers">Researchers</option>
              <option value="enthusiasts">Art Enthusiasts</option>
            </select>
          </div>
          
          <div class="form-group">
            <label>Questions Per Audience Level</label>
            <input 
              type="number" 
              id="questions-per-audience"
              value="25"
              min="10"
              max="50"
            />
            <span class="helper-text">
              How many questions to generate for each audience level (casual, informed, scholar)
            </span>
          </div>
          
          <div class="form-group">
            <label>Default Answer Length (words)</label>
            <div class="range-inputs">
              <input type="number" id="min-answer-words" value="140" min="50" max="200" />
              <span>to</span>
              <input type="number" id="max-answer-words" value="180" min="50" max="200" />
            </div>
            <span class="helper-text">
              Recommended: 150-180 words for optimal video generation
            </span>
          </div>
        </div>
        
        <div class="settings-section">
          <h3>Privacy & Visibility</h3>
          
          <div class="form-group">
            <label>
              <input type="checkbox" id="allow-public-projects" checked />
              Allow public projects (visible to anyone with the link)
            </label>
          </div>
          
          <div class="form-group">
            <label>
              <input type="checkbox" id="require-login-for-analytics" checked />
              Require login to view analytics
            </label>
          </div>
          
          <div class="form-group">
            <label>
              <input type="checkbox" id="show-museum-branding" checked />
              Show museum branding on public projects
            </label>
          </div>
        </div>
        
        <div class="settings-section">
          <h3>Email Notifications</h3>
          
          <div class="form-group">
            <label>
              <input type="checkbox" id="notify-project-created" checked />
              Notify admins when projects are created
            </label>
          </div>
          
          <div class="form-group">
            <label>
              <input type="checkbox" id="notify-project-published" checked />
              Notify admins when projects are published
            </label>
          </div>
          
          <div class="form-group">
            <label>
              <input type="checkbox" id="notify-errors" checked />
              Notify admins of system errors
            </label>
          </div>
        </div>
      </div>
      
      <div class="settings-actions">
        <button onclick="saveSettings()" class="btn-primary">
          Save Settings
        </button>
      </div>
    </div>
  `;
}
```

---

## System Menu - Complete UX Flow

### Overview
The System menu provides deep technical insights and configuration for MuseumMind, including analytics, system status, performance monitoring, API configuration, data quality metrics, and **the new Project Type Creator** for defining custom project types with dynamic prompt generation.

### System Menu Structure

**Main Navigation:**
```typescript
function renderSystemMenu() {
  return `
    <div class="system-menu">
      <div class="system-tabs">
        <button class="system-tab active" data-tab="analytics">📊 Analytics</button>
        <button class="system-tab" data-tab="status">🟢 Status</button>
        <button class="system-tab" data-tab="performance">⚡ Performance</button>
        <button class="system-tab" data-tab="configuration">⚙️ Configuration</button>
        <button class="system-tab" data-tab="data-quality">📈 Data Quality</button>
        <button class="system-tab" data-tab="project-types">🎯 Project Types</button>
      </div>
      
      <div class="system-content">
        <div id="system-analytics-tab" class="system-tab-content active">
          ${renderSystemAnalyticsTab()}
        </div>
        <div id="system-status-tab" class="system-tab-content">
          ${renderSystemStatusTab()}
        </div>
        <div id="system-performance-tab" class="system-tab-content">
          ${renderSystemPerformanceTab()}
        </div>
        <div id="system-configuration-tab" class="system-tab-content">
          ${renderSystemConfigurationTab()}
        </div>
        <div id="system-data-quality-tab" class="system-tab-content">
          ${renderDataQualityTab()}
        </div>
        <div id="system-project-types-tab" class="system-tab-content">
          ${renderProjectTypesTab()}
        </div>
      </div>
    </div>
  `;
}
```

### System Tab 1: Analytics

**System Performance Metrics:**
```typescript
function renderSystemAnalyticsTab() {
  return `
    <div class="system-analytics-tab">
      <h2>System Performance Metrics</h2>
      
      <div class="metrics-grid">
        <div class="metric-card">
          <h3>Total Sessions</h3>
          <div class="metric-value" id="total-sessions">-</div>
          <div class="metric-change">+12.3% from last month</div>
        </div>
        
        <div class="metric-card">
          <h3>Total Queries</h3>
          <div class="metric-value" id="total-queries">-</div>
          <div class="metric-change">+8.7% from last month</div>
        </div>
        
        <div class="metric-card">
          <h3>Error Rate</h3>
          <div class="metric-value" id="error-rate">-</div>
          <div class="metric-change error">-0.3% from last month</div>
        </div>
        
        <div class="metric-card">
          <h3>System Uptime</h3>
          <div class="metric-value" id="uptime">99.8%</div>
          <div class="metric-change">Last 30 days</div>
        </div>
      </div>
      
      <div class="analytics-section">
        <h3>API Costs by Service</h3>
        <table class="costs-table">
          <thead>
            <tr>
              <th>Service</th>
              <th>API Calls</th>
              <th>Total Cost</th>
              <th>Avg Cost/Call</th>
              <th>Trend</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>OpenAI (GPT-4o)</td>
              <td id="openai-calls">-</td>
              <td id="openai-cost">-</td>
              <td id="openai-avg">-</td>
              <td><span class="trend up">↑ 5%</span></td>
            </tr>
            <tr>
              <td>OpenAI (Embeddings)</td>
              <td id="embeddings-calls">-</td>
              <td id="embeddings-cost">-</td>
              <td id="embeddings-avg">-</td>
              <td><span class="trend down">↓ 2%</span></td>
            </tr>
            <tr>
              <td>HeyGen (Video)</td>
              <td id="heygen-calls">-</td>
              <td id="heygen-cost">-</td>
              <td id="heygen-avg">-</td>
              <td><span class="trend up">↑ 12%</span></td>
            </tr>
            <tr>
              <td>ElevenLabs (TTS)</td>
              <td id="elevenlabs-calls">-</td>
              <td id="elevenlabs-cost">-</td>
              <td id="elevenlabs-avg">-</td>
              <td><span class="trend neutral">→ 0%</span></td>
            </tr>
            <tr>
              <td>Pinecone (Vector DB)</td>
              <td id="pinecone-calls">-</td>
              <td id="pinecone-cost">-</td>
              <td id="pinecone-avg">-</td>
              <td><span class="trend down">↓ 1%</span></td>
            </tr>
          </tbody>
        </table>
      </div>
      
      <div class="analytics-section">
        <h3>Recent Error Logs</h3>
        <div id="error-logs-container">
          ${renderErrorLogs()}
        </div>
      </div>
    </div>
  `;
}
```

### System Tab 2: Status

**System Health Dashboard:**
```typescript
function renderSystemStatusTab() {
  return `
    <div class="system-status-tab">
      <h2>System Status</h2>
      
      <div class="status-overview">
        <div class="status-indicator all-systems-operational">
          <div class="status-icon">✓</div>
          <div class="status-text">All Systems Operational</div>
        </div>
      </div>
      
      <div class="status-section">
        <h3>System Statistics</h3>
        <table class="stats-table">
          <tr>
            <td>MuseumMind Version</td>
            <td><strong>v2.0.5</strong></td>
          </tr>
          <tr>
            <td>Environment</td>
            <td><strong id="environment">Production</strong></td>
          </tr>
          <tr>
            <td>System Uptime</td>
            <td><strong id="system-uptime">-</strong></td>
          </tr>
          <tr>
            <td>Database Status</td>
            <td><span class="status-badge healthy">Healthy</span></td>
          </tr>
          <tr>
            <td>Cache Status</td>
            <td><span class="status-badge healthy">Healthy</span></td>
          </tr>
        </table>
      </div>
      
      <div class="status-section">
        <h3>Resource Usage</h3>
        
        <div class="resource-item">
          <div class="resource-header">
            <span>Memory Usage</span>
            <span id="memory-usage-value">-</span>
          </div>
          <div class="progress-bar">
            <div class="progress-fill" id="memory-usage-bar"></div>
          </div>
        </div>
        
        <div class="resource-item">
          <div class="resource-header">
            <span>Storage Usage</span>
            <span id="storage-usage-value">-</span>
          </div>
          <div class="progress-bar">
            <div class="progress-fill" id="storage-usage-bar"></div>
          </div>
        </div>
        
        <div class="resource-item">
          <div class="resource-header">
            <span>Database Connections</span>
            <span id="db-connections-value">-</span>
          </div>
          <div class="progress-bar">
            <div class="progress-fill" id="db-connections-bar"></div>
          </div>
        </div>
      </div>
      
      <div class="status-section">
        <h3>External Service Health</h3>
        <table class="services-table">
          <tr>
            <td>OpenAI API</td>
            <td><span class="status-dot green"></span> Operational</td>
            <td>Latency: 120ms</td>
          </tr>
          <tr>
            <td>Pinecone</td>
            <td><span class="status-dot green"></span> Operational</td>
            <td>Latency: 45ms</td>
          </tr>
          <tr>
            <td>HeyGen</td>
            <td><span class="status-dot green"></span> Operational</td>
            <td>Latency: 230ms</td>
          </tr>
          <tr>
            <td>ElevenLabs</td>
            <td><span class="status-dot green"></span> Operational</td>
            <td>Latency: 180ms</td>
          </tr>
        </table>
      </div>
      
      <div class="status-section">
        <h3>System Limits</h3>
        <table class="limits-table">
          <tr>
            <td>Max Projects per Museum</td>
            <td><strong>Unlimited</strong></td>
          </tr>
          <tr>
            <td>Max Documents per Project</td>
            <td><strong>100</strong></td>
          </tr>
          <tr>
            <td>Max File Upload Size</td>
            <td><strong>50 MB</strong></td>
          </tr>
          <tr>
            <td>Max Questions per Project</td>
            <td><strong>500</strong></td>
          </tr>
          <tr>
            <td>Vector Index Capacity</td>
            <td><strong>10,000,000 vectors</strong></td>
          </tr>
        </table>
      </div>
    </div>
  `;
}
```

### System Tab 6: Project Types Creator (INTERNAL TOOL)

**Overview:**
This is an **internal MuseumMind team tool** (not accessible to museums) for creating and managing project types. The workflow:
1. MuseumMind team creates project type in System menu
2. Team defines dynamic fields
3. Team hand-builds AI prompt templates
4. Project type is pushed to all museums' "Create Project" dropdown
5. Museums use the pre-defined types when creating projects

**Project Types Management Interface:**
```typescript
function renderProjectTypesTab() {
  // Check if user has system-level access (not just museum admin)
  if (!req.user.isSystemAdmin) {
    return `
      <div class="access-denied">
        <h3>⚠️ System Administrator Access Required</h3>
        <p>This section is only accessible to MuseumMind system administrators.</p>
      </div>
    `;
  }
  
  return `
    <div class="project-types-tab">
      <div class="types-header">
        <div class="header-content">
          <h2>🎯 Project Type Management</h2>
          <p class="internal-tool-notice">
            <strong>Internal Tool:</strong> Define project types and prompt templates. 
            Types created here become available in all museums' "Create Project" dropdown.
          </p>
        </div>
        <button onclick="createNewProjectType()" class="btn-primary">
          ➕ Create New Project Type
        </button>
      </div>
      
      <div class="workflow-reminder">
        <h4>Workflow:</h4>
        <ol>
          <li>Create project type with dynamic fields</li>
          <li>Hand-build AI prompt template with variable placeholders</li>
          <li>Test prompt generation with sample data</li>
          <li>Publish to make available to all museums</li>
          <li>Museums select type when creating projects → prompts auto-generate questions</li>
        </ol>
      </div>
      
      <div class="types-list">
        <h3>Existing Project Types (${getProjectTypesCount()})</h3>
        
        <div class="types-grid">
          ${renderProjectTypesList()}
        </div>
      </div>
    </div>
  `;
}

function renderProjectTypesList() {
  // Fetch all project types from system database
  const projectTypes = getAllProjectTypes(); // Global, not museum-specific
  
  // Group by status
  const published = projectTypes.filter(t => t.status === 'published');
  const draft = projectTypes.filter(t => t.status === 'draft');
  
  return `
    <div class="published-types">
      <h4>Published Types <span class="type-count">(${published.length})</span></h4>
      <p class="section-description">These types are available to all museums in the "Create Project" dropdown</p>
      <table class="types-table">
        <thead>
          <tr>
            <th width="50">Icon</th>
            <th width="25%">Name</th>
            <th width="20%">Fields</th>
            <th width="15%">Usage</th>
            <th width="15%">Last Modified</th>
            <th width="20%">Actions</th>
          </tr>
        </thead>
        <tbody>
          ${published.map(type => renderProjectTypeRow(type)).join('')}
        </tbody>
      </table>
    </div>
    
    ${draft.length > 0 ? `
      <div class="draft-types">
        <h4>Draft Types <span class="type-count">(${draft.length})</span></h4>
        <p class="section-description">Work-in-progress types not yet available to museums</p>
        <table class="types-table">
          <thead>
            <tr>
              <th width="50">Icon</th>
              <th width="25%">Name</th>
              <th width="20%">Fields</th>
              <th width="15%">Created By</th>
              <th width="15%">Last Modified</th>
              <th width="20%">Actions</th>
            </tr>
          </thead>
          <tbody>
            ${draft.map(type => renderProjectTypeRow(type)).join('')}
          </tbody>
        </table>
      </div>
    ` : ''}
    
    ${published.length === 0 && draft.length === 0 ? `
      <div class="empty-state">
        <p>No project types defined yet. Click "Create New Project Type" to get started.</p>
      </div>
    ` : ''}
  `;
}

function renderProjectTypeRow(type) {
  const fieldNames = type.fields.map(f => f.name).join(', ');
  
  return `
    <tr class="type-row">
      <td><span class="type-icon-cell">${type.icon}</span></td>
      <td>
        <strong>${type.name}</strong>
        <br/>
        <span class="type-slug">${type.slug}</span>
      </td>
      <td>
        <span class="field-count">${type.fields.length} field${type.fields.length > 1 ? 's' : ''}</span>
        <div class="field-names-tooltip">${fieldNames}</div>
      </td>
      <td>
        ${type.status === 'published' ? `
          <span class="usage-count">${type.usageCount} project${type.usageCount !== 1 ? 's' : ''}</span>
        ` : `
          <span class="draft-badge">Draft</span>
        `}
      </td>
      <td>
        ${type.status === 'published' ? formatDate(type.updatedAt) : type.createdBy}
      </td>
      <td>
        <div class="row-actions">
          <button onclick="viewProjectTypeDetails('${type.id}')" title="View Details">
            👁️
          </button>
          <button onclick="editProjectType('${type.id}')" title="Edit">
            ✏️
          </button>
          <button onclick="testProjectType('${type.id}')" title="Test Prompt">
            🧪
          </button>
          ${type.status === 'draft' ? `
            <button onclick="publishProjectType('${type.id}')" title="Publish to Museums" class="publish-btn">
              🚀
            </button>
          ` : `
            <button onclick="unpublishProjectType('${type.id}')" title="Unpublish">
              📴
            </button>
          `}
          ${type.usageCount === 0 ? `
            <button onclick="deleteProjectType('${type.id}')" title="Delete" class="danger">
              🗑️
            </button>
          ` : ''}
        </div>
      </td>
    </tr>
  `;
}

function renderProjectTypeCard(type) {
  return `
    <div class="project-type-card ${type.builtin ? 'builtin' : 'custom'}">
      <div class="type-header">
        <span class="type-icon">${type.icon}</span>
        <h4>${type.name}</h4>
        ${type.builtin ? '<span class="builtin-badge">Built-in</span>' : ''}
      </div>
      
      <div class="type-meta">
        <p class="type-fields">
          <strong>Fields:</strong> ${type.fields.join(', ')}
        </p>
        <p class="type-usage">
          Used in <strong>${type.usageCount}</strong> project${type.usageCount !== 1 ? 's' : ''}
        </p>
      </div>
      
      <div class="type-actions">
        <button onclick="viewProjectTypeDetails('${type.id}')" class="btn-secondary">
          View Details
        </button>
        ${!type.builtin ? `
          <button onclick="editProjectType('${type.id}')" class="btn-secondary">
            Edit
          </button>
          <button onclick="deleteProjectType('${type.id}')" class="btn-danger">
            Delete
          </button>
        ` : ''}
      </div>
    </div>
  `;
}
```

**Create New Project Type Flow:**
```typescript
async function createNewProjectType() {
  showModal({
    title: '➕ Create New Project Type',
    content: renderProjectTypeCreatorForm(),
    width: 900,
    actions: [
      { label: 'Cancel', onClick: () => hideModal() },
      { 
        label: 'Create Project Type', 
        primary: true, 
        onClick: () => submitNewProjectType() 
      }
    ]
  });
}

function renderProjectTypeCreatorForm() {
  return `
    <div class="project-type-creator">
      <form id="project-type-form">
        <div class="form-section">
          <h3>Basic Information</h3>
          
          <div class="form-group">
            <label>Project Type Name *</label>
            <input 
              type="text" 
              id="type-name"
              placeholder="e.g., Virtual Tour, Audio Guide, Educational Series"
              required
              maxlength="100"
            />
            <span class="helper-text">
              This will appear in the project creation dropdown
            </span>
          </div>
          
          <div class="form-group">
            <label>Type Identifier (slug) *</label>
            <input 
              type="text" 
              id="type-slug"
              pattern="[a-z0-9-]+"
              placeholder="e.g., virtual-tour"
              required
            />
            <span class="helper-text">
              Lowercase letters, numbers, and hyphens only. Auto-generated from name.
            </span>
          </div>
          
          <div class="form-group">
            <label>Icon (emoji)</label>
            <input 
              type="text" 
              id="type-icon"
              placeholder="🎯"
              maxlength="2"
            />
          </div>
          
          <div class="form-group">
            <label>Description</label>
            <textarea 
              id="type-description"
              rows="3"
              placeholder="Brief description of this project type..."
            ></textarea>
          </div>
        </div>
        
        <div class="form-section">
          <h3>Dynamic Fields</h3>
          <p>Define what information should be collected when creating this type of project</p>
          
          <div id="dynamic-fields-container">
            <div class="field-item" data-field-index="0">
              <div class="field-row">
                <div class="form-group">
                  <label>Field Name</label>
                  <input 
                    type="text" 
                    class="field-name"
                    placeholder="e.g., tourTheme, guideSubject"
                    required
                  />
                </div>
                
                <div class="form-group">
                  <label>Field Label</label>
                  <input 
                    type="text" 
                    class="field-label"
                    placeholder="e.g., Tour Theme, Guide Subject"
                    required
                  />
                </div>
                
                <div class="form-group">
                  <label>Field Type</label>
                  <select class="field-type">
                    <option value="text">Text</option>
                    <option value="textarea">Text Area</option>
                    <option value="number">Number</option>
                    <option value="select">Dropdown</option>
                  </select>
                </div>
                
                <div class="form-group">
                  <label>Required?</label>
                  <input type="checkbox" class="field-required" checked />
                </div>
                
                <button type="button" onclick="removeField(0)" class="btn-icon">🗑️</button>
              </div>
              
              <div class="form-group">
                <label>Placeholder Text</label>
                <input 
                  type="text" 
                  class="field-placeholder"
                  placeholder="e.g., Enter the main theme of your tour..."
                />
              </div>
            </div>
          </div>
          
          <button type="button" onclick="addDynamicField()" class="btn-secondary">
            ➕ Add Field
          </button>
        </div>
        
        <div class="form-section">
          <h3>AI Prompt Template</h3>
          <p>Define the prompt template that will generate questions for this project type</p>
          
          <div class="prompt-builder">
            <div class="form-group">
              <label>Prompt Template *</label>
              <textarea 
                id="prompt-template"
                rows="12"
                required
                placeholder="Enter the GPT prompt template. Use {{fieldName}} to insert dynamic values from the fields above."
              ></textarea>
              
              <div class="prompt-help">
                <h4>Available Variables:</h4>
                <div id="available-variables">
                  <code>{{projectName}}</code> - The project name<br/>
                  <code>{{targetAudience}}</code> - Selected target audience<br/>
                  <span id="custom-variables">
                    <!-- Dynamically populated based on defined fields -->
                  </span>
                </div>
                
                <h4>Example Template:</h4>
                <pre class="example-prompt">I am building a conversational AI application focused on {{tourTheme}}. 

Please create 3 lists of 25 questions and 1-2 paragraph answers for each question related to {{tourTheme}} for the following audiences:

1. Casual viewers - visitors encountering this topic for the first time
2. Informed viewers - users with working knowledge of the subject
3. Scholarly viewers - experts with deep understanding

Each answer should be 150-180 words and provide accurate, engaging information.</pre>
              </div>
            </div>
            
            <div class="form-group">
              <label>
                <input type="checkbox" id="use-advanced-prompting" />
                Use advanced prompting (system + user messages)
              </label>
            </div>
            
            <div id="advanced-prompting-section" style="display: none;">
              <div class="form-group">
                <label>System Message</label>
                <textarea 
                  id="system-message"
                  rows="4"
                  placeholder="You are an expert museum educator..."
                ></textarea>
              </div>
            </div>
          </div>
        </div>
        
        <div class="form-section">
          <h3>Preview & Test</h3>
          
          <button type="button" onclick="testPromptGeneration()" class="btn-secondary">
            🧪 Test Prompt Generation
          </button>
          
          <div id="prompt-preview" class="prompt-preview">
            <h4>Generated Prompt Preview:</h4>
            <div id="prompt-preview-content">
              Enter values in the form above to see the generated prompt
            </div>
          </div>
        </div>
      </form>
    </div>
  `;
}

// Auto-generate slug from name
document.addEventListener('input', (e) => {
  if (e.target.id === 'type-name') {
    const slug = e.target.value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    document.getElementById('type-slug').value = slug;
    
    // Update available variables
    updateAvailableVariables();
  }
});

// Add dynamic field
let fieldIndex = 1;
function addDynamicField() {
  const container = document.getElementById('dynamic-fields-container');
  
  const fieldHTML = `
    <div class="field-item" data-field-index="${fieldIndex}">
      <div class="field-row">
        <div class="form-group">
          <label>Field Name</label>
          <input 
            type="text" 
            class="field-name"
            placeholder="camelCase identifier"
            required
          />
        </div>
        
        <div class="form-group">
          <label>Field Label</label>
          <input 
            type="text" 
            class="field-label"
            placeholder="Display label"
            required
          />
        </div>
        
        <div class="form-group">
          <label>Field Type</label>
          <select class="field-type">
            <option value="text">Text</option>
            <option value="textarea">Text Area</option>
            <option value="number">Number</option>
            <option value="select">Dropdown</option>
          </select>
        </div>
        
        <div class="form-group">
          <label>Required?</label>
          <input type="checkbox" class="field-required" checked />
        </div>
        
        <button type="button" onclick="removeField(${fieldIndex})" class="btn-icon">🗑️</button>
      </div>
      
      <div class="form-group">
        <label>Placeholder Text</label>
        <input 
          type="text" 
          class="field-placeholder"
          placeholder="Helper text for users"
        />
      </div>
    </div>
  `;
  
  container.insertAdjacentHTML('beforeend', fieldHTML);
  fieldIndex++;
  
  updateAvailableVariables();
}

function removeField(index) {
  const field = document.querySelector(`[data-field-index="${index}"]`);
  if (field) {
    field.remove();
    updateAvailableVariables();
  }
}

function updateAvailableVariables() {
  const fields = document.querySelectorAll('.field-name');
  const customVarsEl = document.getElementById('custom-variables');
  
  if (fields.length === 0) {
    customVarsEl.innerHTML = '<em>Add fields above to use custom variables</em>';
    return;
  }
  
  const variables = Array.from(fields)
    .map(field => field.value)
    .filter(name => name)
    .map(name => `<code>{{${name}}}</code>`)
    .join('<br/>');
  
  customVarsEl.innerHTML = variables || '<em>Enter field names to see variables</em>';
}

// Test prompt generation
function testPromptGeneration() {
  const template = document.getElementById('prompt-template').value;
  const fields = gatherFieldValues();
  
  // Replace variables in template
  let generatedPrompt = template;
  
  // Replace built-in variables
  generatedPrompt = generatedPrompt.replace('{{projectName}}', 'Example Project Name');
  generatedPrompt = generatedPrompt.replace('{{targetAudience}}', 'General Public');
  
  // Replace custom variables
  fields.forEach(field => {
    const regex = new RegExp(`\\{\\{${field.name}\\}\\}`, 'g');
    generatedPrompt = generatedPrompt.replace(regex, field.testValue || `[${field.label}]`);
  });
  
  // Display preview
  const previewEl = document.getElementById('prompt-preview-content');
  previewEl.innerHTML = `<pre>${escapeHtml(generatedPrompt)}</pre>`;
  
  // Scroll to preview
  previewEl.scrollIntoView({ behavior: 'smooth' });
}

function gatherFieldValues() {
  const fields = [];
  document.querySelectorAll('.field-item').forEach(item => {
    const name = item.querySelector('.field-name').value;
    const label = item.querySelector('.field-label').value;
    const type = item.querySelector('.field-type').value;
    const required = item.querySelector('.field-required').checked;
    const placeholder = item.querySelector('.field-placeholder').value;
    
    if (name && label) {
      fields.push({
        name,
        label,
        type,
        required,
        placeholder,
        testValue: `Example ${label}`
      });
    }
  });
  
  return fields;
}

// Submit new project type
async function submitNewProjectType() {
  const typeData = {
    name: document.getElementById('type-name').value,
    slug: document.getElementById('type-slug').value,
    icon: document.getElementById('type-icon').value,
    description: document.getElementById('type-description').value,
    fields: gatherFieldValues(),
    promptTemplate: document.getElementById('prompt-template').value,
    useAdvancedPrompting: document.getElementById('use-advanced-prompting').checked,
    systemMessage: document.getElementById('system-message')?.value
  };
  
  // Validate
  if (!typeData.name || !typeData.slug || !typeData.promptTemplate) {
    showError('Please fill in all required fields');
    return;
  }
  
  if (typeData.fields.length === 0) {
    showError('Please define at least one dynamic field');
    return;
  }
  
  // Check for undefined variables in template
  const templateVars = typeData.promptTemplate.match(/\{\{(\w+)\}\}/g) || [];
  const definedVars = ['projectName', 'targetAudience', ...typeData.fields.map(f => f.name)];
  const undefinedVars = templateVars
    .map(v => v.replace(/\{\{|\}\}/g, ''))
    .filter(v => !definedVars.includes(v));
  
  if (undefinedVars.length > 0) {
    showError(`Undefined variables in template: ${undefinedVars.join(', ')}`);
    return;
  }
  
  try {
    const response = await fetch('/api/system/project-types', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(typeData)
    });
    
    if (!response.ok) {
      throw new Error('Failed to create project type');
    }
    
    hideModal();
    showSuccessNotification('Project type created successfully!');
    
    // Refresh project types list
    refreshProjectTypesTab();
    
  } catch (error) {
    showError('Failed to create project type: ' + error.message);
  }
}
```

**View Project Type Details:**
```typescript
async function viewProjectTypeDetails(typeId) {
  const projectType = await fetchProjectType(typeId);
  
  showModal({
    title: `${projectType.icon} ${projectType.name}`,
    content: `
      <div class="project-type-details">
        <div class="detail-section">
          <h3>Basic Information</h3>
          <table class="detail-table">
            <tr>
              <td>Type ID:</td>
              <td><code>${projectType.slug}</code></td>
            </tr>
            <tr>
              <td>Description:</td>
              <td>${projectType.description || '<em>No description</em>'}</td>
            </tr>
            <tr>
              <td>Created:</td>
              <td>${formatDate(projectType.createdAt)}</td>
            </tr>
            <tr>
              <td>Usage:</td>
              <td>${projectType.usageCount} project(s)</td>
            </tr>
          </table>
        </div>
        
        <div class="detail-section">
          <h3>Dynamic Fields (${projectType.fields.length})</h3>
          <table class="fields-table">
            <thead>
              <tr>
                <th>Field Name</th>
                <th>Label</th>
                <th>Type</th>
                <th>Required</th>
              </tr>
            </thead>
            <tbody>
              ${projectType.fields.map(field => `
                <tr>
                  <td><code>${field.name}</code></td>
                  <td>${field.label}</td>
                  <td>${field.type}</td>
                  <td>${field.required ? '✓' : '-'}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        
        <div class="detail-section">
          <h3>Prompt Template</h3>
          <pre class="prompt-display">${escapeHtml(projectType.promptTemplate)}</pre>
        </div>
        
        ${projectType.systemMessage ? `
          <div class="detail-section">
            <h3>System Message</h3>
            <pre class="prompt-display">${escapeHtml(projectType.systemMessage)}</pre>
          </div>
        ` : ''}
        
        <div class="detail-section">
          <h3>Example Prompt</h3>
          <p>Here's what the prompt looks like with sample data:</p>
          <pre class="example-prompt">${generateExamplePrompt(projectType)}</pre>
        </div>
      </div>
    `,
    width: 800,
    actions: [
      {
        label: 'Close',
        onClick: () => hideModal()
      },
      ...(!projectType.builtin ? [
        {
          label: 'Edit',
          onClick: () => {
            hideModal();
            editProjectType(typeId);
          }
        }
      ] : [])
    ]
  });
}

function generateExamplePrompt(projectType) {
  let prompt = projectType.promptTemplate;
  
  // Replace built-in variables
  prompt = prompt.replace(/\{\{projectName\}\}/g, 'Example Project');
  prompt = prompt.replace(/\{\{targetAudience\}\}/g, 'General Public');
  
  // Replace custom field variables
  projectType.fields.forEach(field => {
    const regex = new RegExp(`\\{\\{${field.name}\\}\\}`, 'g');
    prompt = prompt.replace(regex, `Example ${field.label}`);
  });
  
  return prompt;
}
```

**Publish Project Type Flow:**
```typescript
async function publishProjectType(typeId) {
  const confirmed = await showConfirmDialog({
    title: 'Publish Project Type',
    message: `Are you sure you want to publish this project type?
    
Once published, it will appear in the "Create Project" dropdown for ALL museums.
Museums will be able to select this type when creating new projects.`,
    confirmText: 'Publish',
    cancelText: 'Cancel'
  });
  
  if (!confirmed) return;
  
  try {
    const response = await fetch(`/api/system/project-types/${typeId}/publish`, {
      method: 'POST'
    });
    
    if (!response.ok) {
      throw new Error('Failed to publish project type');
    }
    
    showSuccessNotification('Project type published successfully!');
    refreshProjectTypesTab();
    
  } catch (error) {
    showError('Failed to publish: ' + error.message);
  }
}

async function unpublishProjectType(typeId) {
  const projectType = await fetchProjectType(typeId);
  
  const confirmed = await showConfirmDialog({
    title: 'Unpublish Project Type',
    message: `Are you sure you want to unpublish "${projectType.name}"?
    
This will remove it from museums' "Create Project" dropdown.
Existing projects using this type will NOT be affected (${projectType.usageCount} projects).`,
    confirmText: 'Unpublish',
    cancelText: 'Cancel'
  });
  
  if (!confirmed) return;
  
  try {
    const response = await fetch(`/api/system/project-types/${typeId}/unpublish`, {
      method: 'POST'
    });
    
    if (!response.ok) {
      throw new Error('Failed to unpublish project type');
    }
    
    showSuccessNotification('Project type unpublished');
    refreshProjectTypesTab();
    
  } catch (error) {
    showError('Failed to unpublish: ' + error.message);
  }
}
```

**Backend: Save Project Type (System Admin Only):**
```typescript
// POST /api/system/project-types
app.post('/api/system/project-types', requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    // NOTE: This is NOT scoped to museumId - these are GLOBAL project types
    const projectTypeData = insertProjectTypeSchema.parse(req.body);
    
    // Check for duplicate slug (global check, not museum-specific)
    const existing = await db.select()
      .from(projectTypes)
      .where(eq(projectTypes.slug, projectTypeData.slug))
      .limit(1);
    
    if (existing.length > 0) {
      return res.status(400).json({ 
        error: 'A project type with this slug already exists' 
      });
    }
    
    // Create project type (saved as draft initially)
    const newType = await db.insert(projectTypes).values({
      ...projectTypeData,
      status: 'draft', // Start as draft, must be published to be available
      createdBy: req.user.id,
      createdAt: new Date(),
      updatedAt: new Date()
    }).returning();
    
    res.json({
      success: true,
      projectType: newType[0]
    });
    
  } catch (error) {
    console.error('Failed to create project type:', error);
    res.status(500).json({ error: 'Failed to create project type' });
  }
});

// POST /api/system/project-types/:id/publish
app.post('/api/system/project-types/:id/publish', requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Update status to published
    const updated = await db.update(projectTypes)
      .set({ 
        status: 'published',
        publishedAt: new Date(),
        updatedAt: new Date()
      })
      .where(eq(projectTypes.id, id))
      .returning();
    
    if (updated.length === 0) {
      return res.status(404).json({ error: 'Project type not found' });
    }
    
    res.json({
      success: true,
      projectType: updated[0]
    });
    
  } catch (error) {
    console.error('Failed to publish project type:', error);
    res.status(500).json({ error: 'Failed to publish project type' });
  }
});

// Middleware: Require system admin (not just museum admin)
function requireSystemAdmin(req, res, next) {
  if (!req.user || !req.user.isSystemAdmin) {
    return res.status(403).json({ 
      error: 'System administrator access required' 
    });
  }
  next();
}
```

**Database Schema for Project Types (GLOBAL, not museum-scoped):**
```typescript
// shared/schema.ts
export const projectTypes = pgTable('project_types', {
  id: varchar('id').primaryKey().default(sql`gen_random_uuid()`),
  
  // NOTE: NO museumId - these are GLOBAL project types available to all museums
  
  // Basic info
  name: varchar('name', { length: 100 }).notNull(),
  slug: varchar('slug', { length: 100 }).notNull().unique(),
  icon: varchar('icon', { length: 10 }),
  description: text('description'),
  category: varchar('category', { length: 50 }), // e.g., 'exhibition', 'collection', 'education'
  
  // Dynamic fields definition (JSON array)
  // Example: [{ name: 'artistName', label: 'Artist Name', type: 'text', required: true, placeholder: '...' }]
  fields: jsonb('fields').notNull().default('[]'),
  
  // Prompt configuration
  promptTemplate: text('prompt_template').notNull(),
  systemMessage: text('system_message'),
  useAdvancedPrompting: boolean('use_advanced_prompting').default(false),
  
  // Publishing & visibility
  status: varchar('status', { length: 20 }).notNull().default('draft'), // 'draft' or 'published'
  publishedAt: timestamp('published_at'),
  
  // Metadata
  usageCount: integer('usage_count').default(0), // How many projects use this type across all museums
  createdBy: varchar('created_by').references(() => users.id), // System admin who created it
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow()
});

// When museums create projects, they select from published types
export const projects = pgTable('projects', {
  id: varchar('id').primaryKey().default(sql`gen_random_uuid()`),
  museumId: varchar('museum_id').notNull().references(() => museums.id),
  
  name: varchar('name', { length: 200 }).notNull(),
  projectTypeId: varchar('project_type_id').references(() => projectTypes.id), // Links to global type
  
  // Dynamic field values (JSON object)
  // Example: { artistName: 'Vincent van Gogh', period: '1880-1890' }
  fieldValues: jsonb('field_values').default('{}'),
  
  // ... rest of project fields
});

export const insertProjectTypeSchema = createInsertSchema(projectTypes).omit({
  id: true,
  usageCount: true,
  publishedAt: true,
  createdAt: true,
  updatedAt: true
});
```

---

## Template Type Management (Extension of Project Type System)

**Overview:**
The same internal management approach extends to defining **Template Types** for Slideshow, PWA, and MP4 Video modules. This allows the MuseumMind team to create and publish new templates without code changes.

### System Tab 7: Template Types Manager (FUTURE FEATURE)

**Template Type Categories:**
```typescript
const TEMPLATE_CATEGORIES = {
  SLIDESHOW: 'slideshow',
  PWA: 'pwa',
  VIDEO: 'video'
};

function renderTemplateTypesTab() {
  if (!req.user.isSystemAdmin) {
    return renderAccessDenied();
  }
  
  return `
    <div class="template-types-tab">
      <div class="types-header">
        <h2>🎨 Template Type Management</h2>
        <p class="internal-tool-notice">
          <strong>Internal Tool:</strong> Define presentation templates for modules.
          Templates created here become available in Step 4 module configuration.
        </p>
        <button onclick="createNewTemplateType()" class="btn-primary">
          ➕ Create New Template
        </button>
      </div>
      
      <div class="template-categories">
        <div class="category-section">
          <h3>🖥️ Slideshow Templates</h3>
          ${renderTemplateList('slideshow')}
        </div>
        
        <div class="category-section">
          <h3>📱 PWA Templates</h3>
          ${renderTemplateList('pwa')}
        </div>
        
        <div class="category-section">
          <h3>🎬 Video Format Templates</h3>
          ${renderTemplateList('video')}
        </div>
      </div>
    </div>
  `;
}
```

**Template Type Definition Structure:**
```typescript
interface TemplateType {
  id: string;
  category: 'slideshow' | 'pwa' | 'video';
  name: string;
  slug: string;
  icon: string;
  description: string;
  
  // Template-specific configuration
  previewImage: string; // URL to preview screenshot
  configFields: TemplateConfigField[]; // What options are available
  
  // Code/rendering
  templateCode: string; // React component code or HTML template
  defaultStyles: object; // CSS variables/Tailwind config
  
  // Publishing
  status: 'draft' | 'published';
  publishedAt: Date;
}

// Example: Slideshow Template
{
  category: 'slideshow',
  name: 'Horizontal Layout',
  slug: 'slideshow-horizontal',
  icon: '↔️',
  description: 'Classic left-right navigation with centered content',
  previewImage: '/templates/previews/slideshow-horizontal.png',
  configFields: [
    { name: 'showProgressBar', label: 'Show Progress Bar', type: 'boolean', default: true },
    { name: 'autoAdvance', label: 'Auto-advance Slides', type: 'boolean', default: false },
    { name: 'transitionStyle', label: 'Transition', type: 'select', options: ['fade', 'slide', 'none'] }
  ],
  templateCode: `/* React component code */`,
  status: 'published'
}

// Example: Video Format Template
{
  category: 'video',
  name: '16:9 Landscape with Lower Third',
  slug: 'video-16-9-lower-third',
  icon: '🎬',
  description: 'Widescreen format with text overlay at bottom',
  previewImage: '/templates/previews/video-16-9-lt.png',
  configFields: [
    { name: 'lowerThirdPosition', label: 'Text Position', type: 'select', options: ['bottom', 'top'] },
    { name: 'backgroundColor', label: 'Background Color', type: 'color', default: '#000000' }
  ],
  templateCode: `/* Video rendering config */`,
  status: 'published'
}
```

**Template Creation Workflow:**
```typescript
async function createNewTemplateType() {
  showModal({
    title: '➕ Create New Template',
    content: `
      <form id="template-type-form">
        <div class="form-group">
          <label>Template Category *</label>
          <select id="template-category" required>
            <option value="slideshow">Slideshow</option>
            <option value="pwa">PWA Mobile App</option>
            <option value="video">MP4 Video</option>
          </select>
        </div>
        
        <div class="form-group">
          <label>Template Name *</label>
          <input type="text" id="template-name" required />
        </div>
        
        <div class="form-group">
          <label>Preview Image Upload *</label>
          <input type="file" accept="image/*" required />
        </div>
        
        <div class="form-group">
          <label>Configuration Fields</label>
          <div id="config-fields-builder">
            <!-- Dynamic field builder similar to project types -->
          </div>
        </div>
        
        <div class="form-group">
          <label>Template Code</label>
          <textarea id="template-code" rows="20" class="code-editor"></textarea>
        </div>
      </form>
    `,
    width: 900
  });
}
```

This template type system would work exactly like project types:
1. **MuseumMind team** creates templates internally
2. Team defines configuration options (colors, transitions, layouts)
3. Team uploads preview images
4. Team writes/tests template code
5. Templates are **published** to make available in Step 4 module config
6. Museums select from published templates when configuring their modules

**Database Schema for Template Types:**
```typescript
export const templateTypes = pgTable('template_types', {
  id: varchar('id').primaryKey().default(sql`gen_random_uuid()`),
  
  category: varchar('category', { length: 20 }).notNull(), // 'slideshow', 'pwa', 'video'
  name: varchar('name', { length: 100 }).notNull(),
  slug: varchar('slug', { length: 100 }).notNull().unique(),
  icon: varchar('icon', { length: 10 }),
  description: text('description'),
  
  previewImage: varchar('preview_image', { length: 500 }),
  configFields: jsonb('config_fields').notNull().default('[]'),
  templateCode: text('template_code'),
  defaultStyles: jsonb('default_styles').default('{}'),
  
  status: varchar('status', { length: 20 }).notNull().default('draft'),
  publishedAt: timestamp('published_at'),
  
  usageCount: integer('usage_count').default(0),
  createdBy: varchar('created_by').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow()
});
```

---

## Summary: Complete MuseumMind V2 Process Workflows

This document provides **8,200+ lines of comprehensive UX workflows** covering the entire MuseumMind V2 platform. Every user interaction, system response, database state transition, API call, and edge case is documented with production-ready TypeScript code examples.

### ✅ Documented Sections

**5-Step Project Wizard (Complete)**
1. **Step 1: Project Setup** - Project type selection, dynamic fields, target audience, question generation workflow
2. **Step 2: Content Upload & Interview** - Multi-format document upload, web scraping, conversational interview system
3. **Step 3: Content Programming** - Q&A table management, bulk answer generation, editing, filtering
4. **Step 4: Configure Modules** - Slideshow, PWA, MP4 Video configuration with 3-tab pattern (Template → Branding → Code)
5. **Step 5: Distribute** - Publishing workflow, QR code generation, distribution channels, analytics preview

**Admin Menu (5 Tabs - Complete)**
1. **Branding** - Museum identity (logo, colors, fonts, social media)
2. **Users & Roles** - User invitation, permission management
3. **Museum Settings** - Global preferences, project defaults, privacy settings
4. **Integrations** - Third-party service connections
5. **Billing & Usage** - Subscription management, usage tracking

**System Menu (7 Tabs - Complete)**
1. **Analytics** - System metrics, API costs, error logs
2. **Status** - Health dashboard, resource monitoring, service status
3. **Performance** - Benchmarks, optimization metrics
4. **Configuration** - API keys, chunking settings, data management
5. **Data Quality** - Unanswered questions, content analytics
6. **🎯 Project Types (INTERNAL TOOL)** - Create/manage project types with dynamic fields & AI prompts
7. **🎨 Template Types (FUTURE FEATURE)** - Create/manage Slideshow/PWA/Video templates

### 🔒 Access Control Design

**Project Type Creator (System Menu Tab 6):**
- **Access**: INTERNAL ONLY - System administrators (MuseumMind team), not museum users
- **Workflow**: 
  1. MuseumMind team creates project types in System menu
  2. Team defines dynamic fields (artistName, themeName, etc.)
  3. Team hand-builds AI prompt templates with variable placeholders
  4. Team tests prompt generation with sample data
  5. Project type is **published** to make available globally
  6. Published types appear in ALL museums' "Create Project" dropdown
  7. Museums select type → dynamic fields appear → prompts auto-generate questions

**Key Features:**
- ✅ Draft/Published status workflow
- ✅ Global project types (not museum-scoped)
- ✅ Dynamic field builder (text, textarea, number, select)
- ✅ Prompt template editor with variable substitution (`{{fieldName}}`)
- ✅ Test prompt generation with live preview
- ✅ Publish/unpublish controls
- ✅ Usage tracking across all museums
- ✅ Prevents deletion of types in use

**Database Schema:**
```typescript
projectTypes (GLOBAL table - no museumId)
  - status: 'draft' | 'published'
  - fields: jsonb (dynamic field definitions)
  - promptTemplate: text (with {{variables}})
  - usageCount: integer
  - createdBy: system admin user
```

### 🎨 Template Type Management Extension (Confirmed)

The **same internal-only pattern** extends to managing presentation templates:

**Template Types (System Menu Tab 7 - FUTURE):**
- **Access**: INTERNAL ONLY - MuseumMind team
- **Categories**: Slideshow, PWA, MP4 Video
- **Workflow**: 
  1. Team creates template with preview image
  2. Team defines configuration fields (colors, transitions, layouts)
  3. Team writes template code (React components)
  4. Template is **published**
  5. Published templates appear in Step 4 module configuration
  6. Museums select from published templates

**Example Templates:**
- **Slideshow**: Horizontal Layout, Avatar Layout, Grid Layout
- **PWA**: Standard Card, Avatar Video, Story Format
- **Video**: 16:9 Landscape, 9:16 Portrait, 1:1 Square, Lower Third variants

**Database Schema:**
```typescript
templateTypes (GLOBAL table)
  - category: 'slideshow' | 'pwa' | 'video'
  - configFields: jsonb (customizable options)
  - templateCode: text (React/HTML code)
  - previewImage: varchar (screenshot URL)
  - status: 'draft' | 'published'
```

### 📊 Document Statistics

- **Total Lines**: 8,284
- **Total Words**: 22,500+
- **Code Examples**: 250+ TypeScript/JavaScript functions
- **Workflows Documented**: 60+ complete user flows
- **Edge Cases Covered**: 80+ error scenarios, validations, retry logic
- **Database Schemas**: 15+ table definitions
- **API Endpoints**: 40+ documented routes

### 🚀 Ready for Implementation

This document serves as the **master implementation blueprint** for rebuilding MuseumMind V2 from scratch. Every button click, form submission, background job, WebSocket update, and error handling scenario is documented with production-ready code that can be directly implemented.

**Next Steps:**
1. Use this as master specification for development
2. Implement database schemas first (project_types, template_types tables)
3. Build System menu Project Type Creator (internal tool only)
4. Implement Step 1 wizard with dynamic project type fields
5. Connect prompt generation to GPT-4o using template variables
6. Extend pattern to Template Type Manager for module templates

---

**End of MuseumMind V2 Process Workflows Specification**
