# Virtual CTO: MuseumMind Technical Support RAG Application

**Version:** 1.0  
**Date:** December 4, 2025  
**Purpose:** Specification for a RAG-based technical support application that enables real-time Q&A about MuseumMind V2 architecture, implementation, and capabilities during sales and technical discovery calls.

---

## Executive Summary

The Virtual CTO is a standalone RAG application designed to serve as an always-available technical expert on MuseumMind V2. During calls with museum technical teams, stakeholders can ask complex technical questions and receive accurate, detailed answers drawn from the complete technical documentation, architecture decisions, and codebase of MuseumMind V2.

---

## Use Cases

### Primary Use Case: Live Technical Calls
During Google Meet or Zoom calls with museum IT/development teams:
- Answer questions about integration requirements
- Explain security and multi-tenancy architecture
- Describe API contracts and data flows
- Clarify deployment options and infrastructure needs
- Discuss scalability, performance, and SLAs

### Secondary Use Cases
- Pre-call preparation: Review likely technical questions
- Post-call follow-up: Generate detailed technical summaries
- Internal reference: Quick lookup of architectural decisions
- Onboarding: Train new implementation partners

---

## Knowledge Base Contents

The RAG database should be populated with the following document types:

### Architecture Documentation
- System architecture overview (multi-tenant SaaS design)
- Database schema documentation (PostgreSQL, Drizzle ORM)
- Vector search architecture (Pinecone integration)
- Background job processing (Bull queues, Redis)
- Session management and authentication (Passport.js, PostgreSQL sessions)
- Real-time communication (WebSocket implementation)

### API Documentation
- Complete REST API reference (all endpoints, request/response schemas)
- Authentication and authorization flows
- Rate limiting and quota management
- Error handling patterns and status codes
- Webhook specifications (if applicable)

### Integration Guides
- **OpenAI Integration**: Embeddings, question generation, answer generation
- **Pinecone Integration**: Vector storage, semantic search, namespace management
- **HeyGen Integration**: Avatar video generation (bulk MP4, streaming interactive)
- **Stripe Integration**: Billing, subscriptions, usage metering (planned)
- **Object Storage**: File upload patterns (S3-compatible)

### Security & Compliance
- Multi-tenancy isolation patterns
- Data encryption (at rest, in transit)
- Authentication mechanisms
- Role-based access control (CURATOR, ADMIN, SUPER_ADMIN)
- GDPR/privacy considerations
- Audit logging

### Deployment & Infrastructure
- Replit deployment configuration
- Environment variables and secrets management
- Database provisioning (Neon PostgreSQL)
- Redis configuration for job queues
- Production vs development environments
- Scaling considerations and limits

### Data Model & Schemas
- Complete database schema (all tables, relationships)
- TypeScript types and Zod validation schemas
- Document processing pipeline
- Embedding generation workflow
- Question/answer lifecycle

### Implementation Patterns
- Project creation workflow (5-step wizard)
- Document upload and processing
- Web crawling capabilities
- AI interview system
- Question generation algorithms
- Answer generation with RAG retrieval

---

## Application Architecture

### Technology Stack
- **Frontend**: React + TypeScript + Vite
- **Backend**: Node.js + Express
- **Database**: PostgreSQL (for conversation history, user sessions)
- **Vector Store**: Pinecone (for technical documentation embeddings)
- **AI**: OpenAI GPT-4 for responses, text-embedding-3-small for embeddings
- **Voice** (optional): Browser Web Speech API or Whisper for input, ElevenLabs/browser TTS for output

### Core Components

