# Prasuti Workplaces Bug Report

This document contains 20 bugs identified in the Prasuti Workplaces task management application.

---

## Bug 1: Timer Interval Memory Leak on Unmount

**File:** `client/src/components/task-detail-panel.tsx` (lines 318-335)

**Description:** The timer interval cleanup in the effect dependency array can leave stale intervals if `isTimerRunning` changes rapidly.

**Code:**
```typescript
useEffect(() => {
  if (isTimerRunning) {
    timerIntervalRef.current = setInterval(() => {
      setCurrentSessionTime((prev) => prev + 1);
    }, 1000);
  } else {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
  }

  return () => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
    }
  };
}, [isTimerRunning]);
```

**Issue:** If `isTimerRunning` toggles to `true`, a new interval is created before the previous one is cleared in the cleanup function. The effect creates a new interval immediately when `isTimerRunning` becomes true, but doesn't clear any existing interval first.

**Fix:** Clear the interval at the beginning of the effect before creating a new one:
```typescript
useEffect(() => {
  if (timerIntervalRef.current) {
    clearInterval(timerIntervalRef.current);
    timerIntervalRef.current = null;
  }
  
  if (isTimerRunning) {
    timerIntervalRef.current = setInterval(() => {
      setCurrentSessionTime((prev) => prev + 1);
    }, 1000);
  }

  return () => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
    }
  };
}, [isTimerRunning]);
```

---

## Bug 2: WebSocket Reconnection Creates Multiple Connections

**File:** `client/src/pages/chat.tsx` (lines 71-167)

**Description:** Race condition in WebSocket reconnection logic can create multiple simultaneous connections.

**Code:**
```typescript
const connect = () => {
  if (isAborted) return;
  
  if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
    wsRef.current.close();
  }
  
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
  // ...
  wsRef.current = ws;
};
```

**Issue:** The check only closes if `readyState === WebSocket.OPEN`, but WebSocket can also be in `CONNECTING` state. If a previous connection is still connecting when `connect()` is called again, a new WebSocket is created without closing the pending one.

**Fix:** Also check for `CONNECTING` state:
```typescript
if (wsRef.current && (wsRef.current.readyState === WebSocket.OPEN || 
    wsRef.current.readyState === WebSocket.CONNECTING)) {
  wsRef.current.close();
}
```

---

## Bug 3: Missing Error Handling for Null Task in Timer Save

**File:** `client/src/components/task-detail-panel.tsx` (lines 340-366)

**Description:** The panel close effect attempts to save timer data even when taskId might become invalid.

**Code:**
```typescript
useEffect(() => {
  if (!open && taskId) {
    const totalSeconds = currentSessionTimeRef.current;
    if (isTimerRunningRef.current || totalSeconds > 0) {
      const sessionMinutes = Math.round(totalSeconds / 60);
      if (totalSeconds >= 30) {
        const newTimeSpent = baseTimeSpentRef.current + sessionMinutes;
        try {
          updateTaskMutateRef.current(
            { timeSpent: newTimeSpent },
            // ...
          );
        } catch (error) {
          console.error("Failed to save timer on panel close:", error);
        }
      }
    }
    // ...
  }
}, [open, taskId]);
```

**Issue:** If the task was deleted while the panel was open, the mutation will fail. The error is only logged but the UI doesn't inform the user their time wasn't saved.

**Fix:** Add a check to verify the task still exists before attempting to save, and show a toast notification on failure.

---

## Bug 4: Race Condition in Task Update Mutation

**File:** `client/src/components/task-detail-panel.tsx` (lines 278-298)

**Description:** The `handlePauseTimer` function updates local state in `onSuccess` callback, but this can race with the next timer start.

**Code:**
```typescript
const handlePauseTimer = () => {
  if (currentSessionTime > 0) {
    const sessionMinutes = Math.floor(currentSessionTime / 60);
    const remainingSeconds = currentSessionTime % 60;
    if (sessionMinutes > 0) {
      const newTimeSpent = baseTimeSpent + sessionMinutes;
      updateTaskMutation.mutate(
        { timeSpent: newTimeSpent },
        {
          onSuccess: () => {
            setBaseTimeSpent(newTimeSpent); // Async update
          },
        }
      );
    }
    setCurrentSessionTime(remainingSeconds); // Sync update
  }
  setIsTimerRunning(false);
};
```

