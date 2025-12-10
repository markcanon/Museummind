# MuseumMind V2 - Wizard Workflow Instructions

This document provides detailed instructions for using the MuseumMind V2 platform's 4-stage wizard workflow. Each stage is designed to guide museum staff through the process of creating interactive, AI-driven content experiences.

> **Note on Feature Status:** Most core features are now fully implemented. Features marked with **(Placeholder)** are planned for future release. Features marked with **(Requires HeyGen)** or **(Requires ElevenLabs)** need the respective API keys configured. Check with your administrator for API configuration status.

---

## Table of Contents

1. [Stage 1: Create Project](#stage-1-create-project)
2. [Stage 2: Assemble Assets](#stage-2-assemble-assets)
3. [Stage 3: Produce Content](#stage-3-produce-content)
4. [Stage 4: Distribute](#stage-4-distribute)

---

## Stage 1: Create Project

### Summary

The Create Project stage is the foundation of any MuseumMind experience. This stage allows museum staff to establish a new project by selecting from predefined project types and entering relevant information specific to that type. 

Each project type (Exhibition-Artist, Exhibition-Multi Artist, Exhibition-Theme, Collection-Artist, Collection-Multi Artist, Collection-Theme, Conservation, Educational) presents a tailored set of fields. For instance, an Artist project on Georgia O'Keeffe would require entering her name, while a Multi-Artist and/or School project would require entering multiple artist names and potentially an art movement or school name.

The data collected in this stage—including Title, Description, Owner, Language, and type-specific fields—is used to configure the project's identity, inform AI-generated content, and establish the foundation for all subsequent stages.

### Process

#### Step 1: Access Project Creation
1. From the Dashboard, click the **"Create Project"** button
2. The system navigates to the project creation form

#### Step 2: Select Project Type
1. Choose a project type from the dropdown menu:
   - **Exhibition - Artist**: For single-artist exhibitions (requires Artist Name)
   - **Exhibition - Multi Artist and/or School**: For group shows or art movements (requires multiple Artist Names, optional School Name)
   - **Exhibition - Theme**: For thematic exhibitions (requires Theme Name)
   - **Collection - Artist**: For artist-focused permanent collections (requires Artist Name)
   - **Collection - Multi Artist and/or School**: For multi-artist collections (requires multiple Artist Names)
   - **Collection - Theme**: For thematically organized collections (requires Theme Name)
   - **Conservation**: For conservation-focused projects
   - **Educational**: For educational programming and outreach

2. Based on your selection, additional fields will appear dynamically

#### Step 3: Enter Project Details
1. **Title** (Required): Enter a descriptive project title (max 200 characters)
2. **Description** (Optional): Provide a brief overview of the project (max 1000 characters)
3. **Owner** (Optional): Specify the project owner or responsible curator (max 100 characters)
4. **Language** (Required): Select the primary language for content generation:
   - English, Spanish, French, German, Italian, Portuguese, Dutch, Chinese, Japanese

#### Step 4: Enter Type-Specific Fields
Depending on the selected project type:
- **Artist Name**: Enter the full name of the featured artist
- **Artist Names**: Enter multiple artist names separated by commas (minimum 2 required)
- **School Name**: Enter the art movement or school name (e.g., "Impressionism", "Bauhaus")
- **Theme Name**: Enter the thematic focus (e.g., "Nature and the Environment", "Urban Landscapes")

#### Step 5: Submit Project
1. Review all entered information
2. Click **"Create Project"** button
3. Upon successful creation, you are automatically navigated to the Assemble Assets stage

### Functional Description

**Inputs:**
- Project type selection (determines which fields are displayed)
- Title, Description, Owner, Language
- Type-specific fields (Artist Name, Artist Names, School Name, Theme Name)

**Processing:**
- Form validation ensures required fields are completed
- Type-specific validation (e.g., multi-artist projects require at least 2 names)
- Project record created in database with museum tenant association
- Project status set to "draft"

**Outputs:**
- New project record with unique ID
- Project metadata stored for AI content generation
- Navigation to Assemble Assets stage

**Dependencies:**
- User must be authenticated and associated with a museum tenant
- Project type determines which fields are required
- Language selection affects AI-generated content language

---

## Stage 2: Assemble Assets

### Summary

The Assemble Assets stage is where museum staff gather and organize all the raw materials that will power the conversational AI functionality and visual presentations. This stage consists of five specialized tabs:

1. **Interview**: Answer contextual questions about the project to provide the AI with curatorial insights
2. **Content Upload**: Upload documents (PDF, DOCX, TXT) that contain relevant information
3. **Images**: Upload and manage visual assets with Dublin Core metadata
4. **Crawled Content**: Add URLs for automatic web page content extraction
5. **Questions**: Review, approve, and manage AI-generated questions

All data captured across these tabs creates an underlying knowledge base that powers the conversational AI functionality and informs question generation.

### Process

#### Interview Tab **(Functional)**

The Interview tab allows curators to record video or audio interviews that capture curatorial expertise and insights.

**Objectives:**
- Capture curatorial expertise and insights not found in documents
- Record expert interviews with video/audio
- Generate transcripts using AI speech-to-text
- Build a richer knowledge base for visitor interactions

**Current Status:** Fully functional with video/audio recording, OpenAI Whisper transcription, and interview management.

**Process:**

*Recording an Interview:*
1. Click **"New Recording"** button to start
2. Choose recording mode:
   - **Video + Audio**: Records with camera and microphone
   - **Audio Only**: Records microphone only
3. Grant browser permissions when prompted
4. Click **"Start Recording"** to begin
5. Speak naturally about the project, artwork, or exhibition
6. Click **"Stop Recording"** when finished
7. Preview the recording before saving
8. Enter a title for the recording
9. Click **"Save"** to store the interview

*Managing Interviews:*
1. All recordings appear in the Interview List
2. Each interview shows:
   - Title and recording date
   - Duration
   - Transcription status (Pending, Processing, Completed)
   - Play/preview controls
3. Click **"Transcribe"** to generate text transcript
4. View transcript once processing completes
5. Click **delete icon** to remove an interview

*Transcription:*
- Uses OpenAI Whisper for accurate speech-to-text
- Transcripts stored with the recording
- Content available for question generation

**Results:**
- Interview recordings stored securely
- AI-generated transcripts from audio content
- Interview content feeds into the knowledge base
- Supports both in-person and remote expert capture

#### Content Upload Tab **(Functional)**

The Content Upload tab enables document ingestion for AI processing.

**Objectives:**
- Upload reference documents containing exhibition/collection information
- Process documents for vector embeddings and searchability
- Build the primary knowledge corpus for AI responses

**Current Status:** Document upload is fully functional. Documents are stored and tracked. Vector embedding requires OpenAI and Pinecone API configuration.

**Process:**
1. Click **"Upload"** button
2. Select one or more files (supported formats: PDF, DOCX, TXT)
3. Wait for upload to complete
4. View uploaded documents in the Document Library list
5. Each document shows:
   - File name and type icon
   - Processing status (Uploading, Processing, Ready, Failed)
   - Delete option for removal

**Results:**
- Documents stored in the system
- When APIs are configured: content is chunked and embedded using OpenAI
- When Pinecone is configured: embeddings stored for semantic search
- Document status tracked throughout processing lifecycle

#### Images Tab **(Functional)**

The Images tab manages visual assets for slideshows, videos, and mobile apps.

**Objectives:**
- Upload high-quality images of artworks, artifacts, or exhibition elements
- Attach Dublin Core metadata for cataloging and filtering
- Build the visual asset library for content production

**Current Status:** Image upload (single and bulk) is fully functional. Dublin Core metadata is stored with images. Images are available for use in all content builders.

**Process:**

*Single Image Upload:*
1. Click **"Upload Image"** button
2. Select an image file from your device
3. Image appears in the grid gallery

*Bulk Image Upload:*
1. Click **"Bulk Upload"** button to open the bulk upload dialog
2. Click **"Select Images"** to choose multiple images at once
3. Images appear as thumbnails in the left panel
4. For each image, you can apply Dublin Core metadata:
   - Select an image thumbnail to edit its metadata
   - Choose from 15 Dublin Core fields (Title, Creator, Subject, Description, Publisher, Contributor, Date, Type, Format, Identifier, Source, Language, Relation, Coverage, Rights)
   - Enter values for each field
   - Click **"Apply to This"** to save metadata for selected image
   - Click **"Apply to All"** to apply same metadata to all images
5. Check **"Skip metadata"** if uploading without metadata
6. Click **"Upload All"** to process the batch

*Managing Images:*
- View images in a responsive grid layout
- Click trash icon to delete an image
- Images with metadata show indicator badges

**Results:**
- Images stored with unique file URLs
- Dublin Core metadata preserved for cataloging
- Images available for Slideshow, MP4, Mobile App, and Collection builders
- Metadata enables filtering in public-facing views

#### Crawled Content Tab **(Functional)**

The Crawled Content tab extracts information from web pages.

**Objectives:**
- Import content from existing museum websites
- Capture online exhibition information
- Supplement document uploads with web-based resources

**Current Status:** URL submission and crawl tracking is functional. Web page content extraction processes in the background.

**Process:**
1. Enter a complete URL in the input field (including https://)
2. Click **"Add URL"** button
3. The system queues the page for crawling
4. View crawled pages in the list showing:
   - URL
   - Crawl status (Pending, Processing, Completed, Failed)
   - Extracted content preview (when available)
5. Use **"Clear All"** to remove all crawled content

**Results:**
- Web page content extracted and stored
- Text parsed similarly to uploaded documents
- Content available for question generation
- Enables sourcing information from existing digital resources

#### Questions Tab **(Functional - Requires OpenAI API)**

The Questions Tab displays AI-generated questions and allows curation.

**Objectives:**
- Review questions generated from uploaded content
- Approve or reject questions for public use
- Manually add custom questions
- Manage the question library for visitor interactions

**Current Status:** Question display, approval, and manual addition are functional. Automatic question generation requires OpenAI API configuration. Answer generation runs in background jobs.

**Process:**

*Generating Questions:*
1. After uploading documents/content, click **"Generate Questions"** button
2. When OpenAI API is configured, system generates 150 questions across three tiers:
   - **Casual Visitor** (50 questions): Simple, accessible questions
   - **Informed Viewer** (50 questions): Intermediate depth
   - **Scholar** (50 questions): Academic-level questions
3. Wait for generation to complete (processing happens in background)

*Reviewing Questions:*
1. Questions appear organized by tier (Pending and Approved sections)
2. Each question shows:
   - Question text
   - Answer (when generated)
   - Tier badge
   - Approval status
3. Click **checkmark icon** to approve a question
4. Click **X icon** to reject a question
5. Only approved questions appear in public-facing interfaces

*Adding Custom Questions:*
1. Click **"Add Question"** button
2. Enter question text
3. Select tier (Casual Visitor, Informed Viewer, Scholar)
4. When OpenAI is configured, system automatically generates an answer
5. New question appears in the pending list for approval

**Results:**
- Curated question set stored in database
- Three-tier system accommodates different audience levels
- Approved questions available for Q&A features in mobile apps
- Custom questions allow addressing specific curatorial priorities

### Functional Description

**Inputs:**
- Interview answers (text or voice transcription)
- Document files (PDF, DOCX, TXT)
- Image files with optional Dublin Core metadata
- Web page URLs
- Manual question entries

**Processing:**
- Documents parsed and chunked for embedding
- Images processed and stored with metadata
- Web pages crawled and content extracted
- AI generates 150 questions (50 per tier) from knowledge base
- AI generates answers for each question

**Outputs:**
- Knowledge base populated in vector database (Pinecone)
- Image library ready for content production
- Curated question set for public engagement
- Processing status tracked for all assets

**Dependencies:**
- Project must exist (Stage 1 completed)
- OpenAI API for embeddings and question generation
- Pinecone for vector storage
- File storage for uploaded documents and images
- Web crawler for URL processing

---

## Stage 3: Produce Content

### Summary

The Produce Content stage transforms assembled assets into polished, distributable content formats. This stage provides specialized builders for creating:

1. **Branding**: Configure visual identity with colors, logos, and styling
2. **Avatars**: Select or configure HeyGen AI avatars for video narration
3. **Voices**: Manage ElevenLabs voice profiles for audio narration
4. **Slideshow**: Build interactive web-based presentations
5. **MP4 Video**: Create narrated video files with timeline editing
6. **Mobile App**: Build swipe-navigation mobile experiences with QR access
7. **Collection Template**: Create filterable image galleries with sub-collections

Each builder provides drag-and-drop interfaces, real-time previews, and export capabilities tailored to different distribution channels.

### Process

#### Branding Tab

Configure the visual identity for all content outputs.

**Objectives:**
- Establish consistent visual branding across all formats
- Configure color schemes for slideshows and apps
- Set up logo placement and styling

**Process:**
1. Select a color theme preset:
   - Museum Classic
   - Modern Minimal
   - Warm Heritage
   - Dark Elegant
   - Custom Colors

2. For Custom Colors, configure:
   - **Slide Background Color**: Main presentation background
   - **Info Panel Background Color**: Side panel and overlay backgrounds
   - **Button Color**: Interactive element colors
   - **Text Color**: Primary text color
   - **Overlay Color & Opacity**: Image overlay settings

3. Upload museum logo (optional):
   - Select logo placement (top-left, top-center, top-right)
   - Logo appears in slideshows and apps

**Results:**
- Branding settings saved to project
- Colors applied to all generated content
- Consistent visual identity across distribution formats

#### Avatars Tab **(Requires HeyGen Integration)**

Select AI avatars for video narration.

**Objectives:**
- Choose HeyGen avatars for video presentations
- Configure avatar appearance and style
- Preview avatar options before selection

**Current Status:** Avatar selection UI is present. Full HeyGen API integration for video generation requires HeyGen API credentials and is in development.

**Process:**
1. Browse available HeyGen avatars
2. View avatar previews showing appearance and style
3. Select preferred avatar for video content
4. Avatar selection applies to:
   - Slideshow with Video Avatar format
   - MP4 videos with narration
   - PWA Mobile Apps with avatar guides

**Results:**
- Avatar assignment saved to project
- Selected avatar used in video generation (when HeyGen integration is active)
- HeyGen API integration activated for rendering

#### Voices Tab **(Requires ElevenLabs Integration)**

Manage ElevenLabs voice profiles for narration.

**Objectives:**
- Create custom cloned voices
- Select voice profiles for audio narration
- Configure voice settings for content

**Current Status:** Voice profile management is functional. Audio generation requires ElevenLabs API credentials to be configured.

**Process:**
1. View available voice profiles
2. To create a new cloned voice:
   - Click **"Add Voice"** button
   - Enter voice name
   - Upload voice sample (audio file)
   - Wait for cloning to complete (status: Pending → Processing → Completed)
3. Select a voice as default for the project
4. Voice profiles show:
   - Name
   - Cloning status
   - Default indicator

**Results:**
- Voice profiles stored with ElevenLabs (when API is configured)
- Selected voice used for audio generation
- Audio narration available for MP4 and Mobile App builders

#### Slideshow Template Tab **(Functional)**

Build interactive web-based presentations.

**Objectives:**
- Arrange images into a presentation sequence
- Add captions and descriptions
- Configure slideshow behavior
- Preview and export the slideshow

**Current Status:** The slideshow builder is fully functional. Drag-and-drop ordering, captions, and preview work. The "Embed Avatar" toggle requires HeyGen integration.

**Process:**

*Opening the Builder:*
1. Click **"Build Slideshow"** button
2. Project images load into the builder interface

*Arranging Slides:*
1. View slides in a grid layout
2. **Drag and drop** slides to reorder
3. Each slide shows:
   - Order number badge
   - Image preview
   - Caption indicator (if description exists)
   - Action buttons

*Adding Descriptions:*
1. Click **message icon** on a slide
2. Enter caption/description text in dialog
3. Click **"Save"** to apply
4. Slides with descriptions show "Has caption" badge

*Removing Slides:*
1. Click **trash icon** on a slide
2. Slide removed from presentation (not deleted from library)

*Preview and Save:*
1. Click **"Preview"** button to open fullscreen preview
2. Use arrow buttons to navigate slides
3. Click **"Save"** to store slideshow order
4. Toggle **"Embed Avatar"** to include AI avatar in presentation

**Results:**
- Slideshow configuration saved
- Slide order and descriptions preserved
- Ready for distribution with embed code or direct link

#### MP4 Video Template Tab **(Functional)**

Create narrated video files with timeline editing and FFmpeg-powered rendering.

**Objectives:**
- Arrange images into a video timeline
- Add narrative text for each segment
- Configure audio narration with voice profiles
- Generate audio and render downloadable MP4 video

**Current Status:** Fully functional with timeline editing, audio generation, and video rendering. Uses FFmpeg for high-quality video compilation. Audio generation requires ElevenLabs API.

**Process:**

*Opening the Builder:*
1. Click **"Build MP4"** button
2. Project images load as video segments

*Timeline Editing:*
1. View segments in timeline order
2. **Drag and drop** to reorder segments
3. Each segment shows:
   - Image preview
   - Duration (calculated from narrative length)
   - Narrative text area
   - Audio indicator (if generated)
   - Selection checkbox

*Adding Narration:*
1. Select a voice profile from the dropdown
2. For each segment:
   - Type narrative text in the text area, OR
   - Click **microphone icon** for speech-to-text input
   - Duration auto-calculates based on word count (150 words/minute)
3. For batch narration:
   - Select multiple segments using checkboxes
   - Enter text in the batch narrative field
   - Click **"Apply"** to distribute text across selected segments

*Generating Audio:*
1. After entering narratives, click **"Generate All Audio"**
2. System generates audio for each segment using selected voice
3. Audio URLs saved to segments
4. Preview audio with play buttons

*Total Duration:*
- Timeline displays total video duration
- Each segment duration based on narrative length
- Minimum 3 seconds, calculated from word count

*Rendering and Export:*
1. Click **"Preview"** to view slideshow-style preview
2. Click **"Render Video"** to start MP4 generation
3. Progress indicator shows rendering status (0-100%)
4. Once complete, click **"Download MP4"** to save video file
5. Video includes:
   - All segments in timeline order
   - Audio narration synced to each segment
   - Smooth transitions between segments
   - HD quality output (1920x1080)

**Results:**
- Video timeline configuration saved
- Audio narration generated via ElevenLabs
- MP4 video rendered using FFmpeg
- Downloadable video file ready for distribution
- Segments include images, narratives, and synchronized audio

#### Mobile App Template Tab **(Functional)**

Build swipe-navigation mobile experiences with PWA support for offline use and home screen installation.

**Objectives:**
- Create mobile-friendly tour experiences
- Add slide narration with audio
- Generate QR codes for app access
- Configure splash screen and branding
- Enable offline use via Progressive Web App (PWA) technology

**Current Status:** Fully functional with PWA support. Includes offline caching, home screen installation, and network status detection. Audio generation requires ElevenLabs API.

**Process:**

*Opening the Builder:*
1. Click **"Build Mobile App"** button
2. Enter app name
3. Project images load as slides

*Slide Management:*
1. **Drag and drop** slides to reorder
2. Each slide shows:
   - Image preview
   - Narrative text area
   - Audio indicator
   - Selection checkbox

*Adding Narration:*
1. Select voice profile from dropdown
2. For each slide:
   - Type narrative in text area, OR
   - Click **microphone icon** for speech-to-text
3. For batch entry:
   - Select multiple slides
   - Enter text in batch field
   - Click **"Apply"** to distribute

*Generating Audio:*
1. Click **"Generate All Audio"**
2. Audio generated for slides with narrative text
3. Audio plays on public mobile app

*Splash Screen Configuration:*
1. Configure splash screen settings:
   - **Splash Title**: Main heading on splash screen
   - **Splash Subtitle**: Secondary text
   - **Background Color**: Splash screen background
   - **Text Color**: Splash screen text color
   - **Logo**: Optional logo image
2. Visitors see splash screen before tour begins

*QR Code Generation:*
1. Click **"Save App"** to generate access token
2. Click **"Show QR Code"** to display scannable code
3. Visitors scan code to access mobile experience

*Preview:*
1. Click **"Preview"** to test mobile interface
2. Swipe left/right to navigate slides
3. Audio plays automatically when available
4. Q&A dialog shows approved questions

**PWA Features (Automatic):**

When visitors access the mobile app, they get Progressive Web App features:

1. **Install Prompt**: On supported browsers, an "Install" button appears allowing visitors to add the tour to their home screen
2. **Offline Support**: Slides and audio are cached automatically so the tour works without internet
3. **Offline Indicator**: A yellow "Offline" badge appears when network is unavailable
4. **Native-Like Experience**: Installed app opens fullscreen without browser UI
5. **iOS Support**: Apple mobile web app meta tags enable iOS home screen installation

*Technical Details:*
- Dynamic manifest.json generated per app token
- Service worker caches slide images and audio files
- Stale-while-revalidate strategy keeps content fresh when online
- Works in areas with spotty WiFi coverage

**Results:**
- Mobile app configuration saved with unique token
- Audio narration generated
- QR code ready for distribution
- PWA installable on visitor devices
- Offline-capable for museum floor use
- Public URL: `/mobile/:token`

#### Collection Template Tab **(Functional)**

Create filterable image galleries with sub-collections.

**Objectives:**
- Organize images into themed sub-collections
- Apply Dublin Core metadata for filtering
- Create public gallery with grid layout options
- Enable search and metadata filtering

**Current Status:** Collection creation, sub-collection management, image upload with metadata, and public gallery viewing are fully functional. Public collections accessible via token-based URLs.

**Process:**

*Creating a Collection:*
1. Click **"New Collection"** button
2. Enter collection name in the input field
3. Click **"Save Collection"** to create
4. Collection receives unique access token

*Managing Sub-Collections:*
1. In the Sub-Collections section:
   - Enter sub-collection name
   - Enter Collection Area (for grouping)
   - Click **"Add"** button
2. Sub-collections appear as cards
3. Click **trash icon** to delete a sub-collection

*Uploading Images:*
1. Click **"Bulk Upload"** button
2. Select multiple images
3. For each image:
   - Select from left panel thumbnails
   - **Collection Area** field appears first (maps to sub-collection)
   - Apply Dublin Core metadata fields:
     - Title, Creator, Subject, Description
     - Publisher, Contributor, Date, Type
     - Format, Identifier, Source, Language
     - Relation, Coverage, Rights
   - Click **"Apply to This"** or **"Apply to All"**
4. Click **"Upload"** to process images
5. Images assigned to sub-collections based on Collection Area

*Grid Layout Options:*
- Select from: 1, 2x2, 3x3, 4x4, 5x5
- Affects public gallery display

*Preview and Share:*
1. Click preview icon to view public gallery
2. Copy embed code for website integration
3. Share public link: `/collection/:token`

**Results:**
- Collection configuration saved
- Sub-collections organized by Collection Area
- Images with full Dublin Core metadata
- Public gallery with filters and grid options
- Embed code for website integration

### Functional Description

**Inputs:**
- Project images from Assemble Assets stage
- Color and branding preferences
- Avatar and voice selections
- Slide ordering and descriptions
- Narrative text (typed or speech-to-text)
- Collection structure and metadata

**Processing:**
- Branding settings saved to project
- Slideshow order and captions stored
- MP4 segments with calculated durations
- Audio generated via ElevenLabs TTS API
- Mobile app configurations with access tokens
- Collection images organized with metadata

**Outputs:**
- Configured templates ready for distribution
- Audio files for narrated content
- QR codes for mobile access
- Embed codes for web integration
- Public URLs for external access

**Dependencies:**
- Images must be uploaded (Stage 2)
- Voice profiles needed for audio generation
- ElevenLabs API for TTS
- HeyGen API for avatar videos
- Approved questions for Q&A features

---

## Stage 4: Distribute

### Summary

The Distribute stage is the final step where completed content is published and shared. This stage provides two main sections:

1. **Layout Tab**: Overview of available content formats with preview and export options
2. **Integrate Tab**: Integration guides for external platforms (YouTube, Meta, TikTok, Google)

Additionally, the Collection Templates table provides quick access to manage and share all collection galleries created in Stage 3.

> **Current Status:** The Distribute page displays all available output formats. Preview functionality works for slideshows and public collection galleries. Export buttons for MP4, PWA, and other formats are placeholders pending backend implementation. The Collection Templates table is fully functional for managing and sharing collections.

### Process

#### Layout Tab

View and access all available content formats.

**Available Formats:**

*Slideshow:* **(Preview Functional)**
- Web-based interactive presentation
- Features: Auto-advance, manual navigation, fullscreen, responsive
- Click **"Preview"** to view in new tab ✓
- Click **"Export"** for downloadable version (placeholder)

*Slideshow with Video Avatar:* **(Requires HeyGen)**
- AI-powered avatar narration
- Features: HeyGen avatar, natural voice, pre-generated content
- Click **"Preview"** to view with avatar (requires HeyGen API)

*MP4 Video:* **(Functional)**
- Downloadable video file
- Features: HD quality (1920x1080), voice narration, configurable duration, museum branding
- Uses FFmpeg for professional video rendering
- Click **"Render Video"** to generate MP4
- Progress indicator shows rendering status
- Click **"Download MP4"** when complete

*PWA Mobile App:* **(Functional)**
- Progressive Web App for mobile devices
- Features: Offline support, installable, QR access, native experience
- Includes service worker for offline caching
- Install prompt appears on supported browsers
- Offline indicator when network unavailable
- Access via QR code or direct link: `/mobile/:token`

*PWA Mobile App with Avatar:* **(Placeholder)**
- Mobile app with AI avatar video guides
- Features: HeyGen avatar guides, offline video, interactive Q&A, multi-language
- Click **"Generate PWA + Avatar"** - not yet implemented

*Interactive Gallery:* **(Placeholder)**
- Grid-based browsable gallery with lightbox
- Features: Click to expand, keyboard navigation, lazy loading, SEO optimized
- Click **"Export Gallery"** - not yet implemented

*Embed Widget:* **(Placeholder)**
- Drop-in widget for any website
- Features: One-line integration, customizable styling, auto-updates
- Click **"Get Embed Code"** - not yet implemented

*Story Format:* **(Placeholder)**
- Vertical 9:16 format for social media
- Features: 1080x1920 vertical, tap to advance, platform-optimized
- Click **"Export Stories"** - not yet implemented

**Collection Templates Table:** **(Fully Functional)**

When collections exist, a table displays:
- Collection name
- Action icons (all functional):
  - **Eye icon**: Preview collection in new tab ✓
  - **Code icon**: Copy embed code to clipboard ✓
  - **Copy icon**: Copy public link to clipboard ✓
  - **Link icon**: Edit collection in Produce Content ✓

**Process:**
1. Review available formats
2. Click action buttons to preview (functional for slideshow and collections)
3. For collections, use table icons to preview, share, or edit

#### Integrate Tab **(Informational Guides)**

Platform-specific integration guides with best practices. These are instructional cards—actual export functionality depends on the corresponding export features being implemented.

**YouTube Integration:**
- Best practices for video content:
  - Use 1920×1080 HD resolution
  - Add museum branding overlay
  - Include chapter markers
  - Optimize titles & descriptions for SEO
- Expand **"Step-by-Step Instructions"** for detailed guide
- Export button is placeholder pending MP4 export implementation

**Meta (Facebook/Instagram) Integration:**
- Best practices for Meta platforms
- Recommended formats and dimensions
- Step-by-step posting guide
- Export button is placeholder

**TikTok Integration:**
- Recommendations for vertical Story Format
- Platform-specific optimization tips
- Engagement best practices
- Export button is placeholder

**Google Arts & Culture Integration:**
- Guidelines for gallery/slideshow format
- Google-specific metadata requirements
- Partnership and submission information
- Export button is placeholder

### Functional Description

**Inputs:**
- Completed templates from Stage 3
- Collection configurations
- Platform selection for export

**Currently Functional Processing:**
- Slideshow preview generation
- Collection public gallery access via token URLs
- Embed code generation for collections
- Public link copying for collections
- MP4 video rendering via FFmpeg
- PWA packaging with service worker and manifest generation

**Pending Implementation:**
- Story format conversion
- Platform-specific exports

**Currently Available Outputs:**
- Public URLs for slideshows and collections ✓
- Embed codes for collections ✓
- Collection QR codes (via Mobile App builder) ✓
- Downloadable MP4 video files ✓
- Installable PWA packages with offline support ✓

**Pending Outputs:**
- Social media story exports

**Dependencies:**
- Templates must be configured (Stage 3)
- Images and content must be assembled (Stage 2)
- Voice/avatar selections require API keys for narrated content
- MP4 rendering uses FFmpeg (pre-installed)
- PWA features require HTTPS for service worker (automatic in production)

---

## Workflow Progress Tracking

Throughout the wizard, a progress bar indicates the current stage:

1. **Create** - Project setup and configuration
2. **Assemble** - Asset gathering and content preparation
3. **Produce** - Template building and content creation
4. **Configure** - Output format selection
5. **Distribute** - Publishing and sharing

Navigation buttons allow moving between stages:
- **Back** buttons return to previous stages for edits
- **Next/Continue** buttons advance to subsequent stages
- **Back to Projects** returns to the main dashboard

---

## Quick Reference

| Stage | Purpose | Key Actions |
|-------|---------|-------------|
| Create Project | Establish project identity | Select type, enter details, set language |
| Assemble Assets | Gather raw materials | Upload docs, images, crawl URLs, generate questions |
| Produce Content | Build output templates | Configure branding, build slideshows/videos/apps/collections |
| Distribute | Publish and share | Preview, export, get embed codes, integrate with platforms |

---

## Support

For additional assistance with the MuseumMind V2 wizard:
- Use the **Tutorial** button available on each page
- Contact your museum's MuseumMind administrator
- Refer to the platform help documentation
