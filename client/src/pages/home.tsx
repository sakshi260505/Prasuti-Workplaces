import { useQuery } from "@tanstack/react-query";
import { TopBar } from "@/components/top-bar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, CheckCircle2, Clock, AlertCircle, TrendingUp, Circle } from "lucide-react";
import { Link } from "wouter";
import type { TaskWithDetails } from "@shared/schema";

export default function Home() {
  const { data: workspace, isLoading: workspaceLoading } = useQuery<{ id: string; name: string }>({
    queryKey: ["/api/workspaces/current"],
  });

  const { data: myTasks = [], isLoading: tasksLoading } = useQuery<TaskWithDetails[]>({
    queryKey: ["/api/workspaces", workspace?.id || "no-workspace", "my-tasks"],
    enabled: !!workspace,
  });

  const { data: recentActivity = [], isLoading: activityLoading } = useQuery<any[]>({
    queryKey: ["/api/workspaces", workspace?.id || "no-workspace", "recent-activity"],
    enabled: !!workspace,
  });

  const todoTasks = myTasks.filter((t) => t.status === "todo");
  const inProgressTasks = myTasks.filter((t) => t.status === "in_progress");
  const completedTasks = myTasks.filter((t) => t.status === "done");

  return (
    <div className="flex flex-col h-screen">
      <TopBar breadcrumbs={[{ label: "Home" }]} />

      <div className="flex-1 overflow-y-auto p-3">
        <div className="max-w-7xl mx-auto space-y-3">
          <div>
            <h1 className="text-lg font-semibold mb-0.5">
              Welcome back{workspace ? ` to ${workspace.name}` : ""}!
            </h1>
            <p className="text-xs text-muted-foreground">
              Overview of your tasks and recent activity
            </p>
          </div>

          {tasksLoading ? (
            <div className="grid gap-2.5 md:grid-cols-2 lg:grid-cols-4">
              {[...Array(4)].map((_, i) => (
                <Card key={i} className="p-3">
                  <Skeleton className="h-2.5 w-14 mb-2" />
                  <Skeleton className="h-5 w-8" />
                </Card>
              ))}
            </div>
          ) : (
            <div className="grid gap-2.5 md:grid-cols-2 lg:grid-cols-4">
              <Card className="p-3 hover-elevate">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Total</span>
                  <CheckCircle2 className="h-3 w-3 text-muted-foreground" />
                </div>
                <div className="text-xl font-bold">{myTasks.length}</div>
              </Card>

              <Card className="p-3 hover-elevate">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">To Do</span>
                  <Circle className="h-3 w-3 text-gray-500" />
                </div>
                <div className="text-xl font-bold">{todoTasks.length}</div>
              </Card>

              <Card className="p-3 hover-elevate">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">In Progress</span>
                  <Clock className="h-3 w-3 text-blue-500" />
                </div>
                <div className="text-xl font-bold">{inProgressTasks.length}</div>
              </Card>

              <Card className="p-3 hover-elevate">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Done</span>
                  <CheckCircle2 className="h-3 w-3 text-green-500" />
                </div>
                <div className="text-xl font-bold">{completedTasks.length}</div>
              </Card>
            </div>
          )}

          <div className="grid gap-2.5 lg:grid-cols-2">
            <Card>
              <div className="p-3 border-b border-border">
                <h2 className="text-sm font-semibold">My Tasks</h2>
              </div>
              <div className="p-3">
                {tasksLoading ? (
                  <div className="space-y-3">
                    {[...Array(3)].map((_, i) => (
                      <Skeleton key={i} className="h-12 w-full" />
                    ))}
                  </div>
                ) : myTasks.length > 0 ? (
                  <div className="space-y-1.5">
                    {myTasks.slice(0, 5).map((task) => (
                      <div
                        key={task.id}
                        className="flex items-center justify-between p-2.5 rounded-md border border-border hover-elevate"
                      >
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-sm truncate">{task.name}</div>
                          <div className="text-xs text-muted-foreground">
                            {task.status === "done" ? "Completed" : task.status.replace("_", " ")}
                          </div>
                        </div>
                      </div>
                    ))}
                    {myTasks.length > 5 && (
                      <Button variant="ghost" className="w-full h-8" size="sm">
                        View all {myTasks.length} tasks
                      </Button>
                    )}
                  </div>
                ) : (
                  <EmptyState
                    title="No tasks yet"
                    description="Create your first task to get started"
                    actionLabel="Create Task"
                    onAction={() => {}}
                  />
                )}
              </div>
            </Card>

            <Card>
              <div className="p-4 border-b border-border">
                <h2 className="text-base font-semibold">Recent Activity</h2>
              </div>
              <div className="p-4">
                {activityLoading ? (
                  <div className="space-y-3">
                    {[...Array(3)].map((_, i) => (
                      <Skeleton key={i} className="h-12 w-full" />
                    ))}
                  </div>
                ) : recentActivity.length > 0 ? (
                  <div className="space-y-2.5">
                    {recentActivity.slice(0, 5).map((activity, i) => (
                      <div key={i} className="flex items-start gap-2.5 text-sm">
                        <div className="h-7 w-7 rounded-full bg-muted flex items-center justify-center shrink-0">
                          <TrendingUp className="h-3.5 w-3.5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-foreground">{activity.description}</p>
                          <p className="text-xs text-muted-foreground">{activity.time}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center text-sm text-muted-foreground py-6">
                    No recent activity
                  </div>
                )}
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
