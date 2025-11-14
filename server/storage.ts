import {
  users,
  workspaces,
  workspaceMembers,
  spaces,
  folders,
  lists,
  tasks,
  tags,
  taskTags,
  customFields,
  customFieldValues,
  comments,
  taskDependencies,
  type User,
  type UpsertUser,
  type Workspace,
  type InsertWorkspace,
  type Space,
  type InsertSpace,
  type Folder,
  type InsertFolder,
  type List,
  type InsertList,
  type Task,
  type InsertTask,
  type UpdateTask,
  type Tag,
  type InsertTag,
  type CustomField,
  type InsertCustomField,
  type CustomFieldValue,
  type InsertCustomFieldValue,
  type Comment,
  type InsertComment,
  type WorkspaceMember,
} from "@shared/schema";
import { db, hasDatabaseUrl } from "./db";
import { eq, and, desc, asc, inArray } from "drizzle-orm";

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;

  // Workspace operations
  createWorkspace(workspace: InsertWorkspace, ownerId: string): Promise<Workspace>;
  getWorkspace(id: string): Promise<Workspace | undefined>;
  getUserWorkspaces(userId: string): Promise<Workspace[]>;
  getCurrentWorkspace(userId: string): Promise<Workspace | undefined>;
  addWorkspaceMember(workspaceId: string, userId: string, role?: string): Promise<WorkspaceMember>;
  getWorkspaceMembers(workspaceId: string): Promise<WorkspaceMember[]>;

  // Space operations
  createSpace(space: InsertSpace): Promise<Space>;
  getSpace(id: string): Promise<Space | undefined>;
  getWorkspaceSpaces(workspaceId: string): Promise<Space[]>;
  updateSpace(id: string, data: Partial<InsertSpace>): Promise<Space | undefined>;
  deleteSpace(id: string): Promise<void>;

  // Folder operations
  createFolder(folder: InsertFolder): Promise<Folder>;
  getFolder(id: string): Promise<Folder | undefined>;
  getSpaceFolders(spaceId: string): Promise<Folder[]>;
  deleteFolder(id: string): Promise<void>;

  // List operations
  createList(list: InsertList): Promise<List>;
  getList(id: string): Promise<List | undefined>;
  getSpaceLists(spaceId: string): Promise<List[]>;
  getFolderLists(folderId: string): Promise<List[]>;
  deleteList(id: string): Promise<void>;

  // Task operations
  createTask(task: InsertTask, creatorId: string): Promise<Task>;
  getTask(id: string): Promise<Task | undefined>;
  getListTasks(listId: string): Promise<Task[]>;
  getUserTasks(userId: string, workspaceId: string): Promise<Task[]>;
  updateTask(id: string, data: UpdateTask): Promise<Task | undefined>;
  deleteTask(id: string): Promise<void>;

  // Tag operations
  createTag(tag: InsertTag): Promise<Tag>;
  getWorkspaceTags(workspaceId: string): Promise<Tag[]>;
  addTaskTag(taskId: string, tagId: string): Promise<void>;
  removeTaskTag(taskId: string, tagId: string): Promise<void>;

  // Custom field operations
  createCustomField(field: InsertCustomField): Promise<CustomField>;
  getListCustomFields(listId: string): Promise<CustomField[]>;
  setCustomFieldValue(value: InsertCustomFieldValue): Promise<CustomFieldValue>;
  deleteCustomField(id: string): Promise<void>;

  // Comment operations
  createComment(comment: InsertComment, userId: string): Promise<Comment>;
  getTaskComments(taskId: string): Promise<Comment[]>;
  deleteComment(id: string): Promise<void>;

  // Task dependency operations
  addTaskDependency(taskId: string, dependsOnTaskId: string): Promise<void>;
  removeTaskDependency(taskId: string, dependsOnTaskId: string): Promise<void>;
}

