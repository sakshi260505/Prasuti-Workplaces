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
import { db } from "./db";
import { eq, and, desc, asc, inArray } from "drizzle-orm";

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

export const storage = new DatabaseStorage();