**Issue:** If user pauses then quickly starts the timer again, `baseTimeSpent` won't be updated yet (waiting for API response), causing time tracking to be inaccurate.

**Fix:** Use optimistic updates - set `baseTimeSpent` immediately and revert on error:
```typescript
const handlePauseTimer = () => {
  if (currentSessionTime > 0) {
    const sessionMinutes = Math.floor(currentSessionTime / 60);
    const remainingSeconds = currentSessionTime % 60;
    if (sessionMinutes > 0) {
      const newTimeSpent = baseTimeSpent + sessionMinutes;
      setBaseTimeSpent(newTimeSpent); // Optimistic update
      updateTaskMutation.mutate(
        { timeSpent: newTimeSpent },
        {
          onError: () => {
            setBaseTimeSpent(baseTimeSpent); // Revert on error
          },
        }
      );
    }
    setCurrentSessionTime(remainingSeconds);
  }
  setIsTimerRunning(false);
};
```

---

## Bug 5: Memory Leak in MemStorage - No Cleanup of Orphaned Records

**File:** `server/storage.ts` (lines 598-624)

**Description:** When deleting a task, task assignees are deleted but the code uses an incomplete pattern.

**Code:**
```typescript
async deleteTask(id: string): Promise<void> {
  // Cascade delete subtasks first
  const subtasks = await this.getTaskSubtasks(id);
  for (const subtask of subtasks) {
    await this.deleteTask(subtask.id);
  }
  
  // Delete task comments
  // Delete checklist items
  // Delete task tags
  
  // Delete task assignees
  const taskAssigneeEntries = Array.from(this.taskAssigneesMap.entries())
    .filter(([_, tt]) => tt.taskId === id);
  // Code is truncated but pattern suggests deletion follows
```

**Issue:** The `taskDependencies` map entries are not cleaned up when a task is deleted. This leaves orphaned dependency records pointing to non-existent tasks.

**Fix:** Add cleanup for task dependencies:
```typescript
// Delete task dependencies (both directions)
const dependencyEntries = Array.from(this.taskDependencies.entries())
  .filter(([_, td]) => td.taskId === id || td.dependsOnTaskId === id);
for (const [key] of dependencyEntries) {
  this.taskDependencies.delete(key);
}
```

---

## Bug 6: Stale Closure in WebSocket Message Handler

**File:** `client/src/pages/chat.tsx` (lines 106-116)

**Description:** The WebSocket `onmessage` handler captures `channelId` in a closure that becomes stale.

**Code:**
```typescript
ws.onmessage = (event) => {
  if (isAborted) return;
  try {
    const data = JSON.parse(event.data);
    if (data.type === "new_message" && data.message) {
      queryClient.invalidateQueries({ queryKey: ["/api/chat/channels", channelId, "messages"] });
    }
  } catch (error) {
    console.error("WebSocket message error:", error);
  }
};
```

**Issue:** If the user switches channels while messages arrive, `channelId` in the closure still references the old channel, invalidating the wrong query.

**Fix:** Use a ref for channelId or check message's channelId:
```typescript
if (data.type === "new_message" && data.message && data.message.channelId === channelId) {
  queryClient.invalidateQueries({ queryKey: ["/api/chat/channels", channelId, "messages"] });
}
```

---

## Bug 7: Missing Validation for Negative Time Values

**File:** `server/routes.ts` - Task PATCH endpoint

**Description:** The task update endpoint doesn't validate that `timeSpent` and `timeEstimate` are non-negative.

**Issue:** A malicious client could send negative values:
```json
{ "timeSpent": -100 }
```

This would corrupt the time tracking data.

**Fix:** Add validation in the route:
```typescript
if (data.timeSpent !== undefined && data.timeSpent < 0) {
  return res.status(400).json({ message: "timeSpent cannot be negative" });
}
if (data.timeEstimate !== undefined && data.timeEstimate < 0) {
  return res.status(400).json({ message: "timeEstimate cannot be negative" });
}
```

---

## Bug 8: Double-Submit on Comment Form

**File:** `client/src/components/task-detail-panel.tsx` (lines 192-196)

**Description:** The comment form doesn't disable the input during submission.

**Code:**
```typescript
const handleAddComment = (e: React.FormEvent) => {
  e.preventDefault();
  if (!commentText.trim()) return;
  addCommentMutation.mutate(commentText.trim());
};
```

