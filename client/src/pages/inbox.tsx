import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { TopBar } from "@/components/top-bar";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { EmptyState } from "@/components/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Inbox as InboxIcon, Calendar, Flag } from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { TaskDetailPanel } from "@/components/task-detail-panel";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { TaskWithDetails } from "@shared/schema";
import { format } from "date-fns";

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
      queryClient.invalidateQueries({ queryKey: ["/api/workspaces", workspace?.id, "my-tasks"] });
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

  const incompleteTasks = myTasks.filter((t) => t.status !== "done");
  const completedTasks = myTasks.filter((t) => t.status === "done");

  return (
    <div className="flex flex-col h-screen">
      <TopBar breadcrumbs={[{ label: "Inbox" }]} />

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
            <div className="space-y-6">
              {incompleteTasks.length > 0 && (
                <div>
                  <h2 className="text-sm font-medium text-muted-foreground mb-3 uppercase tracking-wide">
                    To Do ({incompleteTasks.length})
                  </h2>
                  <div className="space-y-2">
                    {incompleteTasks.map((task) => (
                      <Card
                        key={task.id}
                        className="p-4 hover-elevate cursor-pointer"
                        onClick={() => handleTaskClick(task.id)}
                        data-testid={`card-task-${task.id}`}
                      >
                        <div className="flex items-start gap-3">
                          <Checkbox
                            checked={task.status === "done"}
                            onCheckedChange={(checked) => {
                              handleToggleComplete(task.id, !!checked);
                            }}
                            onClick={(e) => e.stopPropagation()}
                            data-testid={`checkbox-task-${task.id}`}
                            className="mt-0.5"
                          />
                          
                          <div className="flex-1 min-w-0 space-y-2">
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex-1 min-w-0">
                                <div className="font-medium text-sm">{task.name}</div>
                                {task.description && (
                                  <p className="text-sm text-muted-foreground line-clamp-1 mt-1">
                                    {task.description}
                                  </p>
                                )}
                              </div>
                              
                              {task.priority && task.priority !== "normal" && (
                                <div
                                  className={cn(
                                    "h-1.5 w-1.5 rounded-full shrink-0 mt-2",
                                    getPriorityColor(task.priority)
                                  )}
                                  title={task.priority}
                                />
                              )}
                            </div>

                            <div className="flex items-center gap-2 flex-wrap">
                              <Badge variant={getStatusBadgeVariant(task.status)} data-testid={`badge-status-${task.id}`}>
                                {getStatusLabel(task.status)}
                              </Badge>

                              {task.dueDate && (
                                <Badge variant="outline" className="gap-1" data-testid={`badge-due-date-${task.id}`}>
                                  <Calendar className="h-3 w-3" />
                                  {format(new Date(task.dueDate), "MMM d")}
                                </Badge>
                              )}

                              {task.priority && task.priority !== "normal" && (
                                <Badge variant="outline" className="gap-1" data-testid={`badge-priority-${task.id}`}>
                                  <Flag className="h-3 w-3" />
                                  {task.priority}
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              {completedTasks.length > 0 && (
                <div>
                  <h2 className="text-sm font-medium text-muted-foreground mb-3 uppercase tracking-wide">
                    Completed ({completedTasks.length})
                  </h2>
                  <div className="space-y-2">
                    {completedTasks.map((task) => (
                      <Card
                        key={task.id}
                        className="p-4 hover-elevate cursor-pointer opacity-60"
                        onClick={() => handleTaskClick(task.id)}
                        data-testid={`card-task-${task.id}`}
                      >
                        <div className="flex items-start gap-3">
                          <Checkbox
                            checked={true}
                            onCheckedChange={(checked) => {
                              handleToggleComplete(task.id, !!checked);
                            }}
                            onClick={(e) => e.stopPropagation()}
                            data-testid={`checkbox-task-${task.id}`}
                            className="mt-0.5"
                          />
                          
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-sm line-through">{task.name}</div>
                          </div>
                        </div>
                      </Card>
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
