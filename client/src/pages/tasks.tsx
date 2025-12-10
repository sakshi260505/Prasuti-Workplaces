import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { TopBar } from "@/components/top-bar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { CreateTaskDialog } from "@/components/create-task-dialog";
import { TaskDetailPanel } from "@/components/task-detail-panel";
import { TaskBoardView } from "@/components/task-board-view";
import { TaskCalendarView } from "@/components/task-calendar-view";
import { TaskTableView } from "@/components/task-table-view";
import { EmptyState } from "@/components/empty-state";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { 
  Search, 
  Filter, 
  LayoutGrid, 
  List, 
  Calendar, 
  Table2, 
  Plus, 
  ChevronDown, 
  X,
  Clock,
  CheckCircle2,
  Circle,
  AlertCircle,
  Sparkles,
  TrendingUp,
  Target,
  Zap
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { TaskWithDetails, User, Space, List as ListType } from "@shared/schema";
import { format, isBefore, startOfDay, differenceInDays, isToday, isTomorrow, isThisWeek } from "date-fns";

type ViewType = "list" | "board" | "calendar" | "table";
type GroupByType = "none" | "status" | "priority" | "list" | "dueDate";

const statusOptions = [
  { value: "all", label: "All Status" },
  { value: "todo", label: "To Do" },
  { value: "in_progress", label: "In Progress" },
  { value: "review", label: "Review" },
  { value: "done", label: "Done" },
];

const priorityOptions = [
  { value: "all", label: "All Priority" },
  { value: "urgent", label: "Urgent" },
  { value: "high", label: "High" },
  { value: "normal", label: "Normal" },
  { value: "low", label: "Low" },
];

const groupByOptions = [
  { value: "none", label: "No grouping" },
  { value: "status", label: "Status" },
  { value: "priority", label: "Priority" },
  { value: "list", label: "List" },
  { value: "dueDate", label: "Due Date" },
];

function TaskListItem({ 
  task, 
  onTaskClick, 
  onToggleComplete 
}: { 
  task: TaskWithDetails; 
  onTaskClick: (id: string) => void;
  onToggleComplete: (id: string, completed: boolean) => void;
}) {
  const isDone = task.status === "done";
  const isOverdue = task.dueDate && isBefore(new Date(task.dueDate), startOfDay(new Date())) && !isDone;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className={cn(
        "group flex items-center gap-3 px-4 py-3 border-b border-border hover-elevate cursor-pointer",
        isDone && "opacity-60"
      )}
      onClick={() => onTaskClick(task.id)}
      data-testid={`task-item-${task.id}`}
    >
      <Checkbox
        checked={isDone}
        onCheckedChange={(checked) => {
          onToggleComplete(task.id, !!checked);
        }}
        onClick={(e) => e.stopPropagation()}
        className="shrink-0"
        data-testid={`checkbox-task-${task.id}`}
      />

      <div className="flex-1 min-w-0">
        <div className={cn(
          "text-sm font-medium truncate",
          isDone && "line-through text-muted-foreground"
        )}>
          {task.name}
        </div>
        {task.description && (
          <p className="text-xs text-muted-foreground truncate mt-0.5">
            {task.description}
          </p>
        )}
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {task.priority && task.priority !== "normal" && (
          <Badge
            variant="outline"
            className={cn(
              "text-xs",
              task.priority === "urgent" && "border-red-500 text-red-500",
              task.priority === "high" && "border-orange-500 text-orange-500",
              task.priority === "low" && "border-gray-400 text-gray-400"
            )}
          >
            {task.priority}
          </Badge>
        )}

        {task.status !== "done" && (
          <Badge
            variant="secondary"
            className={cn(
              "text-xs",
              task.status === "in_progress" && "bg-blue-500/10 text-blue-600 dark:text-blue-400",
              task.status === "review" && "bg-purple-500/10 text-purple-600 dark:text-purple-400",
              task.status === "todo" && "bg-gray-500/10 text-gray-600 dark:text-gray-400"
            )}
          >
            {task.status === "in_progress" ? "In Progress" : task.status === "review" ? "Review" : "To Do"}
          </Badge>
        )}

        {task.dueDate && (
          <div className={cn(
            "flex items-center gap-1 text-xs",
            isOverdue ? "text-red-500" : "text-muted-foreground"
          )}>
            <Clock className="h-3 w-3" />
            {format(new Date(task.dueDate), "MMM d")}
          </div>
        )}

        {task.assignee && (
          <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center text-xs font-medium">
            {task.assignee.firstName?.[0] || task.assignee.email?.[0]?.toUpperCase() || "U"}
          </div>
        )}
      </div>
    </motion.div>
  );
}

