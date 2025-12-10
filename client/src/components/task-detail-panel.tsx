import { useState, useEffect, useRef } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { PriorityBadge } from "./priority-badge";
import { StatusBadge } from "./status-badge";
import { X, User, Calendar, Flag, Tag, Send, CalendarIcon, Clock, Play, Pause, Square, CheckCircle2, CheckSquare, Plus, Trash2, Loader2 } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import type { TaskWithDetails, Comment, User as UserType, ChecklistItem } from "@shared/schema";

interface TaskDetailPanelProps {
  taskId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function TaskDetailPanel({ taskId, open, onOpenChange }: TaskDetailPanelProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [commentText, setCommentText] = useState("");
  const [editingName, setEditingName] = useState(false);
  const [editingDescription, setEditingDescription] = useState(false);
  const [tempName, setTempName] = useState("");
  const [tempDescription, setTempDescription] = useState("");
  const [cancelingNameEdit, setCancelingNameEdit] = useState(false);
  const [cancelingDescriptionEdit, setCancelingDescriptionEdit] = useState(false);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [currentSessionTime, setCurrentSessionTime] = useState(0);
  const [baseTimeSpent, setBaseTimeSpent] = useState(0); // Track persisted time locally
  const [newChecklistItem, setNewChecklistItem] = useState("");
  const [localTimeEstimate, setLocalTimeEstimate] = useState<string>("");
  const [deletingChecklistItemId, setDeletingChecklistItemId] = useState<string | null>(null);
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);
  
  // Refs to track latest values for panel close effect (avoids stale closure)
  const currentSessionTimeRef = useRef(currentSessionTime);
  const isTimerRunningRef = useRef(isTimerRunning);
  const baseTimeSpentRef = useRef(baseTimeSpent);
  currentSessionTimeRef.current = currentSessionTime;
  isTimerRunningRef.current = isTimerRunning;
  baseTimeSpentRef.current = baseTimeSpent;

  const { data: task, isLoading } = useQuery<TaskWithDetails>({
    queryKey: ["/api/tasks", taskId],
    enabled: !!taskId && open,
  });

  // Reset timer state and editing states when task changes (Bug #20 fix)
  useEffect(() => {
    setIsTimerRunning(false);
    setCurrentSessionTime(0);
    setEditingName(false);
    setEditingDescription(false);
    setTempName("");
    setTempDescription("");
    setCancelingNameEdit(false);
    setCancelingDescriptionEdit(false);
    setNewChecklistItem("");
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
  }, [taskId]);

  // Sync base time with task data (when task loads or timeSpent changes from backend)
  useEffect(() => {
    if (task && !isTimerRunning) {
      // Only sync when timer is not actively running
      // Preserve any paused leftover seconds by keeping currentSessionTime unchanged
      setBaseTimeSpent(task.timeSpent || 0);
    }
  }, [task?.id, task?.timeSpent, isTimerRunning]);

  // Sync local time estimate with task data
  useEffect(() => {
    if (task) {
      setLocalTimeEstimate(task.timeEstimate !== null && task.timeEstimate !== undefined ? String(task.timeEstimate) : "");
    }
  }, [task?.id, task?.timeEstimate]);

