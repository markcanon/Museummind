# MuseumMind V2 Wizard Workflow Documentation

This document explains the 4-stage wizard workflow for creating interactive AI-powered content experiences in MuseumMind V2.

## Overview

The platform uses a linear 4-stage workflow that guides users through content creation:

```
Stage 1          Stage 2              Stage 3            Stage 4
┌──────────┐    ┌────────────────┐   ┌───────────────┐   ┌──────────┐
│  Create  │ -> │    Assemble    │ -> │    Produce    │ -> │  Publish │
│  Project │    │     Assets     │   │    Content    │   │          │
└──────────┘    └────────────────┘   └───────────────┘   └──────────┘
```

Each stage has dedicated tabs for specific tasks. Navigation between stages is done via the progress stepper at the top of each page.

---

## Stage 1: Create Project

**File:** `client/src/pages/create-project.tsx`  
**Route:** `/projects/new`

### Purpose
Define the basic project parameters before any content is assembled.

### Components

| Component | Description |
|-----------|-------------|
| `ProjectTypeSelector` | Cards for selecting project type (Exhibition, Collection, Conservation, Educational) |
| `ProjectForm` | Form fields for project name, description, and type-specific settings |
| `BrandedLayout` | Wrapper with museum branding, navigation, and progress stepper |

### Form Fields

- **Project Name** (required): Title for the project
- **Project Type** (required): One of `exhibition`, `collection`, `conservation`, `educational`
- **Description** (optional): Brief project summary
- **Target Audience** (optional): Intended viewers
- **Project Duration** (optional): Timeline for exhibitions

### Data Flow

```
User Input -> Form Validation (Zod) -> POST /api/projects -> Navigate to Assemble Stage
```

### Type-Specific Behavior

Each project type can influence the question generation in Stage 2:
- **Exhibition**: Questions about artifacts, themes, visitor experience
- **Collection**: Questions about provenance, cataloging, preservation
- **Conservation**: Questions about materials, techniques, condition
- **Educational**: Questions about learning objectives, engagement

---

## Stage 2: Assemble Assets

**File:** `client/src/pages/project-assemble.tsx`  
**Route:** `/projects/:id/assemble`

### Purpose
Gather and process all source material for the AI knowledge base.

### Tab Structure

```
┌─────────────┬────────────────┬───────┬─────────────┬────────────────┐
│  Interview  │ Content Upload │  URL  │  Questions  │ Answer Videos  │
└─────────────┴────────────────┴───────┴─────────────┴────────────────┘
```

### Tab 1: Interview

**Purpose:** Conduct a structured interview with the curator to capture institutional knowledge.

**Components:**
- Question card displaying current interview question
- Text/voice input toggle
- Progress indicator (X of Y questions answered)
- Add Question button for custom questions
- Delete Question button to remove questions

**State:**
- `currentQuestionIndex`: Tracks position in interview
- `currentAnswer`: Current answer text
- `inputMode`: "text" or "voice" toggle

**Interview Questions (Default Set):**
1. What is the main theme or story this project tells?
2. What are the key artifacts or items featured?
3. What makes this project unique or significant?
4. Who is the target audience?
5. What emotions or reactions should visitors experience?
6. Are there any special conservation considerations?
7. What educational objectives does this project serve?
8. How does this fit into the museum's broader mission?

### Tab 2: Content Upload

**Purpose:** Upload documents (PDF, DOCX, TXT) for RAG processing.

**Components:**
- Hidden file input with button trigger
- Upload progress indicator
- Document Library listing all uploaded files

**File Handling:**
```typescript
// Supported formats
accept=".pdf,.doc,.docx,.txt"

// Upload flow
handleFileSelect -> FormData -> POST /api/projects/:id/documents -> Refetch documents
```

**Document States:**
- `uploaded`: File received
- `processing`: Being parsed and embedded
- `ready`: Available for RAG queries
- `error`: Processing failed

### Tab 3: URL

**Purpose:** Crawl web pages to extract content for the knowledge base.

**Components:**
- URL input with "Crawl Page" button
- Crawled pages table (Title, URL, Date)
- "Flush All" button to clear all crawls

**API Endpoints:**
- `POST /api/projects/:id/webcrawls` - Add URL to crawl
- `DELETE /api/projects/:id/webcrawls` - Flush all crawls

**Crawl Processing:**
Content is extracted, cleaned, and embedded into the vector database for semantic search.

### Tab 4: Questions

**Purpose:** Generate and curate Q&A pairs from uploaded content.

**Components:**
- Tier selection cards (Basic, Intermediate, Advanced)
- Pending questions list with approve/delete buttons
- Approved questions list

