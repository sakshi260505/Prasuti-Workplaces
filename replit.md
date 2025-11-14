# ClickUp Clone - Task Management Application

## Overview
A comprehensive task management application inspired by ClickUp, featuring workspaces, spaces, lists, tasks with multiple views (list, board, calendar), real-time updates via WebSocket, and Replit Auth authentication.

## Current Status

### Completed
- ✅ Complete database schema designed (users, workspaces, spaces, folders, lists, tasks, tags, custom fields, comments, dependencies)
- ✅ Full backend API implementation with Express routes
- ✅ WebSocket support for real-time task updates
- ✅ Complete frontend pages (Landing, Home, List View, Space View)
- ✅ React components for task management (task rows, board view, calendar view, detail panel)
- ✅ In-memory storage fallback (MemStorage) for testing without database

### In Progress
- 🔄 PostgreSQL database configuration
- 🔄 Replit Auth integration setup

## Database Configuration Issue

### Current Situation
The PostgreSQL database has been provisioned, but the environment variables are not being populated:
- DATABASE_URL exists as a secret but contains an empty value
- All PG* variables (PGHOST, PGUSER, PGPASSWORD, PGDATABASE, PGPORT) are empty

### Temporary Solution
The application is currently running with MemStorage (in-memory storage) as a fallback:
- Server logs show: "⚠️ DATABASE_URL not configured - using in-memory storage fallback"
- Data does NOT persist across server restarts
- All CRUD operations work correctly in memory

### Required Manual Configuration
**To enable persistent storage, you need to:**

1. Open the Secrets tool in the left sidebar
2. Find the DATABASE_URL secret
3. Open the Database tool in the left sidebar
4. Navigate to the "Commands" or "Connection" tab
5. Copy the PostgreSQL connection string (should look like: `postgres://username:password@host:port/database`)
6. Paste it into the DATABASE_URL secret value
7. Restart the "Start application" workflow

## Architecture

### Database Schema
Located in `shared/schema.ts` with the following hierarchy:
- **Workspaces**: Top-level organization
- **Spaces**: Major categories within workspaces
- **Folders**: Optional grouping within spaces
- **Lists**: Collections of tasks
- **Tasks**: Main actionable items with status, priority, due dates, assignees
- **Tags, Custom Fields, Comments, Dependencies**: Additional task metadata

### Backend (server/)
- `db.ts`: Database connection with fallback to MemStorage
- `storage.ts`: IStorage interface, DatabaseStorage (PostgreSQL), and MemStorage (in-memory) implementations
- `routes.ts`: Express API routes and WebSocket setup
- `replitAuth.ts`: Replit Auth configuration (requires DATABASE_URL for session storage)

### Frontend (client/src/)
- `App.tsx`: Main app with authentication routing
- `pages/`: Landing, Home, ListView, SpaceView
- `components/`: Reusable UI components (TaskRow, TaskBoardView, TaskCalendarView, etc.)
- `hooks/useAuth.ts`: Authentication state management

## Features
1. **Workspace Management**: Create and switch between workspaces
2. **Hierarchical Organization**: Spaces → Folders → Lists → Tasks
3. **Task Management**: Full CRUD operations with status, priority, assignments
4. **Multiple Views**: List, Board (Kanban), and Calendar views
5. **Real-time Updates**: WebSocket broadcasting for collaborative editing
6. **Comments & Discussion**: Threaded comments on tasks
7. **Custom Fields**: Extensible task metadata
8. **Tags**: Categorize tasks across lists
9. **Dependencies**: Task relationship tracking
10. **Subtasks**: Nested task hierarchy

## Recent Changes

### 2024-11-14
- Created MemStorage fallback for database-less operation
- Modified server/db.ts to conditionally initialize database
- Updated storage export to switch between DatabaseStorage and MemStorage
- Fixed React QueryClient provider ordering issue in App.tsx
- Application now boots successfully and serves landing page

## User Preferences
- None recorded yet (first session)

## Next Steps
1. Configure DATABASE_URL secret with actual PostgreSQL connection string
2. Run database migrations: `npm run db:push`
3. Set up Replit Auth integration
4. Test complete application flow with authentication
5. Verify WebSocket real-time updates
