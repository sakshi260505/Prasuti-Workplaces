import { useState } from "react";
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
import { X, User, Calendar, Flag, Tag, Send, CalendarIcon, Clock } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import type { TaskWithDetails, Comment, User as UserType } from "@shared/schema";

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

  const { data: task, isLoading } = useQuery<TaskWithDetails>({
    queryKey: ["/api/tasks", taskId || "no-task"],
    enabled: !!taskId && open,
  });

  const updateTaskMutation = useMutation({
    mutationFn: async (data: { name?: string; description?: string; status?: string; priority?: string; dueDate?: Date | null; timeEstimate?: number | null; timeSpent?: number | null }) => {
      return await apiRequest("PATCH", `/api/tasks/${taskId}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks", taskId] });
      queryClient.invalidateQueries({ queryKey: ["/api/lists"] });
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

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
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

  const getUserInitials = (user: UserType | null | undefined) => {
    if (!user) return "";
    const first = user.firstName?.[0] || "";
    const last = user.lastName?.[0] || "";
    return (first + last) || user.email?.[0]?.toUpperCase() || "";
  };

  if (!task && !isLoading) return null;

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
            <SheetHeader className="px-6 py-4 border-b space-y-3">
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
                    className="text-base font-semibold flex-1 cursor-pointer hover-elevate rounded px-2 py-1"
                    onClick={handleStartEditName}
                    data-testid="text-task-name"
                  >
                    {task.name}
                  </SheetTitle>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Select
                  value={task.status}
                  onValueChange={(value) => updateTaskMutation.mutate({ status: value })}
                >
                  <SelectTrigger className="h-7 w-auto" data-testid="select-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todo">To Do</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="done">Done</SelectItem>
                  </SelectContent>
                </Select>

                <Select
                  value={task.priority || "normal"}
                  onValueChange={(value) => updateTaskMutation.mutate({ priority: value })}
                >
                  <SelectTrigger className="h-7 w-auto" data-testid="select-priority">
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
              <TabsList className="mx-6 mt-4 grid w-auto grid-cols-3">
                <TabsTrigger value="overview" data-testid="tab-overview">
                  Overview
                </TabsTrigger>
                <TabsTrigger value="comments" data-testid="tab-comments">
                  Comments
                  {task.comments && task.comments.length > 0 && (
                    <Badge variant="secondary" className="ml-1.5 text-xs">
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
                className="flex-1 overflow-y-auto px-6 mt-4 space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-sm">
                    <User className="h-4 w-4 text-muted-foreground" />
                    <span className="text-muted-foreground">Assignee</span>
                    {task.assignee ? (
                      <div className="flex items-center gap-2 ml-auto">
                        <Avatar className="h-6 w-6">
                          <AvatarImage src={task.assignee.profileImageUrl || ""} />
                          <AvatarFallback className="text-xs">
                            {getUserInitials(task.assignee)}
                          </AvatarFallback>
                        </Avatar>
                        <span className="text-sm">
                          {task.assignee.firstName || task.assignee.lastName
                            ? `${task.assignee.firstName || ""} ${task.assignee.lastName || ""}`.trim()
                            : task.assignee.email}
                        </span>
                      </div>
                    ) : (
                      <Button variant="ghost" size="sm" className="ml-auto">
                        Assign
                      </Button>
                    )}
                  </div>

                  <div className="flex items-center gap-2 text-sm">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <span className="text-muted-foreground">Due Date</span>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="ml-auto h-8 gap-2"
                          data-testid="button-due-date"
                        >
                          <CalendarIcon className="h-3.5 w-3.5" />
                          {task.dueDate ? format(new Date(task.dueDate), "PPP") : "Set date"}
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
                    <div className="flex items-start gap-2 text-sm">
                      <Tag className="h-4 w-4 text-muted-foreground mt-0.5" />
                      <span className="text-muted-foreground">Tags</span>
                      <div className="flex flex-wrap gap-1 ml-auto">
                        {task.tags.map((tagData: any) => (
                          <Badge
                            key={tagData.tagId}
                            variant="secondary"
                            className="text-xs"
                          >
                            {tagData.name}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <Separator />

                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-sm">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <span className="text-muted-foreground">Time Estimate</span>
                    <div className="ml-auto flex items-center gap-1">
                      <Input
                        type="number"
                        min="0"
                        placeholder="0"
                        value={task.timeEstimate || ""}
                        onChange={(e) => {
                          const value = e.target.value ? parseInt(e.target.value) : null;
                          updateTaskMutation.mutate({ timeEstimate: value });
                        }}
                        className="h-7 w-16 text-center"
                        data-testid="input-time-estimate"
                      />
                      <span className="text-xs text-muted-foreground">min</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-sm">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <span className="text-muted-foreground">Time Spent</span>
                    <div className="ml-auto flex items-center gap-1">
                      <Input
                        type="number"
                        min="0"
                        placeholder="0"
                        value={task.timeSpent || ""}
                        onChange={(e) => {
                          const value = e.target.value ? parseInt(e.target.value) : null;
                          updateTaskMutation.mutate({ timeSpent: value });
                        }}
                        className="h-7 w-16 text-center"
                        data-testid="input-time-spent"
                      />
                      <span className="text-xs text-muted-foreground">min</span>
                    </div>
                  </div>

                  {task.timeEstimate && task.timeEstimate > 0 && (
                    <div className="flex items-center gap-2 text-sm">
                      <div className="w-full">
                        <div className="flex justify-between text-xs text-muted-foreground mb-1">
                          <span>Progress</span>
                          <span>{Math.min(100, Math.round(((task.timeSpent || 0) / (task.timeEstimate || 1)) * 100))}%</span>
                        </div>
                        <div className="h-2 bg-muted rounded-full overflow-hidden">
                          <div
                            className="h-full bg-primary transition-all"
                            style={{ width: `${Math.min(100, ((task.timeSpent || 0) / (task.timeEstimate || 1)) * 100)}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <Separator />

                <div className="space-y-2">
                  <label className="text-sm font-medium">Description</label>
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
                      className="min-h-[100px]"
                      placeholder="Add a description..."
                      autoFocus
                      data-testid="textarea-edit-description"
                    />
                  ) : (
                    <div
                      className="text-sm text-muted-foreground cursor-pointer hover-elevate rounded p-2 min-h-[100px]"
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
                    <div className="space-y-2">
                      <label className="text-sm font-medium">
                        Subtasks ({task.subtasks.length})
                      </label>
                      <div className="space-y-1">
                        {task.subtasks.map((subtask) => (
                          <div
                            key={subtask.id}
                            className="text-sm p-2 rounded hover-elevate border border-border"
                          >
                            {subtask.name}
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </TabsContent>

              <TabsContent
                value="comments"
                className="flex-1 flex flex-col overflow-hidden px-6 mt-4"
              >
                <div className="flex-1 overflow-y-auto space-y-4 mb-4">
                  {task.comments && task.comments.length > 0 ? (
                    task.comments.map((comment) => (
                      <div key={comment.id} className="flex gap-3">
                        <Avatar className="h-8 w-8 shrink-0">
                          <AvatarImage src={comment.user?.profileImageUrl || ""} />
                          <AvatarFallback className="text-xs">
                            {getUserInitials(comment.user)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium">
                              {comment.user?.firstName || comment.user?.email}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {comment.createdAt ? format(new Date(comment.createdAt), "PPp") : ""}
                            </span>
                          </div>
                          <p className="text-sm text-foreground">{comment.content}</p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center text-sm text-muted-foreground py-8">
                      No comments yet
                    </div>
                  )}
                </div>

                <form onSubmit={handleAddComment} className="flex gap-2 pb-4">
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
                className="flex-1 overflow-y-auto px-6 mt-4"
              >
                <div className="text-center text-sm text-muted-foreground py-8">
                  Activity log coming soon
                </div>
              </TabsContent>
            </Tabs>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