**Issue:** Users can rapidly click the submit button or press Enter multiple times, causing duplicate comments to be created before the mutation completes.

**Fix:** Check mutation pending state before submitting:
```typescript
const handleAddComment = (e: React.FormEvent) => {
  e.preventDefault();
  if (!commentText.trim() || addCommentMutation.isPending) return;
  addCommentMutation.mutate(commentText.trim());
};
```

---

## Bug 9: Unhandled Promise Rejection in Workspace Creation

**File:** `server/routes.ts` (lines 123-142)

**Description:** The current workspace endpoint creates a default workspace without proper error handling.

**Code:**
```typescript
app.get("/api/workspaces/current", isAuthenticated, async (req: AuthRequest, res) => {
  try {
    const userId = req.user?.claims?.sub;
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    let workspace = await storage.getCurrentWorkspace(userId);

    // Create default workspace if none exists
    if (!workspace) {
      workspace = await storage.createWorkspace({ name: "My Workspace" }, userId);
    }

    res.json(workspace);
  } catch (error) {
    console.error("Error fetching current workspace:", error);
    res.status(500).json({ message: "Failed to fetch workspace" });
  }
});
```

**Issue:** If `createWorkspace` fails (e.g., database constraint violation), the error message says "Failed to fetch workspace" which is misleading.

**Fix:** Differentiate between fetch and create errors:
```typescript
if (!workspace) {
  try {
    workspace = await storage.createWorkspace({ name: "My Workspace" }, userId);
  } catch (createError) {
    console.error("Error creating default workspace:", createError);
    return res.status(500).json({ message: "Failed to create default workspace" });
  }
}
```

---

## Bug 10: Query Key Mismatch for Checklist Items

**File:** `client/src/components/task-detail-panel.tsx` (lines 127-130)

**Description:** The checklist items query uses an inconsistent query key format.

**Code:**
```typescript
const { data: checklistItems = [] } = useQuery<ChecklistItem[]>({
  queryKey: ["/api/tasks", taskId, "checklist-items"],
  enabled: !!taskId && open,
});
```

**Issue:** The query key format `["/api/tasks", taskId, "checklist-items"]` doesn't match the actual API endpoint `/api/tasks/${taskId}/checklist-items`. While this works for caching, it's inconsistent with other query key patterns in the application which use the full path.

**Fix:** Use consistent query key format across the application for maintainability.

---

## Bug 11: Concurrent Task Deletion Race Condition

**File:** `server/storage.ts` - MemStorage class

**Description:** The `deleteTask` method in MemStorage doesn't use transactions, allowing race conditions.

**Code:**
```typescript
async deleteTask(id: string): Promise<void> {
  const subtasks = await this.getTaskSubtasks(id);
  for (const subtask of subtasks) {
    await this.deleteTask(subtask.id);
  }
  // ... more deletions
  this.tasks.delete(id);
}
```

**Issue:** If two concurrent requests try to delete the same task or related tasks, the cascading deletes can interfere with each other, potentially leaving orphaned data or throwing errors.

**Fix:** Implement locking mechanism or check existence before each operation.

---

## Bug 12: Missing null check in getUserInitials

**File:** `client/src/components/task-detail-panel.tsx` (lines 248-253)

**Description:** The `getUserInitials` function can produce unexpected results.

**Code:**
```typescript
const getUserInitials = (user: UserType | null | undefined) => {
  if (!user) return "";
  const first = user.firstName?.[0] || "";
  const last = user.lastName?.[0] || "";
  return (first + last) || user.email?.[0]?.toUpperCase() || "";
};
```

**Issue:** If `user.email` is an empty string, `user.email?.[0]` returns `undefined`, which is then uppercased causing an error in strict mode. Also, the empty string check `|| ""` at the end is redundant when returning uppercase.

**Fix:** 
```typescript
const getUserInitials = (user: UserType | null | undefined) => {
  if (!user) return "";
  const first = user.firstName?.[0] || "";
  const last = user.lastName?.[0] || "";
  if (first || last) return (first + last).toUpperCase();
  const emailFirst = user.email?.[0];
  return emailFirst ? emailFirst.toUpperCase() : "?";
};
```

---

## Bug 13: WebSocket Message Not Validated

