import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { TopBar } from "@/components/top-bar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Checkbox } from "@/components/ui/checkbox";
import { EmptyState } from "@/components/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { CreateTaskDialog } from "@/components/create-task-dialog";
import { CreateSpaceDialog } from "@/components/create-space-dialog";
import { TaskDetailPanel } from "@/components/task-detail-panel";
import { DailyCallCard } from "@/components/daily-call-card";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  ListTodo, 
  Calendar as CalendarIcon, 
  Sparkles,
  Plus,
  ArrowRight,
  TrendingUp,
  Target,
  Zap,
  Activity,
  Flame,
  Star,
  ChevronRight,
  BarChart3,
  PieChart,
  Timer,
  CheckSquare,
  Circle,
  Play
} from "lucide-react";
import { Link } from "wouter";
import type { TaskWithDetails, ActivityLogWithUser } from "@shared/schema";
import { format, isBefore, startOfDay, differenceInDays, isToday, isTomorrow, isThisWeek, startOfWeek, endOfWeek, eachDayOfInterval } from "date-fns";
import { cn } from "@/lib/utils";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1
    }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { 
    opacity: 1, 
    y: 0,
    transition: {
      type: "spring",
      stiffness: 100,
      damping: 15
    }
  }
};

type ColorVariant = "primary" | "blue" | "green" | "red" | "orange";

const colorClasses: Record<ColorVariant, { border: string; text: string; bg: string; iconBg: string }> = {
  primary: {
    border: "border-l-primary",
    text: "text-primary",
    bg: "bg-primary/10",
    iconBg: "bg-primary/10"
  },
  blue: {
    border: "border-l-blue-500",
    text: "text-blue-500 dark:text-blue-400",
    bg: "bg-blue-500/10",
    iconBg: "bg-blue-500/10"
  },
  green: {
    border: "border-l-green-500",
    text: "text-green-500 dark:text-green-400",
    bg: "bg-green-500/10",
    iconBg: "bg-green-500/10"
  },
  red: {
    border: "border-l-red-500",
    text: "text-red-500 dark:text-red-400",
    bg: "bg-red-500/10",
    iconBg: "bg-red-500/10"
  },
  orange: {
    border: "border-l-orange-500",
    text: "text-orange-500 dark:text-orange-400",
    bg: "bg-orange-500/10",
    iconBg: "bg-orange-500/10"
  }
};

function StatCard({ 
  title, 
  value, 
  subtitle, 
  icon: Icon, 
  colorVariant = "primary",
  trend,
  testId
}: { 
  title: string; 
  value: number | string; 
  subtitle?: string;
  icon: any;
  colorVariant?: ColorVariant;
  trend?: { value: number; positive: boolean };
  testId?: string;
}) {
  const colors = colorClasses[colorVariant];
  
  return (
    <motion.div variants={itemVariants}>
      <Card 
        className={cn("p-4 hover-elevate group transition-colors", colors.bg)}
        data-testid={testId || `stat-card-${title.toLowerCase().replace(/\s/g, "-")}`}
      >
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">{title}</p>
            <div className="flex items-baseline gap-2">
              <span className={cn("text-2xl font-bold", colors.text)}>{value}</span>
              {trend && (
                <span className={cn(
                  "text-xs font-medium flex items-center gap-0.5",
                  trend.positive ? "text-green-500 dark:text-green-400" : "text-red-500 dark:text-red-400"
                )}>
                  <TrendingUp className={cn("h-3 w-3", !trend.positive && "rotate-180")} />
                  {trend.value}%
                </span>
              )}
            </div>
            {subtitle && (
              <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>
            )}
          </div>
          <div className={cn("h-10 w-10 rounded-xl flex items-center justify-center transition-colors", colors.iconBg)}>
            <Icon className={cn("h-5 w-5", colors.text)} />
          </div>
        </div>
      </Card>
    </motion.div>
  );
}

