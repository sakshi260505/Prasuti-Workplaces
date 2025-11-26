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
import { Plus, CheckCircle2, Clock, AlertCircle, TrendingUp, Circle, ListTodo, Calendar as CalendarIcon, FolderPlus } from "lucide-react";
import { Link } from "wouter";
import type { TaskWithDetails, Space, List } from "@shared/schema";
import { Badge } from "@/components/ui/badge";
import { format, isBefore, startOfDay, differenceInDays } from "date-fns";
import { useToast } from "@/hooks/use-toast";

interface SpaceWithDetails extends Space {
  folders?: any[];
  lists?: List[];
}

export default function Home() {
  const { toast } = useToast();
  const [createTaskOpen, setCreateTaskOpen] = useState(false);
  const [createSpaceOpen, setCreateSpaceOpen] = useState(false);
  const [selectedListId, setSelectedListId] = useState<string | null>(null);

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

  const { data: spaces = [] } = useQuery<SpaceWithDetails[]>({
    queryKey: ["/api/workspaces", workspace?.id || "no-workspace", "spaces"],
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

  // Get all available lists from spaces
  const allLists: List[] = spaces.flatMap((space) => {
    const spaceLists = space.lists || [];
    const folderLists = (space.folders || []).flatMap((folder: any) => folder.lists || []);
    return [...spaceLists, ...folderLists];
  });

  const handleCreateTask = () => {
    if (allLists.length === 0) {
      toast({
        title: "No list available",
        description: "Please create a space with a list first to add tasks.",
      });
      return;
    }
    // Use the first available list
    setSelectedListId(allLists[0].id);
    setCreateTaskOpen(true);
  };

  return (
    <div className="flex flex-col h-screen">
      <TopBar 
        breadcrumbs={[{ label: "Home" }]} 
        onCreateTask={handleCreateTask}
        onCreateSpace={() => setCreateSpaceOpen(true)}
      />

      <div className="flex-1 overflow-y-auto p-3">
        <div className="max-w-7xl mx-auto space-y-3">
          <div>
            <h1 className="text-lg font-semibold">
              Welcome back{workspace ? ` to ${workspace.name}` : ""}!
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              Overview of your tasks and recent activity
            </p>
          </div>

          {tasksLoading ? (
            <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-5">
              {[...Array(5)].map((_, i) => (
                <Card key={i} className="p-2">
                  <Skeleton className="h-2 w-12 mb-1" />
                  <Skeleton className="h-4 w-6" />
                </Card>
              ))}
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-5">
              <Card className="p-3 hover-elevate">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Total</span>
                  <ListTodo className="h-3.5 w-3.5 text-muted-foreground" />
                </div>
                <div className="text-2xl font-bold">{myTasks.length}</div>
                <p className="text-xs text-muted-foreground mt-0.5">All tasks</p>
              </Card>

              <Card className="p-3 hover-elevate">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">In Progress</span>
                  <Clock className="h-3.5 w-3.5 text-blue-500" />
                </div>
                <div className="text-2xl font-bold">{inProgressTasks.length}</div>
                <p className="text-xs text-muted-foreground mt-0.5">Active</p>
              </Card>

              <Card className="p-3 hover-elevate">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Completed</span>
                  <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />
                </div>
                <div className="text-2xl font-bold">{completedTasks.length}</div>
                <p className="text-xs text-muted-foreground mt-0.5">{myTasks.length > 0 ? Math.round((completedTasks.length / myTasks.length) * 100) : 0}% done</p>
              </Card>

              <Card className="p-3 hover-elevate">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Overdue</span>
                  <AlertCircle className="h-3.5 w-3.5 text-red-500" />
                </div>
                <div className="text-2xl font-bold">{overdueTasks.length}</div>
                <p className="text-xs text-muted-foreground mt-0.5">Need attention</p>
              </Card>

              <Card className="p-3 hover-elevate">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Due Soon</span>
                  <CalendarIcon className="h-3.5 w-3.5 text-orange-500" />
                </div>
                <div className="text-2xl font-bold">{dueSoonTasks.length}</div>
                <p className="text-xs text-muted-foreground mt-0.5">Next 7 days</p>
              </Card>
            </div>
          )}

          {/* Quick Stats - Simplified without redundant charts */}
          {(urgentTasks.length > 0 || highTasks.length > 0) && (
            <Card>
              <div className="p-2 border-b border-border">
                <h2 className="text-xs font-semibold">Priority Tasks</h2>
              </div>
              <div className="p-2">
                <div className="grid grid-cols-2 gap-2">
                  {urgentTasks.length > 0 && (
                    <div className="p-2 rounded border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/20">
                      <div className="text-xs font-medium text-red-700 dark:text-red-400">Urgent</div>
                      <div className="text-lg font-bold text-red-900 dark:text-red-300">{urgentTasks.length}</div>
                    </div>
                  )}
                  {highTasks.length > 0 && (
                    <div className="p-2 rounded border border-orange-200 dark:border-orange-900 bg-orange-50 dark:bg-orange-950/20">
                      <div className="text-xs font-medium text-orange-700 dark:text-orange-400">High Priority</div>
                      <div className="text-lg font-bold text-orange-900 dark:text-orange-300">{highTasks.length}</div>
                    </div>
                  )}
                </div>
              </div>
            </Card>
          )}

          {/* Upcoming Tasks */}
          {(overdueTasks.length > 0 || dueSoonTasks.length > 0) && (
            <Card>
              <div className="p-2 border-b border-border">
                <h2 className="text-xs font-semibold">Upcoming Deadlines</h2>
              </div>
              <div className="p-2">
                <div className="space-y-1">
                  {overdueTasks.slice(0, 3).map((task) => (
                    <Link key={task.id} href={`/list/${task.listId}`}>
                      <a className="flex items-center justify-between p-1.5 rounded border border-border hover-elevate" data-testid={`task-overdue-${task.id}`}>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-medium truncate">{task.name}</div>
                          <div className="flex items-center gap-1 mt-0.5">
                            <Badge variant="destructive" className="text-[10px] h-4">Overdue</Badge>
                            <span className="text-[10px] text-muted-foreground">
                              {task.dueDate ? format(new Date(task.dueDate), "MMM d") : ""}
                            </span>
                          </div>
                        </div>
                      </a>
                    </Link>
                  ))}
                  {dueSoonTasks.slice(0, 3).map((task) => (
                    <Link key={task.id} href={`/list/${task.listId}`}>
                      <a className="flex items-center justify-between p-1.5 rounded border border-border hover-elevate" data-testid={`task-due-soon-${task.id}`}>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-medium truncate">{task.name}</div>
                          <div className="flex items-center gap-1 mt-0.5">
                            <Badge className="text-[10px] h-4 bg-orange-500">Due Soon</Badge>
                            <span className="text-[10px] text-muted-foreground">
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
          )}

          {/* My Tasks */}
          <Card>
            <div className="p-2 border-b border-border">
              <h2 className="text-xs font-semibold">Recent Tasks</h2>
            </div>
            <div className="p-2">
              {tasksLoading ? (
                <div className="space-y-1">
                  {[...Array(3)].map((_, i) => (
                    <Skeleton key={i} className="h-8 w-full" />
                  ))}
                </div>
              ) : myTasks.length > 0 ? (
                <div className="space-y-1">
                  {myTasks.slice(0, 6).map((task) => (
                    <Link key={task.id} href={`/list/${task.listId}`}>
                      <a className="flex items-center justify-between p-1.5 rounded border border-border hover-elevate" data-testid={`task-${task.id}`}>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-medium truncate">{task.name}</div>
                          <div className="flex items-center gap-1 mt-0.5">
                            <Badge variant={task.status === "done" ? "default" : "secondary"} className="text-[10px] h-4">
                              {task.status === "done" ? "Done" : task.status === "in_progress" ? "In Progress" : "To Do"}
                            </Badge>
                            {task.priority && task.priority !== "normal" && (
                              <Badge variant="outline" className="text-[10px] h-4">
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
                        <Button variant="ghost" className="w-full h-7 text-xs" data-testid="button-view-all-tasks">
                          View all {myTasks.length} tasks
                        </Button>
                      </a>
                    </Link>
                  )}
                </div>
              ) : (
                <EmptyState
                  title="No tasks yet"
                  description={allLists.length === 0 ? "Create a space and list first to start adding tasks" : "Create your first task to get started"}
                  actionLabel={allLists.length === 0 ? "Create Space" : "Create Task"}
                  onAction={handleCreateTask}
                />
              )}
            </div>
          </Card>
        </div>
      </div>

      {selectedListId && (
        <CreateTaskDialog
          open={createTaskOpen}
          onOpenChange={setCreateTaskOpen}
          listId={selectedListId}
        />
      )}

      <CreateSpaceDialog
        open={createSpaceOpen}
        onOpenChange={setCreateSpaceOpen}
        workspaceId={workspace?.id || ""}
      />
    </div>
  );
}
