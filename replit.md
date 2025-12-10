# MuseumMind V2

## Overview

MuseumMind V2 is an enterprise-grade RAG platform designed for museums and cultural institutions. Its primary purpose is to empower curators to develop interactive, AI-driven content experiences through a multi-step wizard workflow. The platform supports diverse project types—exhibitions, collections, conservation, and educational—by providing type-specific question generation, background document processing with vector search, and integration with HeyGen for avatar video content. The ambition is to deliver a comprehensive solution for digital content creation and distribution within the cultural heritage sector, enhancing visitor engagement and accessibility.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend
The frontend is built with React and TypeScript, using Vite, shadcn/ui (New York style), Radix UI, and Tailwind CSS for styling (supporting light/dark modes and custom theming with HSL variables). State management utilizes TanStack Query for server state and react-hook-form with Zod for client-side forms. Wouter handles client-side routing. Key design principles include a component-first, type-safe, and accessibility-focused approach.

### Backend
The backend uses Node.js with Express and TypeScript. It features PostgreSQL for session management via `connect-pg-simple` and Passport.js with `bcrypt` for authentication. Multi-tenancy is implemented with middleware scoping database queries by `museumId`. Asynchronous tasks like document processing and video generation are managed by a Bull job queue, backed by Redis. Real-time updates are provided via WebSocket using the `ws` library. The API follows RESTful principles with consistent error handling, modular domain routers, centralized error handling, rate limiting, and audit logging.

### Data Architecture
PostgreSQL, accessed via Neon serverless driver, is the primary database. Drizzle ORM provides type-safe interactions with a schema-first approach and `drizzle-kit` for migrations. The schema includes tables for `museums`, `users`, `projects`, `documents`, `generated_questions`, `modules`, `query_logs`, `background_jobs`, `visitor_sessions`, and `question_events`. Composite indexes are used for performance, and a `dublin_core` JSONB column stores metadata on `project_images`.

### Workflow System
The platform features a 4-stage wizard workflow: Create Project, Assemble Assets (upload content, Q&A, avatar videos), Produce Content (branding, avatar/voice selection, slideshows, MP4, PWAs, collections), and Publish (export, embed codes, distribution).

### Public Embed System
A secure, token-based system (HMAC-SHA256 signed) allows embedding content. Public API routes provide access to project data, questions, and avatars. A `SlideshowEmbed` component offers a responsive public-facing interface with Q&A and potential streaming integrations.

### Question Generation System
A two-phase question generation system creates 150 questions (50 per tier: casual_visitor, informed_viewer, scholar) then generates answers. It includes strict validation, manual question creation with auto-answering, and an approval system.

### Adaptive Question Progression System
This system learns from visitor interactions to adjust question recommendations. It uses `tier_weight`, `related_question_ids`, and `engagement_score` in `generated_questions` table, and `visitor_sessions` and `question_events` tables to track anonymous sessions, proficiency scores, and interaction logs. A recommendation service prioritizes questions based on visitor proficiency and automatically promotes visitors through engagement tiers (Explorer → Enthusiast → Expert).

### Expertise-Based Follow-Up System
The follow-up question system is designed for **expert interviews** - all respondents are experts. The system analyzes passion and engagement signals to determine whether to show informed_viewer or scholar-level questions. Casual_visitor tier questions are NEVER shown in the interview process.

**Expertise Levels (Expert Interview Context):**
- `engaged` - Baseline expert engagement → informed_viewer tier questions (4 follow-ups)
- `passionate` - Deep dive with passion signals → scholar tier questions (5 follow-ups)

**Signal Analysis:**
- **Nomenclature Score**: Detects specialized vocabulary (art terms, conservation language, cultural terminology)
- **Detail Level**: Measures response length, complexity, specificity, and analytical language
- **Passion**: Analyzes enthusiasm indicators, engagement phrases, and deep-dive language patterns
- **Speech Speed**: When voice features are used, interprets words-per-minute (80-120=thoughtful, 150-180=confident)
- **Engagement Depth**: Time spent, follow-up clicks, answers viewed (capped to prevent gaming)

