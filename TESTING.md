# Prasuti Workplaces - Testing Guide

## Application Status

✅ **Ready to Test!** The application is fully functional and running at http://localhost:5000

## Current Configuration

- **Storage Mode**: In-memory (MemStorage)
  - Data will NOT persist across server restarts
  - Perfect for testing without database setup
- **Session Store**: In-memory
  - Sessions will NOT persist across server restarts
- **Authentication**: Replit Auth (fully configured)
- **Real-time Updates**: WebSocket server active on `/ws`

## Quick Start Testing

### 1. Test Landing Page
✅ Already verified - visit http://localhost:5000 to see the landing page

### 2. Test Authentication
1. Click "Log In" or "Get Started Free" button
2. You'll be redirected to Replit's authentication page
3. After successful login, you'll be redirected back to the app home page

### 3. Test Workspace & Navigation
After logging in, you should see:
- **Home Dashboard** with task statistics
- **Sidebar** with:
  - Home link
  - Inbox link
  - Favorites section
  - Spaces section with "+" button
  - User profile footer with logout

### 4. Create Your First Space
1. Click the "+" button next to "Spaces" in the sidebar
2. Enter a space name (e.g., "Product Development")
3. Choose a color
4. Click "Create Space"
5. The space should appear in the sidebar

### 5. Create a List
1. Hover over your newly created space
2. Click the "+" button to add a list
3. Enter a list name (e.g., "Sprint Tasks")
4. Click "Create List"
5. The list should appear under the space

### 6. Create Tasks
1. Click on the list you just created
2. You'll see the List View with three view options: List, Board, Calendar
3. Click the "+" button in the top bar to create a task
4. Enter task details:
   - Name (required)
   - Description
   - Status (To Do, In Progress, Done)
   - Priority (Low, Medium, High, Urgent)
   - Due date
   - Assignee
5. Click "Create Task"
6. The task should appear in the list

### 7. Test Multiple Views
Switch between different task views using the tabs:
- **List View**: Traditional list with checkboxes
- **Board View**: Kanban board with columns for each status
- **Calendar View**: Calendar showing tasks by due date

### 8. Test Task Management
- Click on a task to open the detail panel
- Edit task properties
- Add comments
- Mark tasks as complete
- Delete tasks

### 9. Test Real-time Updates (Advanced)
1. Open the same list in two browser tabs
2. Create or update a task in one tab
3. The changes should appear immediately in the other tab via WebSocket

## Features to Test

### ✅ Implemented & Ready
- [x] User authentication (Replit Auth)
- [x] Workspace creation and management
- [x] Space creation with custom colors
- [x] Folder creation within spaces
- [x] List creation
- [x] Task CRUD operations
- [x] Three task views (List, Board, Calendar)
- [x] Task detail panel
- [x] Task comments
- [x] Task status and priority
- [x] Task due dates
- [x] Task assignments
- [x] Subtasks
- [x] Real-time WebSocket updates
- [x] Tags
- [x] Custom fields

### 📝 Placeholder Features (Empty for now)
- Recent Activity feed (returns empty array)

## Enabling Persistent Storage (Optional)

If you want data to persist across server restarts:

1. **Create PostgreSQL Database**
   - Open the Database tool in Replit's left sidebar
   - Create a new PostgreSQL database
   - This will automatically set the `DATABASE_URL` environment variable

2. **Run Database Migrations**
   ```bash
   npm run db:push
   ```

3. **Restart the Server**
   - Stop the "Start application" workflow
   - Start it again
   - The server will detect DATABASE_URL and automatically switch to DatabaseStorage
   - You'll see "✅ Using PostgreSQL session store" in the logs

## Known Issues

### Harmless Warnings

1. **Vite HMR WebSocket Warning**
   ```
   Failed to construct 'WebSocket': The URL 'wss://localhost:undefined/' is invalid
   ```
   - This is a Vite development warning, NOT an application error
   - Does not affect functionality
   - The application's WebSocket server works correctly on `/ws`

2. **PostCSS Warning**
   ```
   A PostCSS plugin did not pass the `from` option
   ```
   - Cosmetic warning from build tools
   - Does not affect functionality

## Testing Checklist

Use this checklist to verify all features:

- [ ] Landing page loads correctly
- [ ] Login/logout works
- [ ] Home dashboard shows correct stats
- [ ] Can create a workspace
- [ ] Can create a space
- [ ] Can create a folder within a space
- [ ] Can create a list
- [ ] Can create a task
- [ ] Can view tasks in List view
- [ ] Can view tasks in Board view
- [ ] Can view tasks in Calendar view
- [ ] Can edit task details
- [ ] Can add comments to tasks
- [ ] Can mark tasks as complete
- [ ] Can delete tasks
- [ ] Sidebar navigation works
- [ ] Real-time updates work (test with two tabs)

## Application Architecture

### Frontend Structure
```
client/src/
├── pages/
│   ├── landing.tsx          # Public landing page
│   ├── home.tsx             # Dashboard with task stats
│   ├── list-view.tsx        # List page with 3 views
│   ├── space-view.tsx       # Space overview
│   └── not-found.tsx        # 404 page
├── components/
│   ├── app-sidebar.tsx      # Main navigation sidebar
│   ├── create-*-dialog.tsx  # Creation dialogs
│   ├── task-*.tsx           # Task view components
│   ├── top-bar.tsx          # Page header
│   └── ui/                  # Shadcn UI components
└── hooks/
    └── useAuth.ts           # Authentication hook
```

### Backend Structure
```
server/
├── index.ts                 # Server entry point
├── routes.ts                # API routes + WebSocket
├── replitAuth.ts            # Replit Auth configuration
├── storage.ts               # Storage interface + implementations
└── db.ts                    # Database connection
```

### Database Schema
```
shared/schema.ts
├── users                    # User accounts
├── sessions                 # Auth sessions
├── workspaces               # Top-level containers
├── workspace_members        # Workspace membership
├── spaces                   # Major categories
├── folders                  # Optional grouping
├── lists                    # Task collections
├── tasks                    # Main items
├── tags                     # Task labels
├── custom_fields            # Extended metadata
├── custom_field_values      # Field data
├── comments                 # Task discussion
└── task_dependencies        # Task relationships
```

## Next Steps

1. **Test the application** using the checklist above
2. **Report any bugs** you find
3. **Optional**: Enable PostgreSQL for persistent storage
4. **Optional**: Deploy to production using Replit's publish feature

## Need Help?

- Check the server logs in the "Start application" workflow
- Check the browser console for frontend errors
- Review `replit.md` for project documentation
