import type { Express, Request } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { formatDistanceToNow } from "date-fns";
import OpenAI from "openai";
import { getOpenAIApiKey } from "./config";

function getOpenAIClient(): OpenAI | null {
  const apiKey = getOpenAIApiKey();
  if (apiKey) {
    return new OpenAI({ apiKey });
  }
  return null;
}
import {
  insertWorkspaceSchema,
  insertSpaceSchema,
  insertFolderSchema,
  insertListSchema,
  insertTaskSchema,
  updateTaskSchema,
  insertTagSchema,
  insertCustomFieldSchema,
  insertCustomFieldValueSchema,
  insertCommentSchema,
  insertChecklistItemSchema,
  updateChecklistItemSchema,
  insertChatChannelSchema,
  insertChatMessageSchema,
  insertBrainConversationSchema,
  insertBrainMessageSchema,
  insertGoalSchema,
  insertWorkflowSchema,
  updateWorkflowSchema,
  insertWorkflowTaskSchema,
  updateWorkflowTaskSchema,
  insertScheduledWorkflowSchema,
  updateScheduledWorkflowSchema,
} from "@shared/schema";

interface AuthRequest extends Request {
  user?: {
    claims?: {
      sub: string;
      email?: string;
    };
  };
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Profile routes
  app.patch('/api/profile', isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const { firstName, lastName } = req.body;
      
      if (!firstName && !lastName) {
        return res.status(400).json({ message: "At least one field (firstName or lastName) is required" });
      }

      const updateData: { firstName?: string; lastName?: string } = {};
      if (firstName !== undefined && firstName.trim() !== "") updateData.firstName = firstName.trim();
      if (lastName !== undefined && lastName.trim() !== "") updateData.lastName = lastName.trim();

      if (Object.keys(updateData).length === 0) {
        return res.status(400).json({ message: "At least one non-empty field is required" });
      }

      const user = await storage.updateUser(userId, updateData);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json(user);
    } catch (error) {
      console.error("Error updating profile:", error);
      res.status(500).json({ message: "Failed to update profile" });
    }
  });

  // Workspace routes
  app.post("/api/workspaces", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const data = insertWorkspaceSchema.parse(req.body);
      const workspace = await storage.createWorkspace(data, userId);
      res.json(workspace);
    } catch (error: any) {
      console.error("Error creating workspace:", error);
      if (error.name === 'ZodError') {
        res.status(400).json({ message: error.message || "Validation failed" });
      } else {
        res.status(500).json({ message: error.message || "Failed to create workspace" });
      }
    }
  });

  app.get("/api/workspaces/current", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      let workspace = await storage.getCurrentWorkspace(userId);

      // Bug #9 fix: Create default workspace with proper error differentiation
      if (!workspace) {
        try {
          workspace = await storage.createWorkspace({ name: "My Workspace" }, userId);
        } catch (createError) {
          console.error("Error creating default workspace:", createError);
          return res.status(500).json({ message: "Failed to create default workspace" });
        }
      }

      res.json(workspace);
    } catch (error) {
      console.error("Error fetching current workspace:", error);
      res.status(500).json({ message: "Failed to fetch workspace" });
    }
  });

  app.get("/api/workspaces/:id", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const workspace = await storage.getWorkspace(req.params.id);
      if (!workspace) {
        return res.status(404).json({ message: "Workspace not found" });
      }

      const members = await storage.getWorkspaceMembers(req.params.id);
      const isMember = members.some(m => m.userId === userId);
      if (!isMember) {
        return res.status(403).json({ message: "Access denied - not a workspace member" });
      }

      res.json(workspace);
    } catch (error) {
      console.error("Error fetching workspace:", error);
      res.status(500).json({ message: "Failed to fetch workspace" });
    }
  });

  app.patch("/api/workspaces/:id", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const workspaceId = req.params.id;
      const { name } = req.body;

      if (!name || !name.trim()) {
        return res.status(400).json({ message: "Workspace name is required" });
      }

      const workspace = await storage.getWorkspace(workspaceId);
      if (!workspace) {
        return res.status(404).json({ message: "Workspace not found" });
      }

      const workspaceMembers = await storage.getWorkspaceMembers(workspaceId);
      const member = workspaceMembers.find(m => m.userId === userId);
      if (!member || (member.role !== 'owner' && member.role !== 'admin')) {
        return res.status(403).json({ message: "Only owners and admins can update workspace settings" });
      }

      const updated = await storage.updateWorkspace(workspaceId, { name: name.trim() });
      res.json(updated);
    } catch (error: any) {
      console.error("Error updating workspace:", error);
      res.status(500).json({ message: error.message || "Failed to update workspace" });
    }
  });

  app.get("/api/workspaces/:id/members", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const workspaceId = req.params.id;
      const workspace = await storage.getWorkspace(workspaceId);
      if (!workspace) {
        return res.status(404).json({ message: "Workspace not found" });
      }

      const members = await storage.getWorkspaceMembers(workspaceId);
      
      const isMember = members.some(m => m.userId === userId);
      if (!isMember) {
        return res.status(403).json({ message: "Access denied - not a workspace member" });
      }
      
      const userIds = members.map(m => m.userId);
      const usersMap = await storage.getUsersByIds(userIds);
      
      const membersWithUsers = members
        .map(member => ({ ...member, user: usersMap.get(member.userId) }))
        .filter(m => m.user !== undefined);

      res.json(membersWithUsers);
    } catch (error) {
      console.error("Error fetching workspace members:", error);
      res.status(500).json({ message: "Failed to fetch workspace members" });
    }
  });

  app.post("/api/workspaces/:id/members", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const actorId = req.user?.claims?.sub;
      if (!actorId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const workspaceId = req.params.id;
      const { userId } = req.body;
      
      if (!userId) {
        return res.status(400).json({ message: "userId is required" });
      }

      const workspace = await storage.getWorkspace(workspaceId);
      if (!workspace) {
        return res.status(404).json({ message: "Workspace not found" });
      }

      const members = await storage.getWorkspaceMembers(workspaceId);
      const actorMember = members.find(m => m.userId === actorId);
      if (!actorMember || (actorMember.role !== 'owner' && actorMember.role !== 'admin')) {
        return res.status(403).json({ message: "Only owners and admins can add members" });
      }

      const existingMember = members.find(m => m.userId === userId);
      if (existingMember) {
        return res.status(400).json({ message: "User is already a member of this workspace" });
      }

      const sanitizedRole = "member";

      const member = await storage.addWorkspaceMember(workspaceId, userId, sanitizedRole);
      res.json(member);
    } catch (error: any) {
      console.error("Error adding workspace member:", error);
      if (error.name === 'ZodError') {
        res.status(400).json({ message: error.message || "Validation failed" });
      } else {
        res.status(500).json({ message: error.message || "Failed to add member" });
      }
    }
  });

  app.delete("/api/workspaces/:id/members/:memberId", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const actorId = req.user?.claims?.sub;
      if (!actorId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const { id: workspaceId, memberId } = req.params;

      const workspace = await storage.getWorkspace(workspaceId);
      if (!workspace) {
        return res.status(404).json({ message: "Workspace not found" });
      }

      const members = await storage.getWorkspaceMembers(workspaceId);
      const actorMember = members.find(m => m.userId === actorId);
      if (!actorMember || (actorMember.role !== 'owner' && actorMember.role !== 'admin')) {
        return res.status(403).json({ message: "Only owners and admins can remove members" });
      }

      const targetMember = members.find(m => m.id === memberId);
      if (!targetMember) {
        return res.status(404).json({ message: "Member not found" });
      }

      if (targetMember.role === 'owner') {
        return res.status(400).json({ message: "Cannot remove the workspace owner" });
      }

      // Bug #17 fix: Correct admin count logic - count admins separately from owners
      const adminCount = members.filter(m => m.role === 'admin').length;
      const ownerCount = members.filter(m => m.role === 'owner').length;
      if (targetMember.role === 'admin' && adminCount <= 1 && ownerCount === 0) {
        return res.status(400).json({ message: "Cannot remove the last admin when there is no owner" });
      }

      await storage.removeWorkspaceMember(workspaceId, memberId);
      res.status(204).send();
    } catch (error: any) {
      console.error("Error removing workspace member:", error);
      if (error.name === 'ZodError') {
        res.status(400).json({ message: error.message || "Validation failed" });
      } else {
        res.status(500).json({ message: error.message || "Failed to remove member" });
      }
    }
  });

  app.get("/api/workspaces/:id/spaces", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      // Verify workspace exists
      const workspace = await storage.getWorkspace(req.params.id);
      if (!workspace) {
        return res.status(404).json({ message: "Workspace not found" });
      }

      // Verify user is a member of the workspace
      const workspaceMembers = await storage.getWorkspaceMembers(req.params.id);
      const isMember = workspaceMembers.some(m => m.userId === userId);
      if (!isMember) {
        return res.status(403).json({ message: "Access denied - not a workspace member" });
      }

      const spaces = await storage.getWorkspaceSpaces(req.params.id);

      const spacesWithDetails = await Promise.all(
        spaces.map(async (space) => {
          const [folders, spaceLists] = await Promise.all([
            storage.getSpaceFolders(space.id),
            storage.getSpaceLists(space.id),
          ]);

          const foldersWithLists = await Promise.all(
            folders.map(async (folder) => {
              const lists = await storage.getFolderLists(folder.id);
              return { ...folder, lists };
            })
          );

          return {
            ...space,
            folders: foldersWithLists,
            lists: spaceLists.filter((l) => !l.folderId),
          };
        })
      );

      res.json(spacesWithDetails);
    } catch (error) {
      console.error("Error fetching spaces:", error);
      res.status(500).json({ message: "Failed to fetch spaces" });
    }
  });

  app.get("/api/workspaces/:id/my-tasks", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      // Verify workspace exists
      const workspace = await storage.getWorkspace(req.params.id);
      if (!workspace) {
        return res.status(404).json({ message: "Workspace not found" });
      }

      // Verify user is a member of the workspace
      const workspaceMembers = await storage.getWorkspaceMembers(req.params.id);
      const isMember = workspaceMembers.some(m => m.userId === userId);
      if (!isMember) {
        return res.status(403).json({ message: "Access denied - not a workspace member" });
      }

      const tasks = await storage.getUserTasks(userId, req.params.id);
      
      // Enrich tasks with assignee, creator, comments, etc. (same as all-tasks endpoint)
      const enrichedTasks = await Promise.all(
        tasks.map(async (task) => {
          const [assignee, creator, taskComments, checklistItems, subtasks] = await Promise.all([
            task.assigneeId ? storage.getUser(task.assigneeId) : null,
            storage.getUser(task.creatorId),
            storage.getTaskComments(task.id),
            storage.getTaskChecklistItems(task.id),
            storage.getTaskSubtasks(task.id),
          ]);

          const commentsWithUsers = await Promise.all(
            taskComments.map(async (comment) => {
              const user = await storage.getUser(comment.userId);
              return { ...comment, user };
            })
          );

          // Get list and space names for context
          const list = await storage.getList(task.listId);
          let spaceName = "";
          if (list?.spaceId) {
            const space = await storage.getSpace(list.spaceId);
            spaceName = space?.name || "";
          }

          return {
            ...task,
            assignee,
            creator,
            comments: commentsWithUsers,
            checklistItems,
            subtasks,
            listName: list?.name || "",
            spaceName,
          };
        })
      );

      res.json(enrichedTasks);
    } catch (error) {
      console.error("Error fetching user tasks:", error);
      res.status(500).json({ message: "Failed to fetch tasks" });
    }
  });

  app.get("/api/workspaces/:id/all-tasks", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const workspaceId = req.params.id;

      // Verify workspace exists
      const workspace = await storage.getWorkspace(workspaceId);
      if (!workspace) {
        return res.status(404).json({ message: "Workspace not found" });
      }

      // Verify user is a member of the workspace
      const workspaceMembers = await storage.getWorkspaceMembers(workspaceId);
      const isMember = workspaceMembers.some(m => m.userId === userId);
      if (!isMember) {
        return res.status(403).json({ message: "Access denied - not a workspace member" });
      }

      const spaces = await storage.getWorkspaceSpaces(workspaceId);
      const allTasks: any[] = [];

      for (const space of spaces) {
        const spaceLists = await storage.getSpaceLists(space.id);
        const folders = await storage.getSpaceFolders(space.id);
        
        // Collect folder lists in a separate array to avoid mutation
        const folderLists: typeof spaceLists = [];
        for (const folder of folders) {
          const lists = await storage.getFolderLists(folder.id);
          folderLists.push(...lists);
        }

        // Combine into a new array without mutating the original
        const allLists = [...spaceLists, ...folderLists];

        for (const list of allLists) {
          const tasks = await storage.getListTasks(list.id);
          
          for (const task of tasks) {
            const [assignee, creator, taskComments, checklistItems, subtasks] = await Promise.all([
              task.assigneeId ? storage.getUser(task.assigneeId) : null,
              storage.getUser(task.creatorId),
              storage.getTaskComments(task.id),
              storage.getTaskChecklistItems(task.id),
              storage.getTaskSubtasks(task.id),
            ]);

            const commentsWithUsers = await Promise.all(
              taskComments.map(async (comment) => {
                const user = await storage.getUser(comment.userId);
                return { ...comment, user };
              })
            );

            allTasks.push({
              ...task,
              assignee,
              creator,
              comments: commentsWithUsers,
              checklistItems,
              subtasks,
              listName: list.name,
              spaceName: space.name,
            });
          }
        }
      }

      res.json(allTasks);
    } catch (error) {
      console.error("Error fetching all workspace tasks:", error);
      res.status(500).json({ message: "Failed to fetch tasks" });
    }
  });

  app.get("/api/workspaces/:id/recent-activity", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const workspaceId = req.params.id;

      // Verify workspace exists and user is a member
      const workspace = await storage.getWorkspace(workspaceId);
      if (!workspace) {
        return res.status(404).json({ message: "Workspace not found" });
      }

      const workspaceMembers = await storage.getWorkspaceMembers(workspaceId);
      const isMember = workspaceMembers.some(m => m.userId === userId);
      if (!isMember) {
        return res.status(403).json({ message: "Access denied - not a workspace member" });
      }

      // Get ALL workspace tasks (not just user's tasks) for activity feed
      const spaces = await storage.getWorkspaceSpaces(workspaceId);
      const allTasks: any[] = [];

      for (const space of spaces) {
        const spaceLists = await storage.getSpaceLists(space.id);
        const folders = await storage.getSpaceFolders(space.id);
        
        const folderLists: typeof spaceLists = [];
        for (const folder of folders) {
          const lists = await storage.getFolderLists(folder.id);
          folderLists.push(...lists);
        }

        const allLists = [...spaceLists, ...folderLists];

        for (const list of allLists) {
          const tasks = await storage.getListTasks(list.id);
          allTasks.push(...tasks);
        }
      }
      
      // Generate activity from ALL tasks (sorted by creation/update time)
      const activities = await Promise.all(
        allTasks
          .sort((a, b) => {
            const timeA = a.updatedAt ? new Date(a.updatedAt).getTime() : (a.createdAt ? new Date(a.createdAt).getTime() : 0);
            const timeB = b.updatedAt ? new Date(b.updatedAt).getTime() : (b.createdAt ? new Date(b.createdAt).getTime() : 0);
            return timeB - timeA; // Most recent first
          })
          .slice(0, 10)
          .map(async (task) => {
            const creator = await storage.getUser(task.creatorId);
            const isRecent = task.updatedAt && task.createdAt && new Date(task.updatedAt).getTime() !== new Date(task.createdAt).getTime();
            const timestamp = task.updatedAt || task.createdAt;
            
            return {
              id: task.id,
              description: isRecent 
                ? `${creator?.firstName || creator?.email || 'Someone'} updated "${task.name}"`
                : `${creator?.firstName || creator?.email || 'Someone'} created "${task.name}"`,
              time: timestamp ? formatDistanceToNow(new Date(timestamp)) + ' ago' : 'recently',
              taskId: task.id,
              userId: task.creatorId,
              createdAt: timestamp,
            };
          })
      );

      res.json(activities);
    } catch (error) {
      console.error("Error fetching recent activity:", error);
      res.status(500).json({ message: "Failed to fetch recent activity" });
    }
  });

  // Space routes
  app.post("/api/spaces", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const data = insertSpaceSchema.parse(req.body);
      
      // Verify user is a member of the workspace
      const workspaceMembers = await storage.getWorkspaceMembers(data.workspaceId);
      const isMember = workspaceMembers.some(m => m.userId === userId);
      if (!isMember) {
        return res.status(403).json({ message: "Access denied - not a workspace member" });
      }

      const space = await storage.createSpace(data);
      res.json(space);
    } catch (error: any) {
      console.error("Error creating space:", error);
      if (error.name === 'ZodError') {
        res.status(400).json({ message: error.message || "Validation failed" });
      } else {
        res.status(500).json({ message: error.message || "Failed to create space" });
      }
    }
  });

  app.get("/api/spaces/:id", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const space = await storage.getSpace(req.params.id);
      if (!space) {
        return res.status(404).json({ message: "Space not found" });
      }

      // Verify user is a member of the workspace
      const workspaceMembers = await storage.getWorkspaceMembers(space.workspaceId);
      const isMember = workspaceMembers.some(m => m.userId === userId);
      if (!isMember) {
        return res.status(403).json({ message: "Access denied - not a workspace member" });
      }

      const folders = await storage.getSpaceFolders(space.id);
      const spaceLists = await storage.getSpaceLists(space.id);

      const foldersWithLists = await Promise.all(
        folders.map(async (folder) => {
          const lists = await storage.getFolderLists(folder.id);
          return { ...folder, lists };
        })
      );

      res.json({
        ...space,
        folders: foldersWithLists,
        lists: spaceLists.filter((l) => !l.folderId),
      });
    } catch (error) {
      console.error("Error fetching space:", error);
      res.status(500).json({ message: "Failed to fetch space" });
    }
  });

  app.patch("/api/spaces/:id", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const space = await storage.getSpace(req.params.id);
      if (!space) {
        return res.status(404).json({ message: "Space not found" });
      }

      // Verify user is a member of the workspace
      const workspaceMembers = await storage.getWorkspaceMembers(space.workspaceId);
      const isMember = workspaceMembers.some(m => m.userId === userId);
      if (!isMember) {
        return res.status(403).json({ message: "Access denied - not a workspace member" });
      }

      // Only allow updating specific fields
      const { name, color, isPrivate, isFavorite } = req.body;
      const updateData: { name?: string; color?: string; isPrivate?: boolean; isFavorite?: boolean } = {};
      if (name !== undefined) updateData.name = name;
      if (color !== undefined) updateData.color = color;
      if (isPrivate !== undefined) updateData.isPrivate = isPrivate;
      if (isFavorite !== undefined) updateData.isFavorite = isFavorite;

      const updated = await storage.updateSpace(req.params.id, updateData);
      res.json(updated);
    } catch (error) {
      console.error("Error updating space:", error);
      res.status(500).json({ message: "Failed to update space" });
    }
  });

  app.delete("/api/spaces/:id", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const space = await storage.getSpace(req.params.id);
      if (!space) {
        return res.status(404).json({ message: "Space not found" });
      }

      // Verify user is a member of the workspace
      const workspaceMembers = await storage.getWorkspaceMembers(space.workspaceId);
      const isMember = workspaceMembers.some(m => m.userId === userId);
      if (!isMember) {
        return res.status(403).json({ message: "Access denied - not a workspace member" });
      }

      await storage.deleteSpace(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting space:", error);
      res.status(500).json({ message: "Failed to delete space" });
    }
  });

  // Folder routes
  app.post("/api/folders", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const data = insertFolderSchema.parse(req.body);
      
      // Verify space exists and user is a workspace member
      const space = await storage.getSpace(data.spaceId);
      if (!space) {
        return res.status(404).json({ message: "Space not found" });
      }

      const workspaceMembers = await storage.getWorkspaceMembers(space.workspaceId);
      const isMember = workspaceMembers.some(m => m.userId === userId);
      if (!isMember) {
        return res.status(403).json({ message: "Access denied - not a workspace member" });
      }

      const folder = await storage.createFolder(data);
      res.json(folder);
    } catch (error: any) {
      console.error("Error creating folder:", error);
      res.status(400).json({ message: error.message || "Failed to create folder" });
    }
  });

  app.delete("/api/folders/:id", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const folder = await storage.getFolder(req.params.id);
      if (!folder) {
        return res.status(404).json({ message: "Folder not found" });
      }

      // Verify user is a workspace member through the space
      const space = await storage.getSpace(folder.spaceId);
      if (!space) {
        return res.status(404).json({ message: "Space not found" });
      }

      const workspaceMembers = await storage.getWorkspaceMembers(space.workspaceId);
      const isMember = workspaceMembers.some(m => m.userId === userId);
      if (!isMember) {
        return res.status(403).json({ message: "Access denied - not a workspace member" });
      }

      await storage.deleteFolder(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting folder:", error);
      res.status(500).json({ message: "Failed to delete folder" });
    }
  });

  // List routes
  app.post("/api/lists", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const data = insertListSchema.parse(req.body);
      
      // List must belong to either a space or a folder
      if (data.spaceId) {
        const space = await storage.getSpace(data.spaceId);
        if (!space) {
          return res.status(404).json({ message: "Space not found" });
        }
        const workspaceMembers = await storage.getWorkspaceMembers(space.workspaceId);
        const isMember = workspaceMembers.some(m => m.userId === userId);
        if (!isMember) {
          return res.status(403).json({ message: "Access denied - not a workspace member" });
        }
      } else if (data.folderId) {
        const folder = await storage.getFolder(data.folderId);
        if (!folder) {
          return res.status(404).json({ message: "Folder not found" });
        }
        const space = await storage.getSpace(folder.spaceId);
        if (!space) {
          return res.status(404).json({ message: "Space not found" });
        }
        const workspaceMembers = await storage.getWorkspaceMembers(space.workspaceId);
        const isMember = workspaceMembers.some(m => m.userId === userId);
        if (!isMember) {
          return res.status(403).json({ message: "Access denied - not a workspace member" });
        }
      } else {
        return res.status(400).json({ message: "List must have a spaceId or folderId" });
      }

      const list = await storage.createList(data);
      res.json(list);
    } catch (error: any) {
      console.error("Error creating list:", error);
      res.status(400).json({ message: error.message || "Failed to create list" });
    }
  });

  app.get("/api/lists/:id", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const list = await storage.getList(req.params.id);
      if (!list) {
        return res.status(404).json({ message: "List not found" });
      }

      // Verify user is a workspace member through the space or folder
      let workspaceId: string | undefined;
      if (list.spaceId) {
        const space = await storage.getSpace(list.spaceId);
        workspaceId = space?.workspaceId;
      } else if (list.folderId) {
        const folder = await storage.getFolder(list.folderId);
        if (folder) {
          const space = await storage.getSpace(folder.spaceId);
          workspaceId = space?.workspaceId;
        }
      }

      if (workspaceId) {
        const workspaceMembers = await storage.getWorkspaceMembers(workspaceId);
        const isMember = workspaceMembers.some(m => m.userId === userId);
        if (!isMember) {
          return res.status(403).json({ message: "Access denied - not a workspace member" });
        }
      }

      res.json(list);
    } catch (error) {
      console.error("Error fetching list:", error);
      res.status(500).json({ message: "Failed to fetch list" });
    }
  });

  app.get("/api/lists/:id/tasks", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const list = await storage.getList(req.params.id);
      if (!list) {
        return res.status(404).json({ message: "List not found" });
      }

      if (list.spaceId) {
        const space = await storage.getSpace(list.spaceId);
        if (space) {
          const members = await storage.getWorkspaceMembers(space.workspaceId);
          const isMember = members.some(m => m.userId === userId);
          if (!isMember) {
            return res.status(403).json({ message: "Access denied - not a workspace member" });
          }
        }
      }

      const tasks = await storage.getListTasks(req.params.id);

      // Get additional details for each task
      const tasksWithDetails = await Promise.all(
        tasks.map(async (task) => {
          const [assignee, creator, comments, subtasks, checklistItems] = await Promise.all([
            task.assigneeId ? storage.getUser(task.assigneeId) : null,
            storage.getUser(task.creatorId),
            storage.getTaskComments(task.id),
            storage.getTaskSubtasks(task.id),
            storage.getTaskChecklistItems(task.id),
          ]);

          const commentsWithUsers = await Promise.all(
            comments.map(async (comment) => {
              const user = await storage.getUser(comment.userId);
              return { ...comment, user };
            })
          );

          return {
            ...task,
            assignee: assignee || undefined,
            creator,
            comments: commentsWithUsers,
            subtasks,
            checklistItems,
          };
        })
      );

      res.json(tasksWithDetails);
    } catch (error) {
      console.error("Error fetching list tasks:", error);
      res.status(500).json({ message: "Failed to fetch tasks" });
    }
  });

  app.delete("/api/lists/:id", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const list = await storage.getList(req.params.id);
      if (!list) {
        return res.status(404).json({ message: "List not found" });
      }

      // Verify user is a workspace member through the space or folder
      let workspaceId: string | undefined;
      if (list.spaceId) {
        const space = await storage.getSpace(list.spaceId);
        workspaceId = space?.workspaceId;
      } else if (list.folderId) {
        const folder = await storage.getFolder(list.folderId);
        if (folder) {
          const space = await storage.getSpace(folder.spaceId);
          workspaceId = space?.workspaceId;
        }
      }

      if (workspaceId) {
        const workspaceMembers = await storage.getWorkspaceMembers(workspaceId);
        const isMember = workspaceMembers.some(m => m.userId === userId);
        if (!isMember) {
          return res.status(403).json({ message: "Access denied - not a workspace member" });
        }
      }

      await storage.deleteList(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting list:", error);
      res.status(500).json({ message: "Failed to delete list" });
    }
  });

  // Task routes
  app.post("/api/tasks", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const body = req.body;
      
      const parsedBody = {
        ...body,
        dueDate: body.dueDate ? new Date(body.dueDate) : undefined,
      };

      const data = insertTaskSchema.parse(parsedBody);
      
      let listId = data.listId;
      
      if (!listId) {
        if (!data.workspaceId) {
          const workspace = await storage.getCurrentWorkspace(userId);
          if (!workspace) {
            return res.status(400).json({ message: "No workspace found" });
          }
          const inboxList = await storage.getOrCreateInboxList(workspace.id);
          listId = inboxList.id;
        } else {
          const inboxList = await storage.getOrCreateInboxList(data.workspaceId);
          listId = inboxList.id;
        }
      }
      
      const taskData = {
        ...data,
        listId,
      };
      
      // Verify user has access to the list's workspace
      const list = await storage.getList(listId);
      if (!list) {
        return res.status(404).json({ message: "List not found" });
      }
      
      let workspaceId: string | undefined;
      if (list.spaceId) {
        const space = await storage.getSpace(list.spaceId);
        workspaceId = space?.workspaceId;
      } else if (list.folderId) {
        const folder = await storage.getFolder(list.folderId);
        if (folder) {
          const space = await storage.getSpace(folder.spaceId);
          workspaceId = space?.workspaceId;
        }
      }
      
      if (workspaceId) {
        const workspaceMembers = await storage.getWorkspaceMembers(workspaceId);
        const isMember = workspaceMembers.some(m => m.userId === userId);
        if (!isMember) {
          return res.status(403).json({ message: "Access denied - not a workspace member" });
        }
      }
      
      const task = await storage.createTask(taskData as any, userId);

      // Handle multiple assignees if provided
      const assigneeIds = data.assigneeIds || req.body.assigneeIds;
      if (assigneeIds && Array.isArray(assigneeIds) && assigneeIds.length > 0) {
        await storage.setTaskAssignees(task.id, assigneeIds);
      }

      // Broadcast task creation via WebSocket
      broadcastToList(listId, {
        type: "task_created",
        task,
      });

      res.json(task);
    } catch (error: any) {
      console.error("Error creating task:", error);
      res.status(400).json({ message: error.message || "Failed to create task" });
    }
  });

  app.get("/api/tasks/:id", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const task = await storage.getTask(req.params.id);
      if (!task) {
        return res.status(404).json({ message: "Task not found" });
      }

      const [assignee, creator, comments, subtasks, checklistItems] = await Promise.all([
        task.assigneeId ? storage.getUser(task.assigneeId) : null,
        storage.getUser(task.creatorId),
        storage.getTaskComments(task.id),
        storage.getTaskSubtasks(task.id),
        storage.getTaskChecklistItems(task.id),
      ]);

      const commentsWithUsers = await Promise.all(
        comments.map(async (comment) => {
          const user = await storage.getUser(comment.userId);
          return { ...comment, user };
        })
      );

      res.json({
        ...task,
        assignee: assignee || undefined,
        creator,
        comments: commentsWithUsers,
        subtasks,
        checklistItems,
      });
    } catch (error) {
      console.error("Error fetching task:", error);
      res.status(500).json({ message: "Failed to fetch task" });
    }
  });

  app.patch("/api/tasks/:id", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const body = req.body;
      
      // Get the original task to track listId changes
      const originalTask = await storage.getTask(req.params.id);
      if (!originalTask) {
        return res.status(404).json({ message: "Task not found" });
      }
      const oldListId = originalTask?.listId;
      
      // Verify user has access to the task's workspace
      const list = await storage.getList(originalTask.listId);
      if (list) {
        let workspaceId: string | undefined;
        if (list.spaceId) {
          const space = await storage.getSpace(list.spaceId);
          workspaceId = space?.workspaceId;
        } else if (list.folderId) {
          const folder = await storage.getFolder(list.folderId);
          if (folder) {
            const space = await storage.getSpace(folder.spaceId);
            workspaceId = space?.workspaceId;
          }
        }
        
        if (workspaceId) {
          const workspaceMembers = await storage.getWorkspaceMembers(workspaceId);
          const isMember = workspaceMembers.some(m => m.userId === userId);
          if (!isMember) {
            return res.status(403).json({ message: "Access denied - not a workspace member" });
          }
        }
      }
      
      // Bug #7 fix: Validate that time values are not negative
      if (body.timeSpent !== undefined && body.timeSpent !== null && body.timeSpent < 0) {
        return res.status(400).json({ message: "timeSpent cannot be negative" });
      }
      if (body.timeEstimate !== undefined && body.timeEstimate !== null && body.timeEstimate < 0) {
        return res.status(400).json({ message: "timeEstimate cannot be negative" });
      }

      // Handle dueDate: convert string to Date, preserve null to clear, use undefined if not provided
      const parsedBody = {
        ...body,
        dueDate: body.dueDate === null ? null : (body.dueDate ? new Date(body.dueDate) : undefined),
      };

      const data = updateTaskSchema.parse(parsedBody);
      const updated = await storage.updateTask(req.params.id, data);
      if (!updated) {
        return res.status(404).json({ message: "Task not found" });
      }

      // Broadcast task update via WebSocket to the new list
      broadcastToList(updated.listId, {
        type: "task_updated",
        task: updated,
      });
      
      // If listId changed, also broadcast to the old list so subscribers know the task moved
      if (oldListId && oldListId !== updated.listId) {
        broadcastToList(oldListId, {
          type: "task_moved",
          taskId: updated.id,
          newListId: updated.listId,
        });
      }

      res.json(updated);
    } catch (error: any) {
      console.error("Error updating task:", error);
      res.status(400).json({ message: error.message || "Failed to update task" });
    }
  });

  app.delete("/api/tasks/:id", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const task = await storage.getTask(req.params.id);
      if (task) {
        await storage.deleteTask(req.params.id);
        // Broadcast task deletion via WebSocket
        broadcastToList(task.listId, {
          type: "task_deleted",
          taskId: req.params.id,
        });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting task:", error);
      res.status(500).json({ message: "Failed to delete task" });
    }
  });

  // Task assignees routes
  app.get("/api/tasks/:id/assignees", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const assignees = await storage.getTaskAssignees(req.params.id);
      
      // Batch fetch all users to avoid N+1 query
      const userIds = assignees.map(a => a.userId);
      const usersMap = await storage.getUsersByIds(userIds);
      
      const assigneesWithUsers = assignees
        .map(assignee => ({ ...assignee, user: usersMap.get(assignee.userId) }))
        .filter(a => a.user !== undefined);
      
      res.json(assigneesWithUsers);
    } catch (error) {
      console.error("Error fetching task assignees:", error);
      res.status(500).json({ message: "Failed to fetch task assignees" });
    }
  });

  app.post("/api/tasks/:id/assignees", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const { userIds } = req.body;
      if (!Array.isArray(userIds)) {
        return res.status(400).json({ message: "userIds must be an array" });
      }
      
      const assignees = await storage.setTaskAssignees(req.params.id, userIds);
      
      // Batch fetch all users to avoid N+1 query
      const assigneeUserIds = assignees.map(a => a.userId);
      const usersMap = await storage.getUsersByIds(assigneeUserIds);
      
      const assigneesWithUsers = assignees
        .map(assignee => ({ ...assignee, user: usersMap.get(assignee.userId) }))
        .filter(a => a.user !== undefined);

      // Broadcast via WebSocket
      const task = await storage.getTask(req.params.id);
      if (task) {
        broadcastToList(task.listId, {
          type: "task_assignees_updated",
          taskId: req.params.id,
          assignees: assigneesWithUsers,
        });
      }

      res.json(assigneesWithUsers);
    } catch (error: any) {
      console.error("Error updating task assignees:", error);
      res.status(400).json({ message: error.message || "Failed to update task assignees" });
    }
  });

  app.delete("/api/tasks/:id/assignees/:userId", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      await storage.removeTaskAssignee(req.params.id, req.params.userId);
      
      // Broadcast via WebSocket
      const task = await storage.getTask(req.params.id);
      if (task) {
        broadcastToList(task.listId, {
          type: "task_assignee_removed",
          taskId: req.params.id,
          userId: req.params.userId,
        });
      }
      
      res.json({ success: true });
    } catch (error) {
      console.error("Error removing task assignee:", error);
      res.status(500).json({ message: "Failed to remove task assignee" });
    }
  });

  // Comment routes
  app.post("/api/tasks/:id/comments", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const data = insertCommentSchema.parse({ ...req.body, taskId: req.params.id });
      const comment = await storage.createComment(data, userId);

      const user = await storage.getUser(userId);
      const commentWithUser = { ...comment, user };

      // Broadcast comment via WebSocket
      const task = await storage.getTask(req.params.id);
      if (task) {
        broadcastToList(task.listId, {
          type: "comment_added",
          comment: commentWithUser,
        });
      }

      res.json(commentWithUser);
    } catch (error: any) {
      console.error("Error creating comment:", error);
      res.status(400).json({ message: error.message || "Failed to create comment" });
    }
  });

  // Checklist item routes
  app.get("/api/tasks/:id/checklist-items", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const items = await storage.getTaskChecklistItems(req.params.id);
      res.json(items);
    } catch (error) {
      console.error("Error fetching checklist items:", error);
      res.status(500).json({ message: "Failed to fetch checklist items" });
    }
  });

  app.post("/api/tasks/:id/checklist-items", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const data = insertChecklistItemSchema.parse({ ...req.body, taskId: req.params.id });
      const item = await storage.createChecklistItem(data);

      // Broadcast via WebSocket
      const task = await storage.getTask(req.params.id);
      if (task) {
        broadcastToList(task.listId, {
          type: "checklist_item_added",
          item,
        });
      }

      res.json(item);
    } catch (error: any) {
      console.error("Error creating checklist item:", error);
      res.status(400).json({ message: error.message || "Failed to create checklist item" });
    }
  });

  app.patch("/api/checklist-items/:id", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const data = updateChecklistItemSchema.parse(req.body);
      const item = await storage.updateChecklistItem(req.params.id, data);
      
      if (!item) {
        return res.status(404).json({ message: "Checklist item not found" });
      }

      // Broadcast via WebSocket
      const task = await storage.getTask(item.taskId);
      if (task) {
        broadcastToList(task.listId, {
          type: "checklist_item_updated",
          item,
        });
      }

      res.json(item);
    } catch (error: any) {
      console.error("Error updating checklist item:", error);
      res.status(400).json({ message: error.message || "Failed to update checklist item" });
    }
  });

  app.delete("/api/checklist-items/:id", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      await storage.deleteChecklistItem(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting checklist item:", error);
      res.status(500).json({ message: "Failed to delete checklist item" });
    }
  });

  // Tag routes
  app.post("/api/tags", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const data = insertTagSchema.parse(req.body);
      const tag = await storage.createTag(data);
      res.json(tag);
    } catch (error: any) {
      console.error("Error creating tag:", error);
      res.status(400).json({ message: error.message || "Failed to create tag" });
    }
  });

  app.get("/api/workspaces/:id/tags", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const tags = await storage.getWorkspaceTags(req.params.id);
      res.json(tags);
    } catch (error) {
      console.error("Error fetching tags:", error);
      res.status(500).json({ message: "Failed to fetch tags" });
    }
  });

  // Custom field routes
  app.post("/api/custom-fields", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const data = insertCustomFieldSchema.parse(req.body);
      const field = await storage.createCustomField(data);
      res.json(field);
    } catch (error: any) {
      console.error("Error creating custom field:", error);
      res.status(400).json({ message: error.message || "Failed to create custom field" });
    }
  });

  app.get("/api/lists/:id/custom-fields", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const fields = await storage.getListCustomFields(req.params.id);
      res.json(fields);
    } catch (error) {
      console.error("Error fetching custom fields:", error);
      res.status(500).json({ message: "Failed to fetch custom fields" });
    }
  });

  // Chat channel routes
  app.post("/api/chat/channels", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const data = insertChatChannelSchema.parse(req.body);

      // Verify user is a member of the workspace
      const workspaceMembers = await storage.getWorkspaceMembers(data.workspaceId);
      const isMember = workspaceMembers.some(m => m.userId === userId);
      if (!isMember) {
        return res.status(403).json({ message: "Access denied - not a workspace member" });
      }

      const channel = await storage.createChatChannel(data, userId);
      res.json(channel);
    } catch (error: any) {
      console.error("Error creating chat channel:", error);
      res.status(400).json({ message: error.message || "Failed to create channel" });
    }
  });

  app.get("/api/workspaces/:id/chat/channels", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      // Verify user is a member of the workspace
      const workspaceMembers = await storage.getWorkspaceMembers(req.params.id);
      const isMember = workspaceMembers.some(m => m.userId === userId);
      if (!isMember) {
        return res.status(403).json({ message: "Access denied - not a workspace member" });
      }

      const channels = await storage.getWorkspaceChatChannels(req.params.id, userId);
      res.json(channels);
    } catch (error) {
      console.error("Error fetching chat channels:", error);
      res.status(500).json({ message: "Failed to fetch channels" });
    }
  });

  app.get("/api/chat/channels/:id", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const channel = await storage.getChatChannel(req.params.id);
      if (!channel) {
        return res.status(404).json({ message: "Channel not found" });
      }

      // Verify user is a member of the channel
      const members = await storage.getChannelMembers(req.params.id);
      const isMember = members.some(m => m.userId === userId);
      if (!isMember) {
        return res.status(403).json({ message: "Access denied" });
      }

      res.json(channel);
    } catch (error) {
      console.error("Error fetching chat channel:", error);
      res.status(500).json({ message: "Failed to fetch channel" });
    }
  });

  app.get("/api/chat/channels/:id/members", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      // Verify user is a member of the channel
      const members = await storage.getChannelMembers(req.params.id);
      const isMember = members.some(m => m.userId === userId);
      if (!isMember) {
        return res.status(403).json({ message: "Access denied" });
      }

      // Fetch user details for each member
      const usersPromises = members.map(member => storage.getUser(member.userId));
      const users = await Promise.all(usersPromises);
      
      // Filter out any undefined users (in case user was deleted)
      const validUsers = users.filter(user => user !== undefined);

      res.json(validUsers);
    } catch (error) {
      console.error("Error fetching channel members:", error);
      res.status(500).json({ message: "Failed to fetch channel members" });
    }
  });

  app.post("/api/chat/channels/:id/members", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const currentUserId = req.user?.claims?.sub;
      if (!currentUserId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const { userId } = req.body;
      if (!userId) {
        return res.status(400).json({ message: "User ID is required" });
      }

      // Verify channel exists
      const channel = await storage.getChatChannel(req.params.id);
      if (!channel) {
        return res.status(404).json({ message: "Channel not found" });
      }

      // Only channel creator can add members (prevents unauthorized additions)
      if (channel.createdBy !== currentUserId) {
        return res.status(403).json({ message: "Only channel creator can add members" });
      }

      // Verify both current user and target user are in the same workspace
      const workspaceMembers = await storage.getWorkspaceMembers(channel.workspaceId);
      const isCurrentUserInWorkspace = workspaceMembers.some(m => m.userId === currentUserId);
      const isTargetUserInWorkspace = workspaceMembers.some(m => m.userId === userId);
      
      if (!isCurrentUserInWorkspace || !isTargetUserInWorkspace) {
        return res.status(403).json({ message: "Users must be workspace members" });
      }

      const member = await storage.addChannelMember(req.params.id, userId);
      res.json(member);
    } catch (error: any) {
      console.error("Error adding channel member:", error);
      if (error.name === 'ZodError') {
        res.status(400).json({ message: error.message || "Validation failed" });
      } else {
        res.status(500).json({ message: error.message || "Failed to add member" });
      }
    }
  });

  // Chat message routes
  app.post("/api/chat/messages", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const data = insertChatMessageSchema.parse(req.body);
      
      // Verify channel exists
      const channel = await storage.getChatChannel(data.channelId);
      if (!channel) {
        return res.status(404).json({ message: "Channel not found" });
      }
      
      // Verify user is a member of the channel
      const members = await storage.getChannelMembers(data.channelId);
      const isMember = members.some(m => m.userId === userId);
      if (!isMember) {
        return res.status(403).json({ message: "Access denied - not a channel member" });
      }

      const message = await storage.createChatMessage(data, userId);

      const user = await storage.getUser(userId);
      const messageWithUser = { ...message, user };

      broadcastToChannel(data.channelId, {
        type: 'new_message',
        message: messageWithUser,
      });

      res.json(messageWithUser);
    } catch (error: any) {
      console.error("Error creating chat message:", error);
      if (error.name === 'ZodError') {
        res.status(400).json({ message: error.message || "Validation failed" });
      } else {
        res.status(500).json({ message: error.message || "Failed to create message" });
      }
    }
  });

  app.get("/api/chat/channels/:id/messages", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      // Verify user is a member of the channel
      const members = await storage.getChannelMembers(req.params.id);
      const isMember = members.some(m => m.userId === userId);
      if (!isMember) {
        return res.status(403).json({ message: "Access denied - not a channel member" });
      }

      const limit = req.query.limit ? parseInt(req.query.limit as string) : 100;
      const messages = await storage.getChannelMessages(req.params.id, limit);

      const messagesWithUsers = await Promise.all(
        messages.map(async (message) => {
          const user = await storage.getUser(message.userId);
          return { ...message, user };
        })
      );

      res.json(messagesWithUsers);
    } catch (error) {
      console.error("Error fetching messages:", error);
      res.status(500).json({ message: "Failed to fetch messages" });
    }
  });

  // Brain conversation routes
  app.post("/api/brain/conversations", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      // Get user's current workspace instead of trusting client
      const workspace = await storage.getCurrentWorkspace(userId);
      if (!workspace) {
        return res.status(400).json({ message: "No workspace found" });
      }

      const data = insertBrainConversationSchema.parse(req.body);
      // Override workspaceId with server-side value
      const conversationData = { ...data, workspaceId: workspace.id };
      const conversation = await storage.createBrainConversation(conversationData, userId);
      res.json(conversation);
    } catch (error: any) {
      console.error("Error creating brain conversation:", error);
      res.status(400).json({ message: error.message || "Failed to create conversation" });
    }
  });

  app.get("/api/brain/conversations", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const conversations = await storage.getUserBrainConversations(userId);
      
      const conversationsWithMessages = await Promise.all(
        conversations.map(async (conv) => {
          const messages = await storage.getConversationMessages(conv.id);
          return { ...conv, messages };
        })
      );

      res.json(conversationsWithMessages);
    } catch (error) {
      console.error("Error fetching brain conversations:", error);
      res.status(500).json({ message: "Failed to fetch conversations" });
    }
  });

  app.get("/api/brain/conversations/:id", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const conversation = await storage.getBrainConversation(req.params.id);
      if (!conversation) {
        return res.status(404).json({ message: "Conversation not found" });
      }

      if (conversation.userId !== userId) {
        return res.status(403).json({ message: "Access denied" });
      }

      const messages = await storage.getConversationMessages(req.params.id);
      res.json({ ...conversation, messages });
    } catch (error) {
      console.error("Error fetching conversation:", error);
      res.status(500).json({ message: "Failed to fetch conversation" });
    }
  });

  app.delete("/api/brain/conversations/:id", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const conversation = await storage.getBrainConversation(req.params.id);
      if (!conversation) {
        return res.status(404).json({ message: "Conversation not found" });
      }

      if (conversation.userId !== userId) {
        return res.status(403).json({ message: "Access denied" });
      }

      await storage.deleteBrainConversation(req.params.id);
      res.json({ message: "Conversation deleted" });
    } catch (error) {
      console.error("Error deleting conversation:", error);
      res.status(500).json({ message: "Failed to delete conversation" });
    }
  });

  // Brain message routes
  app.post("/api/brain/messages", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const data = insertBrainMessageSchema.parse(req.body);
      
      // Verify user owns the conversation
      const conversation = await storage.getBrainConversation(data.conversationId);
      if (!conversation) {
        return res.status(404).json({ message: "Conversation not found" });
      }
      
      // Ensure conversation belongs to the authenticated user
      if (conversation.userId !== userId) {
        return res.status(403).json({ message: "Access denied - not your conversation" });
      }

      // Save the user message
      const userMessage = await storage.createBrainMessage(data);

      // If this is a user message and OpenAI is configured, generate AI response
      const openaiClient = getOpenAIClient();
      if (data.role === "user" && openaiClient) {
        try {
          // Get conversation history for context
          const messages = await storage.getConversationMessages(data.conversationId);
          
          // Build message history for OpenAI
          const chatHistory = messages.map(m => ({
            role: m.role as "user" | "assistant",
            content: m.content,
          }));

          // Generate AI response
          const completion = await openaiClient.chat.completions.create({
            model: "gpt-4o",
            messages: [
              {
                role: "system",
                content: "You are Brain, an intelligent AI assistant for a task management application. Help users with their questions about productivity, task organization, project management, and general inquiries. Be helpful, concise, and professional."
              },
              ...chatHistory
            ],
            max_completion_tokens: 2048,
          });

          const aiContent = completion.choices[0]?.message?.content || "I apologize, but I couldn't generate a response.";

          // Save the AI response
          await storage.createBrainMessage({
            conversationId: data.conversationId,
            role: "assistant",
            content: aiContent,
          });
        } catch (aiError: any) {
          console.error("Error generating AI response:", aiError);
          // Save an error message as AI response
          await storage.createBrainMessage({
            conversationId: data.conversationId,
            role: "assistant",
            content: "I apologize, but I encountered an error processing your request. Please try again.",
          });
        }
      } else if (data.role === "user" && !openaiClient) {
        // OpenAI not configured - save a placeholder response
        await storage.createBrainMessage({
          conversationId: data.conversationId,
          role: "assistant",
          content: "AI responses are not currently available. Please configure the OpenAI API key to enable Brain AI features.",
        });
      }

      res.json(userMessage);
    } catch (error: any) {
      console.error("Error creating brain message:", error);
      res.status(400).json({ message: error.message || "Failed to create message" });
    }
  });

  // Goal routes
  app.post("/api/goals", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const data = insertGoalSchema.parse(req.body);
      
      // Verify user is a member of the workspace
      const workspaceMembers = await storage.getWorkspaceMembers(data.workspaceId);
      const isMember = workspaceMembers.some(m => m.userId === userId);
      if (!isMember) {
        return res.status(403).json({ message: "Access denied - not a workspace member" });
      }
      
      const goal = await storage.createGoal(data, userId);
      res.json(goal);
    } catch (error: any) {
      console.error("Error creating goal:", error);
      res.status(400).json({ message: error.message || "Failed to create goal" });
    }
  });

  app.get("/api/workspaces/:workspaceId/goals", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const workspaceId = req.params.workspaceId;
      
      // Verify user is a member of the workspace
      const workspaceMembers = await storage.getWorkspaceMembers(workspaceId);
      const isMember = workspaceMembers.some(m => m.userId === userId);
      if (!isMember) {
        return res.status(403).json({ message: "Access denied - not a workspace member" });
      }

      const goals = await storage.getWorkspaceGoals(workspaceId);
      res.json(goals);
    } catch (error) {
      console.error("Error fetching goals:", error);
      res.status(500).json({ message: "Failed to fetch goals" });
    }
  });

  app.get("/api/goals/:id", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const goal = await storage.getGoal(req.params.id);
      if (!goal) {
        return res.status(404).json({ message: "Goal not found" });
      }

      // Verify user is a member of the workspace
      const workspaceMembers = await storage.getWorkspaceMembers(goal.workspaceId);
      const isMember = workspaceMembers.some(m => m.userId === userId);
      if (!isMember) {
        return res.status(403).json({ message: "Access denied - not a workspace member" });
      }

      res.json(goal);
    } catch (error) {
      console.error("Error fetching goal:", error);
      res.status(500).json({ message: "Failed to fetch goal" });
    }
  });

  app.patch("/api/goals/:id", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      // First get the goal to check workspace membership
      const existingGoal = await storage.getGoal(req.params.id);
      if (!existingGoal) {
        return res.status(404).json({ message: "Goal not found" });
      }

      // Verify user is a member of the workspace
      const workspaceMembers = await storage.getWorkspaceMembers(existingGoal.workspaceId);
      const isMember = workspaceMembers.some(m => m.userId === userId);
      if (!isMember) {
        return res.status(403).json({ message: "Access denied - not a workspace member" });
      }

      const goal = await storage.updateGoal(req.params.id, req.body);
      res.json(goal);
    } catch (error: any) {
      console.error("Error updating goal:", error);
      res.status(400).json({ message: error.message || "Failed to update goal" });
    }
  });

  app.delete("/api/goals/:id", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      // First get the goal to check workspace membership
      const goal = await storage.getGoal(req.params.id);
      if (!goal) {
        return res.status(404).json({ message: "Goal not found" });
      }

      // Verify user is a member of the workspace
      const workspaceMembers = await storage.getWorkspaceMembers(goal.workspaceId);
      const isMember = workspaceMembers.some(m => m.userId === userId);
      if (!isMember) {
        return res.status(403).json({ message: "Access denied - not a workspace member" });
      }

      await storage.deleteGoal(req.params.id);
      res.json({ message: "Goal deleted" });
    } catch (error) {
      console.error("Error deleting goal:", error);
      res.status(500).json({ message: "Failed to delete goal" });
    }
  });

  // Workflow routes
  app.post("/api/workflows", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const data = insertWorkflowSchema.parse(req.body);
      const workflow = await storage.createWorkflow(data, userId);
      res.json(workflow);
    } catch (error: any) {
      console.error("Error creating workflow:", error);
      res.status(400).json({ message: error.message || "Failed to create workflow" });
    }
  });

  app.get("/api/workspaces/:workspaceId/workflows", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const workspaceId = req.params.workspaceId;
      const workspaceMembers = await storage.getWorkspaceMembers(workspaceId);
      const isMember = workspaceMembers.some(m => m.userId === userId);
      if (!isMember) {
        return res.status(403).json({ message: "Access denied - not a workspace member" });
      }

      const workflows = await storage.getWorkspaceWorkflows(workspaceId);
      res.json(workflows);
    } catch (error) {
      console.error("Error fetching workflows:", error);
      res.status(500).json({ message: "Failed to fetch workflows" });
    }
  });

  app.get("/api/workflows/:id", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const workflow = await storage.getWorkflow(req.params.id);
      if (!workflow) {
        return res.status(404).json({ message: "Workflow not found" });
      }

      const workspaceMembers = await storage.getWorkspaceMembers(workflow.workspaceId);
      const isMember = workspaceMembers.some(m => m.userId === userId);
      if (!isMember) {
        return res.status(403).json({ message: "Access denied - not a workspace member" });
      }

      res.json(workflow);
    } catch (error) {
      console.error("Error fetching workflow:", error);
      res.status(500).json({ message: "Failed to fetch workflow" });
    }
  });

  app.patch("/api/workflows/:id", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const existingWorkflow = await storage.getWorkflow(req.params.id);
      if (!existingWorkflow) {
        return res.status(404).json({ message: "Workflow not found" });
      }

      const workspaceMembers = await storage.getWorkspaceMembers(existingWorkflow.workspaceId);
      const isMember = workspaceMembers.some(m => m.userId === userId);
      if (!isMember) {
        return res.status(403).json({ message: "Access denied - not a workspace member" });
      }

      const data = updateWorkflowSchema.parse(req.body);
      const workflow = await storage.updateWorkflow(req.params.id, data);
      res.json(workflow);
    } catch (error: any) {
      console.error("Error updating workflow:", error);
      res.status(400).json({ message: error.message || "Failed to update workflow" });
    }
  });

  app.delete("/api/workflows/:id", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const workflow = await storage.getWorkflow(req.params.id);
      if (!workflow) {
        return res.status(404).json({ message: "Workflow not found" });
      }

      const workspaceMembers = await storage.getWorkspaceMembers(workflow.workspaceId);
      const isMember = workspaceMembers.some(m => m.userId === userId);
      if (!isMember) {
        return res.status(403).json({ message: "Access denied - not a workspace member" });
      }

      await storage.deleteWorkflow(req.params.id);
      res.json({ message: "Workflow deleted" });
    } catch (error) {
      console.error("Error deleting workflow:", error);
      res.status(500).json({ message: "Failed to delete workflow" });
    }
  });

  // Workflow task routes
  app.post("/api/workflows/:workflowId/tasks", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const data = insertWorkflowTaskSchema.parse({ ...req.body, workflowId: req.params.workflowId });
      const task = await storage.createWorkflowTask(data);
      res.json(task);
    } catch (error: any) {
      console.error("Error creating workflow task:", error);
      res.status(400).json({ message: error.message || "Failed to create workflow task" });
    }
  });

  app.get("/api/workflows/:workflowId/tasks", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const tasks = await storage.getWorkflowTasks(req.params.workflowId);
      res.json(tasks);
    } catch (error) {
      console.error("Error fetching workflow tasks:", error);
      res.status(500).json({ message: "Failed to fetch workflow tasks" });
    }
  });

  app.patch("/api/workflow-tasks/:id", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const data = updateWorkflowTaskSchema.parse(req.body);
      const task = await storage.updateWorkflowTask(req.params.id, data);
      if (!task) {
        return res.status(404).json({ message: "Workflow task not found" });
      }
      res.json(task);
    } catch (error: any) {
      console.error("Error updating workflow task:", error);
      res.status(400).json({ message: error.message || "Failed to update workflow task" });
    }
  });

  app.delete("/api/workflow-tasks/:id", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      await storage.deleteWorkflowTask(req.params.id);
      res.json({ message: "Workflow task deleted" });
    } catch (error) {
      console.error("Error deleting workflow task:", error);
      res.status(500).json({ message: "Failed to delete workflow task" });
    }
  });

  // Workflow execution routes
  app.post("/api/workflows/:id/execute", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const workflow = await storage.getWorkflow(req.params.id);
      if (!workflow) {
        return res.status(404).json({ message: "Workflow not found" });
      }

      const execution = await storage.createWorkflowExecution(req.params.id, userId);
      res.json(execution);
    } catch (error: any) {
      console.error("Error executing workflow:", error);
      res.status(400).json({ message: error.message || "Failed to execute workflow" });
    }
  });

  app.get("/api/workflows/:id/executions", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 50;
      const executions = await storage.getWorkflowExecutions(req.params.id, limit);
      res.json(executions);
    } catch (error) {
      console.error("Error fetching workflow executions:", error);
      res.status(500).json({ message: "Failed to fetch workflow executions" });
    }
  });

  app.get("/api/workflow-executions/:id", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const execution = await storage.getWorkflowExecution(req.params.id);
      if (!execution) {
        return res.status(404).json({ message: "Workflow execution not found" });
      }
      res.json(execution);
    } catch (error) {
      console.error("Error fetching workflow execution:", error);
      res.status(500).json({ message: "Failed to fetch workflow execution" });
    }
  });

  app.get("/api/workflow-executions/:id/tasks", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const tasks = await storage.getExecutionTasks(req.params.id);
      res.json(tasks);
    } catch (error) {
      console.error("Error fetching execution tasks:", error);
      res.status(500).json({ message: "Failed to fetch execution tasks" });
    }
  });

  // Scheduled workflow routes
  app.post("/api/scheduled-workflows", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const data = insertScheduledWorkflowSchema.parse(req.body);
      const schedule = await storage.createScheduledWorkflow(data, userId);
      res.json(schedule);
    } catch (error: any) {
      console.error("Error creating scheduled workflow:", error);
      res.status(400).json({ message: error.message || "Failed to create scheduled workflow" });
    }
  });

  app.get("/api/workspaces/:workspaceId/scheduled-workflows", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const workspaceId = req.params.workspaceId;
      const workspaceMembers = await storage.getWorkspaceMembers(workspaceId);
      const isMember = workspaceMembers.some(m => m.userId === userId);
      if (!isMember) {
        return res.status(403).json({ message: "Access denied - not a workspace member" });
      }

      const schedules = await storage.getWorkspaceScheduledWorkflows(workspaceId);
      res.json(schedules);
    } catch (error) {
      console.error("Error fetching scheduled workflows:", error);
      res.status(500).json({ message: "Failed to fetch scheduled workflows" });
    }
  });

  app.get("/api/scheduled-workflows/:id", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const schedule = await storage.getScheduledWorkflow(req.params.id);
      if (!schedule) {
        return res.status(404).json({ message: "Scheduled workflow not found" });
      }
      res.json(schedule);
    } catch (error) {
      console.error("Error fetching scheduled workflow:", error);
      res.status(500).json({ message: "Failed to fetch scheduled workflow" });
    }
  });

  app.patch("/api/scheduled-workflows/:id", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const data = updateScheduledWorkflowSchema.parse(req.body);
      const schedule = await storage.updateScheduledWorkflow(req.params.id, data);
      if (!schedule) {
        return res.status(404).json({ message: "Scheduled workflow not found" });
      }
      res.json(schedule);
    } catch (error: any) {
      console.error("Error updating scheduled workflow:", error);
      res.status(400).json({ message: error.message || "Failed to update scheduled workflow" });
    }
  });

  app.delete("/api/scheduled-workflows/:id", isAuthenticated, async (req: AuthRequest, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const schedule = await storage.getScheduledWorkflow(req.params.id);
      if (!schedule) {
        return res.status(404).json({ message: "Scheduled workflow not found" });
      }

      const workflow = await storage.getWorkflow(schedule.workflowId);
      if (workflow) {
        const workspaceMembers = await storage.getWorkspaceMembers(workflow.workspaceId);
        const isMember = workspaceMembers.some(m => m.userId === userId);
        if (!isMember) {
          return res.status(403).json({ message: "Access denied - not a workspace member" });
        }
      }

      await storage.deleteScheduledWorkflow(req.params.id);
      res.json({ message: "Scheduled workflow deleted" });
    } catch (error) {
      console.error("Error deleting scheduled workflow:", error);
      res.status(500).json({ message: "Failed to delete scheduled workflow" });
    }
  });

  const httpServer = createServer(app);

  // WebSocket server for real-time updates
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  interface ExtWebSocket extends WebSocket {
    listId?: string;
    channelId?: string;
  }

  wss.on('connection', (ws: ExtWebSocket) => {
    ws.on('message', (message: string) => {
      try {
        const data = JSON.parse(message.toString());

        if (data.type === 'subscribe' && data.listId) {
          ws.listId = data.listId;
        }

        if (data.type === 'subscribe_channel' && data.channelId) {
          ws.channelId = data.channelId;
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
      }
    });

    ws.on('close', () => {
      // Clean up
    });
  });

  function broadcastToList(listId: string | null | undefined, message: any) {
    if (!listId) return;
    wss.clients.forEach((client) => {
      const extClient = client as ExtWebSocket;
      if (extClient.listId === listId && extClient.readyState === WebSocket.OPEN) {
        try {
          extClient.send(JSON.stringify(message));
        } catch (error) {
          console.error("Error sending WebSocket message to list subscriber:", error);
        }
      }
    });
  }

  function broadcastToChannel(channelId: string, message: any) {
    wss.clients.forEach((client) => {
      const extClient = client as ExtWebSocket;
      if (extClient.channelId === channelId && extClient.readyState === WebSocket.OPEN) {
        try {
          extClient.send(JSON.stringify(message));
        } catch (error) {
          console.error("Error sending WebSocket message to channel subscriber:", error);
        }
      }
    });
  }

  return httpServer;
}
