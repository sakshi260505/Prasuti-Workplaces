import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams } from "wouter";
import { TopBar } from "@/components/top-bar";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TaskRow } from "@/components/task-row";
import { TaskBoardView } from "@/components/task-board-view";
import { TaskCalendarView } from "@/components/task-calendar-view";
import { TaskTableView } from "@/components/task-table-view";
import { CreateTaskDialog } from "@/components/create-task-dialog";
import { CreateSpaceDialog } from "@/components/create-space-dialog";
import { TaskDetailPanel } from "@/components/task-detail-panel";
import { EmptyState } from "@/components/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { List, LayoutGrid, Calendar, Filter, X, Table } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { ListWithTasks, TaskWithDetails } from "@shared/schema";

export default function ListView() {
  const params = useParams();
  const listId = params.id as string;
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [view, setView] = useState<"list" | "board" | "calendar" | "table">("list");
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [createSpaceOpen, setCreateSpaceOpen] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [detailPanelOpen, setDetailPanelOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");

  const { data: workspace } = useQuery<{ id: string; name: string }>({
    queryKey: ["/api/workspaces/current"],
  });

  const { data: list, isLoading: listLoading } = useQuery<ListWithTasks>({
    queryKey: ["/api/lists", listId],
    enabled: !!listId,
  });

  const { data: tasks = [], isLoading: tasksLoading } = useQuery<TaskWithDetails[]>({
    queryKey: ["/api/lists", listId, "tasks"],
    enabled: !!listId,
  });

  const toggleTaskMutation = useMutation({
    mutationFn: async ({ taskId, done }: { taskId: string; done: boolean }) => {
      return await apiRequest("PATCH", `/api/tasks/${taskId}`, {
        status: done ? "done" : "todo",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/lists", listId, "tasks"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateTaskStatusMutation = useMutation({
    mutationFn: async ({ taskId, status }: { taskId: string; status: string }) => {
      return await apiRequest("PATCH", `/api/tasks/${taskId}`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/lists", listId, "tasks"] });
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

  const handleCreateTask = () => {
    setCreateDialogOpen(true);
  };

  const breadcrumbs = list
    ? [
        { label: "Workspace", href: "/" },
        { label: list.name },
      ]
    : [];

  const filteredTasks = useMemo(() => {
    let filtered = tasks.filter((task) => !task.parentTaskId);

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((task) => {
        const matchesTask = 
          task.name.toLowerCase().includes(query) ||
          task.description?.toLowerCase().includes(query);
        
        const matchesSubtask = task.subtasks?.some((subtask) =>
          subtask.name.toLowerCase().includes(query) ||
          subtask.description?.toLowerCase().includes(query)
        );

        return matchesTask || matchesSubtask;
      });
    }

    if (statusFilter !== "all") {
      filtered = filtered.filter((task) => task.status === statusFilter);
    }

    if (priorityFilter !== "all") {
      filtered = filtered.filter((task) => task.priority === priorityFilter);
    }

    return filtered;
  }, [tasks, searchQuery, statusFilter, priorityFilter]);

  const activeFiltersCount = 
    (statusFilter !== "all" ? 1 : 0) + 
    (priorityFilter !== "all" ? 1 : 0);

  return (
    <div className="flex flex-col h-screen">
      <TopBar 
        breadcrumbs={breadcrumbs} 
        onCreateTask={handleCreateTask}
        onCreateSpace={() => setCreateSpaceOpen(true)}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />

      <div className="flex-1 overflow-hidden flex flex-col">
        <div className="border-b border-border px-3 py-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h1 className="text-base font-semibold">{list?.name || "List"}</h1>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5">
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-[130px]" data-testid="select-status-filter">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="todo">To Do</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="review">Review</SelectItem>
                    <SelectItem value="done">Done</SelectItem>
                  </SelectContent>
                </Select>
                
                <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                  <SelectTrigger className="w-[130px]" data-testid="select-priority-filter">
                    <SelectValue placeholder="Priority" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Priority</SelectItem>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="normal">Normal</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="urgent">Urgent</SelectItem>
                  </SelectContent>
                </Select>

                {activeFiltersCount > 0 && (
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setStatusFilter("all");
                      setPriorityFilter("all");
                    }}
                    data-testid="button-clear-filters"
                  >
                    <X className="h-4 w-4" />
                    Clear
                  </Button>
                )}
              </div>
              
              <Tabs value={view} onValueChange={(v: any) => setView(v)}>
                <TabsList>
                  <TabsTrigger value="list" className="gap-1.5" data-testid="tab-view-list">
                    <List className="h-4 w-4" />
                    <span className="hidden sm:inline">List</span>
                  </TabsTrigger>
                  <TabsTrigger value="board" className="gap-1.5" data-testid="tab-view-board">
                    <LayoutGrid className="h-4 w-4" />
                    <span className="hidden sm:inline">Board</span>
                  </TabsTrigger>
                  <TabsTrigger value="calendar" className="gap-1.5" data-testid="tab-view-calendar">
                    <Calendar className="h-4 w-4" />
                    <span className="hidden sm:inline">Calendar</span>
                  </TabsTrigger>
                  <TabsTrigger value="table" className="gap-1.5" data-testid="tab-view-table">
                    <Table className="h-4 w-4" />
                    <span className="hidden sm:inline">Table</span>
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {tasksLoading ? (
            <div className="p-3 space-y-2">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : tasks.length === 0 ? (
            <EmptyState
              title="No tasks yet"
              description="Create your first task to get started with this list"
              actionLabel="Create Task"
              onAction={handleCreateTask}
            />
          ) : (
            <>
              {view === "list" && (
                filteredTasks.length > 0 ? (
                  <div className="divide-y divide-border">
                    {filteredTasks.map((task) => (
                      <TaskRow
                        key={task.id}
                        task={task}
                        onTaskClick={handleTaskClick}
                        onToggleComplete={handleToggleComplete}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="flex items-center justify-center py-12">
                    <div className="text-center">
                      <p className="text-sm text-muted-foreground">No tasks match your filters</p>
                      <Button
                        variant="ghost"
                        onClick={() => {
                          setSearchQuery("");
                          setStatusFilter("all");
                          setPriorityFilter("all");
                        }}
                        className="mt-2"
                      >
                        Clear all filters
                      </Button>
                    </div>
                  </div>
                )
              )}

              {view === "board" && (
                <TaskBoardView
                  tasks={filteredTasks}
                  onTaskClick={handleTaskClick}
                  onTaskStatusChange={(taskId, newStatus) => {
                    updateTaskStatusMutation.mutate({ taskId, status: newStatus });
                  }}
                />
              )}

              {view === "calendar" && (
                <TaskCalendarView tasks={filteredTasks} onTaskClick={handleTaskClick} />
              )}

              {view === "table" && (
                <TaskTableView tasks={filteredTasks} onTaskClick={handleTaskClick} />
              )}
            </>
          )}
        </div>
      </div>

      <CreateTaskDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        listId={listId}
      />

      <CreateSpaceDialog
        open={createSpaceOpen}
        onOpenChange={setCreateSpaceOpen}
        workspaceId={workspace?.id || ""}
      />

      <TaskDetailPanel
        taskId={selectedTaskId}
        open={detailPanelOpen}
        onOpenChange={setDetailPanelOpen}
      />
    </div>
  );
}
