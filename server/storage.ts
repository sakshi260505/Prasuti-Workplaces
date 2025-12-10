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
  taskAssignees,
  customFields,
  customFieldValues,
  comments,
  taskDependencies,
  taskChecklistItems,
  chatChannels,
  chatChannelMembers,
  chatMessages,
  brainConversations,
  brainMessages,
  workflows,
  workflowTasks,
  workflowExecutions,
  taskExecutions,
  scheduledWorkflows,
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
  type ChecklistItem,
  type InsertChecklistItem,
  type UpdateChecklistItem,
  type WorkspaceMember,
  type ChatChannel,
  type InsertChatChannel,
  type ChatChannelMember,
  type ChatMessage,
  type InsertChatMessage,
  type BrainConversation,
  type InsertBrainConversation,
  type BrainMessage,
  type InsertBrainMessage,
  goals,
  goalTasks,
  type Goal,
  type InsertGoal,
  type Workflow,
  type InsertWorkflow,
  type WorkflowTask,
  type InsertWorkflowTask,
  type WorkflowExecution,
  type TaskExecution,
  type ScheduledWorkflow,
  type InsertScheduledWorkflow,
  type TaskAssignee,
} from "@shared/schema";
import { getDb, hasDatabaseUrl } from "./db";
import { eq, and, desc, asc, inArray, or, sql } from "drizzle-orm";

