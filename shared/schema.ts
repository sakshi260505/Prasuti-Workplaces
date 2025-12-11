import { sql, relations } from "drizzle-orm";
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  integer,
  boolean,
  pgEnum,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table (required for Replit Auth)
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table (required for Replit Auth)
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Workspaces - Top level organization
export const workspaces = pgTable("workspaces", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  ownerId: varchar("owner_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Workspace members - Users in a workspace
export const workspaceMembers = pgTable("workspace_members", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  workspaceId: varchar("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  role: varchar("role", { length: 20 }).notNull().default("member"), // owner, admin, member
  createdAt: timestamp("created_at").defaultNow(),
});

// Spaces - Major categories within a workspace
export const spaces = pgTable("spaces", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  workspaceId: varchar("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  color: varchar("color", { length: 7 }).default("#7B68EE"), // hex color
  isPrivate: boolean("is_private").default(false),
  isFavorite: boolean("is_favorite").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Folders - Optional grouping within spaces
export const folders = pgTable("folders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  spaceId: varchar("space_id").notNull().references(() => spaces.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Lists - Collections of tasks
export const lists = pgTable("lists", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  spaceId: varchar("space_id").references(() => spaces.id, { onDelete: "cascade" }),
  folderId: varchar("folder_id").references(() => folders.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Priority and status enums
export const priorityEnum = pgEnum("priority", ["urgent", "high", "normal", "low"]);
export const taskStatusEnum = pgEnum("task_status", ["todo", "in_progress", "review", "done"]);
export const customFieldTypeEnum = pgEnum("custom_field_type", ["text", "number", "date", "dropdown"]);

// Tasks - Main actionable items
export const tasks = pgTable("tasks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description"),
  listId: varchar("list_id").notNull().references(() => lists.id, { onDelete: "cascade" }),
  parentTaskId: varchar("parent_task_id").references((): any => tasks.id, { onDelete: "cascade" }), // for subtasks
  status: taskStatusEnum("status").default("todo").notNull(),
  priority: priorityEnum("priority").default("normal"),
  dueDate: timestamp("due_date"),
  assigneeId: varchar("assignee_id").references(() => users.id, { onDelete: "set null" }),
  creatorId: varchar("creator_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  position: integer("position").default(0), // for ordering
  timeEstimate: integer("time_estimate"), // in minutes
  timeSpent: integer("time_spent").default(0), // in minutes
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Task tags
export const tags = pgTable("tags", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 50 }).notNull(),
  color: varchar("color", { length: 7 }).notNull(),
  workspaceId: varchar("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow(),
});

// Task-Tag relationship
export const taskTags = pgTable("task_tags", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  taskId: varchar("task_id").notNull().references(() => tasks.id, { onDelete: "cascade" }),
  tagId: varchar("tag_id").notNull().references(() => tags.id, { onDelete: "cascade" }),
});

// Task-Assignees relationship (multiple assignees per task)
export const taskAssignees = pgTable("task_assignees", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  taskId: varchar("task_id").notNull().references(() => tasks.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow(),
});

// Custom fields definition
export const customFields = pgTable("custom_fields", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  type: customFieldTypeEnum("type").notNull(),
  listId: varchar("list_id").notNull().references(() => lists.id, { onDelete: "cascade" }),
  options: jsonb("options"), // for dropdown type
  createdAt: timestamp("created_at").defaultNow(),
});

// Custom field values for tasks
export const customFieldValues = pgTable("custom_field_values", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  taskId: varchar("task_id").notNull().references(() => tasks.id, { onDelete: "cascade" }),
  customFieldId: varchar("custom_field_id").notNull().references(() => customFields.id, { onDelete: "cascade" }),
  value: text("value"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Comments on tasks
export const comments = pgTable("comments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  content: text("content").notNull(),
  taskId: varchar("task_id").notNull().references(() => tasks.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Task dependencies
export const taskDependencies = pgTable("task_dependencies", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  taskId: varchar("task_id").notNull().references(() => tasks.id, { onDelete: "cascade" }),
  dependsOnTaskId: varchar("depends_on_task_id").notNull().references(() => tasks.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow(),
});

// Goals
export const goals = pgTable("goals", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description"),
  workspaceId: varchar("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  ownerId: varchar("owner_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  targetValue: integer("target_value").notNull(),
  currentValue: integer("current_value").default(0),
  unit: varchar("unit", { length: 50 }), // e.g., "tasks", "points", "revenue"
  dueDate: timestamp("due_date"),
  status: varchar("status", { length: 20 }).default("active"), // active, completed, archived
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Goal-Task relationship
export const goalTasks = pgTable("goal_tasks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  goalId: varchar("goal_id").notNull().references(() => goals.id, { onDelete: "cascade" }),
  taskId: varchar("task_id").notNull().references(() => tasks.id, { onDelete: "cascade" }),
});

// Brain conversations
export const brainConversations = pgTable("brain_conversations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  workspaceId: varchar("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Brain messages
export const brainMessages = pgTable("brain_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  conversationId: varchar("conversation_id").notNull().references(() => brainConversations.id, { onDelete: "cascade" }),
  role: varchar("role", { length: 20 }).notNull(), // user or assistant
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Chat channels
export const chatChannels = pgTable("chat_channels", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description"),
  workspaceId: varchar("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  isPrivate: boolean("is_private").default(false),
  isDirect: boolean("is_direct").default(false), // true for DMs
  createdBy: varchar("created_by").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Chat channel members
export const chatChannelMembers = pgTable("chat_channel_members", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  channelId: varchar("channel_id").notNull().references(() => chatChannels.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  joinedAt: timestamp("joined_at").defaultNow(),
});

// Chat messages
export const chatMessages = pgTable("chat_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  channelId: varchar("channel_id").notNull().references(() => chatChannels.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Workflow-related enums
export const workflowModeEnum = pgEnum("workflow_mode", ["sequential", "parallel"]);
export const workflowTaskTypeEnum = pgEnum("workflow_task_type", ["command", "install_packages", "run_workflow"]);
export const executionStatusEnum = pgEnum("execution_status", ["pending", "running", "completed", "failed", "cancelled"]);

// Workflows - Replit-style workflow automation
export const workflows = pgTable("workflows", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description"),
  workspaceId: varchar("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  createdBy: varchar("created_by").notNull().references(() => users.id, { onDelete: "cascade" }),
  mode: workflowModeEnum("mode").default("sequential").notNull(),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Workflow tasks - Individual tasks within a workflow
export const workflowTasks = pgTable("workflow_tasks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  workflowId: varchar("workflow_id").notNull().references(() => workflows.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  type: workflowTaskTypeEnum("type").notNull(),
  command: text("command"), // for command type
  packages: text("packages").array(), // for install_packages type
  targetWorkflowId: varchar("target_workflow_id").references(() => workflows.id, { onDelete: "set null" }), // for run_workflow type
  position: integer("position").default(0).notNull(),
  timeout: integer("timeout").default(120000), // in milliseconds, default 2 minutes
  continueOnError: boolean("continue_on_error").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

// Workflow executions - Track workflow runs
export const workflowExecutions = pgTable("workflow_executions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  workflowId: varchar("workflow_id").notNull().references(() => workflows.id, { onDelete: "cascade" }),
  triggeredBy: varchar("triggered_by").notNull().references(() => users.id, { onDelete: "cascade" }),
  status: executionStatusEnum("status").default("pending").notNull(),
  startedAt: timestamp("started_at"),
  completedAt: timestamp("completed_at"),
  error: text("error"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Task executions - Track individual task executions within a workflow run
export const taskExecutions = pgTable("task_executions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  workflowExecutionId: varchar("workflow_execution_id").notNull().references(() => workflowExecutions.id, { onDelete: "cascade" }),
  workflowTaskId: varchar("workflow_task_id").notNull().references(() => workflowTasks.id, { onDelete: "cascade" }),
  status: executionStatusEnum("status").default("pending").notNull(),
  output: text("output"),
  error: text("error"),
  exitCode: integer("exit_code"),
  startedAt: timestamp("started_at"),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Scheduled workflows - Cron-style scheduling
export const scheduledWorkflows = pgTable("scheduled_workflows", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  workflowId: varchar("workflow_id").notNull().references(() => workflows.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  cronExpression: varchar("cron_expression", { length: 100 }).notNull(),
  description: text("description"),
  isActive: boolean("is_active").default(true),
  lastRunAt: timestamp("last_run_at"),
  nextRunAt: timestamp("next_run_at"),
  createdBy: varchar("created_by").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  ownedWorkspaces: many(workspaces),
  workspaceMemberships: many(workspaceMembers),
  assignedTasks: many(tasks, { relationName: "assignee" }),
  createdTasks: many(tasks, { relationName: "creator" }),
  comments: many(comments),
}));

export const workspacesRelations = relations(workspaces, ({ one, many }) => ({
  owner: one(users, {
    fields: [workspaces.ownerId],
    references: [users.id],
  }),
  members: many(workspaceMembers),
  spaces: many(spaces),
  tags: many(tags),
}));

export const workspaceMembersRelations = relations(workspaceMembers, ({ one }) => ({
  workspace: one(workspaces, {
    fields: [workspaceMembers.workspaceId],
    references: [workspaces.id],
  }),
  user: one(users, {
    fields: [workspaceMembers.userId],
    references: [users.id],
  }),
}));

export const spacesRelations = relations(spaces, ({ one, many }) => ({
  workspace: one(workspaces, {
    fields: [spaces.workspaceId],
    references: [workspaces.id],
  }),
  folders: many(folders),
  lists: many(lists),
}));

export const foldersRelations = relations(folders, ({ one, many }) => ({
  space: one(spaces, {
    fields: [folders.spaceId],
    references: [spaces.id],
  }),
  lists: many(lists),
}));

export const listsRelations = relations(lists, ({ one, many }) => ({
  space: one(spaces, {
    fields: [lists.spaceId],
    references: [spaces.id],
  }),
  folder: one(folders, {
    fields: [lists.folderId],
    references: [folders.id],
  }),
  tasks: many(tasks),
  customFields: many(customFields),
}));

export const tasksRelations = relations(tasks, ({ one, many }) => ({
  list: one(lists, {
    fields: [tasks.listId],
    references: [lists.id],
  }),
  parentTask: one(tasks, {
    fields: [tasks.parentTaskId],
    references: [tasks.id],
    relationName: "subtasks",
  }),
  subtasks: many(tasks, { relationName: "subtasks" }),
  assignee: one(users, {
    fields: [tasks.assigneeId],
    references: [users.id],
    relationName: "assignee",
  }),
  creator: one(users, {
    fields: [tasks.creatorId],
    references: [users.id],
    relationName: "creator",
  }),
  assignees: many(taskAssignees),
  tags: many(taskTags),
  customFieldValues: many(customFieldValues),
  comments: many(comments),
  dependencies: many(taskDependencies, { relationName: "task" }),
  dependentTasks: many(taskDependencies, { relationName: "dependsOn" }),
}));

export const tagsRelations = relations(tags, ({ one, many }) => ({
  workspace: one(workspaces, {
    fields: [tags.workspaceId],
    references: [workspaces.id],
  }),
  taskTags: many(taskTags),
}));

export const taskTagsRelations = relations(taskTags, ({ one }) => ({
  task: one(tasks, {
    fields: [taskTags.taskId],
    references: [tasks.id],
  }),
  tag: one(tags, {
    fields: [taskTags.tagId],
    references: [tags.id],
  }),
}));

export const taskAssigneesRelations = relations(taskAssignees, ({ one }) => ({
  task: one(tasks, {
    fields: [taskAssignees.taskId],
    references: [tasks.id],
  }),
  user: one(users, {
    fields: [taskAssignees.userId],
    references: [users.id],
  }),
}));

export const customFieldsRelations = relations(customFields, ({ one, many }) => ({
  list: one(lists, {
    fields: [customFields.listId],
    references: [lists.id],
  }),
  values: many(customFieldValues),
}));

export const customFieldValuesRelations = relations(customFieldValues, ({ one }) => ({
  task: one(tasks, {
    fields: [customFieldValues.taskId],
    references: [tasks.id],
  }),
  customField: one(customFields, {
    fields: [customFieldValues.customFieldId],
    references: [customFields.id],
  }),
}));

export const commentsRelations = relations(comments, ({ one }) => ({
  task: one(tasks, {
    fields: [comments.taskId],
    references: [tasks.id],
  }),
  user: one(users, {
    fields: [comments.userId],
    references: [users.id],
  }),
}));

export const taskDependenciesRelations = relations(taskDependencies, ({ one }) => ({
  task: one(tasks, {
    fields: [taskDependencies.taskId],
    references: [tasks.id],
    relationName: "task",
  }),
  dependsOnTask: one(tasks, {
    fields: [taskDependencies.dependsOnTaskId],
    references: [tasks.id],
    relationName: "dependsOn",
  }),
}));

export const brainConversationsRelations = relations(brainConversations, ({ one, many }) => ({
  workspace: one(workspaces, {
    fields: [brainConversations.workspaceId],
    references: [workspaces.id],
  }),
  user: one(users, {
    fields: [brainConversations.userId],
    references: [users.id],
  }),
  messages: many(brainMessages),
}));

export const brainMessagesRelations = relations(brainMessages, ({ one }) => ({
  conversation: one(brainConversations, {
    fields: [brainMessages.conversationId],
    references: [brainConversations.id],
  }),
}));

export const chatChannelsRelations = relations(chatChannels, ({ one, many }) => ({
  workspace: one(workspaces, {
    fields: [chatChannels.workspaceId],
    references: [workspaces.id],
  }),
  creator: one(users, {
    fields: [chatChannels.createdBy],
    references: [users.id],
  }),
  members: many(chatChannelMembers),
  messages: many(chatMessages),
}));

export const chatChannelMembersRelations = relations(chatChannelMembers, ({ one }) => ({
  channel: one(chatChannels, {
    fields: [chatChannelMembers.channelId],
    references: [chatChannels.id],
  }),
  user: one(users, {
    fields: [chatChannelMembers.userId],
    references: [users.id],
  }),
}));

export const chatMessagesRelations = relations(chatMessages, ({ one }) => ({
  channel: one(chatChannels, {
    fields: [chatMessages.channelId],
    references: [chatChannels.id],
  }),
  user: one(users, {
    fields: [chatMessages.userId],
    references: [users.id],
  }),
}));

export const goalsRelations = relations(goals, ({ one, many }) => ({
  workspace: one(workspaces, {
    fields: [goals.workspaceId],
    references: [workspaces.id],
  }),
  owner: one(users, {
    fields: [goals.ownerId],
    references: [users.id],
  }),
  goalTasks: many(goalTasks),
}));

export const goalTasksRelations = relations(goalTasks, ({ one }) => ({
  goal: one(goals, {
    fields: [goalTasks.goalId],
    references: [goals.id],
  }),
  task: one(tasks, {
    fields: [goalTasks.taskId],
    references: [tasks.id],
  }),
}));

export const workflowsRelations = relations(workflows, ({ one, many }) => ({
  workspace: one(workspaces, {
    fields: [workflows.workspaceId],
    references: [workspaces.id],
  }),
  creator: one(users, {
    fields: [workflows.createdBy],
    references: [users.id],
  }),
  tasks: many(workflowTasks),
  executions: many(workflowExecutions),
  scheduledRuns: many(scheduledWorkflows),
}));

export const workflowTasksRelations = relations(workflowTasks, ({ one, many }) => ({
  workflow: one(workflows, {
    fields: [workflowTasks.workflowId],
    references: [workflows.id],
  }),
  targetWorkflow: one(workflows, {
    fields: [workflowTasks.targetWorkflowId],
    references: [workflows.id],
  }),
  executions: many(taskExecutions),
}));

export const workflowExecutionsRelations = relations(workflowExecutions, ({ one, many }) => ({
  workflow: one(workflows, {
    fields: [workflowExecutions.workflowId],
    references: [workflows.id],
  }),
  triggeredBy: one(users, {
    fields: [workflowExecutions.triggeredBy],
    references: [users.id],
  }),
  taskExecutions: many(taskExecutions),
}));

export const taskExecutionsRelations = relations(taskExecutions, ({ one }) => ({
  workflowExecution: one(workflowExecutions, {
    fields: [taskExecutions.workflowExecutionId],
    references: [workflowExecutions.id],
  }),
  workflowTask: one(workflowTasks, {
    fields: [taskExecutions.workflowTaskId],
    references: [workflowTasks.id],
  }),
}));

export const scheduledWorkflowsRelations = relations(scheduledWorkflows, ({ one }) => ({
  workflow: one(workflows, {
    fields: [scheduledWorkflows.workflowId],
    references: [workflows.id],
  }),
  creator: one(users, {
    fields: [scheduledWorkflows.createdBy],
    references: [users.id],
  }),
}));

// Checklist items within tasks (ClickUp-like feature)
export const taskChecklistItems = pgTable("task_checklist_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  taskId: varchar("task_id").notNull().references(() => tasks.id, { onDelete: "cascade" }),
  content: text("content").notNull(),
  isCompleted: boolean("is_completed").default(false),
  position: integer("position").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const taskChecklistItemsRelations = relations(taskChecklistItems, ({ one }) => ({
  task: one(tasks, {
    fields: [taskChecklistItems.taskId],
    references: [tasks.id],
  }),
}));

// Time entries for detailed time tracking
export const timeEntries = pgTable("time_entries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  taskId: varchar("task_id").notNull().references(() => tasks.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  description: text("description"),
  duration: integer("duration").notNull(), // in minutes
  startTime: timestamp("start_time"),
  endTime: timestamp("end_time"),
  isBillable: boolean("is_billable").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const timeEntriesRelations = relations(timeEntries, ({ one }) => ({
  task: one(tasks, {
    fields: [timeEntries.taskId],
    references: [tasks.id],
  }),
  user: one(users, {
    fields: [timeEntries.userId],
    references: [users.id],
  }),
}));

// Attachments for tasks
export const attachments = pgTable("attachments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  taskId: varchar("task_id").notNull().references(() => tasks.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  fileName: text("file_name").notNull(),
  fileType: varchar("file_type", { length: 100 }),
  fileSize: integer("file_size"), // in bytes
  fileUrl: text("file_url").notNull(), // storage URL or base64 for small files
  thumbnailUrl: text("thumbnail_url"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const attachmentsRelations = relations(attachments, ({ one }) => ({
  task: one(tasks, {
    fields: [attachments.taskId],
    references: [tasks.id],
  }),
  user: one(users, {
    fields: [attachments.userId],
    references: [users.id],
  }),
}));

// Notifications
export const notificationTypeEnum = pgEnum("notification_type", [
  "task_assigned", "task_due", "task_completed", "comment_added", 
  "mention", "reminder", "workflow_completed", "goal_progress"
]);

export const notifications = pgTable("notifications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  workspaceId: varchar("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  type: notificationTypeEnum("type").notNull(),
  title: text("title").notNull(),
  message: text("message"),
  entityType: varchar("entity_type", { length: 50 }), // task, goal, workflow, etc.
  entityId: varchar("entity_id"),
  isRead: boolean("is_read").default(false),
  readAt: timestamp("read_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, {
    fields: [notifications.userId],
    references: [users.id],
  }),
  workspace: one(workspaces, {
    fields: [notifications.workspaceId],
    references: [workspaces.id],
  }),
}));

// Recurring task configuration
export const recurrenceTypeEnum = pgEnum("recurrence_type", [
  "daily", "weekly", "biweekly", "monthly", "yearly", "custom"
]);

export const recurringTasks = pgTable("recurring_tasks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  taskId: varchar("task_id").notNull().references(() => tasks.id, { onDelete: "cascade" }),
  recurrenceType: recurrenceTypeEnum("recurrence_type").notNull(),
  interval: integer("interval").default(1), // every N days/weeks/etc
  daysOfWeek: integer("days_of_week").array(), // 0-6 for weekly recurrence
  dayOfMonth: integer("day_of_month"), // 1-31 for monthly
  monthOfYear: integer("month_of_year"), // 1-12 for yearly
  startDate: timestamp("start_date").notNull(),
  endDate: timestamp("end_date"), // null for infinite
  lastGeneratedAt: timestamp("last_generated_at"),
  nextDueAt: timestamp("next_due_at"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const recurringTasksRelations = relations(recurringTasks, ({ one }) => ({
  task: one(tasks, {
    fields: [recurringTasks.taskId],
    references: [tasks.id],
  }),
}));

// Comment reactions (emoji reactions)
export const commentReactions = pgTable("comment_reactions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  commentId: varchar("comment_id").notNull().references(() => comments.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  emoji: varchar("emoji", { length: 20 }).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const commentReactionsRelations = relations(commentReactions, ({ one }) => ({
  comment: one(comments, {
    fields: [commentReactions.commentId],
    references: [comments.id],
  }),
  user: one(users, {
    fields: [commentReactions.userId],
    references: [users.id],
  }),
}));

// Task watchers - users following a task
export const taskWatchers = pgTable("task_watchers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  taskId: varchar("task_id").notNull().references(() => tasks.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow(),
});

export const taskWatchersRelations = relations(taskWatchers, ({ one }) => ({
  task: one(tasks, {
    fields: [taskWatchers.taskId],
    references: [tasks.id],
  }),
  user: one(users, {
    fields: [taskWatchers.userId],
    references: [users.id],
  }),
}));

// Reminders
export const reminders = pgTable("reminders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  taskId: varchar("task_id").notNull().references(() => tasks.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  reminderAt: timestamp("reminder_at").notNull(),
  message: text("message"),
  isSent: boolean("is_sent").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const remindersRelations = relations(reminders, ({ one }) => ({
  task: one(tasks, {
    fields: [reminders.taskId],
    references: [tasks.id],
  }),
  user: one(users, {
    fields: [reminders.userId],
    references: [users.id],
  }),
}));

// Activity log for tracking changes
export const activityLog = pgTable("activity_log", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  workspaceId: varchar("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  action: varchar("action", { length: 100 }).notNull(), // created, updated, deleted, commented, etc.
  entityType: varchar("entity_type", { length: 50 }).notNull(), // task, list, space, etc.
  entityId: varchar("entity_id").notNull(),
  entityName: text("entity_name"),
  details: jsonb("details"), // additional context
  createdAt: timestamp("created_at").defaultNow(),
});

export const activityLogRelations = relations(activityLog, ({ one }) => ({
  workspace: one(workspaces, {
    fields: [activityLog.workspaceId],
    references: [workspaces.id],
  }),
  user: one(users, {
    fields: [activityLog.userId],
    references: [users.id],
  }),
}));

// Insert schemas
export const upsertUserSchema = createInsertSchema(users).pick({
  id: true,
  email: true,
  firstName: true,
  lastName: true,
  profileImageUrl: true,
});

export const insertWorkspaceSchema = createInsertSchema(workspaces).pick({
  name: true,
});

export const insertSpaceSchema = createInsertSchema(spaces).pick({
  name: true,
  workspaceId: true,
  color: true,
  isPrivate: true,
  isFavorite: true,
});

export const insertFolderSchema = createInsertSchema(folders).pick({
  name: true,
  spaceId: true,
});

export const insertListSchema = createInsertSchema(lists).pick({
  name: true,
  spaceId: true,
  folderId: true,
});

export const insertTaskSchema = createInsertSchema(tasks).pick({
  name: true,
  description: true,
  listId: true,
  parentTaskId: true,
  status: true,
  priority: true,
  dueDate: true,
  assigneeId: true,
  position: true,
  timeEstimate: true,
  timeSpent: true,
}).extend({
  listId: z.string().optional(),
  workspaceId: z.string().optional(),
  assigneeIds: z.array(z.string()).optional(),
});

export const updateTaskSchema = insertTaskSchema.partial();

export const insertTagSchema = createInsertSchema(tags).pick({
  name: true,
  color: true,
  workspaceId: true,
});

export const insertCustomFieldSchema = createInsertSchema(customFields).pick({
  name: true,
  type: true,
  listId: true,
  options: true,
});

export const insertCustomFieldValueSchema = createInsertSchema(customFieldValues).pick({
  taskId: true,
  customFieldId: true,
  value: true,
});

export const insertCommentSchema = createInsertSchema(comments).pick({
  content: true,
  taskId: true,
});

export const insertTaskAssigneeSchema = createInsertSchema(taskAssignees).pick({
  taskId: true,
  userId: true,
});

export const insertChecklistItemSchema = createInsertSchema(taskChecklistItems).pick({
  taskId: true,
  content: true,
  isCompleted: true,
  position: true,
});

export const updateChecklistItemSchema = insertChecklistItemSchema.partial();

export const insertBrainConversationSchema = createInsertSchema(brainConversations).pick({
  title: true,
  workspaceId: true,
});

export const insertBrainMessageSchema = createInsertSchema(brainMessages).pick({
  conversationId: true,
  role: true,
  content: true,
});

export const insertChatChannelSchema = createInsertSchema(chatChannels).pick({
  name: true,
  description: true,
  workspaceId: true,
  isPrivate: true,
  isDirect: true,
});

export const insertChatMessageSchema = createInsertSchema(chatMessages).pick({
  channelId: true,
  content: true,
});

// Type exports
export type UpsertUser = z.infer<typeof upsertUserSchema>;
export type User = typeof users.$inferSelect;

export type InsertWorkspace = z.infer<typeof insertWorkspaceSchema>;
export type Workspace = typeof workspaces.$inferSelect;

export type InsertSpace = z.infer<typeof insertSpaceSchema>;
export type Space = typeof spaces.$inferSelect;

export type InsertFolder = z.infer<typeof insertFolderSchema>;
export type Folder = typeof folders.$inferSelect;

export type InsertList = z.infer<typeof insertListSchema>;
export type List = typeof lists.$inferSelect;

export type InsertTask = z.infer<typeof insertTaskSchema>;
export type UpdateTask = z.infer<typeof updateTaskSchema>;
export type Task = typeof tasks.$inferSelect;

export type InsertTag = z.infer<typeof insertTagSchema>;
export type Tag = typeof tags.$inferSelect;

export type InsertCustomField = z.infer<typeof insertCustomFieldSchema>;
export type CustomField = typeof customFields.$inferSelect;

export type InsertCustomFieldValue = z.infer<typeof insertCustomFieldValueSchema>;
export type CustomFieldValue = typeof customFieldValues.$inferSelect;

export type InsertComment = z.infer<typeof insertCommentSchema>;
export type Comment = typeof comments.$inferSelect;

export type InsertChecklistItem = z.infer<typeof insertChecklistItemSchema>;
export type UpdateChecklistItem = z.infer<typeof updateChecklistItemSchema>;
export type ChecklistItem = typeof taskChecklistItems.$inferSelect;

export type TaskDependency = typeof taskDependencies.$inferSelect;
export type WorkspaceMember = typeof workspaceMembers.$inferSelect;

// Time entry schemas and types
export const insertTimeEntrySchema = createInsertSchema(timeEntries).pick({
  taskId: true,
  description: true,
  duration: true,
  startTime: true,
  endTime: true,
  isBillable: true,
});

export type InsertTimeEntry = z.infer<typeof insertTimeEntrySchema>;
export type TimeEntry = typeof timeEntries.$inferSelect;

export type TimeEntryWithDetails = TimeEntry & {
  user: User;
  task: Task;
};

// Attachment schemas and types
export const insertAttachmentSchema = createInsertSchema(attachments).pick({
  taskId: true,
  fileName: true,
  fileType: true,
  fileSize: true,
  fileUrl: true,
  thumbnailUrl: true,
});

export type InsertAttachment = z.infer<typeof insertAttachmentSchema>;
export type Attachment = typeof attachments.$inferSelect;

export type AttachmentWithUser = Attachment & {
  user: User;
};

// Notification schemas and types
export const insertNotificationSchema = createInsertSchema(notifications).pick({
  workspaceId: true,
  type: true,
  title: true,
  message: true,
  entityType: true,
  entityId: true,
});

export type InsertNotification = z.infer<typeof insertNotificationSchema>;
export type Notification = typeof notifications.$inferSelect;

// Recurring task schemas and types
export const insertRecurringTaskSchema = createInsertSchema(recurringTasks).pick({
  taskId: true,
  recurrenceType: true,
  interval: true,
  daysOfWeek: true,
  dayOfMonth: true,
  monthOfYear: true,
  startDate: true,
  endDate: true,
  isActive: true,
});

export type InsertRecurringTask = z.infer<typeof insertRecurringTaskSchema>;
export type RecurringTask = typeof recurringTasks.$inferSelect;

export type RecurringTaskWithDetails = RecurringTask & {
  task: Task;
};

// Comment reaction schemas and types
export const insertCommentReactionSchema = createInsertSchema(commentReactions).pick({
  commentId: true,
  emoji: true,
});

export type InsertCommentReaction = z.infer<typeof insertCommentReactionSchema>;
export type CommentReaction = typeof commentReactions.$inferSelect;

export type CommentReactionWithUser = CommentReaction & {
  user: User;
};

// Task watcher schemas and types
export const insertTaskWatcherSchema = createInsertSchema(taskWatchers).pick({
  taskId: true,
});

export type InsertTaskWatcher = z.infer<typeof insertTaskWatcherSchema>;
export type TaskWatcher = typeof taskWatchers.$inferSelect;

// Reminder schemas and types
export const insertReminderSchema = createInsertSchema(reminders).pick({
  taskId: true,
  reminderAt: true,
  message: true,
});

export type InsertReminder = z.infer<typeof insertReminderSchema>;
export type Reminder = typeof reminders.$inferSelect;

export type InsertTaskAssignee = z.infer<typeof insertTaskAssigneeSchema>;
export type TaskAssignee = typeof taskAssignees.$inferSelect;

export type InsertBrainConversation = z.infer<typeof insertBrainConversationSchema>;
export type BrainConversation = typeof brainConversations.$inferSelect;

export type InsertBrainMessage = z.infer<typeof insertBrainMessageSchema>;
export type BrainMessage = typeof brainMessages.$inferSelect;

export type InsertChatChannel = z.infer<typeof insertChatChannelSchema>;
export type ChatChannel = typeof chatChannels.$inferSelect;

export type ChatChannelMember = typeof chatChannelMembers.$inferSelect;

export type InsertChatMessage = z.infer<typeof insertChatMessageSchema>;
export type ChatMessage = typeof chatMessages.$inferSelect;

// Extended types with relations for frontend use
export type CommentWithReactions = Comment & {
  user: User;
  reactions?: CommentReaction[];
};

export type TaskWithDetails = Task & {
  assignee?: User | null;
  assignees?: (TaskAssignee & { user: User })[];
  creator: User;
  tags?: (Tag & { taskTags: any })[];
  subtasks?: Task[];
  comments?: CommentWithReactions[];
  customFieldValues?: (CustomFieldValue & { customField: CustomField })[];
  checklistItems?: ChecklistItem[];
  dependencies?: TaskDependency[];
  dependentTasks?: TaskDependency[];
  attachments?: AttachmentWithUser[];
  timeEntries?: TimeEntryWithDetails[];
  watchers?: (TaskWatcher & { user: User })[];
  reminders?: Reminder[];
  recurrence?: RecurringTask | null;
};

export type ListWithTasks = List & {
  tasks: TaskWithDetails[];
};

export type SpaceWithLists = Space & {
  lists: List[];
  folders: (Folder & { lists: List[] })[];
};

export type BrainConversationWithMessages = BrainConversation & {
  messages: BrainMessage[];
};

export type ChatChannelWithDetails = ChatChannel & {
  members?: (ChatChannelMember & { user: User })[];
  messages?: (ChatMessage & { user: User })[];
};

export type ChatMessageWithUser = ChatMessage & {
  user: User;
};

export const insertGoalSchema = createInsertSchema(goals).pick({
  name: true,
  description: true,
  workspaceId: true,
  targetValue: true,
  currentValue: true,
  unit: true,
  dueDate: true,
  status: true,
});

export type InsertGoal = z.infer<typeof insertGoalSchema>;
export type Goal = typeof goals.$inferSelect;

export type GoalWithDetails = Goal & {
  owner: User;
  tasks?: Task[];
};

export const insertActivityLogSchema = createInsertSchema(activityLog).pick({
  workspaceId: true,
  action: true,
  entityType: true,
  entityId: true,
  entityName: true,
  details: true,
});

export type InsertActivityLog = z.infer<typeof insertActivityLogSchema>;
export type ActivityLog = typeof activityLog.$inferSelect;

export type ActivityLogWithUser = ActivityLog & {
  user: User;
};

// Workflow insert schemas
export const insertWorkflowSchema = createInsertSchema(workflows).pick({
  name: true,
  description: true,
  workspaceId: true,
  mode: true,
  isActive: true,
});

export const updateWorkflowSchema = insertWorkflowSchema.partial();

export const insertWorkflowTaskSchema = createInsertSchema(workflowTasks).pick({
  workflowId: true,
  name: true,
  type: true,
  command: true,
  packages: true,
  targetWorkflowId: true,
  position: true,
  timeout: true,
  continueOnError: true,
});

export const updateWorkflowTaskSchema = insertWorkflowTaskSchema.partial();

export const insertScheduledWorkflowSchema = createInsertSchema(scheduledWorkflows).pick({
  workflowId: true,
  name: true,
  cronExpression: true,
  description: true,
  isActive: true,
});

export const updateScheduledWorkflowSchema = insertScheduledWorkflowSchema.partial();

// Workflow type exports
export type InsertWorkflow = z.infer<typeof insertWorkflowSchema>;
export type UpdateWorkflow = z.infer<typeof updateWorkflowSchema>;
export type Workflow = typeof workflows.$inferSelect;

export type InsertWorkflowTask = z.infer<typeof insertWorkflowTaskSchema>;
export type UpdateWorkflowTask = z.infer<typeof updateWorkflowTaskSchema>;
export type WorkflowTask = typeof workflowTasks.$inferSelect;

export type WorkflowExecution = typeof workflowExecutions.$inferSelect;
export type TaskExecution = typeof taskExecutions.$inferSelect;

export type InsertScheduledWorkflow = z.infer<typeof insertScheduledWorkflowSchema>;
export type UpdateScheduledWorkflow = z.infer<typeof updateScheduledWorkflowSchema>;
export type ScheduledWorkflow = typeof scheduledWorkflows.$inferSelect;

// Extended types with relations for frontend use
export type WorkflowWithDetails = Workflow & {
  creator: User;
  tasks: WorkflowTask[];
  executions?: WorkflowExecution[];
};

export type WorkflowExecutionWithDetails = WorkflowExecution & {
  workflow: Workflow;
  triggeredBy: User;
  taskExecutions: (TaskExecution & { workflowTask: WorkflowTask })[];
};

export type ScheduledWorkflowWithDetails = ScheduledWorkflow & {
  workflow: Workflow;
  creator: User;
};