function QuickTaskItem({ 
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
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 10 }}
      className={cn(
        "flex items-center gap-3 p-3 rounded-lg hover-elevate cursor-pointer group",
        isDone && "opacity-50"
      )}
      onClick={() => onTaskClick(task.id)}
      data-testid={`quick-task-item-${task.id}`}
    >
      <Checkbox
        checked={isDone}
        onCheckedChange={(checked) => {
          onToggleComplete(task.id, !!checked);
        }}
        onClick={(e) => e.stopPropagation()}
        className="shrink-0"
        data-testid={`checkbox-quick-task-${task.id}`}
      />
      <div className="flex-1 min-w-0">
        <p className={cn(
          "text-sm font-medium truncate group-hover:text-primary transition-colors",
          isDone && "line-through text-muted-foreground"
        )}>
          {task.name}
        </p>
        <div className="flex items-center gap-2 mt-0.5">
          {task.priority && task.priority !== "normal" && (
            <Badge
              variant="outline"
              className={cn(
                "text-[10px] px-1.5 py-0",
                task.priority === "urgent" && "border-red-500 text-red-500",
                task.priority === "high" && "border-orange-500 text-orange-500",
                task.priority === "low" && "border-gray-400 text-gray-400"
              )}
            >
              {task.priority}
            </Badge>
          )}
          {task.dueDate && (
            <span className={cn(
              "text-[10px]",
              isOverdue ? "text-red-500" : "text-muted-foreground"
            )}>
              {isToday(new Date(task.dueDate)) ? "Today" : 
               isTomorrow(new Date(task.dueDate)) ? "Tomorrow" : 
               format(new Date(task.dueDate), "MMM d")}
            </span>
          )}
        </div>
      </div>
      <ChevronRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
    </motion.div>
  );
}

