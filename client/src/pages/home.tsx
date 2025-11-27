import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { TopBar } from "@/components/top-bar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { CreateTaskDialog } from "@/components/create-task-dialog";
import { CreateListDialog } from "@/components/create-list-dialog";
import { CreateSpaceDialog } from "@/components/create-space-dialog";
import { CheckCircle2, Clock, AlertCircle, ListTodo, Calendar as CalendarIcon, Sparkles } from "lucide-react";
import { Link } from "wouter";
import type { TaskWithDetails } from "@shared/schema";
import { Badge } from "@/components/ui/badge";
import { format, isBefore, startOfDay, differenceInDays } from "date-fns";

function AnimatedCard({ children, className, delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  return (
    <div 
      className={`animate-fade-in-up opacity-0 ${className}`}
      style={{ animationDelay: `${delay}ms`, animationFillMode: 'forwards' }}
    >
      {children}
    </div>
  );
}

export default function Home() {
  const [createTaskOpen, setCreateTaskOpen] = useState(false);
  const [createSpaceOpen, setCreateSpaceOpen] = useState(false);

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
  
  // Priority distribution
  const urgentTasks = myTasks.filter((t) => t.priority === "urgent");
  const highTasks = myTasks.filter((t) => t.priority === "high");
  
  // Due date analysis
  const today = startOfDay(new Date());
  const overdueTasks = myTasks.filter((t) => t.dueDate && isBefore(new Date(t.dueDate), today) && t.status !== "done");
  const dueSoonTasks = myTasks.filter((t) => {
    if (!t.dueDate || t.status === "done") return false;
    const dueDate = startOfDay(new Date(t.dueDate));
    const daysUntilDue = differenceInDays(dueDate, today);
    return daysUntilDue >= 0 && daysUntilDue <= 7;
  });

  const handleCreateTask = () => {
    setCreateTaskOpen(true);
  };

  return (
    <div className="flex flex-col h-screen">
      <TopBar 
        breadcrumbs={[{ label: "Home" }]} 
        onCreateTask={handleCreateTask}
        onCreateSpace={() => setCreateSpaceOpen(true)}
      />

      <div className="flex-1 overflow-y-auto p-4 bg-gradient-radial">
        <div className="max-w-7xl mx-auto space-y-4">
          <AnimatedCard delay={0}>
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-xl bg-gradient-primary flex items-center justify-center shadow-lg">
                <Sparkles className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold">
                  Welcome back{workspace ? ` to ${workspace.name}` : ""}!
                </h1>
                <p className="text-sm text-muted-foreground">
                  Overview of your tasks and recent activity
                </p>
              </div>
            </div>
          </AnimatedCard>

          {tasksLoading ? (
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-5">
              {[...Array(5)].map((_, i) => (
                <Card key={i} className="p-4">
                  <Skeleton className="h-3 w-16 mb-2" />
                  <Skeleton className="h-8 w-12" />
                </Card>
              ))}
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-5">
              <AnimatedCard delay={100}>
                <Card className="p-4 hover-lift transition-smooth group border-primary/10 hover:border-primary/30">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Total</span>
                    <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                      <ListTodo className="h-4 w-4 text-primary" />
                    </div>
                  </div>
                  <div className="text-3xl font-bold text-gradient">{myTasks.length}</div>
                  <p className="text-xs text-muted-foreground mt-1">All tasks</p>
                </Card>
              </AnimatedCard>

              <AnimatedCard delay={150}>
                <Card className="p-4 hover-lift transition-smooth group border-blue-500/10 hover:border-blue-500/30">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">In Progress</span>
                    <div className="h-8 w-8 rounded-lg bg-blue-500/10 flex items-center justify-center group-hover:bg-blue-500/20 transition-colors">
                      <Clock className="h-4 w-4 text-blue-500" />
                    </div>
                  </div>
                  <div className="text-3xl font-bold text-blue-500">{inProgressTasks.length}</div>
                  <p className="text-xs text-muted-foreground mt-1">Active</p>
                </Card>
              </AnimatedCard>

              <AnimatedCard delay={200}>
                <Card className="p-4 hover-lift transition-smooth group border-green-500/10 hover:border-green-500/30">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Completed</span>
                    <div className="h-8 w-8 rounded-lg bg-green-500/10 flex items-center justify-center group-hover:bg-green-500/20 transition-colors">
                      <CheckCircle2 className="h-4 w-4 text-green-500" />
                    </div>
                  </div>
                  <div className="text-3xl font-bold text-green-500">{completedTasks.length}</div>
                  <p className="text-xs text-muted-foreground mt-1">{myTasks.length > 0 ? Math.round((completedTasks.length / myTasks.length) * 100) : 0}% done</p>
                </Card>
              </AnimatedCard>

              <AnimatedCard delay={250}>
                <Card className="p-4 hover-lift transition-smooth group border-red-500/10 hover:border-red-500/30">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Overdue</span>
                    <div className="h-8 w-8 rounded-lg bg-red-500/10 flex items-center justify-center group-hover:bg-red-500/20 transition-colors">
                      <AlertCircle className="h-4 w-4 text-red-500" />
                    </div>
                  </div>
                  <div className="text-3xl font-bold text-red-500">{overdueTasks.length}</div>
                  <p className="text-xs text-muted-foreground mt-1">Need attention</p>
                </Card>
              </AnimatedCard>

              <AnimatedCard delay={300}>
                <Card className="p-4 hover-lift transition-smooth group border-orange-500/10 hover:border-orange-500/30">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Due Soon</span>
                    <div className="h-8 w-8 rounded-lg bg-orange-500/10 flex items-center justify-center group-hover:bg-orange-500/20 transition-colors">
                      <CalendarIcon className="h-4 w-4 text-orange-500" />
                    </div>
                  </div>
                  <div className="text-3xl font-bold text-orange-500">{dueSoonTasks.length}</div>
                  <p className="text-xs text-muted-foreground mt-1">Next 7 days</p>
                </Card>
              </AnimatedCard>
            </div>
          )}

          {/* Quick Stats - Priority Tasks */}
          {(urgentTasks.length > 0 || highTasks.length > 0) && (
            <AnimatedCard delay={350}>
              <Card className="overflow-hidden">
                <div className="p-3 border-b border-border bg-gradient-to-r from-primary/5 to-transparent">
                  <h2 className="text-sm font-semibold">Priority Tasks</h2>
                </div>
                <div className="p-3">
                  <div className="grid grid-cols-2 gap-3">
                    {urgentTasks.length > 0 && (
                      <div className="p-3 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/20 hover-lift transition-smooth">
                        <div className="text-xs font-medium text-red-700 dark:text-red-400 mb-1">Urgent</div>
                        <div className="text-2xl font-bold text-red-600 dark:text-red-400">{urgentTasks.length}</div>
                      </div>
                    )}
                    {highTasks.length > 0 && (
                      <div className="p-3 rounded-lg border border-orange-200 dark:border-orange-900 bg-orange-50 dark:bg-orange-950/20 hover-lift transition-smooth">
                        <div className="text-xs font-medium text-orange-700 dark:text-orange-400 mb-1">High Priority</div>
                        <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">{highTasks.length}</div>
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            </AnimatedCard>
          )}

          {/* Upcoming Tasks */}
          {(overdueTasks.length > 0 || dueSoonTasks.length > 0) && (
            <AnimatedCard delay={400}>
              <Card className="overflow-hidden">
                <div className="p-3 border-b border-border bg-gradient-to-r from-primary/5 to-transparent">
                  <h2 className="text-sm font-semibold">Upcoming Deadlines</h2>
                </div>
                <div className="p-3">
                  <div className="space-y-2">
                    {overdueTasks.slice(0, 3).map((task, index) => (
                      <Link key={task.id} href={`/list/${task.listId}`}>
                        <a 
                          className="flex items-center justify-between p-3 rounded-lg border border-red-200/50 dark:border-red-900/50 bg-red-50/50 dark:bg-red-950/10 hover-lift transition-smooth" 
                          data-testid={`task-overdue-${task.id}`}
                          style={{ animationDelay: `${index * 50}ms` }}
                        >
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-medium truncate">{task.name}</div>
                            <div className="flex items-center gap-2 mt-1">
                              <Badge variant="destructive" className="text-[10px]">Overdue</Badge>
                              <span className="text-xs text-muted-foreground">
                                {task.dueDate ? format(new Date(task.dueDate), "MMM d") : ""}
                              </span>
                            </div>
                          </div>
                        </a>
                      </Link>
                    ))}
                    {dueSoonTasks.slice(0, 3).map((task, index) => (
                      <Link key={task.id} href={`/list/${task.listId}`}>
                        <a 
                          className="flex items-center justify-between p-3 rounded-lg border border-orange-200/50 dark:border-orange-900/50 bg-orange-50/30 dark:bg-orange-950/10 hover-lift transition-smooth" 
                          data-testid={`task-due-soon-${task.id}`}
                          style={{ animationDelay: `${(overdueTasks.length + index) * 50}ms` }}
                        >
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-medium truncate">{task.name}</div>
                            <div className="flex items-center gap-2 mt-1">
                              <Badge className="text-[10px] bg-orange-500">Due Soon</Badge>
                              <span className="text-xs text-muted-foreground">
                                {task.dueDate ? format(new Date(task.dueDate), "MMM d") : ""}
                              </span>
                            </div>
                          </div>
                        </a>
                      </Link>
                    ))}
                  </div>
                </div>
              </Card>
            </AnimatedCard>
          )}

          {/* My Tasks */}
          <AnimatedCard delay={450}>
            <Card className="overflow-hidden">
              <div className="p-3 border-b border-border bg-gradient-to-r from-primary/5 to-transparent">
                <h2 className="text-sm font-semibold">Recent Tasks</h2>
              </div>
              <div className="p-3">
                {tasksLoading ? (
                  <div className="space-y-2">
                    {[...Array(3)].map((_, i) => (
                      <Skeleton key={i} className="h-14 w-full rounded-lg" />
                    ))}
                  </div>
                ) : myTasks.length > 0 ? (
                  <div className="space-y-2">
                    {myTasks.slice(0, 6).map((task, index) => (
                      <Link key={task.id} href={`/list/${task.listId}`}>
                        <a 
                          className="flex items-center justify-between p-3 rounded-lg border border-border hover-lift transition-smooth group" 
                          data-testid={`task-${task.id}`}
                        >
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-medium truncate group-hover:text-primary transition-colors">{task.name}</div>
                            <div className="flex items-center gap-2 mt-1">
                              <Badge 
                                variant={task.status === "done" ? "default" : "secondary"} 
                                className={`text-[10px] ${task.status === "done" ? "bg-green-500" : task.status === "in_progress" ? "bg-blue-500 text-white" : ""}`}
                              >
                                {task.status === "done" ? "Done" : task.status === "in_progress" ? "In Progress" : "To Do"}
                              </Badge>
                              {task.priority && task.priority !== "normal" && (
                                <Badge 
                                  variant="outline" 
                                  className={`text-[10px] ${task.priority === "urgent" ? "border-red-500 text-red-500" : task.priority === "high" ? "border-orange-500 text-orange-500" : ""}`}
                                >
                                  {task.priority}
                                </Badge>
                              )}
                            </div>
                          </div>
                        </a>
                      </Link>
                    ))}
                    {myTasks.length > 6 && (
                      <Link href="/inbox">
                        <a>
                          <Button variant="outline" className="w-full mt-2 gap-2" data-testid="button-view-all-tasks">
                            View all {myTasks.length} tasks
                          </Button>
                        </a>
                      </Link>
                    )}
                  </div>
                ) : (
                  <EmptyState
                    title="No tasks yet"
                    description="Create your first task to get started"
                    actionLabel="Create Task"
                    onAction={handleCreateTask}
                  />
                )}
              </div>
            </Card>
          </AnimatedCard>
        </div>
      </div>

      <CreateTaskDialog
        open={createTaskOpen}
        onOpenChange={setCreateTaskOpen}
        workspaceId={workspace?.id}
      />

      <CreateSpaceDialog
        open={createSpaceOpen}
        onOpenChange={setCreateSpaceOpen}
        workspaceId={workspace?.id || ""}
      />
    </div>
  );
}