function db() {
  return getDb();
}

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
}

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUsersByIds(ids: string[]): Promise<Map<string, User>>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUser(id: string, data: { firstName?: string; lastName?: string }): Promise<User | undefined>;

  // Workspace operations
  createWorkspace(workspace: InsertWorkspace, ownerId: string): Promise<Workspace>;
  getWorkspace(id: string): Promise<Workspace | undefined>;
  getUserWorkspaces(userId: string): Promise<Workspace[]>;
  getCurrentWorkspace(userId: string): Promise<Workspace | undefined>;
  updateWorkspace(id: string, data: { name?: string }): Promise<Workspace | undefined>;
  addWorkspaceMember(workspaceId: string, userId: string, role?: string): Promise<WorkspaceMember>;
  getWorkspaceMembers(workspaceId: string): Promise<WorkspaceMember[]>;
  removeWorkspaceMember(workspaceId: string, memberId: string): Promise<void>;
  getOrCreateInboxList(workspaceId: string): Promise<List>;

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
  getTaskSubtasks(parentTaskId: string): Promise<Task[]>;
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
  getTaskDependencies(taskId: string): Promise<{ id: string; taskId: string; dependsOnTaskId: string; createdAt: Date | null }[]>;
  getTaskDependents(taskId: string): Promise<{ id: string; taskId: string; dependsOnTaskId: string; createdAt: Date | null }[]>;

  // Checklist item operations
  createChecklistItem(item: InsertChecklistItem): Promise<ChecklistItem>;
  getTaskChecklistItems(taskId: string): Promise<ChecklistItem[]>;
  updateChecklistItem(id: string, data: UpdateChecklistItem): Promise<ChecklistItem | undefined>;
  deleteChecklistItem(id: string): Promise<void>;

  // Task assignee operations
  addTaskAssignee(taskId: string, userId: string): Promise<TaskAssignee>;
  removeTaskAssignee(taskId: string, userId: string): Promise<void>;
  getTaskAssignees(taskId: string): Promise<TaskAssignee[]>;
  setTaskAssignees(taskId: string, userIds: string[]): Promise<TaskAssignee[]>;

  // Chat channel operations
  createChatChannel(channel: InsertChatChannel, createdBy: string): Promise<ChatChannel>;
  getChatChannel(id: string): Promise<ChatChannel | undefined>;
  getWorkspaceChatChannels(workspaceId: string, userId: string): Promise<ChatChannel[]>;
  addChannelMember(channelId: string, userId: string): Promise<ChatChannelMember>;
  removeChannelMember(channelId: string, userId: string): Promise<void>;
  getChannelMembers(channelId: string): Promise<ChatChannelMember[]>;

  // Chat message operations
  createChatMessage(message: InsertChatMessage, userId: string): Promise<ChatMessage>;
  getChannelMessages(channelId: string, limit?: number): Promise<ChatMessage[]>;
  deleteChatMessage(id: string): Promise<void>;

  // Brain conversation operations
  createBrainConversation(conversation: InsertBrainConversation, userId: string): Promise<BrainConversation>;
  getBrainConversation(id: string): Promise<BrainConversation | undefined>;
  getUserBrainConversations(userId: string): Promise<BrainConversation[]>;
  deleteBrainConversation(id: string): Promise<void>;

  // Brain message operations
  createBrainMessage(message: InsertBrainMessage): Promise<BrainMessage>;
  getConversationMessages(conversationId: string): Promise<BrainMessage[]>;
  deleteBrainMessage(id: string): Promise<void>;

  // Goal operations
  createGoal(goal: InsertGoal, ownerId: string): Promise<Goal>;
  getGoal(id: string): Promise<Goal | undefined>;
  getWorkspaceGoals(workspaceId: string): Promise<Goal[]>;
  updateGoal(id: string, data: Partial<InsertGoal>): Promise<Goal | undefined>;
  deleteGoal(id: string): Promise<void>;
  addGoalTask(goalId: string, taskId: string): Promise<void>;
  removeGoalTask(goalId: string, taskId: string): Promise<void>;
  getGoalTasks(goalId: string): Promise<string[]>;

  // Workflow operations
  createWorkflow(workflow: any, createdBy: string): Promise<any>;
  getWorkflow(id: string): Promise<any | undefined>;
  getWorkspaceWorkflows(workspaceId: string): Promise<any[]>;
  updateWorkflow(id: string, data: any): Promise<any | undefined>;
  deleteWorkflow(id: string): Promise<void>;

  // Workflow task operations
  createWorkflowTask(task: any): Promise<any>;
  getWorkflowTasks(workflowId: string): Promise<any[]>;
  updateWorkflowTask(id: string, data: any): Promise<any | undefined>;
  deleteWorkflowTask(id: string): Promise<void>;

  // Workflow execution operations
  createWorkflowExecution(workflowId: string, triggeredBy: string): Promise<any>;
  getWorkflowExecution(id: string): Promise<any | undefined>;
  getWorkflowExecutions(workflowId: string, limit?: number): Promise<any[]>;
  updateWorkflowExecution(id: string, data: any): Promise<any | undefined>;

  // Task execution operations
  createTaskExecution(workflowExecutionId: string, workflowTaskId: string): Promise<any>;
  updateTaskExecution(id: string, data: any): Promise<any | undefined>;
  getExecutionTasks(workflowExecutionId: string): Promise<any[]>;

  // Scheduled workflow operations
  createScheduledWorkflow(schedule: any, createdBy: string): Promise<any>;
  getScheduledWorkflow(id: string): Promise<any | undefined>;
  getWorkspaceScheduledWorkflows(workspaceId: string): Promise<any[]>;
  updateScheduledWorkflow(id: string, data: any): Promise<any | undefined>;
  deleteScheduledWorkflow(id: string): Promise<void>;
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
  private taskAssigneesMap: Map<string, TaskAssignee> = new Map();
  private customFields: Map<string, CustomField> = new Map();
  private customFieldValues: Map<string, CustomFieldValue> = new Map();
  private comments: Map<string, Comment> = new Map();
  private taskDependencies: Map<string, { id: string; taskId: string; dependsOnTaskId: string; createdAt: Date | null }> = new Map();
  private checklistItems: Map<string, ChecklistItem> = new Map();
  private chatChannels: Map<string, ChatChannel> = new Map();
  private chatChannelMembers: Map<string, ChatChannelMember> = new Map();
  private chatMessages: Map<string, ChatMessage> = new Map();
  private brainConversations: Map<string, BrainConversation> = new Map();
  private brainMessages: Map<string, BrainMessage> = new Map();
  private goals: Map<string, Goal> = new Map();
  private goalTasks: Map<string, { id: string; goalId: string; taskId: string }> = new Map();
  private workflows: Map<string, Workflow> = new Map();
  private workflowTasks: Map<string, WorkflowTask> = new Map();
  private workflowExecutions: Map<string, WorkflowExecution> = new Map();
  private taskExecutions: Map<string, TaskExecution> = new Map();
  private scheduledWorkflows: Map<string, ScheduledWorkflow> = new Map();

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUsersByIds(ids: string[]): Promise<Map<string, User>> {
    const result = new Map<string, User>();
    for (const id of ids) {
      const user = this.users.get(id);
      if (user) {
        result.set(id, user);
      }
    }
    return result;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const userId = userData.id || generateId();
    const existing = this.users.get(userId);
    const user: User = {
      id: userId,
      email: userData.email ?? null,
      firstName: userData.firstName ?? null,
      lastName: userData.lastName ?? null,
      profileImageUrl: userData.profileImageUrl ?? null,
      createdAt: existing?.createdAt || new Date(),
      updatedAt: new Date(),
    };
    this.users.set(user.id, user);
    return user;
  }

  async updateUser(id: string, data: { firstName?: string; lastName?: string }): Promise<User | undefined> {
    const user = this.users.get(id);
    if (!user) return undefined;
    const updated: User = {
      ...user,
      ...data,
      updatedAt: new Date(),
    };
    this.users.set(id, updated);
    return updated;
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

  async updateWorkspace(id: string, data: { name?: string }): Promise<Workspace | undefined> {
    const workspace = this.workspaces.get(id);
    if (!workspace) return undefined;
    const updated: Workspace = {
      ...workspace,
      ...data,
      updatedAt: new Date(),
    };
    this.workspaces.set(id, updated);
    return updated;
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

  // Bug #19 fix: Verify member belongs to the workspace before deletion
  async removeWorkspaceMember(workspaceId: string, memberId: string): Promise<void> {
    const member = this.workspaceMembers.get(memberId);
    if (member && member.workspaceId === workspaceId) {
      this.workspaceMembers.delete(memberId);
    }
  }

  async getOrCreateInboxList(workspaceId: string): Promise<List> {
    const existingSpaces = await this.getWorkspaceSpaces(workspaceId);
    const inboxSpace = existingSpaces.find(s => s.name === "Inbox");
    
    if (inboxSpace) {
      const spaceLists = await this.getSpaceLists(inboxSpace.id);
      const inboxList = spaceLists.find(l => l.name === "Tasks");
      if (inboxList) {
        return inboxList;
      }
      return await this.createList({ name: "Tasks", spaceId: inboxSpace.id });
    }
    
    const newInboxSpace = await this.createSpace({ name: "Inbox", workspaceId, color: "#6366F1" });
    return await this.createList({ name: "Tasks", spaceId: newInboxSpace.id });
  }

  async createSpace(spaceData: InsertSpace): Promise<Space> {
    const id = generateId();
    const space: Space = {
      id,
      name: spaceData.name,
      workspaceId: spaceData.workspaceId,
      color: spaceData.color ?? "#7B68EE",
      isPrivate: spaceData.isPrivate ?? false,
      isFavorite: spaceData.isFavorite ?? false,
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
      .sort((a, b) => (a.createdAt?.getTime() || 0) - (b.createdAt?.getTime() || 0));
  }

  async updateSpace(id: string, data: Partial<InsertSpace>): Promise<Space | undefined> {
    const space = this.spaces.get(id);
    if (!space) return undefined;
    const updated = { ...space, ...data, updatedAt: new Date() };
    this.spaces.set(id, updated);
    return updated;
  }

  async deleteSpace(id: string): Promise<void> {
    // Cascade delete folders in this space
    const folders = await this.getSpaceFolders(id);
    for (const folder of folders) {
      await this.deleteFolder(folder.id);
    }
    
    // Cascade delete lists directly in this space
    const lists = await this.getSpaceLists(id);
    for (const list of lists) {
      await this.deleteList(list.id);
    }
    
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
      .sort((a, b) => (a.createdAt?.getTime() || 0) - (b.createdAt?.getTime() || 0));
  }

  async deleteFolder(id: string): Promise<void> {
    // Cascade delete lists in this folder
    const lists = await this.getFolderLists(id);
    for (const list of lists) {
      await this.deleteList(list.id);
    }
    
    this.folders.delete(id);
  }

  async createList(listData: InsertList): Promise<List> {
    const id = generateId();
    const list: List = {
      id,
      name: listData.name,
      spaceId: listData.spaceId ?? null,
      folderId: listData.folderId ?? null,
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
      .sort((a, b) => (a.createdAt?.getTime() || 0) - (b.createdAt?.getTime() || 0));
  }

  async getFolderLists(folderId: string): Promise<List[]> {
    return Array.from(this.lists.values())
      .filter(l => l.folderId === folderId)
      .sort((a, b) => (a.createdAt?.getTime() || 0) - (b.createdAt?.getTime() || 0));
  }

  async deleteList(id: string): Promise<void> {
    // Cascade delete tasks in this list
    const tasks = await this.getListTasks(id);
    for (const task of tasks) {
      await this.deleteTask(task.id);
    }
    
    // Delete custom fields for this list
    const customFields = Array.from(this.customFields.values())
      .filter(cf => cf.listId === id);
    for (const cf of customFields) {
      await this.deleteCustomField(cf.id);
    }
    
    this.lists.delete(id);
  }

  async createTask(taskData: InsertTask, creatorId: string): Promise<Task> {
    if (!taskData.listId) {
      throw new Error("listId is required to create a task");
    }
    const id = generateId();
    const task: Task = {
      id,
      name: taskData.name,
      description: taskData.description ?? null,
      listId: taskData.listId,
      parentTaskId: taskData.parentTaskId ?? null,
      status: taskData.status ?? "todo",
      priority: taskData.priority ?? "normal",
      dueDate: taskData.dueDate ?? null,
      assigneeId: taskData.assigneeId ?? null,
      position: taskData.position ?? 0,
      timeEstimate: taskData.timeEstimate ?? null,
      timeSpent: taskData.timeSpent ?? 0,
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
      .sort((a, b) => (a.position || 0) - (b.position || 0) || (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));
  }

  async getTaskSubtasks(parentTaskId: string): Promise<Task[]> {
    return Array.from(this.tasks.values())
      .filter(t => t.parentTaskId === parentTaskId)
      .sort((a, b) => (a.position || 0) - (b.position || 0) || (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));
  }

  async getUserTasks(userId: string, workspaceId: string): Promise<Task[]> {
    const workspaceSpaces = await this.getWorkspaceSpaces(workspaceId);
    const spaceIds = workspaceSpaces.map(s => s.id);
    
    // Get lists directly in spaces
    const spaceLists = Array.from(this.lists.values())
      .filter(l => l.spaceId && spaceIds.includes(l.spaceId));
    
    // Get folders in the workspace spaces
    const workspaceFolders = Array.from(this.folders.values())
      .filter(f => spaceIds.includes(f.spaceId));
    const folderIds = workspaceFolders.map(f => f.id);
    
    // Get lists inside folders
    const folderLists = Array.from(this.lists.values())
      .filter(l => l.folderId && folderIds.includes(l.folderId));
    
    // Combine all lists
    const allLists = [...spaceLists, ...folderLists];
    const listIds = allLists.map(l => l.id);
    
    // Get tasks where user is in taskAssignees junction table or is the legacy assigneeId
    const taskAssigneeEntries = Array.from(this.taskAssigneesMap.values())
      .filter(ta => ta.userId === userId);
    const taskIdsFromAssignees = taskAssigneeEntries.map(ta => ta.taskId);
    
    return Array.from(this.tasks.values())
      .filter(t => 
        listIds.includes(t.listId) && 
        (t.assigneeId === userId || taskIdsFromAssignees.includes(t.id))
      )
      .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));
  }

  async updateTask(id: string, data: UpdateTask): Promise<Task | undefined> {
    const task = this.tasks.get(id);
    if (!task) return undefined;
    const updated = { ...task, ...data, updatedAt: new Date() };
    this.tasks.set(id, updated);
    return updated;
  }

  // Bug #11 fix: Check task exists before cascade deletion to prevent race conditions
  async deleteTask(id: string): Promise<void> {
    // Early return if task doesn't exist (handles concurrent deletion)
    if (!this.tasks.has(id)) return;
    
    // Cascade delete subtasks first
    const subtasks = await this.getTaskSubtasks(id);
    for (const subtask of subtasks) {
      await this.deleteTask(subtask.id);
    }
    
    // Delete task comments
    const comments = await this.getTaskComments(id);
    for (const comment of comments) {
      await this.deleteComment(comment.id);
    }
    
    // Delete checklist items
    const checklistItems = await this.getTaskChecklistItems(id);
    for (const item of checklistItems) {
      await this.deleteChecklistItem(item.id);
    }
    
    // Delete task tags
    const taskTagEntries = Array.from(this.taskTags.entries())
      .filter(([_, tt]) => tt.taskId === id);
    for (const [key] of taskTagEntries) {
      this.taskTags.delete(key);
    }
    
    // Delete task assignees
    const taskAssigneeEntries = Array.from(this.taskAssigneesMap.entries())
      .filter(([_, ta]) => ta.taskId === id);
    for (const [key] of taskAssigneeEntries) {
      this.taskAssigneesMap.delete(key);
    }
    
    // Delete task dependencies (both directions)
    const dependencyEntries = Array.from(this.taskDependencies.entries())
      .filter(([_, td]) => td.taskId === id || td.dependsOnTaskId === id);
    for (const [key] of dependencyEntries) {
      this.taskDependencies.delete(key);
    }
    
    // Delete custom field values for this task
    const customFieldValueEntries = Array.from(this.customFieldValues.entries())
      .filter(([_, cfv]) => cfv.taskId === id);
    for (const [key] of customFieldValueEntries) {
      this.customFieldValues.delete(key);
    }
    
    // Delete goal task associations
    const goalTaskEntries = Array.from(this.goalTasks.entries())
      .filter(([_, gt]) => gt.taskId === id);
    for (const [key] of goalTaskEntries) {
      this.goalTasks.delete(key);
    }
    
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
      name: fieldData.name,
      type: fieldData.type,
      listId: fieldData.listId,
      options: fieldData.options ?? null,
      createdAt: new Date(),
    };
    this.customFields.set(id, field);
    return field;
  }

  async getListCustomFields(listId: string): Promise<CustomField[]> {
    return Array.from(this.customFields.values())
      .filter(f => f.listId === listId)
      .sort((a, b) => (a.createdAt?.getTime() || 0) - (b.createdAt?.getTime() || 0));
  }

  async setCustomFieldValue(valueData: InsertCustomFieldValue): Promise<CustomFieldValue> {
    const existing = Array.from(this.customFieldValues.values())
      .find(v => v.taskId === valueData.taskId && v.customFieldId === valueData.customFieldId);
    
    if (existing) {
      const updated: CustomFieldValue = { 
        ...existing, 
        value: valueData.value ?? null, 
        updatedAt: new Date() 
      };
      this.customFieldValues.set(existing.id, updated);
      return updated;
    } else {
      const id = generateId();
      const created: CustomFieldValue = {
        id,
        taskId: valueData.taskId,
        customFieldId: valueData.customFieldId,
        value: valueData.value ?? null,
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
    this.taskDependencies.set(id, { id, taskId, dependsOnTaskId, createdAt: new Date() });
  }

  async removeTaskDependency(taskId: string, dependsOnTaskId: string): Promise<void> {
    const entry = Array.from(this.taskDependencies.entries())
      .find(([_, td]) => td.taskId === taskId && td.dependsOnTaskId === dependsOnTaskId);
    if (entry) {
      this.taskDependencies.delete(entry[0]);
    }
  }

  async getTaskDependencies(taskId: string): Promise<{ id: string; taskId: string; dependsOnTaskId: string; createdAt: Date | null }[]> {
    return Array.from(this.taskDependencies.values())
      .filter(td => td.taskId === taskId);
  }

  async getTaskDependents(taskId: string): Promise<{ id: string; taskId: string; dependsOnTaskId: string; createdAt: Date | null }[]> {
    return Array.from(this.taskDependencies.values())
      .filter(td => td.dependsOnTaskId === taskId);
  }

  async createChecklistItem(itemData: InsertChecklistItem): Promise<ChecklistItem> {
    const id = generateId();
    const item: ChecklistItem = {
      id,
      taskId: itemData.taskId,
      content: itemData.content,
      isCompleted: itemData.isCompleted ?? false,
      position: itemData.position ?? 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.checklistItems.set(id, item);
    return item;
  }

  async getTaskChecklistItems(taskId: string): Promise<ChecklistItem[]> {
    return Array.from(this.checklistItems.values())
      .filter(item => item.taskId === taskId)
      .sort((a, b) => (a.position || 0) - (b.position || 0));
  }

  async updateChecklistItem(id: string, data: UpdateChecklistItem): Promise<ChecklistItem | undefined> {
    const item = this.checklistItems.get(id);
    if (!item) return undefined;
    const updated = { ...item, ...data, updatedAt: new Date() };
    this.checklistItems.set(id, updated);
    return updated;
  }

  async deleteChecklistItem(id: string): Promise<void> {
    this.checklistItems.delete(id);
  }

  async addTaskAssignee(taskId: string, userId: string): Promise<TaskAssignee> {
    const id = generateId();
    const assignee: TaskAssignee = {
      id,
      taskId,
      userId,
      createdAt: new Date(),
    };
    this.taskAssigneesMap.set(id, assignee);
    return assignee;
  }

  async removeTaskAssignee(taskId: string, userId: string): Promise<void> {
    const entry = Array.from(this.taskAssigneesMap.entries())
      .find(([_, a]) => a.taskId === taskId && a.userId === userId);
    if (entry) {
      this.taskAssigneesMap.delete(entry[0]);
    }
  }

  async getTaskAssignees(taskId: string): Promise<TaskAssignee[]> {
    return Array.from(this.taskAssigneesMap.values())
      .filter(a => a.taskId === taskId);
  }

  async setTaskAssignees(taskId: string, userIds: string[]): Promise<TaskAssignee[]> {
    const currentAssignees = await this.getTaskAssignees(taskId);
    for (const assignee of currentAssignees) {
      this.taskAssigneesMap.delete(assignee.id);
    }
    const newAssignees: TaskAssignee[] = [];
    for (const userId of userIds) {
      const assignee = await this.addTaskAssignee(taskId, userId);
      newAssignees.push(assignee);
    }
    return newAssignees;
  }

  async createChatChannel(channelData: InsertChatChannel, createdBy: string): Promise<ChatChannel> {
    const id = generateId();
    const channel: ChatChannel = {
      id,
      name: channelData.name,
      description: channelData.description ?? null,
      workspaceId: channelData.workspaceId,
      isPrivate: channelData.isPrivate ?? false,
      isDirect: channelData.isDirect ?? false,
      createdBy,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.chatChannels.set(id, channel);
    await this.addChannelMember(id, createdBy);
    return channel;
  }

  async getChatChannel(id: string): Promise<ChatChannel | undefined> {
    return this.chatChannels.get(id);
  }

  async getWorkspaceChatChannels(workspaceId: string, userId: string): Promise<ChatChannel[]> {
    const userMemberships = Array.from(this.chatChannelMembers.values())
      .filter(m => m.userId === userId)
      .map(m => m.channelId);
    
    return Array.from(this.chatChannels.values())
      .filter(c => c.workspaceId === workspaceId && userMemberships.includes(c.id))
      .sort((a, b) => b.updatedAt!.getTime() - a.updatedAt!.getTime());
  }

  async addChannelMember(channelId: string, userId: string): Promise<ChatChannelMember> {
    const id = generateId();
    const member: ChatChannelMember = {
      id,
      channelId,
      userId,
      joinedAt: new Date(),
    };
    this.chatChannelMembers.set(id, member);
    return member;
  }

  async removeChannelMember(channelId: string, userId: string): Promise<void> {
    const entry = Array.from(this.chatChannelMembers.entries())
      .find(([_, m]) => m.channelId === channelId && m.userId === userId);
    if (entry) {
      this.chatChannelMembers.delete(entry[0]);
    }
  }

  async getChannelMembers(channelId: string): Promise<ChatChannelMember[]> {
    return Array.from(this.chatChannelMembers.values())
      .filter(m => m.channelId === channelId);
  }

  async createChatMessage(messageData: InsertChatMessage, userId: string): Promise<ChatMessage> {
    const id = generateId();
    const message: ChatMessage = {
      id,
      ...messageData,
      userId,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.chatMessages.set(id, message);

    const channel = this.chatChannels.get(messageData.channelId);
    if (channel) {
      channel.updatedAt = new Date();
      this.chatChannels.set(channel.id, channel);
    }

    return message;
  }

  async getChannelMessages(channelId: string, limit: number = 100): Promise<ChatMessage[]> {
    return Array.from(this.chatMessages.values())
      .filter(m => m.channelId === channelId)
      .sort((a, b) => a.createdAt!.getTime() - b.createdAt!.getTime())
      .slice(-limit);
  }

  async deleteChatMessage(id: string): Promise<void> {
    this.chatMessages.delete(id);
  }

  // Brain conversation operations
  async createBrainConversation(conversationData: InsertBrainConversation, userId: string): Promise<BrainConversation> {
    const id = generateId();
    const conversation: BrainConversation = {
      id,
      ...conversationData,
      userId,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.brainConversations.set(id, conversation);
    return conversation;
  }

  async getBrainConversation(id: string): Promise<BrainConversation | undefined> {
    return this.brainConversations.get(id);
  }

  async getUserBrainConversations(userId: string): Promise<BrainConversation[]> {
    return Array.from(this.brainConversations.values())
      .filter((c) => c.userId === userId)
      .sort((a, b) => (b.updatedAt?.getTime() || 0) - (a.updatedAt?.getTime() || 0));
  }

  async deleteBrainConversation(id: string): Promise<void> {
    this.brainConversations.delete(id);
    Array.from(this.brainMessages.entries())
      .filter(([_, msg]) => msg.conversationId === id)
      .forEach(([msgId]) => this.brainMessages.delete(msgId));
  }

  // Brain message operations
  async createBrainMessage(messageData: InsertBrainMessage): Promise<BrainMessage> {
    const id = generateId();
    const message: BrainMessage = {
      id,
      ...messageData,
      createdAt: new Date(),
    };
    this.brainMessages.set(id, message);

    // Update conversation updatedAt
    const conversation = this.brainConversations.get(messageData.conversationId);
    if (conversation) {
      conversation.updatedAt = new Date();
      this.brainConversations.set(conversation.id, conversation);
    }

    return message;
  }

  async getConversationMessages(conversationId: string): Promise<BrainMessage[]> {
    return Array.from(this.brainMessages.values())
      .filter((m) => m.conversationId === conversationId)
      .sort((a, b) => (a.createdAt?.getTime() || 0) - (b.createdAt?.getTime() || 0));
  }

  async deleteBrainMessage(id: string): Promise<void> {
    this.brainMessages.delete(id);
  }

  // Goal operations
  async createGoal(goalData: InsertGoal, ownerId: string): Promise<Goal> {
    const id = generateId();
    const goal: Goal = {
      id,
      name: goalData.name,
      description: goalData.description ?? null,
      workspaceId: goalData.workspaceId,
      targetValue: goalData.targetValue,
      currentValue: goalData.currentValue ?? 0,
      unit: goalData.unit ?? null,
      dueDate: goalData.dueDate ?? null,
      status: goalData.status ?? "active",
      ownerId,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.goals.set(id, goal);
    return goal;
  }

  async getGoal(id: string): Promise<Goal | undefined> {
    return this.goals.get(id);
  }

  async getWorkspaceGoals(workspaceId: string): Promise<Goal[]> {
    return Array.from(this.goals.values())
      .filter((g) => g.workspaceId === workspaceId)
      .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));
  }

  async updateGoal(id: string, data: Partial<InsertGoal>): Promise<Goal | undefined> {
    const goal = this.goals.get(id);
    if (!goal) return undefined;
    const updated: Goal = {
      ...goal,
      ...data,
      updatedAt: new Date(),
    };
    this.goals.set(id, updated);
    return updated;
  }

  async deleteGoal(id: string): Promise<void> {
    this.goals.delete(id);
    Array.from(this.goalTasks.entries())
      .filter(([_, gt]) => gt.goalId === id)
      .forEach(([gtId]) => this.goalTasks.delete(gtId));
  }

  async addGoalTask(goalId: string, taskId: string): Promise<void> {
    const id = generateId();
    this.goalTasks.set(id, { id, goalId, taskId });
  }

  async removeGoalTask(goalId: string, taskId: string): Promise<void> {
    const entry = Array.from(this.goalTasks.entries()).find(
      ([_, gt]) => gt.goalId === goalId && gt.taskId === taskId
    );
    if (entry) {
      this.goalTasks.delete(entry[0]);
    }
  }

  async getGoalTasks(goalId: string): Promise<string[]> {
    return Array.from(this.goalTasks.values())
      .filter((gt) => gt.goalId === goalId)
      .map((gt) => gt.taskId);
  }

  // Workflow operations
  async createWorkflow(workflowData: InsertWorkflow, createdBy: string): Promise<Workflow> {
    const id = generateId();
    const workflow: Workflow = {
      id,
      name: workflowData.name,
      description: workflowData.description ?? null,
      workspaceId: workflowData.workspaceId,
      createdBy,
      mode: workflowData.mode ?? "sequential",
      isActive: workflowData.isActive ?? true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.workflows.set(id, workflow);
    return workflow;
  }

  async getWorkflow(id: string): Promise<Workflow | undefined> {
    return this.workflows.get(id);
  }

  async getWorkspaceWorkflows(workspaceId: string): Promise<Workflow[]> {
    return Array.from(this.workflows.values())
      .filter((w) => w.workspaceId === workspaceId)
      .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));
  }

  async updateWorkflow(id: string, data: Partial<InsertWorkflow>): Promise<Workflow | undefined> {
    const workflow = this.workflows.get(id);
    if (!workflow) return undefined;
    const updated: Workflow = {
      ...workflow,
      ...data,
      updatedAt: new Date(),
    };
    this.workflows.set(id, updated);
    return updated;
  }

  async deleteWorkflow(id: string): Promise<void> {
    this.workflows.delete(id);
    Array.from(this.workflowTasks.entries())
      .filter(([_, wt]) => wt.workflowId === id)
      .forEach(([wtId]) => this.workflowTasks.delete(wtId));
  }

  // Workflow task operations
  async createWorkflowTask(taskData: InsertWorkflowTask): Promise<WorkflowTask> {
    const id = generateId();
    const task: WorkflowTask = {
      id,
      workflowId: taskData.workflowId,
      name: taskData.name,
      type: taskData.type,
      command: taskData.command ?? null,
      packages: taskData.packages ?? null,
      targetWorkflowId: taskData.targetWorkflowId ?? null,
      position: taskData.position ?? 0,
      timeout: taskData.timeout ?? 120000,
      continueOnError: taskData.continueOnError ?? false,
      createdAt: new Date(),
    };
    this.workflowTasks.set(id, task);
    return task;
  }

  async getWorkflowTasks(workflowId: string): Promise<WorkflowTask[]> {
    return Array.from(this.workflowTasks.values())
      .filter((wt) => wt.workflowId === workflowId)
      .sort((a, b) => a.position - b.position);
  }

  async updateWorkflowTask(id: string, data: Partial<InsertWorkflowTask>): Promise<WorkflowTask | undefined> {
    const task = this.workflowTasks.get(id);
    if (!task) return undefined;
    const updated: WorkflowTask = {
      ...task,
      ...data,
    };
    this.workflowTasks.set(id, updated);
    return updated;
  }

  async deleteWorkflowTask(id: string): Promise<void> {
    this.workflowTasks.delete(id);
  }

  // Workflow execution operations
  async createWorkflowExecution(workflowId: string, triggeredBy: string): Promise<WorkflowExecution> {
    const id = generateId();
    const execution: WorkflowExecution = {
      id,
      workflowId,
      triggeredBy,
      status: "pending",
      startedAt: null,
      completedAt: null,
      error: null,
      createdAt: new Date(),
    };
    this.workflowExecutions.set(id, execution);
    return execution;
  }

  async getWorkflowExecution(id: string): Promise<WorkflowExecution | undefined> {
    return this.workflowExecutions.get(id);
  }

  async getWorkflowExecutions(workflowId: string, limit: number = 50): Promise<WorkflowExecution[]> {
    return Array.from(this.workflowExecutions.values())
      .filter((we) => we.workflowId === workflowId)
      .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0))
      .slice(0, limit);
  }

  async updateWorkflowExecution(id: string, data: Partial<WorkflowExecution>): Promise<WorkflowExecution | undefined> {
    const execution = this.workflowExecutions.get(id);
    if (!execution) return undefined;
    const updated: WorkflowExecution = {
      ...execution,
      ...data,
    };
    this.workflowExecutions.set(id, updated);
    return updated;
  }

  // Task execution operations
  async createTaskExecution(workflowExecutionId: string, workflowTaskId: string): Promise<TaskExecution> {
    const id = generateId();
    const execution: TaskExecution = {
      id,
      workflowExecutionId,
      workflowTaskId,
      status: "pending",
      output: null,
      error: null,
      exitCode: null,
      startedAt: null,
      completedAt: null,
      createdAt: new Date(),
    };
    this.taskExecutions.set(id, execution);
    return execution;
  }

  async updateTaskExecution(id: string, data: Partial<TaskExecution>): Promise<TaskExecution | undefined> {
    const execution = this.taskExecutions.get(id);
    if (!execution) return undefined;
    const updated: TaskExecution = {
      ...execution,
      ...data,
    };
    this.taskExecutions.set(id, updated);
    return updated;
  }

  async getExecutionTasks(workflowExecutionId: string): Promise<TaskExecution[]> {
    return Array.from(this.taskExecutions.values())
      .filter((te) => te.workflowExecutionId === workflowExecutionId)
      .sort((a, b) => (a.createdAt?.getTime() || 0) - (b.createdAt?.getTime() || 0));
  }

  // Scheduled workflow operations
  async createScheduledWorkflow(scheduleData: InsertScheduledWorkflow, createdBy: string): Promise<ScheduledWorkflow> {
    const id = generateId();
    const schedule: ScheduledWorkflow = {
      id,
      workflowId: scheduleData.workflowId,
      name: scheduleData.name,
      cronExpression: scheduleData.cronExpression,
      description: scheduleData.description ?? null,
      isActive: scheduleData.isActive ?? true,
      lastRunAt: null,
      nextRunAt: null,
      createdBy,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.scheduledWorkflows.set(id, schedule);
    return schedule;
  }

  async getScheduledWorkflow(id: string): Promise<ScheduledWorkflow | undefined> {
    return this.scheduledWorkflows.get(id);
  }

  async getWorkspaceScheduledWorkflows(workspaceId: string): Promise<ScheduledWorkflow[]> {
    const workflowIds = Array.from(this.workflows.values())
      .filter((w) => w.workspaceId === workspaceId)
      .map((w) => w.id);
    
    return Array.from(this.scheduledWorkflows.values())
      .filter((sw) => workflowIds.includes(sw.workflowId))
      .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));
  }

  async updateScheduledWorkflow(id: string, data: Partial<InsertScheduledWorkflow>): Promise<ScheduledWorkflow | undefined> {
    const schedule = this.scheduledWorkflows.get(id);
    if (!schedule) return undefined;
    const updated: ScheduledWorkflow = {
      ...schedule,
      ...data,
      updatedAt: new Date(),
    };
    this.scheduledWorkflows.set(id, updated);
    return updated;
  }

  async deleteScheduledWorkflow(id: string): Promise<void> {
    this.scheduledWorkflows.delete(id);
  }
}

class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db().select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUsersByIds(ids: string[]): Promise<Map<string, User>> {
    const result = new Map<string, User>();
    if (ids.length === 0) return result;
    const userList = await db().select().from(users).where(inArray(users.id, ids));
    for (const user of userList) {
      result.set(user.id, user);
    }
    return result;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const normalizedData = {
      id: userData.id || generateId(),
      email: userData.email ?? null,
      firstName: userData.firstName ?? null,
      lastName: userData.lastName ?? null,
      profileImageUrl: userData.profileImageUrl ?? null,
    };
    
    const [user] = await db()
      .insert(users)
      .values(normalizedData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...normalizedData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async updateUser(id: string, data: { firstName?: string; lastName?: string }): Promise<User | undefined> {
    const [user] = await db()
      .update(users)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return user || undefined;
  }

  // Workspace operations
  async createWorkspace(workspaceData: InsertWorkspace, ownerId: string): Promise<Workspace> {
    const [workspace] = await db()
      .insert(workspaces)
      .values({ ...workspaceData, ownerId })
      .returning();

    // Add owner as workspace member
    await this.addWorkspaceMember(workspace.id, ownerId, "owner");

    return workspace;
  }

  async getWorkspace(id: string): Promise<Workspace | undefined> {
    const [workspace] = await db().select().from(workspaces).where(eq(workspaces.id, id));
    return workspace || undefined;
  }

  async getUserWorkspaces(userId: string): Promise<Workspace[]> {
    const members = await db()
      .select()
      .from(workspaceMembers)
      .where(eq(workspaceMembers.userId, userId));

    if (members.length === 0) return [];

    const workspaceIds = members.map((m) => m.workspaceId);
    return await db().select().from(workspaces).where(inArray(workspaces.id, workspaceIds));
  }

  async getCurrentWorkspace(userId: string): Promise<Workspace | undefined> {
    const userWorkspaces = await this.getUserWorkspaces(userId);
    return userWorkspaces[0] || undefined;
  }

  async updateWorkspace(id: string, data: { name?: string }): Promise<Workspace | undefined> {
    const [workspace] = await db()
      .update(workspaces)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(workspaces.id, id))
      .returning();
    return workspace || undefined;
  }

  async addWorkspaceMember(workspaceId: string, userId: string, role: string = "member"): Promise<WorkspaceMember> {
    const [member] = await db()
      .insert(workspaceMembers)
      .values({ workspaceId, userId, role })
      .returning();
    return member;
  }

  async getWorkspaceMembers(workspaceId: string): Promise<WorkspaceMember[]> {
    return await db()
      .select()
      .from(workspaceMembers)
      .where(eq(workspaceMembers.workspaceId, workspaceId));
  }

  async removeWorkspaceMember(workspaceId: string, memberId: string): Promise<void> {
    await db()
      .delete(workspaceMembers)
      .where(eq(workspaceMembers.id, memberId));
  }

  async getOrCreateInboxList(workspaceId: string): Promise<List> {
    const existingSpaces = await this.getWorkspaceSpaces(workspaceId);
    const inboxSpace = existingSpaces.find(s => s.name === "Inbox");
    
    if (inboxSpace) {
      const spaceLists = await this.getSpaceLists(inboxSpace.id);
      const inboxList = spaceLists.find(l => l.name === "Tasks");
      if (inboxList) {
        return inboxList;
      }
      return await this.createList({ name: "Tasks", spaceId: inboxSpace.id });
    }
    
    const newInboxSpace = await this.createSpace({ name: "Inbox", workspaceId, color: "#6366F1" });
    return await this.createList({ name: "Tasks", spaceId: newInboxSpace.id });
  }

  // Space operations
  async createSpace(spaceData: InsertSpace): Promise<Space> {
    const normalizedData: any = {
      name: spaceData.name,
      workspaceId: spaceData.workspaceId,
    };
    if (spaceData.color !== undefined) normalizedData.color = spaceData.color;
    if (spaceData.isPrivate !== undefined) normalizedData.isPrivate = spaceData.isPrivate;
    if (spaceData.isFavorite !== undefined) normalizedData.isFavorite = spaceData.isFavorite;
    
    const [space] = await db().insert(spaces).values(normalizedData).returning();
    return space;
  }

  async getSpace(id: string): Promise<Space | undefined> {
    const [space] = await db().select().from(spaces).where(eq(spaces.id, id));
    return space || undefined;
  }

  async getWorkspaceSpaces(workspaceId: string): Promise<Space[]> {
    return await db()
      .select()
      .from(spaces)
      .where(eq(spaces.workspaceId, workspaceId))
      .orderBy(asc(spaces.createdAt));
  }

  async updateSpace(id: string, data: Partial<InsertSpace>): Promise<Space | undefined> {
    const normalizedData: any = {
      updatedAt: new Date(),
    };
    if (data.name !== undefined) normalizedData.name = data.name;
    if (data.color !== undefined) normalizedData.color = data.color;
    if (data.isPrivate !== undefined) normalizedData.isPrivate = data.isPrivate;
    if (data.isFavorite !== undefined) normalizedData.isFavorite = data.isFavorite;
    
    const [updated] = await db()
      .update(spaces)
      .set(normalizedData)
      .where(eq(spaces.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteSpace(id: string): Promise<void> {
    await db().delete(spaces).where(eq(spaces.id, id));
  }

  // Folder operations
  async createFolder(folderData: InsertFolder): Promise<Folder> {
    const [folder] = await db().insert(folders).values(folderData).returning();
    return folder;
  }

  async getFolder(id: string): Promise<Folder | undefined> {
    const [folder] = await db().select().from(folders).where(eq(folders.id, id));
    return folder || undefined;
  }

  async getSpaceFolders(spaceId: string): Promise<Folder[]> {
    return await db()
      .select()
      .from(folders)
      .where(eq(folders.spaceId, spaceId))
      .orderBy(asc(folders.createdAt));
  }

  async deleteFolder(id: string): Promise<void> {
    await db().delete(folders).where(eq(folders.id, id));
  }

  // List operations
  async createList(listData: InsertList): Promise<List> {
    const normalizedData = {
      name: listData.name,
      spaceId: listData.spaceId ?? null,
      folderId: listData.folderId ?? null,
    };
    const [list] = await db().insert(lists).values(normalizedData).returning();
    return list;
  }

  async getList(id: string): Promise<List | undefined> {
    const [list] = await db().select().from(lists).where(eq(lists.id, id));
    return list || undefined;
  }

  async getSpaceLists(spaceId: string): Promise<List[]> {
    return await db()
      .select()
      .from(lists)
      .where(eq(lists.spaceId, spaceId))
      .orderBy(asc(lists.createdAt));
  }

  async getFolderLists(folderId: string): Promise<List[]> {
    return await db()
      .select()
      .from(lists)
      .where(eq(lists.folderId, folderId))
      .orderBy(asc(lists.createdAt));
  }

  async deleteList(id: string): Promise<void> {
    await db().delete(lists).where(eq(lists.id, id));
  }

  // Task operations
  async createTask(taskData: InsertTask, creatorId: string): Promise<Task> {
    const normalizedData: any = {
      name: taskData.name,
      listId: taskData.listId,
      creatorId,
    };
    if (taskData.description !== undefined) normalizedData.description = taskData.description;
    if (taskData.parentTaskId !== undefined) normalizedData.parentTaskId = taskData.parentTaskId;
    if (taskData.status !== undefined) normalizedData.status = taskData.status;
    if (taskData.priority !== undefined) normalizedData.priority = taskData.priority;
    if (taskData.dueDate !== undefined) normalizedData.dueDate = taskData.dueDate;
    if (taskData.assigneeId !== undefined) normalizedData.assigneeId = taskData.assigneeId;
    if (taskData.position !== undefined) normalizedData.position = taskData.position;
    if (taskData.timeEstimate !== undefined) normalizedData.timeEstimate = taskData.timeEstimate;
    if (taskData.timeSpent !== undefined) normalizedData.timeSpent = taskData.timeSpent;
    
    const [task] = await db()
      .insert(tasks)
      .values(normalizedData)
      .returning();
    return task;
  }

  async getTask(id: string): Promise<Task | undefined> {
    const [task] = await db().select().from(tasks).where(eq(tasks.id, id));
    return task || undefined;
  }

  async getListTasks(listId: string): Promise<Task[]> {
    return await db()
      .select()
      .from(tasks)
      .where(eq(tasks.listId, listId))
      .orderBy(asc(tasks.position), desc(tasks.createdAt));
  }

  async getTaskSubtasks(parentTaskId: string): Promise<Task[]> {
    return await db()
      .select()
      .from(tasks)
      .where(eq(tasks.parentTaskId, parentTaskId))
      .orderBy(asc(tasks.position), desc(tasks.createdAt));
  }

  async getUserTasks(userId: string, workspaceId: string): Promise<Task[]> {
    // Get all lists in the workspace
    const workspaceSpaces = await this.getWorkspaceSpaces(workspaceId);
    const spaceIds = workspaceSpaces.map((s) => s.id);

    if (spaceIds.length === 0) return [];

    const allLists = await db()
      .select()
      .from(lists)
      .where(inArray(lists.spaceId, spaceIds));

    if (allLists.length === 0) return [];

    const listIds = allLists.map((l) => l.id);

    // Get task IDs where user is assigned via junction table
    const assignedTaskIds = await db()
      .select({ taskId: taskAssignees.taskId })
      .from(taskAssignees)
      .where(eq(taskAssignees.userId, userId));
    
    const taskIdsFromAssignees = assignedTaskIds.map((a) => a.taskId);

    // Get tasks where user is in taskAssignees junction table or is the legacy assigneeId
    return await db()
      .select()
      .from(tasks)
      .where(
        and(
          inArray(tasks.listId, listIds),
          or(
            eq(tasks.assigneeId, userId),
            taskIdsFromAssignees.length > 0 ? inArray(tasks.id, taskIdsFromAssignees) : sql`false`
          )
        )
      )
      .orderBy(desc(tasks.createdAt));
  }

  async updateTask(id: string, data: UpdateTask): Promise<Task | undefined> {
    const normalizedData: any = {
      updatedAt: new Date(),
    };
    if (data.name !== undefined) normalizedData.name = data.name;
    if (data.description !== undefined) normalizedData.description = data.description;
    if (data.status !== undefined) normalizedData.status = data.status;
    if (data.priority !== undefined) normalizedData.priority = data.priority;
    if (data.dueDate !== undefined) normalizedData.dueDate = data.dueDate;
    if (data.assigneeId !== undefined) normalizedData.assigneeId = data.assigneeId;
    if (data.position !== undefined) normalizedData.position = data.position;
    if (data.timeEstimate !== undefined) normalizedData.timeEstimate = data.timeEstimate;
    if (data.timeSpent !== undefined) normalizedData.timeSpent = data.timeSpent;
    
    const [updated] = await db()
      .update(tasks)
      .set(normalizedData)
      .where(eq(tasks.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteTask(id: string): Promise<void> {
    await db().delete(tasks).where(eq(tasks.id, id));
  }

  // Tag operations
  async createTag(tagData: InsertTag): Promise<Tag> {
    const [tag] = await db().insert(tags).values(tagData).returning();
    return tag;
  }

  async getWorkspaceTags(workspaceId: string): Promise<Tag[]> {
    return await db()
      .select()
      .from(tags)
      .where(eq(tags.workspaceId, workspaceId))
      .orderBy(asc(tags.name));
  }

  async addTaskTag(taskId: string, tagId: string): Promise<void> {
    await db().insert(taskTags).values({ taskId, tagId });
  }

  async removeTaskTag(taskId: string, tagId: string): Promise<void> {
    await db()
      .delete(taskTags)
      .where(and(eq(taskTags.taskId, taskId), eq(taskTags.tagId, tagId)));
  }

  // Custom field operations
  async createCustomField(fieldData: InsertCustomField): Promise<CustomField> {
    const normalizedData = {
      name: fieldData.name,
      type: fieldData.type,
      listId: fieldData.listId,
      options: fieldData.options ?? null,
    };
    const [field] = await db().insert(customFields).values(normalizedData).returning();
    return field;
  }

  async getListCustomFields(listId: string): Promise<CustomField[]> {
    return await db()
      .select()
      .from(customFields)
      .where(eq(customFields.listId, listId))
      .orderBy(asc(customFields.createdAt));
  }

  async setCustomFieldValue(valueData: InsertCustomFieldValue): Promise<CustomFieldValue> {
    // Check if value exists
    const existing = await db()
      .select()
      .from(customFieldValues)
      .where(
        and(
          eq(customFieldValues.taskId, valueData.taskId),
          eq(customFieldValues.customFieldId, valueData.customFieldId)
        )
      );

    if (existing.length > 0) {
      // Update existing - only update value and updatedAt
      const updateData: any = { updatedAt: new Date() };
      if (valueData.value !== undefined) updateData.value = valueData.value;
      
      const [updated] = await db()
        .update(customFieldValues)
        .set(updateData)
        .where(eq(customFieldValues.id, existing[0].id))
        .returning();
      return updated;
    } else {
      // Insert new - let database handle timestamps
      const insertData: any = {
        taskId: valueData.taskId,
        customFieldId: valueData.customFieldId,
      };
      if (valueData.value !== undefined) insertData.value = valueData.value;
      
      const [created] = await db().insert(customFieldValues).values(insertData).returning();
      return created;
    }
  }

  async deleteCustomField(id: string): Promise<void> {
    await db().delete(customFields).where(eq(customFields.id, id));
  }

  // Comment operations
  async createComment(commentData: InsertComment, userId: string): Promise<Comment> {
    const [comment] = await db()
      .insert(comments)
      .values({ ...commentData, userId })
      .returning();
    return comment;
  }

  async getTaskComments(taskId: string): Promise<Comment[]> {
    return await db()
      .select()
      .from(comments)
      .where(eq(comments.taskId, taskId))
      .orderBy(asc(comments.createdAt));
  }

  async deleteComment(id: string): Promise<void> {
    await db().delete(comments).where(eq(comments.id, id));
  }

  // Task dependency operations
  async addTaskDependency(taskId: string, dependsOnTaskId: string): Promise<void> {
    await db().insert(taskDependencies).values({ taskId, dependsOnTaskId });
  }

  async removeTaskDependency(taskId: string, dependsOnTaskId: string): Promise<void> {
    await db()
      .delete(taskDependencies)
      .where(
        and(
          eq(taskDependencies.taskId, taskId),
          eq(taskDependencies.dependsOnTaskId, dependsOnTaskId)
        )
      );
  }

  async getTaskDependencies(taskId: string): Promise<{ id: string; taskId: string; dependsOnTaskId: string; createdAt: Date | null }[]> {
    return await db()
      .select()
      .from(taskDependencies)
      .where(eq(taskDependencies.taskId, taskId));
  }

  async getTaskDependents(taskId: string): Promise<{ id: string; taskId: string; dependsOnTaskId: string; createdAt: Date | null }[]> {
    return await db()
      .select()
      .from(taskDependencies)
      .where(eq(taskDependencies.dependsOnTaskId, taskId));
  }

  // Checklist item operations
  async createChecklistItem(itemData: InsertChecklistItem): Promise<ChecklistItem> {
    const [item] = await db()
      .insert(taskChecklistItems)
      .values({
        taskId: itemData.taskId,
        content: itemData.content,
        isCompleted: itemData.isCompleted ?? false,
        position: itemData.position ?? 0,
      })
      .returning();
    return item;
  }

  async getTaskChecklistItems(taskId: string): Promise<ChecklistItem[]> {
    return await db()
      .select()
      .from(taskChecklistItems)
      .where(eq(taskChecklistItems.taskId, taskId))
      .orderBy(asc(taskChecklistItems.position));
  }

  async updateChecklistItem(id: string, data: UpdateChecklistItem): Promise<ChecklistItem | undefined> {
    const updateData: any = { updatedAt: new Date() };
    if (data.content !== undefined) updateData.content = data.content;
    if (data.isCompleted !== undefined) updateData.isCompleted = data.isCompleted;
    if (data.position !== undefined) updateData.position = data.position;

    const [item] = await db()
      .update(taskChecklistItems)
      .set(updateData)
      .where(eq(taskChecklistItems.id, id))
      .returning();
    return item || undefined;
  }

  async deleteChecklistItem(id: string): Promise<void> {
    await db().delete(taskChecklistItems).where(eq(taskChecklistItems.id, id));
  }

  // Task assignee operations
  async addTaskAssignee(taskId: string, userId: string): Promise<TaskAssignee> {
    const [assignee] = await db()
      .insert(taskAssignees)
      .values({ taskId, userId })
      .returning();
    return assignee;
  }

  async removeTaskAssignee(taskId: string, userId: string): Promise<void> {
    await db()
      .delete(taskAssignees)
      .where(and(eq(taskAssignees.taskId, taskId), eq(taskAssignees.userId, userId)));
  }

  async getTaskAssignees(taskId: string): Promise<TaskAssignee[]> {
    return await db()
      .select()
      .from(taskAssignees)
      .where(eq(taskAssignees.taskId, taskId));
  }

  async setTaskAssignees(taskId: string, userIds: string[]): Promise<TaskAssignee[]> {
    await db().delete(taskAssignees).where(eq(taskAssignees.taskId, taskId));
    if (userIds.length === 0) return [];
    const newAssignees = await db()
      .insert(taskAssignees)
      .values(userIds.map(userId => ({ taskId, userId })))
      .returning();
    return newAssignees;
  }

  // Chat channel operations
  async createChatChannel(channelData: InsertChatChannel, createdBy: string): Promise<ChatChannel> {
    const normalizedData: any = {
      name: channelData.name,
      workspaceId: channelData.workspaceId,
      createdBy,
    };
    if (channelData.description !== undefined) normalizedData.description = channelData.description;
    if (channelData.isPrivate !== undefined) normalizedData.isPrivate = channelData.isPrivate;
    if (channelData.isDirect !== undefined) normalizedData.isDirect = channelData.isDirect;
    
    const [channel] = await db()
      .insert(chatChannels)
      .values(normalizedData)
      .returning();
    
    await this.addChannelMember(channel.id, createdBy);
    return channel;
  }

  async getChatChannel(id: string): Promise<ChatChannel | undefined> {
    const [channel] = await db().select().from(chatChannels).where(eq(chatChannels.id, id));
    return channel || undefined;
  }

  async getWorkspaceChatChannels(workspaceId: string, userId: string): Promise<ChatChannel[]> {
    const userChannels = await db()
      .select({ channelId: chatChannelMembers.channelId })
      .from(chatChannelMembers)
      .where(eq(chatChannelMembers.userId, userId));

    const channelIds = userChannels.map(uc => uc.channelId);

    if (channelIds.length === 0) return [];

    return await db()
      .select()
      .from(chatChannels)
      .where(and(eq(chatChannels.workspaceId, workspaceId), inArray(chatChannels.id, channelIds)))
      .orderBy(desc(chatChannels.updatedAt));
  }

  async addChannelMember(channelId: string, userId: string): Promise<ChatChannelMember> {
    const [member] = await db()
      .insert(chatChannelMembers)
      .values({ channelId, userId })
      .returning();
    return member;
  }

  async removeChannelMember(channelId: string, userId: string): Promise<void> {
    await db()
      .delete(chatChannelMembers)
      .where(and(eq(chatChannelMembers.channelId, channelId), eq(chatChannelMembers.userId, userId)));
  }

  async getChannelMembers(channelId: string): Promise<ChatChannelMember[]> {
    return await db()
      .select()
      .from(chatChannelMembers)
      .where(eq(chatChannelMembers.channelId, channelId));
  }

  // Chat message operations
  async createChatMessage(messageData: InsertChatMessage, userId: string): Promise<ChatMessage> {
    const [message] = await db()
      .insert(chatMessages)
      .values({ ...messageData, userId })
      .returning();

    await db()
      .update(chatChannels)
      .set({ updatedAt: new Date() })
      .where(eq(chatChannels.id, messageData.channelId));

    return message;
  }

  async getChannelMessages(channelId: string, limit: number = 100): Promise<ChatMessage[]> {
    return await db()
      .select()
      .from(chatMessages)
      .where(eq(chatMessages.channelId, channelId))
      .orderBy(asc(chatMessages.createdAt))
      .limit(limit);
  }

  async deleteChatMessage(id: string): Promise<void> {
    await db().delete(chatMessages).where(eq(chatMessages.id, id));
  }

  // Brain conversation operations
  async createBrainConversation(conversationData: InsertBrainConversation, userId: string): Promise<BrainConversation> {
    const [conversation] = await db()
      .insert(brainConversations)
      .values({ ...conversationData, userId })
      .returning();
    return conversation;
  }

  async getBrainConversation(id: string): Promise<BrainConversation | undefined> {
    const [conversation] = await db()
      .select()
      .from(brainConversations)
      .where(eq(brainConversations.id, id));
    return conversation || undefined;
  }

  async getUserBrainConversations(userId: string): Promise<BrainConversation[]> {
    return await db()
      .select()
      .from(brainConversations)
      .where(eq(brainConversations.userId, userId))
      .orderBy(desc(brainConversations.updatedAt));
  }

  async deleteBrainConversation(id: string): Promise<void> {
    await db().delete(brainConversations).where(eq(brainConversations.id, id));
  }

  // Brain message operations
  async createBrainMessage(messageData: InsertBrainMessage): Promise<BrainMessage> {
    const [message] = await db()
      .insert(brainMessages)
      .values(messageData)
      .returning();

    // Update conversation updatedAt
    await db()
      .update(brainConversations)
      .set({ updatedAt: new Date() })
      .where(eq(brainConversations.id, messageData.conversationId));

    return message;
  }

  async getConversationMessages(conversationId: string): Promise<BrainMessage[]> {
    return await db()
      .select()
      .from(brainMessages)
      .where(eq(brainMessages.conversationId, conversationId))
      .orderBy(asc(brainMessages.createdAt));
  }

  async deleteBrainMessage(id: string): Promise<void> {
    await db().delete(brainMessages).where(eq(brainMessages.id, id));
  }

  // Goal operations
  async createGoal(goalData: InsertGoal, ownerId: string): Promise<Goal> {
    const normalizedData: any = {
      name: goalData.name,
      workspaceId: goalData.workspaceId,
      targetValue: goalData.targetValue,
      ownerId,
    };
    if (goalData.description !== undefined) normalizedData.description = goalData.description;
    if (goalData.currentValue !== undefined) normalizedData.currentValue = goalData.currentValue;
    if (goalData.unit !== undefined) normalizedData.unit = goalData.unit;
    if (goalData.dueDate !== undefined) normalizedData.dueDate = goalData.dueDate;
    if (goalData.status !== undefined) normalizedData.status = goalData.status;
    
    const [goal] = await db()
      .insert(goals)
      .values(normalizedData)
      .returning();
    return goal;
  }

  async getGoal(id: string): Promise<Goal | undefined> {
    const [goal] = await db().select().from(goals).where(eq(goals.id, id));
    return goal || undefined;
  }

  async getWorkspaceGoals(workspaceId: string): Promise<Goal[]> {
    return await db()
      .select()
      .from(goals)
      .where(eq(goals.workspaceId, workspaceId))
      .orderBy(desc(goals.createdAt));
  }

  async updateGoal(id: string, data: Partial<InsertGoal>): Promise<Goal | undefined> {
    const normalizedData: any = {
      updatedAt: new Date(),
    };
    if (data.name !== undefined) normalizedData.name = data.name;
    if (data.description !== undefined) normalizedData.description = data.description;
    if (data.targetValue !== undefined) normalizedData.targetValue = data.targetValue;
    if (data.currentValue !== undefined) normalizedData.currentValue = data.currentValue;
    if (data.unit !== undefined) normalizedData.unit = data.unit;
    if (data.dueDate !== undefined) normalizedData.dueDate = data.dueDate;
    if (data.status !== undefined) normalizedData.status = data.status;
    
    const [goal] = await db()
      .update(goals)
      .set(normalizedData)
      .where(eq(goals.id, id))
      .returning();
    return goal || undefined;
  }

  async deleteGoal(id: string): Promise<void> {
    await db().delete(goals).where(eq(goals.id, id));
  }

  async addGoalTask(goalId: string, taskId: string): Promise<void> {
    await db().insert(goalTasks).values({ goalId, taskId });
  }

  async removeGoalTask(goalId: string, taskId: string): Promise<void> {
    await db()
      .delete(goalTasks)
      .where(and(eq(goalTasks.goalId, goalId), eq(goalTasks.taskId, taskId)));
  }

  async getGoalTasks(goalId: string): Promise<string[]> {
    const tasks = await db()
      .select()
      .from(goalTasks)
      .where(eq(goalTasks.goalId, goalId));
    return tasks.map((t) => t.taskId);
  }

  // Workflow operations
  async createWorkflow(workflowData: InsertWorkflow, createdBy: string): Promise<Workflow> {
    const [workflow] = await db()
      .insert(workflows)
      .values({ ...workflowData, createdBy })
      .returning();
    return workflow;
  }

  async getWorkflow(id: string): Promise<Workflow | undefined> {
    const [workflow] = await db().select().from(workflows).where(eq(workflows.id, id));
    return workflow || undefined;
  }

  async getWorkspaceWorkflows(workspaceId: string): Promise<Workflow[]> {
    return await db()
      .select()
      .from(workflows)
      .where(eq(workflows.workspaceId, workspaceId))
      .orderBy(desc(workflows.createdAt));
  }

  async updateWorkflow(id: string, data: Partial<InsertWorkflow>): Promise<Workflow | undefined> {
    const normalizedData: any = {
      updatedAt: new Date(),
    };
    if (data.name !== undefined) normalizedData.name = data.name;
    if (data.description !== undefined) normalizedData.description = data.description;
    if (data.mode !== undefined) normalizedData.mode = data.mode;
    if (data.isActive !== undefined) normalizedData.isActive = data.isActive;
    
    const [workflow] = await db()
      .update(workflows)
      .set(normalizedData)
      .where(eq(workflows.id, id))
      .returning();
    return workflow || undefined;
  }

  async deleteWorkflow(id: string): Promise<void> {
    await db().delete(workflows).where(eq(workflows.id, id));
  }

  // Workflow task operations
  async createWorkflowTask(taskData: InsertWorkflowTask): Promise<WorkflowTask> {
    const [task] = await db()
      .insert(workflowTasks)
      .values(taskData)
      .returning();
    return task;
  }

  async getWorkflowTasks(workflowId: string): Promise<WorkflowTask[]> {
    return await db()
      .select()
      .from(workflowTasks)
      .where(eq(workflowTasks.workflowId, workflowId))
      .orderBy(asc(workflowTasks.position));
  }

  async updateWorkflowTask(id: string, data: Partial<InsertWorkflowTask>): Promise<WorkflowTask | undefined> {
    const normalizedData: any = {};
    if (data.name !== undefined) normalizedData.name = data.name;
    if (data.type !== undefined) normalizedData.type = data.type;
    if (data.command !== undefined) normalizedData.command = data.command;
    if (data.packages !== undefined) normalizedData.packages = data.packages;
    if (data.targetWorkflowId !== undefined) normalizedData.targetWorkflowId = data.targetWorkflowId;
    if (data.position !== undefined) normalizedData.position = data.position;
    if (data.timeout !== undefined) normalizedData.timeout = data.timeout;
    if (data.continueOnError !== undefined) normalizedData.continueOnError = data.continueOnError;
    
    const [task] = await db()
      .update(workflowTasks)
      .set(normalizedData)
      .where(eq(workflowTasks.id, id))
      .returning();
    return task || undefined;
  }

  async deleteWorkflowTask(id: string): Promise<void> {
    await db().delete(workflowTasks).where(eq(workflowTasks.id, id));
  }

  // Workflow execution operations
  async createWorkflowExecution(workflowId: string, triggeredBy: string): Promise<WorkflowExecution> {
    const [execution] = await db()
      .insert(workflowExecutions)
      .values({ workflowId, triggeredBy })
      .returning();
    return execution;
  }

  async getWorkflowExecution(id: string): Promise<WorkflowExecution | undefined> {
    const [execution] = await db().select().from(workflowExecutions).where(eq(workflowExecutions.id, id));
    return execution || undefined;
  }

  async getWorkflowExecutions(workflowId: string, limit: number = 50): Promise<WorkflowExecution[]> {
    return await db()
      .select()
      .from(workflowExecutions)
      .where(eq(workflowExecutions.workflowId, workflowId))
      .orderBy(desc(workflowExecutions.createdAt))
      .limit(limit);
  }

  async updateWorkflowExecution(id: string, data: Partial<WorkflowExecution>): Promise<WorkflowExecution | undefined> {
    const normalizedData: any = {};
    if (data.status !== undefined) normalizedData.status = data.status;
    if (data.startedAt !== undefined) normalizedData.startedAt = data.startedAt;
    if (data.completedAt !== undefined) normalizedData.completedAt = data.completedAt;
    if (data.error !== undefined) normalizedData.error = data.error;
    
    const [execution] = await db()
      .update(workflowExecutions)
      .set(normalizedData)
      .where(eq(workflowExecutions.id, id))
      .returning();
    return execution || undefined;
  }

  // Task execution operations
  async createTaskExecution(workflowExecutionId: string, workflowTaskId: string): Promise<TaskExecution> {
    const [execution] = await db()
      .insert(taskExecutions)
      .values({ workflowExecutionId, workflowTaskId })
      .returning();
    return execution;
  }

  async updateTaskExecution(id: string, data: Partial<TaskExecution>): Promise<TaskExecution | undefined> {
    const normalizedData: any = {};
    if (data.status !== undefined) normalizedData.status = data.status;
    if (data.output !== undefined) normalizedData.output = data.output;
    if (data.error !== undefined) normalizedData.error = data.error;
    if (data.exitCode !== undefined) normalizedData.exitCode = data.exitCode;
    if (data.startedAt !== undefined) normalizedData.startedAt = data.startedAt;
    if (data.completedAt !== undefined) normalizedData.completedAt = data.completedAt;
    
    const [execution] = await db()
      .update(taskExecutions)
      .set(normalizedData)
      .where(eq(taskExecutions.id, id))
      .returning();
    return execution || undefined;
  }

  async getExecutionTasks(workflowExecutionId: string): Promise<TaskExecution[]> {
    return await db()
      .select()
      .from(taskExecutions)
      .where(eq(taskExecutions.workflowExecutionId, workflowExecutionId))
      .orderBy(asc(taskExecutions.createdAt));
  }

  // Scheduled workflow operations
  async createScheduledWorkflow(scheduleData: InsertScheduledWorkflow, createdBy: string): Promise<ScheduledWorkflow> {
    const [schedule] = await db()
      .insert(scheduledWorkflows)
      .values({ ...scheduleData, createdBy })
      .returning();
    return schedule;
  }

  async getScheduledWorkflow(id: string): Promise<ScheduledWorkflow | undefined> {
    const [schedule] = await db().select().from(scheduledWorkflows).where(eq(scheduledWorkflows.id, id));
    return schedule || undefined;
  }

  async getWorkspaceScheduledWorkflows(workspaceId: string): Promise<ScheduledWorkflow[]> {
    const workspaceWorkflows = await db()
      .select()
      .from(workflows)
      .where(eq(workflows.workspaceId, workspaceId));
    
    const workflowIds = workspaceWorkflows.map((w) => w.id);
    
    if (workflowIds.length === 0) {
      return [];
    }
    
    return await db()
      .select()
      .from(scheduledWorkflows)
      .where(inArray(scheduledWorkflows.workflowId, workflowIds))
      .orderBy(desc(scheduledWorkflows.createdAt));
  }

  async updateScheduledWorkflow(id: string, data: Partial<InsertScheduledWorkflow>): Promise<ScheduledWorkflow | undefined> {
    const normalizedData: any = {
      updatedAt: new Date(),
    };
    if (data.name !== undefined) normalizedData.name = data.name;
    if (data.cronExpression !== undefined) normalizedData.cronExpression = data.cronExpression;
    if (data.description !== undefined) normalizedData.description = data.description;
    if (data.isActive !== undefined) normalizedData.isActive = data.isActive;
    
    const [schedule] = await db()
      .update(scheduledWorkflows)
      .set(normalizedData)
      .where(eq(scheduledWorkflows.id, id))
      .returning();
    return schedule || undefined;
  }

  async deleteScheduledWorkflow(id: string): Promise<void> {
    await db().delete(scheduledWorkflows).where(eq(scheduledWorkflows.id, id));
  }
}

let storageInstance: IStorage | null = null;

export function initializeStorage(): void {
  if (hasDatabaseUrl()) {
    storageInstance = new DatabaseStorage();
    console.log("[Storage] Using DatabaseStorage (PostgreSQL)");
  } else {
    storageInstance = new MemStorage();
    console.log("[Storage] Using MemStorage (in-memory)");
  }
}

export const storage: IStorage = new Proxy({} as IStorage, {
  get(_, prop: keyof IStorage) {
    if (!storageInstance) {
      storageInstance = new MemStorage();
      console.log("[Storage] Auto-initialized with MemStorage (in-memory)");
    }
    return storageInstance[prop];
  }
});