function WeeklyProgressChart({ tasks }: { tasks: TaskWithDetails[] }) {
  const weekStart = startOfWeek(new Date());
  const weekEnd = endOfWeek(new Date());
  const days = eachDayOfInterval({ start: weekStart, end: weekEnd });

  const dailyCompleted = days.map(day => {
    const completed = tasks.filter(task => {
      if (task.status !== "done" || !task.updatedAt) return false;
      const completedDate = startOfDay(new Date(task.updatedAt));
      return completedDate.getTime() === startOfDay(day).getTime();
    }).length;
    return { day, completed };
  });

  const maxCompleted = Math.max(...dailyCompleted.map(d => d.completed), 1);

  return (
    <div className="flex items-end justify-between gap-1 h-16">
      {dailyCompleted.map(({ day, completed }, i) => {
        const isCurrentDay = isToday(day);
        const height = (completed / maxCompleted) * 100;
        
        return (
          <div key={i} className="flex-1 flex flex-col items-center gap-1">
            <motion.div
              className={cn(
                "w-full rounded-t-sm min-h-[4px]",
                isCurrentDay ? "bg-primary" : "bg-primary/30"
              )}
              initial={{ height: 0 }}
              animate={{ height: `${Math.max(height, 8)}%` }}
              transition={{ delay: i * 0.1, duration: 0.5 }}
            />
            <span className={cn(
              "text-[10px]",
              isCurrentDay ? "text-primary font-medium" : "text-muted-foreground"
            )}>
              {format(day, "EEE")[0]}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function ActivityFeed({ activities }: { activities: any[] }) {
  if (!activities || activities.length === 0) {
    return (
      <div className="text-center py-6 text-muted-foreground">
        <Activity className="h-8 w-8 mx-auto mb-2 opacity-50" />
        <p className="text-sm">No recent activity</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {activities.slice(0, 5).map((activity, index) => (
        <motion.div
          key={activity.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.05 }}
          className="flex items-start gap-3 p-2 rounded-lg hover-elevate"
        >
          <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
            <Activity className="h-4 w-4 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm truncate">{activity.description}</p>
            <p className="text-xs text-muted-foreground">{activity.time}</p>
          </div>
        </motion.div>
      ))}
    </div>
  );
}

export default function Home() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [createTaskOpen, setCreateTaskOpen] = useState(false);
  const [createSpaceOpen, setCreateSpaceOpen] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [detailPanelOpen, setDetailPanelOpen] = useState(false);
  const [quickTaskInput, setQuickTaskInput] = useState("");

  const { data: workspace, isLoading: workspaceLoading } = useQuery<{ id: string; name: string }>({
    queryKey: ["/api/workspaces/current"],
  });

  const { data: allTasks = [], isLoading: tasksLoading } = useQuery<TaskWithDetails[]>({
    queryKey: ["/api/workspaces", workspace?.id, "all-tasks"],
    enabled: !!workspace,
  });

  const { data: recentActivity = [], isLoading: activityLoading } = useQuery<any[]>({
    queryKey: ["/api/workspaces", workspace?.id, "recent-activity"],
    enabled: !!workspace,
  });

  const updateTaskMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      return await apiRequest("PATCH", `/api/tasks/${id}`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/workspaces"] });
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

  const stats = useMemo(() => {
    const total = allTasks.filter(t => !t.parentTaskId).length;
    const todo = allTasks.filter(t => t.status === "todo" && !t.parentTaskId).length;
    const inProgress = allTasks.filter(t => t.status === "in_progress" && !t.parentTaskId).length;
    const completed = allTasks.filter(t => t.status === "done" && !t.parentTaskId).length;
    const today = startOfDay(new Date());
    const overdue = allTasks.filter(t => 
      t.dueDate && isBefore(new Date(t.dueDate), today) && t.status !== "done" && !t.parentTaskId
    ).length;
    const dueSoon = allTasks.filter(t => {
      if (!t.dueDate || t.status === "done" || t.parentTaskId) return false;
      const dueDate = startOfDay(new Date(t.dueDate));
      const daysUntilDue = differenceInDays(dueDate, today);
      return daysUntilDue >= 0 && daysUntilDue <= 7;
    }).length;
    const urgent = allTasks.filter(t => t.priority === "urgent" && t.status !== "done" && !t.parentTaskId).length;
    const high = allTasks.filter(t => t.priority === "high" && t.status !== "done" && !t.parentTaskId).length;

    return { total, todo, inProgress, completed, overdue, dueSoon, urgent, high };
  }, [allTasks]);

  const todayTasks = useMemo(() => {
    return allTasks.filter(t => {
      if (t.parentTaskId || t.status === "done") return false;
      if (!t.dueDate) return false;
      return isToday(new Date(t.dueDate)) || isBefore(new Date(t.dueDate), startOfDay(new Date()));
    }).slice(0, 5);
  }, [allTasks]);

  const upcomingTasks = useMemo(() => {
    return allTasks.filter(t => {
      if (t.parentTaskId || t.status === "done") return false;
      if (!t.dueDate) return false;
      const dueDate = new Date(t.dueDate);
      return !isToday(dueDate) && !isBefore(dueDate, startOfDay(new Date())) && isThisWeek(dueDate);
    }).slice(0, 5);
  }, [allTasks]);

  const priorityTasks = useMemo(() => {
    return allTasks
      .filter(t => !t.parentTaskId && t.status !== "done" && (t.priority === "urgent" || t.priority === "high"))
      .sort((a, b) => {
        const priorityOrder = { urgent: 0, high: 1, normal: 2, low: 3 };
        return (priorityOrder[a.priority as keyof typeof priorityOrder] || 2) - 
               (priorityOrder[b.priority as keyof typeof priorityOrder] || 2);
      })
      .slice(0, 5);
  }, [allTasks]);

  const recentTasks = useMemo(() => {
    return allTasks
      .filter(t => !t.parentTaskId)
      .sort((a, b) => {
        const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return timeB - timeA;
      })
      .slice(0, 5);
  }, [allTasks]);

  const completionPercentage = stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;

  return (
    <div className="flex flex-col h-screen">
      <TopBar 
        breadcrumbs={[{ label: "Dashboard" }]} 
        onCreateTask={() => setCreateTaskOpen(true)}
        onCreateSpace={() => setCreateSpaceOpen(true)}
      />

      <ScrollArea className="flex-1">
        <motion.div 
          className="p-6 space-y-6 max-w-7xl mx-auto"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          <motion.div variants={itemVariants} className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="h-14 w-14 rounded-2xl bg-gradient-primary flex items-center justify-center shadow-lg">
                <Sparkles className="h-7 w-7 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold">
                  Good {new Date().getHours() < 12 ? "morning" : new Date().getHours() < 18 ? "afternoon" : "evening"}
                </h1>
                <p className="text-muted-foreground">
                  {workspace?.name ? `Welcome to ${workspace.name}` : "Here's your overview"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCreateSpaceOpen(true)}
                className="gap-2"
                data-testid="button-quick-space"
              >
                <Plus className="h-4 w-4" />
                New Space
              </Button>
              <Button
                size="sm"
                onClick={() => setCreateTaskOpen(true)}
                className="gap-2"
                data-testid="button-quick-task"
              >
                <Plus className="h-4 w-4" />
                New Task
              </Button>
            </div>
          </motion.div>

          {tasksLoading ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {[...Array(4)].map((_, i) => (
                <Card key={i} className="p-4">
                  <Skeleton className="h-4 w-20 mb-2" />
                  <Skeleton className="h-8 w-16" />
                </Card>
              ))}
            </div>
          ) : (
            <motion.div 
              className="grid gap-4 md:grid-cols-2 lg:grid-cols-4"
              variants={containerVariants}
            >
              <StatCard
                title="Total Tasks"
                value={stats.total}
                subtitle={`${stats.completed} completed`}
                icon={ListTodo}
                colorVariant="primary"
                testId="stat-total-tasks"
              />
              <StatCard
                title="In Progress"
                value={stats.inProgress}
                subtitle="Active now"
                icon={Play}
                colorVariant="blue"
                testId="stat-in-progress"
              />
              <StatCard
                title="Completed"
                value={`${completionPercentage}%`}
                subtitle={`${stats.completed} of ${stats.total}`}
                icon={CheckCircle2}
                colorVariant="green"
                testId="stat-completed"
              />
              {stats.overdue > 0 ? (
                <StatCard
                  title="Overdue"
                  value={stats.overdue}
                  subtitle="Need attention"
                  icon={AlertCircle}
                  colorVariant="red"
                  testId="stat-overdue"
                />
              ) : (
                <StatCard
                  title="Due Soon"
                  value={stats.dueSoon}
                  subtitle="Next 7 days"
                  icon={CalendarIcon}
                  colorVariant="orange"
                  testId="stat-due-soon"
                />
              )}
            </motion.div>
          )}

          <div className="grid gap-6 lg:grid-cols-3">
            <motion.div variants={itemVariants} className="lg:col-span-2 space-y-6">
              <Card className="overflow-hidden">
                <div className="p-4 border-b border-border flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Flame className="h-5 w-5 text-orange-500" />
                    <h2 className="font-semibold">Today's Focus</h2>
                  </div>
                  <Link href="/tasks" className="text-sm text-primary hover:underline flex items-center gap-1" data-testid="link-view-all-tasks">
                    View all <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
                <div className="p-4">
                  {todayTasks.length > 0 ? (
                    <div className="space-y-1">
                      <AnimatePresence>
                        {todayTasks.map((task) => (
                          <QuickTaskItem
                            key={task.id}
                            task={task}
                            onTaskClick={handleTaskClick}
                            onToggleComplete={handleToggleComplete}
                          />
                        ))}
                      </AnimatePresence>
                    </div>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      <CheckSquare className="h-10 w-10 mx-auto mb-2 opacity-50" />
                      <p className="text-sm">No tasks due today. You're all caught up!</p>
                    </div>
                  )}
                </div>
              </Card>

              {(priorityTasks.length > 0 || stats.urgent > 0 || stats.high > 0) && (
                <Card className="overflow-hidden">
                  <div className="p-4 border-b border-border flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Zap className="h-5 w-5 text-red-500" />
                      <h2 className="font-semibold">Priority Tasks</h2>
                    </div>
                    <div className="flex items-center gap-2">
                      {stats.urgent > 0 && (
                        <Badge variant="destructive" className="text-xs">
                          {stats.urgent} urgent
                        </Badge>
                      )}
                      {stats.high > 0 && (
                        <Badge className="bg-orange-500 text-xs">
                          {stats.high} high
                        </Badge>
                      )}
                    </div>
                  </div>
                  <div className="p-4">
                    <div className="space-y-1">
                      <AnimatePresence>
                        {priorityTasks.map((task) => (
                          <QuickTaskItem
                            key={task.id}
                            task={task}
                            onTaskClick={handleTaskClick}
                            onToggleComplete={handleToggleComplete}
                          />
                        ))}
                      </AnimatePresence>
                    </div>
                  </div>
                </Card>
              )}

              <Card className="overflow-hidden">
                <div className="p-4 border-b border-border">
                  <Tabs defaultValue="recent">
                    <div className="flex items-center justify-between">
                      <TabsList>
                        <TabsTrigger value="recent">Recent</TabsTrigger>
                        <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
                      </TabsList>
                    </div>
                    <TabsContent value="recent" className="mt-4">
                      {recentTasks.length > 0 ? (
                        <div className="space-y-1">
                          <AnimatePresence>
                            {recentTasks.map((task) => (
                              <QuickTaskItem
                                key={task.id}
                                task={task}
                                onTaskClick={handleTaskClick}
                                onToggleComplete={handleToggleComplete}
                              />
                            ))}
                          </AnimatePresence>
                        </div>
                      ) : (
                        <div className="text-center py-6 text-muted-foreground">
                          <p className="text-sm">No recent tasks</p>
                        </div>
                      )}
                    </TabsContent>
                    <TabsContent value="upcoming" className="mt-4">
                      {upcomingTasks.length > 0 ? (
                        <div className="space-y-1">
                          <AnimatePresence>
                            {upcomingTasks.map((task) => (
                              <QuickTaskItem
                                key={task.id}
                                task={task}
                                onTaskClick={handleTaskClick}
                                onToggleComplete={handleToggleComplete}
                              />
                            ))}
                          </AnimatePresence>
                        </div>
                      ) : (
                        <div className="text-center py-6 text-muted-foreground">
                          <p className="text-sm">No upcoming tasks this week</p>
                        </div>
                      )}
                    </TabsContent>
                  </Tabs>
                </div>
              </Card>
            </motion.div>

            <motion.div variants={itemVariants} className="space-y-6">
              <DailyCallCard />
              
              <Card className="overflow-hidden">
                <div className="p-4 border-b border-border flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-primary" />
                  <h2 className="font-semibold">Weekly Progress</h2>
                </div>
                <div className="p-4">
                  <div className="mb-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-muted-foreground">Overall completion</span>
                      <span className="text-sm font-medium">{completionPercentage}%</span>
                    </div>
                    <Progress value={completionPercentage} className="h-2" />
                  </div>
                  <WeeklyProgressChart tasks={allTasks} />
                </div>
              </Card>

              <Card className="overflow-hidden">
                <div className="p-4 border-b border-border flex items-center gap-2">
                  <PieChart className="h-5 w-5 text-primary" />
                  <h2 className="font-semibold">Task Distribution</h2>
                </div>
                <div className="p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="h-3 w-3 rounded-full bg-gray-400" />
                      <span className="text-sm">To Do</span>
                    </div>
                    <span className="text-sm font-medium">{stats.todo}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="h-3 w-3 rounded-full bg-blue-500" />
                      <span className="text-sm">In Progress</span>
                    </div>
                    <span className="text-sm font-medium">{stats.inProgress}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="h-3 w-3 rounded-full bg-green-500" />
                      <span className="text-sm">Completed</span>
                    </div>
                    <span className="text-sm font-medium">{stats.completed}</span>
                  </div>
                  {stats.overdue > 0 && (
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="h-3 w-3 rounded-full bg-red-500" />
                        <span className="text-sm">Overdue</span>
                      </div>
                      <span className="text-sm font-medium text-red-500">{stats.overdue}</span>
                    </div>
                  )}
                </div>
              </Card>

              <Card className="overflow-hidden">
                <div className="p-4 border-b border-border flex items-center gap-2">
                  <Activity className="h-5 w-5 text-primary" />
                  <h2 className="font-semibold">Recent Activity</h2>
                </div>
                <div className="p-4">
                  {activityLoading ? (
                    <div className="space-y-3">
                      {[...Array(3)].map((_, i) => (
                        <Skeleton key={i} className="h-12 w-full" />
                      ))}
                    </div>
                  ) : recentActivity.length > 0 ? (
                    <ActivityFeed activities={recentActivity} />
                  ) : (
                    <div className="text-center py-6 text-muted-foreground">
                      <Activity className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p className="text-sm">No recent activity</p>
                    </div>
                  )}
                </div>
              </Card>

              <Card className="overflow-hidden bg-gradient-to-br from-primary/5 to-primary/10">
                <div className="p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Target className="h-5 w-5 text-primary" />
                    <h2 className="font-semibold">Quick Actions</h2>
                  </div>
                  <div className="space-y-2">
                    <Button
                      variant="outline"
                      className="w-full justify-start gap-2"
                      onClick={() => setCreateTaskOpen(true)}
                      data-testid="button-quick-action-task"
                    >
                      <Plus className="h-4 w-4" />
                      Create new task
                    </Button>
                    <Link href="/tasks">
                      <a className="w-full">
                        <Button
                          variant="outline"
                          className="w-full justify-start gap-2"
                          data-testid="button-quick-action-view"
                        >
                          <ListTodo className="h-4 w-4" />
                          View all tasks
                        </Button>
                      </a>
                    </Link>
                    <Link href="/goals">
                      <a className="w-full">
                        <Button
                          variant="outline"
                          className="w-full justify-start gap-2"
                          data-testid="button-quick-action-goals"
                        >
                          <Target className="h-4 w-4" />
                          Manage goals
                        </Button>
                      </a>
                    </Link>
                  </div>
                </div>
              </Card>
            </motion.div>
          </div>
        </motion.div>
      </ScrollArea>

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

      <TaskDetailPanel
        taskId={selectedTaskId}
        open={detailPanelOpen}
        onOpenChange={setDetailPanelOpen}
      />
    </div>
  );
}
