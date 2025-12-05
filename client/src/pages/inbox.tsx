import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { TopBar } from "@/components/top-bar";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { EmptyState } from "@/components/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { WorkspaceSectionSwitcher } from "@/components/workspace-section-switcher";
import { Inbox as InboxIcon, Calendar, Flag, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { TaskDetailPanel } from "@/components/task-detail-panel";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { TaskWithDetails } from "@shared/schema";
import { format, formatDistanceToNow } from "date-fns";

export default function Inbox() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [detailPanelOpen, setDetailPanelOpen] = useState(false);

  const { data: workspace } = useQuery<{ id: string; name: string }>({
    queryKey: ["/api/workspaces/current"],
  });

  const { data: myTasks = [], isLoading: tasksLoading } = useQuery<TaskWithDetails[]>({
    queryKey: ["/api/workspaces", workspace?.id || "no-workspace", "my-tasks"],
    enabled: !!workspace,
  });

  const toggleTaskMutation = useMutation({
    mutationFn: async ({ taskId, done }: { taskId: string; done: boolean }) => {
      return await apiRequest("PATCH", `/api/tasks/${taskId}`, {
        status: done ? "done" : "todo",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/workspaces", workspace?.id || "no-workspace", "my-tasks"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleTaskClick = (taskId: string) => {
    setSelectedTaskId(taskId);
    setDetailPanelOpen(true);
  };

  const handleToggleComplete = (taskId: string, done: boolean) => {
    toggleTaskMutation.mutate({ taskId, done });
  };

  const getPriorityColor = (priority?: string) => {
    switch (priority) {
      case "urgent":
        return "bg-red-500";
      case "high":
        return "bg-orange-500";
      case "low":
        return "bg-gray-400";
      default:
        return "bg-blue-500";
    }
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case "done":
        return "default";
      case "in_progress":
        return "secondary";
      case "review":
        return "secondary";
      default:
        return "outline";
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "todo":
        return "To Do";
      case "in_progress":
        return "In Progress";
      case "review":
        return "Review";
      case "done":
        return "Done";
      default:
        return status;
    }
  };

  const getUserInitials = (task: TaskWithDetails) => {
    if (!task.assignee && !task.creator) return "U";
    const user = task.assignee || task.creator;
    const first = user?.firstName?.[0] || "";
    const last = user?.lastName?.[0] || "";
    return (first + last) || user?.email?.[0]?.toUpperCase() || "U";
  };

  const incompleteTasks = myTasks.filter((t) => t.status !== "done");
  const completedTasks = myTasks.filter((t) => t.status === "done");

  return (
    <div className="flex flex-col h-full">
      <div className="border-b bg-background px-6 py-3">
        <WorkspaceSectionSwitcher />
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-5xl mx-auto space-y-6">
          <div>
            <h1 className="text-2xl font-semibold mb-2">Inbox</h1>
            <p className="text-muted-foreground">
              All tasks assigned to you across all workspaces
            </p>
          </div>

          {tasksLoading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : myTasks.length === 0 ? (
            <EmptyState
              icon={InboxIcon}
              title="Your inbox is empty"
              description="No tasks assigned to you yet"
            />
          ) : (
            <div className="space-y-1">
              {incompleteTasks.length > 0 && (
                <div>
                  <div className="px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    To Do — {incompleteTasks.length}
                  </div>
                  <div className="space-y-0.5">
                    {incompleteTasks.map((task) => (
                      <div
                        key={task.id}
                        className="px-3 py-2 hover-elevate cursor-pointer rounded-md mx-2"
                        onClick={() => handleTaskClick(task.id)}
                        data-testid={`card-task-${task.id}`}
                      >
                        <div className="flex items-start gap-3">
                          <Avatar className="h-8 w-8 shrink-0 mt-0.5">
                            <AvatarImage src={task.creator?.profileImageUrl || ""} />
                            <AvatarFallback className="text-xs bg-primary/20 text-primary">
                              {getUserInitials(task)}
                            </AvatarFallback>
                          </Avatar>
                          
                          <div className="flex-1 min-w-0">
                            <div className="flex items-baseline gap-2 mb-1">
                              <span className="text-sm font-semibold text-foreground">
                                {task.creator?.firstName || task.creator?.email || "Unknown"}
                              </span>
                              <span className="text-xs text-muted-foreground">
                                {task.createdAt ? formatDistanceToNow(new Date(task.createdAt), { addSuffix: true }) : ""}
                              </span>
                            </div>
                            
                            <div className="space-y-2">
                              <div className="flex items-center gap-2">
                                <Checkbox
                                  checked={task.status === "done"}
                                  onCheckedChange={(checked) => {
                                    handleToggleComplete(task.id, !!checked);
                                  }}
                                  onClick={(e) => e.stopPropagation()}
                                  data-testid={`checkbox-task-${task.id}`}
                                />
                                <span className="text-sm text-foreground">{task.name}</span>
                                {task.priority && task.priority !== "normal" && (
                                  <div
                                    className={cn(
                                      "h-1.5 w-1.5 rounded-full shrink-0",
                                      getPriorityColor(task.priority)
                                    )}
                                    title={task.priority}
                                  />
                                )}
                              </div>
                              
                              {task.description && (
                                <p className="text-sm text-muted-foreground line-clamp-2 pl-6">
                                  {task.description}
                                </p>
                              )}

                              <div className="flex items-center gap-2 flex-wrap pl-6">
                                <Badge variant="secondary" className="text-xs" data-testid={`badge-status-${task.id}`}>
                                  {getStatusLabel(task.status)}
                                </Badge>

                                {task.dueDate && (
                                  <Badge variant="outline" className="gap-1 text-xs" data-testid={`badge-due-date-${task.id}`}>
                                    <Calendar className="h-3 w-3" />
                                    {format(new Date(task.dueDate), "MMM d")}
                                  </Badge>
                                )}

                                {task.priority && task.priority !== "normal" && (
                                  <Badge variant="outline" className="gap-1 text-xs" data-testid={`badge-priority-${task.id}`}>
                                    <Flag className="h-3 w-3" />
                                    {task.priority}
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {completedTasks.length > 0 && (
                <div className="mt-4">
                  <div className="px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    Completed — {completedTasks.length}
                  </div>
                  <div className="space-y-0.5">
                    {completedTasks.map((task) => (
                      <div
                        key={task.id}
                        className="px-3 py-2 hover-elevate cursor-pointer rounded-md mx-2 opacity-60"
                        onClick={() => handleTaskClick(task.id)}
                        data-testid={`card-task-${task.id}`}
                      >
                        <div className="flex items-start gap-3">
                          <Avatar className="h-8 w-8 shrink-0 mt-0.5">
                            <AvatarImage src={task.creator?.profileImageUrl || ""} />
                            <AvatarFallback className="text-xs bg-muted">
                              {getUserInitials(task)}
                            </AvatarFallback>
                          </Avatar>
                          
                          <div className="flex-1 min-w-0">
                            <div className="flex items-baseline gap-2 mb-1">
                              <span className="text-sm font-semibold text-foreground">
                                {task.creator?.firstName || task.creator?.email || "Unknown"}
                              </span>
                              <span className="text-xs text-muted-foreground">
                                {task.createdAt ? formatDistanceToNow(new Date(task.createdAt), { addSuffix: true }) : ""}
                              </span>
                            </div>
                            
                            <div className="flex items-center gap-2">
                              <Checkbox
                                checked={true}
                                onCheckedChange={(checked) => {
                                  handleToggleComplete(task.id, !!checked);
                                }}
                                onClick={(e) => e.stopPropagation()}
                                data-testid={`checkbox-task-${task.id}`}
                              />
                              <span className="text-sm text-foreground line-through">{task.name}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <TaskDetailPanel
        taskId={selectedTaskId}
        open={detailPanelOpen}
        onOpenChange={setDetailPanelOpen}
      />
    </div>
  );
}