function TaskGroup({ 
  title, 
  count, 
  tasks, 
  color,
  onTaskClick,
  onToggleComplete
}: { 
  title: string; 
  count: number; 
  tasks: TaskWithDetails[];
  color?: string;
  onTaskClick: (id: string) => void;
  onToggleComplete: (id: string, completed: boolean) => void;
}) {
  const [isExpanded, setIsExpanded] = useState(true);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="mb-4"
    >
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex items-center gap-2 w-full px-4 py-2 hover-elevate rounded-md"
        data-testid={`group-header-${title.toLowerCase().replace(/\s/g, "-")}`}
      >
        <ChevronDown className={cn(
          "h-4 w-4 transition-transform",
          !isExpanded && "-rotate-90"
        )} />
        <div 
          className="h-2 w-2 rounded-full"
          style={{ backgroundColor: color || "hsl(var(--primary))" }}
        />
        <span className="font-medium text-sm">{title}</span>
        <Badge variant="secondary" className="text-xs">{count}</Badge>
      </button>

      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <Card className="mt-2 overflow-hidden">
              {tasks.map((task) => (
                <TaskListItem
                  key={task.id}
                  task={task}
                  onTaskClick={onTaskClick}
                  onToggleComplete={onToggleComplete}
                />
              ))}
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default function Tasks() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [view, setView] = useState<ViewType>("list");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [groupBy, setGroupBy] = useState<GroupByType>("status");
  const [showFilters, setShowFilters] = useState(false);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [detailPanelOpen, setDetailPanelOpen] = useState(false);

  const { data: workspace, isLoading: workspaceLoading } = useQuery<{ id: string; name: string }>({
    queryKey: ["/api/workspaces/current"],
  });

  const { data: allTasks = [], isLoading: tasksLoading } = useQuery<TaskWithDetails[]>({
    queryKey: ["/api/workspaces", workspace?.id, "all-tasks"],
    enabled: !!workspace?.id,
  });

  const { data: spaces = [] } = useQuery<Space[]>({
    queryKey: ["/api/workspaces", workspace?.id, "spaces"],
    enabled: !!workspace?.id,
  });

  const updateTaskMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      return await apiRequest("PATCH", `/api/tasks/${id}`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/workspaces"] });
      toast({
        title: "Task updated",
        description: "Task status has been updated",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update task",
        variant: "destructive",
      });
    },
  });

  const handleToggleComplete = (taskId: string, completed: boolean) => {
    updateTaskMutation.mutate({
      id: taskId,
      status: completed ? "done" : "todo",
    });
  };

  const handleTaskClick = (taskId: string) => {
    setSelectedTaskId(taskId);
    setDetailPanelOpen(true);
  };

  const filteredTasks = useMemo(() => {
    return allTasks.filter((task) => {
      if (task.parentTaskId) return false;
      
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        if (!task.name.toLowerCase().includes(query) && 
            !task.description?.toLowerCase().includes(query)) {
          return false;
        }
      }

      if (statusFilter !== "all" && task.status !== statusFilter) {
        return false;
      }

      if (priorityFilter !== "all" && task.priority !== priorityFilter) {
        return false;
      }

      return true;
    });
  }, [allTasks, searchQuery, statusFilter, priorityFilter]);

  const groupedTasks = useMemo(() => {
    if (groupBy === "none") {
      return { "All Tasks": filteredTasks };
    }

    const groups: Record<string, TaskWithDetails[]> = {};

    filteredTasks.forEach((task) => {
      let key = "";

      switch (groupBy) {
        case "status":
          key = task.status === "in_progress" ? "In Progress" :
                task.status === "review" ? "Review" :
                task.status === "done" ? "Done" : "To Do";
          break;
        case "priority":
          key = task.priority === "urgent" ? "Urgent" :
                task.priority === "high" ? "High" :
                task.priority === "low" ? "Low" : "Normal";
          break;
        case "list":
          key = task.listId || "Unassigned";
          break;
        case "dueDate":
          if (!task.dueDate) {
            key = "No due date";
          } else {
            const dueDate = new Date(task.dueDate);
            if (isNaN(dueDate.getTime())) {
              key = "No due date";
            } else if (isBefore(dueDate, startOfDay(new Date()))) {
              key = "Overdue";
            } else if (isToday(dueDate)) {
              key = "Today";
            } else if (isTomorrow(dueDate)) {
              key = "Tomorrow";
            } else if (isThisWeek(dueDate)) {
              key = "This Week";
            } else {
              key = "Later";
            }
          }
          break;
      }

      if (!groups[key]) {
        groups[key] = [];
      }
      groups[key].push(task);
    });

    return groups;
  }, [filteredTasks, groupBy]);

  const getGroupColor = (groupName: string): string => {
    const colorMap: Record<string, string> = {
      "To Do": "#6B7280",
      "In Progress": "#3B82F6",
      "Review": "#8B5CF6",
      "Done": "#10B981",
      "Urgent": "#EF4444",
      "High": "#F97316",
      "Normal": "#6B7280",
      "Low": "#9CA3AF",
      "Overdue": "#EF4444",
      "Today": "#F97316",
      "Tomorrow": "#FBBF24",
      "This Week": "#3B82F6",
      "Later": "#6B7280",
      "No due date": "#9CA3AF",
    };
    return colorMap[groupName] || "hsl(var(--primary))";
  };

  const stats = useMemo(() => {
    const total = filteredTasks.length;
    const completed = filteredTasks.filter(t => t.status === "done").length;
    const inProgress = filteredTasks.filter(t => t.status === "in_progress").length;
    const overdue = filteredTasks.filter(t => 
      t.dueDate && isBefore(new Date(t.dueDate), startOfDay(new Date())) && t.status !== "done"
    ).length;

    return { total, completed, inProgress, overdue };
  }, [filteredTasks]);

  const activeFiltersCount = 
    (statusFilter !== "all" ? 1 : 0) + 
    (priorityFilter !== "all" ? 1 : 0) +
    (searchQuery ? 1 : 0);

  return (
    <div className="flex flex-col h-screen">
      <TopBar 
        breadcrumbs={[{ label: "Tasks" }]} 
        onCreateTask={() => setCreateDialogOpen(true)}
      />

      <div className="flex-1 overflow-hidden flex flex-col">
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60"
        >
          <div className="px-4 py-3 space-y-3">
            <div className="flex items-center gap-3 flex-wrap">
              <div className="relative flex-1 min-w-[200px] max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search tasks..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                  data-testid="input-search-tasks"
                />
                {searchQuery && (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="absolute right-1 top-1/2 -translate-y-1/2 h-6 w-6 p-0"
                    onClick={() => setSearchQuery("")}
                    data-testid="button-clear-search"
                  >
                    <X className="h-3 w-3" />
                  </Button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant={showFilters ? "secondary" : "outline"}
                  size="sm"
                  onClick={() => setShowFilters(!showFilters)}
                  className="gap-2"
                  data-testid="button-toggle-filters"
                >
                  <Filter className="h-4 w-4" />
                  Filters
                  {activeFiltersCount > 0 && (
                    <Badge variant="default" className="h-5 px-1.5 text-xs">
                      {activeFiltersCount}
                    </Badge>
                  )}
                </Button>

                <Select value={groupBy} onValueChange={(v) => setGroupBy(v as GroupByType)}>
                  <SelectTrigger className="w-[140px]" data-testid="select-group-by">
                    <SelectValue placeholder="Group by" />
                  </SelectTrigger>
                  <SelectContent>
                    {groupByOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex-1" />

              <Tabs value={view} onValueChange={(v) => setView(v as ViewType)}>
                <TabsList>
                  <TabsTrigger value="list" data-testid="tab-view-list">
                    <List className="h-4 w-4" />
                  </TabsTrigger>
                  <TabsTrigger value="board" data-testid="tab-view-board">
                    <LayoutGrid className="h-4 w-4" />
                  </TabsTrigger>
                  <TabsTrigger value="calendar" data-testid="tab-view-calendar">
                    <Calendar className="h-4 w-4" />
                  </TabsTrigger>
                  <TabsTrigger value="table" data-testid="tab-view-table">
                    <Table2 className="h-4 w-4" />
                  </TabsTrigger>
                </TabsList>
              </Tabs>

              <Button 
                onClick={() => setCreateDialogOpen(true)} 
                size="sm"
                className="gap-2"
                data-testid="button-create-task"
              >
                <Plus className="h-4 w-4" />
                New Task
              </Button>
            </div>

            <AnimatePresence>
              {showFilters && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="flex items-center gap-3 pt-2">
                    <Select value={statusFilter} onValueChange={setStatusFilter}>
                      <SelectTrigger className="w-[140px]" data-testid="select-status-filter">
                        <SelectValue placeholder="Status" />
                      </SelectTrigger>
                      <SelectContent>
                        {statusOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                      <SelectTrigger className="w-[140px]" data-testid="select-priority-filter">
                        <SelectValue placeholder="Priority" />
                      </SelectTrigger>
                      <SelectContent>
                        {priorityOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    {activeFiltersCount > 0 && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setStatusFilter("all");
                          setPriorityFilter("all");
                          setSearchQuery("");
                        }}
                        className="text-muted-foreground"
                        data-testid="button-clear-filters"
                      >
                        Clear all
                      </Button>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Target className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <div className="text-lg font-bold">{stats.total}</div>
                  <div className="text-xs text-muted-foreground">Total</div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-blue-500/10 flex items-center justify-center">
                  <TrendingUp className="h-4 w-4 text-blue-500" />
                </div>
                <div>
                  <div className="text-lg font-bold text-blue-500">{stats.inProgress}</div>
                  <div className="text-xs text-muted-foreground">In Progress</div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-green-500/10 flex items-center justify-center">
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                </div>
                <div>
                  <div className="text-lg font-bold text-green-500">{stats.completed}</div>
                  <div className="text-xs text-muted-foreground">Done</div>
                </div>
              </div>

              {stats.overdue > 0 && (
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-lg bg-red-500/10 flex items-center justify-center">
                    <AlertCircle className="h-4 w-4 text-red-500" />
                  </div>
                  <div>
                    <div className="text-lg font-bold text-red-500">{stats.overdue}</div>
                    <div className="text-xs text-muted-foreground">Overdue</div>
                  </div>
                </div>
              )}

              <div className="flex-1" />

              {stats.total > 0 && (
                <div className="flex items-center gap-3 min-w-[200px]">
                  <Progress 
                    value={(stats.completed / stats.total) * 100} 
                    className="h-2 flex-1"
                  />
                  <span className="text-sm font-medium">
                    {Math.round((stats.completed / stats.total) * 100)}%
                  </span>
                </div>
              )}
            </div>
          </div>
        </motion.div>

        <div className="flex-1 overflow-hidden">
          {tasksLoading ? (
            <div className="p-4 space-y-3">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-16 w-full rounded-lg" />
              ))}
            </div>
          ) : filteredTasks.length === 0 ? (
            <div className="flex items-center justify-center h-full">
              <EmptyState
                title={searchQuery || activeFiltersCount > 0 ? "No tasks found" : "No tasks yet"}
                description={
                  searchQuery || activeFiltersCount > 0 
                    ? "Try adjusting your search or filters" 
                    : "Create your first task to get started"
                }
                actionLabel="Create Task"
                onAction={() => setCreateDialogOpen(true)}
              />
            </div>
          ) : (
            <ScrollArea className="h-full">
              <div className="p-4">
                {view === "list" && (
                  <div className="space-y-2">
                    {Object.entries(groupedTasks).map(([groupName, tasks]) => (
                      <TaskGroup
                        key={groupName}
                        title={groupName}
                        count={tasks.length}
                        tasks={tasks}
                        color={getGroupColor(groupName)}
                        onTaskClick={handleTaskClick}
                        onToggleComplete={handleToggleComplete}
                      />
                    ))}
                  </div>
                )}

                {view === "board" && (
                  <TaskBoardView
                    tasks={filteredTasks}
                    onTaskClick={handleTaskClick}
                    onTaskStatusChange={(taskId, newStatus) => {
                      updateTaskMutation.mutate({ id: taskId, status: newStatus });
                    }}
                  />
                )}

                {view === "calendar" && (
                  <TaskCalendarView
                    tasks={filteredTasks}
                    onTaskClick={handleTaskClick}
                  />
                )}

                {view === "table" && (
                  <TaskTableView
                    tasks={filteredTasks}
                    onTaskClick={handleTaskClick}
                  />
                )}
              </div>
            </ScrollArea>
          )}
        </div>
      </div>

      <CreateTaskDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        workspaceId={workspace?.id}
      />

      <TaskDetailPanel
        taskId={selectedTaskId}
        open={detailPanelOpen}
        onOpenChange={setDetailPanelOpen}
      />
    </div>
  );
}