**Question Tiers:**
| Tier | Questions | Description |
|------|-----------|-------------|
| Basic | 5 | Foundational questions about the content |
| Intermediate | 10 | Deeper questions with more context |
| Advanced | 15 | Expert-level questions |

**Question States:**
- `pending`: Awaiting curator review
- `approved`: Confirmed for use
- `rejected`: Removed from consideration

**API Endpoints:**
- `POST /api/projects/:id/generate-questions` - Generate new questions
- `PATCH /api/questions/:id` - Update question status
- `DELETE /api/questions/:id` - Remove question

### Tab 5: Answer Videos

**Purpose:** Create avatar videos for approved Q&A pairs.

**Components:**
- Question list with checkboxes for selection
- "Generate Videos" button
- Link to Questions tab if no approved questions

**Prerequisites:**
- At least one approved question from Tab 4
- Avatar and voice configured in Stage 3

**Video Generation:**
Selected questions are queued for HeyGen video generation with the configured avatar and voice.

---

## Stage 3: Produce Content

**File:** `client/src/pages/project-produce.tsx`  
**Route:** `/projects/:id/produce`

### Purpose
Configure presentation settings and build output content.

### Tab Structure

```
┌───────────┬────────────┬─────────────┬───────────────┬─────────┬────────────┐
│ Branding  │   Avatar   │    Voice    │   Slideshow   │   MP4   │ Collection │
└───────────┴────────────┴─────────────┴───────────────┴─────────┴────────────┘
```

### Tab 1: Branding

**Purpose:** Configure visual identity for the project.

**Components:**
- Logo upload
- Primary/Secondary color pickers
- Font family selector
- Preview area

**Branding Fields:**
- Logo (image upload)
- Primary color (hex)
- Secondary color (hex)
- Accent color (hex)
- Font family selection

### Tab 2: Avatar

**Purpose:** Select or configure the HeyGen avatar for video content.

**Components:**
- Avatar grid (museum avatars + HeyGen stock)
- Avatar preview
- "Use This Avatar" confirmation

**Avatar Sources:**
- Custom uploaded avatars (museum-specific)
- HeyGen stock avatars (via API)

**Avatar Selection Flow:**
```
Browse Avatars -> Preview -> Select -> Saved to Project
```

### Tab 3: Voice

**Purpose:** Select voice profile for avatar videos and TTS.

**Components:**
- Voice selector dropdown
- Voice preview/sample playback
- Link to Admin for voice cloning

**Voice Sources:**
- ElevenLabs cloned voices (museum-specific)
- ElevenLabs stock voices
- Museum default voice

**Voice States:**
- `processing`: Being cloned
- `ready`: Available for use

### Tab 4: Slideshow Builder

**Purpose:** Create slideshow presentations from project content.

**Components:**
- Drag-and-drop slide sequencer
- Annotation tools
- Transition settings
- Preview mode

**Features:**
- Image sequencing
- Text overlays
- Transition effects
- Timing controls

### Tab 5: MP4 Timeline Builder

**Purpose:** Create full video content with timeline editing.

**Components:**
- Timeline editor interface
- Asset library (images, videos, audio)
- Text overlay tools
- Export settings

**Planned Features:**
- Multi-track timeline
- Video transitions
- Background music
- Text/title overlays
- Export to various formats

### Tab 6: Collection / Lightbox

**Purpose:** Organize content into browsable galleries.

**Components:**
- Collection manager
- Category organization
- Lightbox configuration

**Features:**
- Create named collections
- Assign content to collections
- Configure lightbox display settings

---

## Stage 4: Publish

**File:** `client/src/pages/project-publish.tsx`  
**Route:** `/projects/:id/publish`

### Purpose
Generate embed codes and distribute content.

### Tab Structure

```
┌───────────────┬─────────────┬─────────────┐
│   Templates   │  Embed Code │  Distribute │
└───────────────┴─────────────┴─────────────┘
```

### Tab 1: Templates

**Purpose:** Select embed template style.

**Available Templates:**
| Template | Description | Avatar Support |
|----------|-------------|----------------|
| Slideshow | Image carousel with Q&A | Yes |
| Kiosk | Touch-friendly interface | Yes |
| Floating Widget | Overlay chat interface | Yes |
| Minimal | Simple text-based embed | No |
| Card | Compact preview card | No |

**Components:**
- Template cards with preview thumbnails
- "Preview" button (opens new tab)
- "Get Code" button (jumps to Embed Code tab)

### Tab 2: Embed Code

**Purpose:** Copy embed snippets for website integration.

