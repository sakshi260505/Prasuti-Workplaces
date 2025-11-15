# Prasuti Workplaces Design Guidelines

## Design Approach
**Reference-Based Approach:** Direct inspiration from ClickUp's interface with focus on productivity, information density, and workspace efficiency. This is a utility-first application where functionality drives design decisions.

## Typography System

**Font Family:** Inter or similar modern sans-serif via Google Fonts CDN

**Hierarchy:**
- Page titles: 24px, semibold (600)
- Section headers: 18px, semibold (600)
- Task titles: 14px, medium (500)
- Body text: 14px, regular (400)
- Metadata/labels: 12px, medium (500)
- Helper text: 11px, regular (400)

## Layout System

**Spacing Primitives:** Tailwind units of 1, 2, 3, 4, 6, 8, 12, 16
- Component padding: p-3, p-4, p-6
- Section gaps: gap-2, gap-3, gap-4
- Margins: m-2, m-4, m-8

**Grid Structure:**
- Sidebar: Fixed 240px width (collapsible to 64px icon-only mode)
- Main content: Fluid with max-w-full
- Task cards: Full width in list view, grid-cols-1 md:grid-cols-3 lg:grid-cols-4 in board view
- Three-column layout for main workspace (sidebar + content + details panel when task selected)

## Core Components

### Navigation Sidebar
- Two-tier hierarchy with expandable/collapsible sections
- Space icons (8x8 grid pattern) with names
- Nested folders and lists with indentation (pl-4 for each level)
- Active state: Full-width indicator with subtle background
- Hover states on all clickable items
- "Favorites" pinned section at top
- User profile and workspace switcher at bottom

### Top Bar
- Height: h-14
- Search bar: Prominent, centered, min-w-96
- Quick actions: Task creation button, notifications, user menu (right-aligned)
- Breadcrumb navigation showing current location in hierarchy

### Task Cards (List View)
- Compact rows with hover elevation
- Left: Checkbox (unchecked/checked states)
- Task name with inline editing capability
- Right-aligned metadata: Assignee avatar (32px), due date, priority badge, status dropdown
- Expandable for subtasks (indent pl-8)

### Task Cards (Board View)
- Card-based layout with rounded corners (rounded-lg)
- Drag handles visible on hover
- Status columns with headers showing count
- Card contents: Title, assignee, due date, priority indicator (left border accent)

### Task Detail Panel
- Slides in from right (320px width)
- Sticky header with task name and close button
- Tabbed sections: Overview, Comments, Activity, Attachments
- Rich text editor for descriptions
- Custom fields section with add field button
- Comments thread at bottom

### Calendar View
- Monthly grid with date cells
- Tasks as colored bars spanning dates
- Day names header (abbreviated: Mon, Tue, etc.)
- Mini-month navigator in sidebar
- "Today" button for quick navigation

### Dashboard Widgets
- Card-based layout with shadows (shadow-sm)
- Widget types: Task lists, Charts (donut/bar), Activity feed, Team workload
- Grid: grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 with gap-6
- Widget headers with action menus (three-dot icon)

### Forms & Inputs
- Input fields: h-10 with rounded borders (rounded-md)
- Dropdowns: Custom styled with chevron icons
- Date pickers: Calendar popup overlay
- Tag inputs: Pill-style removable tags
- Priority selectors: Flag icons with text labels
- Status badges: Pill-shaped with icons

### Modal Dialogs
- Centered overlay with backdrop blur
- Max-width: max-w-2xl for forms, max-w-md for confirmations
- Header with title and close (X) button
- Footer with action buttons (right-aligned)

## Interaction Patterns

**Drag & Drop:**
- Visual feedback with opacity reduction and cursor change
- Drop zones highlighted with dashed borders
- Smooth transitions on drop (transition-all duration-200)

**Inline Editing:**
- Click to edit task names, dates, fields directly
- Save on blur or Enter key
- Cancel on Escape key

**Context Menus:**
- Right-click on tasks for quick actions
- Three-dot menu button for mobile/accessibility
- Actions: Edit, Delete, Duplicate, Move, Archive

**Keyboard Shortcuts:**
- Visual indicators in menus (keyboard shortcuts shown right-aligned in lighter text)
- Quick task creation: Cmd/Ctrl + K
- Search: Cmd/Ctrl + /

## Responsive Behavior

**Mobile (< 768px):**
- Sidebar collapses to overlay drawer
- Single-column layouts for all views
- Bottom navigation bar for quick actions
- Full-screen task detail view

**Tablet (768px - 1024px):**
- Sidebar remains visible but narrower
- Board view: 2 columns
- Task detail as overlay

**Desktop (> 1024px):**
- Full three-column layout
- All panels visible simultaneously
- Board view: 4+ columns

## Images

No hero images required - this is a dashboard application. Use:
- Empty state illustrations (centered, max-w-sm) for no tasks/projects
- Avatar placeholders for users without photos
- Icon-only representations for spaces/folders (geometric shapes or single-letter initials in colored circles)
- Onboarding screenshots if tutorial flow is implemented

## Accessibility Standards

- Focus indicators on all interactive elements (ring-2 ring-offset-2)
- ARIA labels for icon-only buttons
- Keyboard navigation for all features
- Screen reader announcements for dynamic updates
- Minimum contrast ratio 4.5:1 for text
- Form labels always visible (not placeholder-only)