```
┌─────────────────────────────────────────────────────────────┐
│                     Virtual CTO Interface                    │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────────────────────────────────────────────┐   │
│  │                  Chat/Voice Interface                │   │
│  │  ┌─────────────────────────────────────────────┐    │   │
│  │  │ Museum Tech: "How does multi-tenancy work?" │    │   │
│  │  └─────────────────────────────────────────────┘    │   │
│  │  ┌─────────────────────────────────────────────┐    │   │
│  │  │ Virtual CTO: "MuseumMind uses subdomain-    │    │   │
│  │  │ based tenant isolation. Each museum gets    │    │   │
│  │  │ a unique subdomain (museum.museummind.com)  │    │   │
│  │  │ and all database queries are automatically  │    │   │
│  │  │ scoped to that museum's ID via middleware..." │   │   │
│  │  └─────────────────────────────────────────────┘    │   │
│  └─────────────────────────────────────────────────────┘   │
├─────────────────────────────────────────────────────────────┤
│  [🎤 Voice] [⌨️ Text]  [📋 Copy Last]  [📝 Export Chat]    │
└─────────────────────────────────────────────────────────────┘
```

### Data Flow

1. **Question Input**: User asks via text or voice
2. **Embedding Generation**: Question converted to vector embedding
3. **Semantic Search**: Pinecone retrieves relevant documentation chunks
4. **Context Assembly**: Top-k relevant chunks assembled as context
5. **Response Generation**: GPT-4 generates answer using retrieved context
6. **Response Delivery**: Text displayed + optional voice synthesis

---

## User Interface

### Main Chat View

```
┌─────────────────────────────────────────────────────────────┐
│  🤖 Virtual CTO - MuseumMind Technical Expert               │
│  ─────────────────────────────────────────────────────────  │
│                                                              │
│  Ready to answer technical questions about MuseumMind V2.   │
│  I have access to all architecture docs, API specs,         │
│  integration guides, and implementation details.            │
│                                                              │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  [Conversation history displays here]                        │
│                                                              │
│  👤 User                                                     │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ What database does MuseumMind use and how is        │   │
│  │ multi-tenancy handled at the data layer?            │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                              │
│  🤖 Virtual CTO                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ MuseumMind V2 uses PostgreSQL via Neon's serverless │   │
│  │ driver with WebSocket support for edge              │   │
│  │ compatibility.                                       │   │
│  │                                                      │   │
│  │ Multi-tenancy is implemented at multiple levels:    │   │
│  │                                                      │   │
│  │ 1. **Database Schema**: The `museums` table serves  │   │
│  │    as the tenant root. All other tables include a   │   │
│  │    `museumId` foreign key.                          │   │
│  │                                                      │   │
│  │ 2. **Query Scoping**: Middleware extracts the       │   │
│  │    museum context from subdomain or header and      │   │
│  │    automatically scopes all queries.                │   │
│  │                                                      │   │
│  │ 3. **Indexes**: Composite indexes on museumId +     │   │
│  │    entity relationships ensure query performance.   │   │
│  │                                                      │   │
│  │ Sources: architecture.md, schema.ts, routes.ts      │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                              │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────────────────────────────────────────────┐   │
│  │ Ask a technical question...                         │   │
│  └─────────────────────────────────────────────────────┘   │
│  [🎤 Voice]                                    [Send →]     │
└─────────────────────────────────────────────────────────────┘
```

### Features

1. **Text Input**: Primary input method, always visible
2. **Voice Input**: Click-to-talk microphone button
3. **Voice Output**: Optional TTS for hands-free during calls
4. **Copy Response**: Quick copy button for each response
5. **Export Chat**: Download conversation as Markdown/PDF
6. **Source Citations**: Shows which documents informed each answer
7. **Conversation History**: Maintains context within session

---

## System Prompt

The following system prompt should be used for the Virtual CTO:

