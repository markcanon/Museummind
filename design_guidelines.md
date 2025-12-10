# MuseumMind V2: Design Guidelines

## Design Approach

**Selected Approach:** Design System (shadcn/ui Foundation)

**Justification:** MuseumMind V2 is a utility-focused, information-dense enterprise application requiring consistency, efficiency, and scalability across multiple user roles and interfaces. The shadcn/ui component library provides a solid foundation that we'll extend with custom museum-appropriate styling.

**Key Design Principles:**
1. **Clarity over decoration** - Information hierarchy guides all decisions
2. **Progressive disclosure** - Complex features revealed when needed
3. **Museum sophistication** - Refined aesthetic befitting cultural institutions
4. **Multi-context flexibility** - Admin tools feel professional; public displays feel engaging

---

## Typography

**Font Families:**
- **Headings:** Inter (500, 600, 700) - Clean, modern, highly legible
- **Body:** Inter (400, 500) - Optimal for data-dense interfaces
- **Monospace:** JetBrains Mono (400) - For code snippets, API keys

**Type Scale (Tailwind classes):**
- Page titles: `text-3xl font-semibold` (admin) / `text-5xl font-bold` (public hero)
- Section headers: `text-2xl font-semibold`
- Card titles: `text-lg font-medium`
- Body text: `text-base`
- Captions/metadata: `text-sm text-muted-foreground`
- Fine print: `text-xs`

**Line Height:**
- Headings: `leading-tight`
- Body: `leading-relaxed`
- Dense data tables: `leading-normal`

---

## Layout System

**Spacing Primitives:** Use Tailwind units of **2, 4, 6, 8, 12, 16** exclusively

- Component padding: `p-4` or `p-6`
- Section spacing: `space-y-8` or `space-y-12`
- Card gaps: `gap-6`
- Form field spacing: `space-y-4`
- Tight inline elements: `gap-2`

**Container Widths:**
- Admin dashboards: `max-w-7xl mx-auto px-6`
- Forms/wizards: `max-w-3xl mx-auto px-6`
- Public content: `max-w-6xl mx-auto`
- Full-width data tables: `w-full` with inner padding

**Grid Patterns:**
- Stat cards: `grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6`
- Feature cards: `grid-cols-1 md:grid-cols-2 gap-8`
- Project gallery: `grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6`

---

## Component Library

### Navigation
**Admin Header:**
- Fixed top bar: Logo left, museum name, navigation center, user menu right
- Height: `h-16` with `border-b`
- Sticky navigation for long pages
- Breadcrumbs below header for deep pages

**Sidebar (Dashboard):**
- Width: `w-64` collapsible to `w-16` (icons only)
- Navigation groups with headings
- Active state: subtle left border accent + background

### Forms
**Input Fields:**
- Use shadcn/ui Form components consistently
- Labels: `text-sm font-medium` above inputs
- Required indicators: red asterisk
- Helper text: `text-xs text-muted-foreground` below input
- Error states: red border + error message below
- Success states: green checkmark icon right

**File Uploads:**
- Drag-and-drop zone with dashed border
- Large drop area: `min-h-48` with centered icon and text
- Upload queue shows progress bars, file names, sizes
- Individual file cards: `p-4 border rounded-lg` with actions

**Buttons:**
- Primary: filled background (brand color will be defined later)
- Secondary: outline style
- Ghost: subtle hover only
- Sizes: `h-10` (default), `h-12` (large), `h-8` (small)
- Icon buttons: square with icon centered

### Data Displays
**Tables:**
- Zebra striping: subtle alternating row backgrounds
- Sticky headers for long tables
- Row hover: very subtle background change
- Actions column: right-aligned with icon buttons
- Pagination: centered below table

**Cards:**
- Standard: `rounded-lg border bg-card p-6`
- Stat cards: Large number `text-3xl font-bold`, label below `text-sm`
- Project cards: Image top (if available), title, metadata, status badge, actions

**Status Badges:**
- Pill shape: `rounded-full px-3 py-1 text-xs font-medium`
- Draft: neutral gray
- Processing: amber
- Ready: green
- Failed: red

### Modals & Overlays
**Dialogs:**
- Max width: `max-w-2xl` for most, `max-w-4xl` for complex
- Header: title + close button
- Content: `p-6` with proper spacing
- Footer: actions right-aligned with Cancel left

**Wizards (5-Step Project Creation):**
- Progress indicator: horizontal stepper at top
- Step numbers in circles, connected by lines
- Active step highlighted, completed steps with checkmark
- Content area: centered with generous padding
- Action buttons: Back (left), Save Draft (center-right), Continue (right)

### Analytics & Charts
- Use recharts library for consistency
- Bar charts for comparisons
- Line charts for trends over time
- Donut charts for proportions
- Minimal gridlines, clear axis labels
- Tooltips on hover with detailed data

---

## Public-Facing Pages (Slideshow/PWA)

**Hero Section:**
- Full-width hero image: high-quality artwork imagery
- Overlay: dark gradient from bottom
- Title: `text-5xl font-bold` white text
- Subtitle/description: `text-xl` white text
- CTA button: prominent, blurred background for contrast
- Height: `min-h-[70vh]` on desktop, `min-h-[50vh]` mobile

**Q&A Interface:**
- Clean, focused design with search/input prominent
- Question display: large, readable text
- Answer cards: `rounded-lg bg-card p-8` with generous line-height
- Source citations: small, subtle at bottom of answer
- Follow-up questions: button grid below answer

**Avatar Integration:**
- Video player: standard aspect ratio (16:9 or 1:1)
- Controls: minimal overlay, auto-hide
- Thumbnail grid: `grid-cols-2 md:grid-cols-3 lg:grid-cols-4` with artwork images

---

## Images

**Critical Image Placements:**

1. **Admin Dashboard:** No hero image needed - focus on data and actions
2. **Project Creation Wizard:** Optional hero upload in Step 1
3. **Public Slideshow Hero:** REQUIRED - High-quality museum artwork (1200x600px minimum)
4. **PWA Mobile App:** Hero image (900x1600px portrait for mobile)
5. **Avatar Templates:** Background imagery of gallery spaces or artwork details
6. **Project Cards:** Thumbnail images (300x200px) for visual identification
7. **Analytics Reports:** No decorative images - focus on charts and data

**Image Treatment:**
- Subtle overlay gradients for text readability
- Consistent aspect ratios within each context
- Lazy loading for performance
- WebP format with fallbacks

---

## Animation Strategy

**Use sparingly - only for:**
- Loading states: Subtle spinner or skeleton screens
- Wizard step transitions: Smooth fade between steps
- Success confirmations: Brief checkmark animation
- Dropdown menus: Quick fade-in
- Modal entry/exit: Scale and fade

**Avoid:**
- Scroll-triggered animations (distracting in admin tools)
- Auto-playing videos/carousels
- Continuous animations
- Parallax effects

---

## Accessibility

- Minimum contrast ratio: 4.5:1 for text
- Focus indicators: visible ring on all interactive elements
- Keyboard navigation: logical tab order throughout
- Screen reader support: proper ARIA labels on all controls
- Form validation: clear, immediate feedback
- Error messages: descriptive and actionable