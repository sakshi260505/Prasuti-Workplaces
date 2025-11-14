import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams } from "wouter";
import { TopBar } from "@/components/top-bar";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TaskRow } from "@/components/task-row";
import { TaskBoardView } from "@/components/task-board-view";
import { TaskCalendarView } from "@/components/task-calendar-view";
import { CreateTaskDialog } from "@/components/create-task-dialog";
import { TaskDetailPanel } from "@/components/task-detail-panel";
import { EmptyState } from "@/components/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { List, LayoutGrid, Calendar, Filter } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { ListWithTasks, TaskWithDetails } from "@shared/schema";

export default function ListView() {
  const params = useParams();
  const listId = params.id as string;
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [view, setView] = useState<"list" | "board" | "calendar">("list");
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [detailPanelOpen, setDetailPanelOpen] = useState(false);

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

  const mainTasks = tasks.filter((task) => !task.parentTaskId);

  return (
    <div className="flex flex-col h-screen">
      <TopBar breadcrumbs={breadcrumbs} onCreateTask={handleCreateTask} />

      <div className="flex-1 overflow-hidden flex flex-col">
        <div className="border-b border-border px-4 py-3">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-semibold">{list?.name || "List"}</h1>
            <Tabs value={view} onValueChange={(v: any) => setView(v)}>
              <TabsList>
                <TabsTrigger value="list" className="gap-2" data-testid="tab-view-list">
                  <List className="h-4 w-4" />
                  <span className="hidden sm:inline">List</span>
                </TabsTrigger>
                <TabsTrigger value="board" className="gap-2" data-testid="tab-view-board">
                  <LayoutGrid className="h-4 w-4" />
                  <span className="hidden sm:inline">Board</span>
                </TabsTrigger>
                <TabsTrigger value="calendar" className="gap-2" data-testid="tab-view-calendar">
                  <Calendar className="h-4 w-4" />
                  <span className="hidden sm:inline">Calendar</span>
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {tasksLoading ? (
            <div className="p-4 space-y-2">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-14 w-full" />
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
                <div className="divide-y divide-border">
                  {mainTasks.map((task) => (
                    <TaskRow
                      key={task.id}
                      task={task}
                      onTaskClick={handleTaskClick}
                      onToggleComplete={handleToggleComplete}
                    />
                  ))}
                </div>
              )}

              {view === "board" && (
                <TaskBoardView tasks={tasks} onTaskClick={handleTaskClick} />
              )}

              {view === "calendar" && (
                <TaskCalendarView tasks={tasks} onTaskClick={handleTaskClick} />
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

      <TaskDetailPanel
        taskId={selectedTaskId}
        open={detailPanelOpen}
        onOpenChange={setDetailPanelOpen}
      />
    </div>
  );
}
