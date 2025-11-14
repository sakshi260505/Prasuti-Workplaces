import { useState } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PriorityBadge } from "./priority-badge";
import { StatusBadge } from "./status-badge";
import { X, User, Calendar, Flag, Tag, Send } from "lucide-react";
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

  const { data: task, isLoading } = useQuery<TaskWithDetails>({
    queryKey: ["/api/tasks", taskId || "no-task"],
    enabled: !!taskId && open,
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
                <SheetTitle className="text-base font-semibold flex-1">
                  {task.name}
                </SheetTitle>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={task.status} />
                {task.priority && task.priority !== "normal" && (
                  <PriorityBadge priority={task.priority} />
                )}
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

                  {task.dueDate && (
                    <div className="flex items-center gap-2 text-sm">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <span className="text-muted-foreground">Due Date</span>
                      <span className="ml-auto">{format(new Date(task.dueDate), "PPP")}</span>
                    </div>
                  )}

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

                <div className="space-y-2">
                  <label className="text-sm font-medium">Description</label>
                  <div className="text-sm text-muted-foreground">
                    {task.description || "No description provided"}
                  </div>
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
