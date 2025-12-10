# MuseumMind V2: UI/UX Specification

**Version:** 2.0  
**Date:** November 21, 2025  
**Purpose:** Detailed page-by-page functionality, dependencies, and user experience specifications

---

## Table of Contents

1. [Project Creation Wizard (5 Steps)](#project-creation-wizard)
2. [Admin Dashboard](#admin-dashboard)
3. [Module Configuration Pages](#module-configuration-pages)
4. [Analytics & Reports](#analytics--reports)
5. [System Administration](#system-administration)
6. [Public-Facing Pages](#public-facing-pages)

---

## Project Creation Wizard

### Overview
A progressive 5-step wizard that guides museum staff through creating a new interactive project from scratch to publication. Each step saves progress automatically and can be revisited for editing.

**Visual Layout:**
```
┌────────────────────────────────────────────────────────────┐
│  Step 1: Create → Step 2: Content → Step 3: Program →     │
│  Step 4: Configure → Step 5: Distribute                    │
│  [=========================================>    ] 80%       │
└────────────────────────────────────────────────────────────┘
│                                                            │
│                    [Page Content]                          │
│                                                            │
│  [Back]                          [Save Draft] [Continue →] │
└────────────────────────────────────────────────────────────┘
```

---

## Step 1: Create Project

### Purpose
Gather basic project information and set up initial configuration before content upload.

### Page Layout

**Header Section:**
- Wizard progress indicator (Step 1 of 5)
- Page title: "Create Your Project"
- Subtitle: "Let's start with the basics"

**Main Content Area:**

#### Section 1: Project Type Selection (Required)
**UI Component:** Radio card grid (2 columns on desktop, 1 on mobile)

```
┌──────────────────────┐  ┌──────────────────────┐
│  📚 Exhibition       │  │  🏛️ Collection       │
│  ─────────────────   │  │  ─────────────────   │
│  ○ Single Artist     │  │  ○ Single Artist     │
│  ○ Multiple Artists  │  │  ○ Multiple Artists  │
│  ○ Thematic          │  │  ○ Thematic          │
└──────────────────────┘  └──────────────────────┘

┌──────────────────────┐  ┌──────────────────────┐
│  🔬 Conservation     │  │  🎓 Educational      │
│  Research & docs     │  │  Learning programs   │
└──────────────────────┘  └──────────────────────┘
```

**Behavior:**
- Clicking a card selects it (highlighted border, checkmark icon)
- Sub-options appear with animation when parent is selected
- Only one project type can be selected at a time
- Selection updates "Dynamic Fields" section below

#### Section 2: Basic Information (Required)

**Form Fields:**

1. **Project Name** (Text input, required)
   - Placeholder: "e.g., Van Gogh: The Sunflowers Exhibition"
   - Max length: 200 characters
   - Real-time character count below input
   - Validation: Must be unique within museum
   - Error message: "A project with this name already exists"

2. **Project Description** (Textarea, optional)
   - Placeholder: "Describe the project's focus, themes, and goals..."
   - Max length: 1000 characters
   - Rich text editor with basic formatting (bold, italic, lists)
   - Auto-save draft every 30 seconds

3. **Project Dates** (Date range picker, optional)
   - Start Date (calendar picker)
   - End Date (calendar picker)
   - Validation: End date must be after start date
   - Helper text: "Leave blank for permanent collections"

4. **Project Owner** (Text input, optional)
   - Placeholder: "Department or curator name"
   - Auto-complete from previous projects
   - Max length: 100 characters

#### Section 3: Dynamic Fields (Based on Project Type)

**If "Single Artist" selected:**
- **Artist Name** (Text input, required)
  - Placeholder: "e.g., Vincent van Gogh"
  - Auto-complete from museum's artist database

**If "Multiple Artists" selected:**
- **Artist Names** (Multi-input tag field, required)
  - Add artist names one at a time
  - Each name becomes a removable tag
  - Minimum 2 artists required
- **School/Movement** (Text input, optional)
  - Placeholder: "e.g., Post-Impressionism"

**If "Thematic" selected:**
- **Theme Name** (Text input, required)
  - Placeholder: "e.g., Women in Renaissance Art"

#### Section 4: Target Audience & Language (Required)

**Target Audience** (Dropdown select)
- Options: General Public, Students (K-12), University Students, Researchers, Art Enthusiasts
- Default: General Public
- Helper text: "This helps tailor the AI's tone and complexity"

**Language** (Dropdown select)
- Options: English, Spanish, French, German, Italian, Portuguese, Dutch, Chinese, Japanese
- Default: English
- Icon flag next to each language
- Note: "Additional languages can be enabled after project creation"

#### Section 5: Visual Branding (Optional)

**Hero Image Upload** (Drag-and-drop or file picker)
```
┌─────────────────────────────────────────┐
│  📸 Drop an image or click to browse   │
│                                         │
│      [Recommended: 1200x600px]         │
└─────────────────────────────────────────┘
```
- Accepted formats: JPG, PNG, WebP
- Max file size: 5MB
- Image preview after upload with crop/resize tool
- Remove button to delete uploaded image

**Color Theme** (Color picker)
- Primary color selector (hex input + visual picker)
- Preview of color in UI elements
- Default: Museum's brand color (from settings)
- Accessible contrast checker (warns if text won't be readable)

### Dependencies
- **Backend API:** `POST /api/projects` (create new project)
- **Data:** Museum's existing artist database for auto-complete
- **User permissions:** Must have "staff" or "admin" role
- **Session:** User must be authenticated

### Validation Rules
- Project name is required and unique
- Project type is required
- If Single Artist: artist name required
- If Multiple Artists: minimum 2 artists required
- If Thematic: theme name required
- Target audience and language are required
- Dates: end date must be after start date (if provided)
- Hero image: max 5MB, valid image format

### Actions

**"Back" Button** (Disabled on Step 1)
- Not clickable on first step

**"Save Draft" Button**
- Saves current form state without validation
- Shows toast notification: "Draft saved successfully"
- Project status set to "draft"
- Redirects to Projects Dashboard

**"Continue →" Button** (Primary action)
- Validates all required fields
- Shows inline error messages if validation fails
- If valid: saves project and advances to Step 2
- Loading state while saving
- Success: Smooth transition to next step

### Error States
- Empty required fields: Red border + error message below field
- Invalid date range: "End date must be after start date"
- Duplicate project name: "A project with this name already exists"
- Image upload failure: "Failed to upload image. Please try again."
- Network error: "Connection lost. Your changes are saved locally and will sync when online."

---

## Step 2: Content Upload & Interview

### Purpose
Upload documents, crawl web pages, and conduct AI-powered interviews to gather content for the RAG system.

### Page Layout

**Header Section:**
- Wizard progress indicator (Step 2 of 5)
- Page title: "Add Your Content"
- Subtitle: "Upload documents, add web content, or interview with AI"

**Tab Navigation:**
```
┌─────────────┬─────────────┬─────────────┐
│ 📄 Documents│ 🌐 Web Pages│ 🎤 Interview│
└─────────────┴─────────────┴─────────────┘
```

---

### Tab 1: Documents

**Upload Area** (Prominent drag-and-drop zone)
```
┌────────────────────────────────────────────────────┐
│                                                    │
│         📄 Drop files here or click to browse      │
│                                                    │
│   Supported: PDF, DOCX, TXT, Images (JPG, PNG)   │
│              Max file size: 50MB                   │
│                                                    │
└────────────────────────────────────────────────────┘
```

**Behavior:**
- Drag-and-drop highlights zone on hover
- Multiple file selection supported
- Click opens native file picker
- Files begin uploading immediately on selection

**Upload Queue** (Below upload area)

Each file shows:
```
┌────────────────────────────────────────────────────┐
│ 📄 exhibition-catalog.pdf (2.4 MB)                │
│ [████████████████████░░░░] 75% - Uploading...     │
│                                          [Cancel]  │
└────────────────────────────────────────────────────┘
```

**States:**
- Uploading: Progress bar + percentage
- Processing: Spinner + "Extracting text..."
- Success: Green checkmark + "Ready" (2,450 tokens)
- Error: Red X + error message + [Retry] button

**Uploaded Documents List** (Appears after first successful upload)

Table view with columns:
- Checkbox (for bulk actions)
- File name (truncated with tooltip on hover)
- Type (PDF, DOCX, TXT, Image)
- Size
- Status (Processing, Ready, Failed)
- Tokens (extracted token count)
- Uploaded date
- Actions (View, Download, Delete)

**Bulk Actions Bar** (Appears when checkboxes selected)
```
┌────────────────────────────────────────────────────┐
│ 3 items selected   [Delete] [Download ZIP]        │
└────────────────────────────────────────────────────┘
```

**Empty State** (Before any uploads)
```
        📭
    No documents yet
    
    Upload your first document to get started
    
    [Browse Files]
```

---

### Tab 2: Web Pages

**URL Input Section**
```
┌────────────────────────────────────────────────────┐
│ Enter a URL to crawl                               │
│ ┌────────────────────────────────────────┐        │
│ │ https://example.com/collection/artwork │ [Add]  │
│ └────────────────────────────────────────┘        │
│                                                    │
│ Examples:                                          │
│ • Museum collection pages                          │
│ • Artist biography pages                           │
│ • Exhibition announcements                         │
└────────────────────────────────────────────────────┘
```

**Crawl Options** (Expandable accordion)
```
▼ Advanced Options
  ☐ Follow internal links (crawl entire site section)
  ☐ Extract images with alt text
  Max depth: [2] levels
  Max pages: [10] pages
```

**Crawled Pages List**

Table view:
- URL (truncated, click to open in new tab)
- Title (extracted from page)
- Status (Queued, Crawling, Completed, Failed)
- Word count
- Images extracted
- Crawled date
- Actions (View content, Re-crawl, Delete)

**Crawling Progress** (Live updates via WebSocket)
```
┌────────────────────────────────────────────────────┐
│ Crawling: https://example.com/collection          │
│ Found 5 pages, processed 3/5                       │
│ [███████████░░░░░] 60%                            │
└────────────────────────────────────────────────────┘
```

**Empty State**
```
        🌐
    No web pages crawled
    
    Add a URL to start crawling web content
    
    [Add URL]
```

---

### Tab 3: Interview (AI-Powered Conversational Interview)

**Purpose:** Conduct a dynamic AI interview that generates Q&A pairs directly from curator expertise.

**Interview Interface** (Chat-like UI)

**Status Bar** (Top)
```
┌────────────────────────────────────────────────────┐
│ 🎤 Interview in progress | 12 Q&A pairs generated │
│                                [End Interview]     │
└────────────────────────────────────────────────────┘
```

**Conversation Area** (Scrollable chat interface)

AI questions appear on the left, curator answers on the right:
```
┌────────────────────────────────────────────────────┐
│                                                    │
│  🤖 AI Interviewer                                │
│  ┌─────────────────────────────────────────────┐ │
│  │ Tell me about the main themes in this       │ │
│  │ exhibition. What should visitors understand?│ │
│  └─────────────────────────────────────────────┘ │
│                                                    │
│                         Your Answer 👤            │
│  ┌─────────────────────────────────────────────┐ │
│  │ The exhibition explores the evolution of    │ │
│  │ Van Gogh's use of color, particularly...    │ │
│  └─────────────────────────────────────────────┘ │
│                                                    │
│  🤖 AI Interviewer                                │
│  ┌─────────────────────────────────────────────┐ │
│  │ Fascinating! Can you elaborate on his       │ │
│  │ sunflower paintings specifically?           │ │
│  └─────────────────────────────────────────────┘ │
│                                                    │
└────────────────────────────────────────────────────┘
```

**Answer Input Area** (Bottom, sticky)
```
┌────────────────────────────────────────────────────┐
│ Your answer:                                       │
│ ┌────────────────────────────────────────────────┐│
│ │ Type your response here...                     ││
│ │                                                ││
│ └────────────────────────────────────────────────┘│
│                                                    │
│ 💡 Tip: Be specific and detailed. The AI will    │
│    generate follow-up questions based on your     │
│    responses.                                      │
│                                                    │
│ [🎙️ Voice Input]              [Submit Answer →]  │
└────────────────────────────────────────────────────┘
```

**Behavior:**
- AI asks initial question based on project type and metadata
- Curator types or speaks answer (voice-to-text)
- AI analyzes answer and generates contextual follow-up
- Each Q&A pair is automatically saved and embedded
- Interview can be paused and resumed later
- Curator can end interview at any time

**Interview Controls**
- **Voice Input:** Click to activate browser speech recognition
- **Submit Answer:** Sends response to AI for next question
- **Skip Question:** AI generates alternative question
- **End Interview:** Saves all Q&A pairs and returns to main view

**Before Interview Started** (Empty state)
```
        🎤
    Start an AI Interview
    
    Our AI will ask you questions about your project
    and turn your answers into searchable content.
    
    Average interview: 15-20 minutes
    Generates: 10-15 Q&A pairs
    
    [Start Interview]
```

**After Interview Completed**
```
✅ Interview complete!

Generated 14 Q&A pairs from your responses.
All pairs have been embedded in your knowledge base.

[View Q&A Pairs] [Start New Interview]
```

---

### Tab Dependencies & Content Summary

**Content Summary Panel** (Right sidebar, visible on all tabs)
```
┌────────────────────────────┐
│  📊 Content Summary        │
│  ─────────────────────────│
│                            │
│  Documents: 5              │
│  Web Pages: 3              │
│  Interview Q&As: 14        │
│  ─────────────────────────│
│  Total Tokens: 45,230      │
│                            │
│  ✅ Ready to generate      │
│     questions              │
└────────────────────────────┘
```

**Minimum Requirements to Continue:**
- At least 1 document, OR
- At least 1 web page, OR
- At least 5 interview Q&A pairs

**Warning if no content:**
```
⚠️ No content uploaded yet

Please add at least one document, web page, or complete
an interview before continuing to the next step.
```

### Dependencies
- **Backend API:**
  - `POST /api/projects/:id/documents` (file upload)
  - `POST /api/projects/:id/crawl` (web crawling)
  - `POST /api/projects/:id/interview/start` (begin interview)
  - `POST /api/projects/:id/interview/answer` (submit answer)
  - `GET /api/projects/:id/content-summary` (fetch stats)
- **External Services:**
  - OpenAI API (text extraction, interview questions)
  - Object Storage (file uploads)
  - Background job queue (document processing)
- **WebSocket:** Real-time updates for upload progress, crawl status

### Actions

**"Back" Button**
- Returns to Step 1 (Create Project)
- Warns if upload in progress: "Upload in progress. Are you sure?"

**"Continue →" Button**
- Validates minimum content requirement
- If no content: Shows error message
- If valid: Advances to Step 3 (Content Programming)

---

## Step 3: Content Programming

### Purpose
Review auto-generated questions, trigger answer generation, and manage the Q&A knowledge base.

### Page Layout

**Header Section:**
- Wizard progress indicator (Step 3 of 5)
- Page title: "Program Your Content"
- Subtitle: "Review and enhance your AI-generated Q&A pairs"

**Action Bar** (Top)
```
┌────────────────────────────────────────────────────┐
│ [🔄 Generate Questions] [✨ Generate Answers]      │
│                                                    │
│ Filters: [All] [Answered] [Pending] [Archived]    │
│ Search: [Search questions...]              🔍     │
└────────────────────────────────────────────────────┘
```

---

### Question Generation Flow

**Initial State** (Before generation)
```
        ✨
    Generate Questions from Your Content
    
    We'll analyze your documents, web pages, and interview
    responses to create relevant questions visitors might ask.
    
    Estimated questions: 50-75
    Processing time: 2-3 minutes
    
    [Generate Questions]
```

**Generating State** (With progress)
```
┌────────────────────────────────────────────────────┐
│ 🔄 Generating questions from your content...      │
│                                                    │
│ [████████████████░░░░] 75% (38/50 questions)      │
│                                                    │
│ Currently processing: exhibition-catalog.pdf       │
│                                                    │
│ Estimated time remaining: 45 seconds               │
└────────────────────────────────────────────────────┘
```

**After Generation Complete**
```
✅ Generated 52 questions successfully!

Your questions are ready for review. Click "Generate Answers"
to create AI responses for all questions.
```

---

### Questions Table View

**Table Columns:**
- Checkbox (bulk selection)
- Question text (truncated, click to expand)
- Source (Document name, URL, or "Interview")
- Status badge (Pending, Answered, Archived)
- Confidence (if answered: Low/Medium/High)
- Actions (Edit, Delete, View Answer)

**Example Row:**
```
┌────────────────────────────────────────────────────┐
│ ☐ What were Van Gogh's main influences during...  │
│    📄 exhibition-catalog.pdf | 🟡 Pending          │
│                                [Edit] [Delete]     │
└────────────────────────────────────────────────────┘
```

**Expanded Row** (Click question to expand)
```
┌────────────────────────────────────────────────────┐
│ ☑️ What were Van Gogh's main influences during    │
│    his Arles period?                               │
│    📄 exhibition-catalog.pdf | ✅ Answered         │
│                                                    │
│ ─────────────────────────────────────────────────│
│ Answer:                                            │
│ During his time in Arles (1888-1889), Van Gogh    │
│ was primarily influenced by Japanese woodblock... │
│                                                    │
│ Sources: exhibition-catalog.pdf (p. 12-15)        │
│ Confidence: High (92%)                             │
│                                                    │
│ [Edit Answer] [Regenerate] [View Sources]         │
└────────────────────────────────────────────────────┘
```

---

### Answer Generation Flow

**Button State:**
- Disabled if no questions exist
- Shows count: "Generate Answers (52 pending)"
- Click triggers modal confirmation

**Confirmation Modal:**
```
┌────────────────────────────────────────────────────┐
│  Generate Answers for 52 Questions                │
│                                                    │
│  This will use AI to create detailed answers      │
│  for all pending questions using your content.    │
│                                                    │
│  Estimated time: 5-7 minutes                       │
│  Estimated cost: $0.75                             │
│                                                    │
│  ☐ Generate answers in background (I'll be        │
│     notified when complete)                        │
│                                                    │
│  [Cancel]                       [Generate Answers] │
└────────────────────────────────────────────────────┘
```

**Progress View** (Live updates)
```
┌────────────────────────────────────────────────────┐
│ ✨ Generating answers...                          │
│                                                    │
│ Progress: 34/52 questions completed                │
│ [████████████████████░░░░░] 65%                   │
│                                                    │
│ Currently answering:                               │
│ "What techniques did Van Gogh use to create..."   │
│                                                    │
│ Estimated time remaining: 2 minutes 15 seconds    │
│                                                    │
│ [Pause] [Cancel]                                   │
└────────────────────────────────────────────────────┘
```

**Completion State:**
```
✅ All 52 answers generated successfully!

Quality summary:
• 45 high confidence (86%)
• 6 medium confidence (12%)
• 1 low confidence (2%)

[Review Low Confidence Answers] [Continue to Next Step →]
```

---

### Bulk Actions

**When questions selected:**
```
┌────────────────────────────────────────────────────┐
│ 8 questions selected                               │
│ [Archive] [Delete] [Export to CSV]                │
└────────────────────────────────────────────────────┘
```

---

### Manual Question Creation

**"+ Add Question" Button** (Top right)

Opens modal:
```
┌────────────────────────────────────────────────────┐
│  Add Custom Question                               │
│                                                    │
│  Question:                                         │
│  ┌────────────────────────────────────────────────┐
│  │ What question might a visitor ask?             │
│  └────────────────────────────────────────────────┘
│                                                    │
│  Answer (optional):                                │
│  ┌────────────────────────────────────────────────┐
│  │ You can provide an answer now or generate      │
│  │ one later using AI.                             │
│  └────────────────────────────────────────────────┘
│                                                    │
│  Source: [Select document or enter URL]           │
│                                                    │
│  [Cancel]                            [Add Question]│
└────────────────────────────────────────────────────┘
```

---

### Empty State (No questions)
```
        📝
    No questions yet
    
    Generate questions from your content or
    add custom questions manually.
    
    [Generate Questions] [Add Question]
```

### Dependencies
- **Backend API:**
  - `POST /api/projects/:id/questions/generate` (batch generation)
  - `POST /api/projects/:id/answers/generate` (batch answer generation)
  - `GET /api/projects/:id/questions` (list with filters)
  - `PUT /api/projects/:id/questions/:qid` (edit question/answer)
  - `DELETE /api/projects/:id/questions/:qid`
- **External Services:**
  - OpenAI GPT-4o-mini (question generation)
  - OpenAI GPT-4o (answer generation)
  - Pinecone (vector search for RAG)
- **WebSocket:** Real-time progress updates for generation

### Validation Rules
- Question text: minimum 10 characters, maximum 500
- Answer text: minimum 50 characters, maximum 5000
- At least 10 answered questions required to continue

### Actions

**"Back" Button**
- Returns to Step 2 (Content Upload)
- Saves current state

**"Continue →" Button**
- Validates minimum answered questions (10+)
- If insufficient: Shows warning with option to auto-generate
- If valid: Advances to Step 4 (Configure Modules)

---

## Step 4: Configure Modules

### Purpose
Choose presentation format(s) and customize templates, branding, and integration options.

### Page Layout

**Header Section:**
- Wizard progress indicator (Step 4 of 5)
- Page title: "Configure Presentation Modules"
- Subtitle: "Choose how visitors will experience your content"

**Module Selection Cards** (Grid layout)
```
┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐
│  💻 Slideshow   │  │  📱 PWA Mobile  │  │  🎬 MP4 Video   │
│  Web-based      │  │  Installable    │  │  YouTube ready  │
│  ─────────────  │  │  ─────────────  │  │  ─────────────  │
│  [Configure]    │  │  [Configure]    │  │  [Configure]    │
│  ✅ Configured  │  │  Not configured │  │  Not configured │
└─────────────────┘  └─────────────────┘  └─────────────────┘
```

**Notes:**
- All three modules are optional
- Multiple modules can be configured
- Each opens a dedicated configuration page
- Checkmark badge indicates completed configuration

---

## Module 1: Slideshow Configuration

**3-Tab Interface:**

### Tab 1: Select Template

**Template Gallery** (Card grid)
```
┌──────────────────────────┐  ┌──────────────────────────┐
│ [Preview Image]          │  │ [Preview Image]          │
│                          │  │                          │
│ Horizontal Layout        │  │ Avatar Layout            │
│ ─────────────────────    │  │ ─────────────────────    │
│ Questions scroll         │  │ Curator avatar on        │
│ horizontally with        │  │ left, content on right   │
│ smooth transitions       │  │                          │
│                          │  │                          │
│ ○ Select                 │  │ ● Selected               │
└──────────────────────────┘  └──────────────────────────┘
```

**Template Details** (When selected, expands below card)
```
┌────────────────────────────────────────────────────┐
│ Avatar Layout                                      │
│ ─────────────────────────────────────────────────│
│                                                    │
│ Features:                                          │
│ ✅ Curator avatar/photo on left panel             │
│ ✅ Question slides with smooth transitions        │
│ ✅ Answer reveals with fade animation             │
│ ✅ Voice playback for each answer                 │
│ ✅ Mobile-responsive design                        │
│                                                    │
│ Best for: Projects with a curator host or         │
│           personal expert voice                    │
│                                                    │
│ [Preview Template] [Select & Continue →]          │
└────────────────────────────────────────────────────┘
```

**Live Preview Modal** (Click "Preview Template")
- Opens full-screen mockup with sample content
- Interactive: can click through questions
- Close button returns to selection

---

### Tab 2: Apply Branding

**Branding Form:**

1. **Logo Upload**
```
┌────────────────────────────────────────┐
│ Museum/Project Logo                    │
│ ┌────────────────────────────────────┐ │
│ │  📸 Drop logo or click to browse   │ │
│ │                                    │ │
│ │  Recommended: 200x200px PNG        │ │
│ └────────────────────────────────────┘ │
│                                        │
│ Logo will appear in top-left corner   │
└────────────────────────────────────────┘
```

2. **Color Scheme**
```
Primary Color:    [#3b82f6] 🎨
Secondary Color:  [#8b5cf6] 🎨
Background Color: [#ffffff] 🎨
Text Color:       [#1f2937] 🎨

Preview:
┌────────────────────────────┐
│ [Logo]  Project Name       │
│ ──────────────────────     │
│                            │
│  ● Question 1              │
│    This is sample text     │
│                            │
└────────────────────────────┘
```

3. **Typography**
```
Heading Font:    [Playfair Display ▼]
Body Font:       [Inter ▼]
Font Size Scale: [Medium ▼] (Small, Medium, Large)
```

4. **Layout Options** (Template-specific)

For Avatar Layout:
```
Avatar Position:  ○ Left  ● Right
Avatar Size:      ○ Small  ● Medium  ○ Large
Content Width:    [━━━━━━━━━━━━] 65%
```

For Horizontal Layout:
```
Slide Width:      ○ Full  ● Centered  ○ Wide
Navigation Style: ○ Arrows  ● Dots  ○ Both
Auto-advance:     ☑️ Every [10] seconds
```

5. **Live Preview Panel** (Right sidebar)
- Shows real-time preview as settings change
- Toggle between desktop/tablet/mobile views
- Sample question rendered with current branding

---

### Tab 3: Generate Code

**Integration Options** (Tabbed interface)

#### Option 1: Direct Link
```
┌────────────────────────────────────────────────────┐
│ Share this URL with visitors                       │
│ ┌────────────────────────────────────────────────┐│
│ │ https://museummind.app/m/moma/van-gogh        ││
│ └────────────────────────────────────────────────┘│
│ [Copy Link] [Open in New Tab]                     │
│                                                    │
│ QR Code:                                           │
│ ┌──────┐  Use this QR code in physical spaces    │
│ │ ▓▓░░ │  to let visitors access on their phones │
│ │ ░▓▓▓ │                                          │
│ └──────┘  [Download QR Code]                      │
└────────────────────────────────────────────────────┘
```

#### Option 2: HTML Iframe Embed
```
┌────────────────────────────────────────────────────┐
│ Embed on your website                              │
│ ┌────────────────────────────────────────────────┐│
│ │ <iframe                                        ││
│ │   src="https://museummind.app/embed/..."      ││
│ │   width="800"                                  ││
│ │   height="600"                                 ││
│ │   frameborder="0"                              ││
│ │   allowfullscreen>                             ││
│ │ </iframe>                                      ││
│ └────────────────────────────────────────────────┘│
│ [Copy Code]                                        │
│                                                    │
│ Customization:                                     │
│ Width:  [800] px   Height: [600] px               │
│ ☐ Responsive (100% width)                         │
└────────────────────────────────────────────────────┘
```

#### Option 3: JavaScript Widget
```
┌────────────────────────────────────────────────────┐
│ Add interactive widget to any page                 │
│ ┌────────────────────────────────────────────────┐│
│ │ <!-- Add before </body> tag -->                ││
│ │ <script src="https://cdn.museummind.app/      ││
│ │   widget.js" data-project="van-gogh"></script>││
│ └────────────────────────────────────────────────┘│
│ [Copy Code]                                        │
│                                                    │
│ Widget Options:                                    │
│ Position: ○ Bottom Right  ● Bottom Left  ○ Center │
│ Trigger:  ● Button  ○ Auto-open  ○ On Scroll      │
│ Button Text: [Ask about this exhibition]          │
└────────────────────────────────────────────────────┘
```

#### Option 4: REST API
```
┌────────────────────────────────────────────────────┐
│ Build custom integrations                          │
│ ┌────────────────────────────────────────────────┐│
│ │ GET /api/public/v1/projects/van-gogh/questions││
│ │ GET /api/public/v1/projects/van-gogh/query    ││
│ │                                                ││
│ │ Headers:                                       ││
│ │   Authorization: Bearer YOUR_API_KEY           ││
│ └────────────────────────────────────────────────┘│
│ [View API Documentation] [Generate API Key]       │
└────────────────────────────────────────────────────┘
```

---

## Module 2: PWA Mobile App Configuration

**3-Tab Interface:**

### Tab 1: Select Template

Similar to Slideshow, but with mobile-optimized templates:

```
┌──────────────────────────┐  ┌──────────────────────────┐
│ [Mobile Preview]         │  │ [Mobile Preview]         │
│                          │  │                          │
│ Standard Mobile          │  │ Avatar Mobile            │
│ ─────────────────────    │  │ ─────────────────────    │
│ Vertical swipe cards     │  │ Curator avatar in        │
│ with bottom Q&A sheet    │  │ expandable bottom sheet  │
│                          │  │                          │
│ ● Selected               │  │ ○ Select                 │
└──────────────────────────┘  └──────────────────────────┘
```

### Tab 2: Apply Branding

Mobile-specific branding options:
- App Icon (512x512px for iOS/Android home screen)
- Splash Screen background
- Theme color (browser chrome)
- Status bar style (light/dark)

### Tab 3: Generate & Deploy

```
┌────────────────────────────────────────────────────┐
│ Progressive Web App Configuration                  │
│                                                    │
│ App Name: [Van Gogh Exhibition]                   │
│ Short Name: [Van Gogh] (for home screen)          │
│                                                    │
│ ✅ Manifest generated                             │
│ ✅ Service worker configured                       │
│ ✅ Icons optimized                                 │
│ ✅ Offline support enabled                         │
│                                                    │
│ Install URL:                                       │
│ ┌────────────────────────────────────────────────┐│
│ │ https://museummind.app/pwa/van-gogh           ││
│ └────────────────────────────────────────────────┘│
│ [Copy Link] [Generate QR Code]                    │
│                                                    │
│ QR Code for Visitors:                             │
│ ┌──────┐                                          │
│ │ ▓▓░░ │  Scan to install on your phone          │
│ │ ░▓▓▓ │                                          │
│ └──────┘  [Download QR Code (Print Ready)]        │
│                                                    │
│ Installation Instructions:                         │
│ 📱 iPhone: Safari > Share > Add to Home Screen    │
│ 🤖 Android: Chrome > Menu > Install App           │
│                                                    │
│ [Test on Your Device]                             │
└────────────────────────────────────────────────────┘
```

---

## Module 3: MP4 Video Export Configuration

**3-Tab Interface:**

### Tab 1: Select Avatar

**Avatar Selection:**

```
Choose how your curator appears in videos:

┌──────────────────────────┐  ┌──────────────────────────┐
│ 📸 Photo Avatar          │  │ 🎬 Video Avatar          │
│ ─────────────────────    │  │ ─────────────────────    │
│ Still image with         │  │ Realistic motion and     │
│ lip-sync animation       │  │ natural gestures         │
│                          │  │                          │
│ Cost: ~$0.10/min         │  │ Cost: ~$0.50/min         │
│ ○ Select                 │  │ ● Selected               │
└──────────────────────────┘  └──────────────────────────┘

┌──────────────────────────┐
│ 🎭 No Avatar             │
│ ─────────────────────    │
│ Text and visuals only    │
│                          │
│ Cost: Free               │
│ ○ Select                 │
└──────────────────────────┘
```

**If Photo Avatar Selected:**
```
Upload curator photo:
┌────────────────────────────────────────┐
│  📸 Drop photo or click to browse     │
│                                        │
│  Requirements:                         │
│  • Clear face, front-facing            │
│  • Good lighting                       │
│  • 1024x1024px or larger               │
│  • JPG or PNG                          │
└────────────────────────────────────────┘

Or choose from AI-generated avatars:
[Browse Avatar Library →]
```

**If Video Avatar Selected:**
```
Choose from HeyGen avatar library:

┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐
│ [Avatar] │  │ [Avatar] │  │ [Avatar] │  │ [Avatar] │
│  Emma    │  │  James   │  │  Sofia   │  │  David   │
│  ● Select│  │  ○       │  │  ○       │  │  ○       │
└──────────┘  └──────────┘  └──────────┘  └──────────┘

Gender:    [All ▼]
Ethnicity: [All ▼]
Age:       [All ▼]
Style:     [Professional ▼]

[Load More Avatars]
```

**Voice Selection** (For both photo and video avatars)
```
Choose voice:

┌─────────────────────────────────────────────────────┐
│ Sarah - Warm, Educational (Female, American)        │
│ [▶️ Play Sample]                           ● Select │
├─────────────────────────────────────────────────────┤
│ David - Professional, Clear (Male, British)         │
│ [▶️ Play Sample]                           ○ Select │
├─────────────────────────────────────────────────────┤
│ Maria - Friendly, Engaging (Female, Spanish)        │
│ [▶️ Play Sample]                           ○ Select │
└─────────────────────────────────────────────────────┘

Filter: Language [English ▼] | Gender [All ▼]

Or upload custom voice sample (Premium):
[Upload Voice Recording →]
```

---

### Tab 2: Configure Video

**Video Settings:**

```
┌────────────────────────────────────────────────────┐
│ Video Format                                       │
│                                                    │
│ Aspect Ratio:                                      │
│ ● 16:9 Landscape (YouTube, Website)               │
│ ○ 9:16 Vertical (Instagram, TikTok, Mobile)       │
│ ○ 1:1 Square (Social Media)                       │
│                                                    │
│ Resolution: [1080p (1920x1080) ▼]                 │
│ Options: 720p, 1080p, 4K                           │
│                                                    │
│ ─────────────────────────────────────────────────│
│                                                    │
│ Content Settings                                   │
│                                                    │
│ Duration per question:                             │
│ ○ 10 seconds (brief answers)                      │
│ ● 30 seconds (standard)                           │
│ ○ 60 seconds (detailed)                           │
│ ○ Auto (based on answer length)                   │
│                                                    │
│ Transition effects:                                │
│ ● Fade (smooth)                                   │
│ ○ Cut (instant)                                   │
│ ○ Dissolve (artistic)                             │
│                                                    │
│ ─────────────────────────────────────────────────│
│                                                    │
│ Background                                         │
│                                                    │
│ ● Solid color: [#f3f4f6] 🎨                      │
│ ○ Upload background image/video                   │
│ ○ Museum branded template                         │
│                                                    │
│ ─────────────────────────────────────────────────│
│                                                    │
│ Music & Audio                                      │
│                                                    │
│ ☐ Add background music (subtle)                   │
│   [Choose from library ▼]                         │
│   Volume: [━━━━━━░░░░] 30%                       │
│                                                    │
│ ☑️ Include text captions (accessibility)          │
│   Style: [Standard ▼]                             │
└────────────────────────────────────────────────────┘
```

**Question Selection:**
```
┌────────────────────────────────────────────────────┐
│ Select questions to include in video series:      │
│                                                    │
│ ☑️ All questions (52) - Generate full series      │
│                                                    │
│ Or select specific questions:                      │
│ ☑️ What were Van Gogh's main influences?          │
│ ☑️ How did his style evolve over time?            │
│ ☐ What techniques did he use for texture?         │
│ ☐ Why are sunflowers significant in his work?     │
│                                                    │
│ [Select All] [Select None] [Select Top 10]        │
│                                                    │
│ 42 questions selected                              │
└────────────────────────────────────────────────────┘
```

---

### Tab 3: Render & Export

**Generation Options:**

```
┌────────────────────────────────────────────────────┐
│ Video Generation                                   │
│                                                    │
│ Format: [Individual videos per question ▼]        │
│ Options:                                           │
│ • Individual videos per question (42 files)        │
│ • Single compilation video (all questions)         │
│ • Chapter-based video (5-10 min segments)         │
│                                                    │
│ Estimated generation time: 45-60 minutes           │
│ Estimated cost: $21.00 (42 videos × ~$0.50)       │
│                                                    │
│ ☑️ Generate videos in parallel (faster)           │
│ ☑️ Automatically upload to YouTube                │
│    ┌────────────────────────────────────────────┐ │
│    │ YouTube Account: [Connect Account]         │ │
│    │ Playlist: [Create new: "Van Gogh Q&A"]    │ │
│    │ Privacy: ● Unlisted  ○ Public  ○ Private  │ │
│    └────────────────────────────────────────────┘ │
│                                                    │
│ [Generate Videos]                                  │
└────────────────────────────────────────────────────┘
```

**Generation Progress View:**
```
┌────────────────────────────────────────────────────┐
│ 🎬 Generating videos...                           │
│                                                    │
│ Overall Progress: 18/42 videos completed           │
│ [████████████░░░░░░░░░░] 43%                      │
│                                                    │
│ Currently rendering:                               │
│ "How did Van Gogh's use of color evolve?"         │
│ [████████░░] 75% - Estimated 2 min remaining      │
│                                                    │
│ Completed videos:                                  │
│ ✅ What were Van Gogh's main influences?          │
│    ↗️ Uploaded to YouTube                         │
│ ✅ Why did he paint sunflowers?                   │
│    ↗️ Uploaded to YouTube                         │
│                                                    │
│ Queue: 24 videos waiting                           │
│                                                    │
│ Estimated completion: 42 minutes                   │
│                                                    │
│ [Pause] [Cancel]                                   │
└────────────────────────────────────────────────────┘
```

**Completion View:**
```
┌────────────────────────────────────────────────────┐
│ ✅ All 42 videos generated successfully!          │
│                                                    │
│ Total time: 48 minutes                             │
│ Total cost: $21.00                                 │
│                                                    │
│ ─────────────────────────────────────────────────│
│                                                    │
│ YouTube Playlist Created:                          │
│ 🎥 Van Gogh Exhibition Q&A (42 videos)            │
│ https://youtube.com/playlist?list=PLxxx           │
│                                                    │
│ [Open Playlist] [Copy Link] [Share]               │
│                                                    │
│ ─────────────────────────────────────────────────│
│                                                    │
│ Download Options:                                  │
│ [Download All as ZIP (2.1 GB)]                    │
│ [Download Individual Videos]                       │
│                                                    │
│ ─────────────────────────────────────────────────│
│                                                    │
│ Embed Options:                                     │
│ [Generate Playlist Embed Code]                     │
│ [Generate Individual Video Embeds]                 │
└────────────────────────────────────────────────────┘
```

---

## Step 5: Distribute

### Purpose
Publish and share the project with visitors across multiple channels.

### Page Layout

**Header Section:**
- Wizard progress indicator (Step 5 of 5)
- Page title: "Distribute Your Project"
- Subtitle: "Share your interactive content with the world"

**Distribution Channels** (Card grid)

---

### Channel 1: Public Website

```
┌────────────────────────────────────────────────────┐
│ 🌐 Publish to Public URL                          │
│ ─────────────────────────────────────────────────│
│                                                    │
│ Your project will be available at:                 │
│ ┌────────────────────────────────────────────────┐│
│ │ https://museummind.app/m/moma/van-gogh        ││
│ └────────────────────────────────────────────────┘│
│ [Copy Link] [Open in New Tab]                     │
│                                                    │
│ Status: ● Published                                │
│ Public since: Jan 15, 2025                         │
│ Total views: 1,247                                 │
│                                                    │
│ Custom Domain (Optional):                          │
│ ┌────────────────────────────────────────────────┐│
│ │ vangogh.moma.org                              ││
│ └────────────────────────────────────────────────┘│
│ [Connect Domain]                                   │
│                                                    │
│ [Update] [Unpublish]                              │
└────────────────────────────────────────────────────┘
```

---

### Channel 2: Website Embed

```
┌────────────────────────────────────────────────────┐
│ 🔗 Embed on Your Museum Website                   │
│ ─────────────────────────────────────────────────│
│                                                    │
│ Add this code to your website:                     │
│                                                    │
│ Embed Type: [iframe ▼]                            │
│                                                    │
│ ┌────────────────────────────────────────────────┐│
│ │ <iframe                                        ││
│ │   src="https://museummind.app/embed/van-gogh"││
│ │   width="100%"                                 ││
│ │   height="600"                                 ││
│ │   frameborder="0">                             ││
│ │ </iframe>                                      ││
│ └────────────────────────────────────────────────┘│
│ [Copy Code] [Preview]                             │
│                                                    │
│ Other options:                                     │
│ • JavaScript widget                                │
│ • WordPress plugin                                 │
│ • REST API integration                             │
└────────────────────────────────────────────────────┘
```

---

### Channel 3: Physical Spaces (QR Codes)

```
┌────────────────────────────────────────────────────┐
│ 📱 QR Codes for Museum Spaces                     │
│ ─────────────────────────────────────────────────│
│                                                    │
│ Generate QR codes for different experiences:       │
│                                                    │
│ Full Experience (All Modules):                     │
│ ┌──────┐                                          │
│ │ ▓▓░░ │  Scan to explore the full exhibition    │
│ │ ░▓▓▓ │  [Download PNG] [Download PDF]          │
│ └──────┘                                          │
│                                                    │
│ PWA Mobile App:                                    │
│ ┌──────┐                                          │
│ │ ▓▓░░ │  Install the mobile guide               │
│ │ ░▓▓▓ │  [Download PNG] [Download PDF]          │
│ └──────┘                                          │
│                                                    │
│ YouTube Playlist:                                  │
│ ┌──────┐                                          │
│ │ ▓▓░░ │  Watch video Q&A series                 │
│ │ ░▓▓▓ │  [Download PNG] [Download PDF]          │
│ └──────┘                                          │
│                                                    │
│ [Download All QR Codes (ZIP)]                     │
│                                                    │
│ Print-ready formats:                               │
│ • Wall signs (11x17)                               │
│ • Table tents (5x7)                                │
│ • Exhibition labels (2x3)                          │
└────────────────────────────────────────────────────┘
```

---

### Channel 4: Social Media

```
┌────────────────────────────────────────────────────┐
│ 📣 Social Media Sharing                           │
│ ─────────────────────────────────────────────────│
│                                                    │
│ Share on:                                          │
│ [Facebook] [Twitter] [LinkedIn] [Instagram]       │
│                                                    │
│ Preview:                                           │
│ ┌────────────────────────────────────────────────┐│
│ │ [Hero Image]                                   ││
│ │                                                ││
│ │ Van Gogh: The Sunflowers Exhibition           ││
│ │ Explore 52 questions about Van Gogh's art     ││
│ │ with our interactive AI guide                 ││
│ │                                                ││
│ │ museummind.app/m/moma/van-gogh               ││
│ └────────────────────────────────────────────────┘│
│                                                    │
│ Customize message:                                 │
│ ┌────────────────────────────────────────────────┐│
│ │ Discover the secrets behind Van Gogh's        ││
│ │ sunflower paintings with our new AI guide!   ││
│ └────────────────────────────────────────────────┘│
└────────────────────────────────────────────────────┘
```

---

### Channel 5: Email Campaign

```
┌────────────────────────────────────────────────────┐
│ ✉️ Email Announcement                             │
│ ─────────────────────────────────────────────────│
│                                                    │
│ Generate email template:                           │
│                                                    │
│ Template: [Professional ▼]                        │
│                                                    │
│ Preview:                                           │
│ ┌────────────────────────────────────────────────┐│
│ │ Subject: Explore Van Gogh Like Never Before   ││
│ │                                                ││
│ │ Dear [Name],                                   ││
│ │                                                ││
│ │ We're excited to announce our new interactive ││
│ │ exhibition guide for the Van Gogh collection. ││
│ │                                                ││
│ │ [CTA Button: Start Exploring]                 ││
│ └────────────────────────────────────────────────┘│
│                                                    │
│ [Copy HTML] [Download Template]                   │
│                                                    │
│ Export mailing list:                               │
│ [Export Visitor Emails (GDPR Compliant)]          │
└────────────────────────────────────────────────────┘
```

---

### Analytics Preview

```
┌────────────────────────────────────────────────────┐
│ 📊 Distribution Performance                        │
│ ─────────────────────────────────────────────────│
│                                                    │
│ Last 30 days:                                      │
│                                                    │
│ Total Views: 1,247                                 │
│ Unique Visitors: 892                               │
│ Avg. Session: 8m 32s                               │
│                                                    │
│ Top Sources:                                       │
│ 1. QR Codes (Gallery):      45%                   │
│ 2. Museum Website:          28%                   │
│ 3. YouTube Playlist:        18%                   │
│ 4. Social Media:             9%                   │
│                                                    │
│ [View Full Analytics →]                           │
└────────────────────────────────────────────────────┘
```

---

### Dependencies
- **Backend API:**
  - `POST /api/projects/:id/publish` (make public)
  - `POST /api/projects/:id/unpublish` (make private)
  - `GET /api/projects/:id/analytics-summary`
  - `POST /api/projects/:id/qr-codes/generate`
- **External Services:**
  - QR code generation library
  - YouTube API (if videos exist)
  - Social media sharing APIs

### Actions

**"Back" Button**
- Returns to Step 4 (Configure Modules)

**"Finish & Go to Dashboard" Button** (Primary action)
- Saves all distribution settings
- Redirects to Projects Dashboard
- Shows success message: "Project published successfully!"

---

## Admin Dashboard

### Main Navigation Structure

**Top-Level Tabs:**
```
┌─────────────┬─────────────┬─────────────┬─────────────┐
│  Projects   │  Analytics  │  Branding   │   System    │
└─────────────┴─────────────┴─────────────┴─────────────┘
```

---

## Projects Tab

### Projects Dashboard

**Page Layout:**

**Header:**
- Tab title: "Projects"
- Total project count badge: "(8 active)"

**Action Bar:**
```
┌────────────────────────────────────────────────────┐
│ [+ New Project]                                    │
│                                                    │
│ View: [● Grid  ○ List]                            │
│ Filter: [All ▼] [Active ▼] [Draft ▼] [Archived ▼]│
│ Search: [Search projects...]               🔍     │
└────────────────────────────────────────────────────┘
```

**Grid View** (Default, 3 columns on desktop)
```
┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐
│ [Hero Image]     │  │ [Hero Image]     │  │ [Hero Image]     │
│                  │  │                  │  │                  │
│ Van Gogh         │  │ Impressionism    │  │ Ancient Egypt    │
│ Exhibition       │  │ Collection       │  │ Conservation     │
│ ───────────────  │  │ ───────────────  │  │ ───────────────  │
│ 📊 1,247 views   │  │ 📊 892 views     │  │ 📊 435 views     │
│ 📝 52 questions  │  │ 📝 38 questions  │  │ 📝 28 questions  │
│ ✅ Published     │  │ ✅ Published     │  │ 🟡 Draft         │
│                  │  │                  │  │                  │
│ [View] [Edit]    │  │ [View] [Edit]    │  │ [Edit] [Delete]  │
└──────────────────┘  └──────────────────┘  └──────────────────┘
```

**List View** (Table format)

Columns:
- Thumbnail (small image)
- Project Name
- Type (Exhibition, Collection, etc.)
- Status (Published, Draft, Archived)
- Views (last 30 days)
- Questions (total count)
- Last Updated
- Actions (View, Edit, Clone, Archive, Delete)

**Row Example:**
```
┌────────────────────────────────────────────────────┐
│ 🖼️ | Van Gogh Exhibition | Exhibition | ✅ Published│
│    1,247 views | 52 questions | Updated 2 days ago │
│    [View] [Edit] [Clone] [Archive] [•••]          │
└────────────────────────────────────────────────────┘
```

**Empty State** (No projects)
```
        📚
    No projects yet
    
    Create your first interactive project to
    engage visitors with AI-powered experiences
    
    [Create Your First Project]
```

### Project Detail View

**When clicking "View" on a project card:**

**Header:**
- Project name as title
- Breadcrumb: Projects > Van Gogh Exhibition
- Status badge (Published/Draft/Archived)
- Action buttons: [Edit Project] [View Public] [Clone] [Archive]

**Sub-Navigation Tabs:**
```
┌─────────────┬─────────────┬─────────────┬─────────────┐
│  Overview   │   Content   │   Modules   │  Analytics  │
└─────────────┴─────────────┴─────────────┴─────────────┘
```

#### Overview Sub-Tab

Quick stats and project information:

```
┌────────────────────────────────────────────────────┐
│ Project Details                                    │
│ ─────────────────────────────────────────────────│
│ Type: Exhibition - Single Artist                   │
│ Artist: Vincent van Gogh                           │
│ Target Audience: General Public                    │
│ Language: English                                  │
│ Created: January 10, 2025                          │
│ Published: January 15, 2025                        │
│ Last Updated: 2 days ago                           │
└────────────────────────────────────────────────────┘

┌────────────────────────────────────────────────────┐
│ Content Summary                                    │
│ ─────────────────────────────────────────────────│
│ Documents: 5 (12,450 tokens)                       │
│ Web Pages: 3 (8,230 tokens)                        │
│ Interview Q&As: 14 pairs                           │
│ Generated Questions: 52 total                      │
│   • 52 answered (100%)                             │
│   • 45 high confidence                             │
│   • 7 medium confidence                            │
└────────────────────────────────────────────────────┘

┌────────────────────────────────────────────────────┐
│ Configured Modules                                 │
│ ─────────────────────────────────────────────────│
│ ✅ Slideshow (Avatar Layout)                      │
│ ✅ PWA Mobile App (Standard Template)             │
│ ✅ MP4 Videos (42 videos on YouTube)              │
└────────────────────────────────────────────────────┘

┌────────────────────────────────────────────────────┐
│ Performance (Last 30 Days)                         │
│ ─────────────────────────────────────────────────│
│ Total Views: 1,247                                 │
│ Unique Visitors: 892                               │
│ Questions Asked: 2,134                             │
│ Avg. Session Duration: 8m 32s                      │
│ Return Visitor Rate: 18%                           │
│                                                    │
│ [View Full Analytics →]                           │
└────────────────────────────────────────────────────┘
```

#### Content Sub-Tab

Same as Wizard Step 2, but in view mode with ability to:
- Add more documents/pages
- View existing content
- Delete content
- Trigger re-processing

#### Modules Sub-Tab

List of configured modules with:
- Module name and type
- Configuration summary
- Preview link
- Edit/Reconfigure button
- Analytics for that module

#### Analytics Sub-Tab

Detailed analytics (covered in [Analytics & Reports](#analytics--reports) section)

---

## Analytics Tab

### Analytics Dashboard

**Page Layout:**

**Header:**
- Tab title: "Analytics"
- Date range selector: [Last 30 days ▼]

**Overview Cards** (Top row)
```
┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│ Total Views  │  │ Active       │  │ Questions    │  │ Avg Session  │
│              │  │ Projects     │  │ Asked        │  │ Duration     │
│    3,847     │  │      8       │  │    7,234     │  │   9m 15s     │
│ +12% vs prev │  │              │  │ +8% vs prev  │  │ +2% vs prev  │
└──────────────┘  └──────────────┘  └──────────────┘  └──────────────┘
```

**Charts Section:**

**Visitors Over Time** (Line chart)
```
┌────────────────────────────────────────────────────┐
│ Visitors Over Time                                 │
│ ─────────────────────────────────────────────────│
│                                                    │
│ 200│                           ●                   │
│    │                    ●   ●     ●                │
│ 150│            ●    ●               ●  ●          │
│    │      ●  ●     ●                              │
│ 100│   ●                                      ●    │
│    │                                               │
│  50│                                               │
│    └───────────────────────────────────────────   │
│     Jan 1    Jan 8    Jan 15   Jan 22   Jan 29    │
│                                                    │
│ ○ Total Visitors  ○ Unique Visitors               │
└────────────────────────────────────────────────────┘
```

**Top Projects** (Table)
```
┌────────────────────────────────────────────────────┐
│ Top Projects by Views                              │
│ ─────────────────────────────────────────────────│
│ Project              Views   Questions  Avg Time  │
│ Van Gogh Exhibition  1,247      2,134    8m 32s  │
│ Impressionism        892        1,456    7m 12s  │
│ Ancient Egypt        435          678    6m 45s  │
│ Modern Art           324          512    5m 23s  │
└────────────────────────────────────────────────────┘
```

**Visitor Sources** (Pie chart)
```
┌────────────────────────────────────────────────────┐
│ Visitor Sources                                    │
│ ─────────────────────────────────────────────────│
│                                                    │
│        ╱───╲                                      │
│       │  QR │ 45%  QR Codes (Gallery)             │
│      │─────│ 28%  Museum Website                  │
│       │ YT │  18%  YouTube Playlist               │
│        ╲───╱   9%  Social Media                   │
│                                                    │
└────────────────────────────────────────────────────┘
```

**Popular Questions** (List)
```
┌────────────────────────────────────────────────────┐
│ Most Asked Questions (All Projects)                │
│ ─────────────────────────────────────────────────│
│ 1. What were Van Gogh's main influences? (142)    │
│ 2. How did Impressionism begin? (98)              │
│ 3. What is the Rosetta Stone? (87)                │
│ 4. Why are sunflowers significant? (76)           │
│ 5. What is modern art? (65)                        │
│                                                    │
│ [View All Questions →]                            │
└────────────────────────────────────────────────────┘
```

### Dependencies
- **Backend API:**
  - `GET /api/analytics/overview` (summary stats)
  - `GET /api/analytics/visitors-over-time`
  - `GET /api/analytics/top-projects`
  - `GET /api/analytics/visitor-sources`
  - `GET /api/analytics/popular-questions`
- **Charts Library:** Recharts (already in dependencies)

---

## Branding Tab

### Branding Settings

**Purpose:** Configure museum-wide branding that applies to all projects by default.

**Page Layout:**

**Header:**
- Tab title: "Branding"
- Subtitle: "Customize your museum's visual identity across all projects"

**Form Sections:**

#### Section 1: Logo & Identity

```
┌────────────────────────────────────────────────────┐
│ Museum Logo                                        │
│ ┌────────────────────────────────────────────────┐│
│ │  📸 Drop logo or click to browse              ││
│ │                                                ││
│ │  [Current Logo Preview]                       ││
│ │                                                ││
│ │  Recommended: 400x400px PNG with transparency ││
│ └────────────────────────────────────────────────┘│
│ [Upload New Logo] [Remove Logo]                   │
│                                                    │
│ Museum Name:                                       │
│ ┌────────────────────────────────────────────────┐│
│ │ Museum of Modern Art                          ││
│ └────────────────────────────────────────────────┘│
│                                                    │
│ Display Name (Public):                             │
│ ┌────────────────────────────────────────────────┐│
│ │ MoMA                                          ││
│ └────────────────────────────────────────────────┘│
└────────────────────────────────────────────────────┘
```

#### Section 2: Color Palette

```
┌────────────────────────────────────────────────────┐
│ Brand Colors                                       │
│                                                    │
│ Primary Color:      [#3b82f6] 🎨                 │
│ Secondary Color:    [#8b5cf6] 🎨                 │
│ Accent Color:       [#f59e0b] 🎨                 │
│ Background Color:   [#ffffff] 🎨                 │
│ Text Color:         [#1f2937] 🎨                 │
│                                                    │
│ Preview:                                           │
│ ┌────────────────────────────────────────────────┐│
│ │ [Logo]  Museum of Modern Art                  ││
│ │ ──────────────────────────────────────────    ││
│ │                                                ││
│ │  Primary Button   Secondary Button            ││
│ │                                                ││
│ │  This is sample body text in your colors      ││
│ └────────────────────────────────────────────────┘│
│                                                    │
│ [Reset to Defaults] [Save Color Palette]          │
└────────────────────────────────────────────────────┘
```

#### Section 3: Typography

```
┌────────────────────────────────────────────────────┐
│ Typography                                         │
│                                                    │
│ Heading Font:    [Playfair Display ▼]            │
│ Body Font:       [Inter ▼]                        │
│ Monospace Font:  [JetBrains Mono ▼]              │
│                                                    │
│ Font Sizes:                                        │
│ Scale: ○ Small  ● Medium  ○ Large                │
│                                                    │
│ Preview:                                           │
│ ┌────────────────────────────────────────────────┐│
│ │ Main Heading Example                          ││
│ │ Subheading Example                            ││
│ │ This is body text in your selected font.     ││
│ │ const code = "monospace";                    ││
│ └────────────────────────────────────────────────┘│
└────────────────────────────────────────────────────┘
```

#### Section 4: Layout Preferences

```
┌────────────────────────────────────────────────────┐
│ Default Layout Settings                            │
│                                                    │
│ Default Template:      [Avatar Layout ▼]          │
│ Content Width:         ○ Narrow  ● Standard  ○ Wide│
│ Spacing:               ○ Compact  ● Standard  ○ Airy│
│                                                    │
│ Default Features:                                  │
│ ☑️ Enable voice responses                         │
│ ☑️ Show source citations                          │
│ ☑️ Display confidence scores                      │
│ ☐ Auto-play voice responses                       │
│ ☑️ Dark mode option for visitors                  │
└────────────────────────────────────────────────────┘
```

**Save Actions:**
```
[Revert Changes] [Save as Draft] [Save & Apply to All Projects]
```

**Note:** Projects can override museum branding with project-specific settings.

### Dependencies
- **Backend API:**
  - `GET /api/branding` (fetch current settings)
  - `POST /api/branding` (update settings)
  - `POST /api/branding/logo` (upload logo)
- **File Upload:** Object storage for logo
- **Font Library:** Google Fonts API

---

## System Tab

### Sub-Tabs Navigation
```
┌──────────┬──────────┬──────────────┬────────────────┬──────────────┐
│Analytics │  Status  │ Performance  │ Configuration  │ Data Quality │
└──────────┴──────────┴──────────────┴────────────────┴──────────────┘
```

---

### System > Analytics Sub-Tab

**Purpose:** System-wide performance metrics and API cost tracking.

**System Performance Metrics** (Top cards)
```
┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│ Total        │  │ API Queries  │  │ System       │  │ Uptime       │
│ Sessions     │  │ (24h)        │  │ Errors (24h) │  │              │
│    12,847    │  │    8,234     │  │      12      │  │   99.8%      │
│              │  │              │  │              │  │   28d avg    │
└──────────────┘  └──────────────┘  └──────────────┘  └──────────────┘
```

**API Cost Tracking** (Table)
```
┌────────────────────────────────────────────────────┐
│ API Costs by Service (Last 30 Days)               │
│ ─────────────────────────────────────────────────│
│ Service      Calls    Cost      Avg/Call         │
│ OpenAI       8,234    $12.45    $0.0015          │
│ Embeddings                                        │
│                                                    │
│ OpenAI       4,567    $68.50    $0.0150          │
│ Completions                                       │
│                                                    │
│ HeyGen       42       $21.00    $0.5000          │
│ Videos                                            │
│                                                    │
│ ElevenLabs   1,234    $3.70     $0.0030          │
│ TTS                                               │
│ ───────────────────────────────────────────────  │
│ Total                 $105.65                     │
└────────────────────────────────────────────────────┘
```

**Recent System Errors** (List with severity)
```
┌────────────────────────────────────────────────────┐
│ Recent Errors                                      │
│ ─────────────────────────────────────────────────│
│ 🔴 High   | 2 hours ago                           │
│   Pinecone connection timeout                     │
│   Project: Van Gogh Exhibition                    │
│   [View Details]                                   │
│                                                    │
│ 🟡 Medium | 5 hours ago                           │
│   Document processing failed: exhibition.pdf      │
│   Project: Impressionism                          │
│   [View Details] [Retry]                          │
│                                                    │
│ 🟢 Low    | 1 day ago                             │
│   Slow query warning: analytics dashboard         │
│   Duration: 2.3s (threshold: 2s)                  │
│   [View Details]                                   │
│                                                    │
│ [View All Errors →]                               │
└────────────────────────────────────────────────────┘
```

---

### System > Status Sub-Tab

**Purpose:** Real-time system health and resource usage.

**System Information** (Table layout)
```
┌────────────────────────────────────────────────────┐
│ System Statistics                                  │
│ ─────────────────────────────────────────────────│
│ System Version:        v2.0.4                      │
│ Deployment:            Replit (us-east-1)          │
│ Uptime:                28 days 14 hours            │
│ Environment:           Production                  │
│ Node.js Version:       20.11.0                     │
│ Last Deployment:       Jan 28, 2025 3:42 PM       │
└────────────────────────────────────────────────────┘
```

**Resource Usage** (Progress bars)
```
┌────────────────────────────────────────────────────┐
│ Resource Utilization                               │
│ ─────────────────────────────────────────────────│
│                                                    │
│ Memory Usage:                                      │
│ [████████████████░░░░] 3.2 GB / 4 GB (80%)        │
│                                                    │
│ Storage Usage:                                     │
│ [██████████░░░░░░░░░] 124 GB / 250 GB (50%)      │
│                                                    │
│ Database Connections:                              │
│ [████░░░░░░░░░░░░░░░] 8 / 50 (16%)               │
│                                                    │
│ CPU Usage (Avg):                                   │
│ [██████████████░░░░░] 42%                         │
└────────────────────────────────────────────────────┘
```

**Service Health Checks** (Table)
```
┌────────────────────────────────────────────────────┐
│ Service Status                                     │
│ ─────────────────────────────────────────────────│
│ Service          Status    Last Check  Response   │
│ PostgreSQL       ✅ Up     Just now    12ms       │
│ Pinecone         ✅ Up     Just now    45ms       │
│ Redis            ✅ Up     Just now    3ms        │
│ OpenAI API       ✅ Up     1 min ago   234ms      │
│ HeyGen API       ✅ Up     2 min ago   567ms      │
│ ElevenLabs API   ✅ Up     1 min ago   189ms      │
│ Object Storage   ✅ Up     Just now    89ms       │
│                                                    │
│ [Refresh All Services]                            │
└────────────────────────────────────────────────────┘
```

**System Limits** (Warning thresholds)
```
┌────────────────────────────────────────────────────┐
│ System Limits & Quotas                             │
│ ─────────────────────────────────────────────────│
│ Max Projects:           100 / 500 (20%)           │
│ Max Storage:            124 GB / 250 GB (50%)     │
│ Max Museums/Tenants:    8 / 50 (16%)              │
│ API Rate Limit:         600 / min (Current: 45)   │
└────────────────────────────────────────────────────┘
```

---

### System > Performance Sub-Tab

**Purpose:** Performance benchmarks and optimization metrics.

**Performance Benchmarks** (Table)
```
┌────────────────────────────────────────────────────┐
│ Performance Benchmarks                             │
│ ─────────────────────────────────────────────────│
│ Metric              p50    p95    p99    Target   │
│ API Response Time   89ms   234ms  456ms  <200ms   │
│ Vector Search       45ms   98ms   167ms  <100ms   │
│ Database Query      12ms   45ms   89ms   <50ms    │
│ Document Upload     2.3s   5.6s   8.9s   <10s     │
│ Page Load Time      1.2s   2.1s   3.4s   <3s      │
│                                                    │
│ ✅ All metrics within acceptable ranges           │
│                                                    │
│ [Run Full Benchmark Test]                         │
└────────────────────────────────────────────────────┘
```

**Slow Queries Log** (Recent slow operations)
```
┌────────────────────────────────────────────────────┐
│ Slow Operations (Last 24 Hours)                   │
│ ─────────────────────────────────────────────────│
│ Operation            Duration  Time               │
│ Analytics query      3.2s      2 hours ago        │
│ Vector search        234ms     5 hours ago        │
│ Document processing  12.4s     1 day ago          │
│                                                    │
│ [View Details] [Export Log]                       │
└────────────────────────────────────────────────────┘
```

---

### System > Configuration Sub-Tab

**Purpose:** System-wide configuration and API key management.

**API Keys Management** (Secure input fields)
```
┌────────────────────────────────────────────────────┐
│ API Keys & Credentials                             │
│ ─────────────────────────────────────────────────│
│                                                    │
│ OpenAI API Key:                                    │
│ ┌────────────────────────────────────────────────┐│
│ │ sk-...abc123 [Show] [Update]                  ││
│ └────────────────────────────────────────────────┘│
│ Status: ✅ Valid (checked 2 min ago)              │
│                                                    │
│ Pinecone API Key:                                  │
│ ┌────────────────────────────────────────────────┐│
│ │ pk-...xyz789 [Show] [Update]                  ││
│ └────────────────────────────────────────────────┘│
│ Status: ✅ Valid (checked 2 min ago)              │
│                                                    │
│ HeyGen API Key:                                    │
│ ┌────────────────────────────────────────────────┐│
│ │ Not configured [Add Key]                      ││
│ └────────────────────────────────────────────────┘│
│ Status: ⚠️ Missing (video generation disabled)   │
│                                                    │
│ ElevenLabs API Key:                                │
│ ┌────────────────────────────────────────────────┐│
│ │ el-...def456 [Show] [Update]                  ││
│ └────────────────────────────────────────────────┘│
│ Status: ✅ Valid (checked 5 min ago)              │
│                                                    │
│ YouTube API Credentials:                           │
│ ┌────────────────────────────────────────────────┐│
│ │ Connected: staff@museum.org [Disconnect]      ││
│ └────────────────────────────────────────────────┘│
│ Status: ✅ Connected                               │
│                                                    │
│ [Test All Connections]                            │
└────────────────────────────────────────────────────┘
```

**Document Processing Settings**
```
┌────────────────────────────────────────────────────┐
│ Document Processing                                │
│ ─────────────────────────────────────────────────│
│                                                    │
│ Default Chunking Strategy:                         │
│ ○ Automatic (recommended)                         │
│ ● Token-based                                     │
│ ○ AI-powered semantic                             │
│                                                    │
│ Chunk Size:           [600] tokens                │
│ Chunk Overlap:        [100] tokens                │
│ Max Chunks per Doc:   [1000]                      │
│                                                    │
│ [Reset to Defaults] [Save Settings]               │
└────────────────────────────────────────────────────┘
```

**Data Management** (Destructive actions)
```
┌────────────────────────────────────────────────────┐
│ ⚠️ Data Management                                │
│ ─────────────────────────────────────────────────│
│                                                    │
│ Export All Content:                                │
│ [Export as JSON] [Export as CSV]                  │
│                                                    │
│ Danger Zone:                                       │
│ [Flush All Content] (for QA/testing only)         │
│ ⚠️ This will delete all projects, documents,      │
│    questions, and vector embeddings. Cannot undo! │
│                                                    │
│ [Require Admin Password to Proceed]               │
└────────────────────────────────────────────────────┘
```

---

### System > Data Quality Sub-Tab

**Purpose:** Track unanswered questions and content gaps.

**Unanswered Questions Dashboard**
```
┌────────────────────────────────────────────────────┐
│ Unanswered Questions (Last 30 Days)                │
│ ─────────────────────────────────────────────────│
│ Total: 127 questions                               │
│ Trend: ↑ +15% vs previous period                  │
│                                                    │
│ Top Unanswered Questions:                          │
│ ┌────────────────────────────────────────────────┐│
│ │ 1. What restoration techniques were used?      ││
│ │    Asked 12 times | Van Gogh Exhibition        ││
│ │    [Add Answer] [Mark as Out of Scope]        ││
│ │                                                ││
│ │ 2. Are there any guided tours available?       ││
│ │    Asked 9 times | Multiple projects           ││
│ │    [Add Answer] [Mark as Out of Scope]        ││
│ │                                                ││
│ │ 3. What is the price of admission?             ││
│ │    Asked 7 times | Multiple projects           ││
│ │    [Add Answer] [Mark as Out of Scope]        ││
│ └────────────────────────────────────────────────┘│
│                                                    │
│ [View All Unanswered] [Export to CSV]             │
└────────────────────────────────────────────────────┘
```

**Content Gap Analysis**
```
┌────────────────────────────────────────────────────┐
│ Content Gaps by Project                            │
│ ─────────────────────────────────────────────────│
│ Project              Unanswered  Coverage  Action │
│ Van Gogh Exhibition       34       88%     [Fix]  │
│ Impressionism             28       92%     [Fix]  │
│ Ancient Egypt             18       94%     [Fix]  │
│ Modern Art                12       96%     [Fix]  │
│                                                    │
│ [Batch Generate Answers for All Gaps]             │
└────────────────────────────────────────────────────┘
```

---

## Public-Facing Pages

### Public Slideshow View

**URL Pattern:** `https://museummind.app/m/{museum-slug}/{project-slug}`

**Page Layout:**

**Full-Screen Immersive Experience:**
```
┌────────────────────────────────────────────────────┐
│ [Logo]  Van Gogh: The Sunflowers       [🔊 Voice] │
├────────────────────────────────────────────────────┤
│                                                    │
│  ┌──────────────┐  ┌──────────────────────────┐  │
│  │              │  │                          │  │
│  │   Curator    │  │  What were Van Gogh's    │  │
│  │   Avatar     │  │  main influences?        │  │
│  │   Photo      │  │                          │  │
│  │              │  │  During his time in...   │  │
│  │              │  │                          │  │
│  └──────────────┘  │  [Continue Reading...]   │  │
│                    │                          │  │
│                    │  Sources: catalog.pdf    │  │
│                    │  Confidence: High (92%)  │  │
│                    └──────────────────────────────┘│
│                                                    │
│  [← Previous]           3 / 52         [Next →]   │
└────────────────────────────────────────────────────┘
```

**Features:**
- Swipe gestures on mobile (left/right)
- Keyboard navigation (arrow keys)
- Voice playback toggle
- Progress indicator
- Source citations (expandable)
- Share button (copy link, QR code)

---

### Public PWA Mobile App

**URL Pattern:** `https://museummind.app/pwa/{museum-slug}/{project-slug}`

**Mobile-Optimized Layout:**
```
┌──────────────────────┐
│ Van Gogh Exhibition  │
│ ──────────────────   │
│                      │
│ [Card 1]             │
│ ┌──────────────────┐ │
│ │ [Image]          │ │
│ │                  │ │
│ │ Question 1       │ │
│ │ Short preview... │ │
│ └──────────────────┘ │
│                      │
│ ↓ Swipe for next     │
│                      │
│ ┌──────────────────┐ │
│ │  💬 Ask Question │ │
│ └──────────────────┘ │
└──────────────────────┘
```

**Q&A Bottom Sheet** (Swipe up to expand)
```
┌──────────────────────┐
│ ════════════════════ │
│                      │
│  Ask a Question      │
│ ┌──────────────────┐ │
│ │ Type or speak... │ │
│ │                  │ │
│ └──────────────────┘ │
│                      │
│ [🎙️] [Send →]       │
│                      │
│ Common questions:    │
│ • What influenced... │
│ • Why did he...      │
│ • How did his...     │
└──────────────────────┘
```

---

## Summary of Key UX Patterns

### Consistent Design Patterns

1. **Progress Indicators**
   - Always show step progress in wizards
   - Real-time progress bars for long operations
   - Estimated time remaining for async tasks

2. **Error Handling**
   - Inline validation errors below fields
   - Toast notifications for success/info messages
   - Modal confirmations for destructive actions
   - Offline mode detection with sync queues

3. **Empty States**
   - Friendly illustrations
   - Clear call-to-action buttons
   - Helpful hints or examples

4. **Loading States**
   - Skeleton screens for content loading
   - Progress bars for known duration tasks
   - Spinners for short waits
   - Background processing with notifications

5. **Accessibility**
   - All interactive elements have `data-testid` attributes
   - Keyboard navigation support throughout
   - ARIA labels for screen readers
   - High contrast mode available
   - Focus indicators on all form fields

6. **Responsive Design**
   - Mobile-first approach
   - Touch-friendly tap targets (min 44x44px)
   - Swipe gestures on mobile
   - Adaptive layouts (grid → stack on small screens)

---

## Dependencies Summary

### Global Dependencies (All Pages)
- **Authentication:** User must be logged in (except public pages)
- **Museum Context:** Detected from subdomain or query param
- **Session Management:** PostgreSQL-backed sessions
- **State Management:** TanStack Query for server state
- **Real-time Updates:** Socket.io WebSocket connection

### External Service Dependencies
- **OpenAI API:** Embeddings, completions, question generation
- **Pinecone:** Vector storage and search
- **HeyGen API:** Avatar video generation (optional)
- **ElevenLabs API:** Text-to-speech (optional)
- **YouTube API:** Video uploads (optional)
- **Object Storage:** File uploads (S3-compatible)

---

This UI/UX specification provides detailed page-by-page documentation of every interface in MuseumMind V2, including:
- Visual layouts and component hierarchies
- User interactions and behaviors
- Form validation rules
- Error states and edge cases
- Dependencies and API requirements
- Empty states and loading patterns

You can use this as a comprehensive reference when building or reviewing the user interface!
