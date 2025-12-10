# Prasuti Workplaces - Task Management Application

## Overview
A comprehensive task management application inspired by ClickUp, featuring workspaces, spaces, lists, tasks with multiple views (list, board, calendar), real-time updates via WebSocket, instant messaging chat functionality for team collaboration, and Replit Auth authentication.

## Current Status

### Completed
- ✅ Complete database schema designed (users, workspaces, spaces, folders, lists, tasks, tags, custom fields, comments, dependencies, chat channels, chat messages)
- ✅ Sessions table and auth-ready users table for Replit Auth
- ✅ Full backend API implementation with Express routes
- ✅ WebSocket support for real-time task updates and chat messages
- ✅ Complete frontend pages (Landing, Home, List View, Space View, Chat)
- ✅ React components for task management (task rows, board view, calendar view, detail panel)
- ✅ Chat feature with channels, direct messages, and real-time messaging
- ✅ In-memory storage fallback (MemStorage) for testing without database
- ✅ DatabaseStorage implementation ready for PostgreSQL
- ✅ Replit Auth integration fully configured
- ✅ Client-side auth utilities (useAuth hook, error handling)
- ✅ TypeScript LSP errors resolved with proper optional vs null property handling
- ✅ Unified storage defaults across MemStorage and DatabaseStorage
- ✅ Prasuti Discovery Service integration for centralized configuration management

### Pending
- ⏳ Discovery Service deployment (service returns 503 when not running)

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
- **Chat Channels**: Public, private, and direct message channels within workspaces
- **Chat Messages**: Real-time instant messages within channels

### Backend (server/)
- `db.ts`: Database connection with fallback to MemStorage
- `storage.ts`: IStorage interface, DatabaseStorage (PostgreSQL), and MemStorage (in-memory) implementations
- `routes.ts`: Express API routes and WebSocket setup
- `replitAuth.ts`: Replit Auth configuration (requires DATABASE_URL for session storage)
- `discovery-client.ts`: Prasuti Discovery Service client for service registration and configuration
- `config.ts`: Centralized configuration manager that fetches from Discovery Service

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
5. **Real-time Updates**: WebSocket broadcasting for collaborative editing and chat
6. **Team Chat**: Instant messaging with public, private, and direct message channels
7. **Comments & Discussion**: Threaded comments on tasks
8. **Custom Fields**: Extensible task metadata
9. **Tags**: Categorize tasks across lists
10. **Dependencies**: Task relationship tracking
11. **Subtasks**: Nested task hierarchy

## Storage Implementation Details

### Schema Defaults
Both MemStorage and DatabaseStorage use identical defaults to ensure consistent behavior:
- `color`: `"#7B68EE"` (Medium Purple)
- `isPrivate`, `isFavorite`, `isDirect`: `false`
- `priority`: `"normal"`
- `status`: `"todo"` (tasks) or `"active"` (goals)
- `position`, `timeSpent`, `currentValue`: `0`

### Database Operations
- **DatabaseStorage**: Only includes explicitly provided fields in insert/update operations, allowing database defaults to handle missing fields
- **MemStorage**: Applies schema defaults directly in memory for fields not provided
- **Nullable Fields**: Fields like `description`, `parentTaskId`, `assigneeId` are set to `null` when not provided
- **Timestamp Management**: Database-managed timestamps (`createdAt`, `updatedAt`) are preserved in update operations

## Discovery Service Integration

### Overview
The application integrates with Prasuti Discovery Service for centralized configuration management. This is a service-to-service integration that:

1. **Registers the service** on startup with the discovery service
2. **Fetches configurations** (DATABASE_URL, OPENAI_API_KEY, etc.) from the discovery service
3. **Maintains heartbeat** via WebSocket for health monitoring
4. **Handles graceful shutdown** with deregistration

### Startup Sequence
1. **Step 1**: Initialize Discovery Service and fetch configurations
2. **Step 2**: Initialize Database using configs from Discovery Service
3. **Step 3**: Initialize Storage (DatabaseStorage or MemStorage)
4. **Step 4**: Register API routes and start server

### Fallback Behavior
If the Discovery Service is unavailable:
- The service logs the failure and continues
- Environment variables are used as fallback
- All features remain functional

### Configuration Keys
The following configurations can be managed via Discovery Service:
- `DATABASE_URL` - PostgreSQL connection string
- `OPENAI_API_KEY` - OpenAI API key for Brain AI features
- `SESSION_SECRET` - Session encryption secret
- `ISSUER_URL` - OIDC issuer URL for authentication

### Files
- `server/discovery-client.ts` - Discovery Service client with registration, heartbeat, and config fetching
- `server/config.ts` - Configuration manager that stores and provides configs

## Recent Changes

### 2024-12-10 (Session 5)
- ✅ Integrated Prasuti Discovery Service for centralized configuration management
- ✅ Service registration with health monitoring via WebSocket heartbeats
- ✅ Configuration fetching from discovery service at startup
- ✅ Graceful fallback to environment variables when discovery service is unavailable
- ✅ Updated all modules to use centralized config (db.ts, storage.ts, routes.ts, replitAuth.ts)

### 2024-12-05 (Session 4)
- ✅ Fixed `/api/workspaces/:id/my-tasks` endpoint - now returns enriched task data with assignee, creator, comments, checklistItems, subtasks (was causing Inbox page display issues)
- ✅ Fixed `/api/workspaces/:id/recent-activity` endpoint - now shows all workspace activity instead of only user-assigned tasks
- Note: Future optimization could extract shared task enrichment helper across my-tasks, all-tasks, and recent-activity endpoints

### 2024-11-15 (Session 3)
- ✅ Implemented complete chat feature with database schema, API routes, and UI
- ✅ Added WebSocket support for real-time chat messaging
- ✅ Fixed TypeScript LSP errors in server/storage.ts
- ✅ Resolved optional vs null property handling across both storage backends
- ✅ Unified schema defaults between MemStorage and DatabaseStorage
- ✅ Ensured both storage implementations behave identically for reliable data handling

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