  const updateTaskMutation = useMutation({
    mutationFn: async (data: { name?: string; description?: string; status?: string; priority?: string; dueDate?: Date | null; timeEstimate?: number | null; timeSpent?: number | null }) => {
      return await apiRequest("PATCH", `/api/tasks/${taskId}`, data);
    },
    onSuccess: () => {
      // Invalidate all task-related queries to update across the app
      queryClient.invalidateQueries({ queryKey: ["/api/tasks", taskId] });
      queryClient.invalidateQueries({ queryKey: ["/api/lists"] });
      queryClient.invalidateQueries({ queryKey: ["/api/workspaces"] });
      toast({
        title: "Success",
        description: "Task updated successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const addCommentMutation = useMutation({
    mutationFn: async (content: string) => {
      return await apiRequest("POST", `/api/tasks/${taskId}/comments`, { content });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks", taskId] });
      setCommentText("");
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Checklist items query and mutations
  const { data: checklistItems = [] } = useQuery<ChecklistItem[]>({
    queryKey: ["/api/tasks", taskId, "checklist-items"],
    enabled: !!taskId && open,
  });

  const addChecklistItemMutation = useMutation({
    mutationFn: async (content: string) => {
      const currentItems = queryClient.getQueryData<ChecklistItem[]>(["/api/tasks", taskId, "checklist-items"]) || [];
      const position = currentItems.length;
      return await apiRequest("POST", `/api/tasks/${taskId}/checklist-items`, { content, position });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks", taskId, "checklist-items"] });
      setNewChecklistItem("");
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateChecklistItemMutation = useMutation({
    mutationFn: async ({ id, ...data }: { id: string; isCompleted?: boolean; content?: string }) => {
      return await apiRequest("PATCH", `/api/checklist-items/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks", taskId, "checklist-items"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteChecklistItemMutation = useMutation({
    mutationFn: async (id: string) => {
      setDeletingChecklistItemId(id);
      return await apiRequest("DELETE", `/api/checklist-items/${id}`);
    },
    onSuccess: () => {
      setDeletingChecklistItemId(null);
      queryClient.invalidateQueries({ queryKey: ["/api/tasks", taskId, "checklist-items"] });
    },
    onError: (error: Error) => {
      setDeletingChecklistItemId(null);
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleAddChecklistItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChecklistItem.trim()) return;
    addChecklistItemMutation.mutate(newChecklistItem.trim());
  };

  // Bug #8 fix: Prevent double-submit by checking pending state
  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim() || addCommentMutation.isPending) return;
    addCommentMutation.mutate(commentText.trim());
  };

  const handleSaveName = () => {
    if (cancelingNameEdit) {
      setCancelingNameEdit(false);
      return;
    }
    if (!tempName.trim() || tempName === task?.name) {
      setEditingName(false);
      return;
    }
    updateTaskMutation.mutate({ name: tempName.trim() });
    setEditingName(false);
  };

  const handleSaveDescription = () => {
    if (cancelingDescriptionEdit) {
      setCancelingDescriptionEdit(false);
      return;
    }
    if (tempDescription === task?.description) {
      setEditingDescription(false);
      return;
    }
    updateTaskMutation.mutate({ description: tempDescription.trim() || undefined });
    setEditingDescription(false);
  };

  const handleCancelName = () => {
    setCancelingNameEdit(true);
    setTempName(task?.name || "");
    setEditingName(false);
  };

  const handleCancelDescription = () => {
    setCancelingDescriptionEdit(true);
    setTempDescription(task?.description || "");
    setEditingDescription(false);
  };

  const handleStartEditName = () => {
    setTempName(task?.name || "");
    setCancelingNameEdit(false);
    setEditingName(true);
  };

  const handleStartEditDescription = () => {
    setTempDescription(task?.description || "");
    setCancelingDescriptionEdit(false);
    setEditingDescription(true);
  };

  // Bug #12 fix: Improved null handling for getUserInitials
  const getUserInitials = (user: UserType | null | undefined) => {
    if (!user) return "?";
    const first = user.firstName?.[0] || "";
    const last = user.lastName?.[0] || "";
    if (first || last) return (first + last).toUpperCase();
    const emailFirst = user.email?.[0];
    return emailFirst ? emailFirst.toUpperCase() : "?";
  };

  const formatTime = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return `${hours}h ${mins}m`;
    }
    return `${mins}m`;
  };

  const formatTimeSeconds = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    if (hours > 0) {
      return `${hours}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }
    return `${mins}:${String(secs).padStart(2, '0')}`;
  };

  const handleStartTimer = () => {
    setIsTimerRunning(true);
  };

  // Bug #4 fix: Use optimistic update to prevent race condition
  const handlePauseTimer = () => {
    // Save accumulated time when pausing, preserving partial minutes
    if (currentSessionTime > 0) {
      const sessionMinutes = Math.floor(currentSessionTime / 60);
      const remainingSeconds = currentSessionTime % 60;
      if (sessionMinutes > 0) {
        const newTimeSpent = baseTimeSpent + sessionMinutes;
        const previousTimeSpent = baseTimeSpent;
        setBaseTimeSpent(newTimeSpent); // Optimistic update
        updateTaskMutation.mutate(
          { timeSpent: newTimeSpent },
          {
            onError: () => {
              setBaseTimeSpent(previousTimeSpent); // Revert on error
            },
          }
        );
      }
      // Keep remaining seconds for next session
      setCurrentSessionTime(remainingSeconds);
    }
    setIsTimerRunning(false);
  };

  const handleStopTimer = () => {
    // Save accumulated time when stopping, including partial minutes (rounded)
    if (currentSessionTime > 0) {
      const sessionMinutes = Math.round(currentSessionTime / 60);
      const newTimeSpent = baseTimeSpent + sessionMinutes;
      updateTaskMutation.mutate(
        { timeSpent: newTimeSpent },
        {
          onSuccess: () => {
            setBaseTimeSpent(newTimeSpent); // Update local state immediately
          },
        }
      );
    }
    setIsTimerRunning(false);
    setCurrentSessionTime(0);
  };

  // Bug #1 fix: Clear existing interval before creating new one to prevent memory leak
  useEffect(() => {
    // Always clear any existing interval first
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }

    if (isTimerRunning) {
      timerIntervalRef.current = setInterval(() => {
        setCurrentSessionTime((prev) => prev + 1);
      }, 1000); // Increment every second for smooth display
    }

    return () => {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
    };
  }, [isTimerRunning]);

  const updateTaskMutateRef = useRef(updateTaskMutation.mutate);
  updateTaskMutateRef.current = updateTaskMutation.mutate;

  useEffect(() => {
    if (!open && taskId) {
      // Save any accumulated time when panel closes using refs to get latest values
      const totalSeconds = currentSessionTimeRef.current;
      if (isTimerRunningRef.current || totalSeconds > 0) {
        // Save time if we have at least 30 seconds (rounds to 1 minute)
        const sessionMinutes = Math.round(totalSeconds / 60);
        if (totalSeconds >= 30) {
          const newTimeSpent = baseTimeSpentRef.current + sessionMinutes;
          try {
            updateTaskMutateRef.current(
              { timeSpent: newTimeSpent },
              {
                onError: (error: Error) => {
                  // Bug #3 fix: Silently ignore 404 errors (task was deleted)
                  // This prevents error toasts when closing panel after task deletion
                  // Error format from queryClient: "404: {message}"
                  if (error.message?.startsWith('404:')) {
                    console.debug("Task already deleted, skipping timer save");
                    return;
                  }
                  console.error("Failed to save timer on panel close:", error);
                },
              }
            );
          } catch (error) {
            console.error("Failed to save timer on panel close:", error);
          }
        }
      }
      setIsTimerRunning(false);
      setCurrentSessionTime(0);
    }
  }, [open, taskId]);

  if (!task && !isLoading) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          className="sm:max-w-[400px] p-0 flex flex-col"
          data-testid="panel-task-detail"
        >
          <div className="flex items-center justify-center h-full">
            <div className="text-sm text-muted-foreground">Task not found</div>
          </div>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        className="sm:max-w-[400px] p-0 flex flex-col"
        data-testid="panel-task-detail"
      >
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-sm text-muted-foreground">Loading...</div>
          </div>
        ) : task ? (
          <>
            <SheetHeader className="px-4 py-3 border-b space-y-2">
              <div className="flex items-start justify-between gap-2">
                {editingName ? (
                  <Input
                    value={tempName}
                    onChange={(e) => setTempName(e.target.value)}
                    onBlur={handleSaveName}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleSaveName();
                      }
                      if (e.key === "Escape") {
                        e.preventDefault();
                        handleCancelName();
                      }
                    }}
                    className="flex-1"
                    autoFocus
                    data-testid="input-edit-task-name"
                  />
                ) : (
                  <SheetTitle
                    className="text-sm font-semibold flex-1 cursor-pointer hover-elevate rounded px-1.5 py-0.5"
                    onClick={handleStartEditName}
                    data-testid="text-task-name"
                  >
                    {task.name}
                  </SheetTitle>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <Select
                  value={task.status}
                  onValueChange={(value) => updateTaskMutation.mutate({ status: value })}
                  disabled={updateTaskMutation.isPending}
                >
                  <SelectTrigger className="w-auto" data-testid="select-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todo">To Do</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="review">Review</SelectItem>
                    <SelectItem value="done">Done</SelectItem>
                  </SelectContent>
                </Select>

                <Select
                  value={task.priority || "normal"}
                  onValueChange={(value) => updateTaskMutation.mutate({ priority: value })}
                  disabled={updateTaskMutation.isPending}
                >
                  <SelectTrigger className="w-auto" data-testid="select-priority">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="normal">Normal</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="urgent">Urgent</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </SheetHeader>

            <Tabs defaultValue="overview" className="flex-1 flex flex-col overflow-hidden">
              <TabsList className="mx-4 mt-2 grid w-auto grid-cols-3">
                <TabsTrigger value="overview" data-testid="tab-overview">
                  Overview
                </TabsTrigger>
                <TabsTrigger value="comments" data-testid="tab-comments">
                  Comments
                  {task.comments && task.comments.length > 0 && (
                    <Badge variant="secondary" className="ml-1.5">
                      {task.comments.length}
                    </Badge>
                  )}
                </TabsTrigger>
                <TabsTrigger value="activity" data-testid="tab-activity">
                  Activity
                </TabsTrigger>
              </TabsList>

              <TabsContent
                value="overview"
                className="flex-1 overflow-y-auto px-4 mt-2 space-y-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs">
                    <User className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="text-muted-foreground">Assignee</span>
                    {task.assignee ? (
                      <div className="flex items-center gap-1.5 ml-auto">
                        <Avatar className="h-5 w-5">
                          <AvatarImage src={task.assignee.profileImageUrl || ""} />
                          <AvatarFallback className="text-xs">
                            {getUserInitials(task.assignee)}
                          </AvatarFallback>
                        </Avatar>
                        <span className="text-xs">
                          {task.assignee.firstName || task.assignee.lastName
                            ? `${task.assignee.firstName || ""} ${task.assignee.lastName || ""}`.trim()
                            : task.assignee.email}
                        </span>
                      </div>
                    ) : (
                      <Button variant="ghost" className="ml-auto" data-testid="button-assign-task">
                        Assign
                      </Button>
                    )}
                  </div>

                  <div className="flex items-center gap-2 text-xs">
                    <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="text-muted-foreground">Due Date</span>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="ghost"
                          className="ml-auto gap-1.5"
                          data-testid="button-due-date"
                        >
                          <CalendarIcon className="h-3.5 w-3.5" />
                          {task.dueDate ? format(new Date(task.dueDate), "MMM d") : "Set date"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="end">
                        <CalendarComponent
                          mode="single"
                          selected={task.dueDate ? new Date(task.dueDate) : undefined}
                          onSelect={(date) => {
                            updateTaskMutation.mutate({ dueDate: date || null });
                          }}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                  </div>

                  {task.tags && task.tags.length > 0 && (
                    <div className="flex items-start gap-2 text-xs">
                      <Tag className="h-3.5 w-3.5 text-muted-foreground mt-0.5" />
                      <span className="text-muted-foreground">Tags</span>
                      <div className="flex flex-wrap gap-1 ml-auto">
                        {task.tags.map((tagData: any) => (
                          <Badge
                            key={tagData.tagId}
                            variant="secondary"
                          >
                            {tagData.name}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <Separator />

                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs font-medium">
                    <Clock className="h-3.5 w-3.5" />
                    <span>Time Tracking</span>
                  </div>

                  <div className="p-2 rounded border border-border bg-muted/30 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">Estimate</span>
                      <div className="flex items-center gap-1">
                        <Input
                          type="number"
                          min="0"
                          placeholder="0"
                          value={localTimeEstimate}
                          onChange={(e) => setLocalTimeEstimate(e.target.value)}
                          onBlur={() => {
                            const parsed = parseInt(localTimeEstimate, 10);
                            const value = localTimeEstimate && !isNaN(parsed) && parsed >= 0 ? parsed : null;
                            if (value !== task.timeEstimate) {
                              updateTaskMutation.mutate({ timeEstimate: value });
                            }
                          }}
                          className="w-14 h-6 text-center text-xs"
                          data-testid="input-time-estimate"
                        />
                        <span className="text-xs text-muted-foreground">min</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">Logged</span>
                      <span className="text-xs font-medium">
                        {formatTime(baseTimeSpent + Math.floor(currentSessionTime / 60))}
                      </span>
                    </div>

                    {currentSessionTime > 0 && (
                      <div className="flex items-center justify-between text-blue-600 dark:text-blue-400">
                        <span className="text-xs">Session</span>
                        <span className="text-xs font-medium font-mono">{formatTimeSeconds(currentSessionTime)}</span>
                      </div>
                    )}

                    <div className="flex gap-1 pt-1">
                      {!isTimerRunning && currentSessionTime === 0 ? (
                        <Button
                          size="sm"
                          onClick={handleStartTimer}
                          className="flex-1 gap-1 h-7"
                          data-testid="button-start-timer"
                        >
                          <Play className="h-3 w-3" />
                          Start Timer
                        </Button>
                      ) : (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={isTimerRunning ? handlePauseTimer : handleStartTimer}
                            className="flex-1 gap-1 h-7"
                            data-testid={isTimerRunning ? "button-pause-timer" : "button-resume-timer"}
                          >
                            {isTimerRunning ? (
                              <>
                                <Pause className="h-3 w-3" />
                                Pause
                              </>
                            ) : (
                              <>
                                <Play className="h-3 w-3" />
                                Resume
                              </>
                            )}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={handleStopTimer}
                            className="flex-1 gap-1 h-7"
                            data-testid="button-stop-timer"
                          >
                            <Square className="h-3 w-3" />
                            Stop
                          </Button>
                        </>
                      )}
                    </div>

                    {task.timeEstimate && task.timeEstimate > 0 && (
                      <div className="pt-1">
                        <div className="flex justify-between text-[10px] text-muted-foreground mb-0.5">
                          <span>Progress</span>
                          <span>{Math.min(100, Math.round(((baseTimeSpent + Math.floor(currentSessionTime / 60)) / (task.timeEstimate || 1)) * 100))}%</span>
                        </div>
                        <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                          <div
                            className="h-full bg-primary transition-all"
                            style={{ width: `${Math.min(100, ((baseTimeSpent + Math.floor(currentSessionTime / 60)) / (task.timeEstimate || 1)) * 100)}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <Separator />

                <div className="space-y-1.5">
                  <label className="text-xs font-medium">Description</label>
                  {editingDescription ? (
                    <Textarea
                      value={tempDescription}
                      onChange={(e) => setTempDescription(e.target.value)}
                      onBlur={handleSaveDescription}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") {
                          e.preventDefault();
                          handleCancelDescription();
                        }
                        if (e.key === "Enter" && e.ctrlKey) {
                          e.preventDefault();
                          handleSaveDescription();
                        }
                      }}
                      className="min-h-[80px]"
                      placeholder="Add a description..."
                      autoFocus
                      data-testid="textarea-edit-description"
                    />
                  ) : (
                    <div
                      className="text-xs text-muted-foreground cursor-pointer hover-elevate rounded p-1.5 min-h-[80px]"
                      onClick={handleStartEditDescription}
                      data-testid="text-description"
                    >
                      {task.description || "No description provided"}
                    </div>
                  )}
                </div>

                {task.subtasks && task.subtasks.length > 0 && (
                  <>
                    <Separator />
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium">
                        Subtasks ({task.subtasks.length})
                      </label>
                      <div className="space-y-1">
                        {task.subtasks.map((subtask) => (
                          <div
                            key={subtask.id}
                            className="text-xs p-1.5 rounded hover-elevate border border-border"
                          >
                            {subtask.name}
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                <Separator />

                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs font-medium">
                    <CheckSquare className="h-3.5 w-3.5" />
                    <span>Checklist</span>
                    {checklistItems.length > 0 && (
                      <span className="text-muted-foreground font-normal">
                        ({checklistItems.filter(item => item.isCompleted).length}/{checklistItems.length})
                      </span>
                    )}
                  </div>

                  {checklistItems.length > 0 && (
                    <div className="space-y-1">
                      {checklistItems.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center gap-2 group p-1.5 rounded hover-elevate border border-border"
                          data-testid={`checklist-item-${item.id}`}
                        >
                          <Checkbox
                            checked={item.isCompleted ?? false}
                            onCheckedChange={(checked) => {
                              updateChecklistItemMutation.mutate({
                                id: item.id,
                                isCompleted: checked as boolean,
                              });
                            }}
                            data-testid={`checkbox-checklist-${item.id}`}
                          />
                          <span
                            className={`flex-1 text-xs ${item.isCompleted ? "line-through text-muted-foreground" : ""}`}
                          >
                            {item.content}
                          </span>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-5 w-5 opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={() => deleteChecklistItemMutation.mutate(item.id)}
                            disabled={deletingChecklistItemId === item.id}
                            data-testid={`button-delete-checklist-${item.id}`}
                          >
                            {deletingChecklistItemId === item.id ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <Trash2 className="h-3 w-3 text-muted-foreground" />
                            )}
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}

                  <form onSubmit={handleAddChecklistItem} className="flex gap-1.5">
                    <Input
                      placeholder="Add checklist item..."
                      value={newChecklistItem}
                      onChange={(e) => setNewChecklistItem(e.target.value)}
                      className="h-7 text-xs"
                      data-testid="input-new-checklist-item"
                    />
                    <Button
                      type="submit"
                      size="icon"
                      className="h-7 w-7"
                      disabled={!newChecklistItem.trim() || addChecklistItemMutation.isPending}
                      data-testid="button-add-checklist-item"
                    >
                      <Plus className="h-3 w-3" />
                    </Button>
                  </form>

                  {checklistItems.length > 0 && (
                    <div className="pt-1">
                      <div className="flex justify-between text-[10px] text-muted-foreground mb-0.5">
                        <span>Progress</span>
                        <span>{Math.round((checklistItems.filter(item => item.isCompleted).length / checklistItems.length) * 100)}%</span>
                      </div>
                      <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full bg-green-500 transition-all"
                          style={{ width: `${(checklistItems.filter(item => item.isCompleted).length / checklistItems.length) * 100}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </TabsContent>

              <TabsContent
                value="comments"
                className="flex-1 flex flex-col overflow-hidden px-4 mt-2"
              >
                <div className="flex-1 overflow-y-auto space-y-3 mb-3">
                  {task.comments && task.comments.length > 0 ? (
                    task.comments.map((comment) => (
                      <div key={comment.id} className="flex gap-2">
                        <Avatar className="h-6 w-6 shrink-0">
                          <AvatarImage src={comment.user?.profileImageUrl || ""} />
                          <AvatarFallback className="text-xs">
                            {getUserInitials(comment.user)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 space-y-0.5">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-medium">
                              {comment.user?.firstName || comment.user?.email}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {comment.createdAt ? format(new Date(comment.createdAt), "MMM d, h:mm a") : ""}
                            </span>
                          </div>
                          <p className="text-xs text-foreground">{comment.content}</p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center text-xs text-muted-foreground py-6">
                      No comments yet
                    </div>
                  )}
                </div>

                <form onSubmit={handleAddComment} className="flex gap-2 pb-3">
                  <Input
                    placeholder="Add a comment..."
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    data-testid="input-comment"
                  />
                  <Button
                    type="submit"
                    size="icon"
                    disabled={!commentText.trim() || addCommentMutation.isPending}
                    data-testid="button-send-comment"
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                </form>
              </TabsContent>

              <TabsContent
                value="activity"
                className="flex-1 overflow-y-auto px-4 mt-2"
              >
                <div className="space-y-3">
                  <div className="flex gap-2">
                    <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                      <User className="h-3 w-3 text-primary" />
                    </div>
                    <div className="flex-1 space-y-0.5">
                      <p className="text-xs">
                        <span className="font-medium">{task?.creator?.firstName || "User"}</span>
                        {" "}created this task
                      </p>
                      <span className="text-xs text-muted-foreground">
                        {task?.createdAt ? format(new Date(task.createdAt), "MMM d, h:mm a") : ""}
                      </span>
                    </div>
                  </div>

                  {task?.updatedAt && task.updatedAt !== task.createdAt && (
                    <div className="flex gap-2">
                      <div className="h-6 w-6 rounded-full bg-blue-500/10 flex items-center justify-center shrink-0">
                        <Clock className="h-3 w-3 text-blue-500" />
                      </div>
                      <div className="flex-1 space-y-0.5">
                        <p className="text-xs">Task was updated</p>
                        <span className="text-xs text-muted-foreground">
                          {format(new Date(task.updatedAt), "MMM d, h:mm a")}
                        </span>
                      </div>
                    </div>
                  )}

                  {task?.comments && task.comments.length > 0 && (
                    <div className="flex gap-2">
                      <div className="h-6 w-6 rounded-full bg-green-500/10 flex items-center justify-center shrink-0">
                        <Send className="h-3 w-3 text-green-500" />
                      </div>
                      <div className="flex-1 space-y-0.5">
                        <p className="text-xs">
                          {task.comments.length} comment{task.comments.length !== 1 ? "s" : ""} added
                        </p>
                        <span className="text-xs text-muted-foreground">
                          Latest: {format(new Date(task.comments[task.comments.length - 1].createdAt!), "MMM d")}
                        </span>
                      </div>
                    </div>
                  )}

                  {task?.status === "done" && (
                    <div className="flex gap-2">
                      <div className="h-6 w-6 rounded-full bg-green-500/10 flex items-center justify-center shrink-0">
                        <CheckCircle2 className="h-3 w-3 text-green-500" />
                      </div>
                      <div className="flex-1 space-y-0.5">
                        <p className="text-xs font-medium text-green-600 dark:text-green-400">
                          Task completed
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </TabsContent>
            </Tabs>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