**File:** `client/src/pages/chat.tsx` (lines 106-116)

**Description:** WebSocket messages are parsed without validation of expected structure.

**Code:**
```typescript
ws.onmessage = (event) => {
  if (isAborted) return;
  try {
    const data = JSON.parse(event.data);
    if (data.type === "new_message" && data.message) {
      queryClient.invalidateQueries({ queryKey: ["/api/chat/channels", channelId, "messages"] });
    }
  } catch (error) {
    console.error("WebSocket message error:", error);
  }
};
```

**Issue:** No validation that `data` is an object. If the server sends a JSON array or primitive, `data.type` access could behave unexpectedly. Also, malformed messages from a compromised server could cause issues.

**Fix:** Add proper validation:
```typescript
const data = JSON.parse(event.data);
if (data && typeof data === 'object' && data.type === "new_message" && data.message) {
  // ...
}
```

---

## Bug 14: Date Handling Inconsistency

**File:** `client/src/pages/chat.tsx` (lines 191-207)

**Description:** The `getMessageDateLabel` function has redundant try-catch and inconsistent error handling.

**Code:**
```typescript
const getMessageDateLabel = (date: Date) => {
  try {
    const messageDate = new Date(date);
    if (isNaN(messageDate.getTime())) {
      return "Unknown Date";
    }
    // ...
  } catch {
    return "Unknown Date";
  }
};
```

**Issue:** The `new Date()` constructor doesn't throw errors - it returns Invalid Date. The try-catch is unnecessary for this operation. However, the `format()` call from date-fns CAN throw on invalid dates.

**Fix:** Move try-catch to where it's actually needed:
```typescript
const getMessageDateLabel = (date: Date) => {
  const messageDate = new Date(date);
  if (isNaN(messageDate.getTime())) {
    return "Unknown Date";
  }
  if (isToday(messageDate)) return "Today";
  if (isYesterday(messageDate)) return "Yesterday";
  try {
    return format(messageDate, "EEEE, MMMM d");
  } catch {
    return "Unknown Date";
  }
};
```

---

## Bug 15: OpenAI Client Null Check Missing in AI Routes

**File:** `server/routes.ts` (lines 9-11)

**Description:** OpenAI client is conditionally created but may not be checked everywhere it's used.

**Code:**
```typescript
const openai = process.env.OPENAI_API_KEY 
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;
```

**Issue:** If any route using `openai` doesn't check for null, calling methods on it will cause a runtime error. The AI/Brain routes need to consistently check this.

**Fix:** All routes using `openai` should check:
```typescript
if (!openai) {
  return res.status(503).json({ message: "AI features are not configured" });
}
```

---

## Bug 16: Task Position Not Recalculated on Move

**File:** `server/storage.ts` - updateTask method

**Description:** When updating a task's `position`, other tasks' positions are not adjusted.

**Code:**
```typescript
async updateTask(id: string, data: UpdateTask): Promise<Task | undefined> {
  const task = this.tasks.get(id);
  if (!task) return undefined;
  const updated = { ...task, ...data, updatedAt: new Date() };
  this.tasks.set(id, updated);
  return updated;
}
```

**Issue:** If task A has position 1 and you move task B to position 1, both tasks will have the same position, causing inconsistent ordering. Tasks should be reindexed when positions change.

**Fix:** Implement position reindexing:
```typescript
async updateTask(id: string, data: UpdateTask): Promise<Task | undefined> {
  const task = this.tasks.get(id);
  if (!task) return undefined;
  
  if (data.position !== undefined && data.position !== task.position) {
    // Reindex other tasks in the list
    const listTasks = await this.getListTasks(task.listId);
    for (const t of listTasks) {
      if (t.id !== id && t.position >= data.position) {
        this.tasks.set(t.id, { ...t, position: t.position + 1 });
      }
    }
  }
  
  const updated = { ...task, ...data, updatedAt: new Date() };
  this.tasks.set(id, updated);
  return updated;
}
```

---

## Bug 17: Incorrect Admin Count Check

**File:** `server/routes.ts` (lines 309-311)

**Description:** The check for last admin is incorrect.

**Code:**
```typescript
const adminCount = members.filter(m => m.role === 'admin' || m.role === 'owner').length;
if (targetMember.role === 'admin' && adminCount <= 1) {
  return res.status(400).json({ message: "Cannot remove the last admin" });
}
```