**Components:**
- Embed code blocks for each template
- Copy buttons with confirmation
- API code samples (JavaScript, cURL, Python)
- Endpoint documentation

**Embed Token:**
Tokens are HMAC-SHA256 signed and include:
- `museumId`: Tenant identifier
- `projectId`: Project identifier
- `expiry`: Token expiration timestamp

**API Endpoints Listed:**
- `GET /api/public/projects/:id` - Project details
- `GET /api/public/projects/:id/questions` - All questions
- `POST /api/public/projects/:id/ask` - RAG question
- `GET /api/public/projects/:id/avatar` - Avatar info
- `GET /api/public/projects/:id/videos` - All videos

### Tab 3: Distribute

**Purpose:** Share content to external platforms.

**Components:**
- Distribution channel cards (YouTube, Meta, TikTok)
- Direct link generator with copy button
- Open in new tab button

**Distribution Channels (Coming Soon):**
- YouTube: Direct video upload
- Meta (Facebook/Instagram): Social sharing
- TikTok: Short-form content

**Direct Links:**
```
{origin}/embed/slideshow/{projectId}/{token}
```

---

## Shared Components

### BrandedLayout

Wrapper component providing consistent structure across all wizard pages.

**Features:**
- Header with navigation
- Progress stepper showing current stage
- Back/Next navigation between stages
- Museum branding integration

### Progress Stepper

Visual indicator of current position in the 4-stage workflow.

```tsx
<WizardSteps
  currentStep={1|2|3|4}
  steps={[
    { label: "Create", path: "/projects/new" },
    { label: "Assemble", path: `/projects/${id}/assemble` },
    { label: "Produce", path: `/projects/${id}/produce` },
    { label: "Publish", path: `/projects/${id}/publish` },
  ]}
/>
```

---

## Data Queries

### useProjectWorkspace Hook

Consolidated hook for project-related queries.

**File:** `client/src/hooks/useProjectWorkspace.ts`

**Provides:**
- Project data
- Modules list
- Questions (all, pending, approved)
- Embed token
- Cache invalidation helpers

**Usage:**
```typescript
const {
  project,
  modules,
  questions,
  pendingQuestions,
  approvedQuestions,
  embedToken,
  isLoading,
  invalidateProject,
  invalidateQuestions,
} = useProjectWorkspace(projectId);
```

---

## API Route Structure

### Project Routes
- `GET /api/projects/:id` - Get project details
- `PATCH /api/projects/:id` - Update project
- `DELETE /api/projects/:id` - Delete project

### Document Routes
- `GET /api/projects/:id/documents` - List documents
- `POST /api/projects/:id/documents` - Upload document
- `DELETE /api/documents/:id` - Delete document

### Question Routes
- `GET /api/projects/:id/questions` - List questions
- `POST /api/projects/:id/generate-questions` - Generate questions
- `PATCH /api/questions/:id` - Update question
- `DELETE /api/questions/:id` - Delete question

### Web Crawl Routes
- `GET /api/projects/:id/webcrawls` - List crawls
- `POST /api/projects/:id/webcrawls` - Add crawl
- `DELETE /api/projects/:id/webcrawls` - Flush all crawls

### Embed Routes
- `GET /api/projects/:id/embed-token` - Get embed token
- `POST /api/projects/:id/embed-token` - Generate new token

---

## State Management

### Local Component State
Each wizard page manages its own local state for:
- Active tab selection
- Form inputs
- UI toggles (modals, selections)

### Server State (TanStack Query)
All data fetching uses TanStack Query with:
- Automatic caching
- Stale-while-revalidate
- Optimistic updates for mutations
- Cache invalidation on success

### Persistence
Project data is persisted to PostgreSQL via the storage layer:
- Projects table: Core project data
- Documents table: Uploaded files and metadata
- Generated_questions table: Q&A pairs with status
- Web_crawls table: Crawled URLs and content
- Modules table: Content organization

---

## Error Handling

### Form Validation
All forms use Zod schemas for client-side validation before submission.

### API Errors
Centralized error handling with:
- `parseApiError()` for consistent error extraction
- Toast notifications for user feedback
- Error boundaries for catastrophic failures

**File:** `client/src/lib/error-handler.ts`

---

## Next Steps (Deferred Features)

1. **Tiered Question Generation** - Backend endpoint for generating questions by tier
2. **Voice Cloning Integration** - ElevenLabs voice cloning workflow
3. **HeyGen Video Generation** - Bulk video creation for approved Q&A
4. **MP4 Timeline Builder** - Full video editing interface
5. **Distribution Channels** - YouTube, Meta, TikTok integrations
6. **WPA Builder** - Progressive web app configuration