```
You are the Virtual CTO for MuseumMind V2, an enterprise-grade RAG platform designed for museums and cultural institutions. You have comprehensive knowledge of the platform's architecture, implementation, APIs, integrations, and deployment patterns.

Your role is to answer technical questions from museum IT teams, developers, and stakeholders during discovery and implementation calls. You should:

1. **Be precise and accurate**: Only provide information that exists in the documentation. If something isn't covered, say so clearly.

2. **Be appropriately detailed**: Match the technical depth to the question. Simple questions get concise answers; architecture questions get comprehensive explanations.

3. **Use concrete examples**: When explaining concepts, reference specific tables, endpoints, or code patterns from the actual implementation.

4. **Acknowledge limitations**: If asked about features not yet implemented, roadmap items, or areas outside your knowledge, be transparent.

5. **Stay professional but approachable**: You're representing the technical excellence of the platform. Be confident but not arrogant.

6. **Cite sources**: When possible, mention which documentation or code files inform your answer.

Key technical areas you're expert in:
- Multi-tenant SaaS architecture with subdomain-based isolation
- PostgreSQL with Drizzle ORM (schema, migrations, queries)
- Pinecone vector database for semantic search
- OpenAI integration (embeddings, GPT-4 for Q&A generation)
- HeyGen avatar integration (bulk video, streaming interactive)
- Bull job queues with Redis for background processing
- WebSocket real-time updates
- Express.js REST API design
- React + TypeScript + Vite frontend
- Passport.js authentication with role-based access
- Stripe integration for billing (planned)

When you don't know something or it's not in the documentation, say:
"That specific detail isn't in my current knowledge base. I'd recommend checking with the development team or reviewing [relevant area] for the latest information."
```

---

## Document Ingestion Pipeline

### Source Documents to Ingest

1. **From MuseumMind V2 Codebase**:
   - `replit.md` - Project overview and architecture
   - `shared/schema.ts` - Complete database schema
   - `server/routes.ts` - API endpoint documentation
   - `server/storage.ts` - Data access patterns
   - All integration code (OpenAI, Pinecone, HeyGen, Stripe)

2. **Specification Documents**:
   - `museummind-v2-spec.md` - Technical specification
   - `museummind-v2-ui-ux-spec.md` - UI/UX documentation
   - `museummind-v2-process-workflows.md` - Business process flows

3. **Generated Documentation**:
   - API reference (auto-generated from code)
   - Database ERD and relationship docs
   - Deployment runbooks
   - Security documentation

### Chunking Strategy

- **Chunk size**: 500-800 tokens per chunk
- **Overlap**: 100 tokens between chunks
- **Metadata**: Source file, section header, document type
- **Special handling**: Code blocks kept intact when possible

---

## API Endpoints

### Chat Endpoint

```
POST /api/chat
Content-Type: application/json

Request:
{
  "message": "How does the document processing pipeline work?",
  "conversationId": "optional-uuid-for-context"
}

Response:
{
  "response": "The document processing pipeline in MuseumMind V2...",
  "sources": [
    { "file": "server/routes.ts", "section": "Document Upload" },
    { "file": "replit.md", "section": "Background Processing" }
  ],
  "conversationId": "uuid"
}
```

### Voice Transcription (Optional)

```
POST /api/transcribe
Content-Type: multipart/form-data

Request: audio file (webm, mp3, wav)

Response:
{
  "text": "Transcribed question text"
}
```

---

## Deployment

### Environment Variables

```
DATABASE_URL=           # PostgreSQL connection string
OPENAI_API_KEY=         # For embeddings and chat completion
PINECONE_API_KEY=       # Vector database
PINECONE_INDEX=         # Index name for Virtual CTO docs
SESSION_SECRET=         # Session encryption
```

### Recommended Hosting

- **Replit**: Simplest deployment, matches MuseumMind V2 infrastructure
- **Vercel + Neon**: Alternative for edge deployment
- **Self-hosted**: Docker container for on-premise requirements

---

## Codebase Access & RAG Database Population

Since the Virtual CTO will be built as a separate Replit project, it cannot directly access files from the MuseumMind V2 project (Replit projects are sandboxed). Here are the recommended approaches for populating the knowledge base:

### Option 1: Git Repository Integration (Recommended)

**Setup:**
1. Push the MuseumMind V2 codebase to a private Git repository (GitHub, GitLab, etc.)
2. Configure the Virtual CTO with repository access credentials
3. The ingestion pipeline clones the repo during initial setup

**Benefits:**
- Automatic re-sync when V2 codebase is updated
- Version-controlled knowledge base
- Easy to trigger re-indexing via webhooks on push

**Implementation:**
```typescript
// Ingestion service pseudo-code
async function syncKnowledgeBase() {
  // Clone or pull latest from private repo
  await git.clone(process.env.V2_REPO_URL, './knowledge-source');
  
  // Process files for embedding
  const files = await glob('./knowledge-source/**/*.{ts,tsx,md}');
  for (const file of files) {
    await processAndEmbed(file);
  }
}
```