// In-memory storage implementation for when DATABASE_URL is not configured
export class MemStorage implements IStorage {
  private users: Map<string, User> = new Map();
  private workspaces: Map<string, Workspace> = new Map();
  private workspaceMembers: Map<string, WorkspaceMember> = new Map();
  private spaces: Map<string, Space> = new Map();
  private folders: Map<string, Folder> = new Map();
  private lists: Map<string, List> = new Map();
  private tasks: Map<string, Task> = new Map();
  private tags: Map<string, Tag> = new Map();
  private taskTags: Map<string, { id: string; taskId: string; tagId: string }> = new Map();
  private customFields: Map<string, CustomField> = new Map();
  private customFieldValues: Map<string, CustomFieldValue> = new Map();
  private comments: Map<string, Comment> = new Map();
  private taskDependencies: Map<string, { id: string; taskId: string; dependsOnTaskId: string }> = new Map();

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const existing = this.users.get(userData.id);
    const user: User = {
      ...existing,
      ...userData,
      createdAt: existing?.createdAt || new Date(),
      updatedAt: new Date(),
    };
    this.users.set(user.id, user);
    return user;
  }

  async createWorkspace(workspaceData: InsertWorkspace, ownerId: string): Promise<Workspace> {
    const id = generateId();
    const workspace: Workspace = {
      id,
      ...workspaceData,
      ownerId,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.workspaces.set(id, workspace);
    await this.addWorkspaceMember(id, ownerId, "owner");
    return workspace;
  }

  async getWorkspace(id: string): Promise<Workspace | undefined> {
    return this.workspaces.get(id);
  }

  async getUserWorkspaces(userId: string): Promise<Workspace[]> {
    const memberWorkspaceIds = Array.from(this.workspaceMembers.values())
      .filter(m => m.userId === userId)
      .map(m => m.workspaceId);
    return Array.from(this.workspaces.values())
      .filter(w => memberWorkspaceIds.includes(w.id));
  }

  async getCurrentWorkspace(userId: string): Promise<Workspace | undefined> {
    const workspaces = await this.getUserWorkspaces(userId);
    return workspaces[0];
  }

  async addWorkspaceMember(workspaceId: string, userId: string, role: string = "member"): Promise<WorkspaceMember> {
    const id = generateId();
    const member: WorkspaceMember = {
      id,
      workspaceId,
      userId,
      role,
      createdAt: new Date(),
    };
    this.workspaceMembers.set(id, member);
    return member;
  }

  async getWorkspaceMembers(workspaceId: string): Promise<WorkspaceMember[]> {
    return Array.from(this.workspaceMembers.values())
      .filter(m => m.workspaceId === workspaceId);
  }

  async createSpace(spaceData: InsertSpace): Promise<Space> {
    const id = generateId();
    const space: Space = {
      id,
      ...spaceData,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.spaces.set(id, space);
    return space;
  }

  async getSpace(id: string): Promise<Space | undefined> {
    return this.spaces.get(id);
  }

  async getWorkspaceSpaces(workspaceId: string): Promise<Space[]> {
    return Array.from(this.spaces.values())
      .filter(s => s.workspaceId === workspaceId)
      .sort((a, b) => a.createdAt!.getTime() - b.createdAt!.getTime());
  }

  async updateSpace(id: string, data: Partial<InsertSpace>): Promise<Space | undefined> {
    const space = this.spaces.get(id);
    if (!space) return undefined;
    const updated = { ...space, ...data, updatedAt: new Date() };
    this.spaces.set(id, updated);
    return updated;
  }

  async deleteSpace(id: string): Promise<void> {
    this.spaces.delete(id);
  }

  async createFolder(folderData: InsertFolder): Promise<Folder> {
    const id = generateId();
    const folder: Folder = {
      id,
      ...folderData,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.folders.set(id, folder);
    return folder;
  }

  async getFolder(id: string): Promise<Folder | undefined> {
    return this.folders.get(id);
  }

  async getSpaceFolders(spaceId: string): Promise<Folder[]> {
    return Array.from(this.folders.values())
      .filter(f => f.spaceId === spaceId)
      .sort((a, b) => a.createdAt!.getTime() - b.createdAt!.getTime());
  }

  async deleteFolder(id: string): Promise<void> {
    this.folders.delete(id);
  }

  async createList(listData: InsertList): Promise<List> {
    const id = generateId();
    const list: List = {
      id,
      ...listData,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.lists.set(id, list);
    return list;
  }

  async getList(id: string): Promise<List | undefined> {
    return this.lists.get(id);
  }

  async getSpaceLists(spaceId: string): Promise<List[]> {
    return Array.from(this.lists.values())
      .filter(l => l.spaceId === spaceId)
      .sort((a, b) => a.createdAt!.getTime() - b.createdAt!.getTime());
  }

  async getFolderLists(folderId: string): Promise<List[]> {
    return Array.from(this.lists.values())
      .filter(l => l.folderId === folderId)
      .sort((a, b) => a.createdAt!.getTime() - b.createdAt!.getTime());
  }

  async deleteList(id: string): Promise<void> {
    this.lists.delete(id);
  }

  async createTask(taskData: InsertTask, creatorId: string): Promise<Task> {
    const id = generateId();
    const task: Task = {
      id,
      ...taskData,
      creatorId,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.tasks.set(id, task);
    return task;
  }

  async getTask(id: string): Promise<Task | undefined> {
    return this.tasks.get(id);
  }

  async getListTasks(listId: string): Promise<Task[]> {
    return Array.from(this.tasks.values())
      .filter(t => t.listId === listId)
      .sort((a, b) => (a.position || 0) - (b.position || 0) || b.createdAt!.getTime() - a.createdAt!.getTime());
  }

  async getUserTasks(userId: string, workspaceId: string): Promise<Task[]> {
    const workspaceSpaces = await this.getWorkspaceSpaces(workspaceId);
    const spaceIds = workspaceSpaces.map(s => s.id);
    const allLists = Array.from(this.lists.values())
      .filter(l => l.spaceId && spaceIds.includes(l.spaceId));
    const listIds = allLists.map(l => l.id);
    
    return Array.from(this.tasks.values())
      .filter(t => t.assigneeId === userId && listIds.includes(t.listId))
      .sort((a, b) => b.createdAt!.getTime() - a.createdAt!.getTime());
  }

  async updateTask(id: string, data: UpdateTask): Promise<Task | undefined> {
    const task = this.tasks.get(id);
    if (!task) return undefined;
    const updated = { ...task, ...data, updatedAt: new Date() };
    this.tasks.set(id, updated);
    return updated;
  }

  async deleteTask(id: string): Promise<void> {
    this.tasks.delete(id);
  }

  async createTag(tagData: InsertTag): Promise<Tag> {
    const id = generateId();
    const tag: Tag = {
      id,
      ...tagData,
      createdAt: new Date(),
    };
    this.tags.set(id, tag);
    return tag;
  }

  async getWorkspaceTags(workspaceId: string): Promise<Tag[]> {
    return Array.from(this.tags.values())
      .filter(t => t.workspaceId === workspaceId)
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  async addTaskTag(taskId: string, tagId: string): Promise<void> {
    const id = generateId();
    this.taskTags.set(id, { id, taskId, tagId });
  }

  async removeTaskTag(taskId: string, tagId: string): Promise<void> {
    const entry = Array.from(this.taskTags.entries())
      .find(([_, tt]) => tt.taskId === taskId && tt.tagId === tagId);
    if (entry) {
      this.taskTags.delete(entry[0]);
    }
  }

  async createCustomField(fieldData: InsertCustomField): Promise<CustomField> {
    const id = generateId();
    const field: CustomField = {
      id,
      ...fieldData,
      createdAt: new Date(),
    };
    this.customFields.set(id, field);
    return field;
  }

  async getListCustomFields(listId: string): Promise<CustomField[]> {
    return Array.from(this.customFields.values())
      .filter(f => f.listId === listId)
      .sort((a, b) => a.createdAt!.getTime() - b.createdAt!.getTime());
  }

  async setCustomFieldValue(valueData: InsertCustomFieldValue): Promise<CustomFieldValue> {
    const existing = Array.from(this.customFieldValues.values())
      .find(v => v.taskId === valueData.taskId && v.customFieldId === valueData.customFieldId);
    
    if (existing) {
      const updated = { ...existing, value: valueData.value, updatedAt: new Date() };
      this.customFieldValues.set(existing.id, updated);
      return updated;
    } else {
      const id = generateId();
      const created: CustomFieldValue = {
        id,
        ...valueData,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      this.customFieldValues.set(id, created);
      return created;
    }
  }

  async deleteCustomField(id: string): Promise<void> {
    this.customFields.delete(id);
  }

  async createComment(commentData: InsertComment, userId: string): Promise<Comment> {
    const id = generateId();
    const comment: Comment = {
      id,
      ...commentData,
      userId,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.comments.set(id, comment);
    return comment;
  }

  async getTaskComments(taskId: string): Promise<Comment[]> {
    return Array.from(this.comments.values())
      .filter(c => c.taskId === taskId)
      .sort((a, b) => a.createdAt!.getTime() - b.createdAt!.getTime());
  }

  async deleteComment(id: string): Promise<void> {
    this.comments.delete(id);
  }

  async addTaskDependency(taskId: string, dependsOnTaskId: string): Promise<void> {
    const id = generateId();
    this.taskDependencies.set(id, { id, taskId, dependsOnTaskId });
  }

  async removeTaskDependency(taskId: string, dependsOnTaskId: string): Promise<void> {
    const entry = Array.from(this.taskDependencies.entries())
      .find(([_, td]) => td.taskId === taskId && td.dependsOnTaskId === dependsOnTaskId);
    if (entry) {
      this.taskDependencies.delete(entry[0]);
    }
  }
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // Workspace operations
  async createWorkspace(workspaceData: InsertWorkspace, ownerId: string): Promise<Workspace> {
    const [workspace] = await db
      .insert(workspaces)
      .values({ ...workspaceData, ownerId })
      .returning();

    // Add owner as workspace member
    await this.addWorkspaceMember(workspace.id, ownerId, "owner");

    return workspace;
  }

  async getWorkspace(id: string): Promise<Workspace | undefined> {
    const [workspace] = await db.select().from(workspaces).where(eq(workspaces.id, id));
    return workspace || undefined;
  }

  async getUserWorkspaces(userId: string): Promise<Workspace[]> {
    const members = await db
      .select()
      .from(workspaceMembers)
      .where(eq(workspaceMembers.userId, userId));

    if (members.length === 0) return [];

    const workspaceIds = members.map((m) => m.workspaceId);
    return await db.select().from(workspaces).where(inArray(workspaces.id, workspaceIds));
  }

  async getCurrentWorkspace(userId: string): Promise<Workspace | undefined> {
    const userWorkspaces = await this.getUserWorkspaces(userId);
    return userWorkspaces[0] || undefined;
  }

  async addWorkspaceMember(workspaceId: string, userId: string, role: string = "member"): Promise<WorkspaceMember> {
    const [member] = await db
      .insert(workspaceMembers)
      .values({ workspaceId, userId, role })
      .returning();
    return member;
  }

  async getWorkspaceMembers(workspaceId: string): Promise<WorkspaceMember[]> {
    return await db
      .select()
      .from(workspaceMembers)
      .where(eq(workspaceMembers.workspaceId, workspaceId));
  }

  // Space operations
  async createSpace(spaceData: InsertSpace): Promise<Space> {
    const [space] = await db.insert(spaces).values(spaceData).returning();
    return space;
  }

  async getSpace(id: string): Promise<Space | undefined> {
    const [space] = await db.select().from(spaces).where(eq(spaces.id, id));
    return space || undefined;
  }

  async getWorkspaceSpaces(workspaceId: string): Promise<Space[]> {
    return await db
      .select()
      .from(spaces)
      .where(eq(spaces.workspaceId, workspaceId))
      .orderBy(asc(spaces.createdAt));
  }

  async updateSpace(id: string, data: Partial<InsertSpace>): Promise<Space | undefined> {
    const [updated] = await db
      .update(spaces)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(spaces.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteSpace(id: string): Promise<void> {
    await db.delete(spaces).where(eq(spaces.id, id));
  }

  // Folder operations
  async createFolder(folderData: InsertFolder): Promise<Folder> {
    const [folder] = await db.insert(folders).values(folderData).returning();
    return folder;
  }

  async getFolder(id: string): Promise<Folder | undefined> {
    const [folder] = await db.select().from(folders).where(eq(folders.id, id));
    return folder || undefined;
  }

  async getSpaceFolders(spaceId: string): Promise<Folder[]> {
    return await db
      .select()
      .from(folders)
      .where(eq(folders.spaceId, spaceId))
      .orderBy(asc(folders.createdAt));
  }

  async deleteFolder(id: string): Promise<void> {
    await db.delete(folders).where(eq(folders.id, id));
  }

  // List operations
  async createList(listData: InsertList): Promise<List> {
    const [list] = await db.insert(lists).values(listData).returning();
    return list;
  }

  async getList(id: string): Promise<List | undefined> {
    const [list] = await db.select().from(lists).where(eq(lists.id, id));
    return list || undefined;
  }

  async getSpaceLists(spaceId: string): Promise<List[]> {
    return await db
      .select()
      .from(lists)
      .where(eq(lists.spaceId, spaceId))
      .orderBy(asc(lists.createdAt));
  }

  async getFolderLists(folderId: string): Promise<List[]> {
    return await db
      .select()
      .from(lists)
      .where(eq(lists.folderId, folderId))
      .orderBy(asc(lists.createdAt));
  }

  async deleteList(id: string): Promise<void> {
    await db.delete(lists).where(eq(lists.id, id));
  }

  // Task operations
  async createTask(taskData: InsertTask, creatorId: string): Promise<Task> {
    const [task] = await db
      .insert(tasks)
      .values({ ...taskData, creatorId })
      .returning();
    return task;
  }

  async getTask(id: string): Promise<Task | undefined> {
    const [task] = await db.select().from(tasks).where(eq(tasks.id, id));
    return task || undefined;
  }

  async getListTasks(listId: string): Promise<Task[]> {
    return await db
      .select()
      .from(tasks)
      .where(eq(tasks.listId, listId))
      .orderBy(asc(tasks.position), desc(tasks.createdAt));
  }

  async getUserTasks(userId: string, workspaceId: string): Promise<Task[]> {
    // Get all lists in the workspace
    const workspaceSpaces = await this.getWorkspaceSpaces(workspaceId);
    const spaceIds = workspaceSpaces.map((s) => s.id);

    if (spaceIds.length === 0) return [];

    const allLists = await db
      .select()
      .from(lists)
      .where(inArray(lists.spaceId, spaceIds));

    if (allLists.length === 0) return [];

    const listIds = allLists.map((l) => l.id);

    // Get tasks assigned to user in those lists
    return await db
      .select()
      .from(tasks)
      .where(and(eq(tasks.assigneeId, userId), inArray(tasks.listId, listIds)))
      .orderBy(desc(tasks.createdAt));
  }

  async updateTask(id: string, data: UpdateTask): Promise<Task | undefined> {
    const [updated] = await db
      .update(tasks)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(tasks.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteTask(id: string): Promise<void> {
    await db.delete(tasks).where(eq(tasks.id, id));
  }

  // Tag operations
  async createTag(tagData: InsertTag): Promise<Tag> {
    const [tag] = await db.insert(tags).values(tagData).returning();
    return tag;
  }

  async getWorkspaceTags(workspaceId: string): Promise<Tag[]> {
    return await db
      .select()
      .from(tags)
      .where(eq(tags.workspaceId, workspaceId))
      .orderBy(asc(tags.name));
  }

  async addTaskTag(taskId: string, tagId: string): Promise<void> {
    await db.insert(taskTags).values({ taskId, tagId });
  }

  async removeTaskTag(taskId: string, tagId: string): Promise<void> {
    await db
      .delete(taskTags)
      .where(and(eq(taskTags.taskId, taskId), eq(taskTags.tagId, tagId)));
  }

  // Custom field operations
  async createCustomField(fieldData: InsertCustomField): Promise<CustomField> {
    const [field] = await db.insert(customFields).values(fieldData).returning();
    return field;
  }

  async getListCustomFields(listId: string): Promise<CustomField[]> {
    return await db
      .select()
      .from(customFields)
      .where(eq(customFields.listId, listId))
      .orderBy(asc(customFields.createdAt));
  }

  async setCustomFieldValue(valueData: InsertCustomFieldValue): Promise<CustomFieldValue> {
    // Check if value exists
    const existing = await db
      .select()
      .from(customFieldValues)
      .where(
        and(
          eq(customFieldValues.taskId, valueData.taskId),
          eq(customFieldValues.customFieldId, valueData.customFieldId)
        )
      );

    if (existing.length > 0) {
      // Update existing
      const [updated] = await db
        .update(customFieldValues)
        .set({ value: valueData.value, updatedAt: new Date() })
        .where(eq(customFieldValues.id, existing[0].id))
        .returning();
      return updated;
    } else {
      // Insert new
      const [created] = await db.insert(customFieldValues).values(valueData).returning();
      return created;
    }
  }

  async deleteCustomField(id: string): Promise<void> {
    await db.delete(customFields).where(eq(customFields.id, id));
  }

  // Comment operations
  async createComment(commentData: InsertComment, userId: string): Promise<Comment> {
    const [comment] = await db
      .insert(comments)
      .values({ ...commentData, userId })
      .returning();
    return comment;
  }

  async getTaskComments(taskId: string): Promise<Comment[]> {
    return await db
      .select()
      .from(comments)
      .where(eq(comments.taskId, taskId))
      .orderBy(asc(comments.createdAt));
  }

  async deleteComment(id: string): Promise<void> {
    await db.delete(comments).where(eq(comments.id, id));
  }

  // Task dependency operations
  async addTaskDependency(taskId: string, dependsOnTaskId: string): Promise<void> {
    await db.insert(taskDependencies).values({ taskId, dependsOnTaskId });
  }

  async removeTaskDependency(taskId: string, dependsOnTaskId: string): Promise<void> {
    await db
      .delete(taskDependencies)
      .where(
        and(
          eq(taskDependencies.taskId, taskId),
          eq(taskDependencies.dependsOnTaskId, dependsOnTaskId)
        )
      );
  }
}

export const storage: IStorage = hasDatabaseUrl ? new DatabaseStorage() : new MemStorage();
