# MuseumMind V2 - Training Video Production Guide

This document provides complete voice-over scripts, Scribe workflow instructions, and video production guidelines for creating tutorial videos covering the MuseumMind V2 wizard workflow.

---

## Table of Contents

1. [Overview & Production Setup](#overview--production-setup)
2. [Stage 1: Create Project](#stage-1-create-project)
3. [Stage 2: Assemble Assets](#stage-2-assemble-assets)
4. [Stage 3: Produce Content](#stage-3-produce-content)
5. [Stage 4: Distribute](#stage-4-distribute)
6. [Video Production Guide](#video-production-guide)
7. [Combining Voice-Overs with Screen Captures](#combining-voice-overs-with-screen-captures)

---

## Overview & Production Setup

### Video Series Structure

The complete tutorial series consists of **13 videos** organized by wizard stage:

| Video # | Title | Duration Est. | Stage |
|---------|-------|---------------|-------|
| 1 | Getting Started - Project Setup | 3-4 min | Stage 1 |
| 2 | Recording Expert Interviews | 4-5 min | Stage 2 |
| 3 | Uploading Documents & Content | 3-4 min | Stage 2 |
| 4 | Managing Project Images | 4-5 min | Stage 2 |
| 5 | Crawling Web Content | 3-4 min | Stage 2 |
| 6 | Working with Q&A Content | 5-6 min | Stage 2 |
| 7 | Creating Avatar Videos | 4-5 min | Stage 2 |
| 8 | Building Slideshows | 4-5 min | Stage 3 |
| 9 | Creating MP4 Videos | 5-6 min | Stage 3 |
| 10 | Building Mobile Apps | 5-6 min | Stage 3 |
| 11 | Creating Collections | 4-5 min | Stage 3 |
| 12 | Distribution Overview | 3-4 min | Stage 4 |
| 13 | Platform Integration | 3-4 min | Stage 4 |

### Production Requirements

**Recording Equipment:**
- Screen capture software (OBS Studio, Camtasia, or ScreenFlow)
- Quality microphone (USB condenser recommended)
- Quiet recording environment
- 1920x1080 minimum resolution

**Software Setup:**
- MuseumMind V2 running in a clean browser window
- Sample project with test images and documents prepared
- All API integrations configured (ElevenLabs, OpenAI)

---

## Stage 1: Create Project

### Video 1: Getting Started - Project Setup

#### Voice-Over Script

```
[INTRO - 0:00-0:15]
Welcome to MuseumMind V2. In this tutorial, we'll walk through creating 
your first project. This is where every exhibition, collection, or 
educational experience begins.

[DASHBOARD OVERVIEW - 0:15-0:45]
When you first log in, you'll see the main dashboard. This shows all 
your existing projects at a glance. Each project card displays the 
project name, type, and current status.

To get started, click the "New Project" button in the top right corner.

[STEP 1: PROJECT DETAILS - 0:45-2:15]
The project wizard guides you through setup in two simple steps. 
Let's start with Step 1 - Project Details.

First, select your project type. You have several options:
- Exhibition (Artist) - for single-artist exhibitions
- Exhibition (Multi-Artist) - for group shows or school exhibitions
- Exhibition (Theme) - for thematic exhibitions
- Collection variants for permanent collections
- Conservation - for conservation documentation
- Educational - for learning programs

Based on your selection, you'll see relevant fields appear. For 
artist exhibitions, enter the artist's name. For themed exhibitions, 
enter the theme name.

Next, give your project a title. This should be descriptive - 
something like "Ancient Egypt: 3,000 Years of Art."

Add a description to help the AI understand your content. Be specific 
about themes, time periods, or key concepts.

Enter the owner name - typically your museum or organization.

Select the primary language for content generation.

If relevant, add start and end dates for timed exhibitions.

[STEP 2: BRANDING - 2:15-3:15]
Click "Next Step" to continue to branding.

Step 2 lets you customize how your content looks. You can:
- Upload your museum logo
- Choose where the logo appears (top-left, center, etc.)
- Set colors for slides, panels, accents, and buttons
- Pick text colors for readability

These branding choices apply to slideshows, mobile apps, and all 
public-facing content - ensuring a consistent experience.

[CREATING THE PROJECT - 3:15-3:45]
When everything looks good, click "Create Project."

Your project is now created and you'll be taken to the Assemble Assets 
stage where we'll start adding content.

[OUTRO - 3:45-4:00]
That's project setup complete. In the next video, we'll learn how to 
record expert interviews to capture curatorial knowledge.
```

#### Scribe Workflow Instructions

```
SCENE 1: Dashboard (0:00-0:15)
1. [WAIT 2s] Show dashboard with project cards visible
2. [HIGHLIGHT] Mouse hover over dashboard area
3. [WAIT 3s] Pan across existing projects

SCENE 2: New Project Button (0:15-0:25)
4. [MOVE] Mouse to "New Project" button
5. [WAIT 1s] Highlight button
6. [CLICK] Click button
7. [WAIT 2s] Project wizard page loads

STEP 1: PROJECT DETAILS (0:45-2:15)

SCENE 3: Project Type Selection (0:45-1:10)
8. [MOVE] Mouse to project type dropdown (data-testid="select-project-type")
9. [CLICK] Open dropdown
10. [WAIT 1s] Show all type options
11. [HOVER] Hover over "Exhibition - Theme" option
12. [CLICK] Select "Exhibition - Theme"
13. [WAIT 1s] Theme name field appears

SCENE 4: Theme Name (conditional field) (1:10-1:25)
14. [MOVE] Mouse to theme name input (data-testid="input-theme-name")
15. [TYPE] "Ancient Egypt"
16. [WAIT 1s]

SCENE 5: Project Title (1:25-1:45)
17. [MOVE] Mouse to project name input (data-testid="input-project-name")
18. [TYPE] "Ancient Egypt: 3,000 Years of Art"
19. [WAIT 1s] Pause after typing

SCENE 6: Description (1:45-2:00)
20. [MOVE] Mouse to description textarea (data-testid="input-description")
21. [TYPE] "Explore the mysteries of ancient Egypt through artifacts spanning 3,000 years of history."
22. [WAIT 1s]

SCENE 7: Owner and Language (2:00-2:15)
23. [MOVE] Mouse to owner input (data-testid="input-owner")
24. [TYPE] "Metropolitan Museum"
25. [MOVE] Mouse to language dropdown (data-testid="select-language")
26. [CLICK] Open dropdown
27. [CLICK] Select "English"
28. [WAIT 1s]

STEP 2: BRANDING (2:15-3:15)

SCENE 8: Navigate to Step 2 (2:15-2:25)
29. [MOVE] Mouse to "Next Step" button (data-testid="button-next-step")
30. [CLICK] Click button
31. [WAIT 1s] Branding step loads

SCENE 9: Logo Upload (2:25-2:45)
32. [MOVE] Mouse to logo upload input (data-testid="input-project-logo-upload")
33. [HOVER] Hover over file input area
34. [MOVE] Mouse to "Upload Logo" button (data-testid="button-upload-project-logo")
35. [HOVER] Show upload option

SCENE 10: Logo Placement (2:45-2:55)
36. [MOVE] Mouse to logo placement dropdown (data-testid="select-logo-placement")
37. [CLICK] Open dropdown
38. [CLICK] Select "Top Left"
39. [WAIT 1s]

SCENE 11: Color Customization (2:55-3:10)
40. [MOVE] Mouse to slide background color picker
41. [CLICK] Click color picker
42. [WAIT 1s] Show color palette
43. [CLICK] Select a color
44. [WAIT 1s] Color applies
45. [SCROLL] Show other color options (accent, button, text)

CREATE PROJECT (3:15-3:45)

SCENE 12: Create Project (3:15-3:30)
46. [MOVE] Mouse to "Create Project" button (data-testid="button-create-project")
47. [WAIT 1s] Highlight button
48. [CLICK] Click button
49. [WAIT 2s] Show loading state
50. [WAIT 2s] Show redirect to Assemble Assets page
```

---

## Stage 2: Assemble Assets

### Video 2: Recording Expert Interviews

#### Voice-Over Script

```
[INTRO - 0:00-0:20]
One of the most powerful features of MuseumMind is the ability to capture 
expert knowledge through recorded interviews. In this video, we'll show 
you how to record, manage, and transcribe interviews with curators and 
subject matter experts.

[INTERVIEW TAB - 0:20-0:45]
From the Assemble Assets page, click on the "Interview" tab. This is 
where all your recorded interviews will appear.

You'll see a list of any existing recordings, each showing the title, 
date, duration, and transcription status.

[NEW RECORDING - 0:45-1:30]
To start a new recording, click the "New Recording" button.

You'll be prompted to choose your recording mode. Select "Video + Audio" 
if you want to capture the speaker on camera - this works great for 
creating personal connections with visitors. Choose "Audio Only" if 
you just need the spoken content.

Your browser will ask for permission to access your camera and microphone. 
Make sure to click "Allow."

[RECORDING PROCESS - 1:30-2:30]
Once permissions are granted, you'll see a preview of your camera feed. 
Take a moment to check your lighting and audio levels.

When you're ready, click "Start Recording." A timer will appear showing 
the recording duration.

Now, speak naturally about your subject. You might discuss:
- The significance of a particular artwork
- Historical context visitors should understand
- Interesting stories or anecdotes
- Conservation insights or techniques

When finished, click "Stop Recording."

[REVIEW AND SAVE - 2:30-3:15]
You can now preview your recording before saving. Play it back to make 
sure the audio is clear and the content is what you intended.

If you're happy with it, enter a descriptive title - something like 
"Dr. Smith on Egyptian Burial Practices" - and click Save.

If you want to re-record, simply click "Discard" and start again.

[TRANSCRIPTION - 3:15-4:15]
After saving, your recording appears in the interview list. Notice the 
transcription status shows "Pending."

Click the "Transcribe" button to generate a text transcript using 
AI-powered speech recognition. This uses OpenAI's Whisper technology 
for accurate transcription.

The status will change to "Processing" while the AI works - this 
typically takes about the same length as the recording itself.

Once complete, click "View Transcript" to see the full text. This 
transcript becomes part of your project's knowledge base, helping 
the AI generate more informed questions and content.

[MANAGING INTERVIEWS - 4:15-4:45]
You can record as many interviews as needed. Each one adds depth to 
your project's content.

To delete an interview, click the trash icon. You'll be asked to 
confirm before it's permanently removed.

[OUTRO - 4:45-5:00]
That's how you capture expert knowledge through interviews. In the 
next video, we'll learn how to upload documents and other content 
to build your knowledge base.
```

#### Scribe Workflow Instructions

```
SCENE 1: Navigate to Interview Tab (0:20-0:30)
1. [SHOW] Assemble Assets page visible
2. [MOVE] Mouse to "Interview" tab (data-testid="tab-interview")
3. [CLICK] Click tab
4. [WAIT 2s] Interview list loads

SCENE 2: Existing Interviews (0:30-0:45)
5. [HOVER] Pan over existing interview entries (if any)
6. [HIGHLIGHT] Point out title, date, duration, status columns

SCENE 3: Recording Mode Selection (0:45-1:30)
7. [MOVE] Mouse to "Video + Audio" button (data-testid="button-recording-video")
8. [HIGHLIGHT] Hover to show tooltip
9. [WAIT 1s]
10. [MOVE] Mouse to "Audio Only" button (data-testid="button-recording-audio")
11. [WAIT 1s]
12. [CLICK] Click "Video + Audio" button
13. [WAIT 2s] Browser permission prompt appears
14. [CLICK] Click "Allow" on permission prompt
15. [WAIT 2s] Camera preview appears

SCENE 4: Start Recording (1:30-2:00)
16. [SHOW] Camera preview with user visible
17. [MOVE] Mouse to "Start Recording" button (data-testid="button-start-recording")
18. [CLICK] Click button
19. [WAIT 1s] Timer starts
20. [WAIT 5s] Show recording in progress with timer advancing

SCENE 5: Stop Recording (2:30-2:45)
21. [MOVE] Mouse to "Stop Recording" button (data-testid="button-stop-recording")
22. [CLICK] Click button
23. [WAIT 1s] Recording stops

SCENE 6: Preview and Save (2:45-3:15)
24. [SHOW] Preview player visible
25. [CLICK] Click play button on preview
26. [WAIT 3s] Play a few seconds of recording
27. [MOVE] Mouse to title input (data-testid="input-interview-title")
28. [TYPE] "Dr. Smith on Egyptian Burial Practices"
29. [MOVE] Mouse to interviewee name (data-testid="input-interviewee-name")
30. [TYPE] "Dr. Sarah Smith"
31. [MOVE] Mouse to role input (data-testid="input-interviewee-role")
32. [TYPE] "Chief Curator"
33. [MOVE] Mouse to "Save" button (data-testid="button-save-interview")
34. [CLICK] Click button
35. [WAIT 2s] Recording saves, dialog closes

SCENE 7: Transcription (3:15-4:00)
36. [SHOW] Interview list with new recording (data-testid="interview-row-{id}")
37. [HIGHLIGHT] Point to transcription status
38. [MOVE] Mouse to "Transcribe" button (data-testid="button-transcribe-{id}")
39. [CLICK] Click button
40. [WAIT 2s] Status changes to "Processing"
41. [NOTE] (In video, use jump cut or note "after processing completes")
42. [SHOW] Status shows "Completed"
43. [CLICK] Click play button (data-testid="button-play-{id}") to preview
44. [WAIT 2s] Audio/video plays

SCENE 8: Delete Interview (4:15-4:35)
45. [MOVE] Mouse to delete button (data-testid="button-delete-interview-{id}")
46. [CLICK] Click button
47. [WAIT 1s] Confirmation dialog appears
48. [CLICK] Click "Cancel" (don't actually delete)
```

### Video 3: Uploading Documents & Content

#### Voice-Over Script

```
[INTRO - 0:00-0:15]
Your project's knowledge base grows with every document you add. In this 
video, we'll cover how to upload and process documents that the AI will 
use to generate questions and answers.

[CONTENT UPLOAD TAB - 0:15-0:40]
Navigate to the "Content Upload" tab in the Assemble Assets stage. This 
is your central hub for document management.

The upload area supports multiple file formats including PDF, Word 
documents, and plain text files. You can upload exhibition catalogs, 
research papers, object descriptions, or any text-based content.

[UPLOADING DOCUMENTS - 0:40-1:30]
Click the upload area or drag and drop files directly. You can upload 
multiple documents at once.

As files upload, you'll see a progress indicator for each one. Larger 
PDFs may take a moment depending on their size.

Once uploaded, each document appears in the list with its filename, 
size, and processing status.

[PROCESSING - 1:30-2:15]
After upload, documents need to be processed before the AI can use them. 
Click the "Process" button to begin.

During processing, the system:
- Extracts text from PDFs and documents
- Breaks content into searchable chunks
- Creates vector embeddings for semantic search
- Adds content to your project's knowledge base

This typically takes a few minutes depending on document length. The 
status will update from "Pending" to "Processing" to "Completed."

[VIEWING PROCESSED CONTENT - 2:15-2:50]
Once processing completes, you can click on a document to preview its 
extracted content. This is useful for verifying the text was captured 
correctly, especially for PDFs with complex layouts.

If a document didn't process correctly, you can delete it and upload 
a cleaner version.

[TIPS FOR BEST RESULTS - 2:50-3:25]
For best results:
- Use high-quality, text-based PDFs rather than scanned images
- Include comprehensive object descriptions
- Add contextual information about time periods and themes
- Include any educational materials you already have

The more relevant content you provide, the better your AI-generated 
questions and answers will be.

[OUTRO - 3:25-3:40]
With documents uploaded and processed, your knowledge base is taking 
shape. Next, we'll look at managing images for your project.
```

#### Scribe Workflow Instructions

```
SCENE 1: Navigate to Documents Tab (0:15-0:25)
1. [MOVE] Mouse to "Documents" tab (data-testid="tab-documents")
2. [CLICK] Click tab
3. [WAIT 2s] Upload area loads

SCENE 2: Upload Area Overview (0:25-0:40)
4. [HOVER] Pan over upload drop zone
5. [HIGHLIGHT] Show supported file type indicators

SCENE 3: Uploading Files (0:40-1:15)
6. [MOVE] Mouse to file input (data-testid="input-file")
7. [CLICK] Click upload area
8. [WAIT 1s] File picker opens
9. [SELECT] Select multiple PDF/Word files
10. [CLICK] Click "Open"
11. [MOVE] Mouse to "Upload" button (data-testid="button-upload")
12. [CLICK] Click button
13. [WAIT 3s] Show upload progress indicators
14. [WAIT 2s] Uploads complete, files appear in list

SCENE 4: Document List (1:15-1:30)
15. [HOVER] Pan over document list
16. [HIGHLIGHT] Point to filename, size, status columns (data-testid="document-{id}")

SCENE 5: Processing Documents (1:30-2:00)
17. [SHOW] Document with "Pending" status visible
18. [NOTE] Documents are processed automatically after upload
19. [WAIT 2s] Show processing indicator
20. [NOTE] (Jump cut: "After processing completes...")
21. [SHOW] Status shows "Completed"

SCENE 6: Preview Content (2:15-2:40)
22. [MOVE] Mouse to document row (data-testid="document-{id}")
23. [CLICK] Click to expand/view
24. [WAIT 1s] Preview panel opens
25. [SCROLL] Scroll through extracted text
26. [WAIT 3s] Show content visible

SCENE 7: Delete Document (2:40-2:50)
27. [MOVE] Mouse to delete icon
28. [HOVER] Show hover state (don't click)
```

### Video 4: Managing Project Images

#### Voice-Over Script

```
[INTRO - 0:00-0:15]
Images are at the heart of museum content. In this video, we'll learn 
how to upload images and add Dublin Core metadata for professional 
cataloging.

[IMAGES TAB - 0:15-0:40]
Click on the "Images" tab. This is where you'll manage all visual 
assets for your project.

The interface shows a grid of uploaded images with their metadata 
status. Each image can carry up to 15 Dublin Core metadata fields 
for comprehensive cataloging.

[UPLOADING IMAGES - 0:40-1:30]
Click "Bulk Upload" to add images. You can select multiple files at 
once - the system accepts JPEG, PNG, and WebP formats.

As images upload, you'll see thumbnails appear in the left panel. 
This queue shows all images waiting for metadata entry.

Select an image from the queue to start adding its information.

[DUBLIN CORE METADATA - 1:30-3:00]
Dublin Core is an international standard for describing resources. 
Let's walk through the key fields:

Title - The name of the artwork or object
Creator - The artist, maker, or originating culture
Subject - Keywords describing the content
Description - A detailed explanation of the item
Date - When it was created or the period it represents
Type - The category like painting, sculpture, or artifact
Format - The medium or materials used
Identifier - Your museum's accession number

You don't need to fill in every field - just include what's relevant 
and available for each image.

[APPLYING METADATA - 3:00-3:45]
After entering metadata for an image, you have two options:

"Apply to This" saves the metadata to just this image.

"Apply to All" copies common fields like Creator or Rights to all 
remaining images in the queue - a huge time-saver when cataloging 
items from the same collection.

[COLLECTION AREA - 3:45-4:15]
The Collection Area field is special - it determines which 
sub-collection an image belongs to when you create collection 
galleries later. 

For example, you might use "Egyptian Pottery" or "Roman Coins" 
to group related items together.

[COMPLETING UPLOAD - 4:15-4:45]
Once all images have metadata, click "Upload" to process them. 
The system will save each image with its associated information.

Uploaded images appear in the main grid. You can click any image 
to edit its metadata later if needed.

[OUTRO - 4:45-5:00]
Your images are now ready for use in slideshows, mobile apps, and 
collections. Next, we'll explore the Q&A generation system.
```

#### Scribe Workflow Instructions

```
SCENE 1: Navigate to Images Tab (0:15-0:25)
1. [MOVE] Mouse to "Images" tab (data-testid="tab-images")
2. [CLICK] Click tab
3. [WAIT 2s] Images grid loads

SCENE 2: Single Upload (0:40-0:55)
4. [MOVE] Mouse to single image upload (data-testid="input-image-file")
5. [HIGHLIGHT] Show single file upload option

SCENE 3: Bulk Upload (0:55-1:15)
6. [MOVE] Mouse to "Bulk Upload" button (data-testid="button-bulk-upload")
7. [CLICK] Click button
8. [WAIT 1s] File picker opens (data-testid="input-bulk-image-file")
9. [SELECT] Select multiple image files
10. [CLICK] Click "Open"
11. [WAIT 2s] Thumbnails appear in queue panel

SCENE 4: Select Image from Queue (1:15-1:30)
12. [MOVE] Mouse to first thumbnail in queue
13. [CLICK] Click thumbnail
14. [WAIT 1s] Metadata form appears with image preview

SCENE 5: Entering Dublin Core Fields (1:30-2:45)
15. [MOVE] Mouse to "Title" input
16. [TYPE] "Canopic Jar of Neskhons"
17. [MOVE] Mouse to "Creator" input
18. [TYPE] "Unknown Egyptian Artisan"
19. [MOVE] Mouse to "Subject" input
20. [TYPE] "Funerary art, Ancient Egypt, 21st Dynasty"
21. [MOVE] Mouse to "Description" textarea
22. [TYPE] "Limestone canopic jar with jackal-headed lid representing Duamutef"
23. [SCROLL] Scroll to show more fields
24. [MOVE] Mouse to "Date" input
25. [TYPE] "circa 1069-945 BCE"
26. [MOVE] Mouse to "Type" input
27. [TYPE] "Artifact"

SCENE 6: Collection Area (3:45-4:00)
28. [SCROLL] Scroll to Collection Area field
29. [MOVE] Mouse to "Collection Area" input
30. [TYPE] "Egyptian Funerary Objects"

SCENE 7: Apply Metadata (3:00-3:30)
31. [MOVE] Mouse to "Apply to This" button
32. [CLICK] Click button
33. [WAIT 1s] Success indicator
34. [MOVE] Mouse to "Apply to All" button
35. [HOVER] Hover to show tooltip explanation

SCENE 8: Complete Upload (4:15-4:35)
36. [MOVE] Mouse to "Upload" button (data-testid="button-upload-image")
37. [CLICK] Click button
38. [WAIT 3s] Progress indicators for each image
39. [WAIT 2s] Images appear in main grid (data-testid="image-card-{id}")

SCENE 9: Delete Image (4:35-4:45)
40. [MOVE] Mouse to delete button on image card (data-testid="button-delete-image-{id}")
41. [HOVER] Show hover state (don't click)
```

### Video 5: Crawling Web Content

#### Voice-Over Script

```
[INTRO - 0:00-0:15]
Sometimes the content you need already exists on web pages. The Crawled 
Content feature lets you automatically extract information from URLs, 
adding it to your project's knowledge base.

[URL TAB - 0:15-0:40]
Navigate to the "URL" tab in the Assemble Assets stage. This is where 
you'll manage web content extraction.

You'll see an input field for entering URLs and a list of any previously 
crawled content.

[ENTERING A URL - 0:40-1:15]
Enter the URL of a page you want to extract content from. This might be:
- Your museum's existing collection pages
- Wikipedia articles about related topics
- Research papers or academic resources
- News articles about your exhibition

Make sure the URL is complete, including the https:// prefix.

[CRAWLING CONTENT - 1:15-2:00]
Click the "Crawl" button to start extraction.

The system visits the page, extracts the main text content, and processes 
it for your knowledge base. This typically takes a few seconds.

Once complete, the crawled content appears in the list with its title, 
source URL, and processing status.

[REVIEWING CRAWLED CONTENT - 2:00-2:30]
Click on a crawled item to preview the extracted content.

Review it to ensure the extraction captured the relevant information. 
Web pages with complex layouts may need some cleanup.

The extracted text is now available for AI question generation, just 
like uploaded documents.

[MANAGING CRAWLED CONTENT - 2:30-3:00]
You can crawl multiple URLs to build a comprehensive knowledge base.

To remove crawled content, click the delete icon. You can also use 
the "Flush All" button to clear all crawled content and start fresh.

[BEST PRACTICES - 3:00-3:30]
For best results:
- Use pages with clear, well-structured text
- Avoid pages heavy with images or multimedia
- Wikipedia and research sites work particularly well
- Museum collection pages often have excellent metadata

[OUTRO - 3:30-3:45]
Web crawling is a powerful way to expand your project's knowledge base 
quickly. Next, we'll look at working with Q&A content.
```

#### Scribe Workflow Instructions

```
SCENE 1: Navigate to URL Tab (0:15-0:25)
1. [MOVE] Mouse to "URL" tab (data-testid="tab-url")
2. [CLICK] Click tab
3. [WAIT 2s] URL input and crawl list load

SCENE 2: Enter URL (0:40-1:00)
4. [MOVE] Mouse to URL input field (data-testid="input-url")
5. [TYPE] "https://en.wikipedia.org/wiki/Ancient_Egyptian_art"
6. [WAIT 1s] Pause after typing

SCENE 3: Crawl Content (1:15-1:45)
7. [MOVE] Mouse to "Crawl" button (data-testid="button-crawl")
8. [CLICK] Click button
9. [WAIT 2s] Show processing indicator
10. [NOTE] (Wait for crawl to complete)
11. [SHOW] Crawled content appears in list (data-testid="crawl-row-{id}")

SCENE 4: Review Crawled Content (2:00-2:25)
12. [MOVE] Mouse to crawled item row
13. [CLICK] Click to expand/preview
14. [WAIT 1s] Content preview appears
15. [SCROLL] Scroll through extracted text
16. [WAIT 2s]

SCENE 5: Delete Crawled Content (2:30-2:50)
17. [MOVE] Mouse to delete icon on crawl row
18. [HOVER] Show hover state

SCENE 6: Flush All (2:50-3:00)
19. [MOVE] Mouse to "Flush All" button (data-testid="button-flush-all")
20. [HOVER] Show hover state (don't click)
21. [NOTE] Explain this clears all crawled content
```

### Video 6: Working with Q&A Content

#### Voice-Over Script

```
[INTRO - 0:00-0:20]
MuseumMind can automatically generate questions and answers about your 
content. In this video, we'll explore how to generate, review, approve, 
and create custom Q&A content.

[Q&A TAB - 0:20-0:45]
Click on the "Q&A" tab. This interface manages all the questions 
associated with your project.

Questions are organized by tier:
- Casual Visitor - accessible, introductory questions
- Informed Viewer - more detailed, contextual questions  
- Scholar - in-depth, specialized questions

This tiered approach ensures every visitor gets content matched to 
their interest level.

[GENERATING QUESTIONS - 0:45-1:45]
To generate questions automatically, click "Generate Questions."

The AI analyzes all your uploaded content - documents, image metadata, 
and interview transcripts - to create relevant questions across all 
three tiers.

Generation happens in two phases: first, 50 questions per tier are 
created, then answers are generated for each one. This ensures 
comprehensive, accurate responses.

A progress indicator shows the generation status. For large projects, 
this may take several minutes.

[REVIEWING QUESTIONS - 1:45-2:45]
Once generated, questions appear in the list with a "Pending" status. 
Each needs to be reviewed before it goes live.

Click on a question to expand it and see the full text along with 
its generated answer.

Review the content for accuracy. Does the answer correctly reflect 
your collection? Is the tone appropriate for your audience?

[APPROVAL WORKFLOW - 2:45-3:30]
For each question, you have three options:

"Approve" - The question and answer are ready to use
"Edit" - Make changes to improve the content
"Reject" - Remove questions that aren't suitable

Click the checkmark to approve a question. Approved questions become 
available for slideshows, mobile apps, and public embed widgets.

The status changes to "Approved" and a green indicator appears.

[EDITING QUESTIONS - 3:30-4:15]
Sometimes you'll want to refine a generated answer. Click the edit 
icon to open the editing interface.

You can modify the question text, rewrite the answer, or change the 
assigned tier. For example, you might move a complex question from 
Informed Viewer up to Scholar level.

Click "Save" when you're done editing.

[ADDING CUSTOM QUESTIONS - 4:15-5:00]
You can also create questions manually. Click "Add Question" and 
enter your question text.

Select the appropriate tier, then type your answer. This is great 
for frequently asked visitor questions or topics you want to 
specifically address.

The system will automatically format and save your custom Q&A.

[QUESTION ANALYTICS - 5:00-5:30]
As visitors interact with your content, the Q&A system tracks 
engagement. Over time, you'll see which questions resonate most 
with your audience.

Popular questions can be featured more prominently, while 
less-engaged content can be refined or replaced.

[OUTRO - 5:30-5:45]
With your Q&A content ready, visitors will have rich, informative 
interactions with your collection. Next, we'll look at creating 
avatar videos.
```

#### Scribe Workflow Instructions

```
SCENE 1: Navigate to Q&A Section (0:20-0:30)
1. [SHOW] Assemble Assets page visible
2. [SCROLL] Scroll to Q&A section (below Interview tab content)
3. [WAIT 2s] Questions list loads

SCENE 2: Question Tiers Overview (0:30-0:45)
4. [HOVER] Pan over question list
5. [HIGHLIGHT] Point to tier badges (data-testid="badge-tier-{id}")
6. [SHOW] Show Casual Visitor, Informed Viewer, and Scholar tiers

SCENE 3: Review Question (1:45-2:30)
7. [SHOW] Question list with items (data-testid="question-row-{id}")
8. [MOVE] Mouse to first question row
9. [CLICK] Click to expand
10. [WAIT 1s] Answer text reveals
11. [SCROLL] Scroll to read full answer

SCENE 4: Approve Question (2:45-3:15)
12. [MOVE] Mouse to approve button (data-testid="button-approve-{id}")
13. [CLICK] Click button
14. [WAIT 1s] Status changes to "Approved"
15. [HIGHLIGHT] Show approved indicator

SCENE 5: Delete Question (3:30-3:45)
16. [MOVE] Mouse to delete button (data-testid="button-delete-{id}")
17. [HOVER] Show hover state (don't click)

SCENE 6: Add Custom Question (4:15-4:50)
18. [MOVE] Mouse to "Add Question" button (data-testid="button-add-question")
19. [CLICK] Click button
20. [WAIT 1s] Dialog opens
21. [MOVE] Mouse to question input (data-testid="input-new-question")
22. [TYPE] "What inspired the artist to create this piece?"
23. [MOVE] Mouse to tier selector (data-testid="select-tier")
24. [CLICK] Open dropdown
25. [CLICK] Select "Informed Viewer"
26. [MOVE] Mouse to "Save" button (data-testid="button-save-question")
27. [CLICK] Click save

SCENE 7: Cancel Dialog (4:50-5:00)
28. [MOVE] Mouse to "Cancel" button (data-testid="button-cancel-question")
29. [HOVER] Show cancel option
```

### Video 7: Creating Avatar Videos

#### Voice-Over Script

```
[INTRO - 0:00-0:20]
AI avatars can bring your content to life with personalized video 
presentations. In this video, we'll cover how to create avatar videos 
using the HeyGen integration.

Note: Avatar video generation requires a HeyGen API key to be 
configured by your administrator. The system sends your scripts to 
HeyGen's cloud service which generates the video.

[AVATAR VIDEOS TAB - 0:20-0:45]
Navigate to the "Avatar Videos" section in the Produce Content stage. 
This is where you create and manage AI-generated video content.

You'll see any existing avatar videos listed, along with their 
generation status and thumbnail preview.

[CREATING AN AVATAR VIDEO - 0:45-1:30]
Click "New Avatar Video" to begin.

First, you'll select an avatar from the HeyGen library. These are 
AI-generated presenters with different appearances and speaking 
styles. Choose one that fits your museum's brand and audience.

You can preview each avatar before selecting.

[SCRIPT ENTRY - 1:30-2:15]
Next, enter the script your avatar will speak. This can be:
- An introduction to your exhibition
- A welcome message for visitors
- Explanatory content about specific artworks
- Educational narration for learning programs

Write in a natural, conversational tone. The avatar will deliver 
the text with realistic speech patterns and lip-sync.

Keep scripts concise - under 2 minutes works best for visitor 
attention spans.

[VOICE SELECTION - 2:15-2:45]
Select a voice for your avatar. You can use HeyGen's built-in 
voices or, if ElevenLabs is configured, choose from your cloned 
voice profiles in that service.

Cloned voices are great for maintaining consistency with your 
museum's existing audio content. Note: Voice cloning is managed 
through the ElevenLabs platform - contact your administrator if 
you need a specific voice added.

[GENERATING THE VIDEO - 2:45-3:30]
Click "Generate Video" to begin processing.

Video generation is handled by HeyGen's servers. Depending on script 
length, this can take several minutes. The status will update as 
processing progresses.

You'll receive a notification when your video is ready.

[PREVIEW AND USE - 3:30-4:15]
Once complete, click the video thumbnail to preview. Check that 
the lip-sync is accurate and the delivery sounds natural.

If you're satisfied, the video is ready to use in your slideshows, 
mobile apps, or as standalone content.

If adjustments are needed, you can delete the video and generate 
a new one with revised script or different avatar selection.

[STREAMING AVATARS - 4:15-4:45]
For interactive experiences, you can also enable streaming avatars 
that respond to visitor questions in real-time. This creates a 
truly conversational museum guide.

Streaming avatars draw from your Q&A content to provide informed, 
contextual responses.

[OUTRO - 4:45-5:00]
Avatar videos add a personal touch to digital experiences. In 
the next section, we'll move to the Produce Content stage and 
start building output templates.
```

#### Scribe Workflow Instructions

```
SCENE 1: Navigate to Avatar Videos Tab (0:20-0:30)
1. [MOVE] Mouse to "Avatar Videos" tab
2. [CLICK] Click tab
3. [WAIT 2s] Video list loads

SCENE 2: New Avatar Video (0:45-1:00)
4. [MOVE] Mouse to "New Avatar Video" button (data-testid="button-new-avatar-video")
5. [CLICK] Click button
6. [WAIT 1s] Creation dialog opens

SCENE 3: Avatar Selection (1:00-1:30)
7. [SHOW] Avatar gallery/grid
8. [HOVER] Hover over first avatar
9. [WAIT 1s]
10. [HOVER] Hover over second avatar
11. [WAIT 1s]
12. [CLICK] Click to select preferred avatar
13. [WAIT 1s] Selection confirmed

SCENE 4: Script Entry (1:30-2:15)
14. [MOVE] Mouse to script textarea
15. [TYPE] "Welcome to our Ancient Egypt exhibition. Over the next few minutes, I'll guide you through three thousand years of remarkable history..."
16. [WAIT 2s] Pause after typing

SCENE 5: Voice Selection (2:15-2:45)
17. [MOVE] Mouse to voice dropdown
18. [CLICK] Open dropdown
19. [WAIT 1s] Show voice options
20. [CLICK] Select a voice
21. [WAIT 1s]

SCENE 6: Generate (2:45-3:15)
22. [MOVE] Mouse to "Generate Video" button (data-testid="button-generate-avatar-video")
23. [CLICK] Click button
24. [WAIT 2s] Generation starts
25. [SHOW] Progress indicator
26. [NOTE] (Jump cut: "After processing completes...")

SCENE 7: Preview Video (3:30-4:00)
27. [SHOW] Video list with completed video
28. [MOVE] Mouse to video thumbnail
29. [CLICK] Click to preview
30. [WAIT 1s] Video player opens
31. [CLICK] Click play
32. [WAIT 5s] Show video playing
```

---

## Stage 3: Produce Content

### Video 8: Building Slideshows

#### Voice-Over Script

```
[INTRO - 0:00-0:15]
Slideshows are one of the most versatile output formats in MuseumMind. 
In this video, we'll create an interactive slideshow ready for web 
embedding.

[PRODUCE CONTENT PAGE - 0:15-0:40]
From the Produce Content stage, you'll see tabs for different output 
templates. Click on "Slideshow" to begin.

The slideshow builder displays all images from your project. You'll 
arrange these into a presentation sequence.

[SLIDE ARRANGEMENT - 0:40-1:30]
Your project images appear as slide cards. Each card shows a thumbnail, 
current position number, and a drag handle.

To reorder slides, simply drag and drop them into your preferred 
sequence. Think about the narrative flow - perhaps chronological, 
thematic, or by gallery location.

The order you set here is how visitors will experience the slideshow.

[ADDING CAPTIONS - 1:30-2:15]
Each slide can have a caption or description. Click on a slide to 
expand its details.

Enter text in the caption field. This might be:
- Object titles and dates
- Brief contextual information
- Artist or maker attribution
- Interesting facts or stories

Captions appear below or beside images in the final slideshow.

[SLIDE SETTINGS - 2:15-2:45]
For each slide, you can also adjust:
- Duration - how long the slide displays in auto-advance mode
- Transition - the visual effect between slides
- Highlighting - emphasis on specific details

These settings help create a polished, professional presentation.

[GLOBAL SETTINGS - 2:45-3:30]
At the top of the builder, you'll find global slideshow settings.

Auto-advance timing controls how quickly slides change automatically. 
Set this based on your content - detailed slides need more time.

Enable or disable navigation controls like arrows and dots. For 
kiosk displays, you might hide controls for a cleaner look.

Choose whether to loop the slideshow or stop at the end.

[PREVIEW - 3:30-4:00]
Click "Preview" to see your slideshow in action.

A new window opens showing exactly what visitors will experience. 
Test the navigation, check timing, and verify all captions display 
correctly.

Make adjustments as needed and preview again.

[SAVING AND SHARING - 4:00-4:30]
When satisfied, click "Save Slideshow" to preserve your configuration.

The slideshow is now available for distribution. You can:
- Copy the public URL for direct linking
- Get embed code for your website
- Access it from the Distribute stage

[OUTRO - 4:30-4:45]
Your slideshow is ready for visitors. Next, we'll create an MP4 
video with narration for an even richer experience.
```

#### Scribe Workflow Instructions

```
SCENE 1: Navigate to Slideshow Tab (0:15-0:30)
1. [SHOW] Produce Content page
2. [MOVE] Mouse to "Slideshow" tab
3. [CLICK] Click tab
4. [WAIT 2s] Slideshow builder loads

SCENE 2: View Slide Grid (0:30-0:45)
5. [SHOW] Grid of slide cards
6. [HOVER] Pan across slides
7. [HIGHLIGHT] Point to position numbers

SCENE 3: Drag and Drop Reorder (0:45-1:15)
8. [MOVE] Mouse to drag handle on slide 3
9. [DRAG] Drag slide to position 1
10. [DROP] Release
11. [WAIT 1s] Slides renumber

SCENE 4: Add Caption (1:30-2:00)
12. [MOVE] Mouse to a slide card
13. [CLICK] Click to expand details
14. [WAIT 1s] Details panel opens
15. [MOVE] Mouse to caption input
16. [TYPE] "Canopic Jar of Neskhons, 21st Dynasty, circa 1000 BCE"
17. [WAIT 1s]

SCENE 5: Slide Settings (2:15-2:45)
18. [MOVE] Mouse to duration slider
19. [DRAG] Adjust duration to 8 seconds
20. [MOVE] Mouse to transition dropdown
21. [CLICK] Open dropdown
22. [CLICK] Select "Fade"

SCENE 6: Global Settings (2:45-3:15)
23. [SCROLL] Scroll to global settings section
24. [MOVE] Mouse to auto-advance toggle
25. [CLICK] Toggle on
26. [MOVE] Mouse to timing input
27. [TYPE] "5"
28. [MOVE] Mouse to loop toggle
29. [CLICK] Toggle on

SCENE 7: Preview (3:30-3:55)
30. [MOVE] Mouse to "Preview" button (data-testid="button-preview-slideshow")
31. [CLICK] Click button
32. [WAIT 2s] Preview window opens
33. [SHOW] Slideshow playing
34. [WAIT 5s] Show auto-advance

SCENE 8: Save (4:00-4:20)
35. [CLOSE] Close preview window
36. [MOVE] Mouse to "Save Slideshow" button (data-testid="button-save-slideshow")
37. [CLICK] Click button
38. [WAIT 1s] Success message appears
```

### Video 9: Creating MP4 Videos

#### Voice-Over Script

```
[INTRO - 0:00-0:20]
MP4 videos are perfect for sharing on social media, YouTube, or museum 
displays. In this video, we'll create a narrated video complete with 
voice-over using the MP4 builder.

[MP4 TAB - 0:20-0:45]
Click on the "MP4 Video" tab in Produce Content.

Click "Build MP4" to open the video editor. Your project images load 
as video segments ready for arrangement and narration.

[TIMELINE OVERVIEW - 0:45-1:15]
The timeline shows each segment as a card with:
- Image thumbnail
- Duration indicator
- Narrative text area
- Audio status icon
- Selection checkbox

The total video duration displays at the top, updating as you add 
narration to each segment.

[REORDERING SEGMENTS - 1:15-1:45]
Like the slideshow builder, you can drag and drop segments to reorder 
them. Build a compelling visual narrative by arranging images in the 
sequence that tells your story best.

[SELECTING A VOICE - 1:45-2:15]
Before adding narration, select a voice profile from the dropdown. 
These are your ElevenLabs voices - including any cloned voices 
you've created.

Choose a voice that matches your content's tone. A warm, friendly 
voice works well for general audiences. A more formal voice suits 
scholarly content.

[ADDING NARRATION - 2:15-3:15]
For each segment, enter the narrative text. You have two options:

Type directly into the text area, or click the microphone icon to 
use speech-to-text. Speaking your narration often creates a more 
natural, conversational tone.

The duration automatically calculates based on word count - roughly 
150 words per minute. Longer narrations mean longer segment durations.

Keep each segment focused on one key point or object. This creates 
better pacing for viewers.

[BATCH NARRATION - 3:15-3:45]
For efficiency, you can use batch narration. Select multiple segments 
using the checkboxes, then enter text in the batch narration field.

Click "Apply" to distribute the text across selected segments. This 
is useful when you have a continuous script to divide among images.

[GENERATING AUDIO - 3:45-4:15]
Once all narratives are entered, click "Generate All Audio."

The system sends each text segment to ElevenLabs for voice synthesis. 
Progress indicators show generation status for each segment.

When complete, audio icons turn green and you can preview each 
segment's narration with the play button.

[RENDERING THE VIDEO - 4:15-5:00]
With audio ready, click "Render Video" to compile your MP4.

The rendering process uses FFmpeg to combine images and audio into 
a single video file. A progress bar shows rendering status from 
0 to 100%.

This may take several minutes depending on video length and segment 
count.

[DOWNLOADING - 5:00-5:30]
Once rendering completes, the "Download MP4" button becomes active.

Click to download your finished video. The file includes:
- All segments in timeline order
- Synchronized audio narration
- Smooth transitions between segments
- HD 1920x1080 resolution

Your video is ready for YouTube, social media, or in-gallery displays.

[OUTRO - 5:30-5:45]
You've created a professional narrated video. Next, we'll build a 
mobile app experience.
```

#### Scribe Workflow Instructions

```
SCENE 1: Navigate to MP4 Tab (0:20-0:35)
1. [MOVE] Mouse to "MP4 Video" tab
2. [CLICK] Click tab
3. [WAIT 1s]
4. [MOVE] Mouse to "Build MP4" button (data-testid="button-build-mp4")
5. [CLICK] Click button
6. [WAIT 2s] MP4 builder opens

SCENE 2: Timeline Overview (0:45-1:15)
7. [SHOW] Timeline with segment cards
8. [HOVER] Pan across segments
9. [HIGHLIGHT] Point to duration indicators
10. [HIGHLIGHT] Point to total duration at top

SCENE 3: Reorder Segments (1:15-1:45)
11. [MOVE] Mouse to drag handle on segment 4
12. [DRAG] Drag to position 2
13. [DROP] Release
14. [WAIT 1s] Timeline reorders

SCENE 4: Select Voice (1:45-2:15)
15. [MOVE] Mouse to voice profile dropdown (data-testid="select-voice-profile")
16. [CLICK] Open dropdown
17. [WAIT 1s] Show voice options
18. [CLICK] Select a voice
19. [WAIT 1s]

SCENE 5: Type Narration (2:15-2:45)
20. [MOVE] Mouse to first segment's narrative textarea
21. [TYPE] "This remarkable canopic jar dates to Egypt's 21st Dynasty, around 1000 BCE..."
22. [WAIT 1s]
23. [HIGHLIGHT] Show duration updating

SCENE 6: Speech-to-Text (2:45-3:15)
24. [MOVE] Mouse to microphone icon on second segment (data-testid="button-speech-to-text")
25. [CLICK] Click icon
26. [WAIT 2s] Recording starts
27. [SPEAK] (Show speaking indicator)
28. [WAIT 3s]
29. [CLICK] Click to stop
30. [WAIT 1s] Text appears in textarea

SCENE 7: Batch Narration (3:15-3:45)
31. [MOVE] Mouse to checkbox on segment 3
32. [CLICK] Check box
33. [MOVE] Mouse to checkbox on segment 4
34. [CLICK] Check box
35. [MOVE] Mouse to batch narration field
36. [TYPE] "These artifacts demonstrate the sophisticated craftsmanship of ancient Egyptian artisans."
37. [MOVE] Mouse to "Apply" button (data-testid="button-apply-batch")
38. [CLICK] Click button

SCENE 8: Generate Audio (3:45-4:15)
39. [MOVE] Mouse to "Generate All Audio" button (data-testid="button-generate-audio")
40. [CLICK] Click button
41. [WAIT 2s] Show generation progress
42. [NOTE] (Jump cut: "After audio generation...")
43. [SHOW] Green audio indicators on segments
44. [CLICK] Click play button on a segment to preview

SCENE 9: Render Video (4:15-4:50)
45. [MOVE] Mouse to "Render Video" button (data-testid="button-render-video")
46. [CLICK] Click button
47. [WAIT 2s] Progress bar appears
48. [SHOW] Progress updating 0%...25%...50%...75%...
49. [NOTE] (Jump cut: "After rendering completes...")
50. [SHOW] Progress at 100%

SCENE 10: Download (5:00-5:25)
51. [MOVE] Mouse to "Download MP4" button (data-testid="button-download-mp4")
52. [CLICK] Click button
53. [WAIT 2s] Download starts
54. [SHOW] Browser download indicator
```

### Video 10: Building Mobile Apps

#### Voice-Over Script

```
[INTRO - 0:00-0:20]
Mobile apps let visitors experience your content on their own devices. 
In this video, we'll create a swipe-navigation mobile experience with 
QR code access and offline capability.

[MOBILE APP TAB - 0:20-0:45]
Click on the "Mobile App" tab and then "Build Mobile App."

Enter a name for your app - something visitors will see when they 
install it. "Egypt Gallery Tour" or "Ancient Treasures Guide" works well.

Your project images load as slides ready for the mobile experience.

[SLIDE ARRANGEMENT - 0:45-1:15]
Like other builders, drag and drop slides to set your tour sequence.

Consider the physical gallery layout - arrange slides to match the 
path visitors will walk. This creates a seamless connection between 
the app and the physical space.

[ADDING NARRATION - 1:15-2:00]
Each slide can have narrative text that plays as audio. Select a 
voice profile from the dropdown.

For each slide, type or dictate the narration. On mobile, visitors 
will hear this audio as they view each slide - like having a personal 
guide in their pocket.

Keep mobile narrations concise - 30 seconds to a minute per slide 
works best. Visitors are often standing and moving.

[GENERATING AUDIO - 2:00-2:30]
Click "Generate All Audio" to create the voice narration.

Each slide's text is converted to speech using your selected voice. 
You can preview each audio clip with the play button.

[SPLASH SCREEN CONFIGURATION - 2:30-3:15]
The splash screen is what visitors see when first opening your app.

Configure:
- Splash Title - The main heading
- Splash Subtitle - Supporting text
- Background Color - Match your museum's branding
- Text Color - Ensure good contrast and readability
- Logo - Upload your museum's logo if desired

This creates a professional, branded experience right from the start.

[SAVING AND QR CODE - 3:15-4:00]
Click "Save App" to generate the mobile experience.

Each app receives a unique access token. Click "Show QR Code" to 
display a scannable code.

Print this QR code and place it at your gallery entrance. Visitors 
scan with their phone camera to instantly access the tour.

[PWA FEATURES - 4:00-4:45]
Your mobile app is actually a Progressive Web App with several 
powerful features:

Install Prompt - On supported browsers, visitors can add the app 
to their home screen like a native app.

Offline Support - Slides and audio are cached automatically. The 
tour works even in areas with poor WiFi.

Offline Indicator - A yellow badge appears when network is unavailable, 
so visitors know they're viewing cached content.

Native Experience - When installed, the app opens fullscreen without 
browser controls.

[PREVIEW - 4:45-5:15]
Click "Preview" to test the mobile experience.

Try swiping between slides. Tap to see Q&A options. Test the audio 
playback. Make sure everything works as expected.

[SHARING - 5:15-5:35]
Share your mobile app via:
- QR code posters in your gallery
- Direct link in marketing materials
- Embed on your museum website

The public URL follows the format: /mobile/ followed by your unique token.

[OUTRO - 5:35-5:50]
Your mobile app is ready for visitors. Next, we'll create collection 
galleries for organizing images by theme.
```

#### Scribe Workflow Instructions

```
SCENE 1: Navigate to Mobile App Tab (0:20-0:35)
1. [MOVE] Mouse to "Mobile App" tab
2. [CLICK] Click tab
3. [MOVE] Mouse to "Build Mobile App" button (data-testid="button-build-mobile-app")
4. [CLICK] Click button
5. [WAIT 1s] Name input appears
6. [TYPE] "Egypt Gallery Tour"
7. [WAIT 1s] Builder loads with slides

SCENE 2: Arrange Slides (0:45-1:15)
8. [SHOW] Slide grid
9. [MOVE] Mouse to drag handle on slide
10. [DRAG] Drag to new position
11. [DROP] Release
12. [WAIT 1s]

SCENE 3: Select Voice and Add Narration (1:15-2:00)
13. [MOVE] Mouse to voice profile dropdown (data-testid="select-voice-profile")
14. [CLICK] Open dropdown
15. [CLICK] Select voice
16. [MOVE] Mouse to first slide's narrative textarea
17. [TYPE] "Welcome to the Egypt Gallery. This remarkable collection spans three millennia of history."
18. [WAIT 1s]

SCENE 4: Generate Audio (2:00-2:30)
19. [MOVE] Mouse to "Generate All Audio" button (data-testid="button-generate-audio")
20. [CLICK] Click button
21. [WAIT 2s] Generation progress
22. [NOTE] (Jump cut if needed)
23. [CLICK] Click play button to preview

SCENE 5: Splash Screen Configuration (2:30-3:15)
24. [SCROLL] Scroll to splash screen settings
25. [MOVE] Mouse to "Splash Title" input
26. [TYPE] "Egypt Gallery"
27. [MOVE] Mouse to "Splash Subtitle" input
28. [TYPE] "An Interactive Audio Tour"
29. [MOVE] Mouse to background color picker
30. [CLICK] Click picker
31. [CLICK] Select color (museum brand color)
32. [MOVE] Mouse to text color picker
33. [CLICK] Select contrasting color

SCENE 6: Save and QR Code (3:15-3:55)
34. [MOVE] Mouse to "Save App" button (data-testid="button-save-app")
35. [CLICK] Click button
36. [WAIT 2s] App saves
37. [MOVE] Mouse to "Show QR Code" button (data-testid="button-show-qr")
38. [CLICK] Click button
39. [WAIT 1s] QR code displays
40. [SHOW] QR code dialog
41. [HIGHLIGHT] Point out printable QR code

SCENE 7: Preview Mobile Experience (4:45-5:10)
42. [CLOSE] Close QR dialog
43. [MOVE] Mouse to "Preview" button (data-testid="button-preview-app")
44. [CLICK] Click button
45. [WAIT 2s] Preview opens (mobile frame or new tab)
46. [SHOW] Splash screen
47. [CLICK] Start tour
48. [SWIPE] Swipe to next slide
49. [WAIT 3s] Show audio playing
```

### Video 11: Creating Collections

#### Voice-Over Script

```
[INTRO - 0:00-0:15]
Collections let you organize images into themed galleries with rich 
metadata. In this video, we'll create a filterable collection ready 
for public viewing.

[COLLECTION TAB - 0:15-0:40]
Click on the "Collection" tab in Produce Content.

You'll see any existing collections listed. Each collection can 
contain multiple sub-collections for organizing related items.

[CREATING A NEW COLLECTION - 0:40-1:15]
Click "New Collection" to begin.

Enter a name - perhaps "Egyptian Art Collection" or "19th Century 
Paintings Gallery." This name appears in the public gallery header.

Click "Save Collection" to create it. The collection receives a 
unique access token for public sharing.

[ADDING SUB-COLLECTIONS - 1:15-2:00]
Sub-collections group related items within your main collection.

In the Sub-Collections section:
- Enter a name like "Funerary Objects" or "Pottery"
- Enter a Collection Area for grouping (this matches the field 
  you set during image upload)
- Click "Add"

The sub-collection appears as a card. Create as many as needed 
to organize your content logically.

[UPLOADING IMAGES TO COLLECTION - 2:00-3:00]
Click "Bulk Upload" to add images.

As you did in Stage 2, select images and apply Dublin Core metadata 
to each. The Collection Area field is especially important here - 
it determines which sub-collection each image belongs to.

For example, set Collection Area to "Funerary Objects" and the 
image will appear in that sub-collection.

Apply metadata and click "Upload" to process the images.

[GRID LAYOUT OPTIONS - 3:00-3:30]
Choose a grid layout for the public gallery.

Options range from single column to 5x5 grid. Larger grids show 
more items at once but with smaller thumbnails.

Consider your images - detailed artwork might need larger previews 
while a large artifact collection benefits from a denser grid.

[PREVIEW AND SHARE - 3:30-4:15]
Click the preview icon to see your public gallery.

The gallery displays:
- Collection title and description
- Sub-collection navigation
- Filterable image grid
- Click to expand any image with full metadata

For sharing:
- Copy the embed code to add the gallery to your website
- Copy the public link for direct sharing
- The URL follows: /collection/ plus your token

[MANAGING THE COLLECTION - 4:15-4:45]
Return anytime to:
- Add more images
- Create new sub-collections
- Edit existing metadata
- Adjust grid layout

Click the trash icon on a sub-collection to remove it. You'll be 
asked to confirm before deletion.

[OUTRO - 4:45-5:00]
Your collection gallery is ready for visitors. Let's move to the 
final stage and learn about distribution options.
```

#### Scribe Workflow Instructions

```
SCENE 1: Navigate to Collection Tab (0:15-0:25)
1. [MOVE] Mouse to "Collection" tab
2. [CLICK] Click tab
3. [WAIT 2s] Collections list loads

SCENE 2: Create New Collection (0:40-1:00)
4. [MOVE] Mouse to "New Collection" button (data-testid="button-new-collection")
5. [CLICK] Click button
6. [WAIT 1s] Input appears
7. [TYPE] "Egyptian Art Collection"
8. [MOVE] Mouse to "Save Collection" button
9. [CLICK] Click button
10. [WAIT 1s] Collection created

SCENE 3: Add Sub-Collection (1:15-1:50)
11. [SCROLL] Scroll to Sub-Collections section
12. [MOVE] Mouse to sub-collection name input
13. [TYPE] "Funerary Objects"
14. [MOVE] Mouse to Collection Area input
15. [TYPE] "Funerary Objects"
16. [MOVE] Mouse to "Add" button (data-testid="button-add-subcollection")
17. [CLICK] Click button
18. [WAIT 1s] Sub-collection card appears
19. [REPEAT] Add another: "Pottery" with matching Collection Area

SCENE 4: Bulk Upload (2:00-2:40)
20. [MOVE] Mouse to "Bulk Upload" button (data-testid="button-bulk-upload")
21. [CLICK] Click button
22. [WAIT 1s] File picker
23. [SELECT] Select images
24. [WAIT 2s] Thumbnails in queue
25. [CLICK] Select first image
26. [MOVE] Mouse to Collection Area input
27. [TYPE] "Funerary Objects"
28. [FILL] Add other metadata fields
29. [CLICK] "Apply to This"
30. [CLICK] "Upload" button

SCENE 5: Grid Layout (3:00-3:25)
31. [SCROLL] Scroll to grid options
32. [SHOW] Grid size options
33. [CLICK] Select "3x3" grid
34. [WAIT 1s] Preview updates

SCENE 6: Preview Gallery (3:30-3:55)
35. [MOVE] Mouse to preview icon
36. [CLICK] Click icon
37. [WAIT 2s] Gallery opens in new tab
38. [SHOW] Collection header
39. [CLICK] Click on sub-collection filter
40. [CLICK] Click on an image to expand
41. [SHOW] Full metadata display

SCENE 7: Share Options (3:55-4:15)
42. [CLOSE] Close preview
43. [MOVE] Mouse to embed code icon
44. [CLICK] Click to copy
45. [SHOW] Copied notification
46. [MOVE] Mouse to link icon
47. [CLICK] Click to copy public link
```

---

## Stage 4: Distribute

### Video 12: Distribution Overview

#### Voice-Over Script

```
[INTRO - 0:00-0:15]
With your content created, it's time to share it with the world. 
In this video, we'll explore all the distribution options available 
in MuseumMind.

[DISTRIBUTE PAGE - 0:15-0:40]
Navigate to the Distribute stage. This is the final step in your 
wizard workflow.

The Layout tab shows all available output formats at a glance. Each 
format has preview and export options where available.

[SLIDESHOW FORMAT - 0:40-1:15]
Your slideshow is ready for immediate use.

Click "Preview" to open the web-based presentation. This works on 
any device with a browser - desktops, tablets, or mobile phones.

Features include auto-advance, manual navigation, fullscreen mode, 
and responsive scaling. Perfect for embedding on your website or 
using on museum kiosks.

[MP4 VIDEO - 1:15-1:45]
Your rendered MP4 video is available for download.

This HD video file can be:
- Uploaded to YouTube or Vimeo
- Played on in-gallery displays
- Shared on social media
- Included in email newsletters

The video includes all segments with synchronized narration, smooth 
transitions, and your museum branding.

[PWA MOBILE APP - 1:45-2:15]
Your mobile app is a Progressive Web App accessible via QR code 
or direct link.

Key features:
- Visitors can install it on their home screen
- Works offline after first load
- Audio narration for each slide
- Interactive Q&A from approved questions

Print QR codes for your gallery entrance and marketing materials.

[COLLECTION GALLERIES - 2:15-2:45]
If you created collection templates, they appear in the Collection 
Templates table.

For each collection, you can:
- Preview the public gallery
- Copy the embed code for your website
- Copy the direct public link
- Jump to edit the collection

Collection galleries are live and shareable immediately.

[OTHER FORMATS - 2:45-3:15]
Additional formats for future use include:
- Slideshow with avatar - adds HeyGen presenter video
- Interactive gallery - grid-based browseable experience
- Embed widget - drop-in code for any website
- Story format - vertical 9:16 for social media

These extend your reach across different platforms and use cases.

[OUTRO - 3:15-3:30]
You now have multiple distribution channels for your content. In 
the next video, we'll look at platform-specific integration guides.
```

#### Scribe Workflow Instructions

```
SCENE 1: Navigate to Distribute (0:15-0:25)
1. [MOVE] Mouse to "Distribute" in wizard navigation
2. [CLICK] Click to navigate
3. [WAIT 2s] Distribute page loads

SCENE 2: Layout Tab Overview (0:25-0:40)
4. [SHOW] Format cards grid
5. [HOVER] Pan across different format options

SCENE 3: Slideshow Preview (0:40-1:10)
6. [MOVE] Mouse to Slideshow card
7. [HIGHLIGHT] Point to preview button
8. [CLICK] Click "Preview"
9. [WAIT 2s] Slideshow opens in new tab
10. [SHOW] Slideshow playing
11. [CLOSE] Return to Distribute page

SCENE 4: MP4 Download (1:15-1:40)
12. [MOVE] Mouse to MP4 Video card
13. [HIGHLIGHT] Point to download button
14. [CLICK] Click "Download"
15. [SHOW] Download starting

SCENE 5: PWA Access (1:45-2:10)
16. [MOVE] Mouse to PWA Mobile App card
17. [HIGHLIGHT] Point to QR code option
18. [CLICK] Click to show QR
19. [SHOW] QR code dialog
20. [HIGHLIGHT] Point to public URL

SCENE 6: Collection Templates Table (2:15-2:40)
21. [SCROLL] Scroll to Collection Templates table
22. [SHOW] Table with collection entries
23. [HOVER] Hover over eye icon (preview)
24. [HOVER] Hover over code icon (embed)
25. [HOVER] Hover over copy icon (link)
26. [CLICK] Click eye icon to preview
27. [WAIT 2s] Gallery opens
```

### Video 13: Platform Integration

#### Voice-Over Script

```
[INTRO - 0:00-0:15]
MuseumMind content can reach audiences across many platforms. In 
this video, we'll review the integration guides for major platforms.

[INTEGRATE TAB - 0:15-0:30]
Click on the "Integrate" tab in the Distribute stage.

This shows platform-specific guidance cards with best practices 
and step-by-step instructions.

[YOUTUBE INTEGRATION - 0:30-1:15]
For YouTube, your MP4 video is the key asset.

Best practices include:
- Use 1920x1080 HD resolution (already done!)
- Add museum branding as an overlay or intro
- Include chapter markers for longer videos
- Optimize titles and descriptions for search

Expand "Step-by-Step Instructions" for a detailed guide on uploading, 
optimization, and promoting your video content.

[META PLATFORMS - 1:15-1:45]
For Facebook and Instagram, consider format and timing.

Instagram favors square or vertical formats - your Story format 
export will work perfectly here.

Facebook supports longer videos and is great for sharing exhibition 
highlights with your existing audience.

Both platforms benefit from engaging thumbnails and clear 
calls-to-action.

[TIKTOK - 1:45-2:15]
TikTok's vertical Story Format is ideal for reaching younger 
audiences.

Keep videos short - 15 to 60 seconds works best. Highlight one 
compelling object or story per video.

Use trending sounds when appropriate, and add text overlays to 
capture attention in the feed.

[GOOGLE ARTS & CULTURE - 2:15-2:45]
Google Arts & Culture is a premium platform for cultural content.

Your slideshow and collection galleries can be adapted for this 
platform. Focus on high-resolution images and comprehensive metadata.

Review Google's partnership guidelines if you're interested in 
official integration with their platform.

[WEBSITE EMBEDDING - 2:45-3:15]
For your own website, use the embed codes provided.

Slideshow embeds create interactive presentations directly on your 
pages. Collection galleries add filterable image browsers.

Most embed codes are simple iframe elements that work with any 
website platform - WordPress, Squarespace, or custom HTML.

[ANALYTICS CONSIDERATION - 3:15-3:35]
As you distribute content, track performance across platforms.

Watch for:
- View counts and engagement
- Time spent with content
- Click-through to your museum website
- Social shares and comments

This data helps refine future content creation.

[OUTRO - 3:35-3:50]
You now have the knowledge to distribute museum content across 
every major platform. Thanks for watching the MuseumMind tutorial 
series!
```

#### Scribe Workflow Instructions

```
SCENE 1: Navigate to Integrate Tab (0:15-0:25)
1. [MOVE] Mouse to "Integrate" tab
2. [CLICK] Click tab
3. [WAIT 2s] Integration cards load

SCENE 2: YouTube Card (0:30-1:00)
4. [MOVE] Mouse to YouTube integration card
5. [CLICK] Expand card or click for details
6. [SHOW] Best practices list
7. [CLICK] Expand "Step-by-Step Instructions"
8. [SCROLL] Scroll through instructions
9. [WAIT 3s]

SCENE 3: Meta Card (1:15-1:40)
10. [MOVE] Mouse to Meta (Facebook/Instagram) card
11. [CLICK] Expand card
12. [SHOW] Best practices and dimensions
13. [WAIT 2s]

SCENE 4: TikTok Card (1:45-2:10)
14. [MOVE] Mouse to TikTok card
15. [CLICK] Expand card
16. [SHOW] Vertical format recommendations
17. [WAIT 2s]

SCENE 5: Google Arts & Culture Card (2:15-2:40)
18. [MOVE] Mouse to Google Arts & Culture card
19. [CLICK] Expand card
20. [SHOW] Partnership guidelines mention
21. [WAIT 2s]

SCENE 6: Final Overview (2:45-3:15)
22. [SCROLL] Scroll back to top
23. [SHOW] All integration cards visible
24. [HOVER] Final pan across options
```

---

## Video Production Guide

### Recording Equipment & Software

#### Recommended Screen Capture Software

| Software | Platform | Best For | Price |
|----------|----------|----------|-------|
| OBS Studio | Win/Mac/Linux | Free, flexible | Free |
| Camtasia | Win/Mac | Professional editing | $249 |
| ScreenFlow | Mac | Mac-native workflow | $169 |
| Loom | Web-based | Quick recordings | Free/$12.50/mo |

#### Audio Equipment

**Recommended Microphones:**
- Blue Yeti (USB, $129) - Excellent for beginners
- Rode NT-USB Mini ($99) - Compact, quality sound
- Shure MV7 ($249) - Professional-grade

**Recording Environment:**
- Quiet room with minimal echo
- Soft furnishings absorb sound
- Avoid air conditioning noise
- Record during quiet hours

### Recording Settings

```
VIDEO SETTINGS:
Resolution: 1920x1080 (1080p)
Frame rate: 30fps
Format: MP4 (H.264 codec)
Quality: High/VBR

AUDIO SETTINGS:
Sample rate: 48kHz
Bit depth: 16-bit
Channels: Mono (for voice-over)
Format: WAV or high-quality MP3

BROWSER SETTINGS:
Zoom: 100% (standard)
Window size: Maximized
Clear browser history before recording
Use incognito/private mode if needed
```

### Pre-Recording Checklist

```
□ Clean browser - no personal bookmarks visible
□ Close all unnecessary tabs
□ Clear notifications (system and browser)
□ Hide desktop icons if visible
□ Check microphone levels (test recording)
□ Prepare sample project with test data
□ Review script and Scribe instructions
□ Set up screen capture region
□ Disable screen saver and sleep mode
□ Silence phone and other devices
□ Close chat/email applications
□ Verify API keys configured (ElevenLabs, OpenAI)
```

### Recording Best Practices

#### Mouse Movements
- Move deliberately, not too fast
- Pause briefly before clicking (1-2 seconds)
- Hover to highlight elements before clicking
- Avoid unnecessary mouse movements
- Stay within the recording region

#### Pacing
- Allow time for page transitions (2-3 seconds)
- Pause after form submissions
- Let loading indicators complete
- Match voice-over pacing to actions

#### Error Handling
- If you make a mistake, pause and restart that section
- Editing is easier than re-recording everything
- Keep "safety takes" for complex sequences
- Document any issues for the edit phase

---

## Combining Voice-Overs with Screen Captures

### Production Workflow Overview

```
PHASE 1: PREPARATION (Day 1)
├── Review scripts and Scribe instructions
├── Prepare sample project with test data
├── Test all features work correctly
├── Configure recording software
└── Conduct audio test recording

PHASE 2: RECORDING (Days 2-3)
├── Record screen captures silently first
├── Follow Scribe click-by-click instructions
├── Record voice-overs separately
├── Create multiple takes as needed
└── Organize files by video number

PHASE 3: EDITING (Days 4-5)
├── Import screen captures into editor
├── Import voice-over audio tracks
├── Synchronize audio with visuals
├── Add transitions and callouts
├── Export draft versions for review
└── Incorporate feedback and finalize

PHASE 4: DELIVERY
├── Export final videos (MP4, H.264)
├── Create thumbnails for each video
├── Write video descriptions
├── Upload to hosting platform
└── Organize into playlist/series
```

### Method 1: Record Separately, Combine in Post

This is the **recommended approach** for professional results.

#### Step 1: Record Screen Capture

```
1. Open MuseumMind in browser
2. Start screen recording (OBS, Camtasia, etc.)
3. Follow Scribe workflow instructions exactly
4. Move mouse deliberately with clear pauses
5. Allow 2-3 seconds between major actions
6. Stop recording after completing all steps
7. Save as "Video_01_Screen_Raw.mp4"
```

**Tips:**
- Don't worry about timing - you'll adjust in post
- Make extra-long pauses at key moments (easier to trim than extend)
- Record slightly more than needed at beginning/end
- If you make a mistake, pause 3 seconds and repeat the action

#### Step 2: Record Voice-Over

```
1. Open voice-over script
2. Set up microphone and test levels
3. Record audio only (no screen capture)
4. Read naturally at conversational pace
5. Pause between sections for easier editing
6. Save as "Video_01_VO_Raw.wav"
```

**Tips:**
- Record in a quiet room
- Stand or sit with good posture for clear voice
- Take breaks between videos to rest voice
- Read through script once before recording
- Mark timing notes if helpful

#### Step 3: Combine in Video Editor

**In Camtasia, Premiere, or Similar:**

```
1. CREATE NEW PROJECT
   - Set to 1920x1080, 30fps

2. IMPORT ASSETS
   - Import screen capture video
   - Import voice-over audio

3. ROUGH ASSEMBLY
   - Place screen capture on Video Track 1
   - Place voice-over on Audio Track 1
   - Mute original screen capture audio

4. SYNCHRONIZATION
   - Play voice-over to hear first section
   - Find matching screen action
   - Align audio with visual action
   - Use razor tool to cut and adjust timing

5. FINE TUNING
   - Speed up/slow down screen sections as needed
   - Add freeze frames during longer narration
   - Trim dead time from screen capture
   - Ensure actions match verbal descriptions

6. ENHANCEMENTS
   - Add callout boxes for UI elements
   - Include zoom effects for small buttons
   - Add transitions between sections
   - Insert chapter markers
```

### Method 2: Record Simultaneously

For simpler videos or quick turnaround.

```
1. Set up screen capture with microphone recording
2. Open script on second monitor or phone
3. Read while performing actions
4. Pace yourself - go slow
5. Accept minor imperfections
6. Edit only major errors
```

**When to Use:**
- Internal training videos
- Quick demonstrations
- Draft versions for review
- Time-constrained production

### Synchronization Techniques

#### Matching Voice to Action

```
TECHNIQUE 1: VISUAL LANDMARKS
- Note key moments in narration ("click the button")
- Find corresponding button click in screen capture
- Align audio to 0.5 seconds BEFORE the click
- Viewer hears instruction, then sees action

TECHNIQUE 2: SECTION MARKERS
- Divide script into numbered sections
- Add markers at section breaks in screen capture
- Match section starts in audio to video markers
- Adjust timing within each section independently

TECHNIQUE 3: VOICE TIMING NOTES
- Add timestamps to script during VO recording
- Note actual duration of each paragraph
- Match to corresponding screen actions
- Adjust screen pacing to match voice timing
```

#### Handling Timing Mismatches

**Screen is too slow (voice finishes first):**
```
- Speed up screen capture slightly (1.2x-1.5x)
- Cut out unnecessary pauses
- Remove redundant mouse movements
- Skip loading time with jump cuts
```

**Screen is too fast (voice still going):**
```
- Add freeze frame on current screen
- Slow down screen to 0.8x
- Insert additional B-roll or zoom
- Extend transition time
```

### Adding Visual Enhancements

#### Callouts and Highlights

```
BUTTON HIGHLIGHTS
- Use yellow or brand-color circle/box
- Animate in just before mentioning element
- Animate out after click
- Keep visible 1-2 seconds minimum

TEXT CALLOUTS
- Use for feature names mentioned in narration
- Position near but not over the UI element
- Match font to MuseumMind UI or use clean sans-serif
- Fade in/out for professional look

ZOOM EFFECTS
- Zoom 150-200% for small UI elements
- Center zoom on element being discussed
- Hold zoom for duration of explanation
- Smooth zoom transition (0.5-1 second)
```

#### Transitions

```
BETWEEN SECTIONS
- Simple crossfade (0.5 second)
- Or quick fade to black and back

MAJOR TOPIC CHANGES
- Fade to black (1 second)
- Optional title card with section name
- Fade up on new section

WITHIN CONTINUOUS ACTIONS
- Jump cuts are acceptable for trimming
- Match cut on mouse position when possible
```

### Audio Post-Processing

#### Voice-Over Cleanup

```
NOISE REDUCTION
- Apply light noise reduction to remove background hum
- Don't overdo it - can make voice sound unnatural

EQUALIZATION
- Slight boost at 2-4kHz for clarity
- High-pass filter below 80Hz to remove rumble

COMPRESSION
- Light compression (2:1 or 3:1 ratio)
- Evens out volume between loud and soft passages

NORMALIZATION
- Normalize peaks to -3dB
- Ensures consistent volume across videos
```

#### Adding Music (Optional)

```
INTRO/OUTRO MUSIC
- 5-10 seconds for intro
- Fade under voice-over
- Return at full volume for outro
- Use royalty-free music only

BACKGROUND MUSIC
- Very low volume (20-30% of voice level)
- Instrumental only, no lyrics
- Avoid distracting melodies
- Fade out during complex explanations
```

### Export Settings

#### Final Video Export

```
FORMAT: MP4 (H.264)
RESOLUTION: 1920x1080
FRAME RATE: 30fps
BITRATE: 8-12 Mbps (variable)
AUDIO: AAC, 192kbps, 48kHz
```

#### For Different Platforms

```
YOUTUBE/VIMEO
- Use export settings above
- Maximum quality recommended
- YouTube re-encodes automatically

INTERNAL TRAINING (LMS)
- Reduce to 720p for smaller files
- Bitrate: 4-6 Mbps
- Consider adding captions

SOCIAL MEDIA CLIPS
- Create 60-second highlights
- Square (1:1) or vertical (9:16) versions
- Add captions burned into video
```

### Quality Checklist

Before finalizing each video:

```
VISUAL
□ All UI elements clearly visible
□ Text readable at 1080p
□ Mouse movements smooth and deliberate
□ No personal information visible
□ Callouts appear at correct times
□ Transitions are smooth

AUDIO
□ Voice-over clear and audible
□ No background noise or pops
□ Consistent volume throughout
□ Voice matches on-screen actions
□ No audio sync issues

CONTENT
□ All steps from Scribe instructions shown
□ Script accurately describes actions
□ Section titles/chapters correct
□ No factual errors about features

TECHNICAL
□ Correct resolution (1920x1080)
□ Frame rate smooth (30fps)
□ File size reasonable
□ Plays correctly on multiple devices
```

---

## Quick Reference: Scripts & Click Sequences

### Time Estimates by Video

| Video | Script Duration | Screen Capture | Post-Production |
|-------|----------------|----------------|-----------------|
| 1. Project Setup | 4:00 | 15 min | 1 hour |
| 2. Interviews | 5:00 | 20 min | 1.5 hours |
| 3. Documents | 3:40 | 15 min | 1 hour |
| 4. Images | 5:00 | 20 min | 1.5 hours |
| 5. Crawled Content | 3:45 | 15 min | 1 hour |
| 6. Q&A Content | 5:45 | 25 min | 2 hours |
| 7. Avatar Videos | 5:00 | 20 min | 1.5 hours |
| 8. Slideshows | 4:45 | 15 min | 1.5 hours |
| 9. MP4 Videos | 5:45 | 25 min | 2 hours |
| 10. Mobile Apps | 5:50 | 25 min | 2 hours |
| 11. Collections | 5:00 | 20 min | 1.5 hours |
| 12. Distribution | 3:30 | 15 min | 1 hour |
| 13. Integration | 3:50 | 15 min | 1 hour |

**Total Estimated Production Time:** 45-55 hours for complete series

### File Naming Convention

```
Screen Captures:
MM_V01_Screen_Take1.mp4
MM_V01_Screen_Take2.mp4
MM_V02_Screen_Take1.mp4

Voice-Overs:
MM_V01_VO_Take1.wav
MM_V01_VO_Take2.wav
MM_V02_VO_Take1.wav

Final Exports:
MuseumMind_01_ProjectSetup_FINAL.mp4
MuseumMind_02_RecordingInterviews_FINAL.mp4
```

---

## Appendix: Test Data Setup

Before recording, prepare a sample project with the following:

```
PROJECT NAME: "Ancient Egypt Exhibition Demo"
PROJECT TYPE: Exhibition

UPLOADED DOCUMENTS:
- Egyptian_History_Overview.pdf
- Artifact_Catalog.docx
- Conservation_Notes.txt

IMAGES (8-10):
- Canopic_Jar_1.jpg (with Dublin Core metadata)
- Mummy_Mask_1.jpg
- Papyrus_Fragment.jpg
- Scarab_Amulet.jpg
- Ushabti_Figure.jpg
- Wall_Painting_Detail.jpg
- Pottery_Vessel.jpg
- Gold_Jewelry.jpg

Q&A QUESTIONS:
- At least 5 approved questions per tier
- Mix of AI-generated and custom questions

VOICE PROFILES:
- At least one ElevenLabs voice configured
- Ideally one cloned voice for demonstration

INTERVIEW RECORDINGS:
- One sample interview with transcription
- 2-3 minutes duration

EXISTING TEMPLATES:
- One saved slideshow
- One MP4 project with audio
- One mobile app with slides
- One collection with sub-collections
```

This setup ensures all features can be demonstrated without errors during recording.

---

*Document Version: 1.0*
*Last Updated: December 2024*
*For MuseumMind V2*