**Composite Scoring:**
- nomenclature(25%) + detail(20%) + **passion(30%)** + speech(10%) + engagement(15%)
- Passion score >= 0.6 OR composite >= 0.55 triggers scholar-level questions

**Question Complexity Mapping:**
- engaged → informed_viewer tier questions only
- passionate → informed_viewer + scholar tier questions
- Fallback templates tiered (engaged/passionate) with no casual content

### MP4 Video Editor
Within the "Produce Content" stage, a timeline-based video editor allows creating narrated image slideshows. Features include drag-and-drop segment reordering, voice selection, narrative input, speech-to-text, batch editing, auto-timing, and bulk audio generation. The system defines `mp4_projects` and `mp4_segments` tables and corresponding API endpoints.

### Images Tab with Dublin Core Metadata
The "Assemble Assets" stage includes an Images tab for bulk image upload with support for 15 Dublin Core metadata fields, stored in a `dublin_core` JSONB column on the `project_images` table.

### Mobile App Builder
The "Produce Content" stage includes a Mobile App builder for creating mobile-friendly tour experiences. Features include:
- Image selection from project assets with drag-and-drop reordering
- Voice profile selection from ElevenLabs cloned voices
- Narrative text input with speech-to-text transcription (per-slide and batch recording)
- QR code generation for app installation/access
- Preview dialog to test the mobile experience

**Database Tables:**
- `mobile_app_projects`: Stores app configuration (name, splash screen, voice profile, access token, settings)
- `mobile_app_slides`: Stores individual slides (project image reference, narrative text, audio URL, sort order)

**Public Mobile App Page:**
- Accessible at `/mobile/:token` using token-based authentication
- Features splash screen with customizable colors and branding
- Swipe navigation between slides with touch gesture support
- Audio playback of narratives through device speaker
- Q&A dialog with suggested questions from the project's approved questions

**PWA (Progressive Web App) Features:**
- Dynamic manifest.json generation per mobile app token (`/api/public/mobile-app/:token/manifest.json`)
- Service worker for offline caching with stale-while-revalidate strategy (`/api/public/mobile-app/:token/sw.js`)
- Caches slide images and audio files for offline playback
- Install prompt appears on supported browsers for home screen installation
- Offline detection with visual indicator when network unavailable
- Apple mobile web app meta tags for iOS support
- Service-Worker-Allowed header enables wider scope control

**API Routes:**
- `GET /api/public/mobile-app/:token` - Fetch mobile app data (public)
- `POST /api/public/mobile-app/:token/ask` - Submit questions (public)
- `GET /api/projects/:projectId/mobile-apps` - List mobile apps for project (authenticated)
- `POST /api/projects/:projectId/mobile-apps` - Create new mobile app (authenticated)
- `PATCH /api/mobile-apps/:id` - Update mobile app (authenticated)
- `DELETE /api/mobile-apps/:id` - Delete mobile app (authenticated)
- `POST /api/mobile-apps/:id/slides` - Add slides (authenticated)
- `PATCH /api/mobile-apps/:appId/slides/:slideId` - Update slide (authenticated)
- `POST /api/mobile-apps/:id/slides/reorder` - Reorder slides (authenticated)

## External Dependencies

*   **Vector Database**: Pinecone (for semantic search and document embeddings)
*   **AI/ML Services**:
    *   OpenAI API (text embeddings, Q&A generation)
    *   HeyGen (avatar video generation - bulk MP4, streaming interactive)
    *   ElevenLabs (voice cloning, text-to-speech, voice profile management)
*   **File Storage**: S3-compatible object storage
*   **Session Store**: PostgreSQL via `connect-pg-simple`
*   **Job Queue**: Bull queue backed by Redis