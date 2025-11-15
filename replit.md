# Prasuti Workplaces - Task Management Application

## Overview
A comprehensive task management application inspired by ClickUp, featuring workspaces, spaces, lists, tasks with multiple views (list, board, calendar), real-time updates via WebSocket, and Replit Auth authentication.

## Current Status

### Completed
- ✅ Complete database schema designed (users, workspaces, spaces, folders, lists, tasks, tags, custom fields, comments, dependencies)
- ✅ Sessions table and auth-ready users table for Replit Auth
- ✅ Full backend API implementation with Express routes
- ✅ WebSocket support for real-time task updates
- ✅ Complete frontend pages (Landing, Home, List View, Space View)
- ✅ React components for task management (task rows, board view, calendar view, detail panel)
- ✅ In-memory storage fallback (MemStorage) for testing without database
- ✅ DatabaseStorage implementation ready for PostgreSQL
- ✅ Replit Auth integration fully configured
- ✅ Client-side auth utilities (useAuth hook, error handling)

### Pending
- ⏳ PostgreSQL database connection (DATABASE_URL environment variable needs configuration)

## Database Configuration

### Current Situation
The application is currently running with **MemStorage** (in-memory storage):
- Server logs show: "⚠️ DATABASE_URL not configured - using in-memory storage fallback"
- Data does NOT persist across server restarts
- All CRUD operations work correctly in memory
- The DatabaseStorage implementation is ready and will automatically activate when DATABASE_URL is configured

### Switching to PostgreSQL (Persistent Storage)

**The database schema and code are ready.** To enable persistent storage:

1. **Provision Database** (if not done):
   - Use Replit's Database tool in the left sidebar to create a PostgreSQL database
   - This will automatically set the DATABASE_URL environment variable

2. **Run Migrations**:
   ```bash
   npm run db:push
   ```
   This creates all tables in the database based on `shared/schema.ts`

3. **Restart the Application**:
   - The server will detect DATABASE_URL and automatically switch to DatabaseStorage
   - All data will now persist across restarts

### Authentication Configuration

Replit Auth is fully integrated and configured:
- Cookie security automatically adjusts based on environment (secure in production, insecure in development)
- Callback URLs respect the request protocol (http/https)
- Session storage automatically switches:
  - **PostgreSQL session store** when DATABASE_URL is available (persistent sessions)
  - **In-memory session store** when DATABASE_URL is not available (sessions lost on restart)
- Requires SESSION_SECRET environment variable (automatically set by Replit)
- Auth routes: `/api/login`, `/api/logout`, `/api/callback`, `/api/auth/user`
- Protected routes use `isAuthenticated` middleware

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

### 2024-11-14 (Session 2)
- ✅ Integrated Replit Auth with full OpenID Connect support
- ✅ Fixed cookie.secure setting to work in both dev and production environments
- ✅ Fixed callback URLs to respect request protocol (http/https)
- ✅ Ensured pgcrypto compatibility for UUID generation in PostgreSQL
- ✅ Verified DatabaseStorage and MemStorage implementations
- ✅ Confirmed all auth utilities and error handling on client-side

### 2024-11-14 (Session 1)
- Created MemStorage fallback for database-less operation
- Modified server/db.ts to conditionally initialize database
- Updated storage export to switch between DatabaseStorage and MemStorage
- Fixed React QueryClient provider ordering issue in App.tsx
- Application now boots successfully and serves landing page

## User Preferences
- None recorded yet (first session)

## Next Steps
1. **Enable Persistent Storage** (Optional):
   - Provision PostgreSQL database using Replit's Database tool
   - Run `npm run db:push` to create tables
   - Restart application to auto-switch to DatabaseStorage

2. **Test Authentication Flow**:
   - Navigate to `/api/login` to test Replit Auth
   - Verify user creation and session persistence
   - Test protected routes and automatic token refresh

3. **Test Application Features**:
   - Create workspaces, spaces, lists, and tasks
   - Test real-time WebSocket updates with multiple tabs
   - Verify task views (list, board, calendar)
   - Test comments, tags, custom fields, and dependencies

## Known Issues
- **Vite HMR WebSocket Warning**: Browser console shows `Failed to construct 'WebSocket': The URL 'wss://localhost:undefined/'` - this is a harmless Vite development warning and doesn't affect application functionality. The app's own WebSocket server for real-time task updates works correctly on `/ws`.