**Issue:** This counts both admins AND owners, but only prevents removing admins. If there's 1 owner and 1 admin, you can still remove the admin because `adminCount` is 2. The logic should prevent removing the last non-owner admin only if there are no other admins.

**Fix:** 
```typescript
const adminCount = members.filter(m => m.role === 'admin').length;
const ownerCount = members.filter(m => m.role === 'owner').length;
if (targetMember.role === 'admin' && adminCount <= 1 && ownerCount === 0) {
  return res.status(400).json({ message: "Cannot remove the last admin when there's no owner" });
}
```

---

## Bug 18: Missing Scroll Position Preservation

**File:** `client/src/pages/chat.tsx` (lines 169-171)

**Description:** Messages auto-scroll to bottom on every message array change.

**Code:**
```typescript
useEffect(() => {
  messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
}, [messages]);
```

**Issue:** When a user scrolls up to read history and new messages arrive, the view jumps to the bottom. This is disruptive UX - users should only auto-scroll when already at the bottom.

**Fix:** Track scroll position and only auto-scroll if user is near bottom:
```typescript
const scrollAreaRef = useRef<HTMLDivElement>(null);
const isNearBottom = useRef(true);

const handleScroll = () => {
  if (scrollAreaRef.current) {
    const { scrollTop, scrollHeight, clientHeight } = scrollAreaRef.current;
    isNearBottom.current = scrollHeight - scrollTop - clientHeight < 100;
  }
};

useEffect(() => {
  if (isNearBottom.current) {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }
}, [messages]);
```

---

## Bug 19: Workspace Member Deletion Uses Wrong ID

**File:** `server/storage.ts` (line 364-366)

**Description:** The `removeWorkspaceMember` method receives `memberId` but the parameter is used inconsistently.

**Code:**
```typescript
async removeWorkspaceMember(workspaceId: string, memberId: string): Promise<void> {
  this.workspaceMembers.delete(memberId);
}
```

**Issue:** The `workspaceId` parameter is received but never used. While this works for MemStorage where `memberId` is the map key, it could cause issues:
1. No verification that the member belongs to the specified workspace
2. Inconsistent with the interface signature that implies workspace-scoped operation

**Fix:** Verify membership before deletion:
```typescript
async removeWorkspaceMember(workspaceId: string, memberId: string): Promise<void> {
  const member = this.workspaceMembers.get(memberId);
  if (member && member.workspaceId === workspaceId) {
    this.workspaceMembers.delete(memberId);
  }
}
```

---

## Bug 20: Form State Not Reset on Task Change

**File:** `client/src/components/task-detail-panel.tsx`

**Description:** When switching between tasks, editing states persist incorrectly.

**Code:**
```typescript
useEffect(() => {
  setIsTimerRunning(false);
  setCurrentSessionTime(0);
  if (timerIntervalRef.current) {
    clearInterval(timerIntervalRef.current);
    timerIntervalRef.current = null;
  }
}, [taskId]);
```

**Issue:** The effect resets timer state on task change, but doesn't reset:
- `editingName` / `editingDescription` states
- `tempName` / `tempDescription` values
- `cancelingNameEdit` / `cancelingDescriptionEdit` flags

If a user is editing a task name, then clicks another task, the editing state persists with stale values.

**Fix:** Reset all editing states when taskId changes:
```typescript
useEffect(() => {
  setIsTimerRunning(false);
  setCurrentSessionTime(0);
  setEditingName(false);
  setEditingDescription(false);
  setTempName("");
  setTempDescription("");
  setCancelingNameEdit(false);
  setCancelingDescriptionEdit(false);
  if (timerIntervalRef.current) {
    clearInterval(timerIntervalRef.current);
    timerIntervalRef.current = null;
  }
}, [taskId]);
```

---

## Summary

| Category | Count |
|----------|-------|
| Memory Leaks | 2 |
| Race Conditions | 4 |
| Data Validation | 3 |
| Error Handling | 4 |
| UX Issues | 3 |
| State Management | 3 |
| Security | 1 |

**Critical Bugs:** #1, #2, #5, #7, #11
**High Priority:** #3, #4, #6, #8, #15
**Medium Priority:** #9, #12, #13, #14, #16, #17, #18, #19, #20
**Low Priority:** #10