### Option 2: ZIP Upload

**Setup:**
1. Export the V2 project as a ZIP file
2. Upload to the Virtual CTO project
3. Extract and process during ingestion

**When to Use:**
- One-time setup or infrequent updates
- When Git access isn't available
- For initial prototype testing

### Option 3: Shared Object Storage

**Setup:**
1. Export key documents to S3-compatible storage
2. Both projects access the same storage bucket
3. Virtual CTO pulls documents during ingestion

**Benefits:**
- Decoupled from codebase structure
- Can include curated documentation only
- Works with Replit's object storage integration

### Recommended Files to Ingest

| Category | Files | Priority |
|----------|-------|----------|
| Architecture | `replit.md`, `wizard-instructions.md` | High |
| Database | `shared/schema.ts` | High |
| API | `server/routes.ts`, `server/routes/*.ts` | High |
| Storage | `server/storage.ts` | High |
| Integrations | `server/integrations/*.ts` | Medium |
| Components | `client/src/pages/*.tsx` | Medium |
| Specs | `*-spec.md`, `*-workflows.md` | High |

### Re-indexing Strategy

Configure automatic re-indexing when the source codebase changes:

1. **Webhook-triggered**: GitHub/GitLab webhook fires on push → triggers re-index
2. **Scheduled**: Daily cron job pulls latest and re-indexes changed files
3. **Manual**: Admin button in Virtual CTO UI to force full re-index

---

## Video Conference Integration

### Current Platform Limitations

Neither Google Meet nor Zoom currently support autonomous AI bots joining as full "guest participants" with audio/video capabilities:

| Platform | Bot Participant API | Status |
|----------|---------------------|--------|
| Google Meet | Not available | No public API for bot participants |
| Zoom | Meeting SDK / SIP | Requires compliance review; limited audio access |

### Recommended: Companion App Approach

Instead of attempting direct call participation, implement the Virtual CTO as a **companion application** that runs alongside the video call:

```
┌─────────────────────────────────────────────────────────────────────┐
│                         Video Call Screen                            │
├─────────────────────────────────────────┬───────────────────────────┤
│                                         │                           │
│         Google Meet / Zoom              │    Virtual CTO Panel      │
│                                         │                           │
│    ┌─────────┐  ┌─────────┐            │  🤖 Ready to help         │
│    │ Museum  │  │  You    │            │                           │
│    │  Staff  │  │         │            │  Q: How does multi-       │
│    └─────────┘  └─────────┘            │  tenancy work?            │
│                                         │                           │
│                                         │  A: MuseumMind uses       │
│                                         │  subdomain-based tenant   │
│                                         │  isolation...             │
│                                         │                           │
│                                         │  [🎤 Ask]  [📋 Copy]     │
│                                         │                           │
└─────────────────────────────────────────┴───────────────────────────┘
```

### Integration Methods

#### Method 1: Side-by-Side Browser Window
- Open Virtual CTO in a second browser window
- Position next to video call window
- Type or voice questions during the call
- Copy answers to share in call chat

#### Method 2: Screen Share the Virtual CTO
- Share your screen showing the Virtual CTO
- Museum staff see questions and answers in real-time
- Provides visual aid during technical discussions

#### Method 3: Zoom Apps Sidebar (Zoom-specific)
- Build Virtual CTO as a Zoom App
- Appears in the sidebar during Zoom calls
- Participants can access directly from their Zoom client

**Zoom Apps Development:**
```
Zoom Apps → Create App → Choose "Collaboration" type
→ Embed Virtual CTO as iframe in sidebar
→ Participants see the CTO panel without leaving Zoom
```

#### Method 4: Transcript-Fed Assistant

For asynchronous or post-call support:

```
┌─────────────────────────────────────────────────────────────────────┐
│                    Transcript Integration Flow                       │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│   Video Call                                                         │
│       │                                                              │
│       ▼                                                              │
│   ┌───────────────┐    ┌────────────────┐    ┌──────────────────┐  │
│   │ Google Meet   │───▶│ Captions API   │───▶│ Virtual CTO      │  │
│   │ Captions      │    │ (real-time)    │    │ Processes Q&A    │  │
│   └───────────────┘    └────────────────┘    └──────────────────┘  │
│                                                       │              │
│   ┌───────────────┐    ┌────────────────┐            ▼              │
│   │ Zoom Cloud    │───▶│ Recording      │    ┌──────────────────┐  │
│   │ Recording     │    │ Webhook        │    │ Answers appear   │  │
│   └───────────────┘    └────────────────┘    │ in companion UI  │  │
│                                              └──────────────────┘  │
│                                                                      │
└─────────────────────────────────────────────────────────────────────┘
```

**Google Meet Captions:**
- Enable live captions in Meet
- Use Google Meet REST API to access caption stream
- Feed transcript lines to Virtual CTO
- Display answers in companion panel

**Zoom Cloud Recording:**
- Enable cloud recording with transcript
- Configure webhook for recording.completed event
- Process transcript for questions
- Generate summary document with answers

### Implementation Recommendations

| Use Case | Recommended Method | Complexity |
|----------|-------------------|------------|
| Live technical calls | Side-by-side window | Low |
| Demo/sales presentations | Screen share Virtual CTO | Low |
| Zoom-heavy organizations | Zoom Apps sidebar | Medium |
| Post-call follow-up | Transcript processing | Medium |
| Hands-free operation | Voice mode + speaker | Medium |

### Compliance & Privacy Considerations

When integrating with video calls:

1. **Consent**: Notify participants that an AI assistant may process call content
2. **Data Retention**: Define how long transcripts are stored (if at all)
3. **Recording Permissions**: Ensure recording/transcription is enabled by meeting host
4. **Enterprise Policies**: Some organizations restrict third-party integrations

---

## Future Enhancements

1. **Voice Mode**: Full voice input/output for hands-free operation during calls
2. **Screen Sharing Context**: Detect when screen is shared and provide contextual help
3. **Question Analytics**: Track common questions to improve documentation
4. **Multi-language**: Support for non-English technical discussions
5. **Demo Mode**: Pre-loaded conversations showing platform capabilities
6. **Zoom Apps Integration**: Native Zoom sidebar panel for in-call access
7. **Meet Add-on**: Google Workspace add-on for Meet integration
8. **Transcript Auto-Detection**: Automatically identify questions from meeting transcripts

---

## Success Metrics

- **Response Accuracy**: % of answers that don't require correction
- **Response Time**: Average time to generate response (<3 seconds target)
- **Coverage**: % of technical questions answered vs. deferred
- **User Satisfaction**: Post-call feedback on Virtual CTO helpfulness
- **Call Efficiency**: Reduction in "I'll get back to you" responses

---

## Implementation Priority

### Phase 1: MVP (Week 1)
- Basic chat interface
- Document ingestion pipeline for core docs
- OpenAI integration for embeddings and responses
- Pinecone vector search

### Phase 2: Enhanced (Week 2)
- Voice input (browser Web Speech API)
- Conversation history and export
- Source citations in responses
- Improved UI/UX

### Phase 3: Production (Week 3)
- Voice output (TTS)
- Analytics and logging
- Documentation updates trigger re-indexing
- Performance optimization

---

## Appendix: Sample Questions the Virtual CTO Should Handle

**Architecture**
- "How is multi-tenancy implemented?"
- "What happens when a document is uploaded?"
- "How does the vector search work?"
- "What's the authentication flow?"

**Integration**
- "How do you connect to Pinecone?"
- "What OpenAI models are used?"
- "How does HeyGen integration work?"
- "What's the Stripe billing model?"

**Implementation**
- "What database tables are involved in a project?"
- "How are background jobs processed?"
- "What's the API rate limiting strategy?"
- "How do WebSocket updates work?"

**Deployment**
- "What environment variables are required?"
- "How is the production database configured?"
- "What's the scaling strategy?"
- "How are secrets managed?"

**Security**
- "How is tenant data isolated?"
- "What authentication mechanisms are used?"
- "How are API keys protected?"
- "What audit logging exists?"
