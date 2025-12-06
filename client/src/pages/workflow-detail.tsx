import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams } from "wouter";
import { TopBar } from "@/components/top-bar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Plus,
  Play,
  Settings,
  Trash2,
  Clock,
  CheckCircle2,
  XCircle,
  Loader2,
  Terminal,
  ArrowRight,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { format } from "date-fns";
import type { Workflow, WorkflowTask, WorkflowExecution, TaskExecution } from "@shared/schema";

export default function WorkflowDetail() {
  const params = useParams();
  const workflowId = params.id as string;
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [createTaskDialogOpen, setCreateTaskDialogOpen] = useState(false);
  const [deletingTaskId, setDeletingTaskId] = useState<string | null>(null);
  const [taskFormData, setTaskFormData] = useState({
    name: "",
    type: "command" as "command" | "install_packages" | "run_workflow",
    command: "",
    packages: "",
  });

  const { data: workflow, isLoading: workflowLoading } = useQuery<Workflow>({
    queryKey: ["/api/workflows", workflowId],
    enabled: !!workflowId,
  });

  const { data: tasks = [], isLoading: tasksLoading } = useQuery<WorkflowTask[]>({
    queryKey: ["/api/workflows", workflowId, "tasks"],
    enabled: !!workflowId,
  });

  const { data: executions = [], isLoading: executionsLoading } = useQuery<WorkflowExecution[]>({
    queryKey: ["/api/workflows", workflowId, "executions"],
    enabled: !!workflowId,
  });

  const createTaskMutation = useMutation({
    mutationFn: async (data: any) => {
      return await apiRequest("POST", `/api/workflows/${workflowId}/tasks`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/workflows", workflowId, "tasks"] });
      setCreateTaskDialogOpen(false);
      resetTaskForm();
      toast({
        title: "Success",
        description: "Task added successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteTaskMutation = useMutation({
    mutationFn: async (taskId: string) => {
      setDeletingTaskId(taskId);
      return await apiRequest("DELETE", `/api/workflow-tasks/${taskId}`, {});
    },
    onSuccess: () => {
      setDeletingTaskId(null);
      queryClient.invalidateQueries({ queryKey: ["/api/workflows", workflowId, "tasks"] });
      toast({
        title: "Success",
        description: "Task deleted successfully",
      });
    },
    onError: (error: Error) => {
      setDeletingTaskId(null);
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const executeWorkflowMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", `/api/workflows/${workflowId}/execute`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/workflows", workflowId, "executions"] });
      toast({
        title: "Success",
        description: "Workflow execution started",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const resetTaskForm = () => {
    setTaskFormData({
      name: "",
      type: "command",
      command: "",
      packages: "",
    });
  };

  const handleSubmitTask = (e: React.FormEvent) => {
    e.preventDefault();
    const data: any = {
      name: taskFormData.name,
      type: taskFormData.type,
      position: tasks.length,
    };

    if (taskFormData.type === "command") {
      data.command = taskFormData.command;
    } else if (taskFormData.type === "install_packages") {
      data.packages = taskFormData.packages.split(",").map((p) => p.trim());
    }

    createTaskMutation.mutate(data);
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, { variant: any; icon: any; label: string }> = {
      pending: { variant: "secondary", icon: Clock, label: "Pending" },
      running: { variant: "default", icon: Loader2, label: "Running" },
      completed: { variant: "outline", icon: CheckCircle2, label: "Completed" },
      failed: { variant: "destructive", icon: XCircle, label: "Failed" },
    };

    const config = variants[status] || variants.pending;
    const Icon = config.icon;

    return (
      <Badge variant={config.variant} className="gap-1">
        <Icon className={`h-3 w-3 ${status === "running" ? "animate-spin" : ""}`} />
        {config.label}
      </Badge>
    );
  };

  if (workflowLoading) {
    return (
      <div className="flex flex-col h-screen">
        <TopBar breadcrumbs={[{ label: "Workflows", href: "/workflows" }, { label: "Loading..." }]} />
        <div className="flex-1 overflow-y-auto p-3">
          <Skeleton className="h-8 w-64 mb-4" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  if (!workflow) {
    return (
      <div className="flex flex-col h-screen">
        <TopBar breadcrumbs={[{ label: "Workflows", href: "/workflows" }]} />
        <div className="flex-1 flex items-center justify-center">
          <p className="text-muted-foreground">Workflow not found</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen">
      <TopBar
        breadcrumbs={[{ label: "Workflows", href: "/workflows" }, { label: workflow.name }]}
      />

      <div className="flex-1 overflow-y-auto p-3">
        <div className="max-w-7xl mx-auto space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <h1 className="text-lg font-semibold truncate" data-testid="text-workflow-name">
                {workflow.name}
              </h1>
              {workflow.description && (
                <p className="text-xs text-muted-foreground mt-0.5">{workflow.description}</p>
              )}
              <div className="flex items-center gap-2 mt-2">
                <Badge variant="outline">{workflow.mode}</Badge>
                {!workflow.isActive && <Badge variant="secondary">Inactive</Badge>}
              </div>
            </div>
            <Button
              onClick={() => executeWorkflowMutation.mutate()}
              disabled={!workflow.isActive || executeWorkflowMutation.isPending}
              className="gap-1.5"
              size="sm"
              data-testid="button-execute-workflow"
            >
              {executeWorkflowMutation.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
              Execute
            </Button>
          </div>

          <Tabs defaultValue="tasks" className="w-full">
            <TabsList>
              <TabsTrigger value="tasks" data-testid="tab-tasks">
                Tasks ({tasks.length})
              </TabsTrigger>
              <TabsTrigger value="executions" data-testid="tab-executions">
                Executions ({executions.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="tasks" className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">
                  Tasks will be executed in {workflow.mode} mode
                </p>
                <Button
                  size="sm"
                  onClick={() => setCreateTaskDialogOpen(true)}
                  className="gap-1.5"
                  data-testid="button-add-task"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Task
                </Button>
              </div>

              {tasksLoading ? (
                <div className="space-y-2">
                  {[1, 2, 3].map((i) => (
                    <Card key={i} className="p-3">
                      <Skeleton className="h-5 w-full" />
                    </Card>
                  ))}
                </div>
              ) : tasks.length === 0 ? (
                <Card className="p-8 text-center">
                  <p className="text-sm text-muted-foreground mb-3">
                    No tasks yet. Add your first task to get started.
                  </p>
                  <Button size="sm" onClick={() => setCreateTaskDialogOpen(true)} data-testid="button-add-first-task">
                    <Plus className="h-3.5 w-3.5 mr-1.5" />
                    Add Task
                  </Button>
                </Card>
              ) : (
                <div className="space-y-2">
                  {tasks.map((task, index) => (
                    <Card
                      key={task.id}
                      className="p-3 flex items-center gap-3"
                      data-testid={`card-task-${task.id}`}
                    >
                      <div className="flex items-center justify-center h-6 w-6 rounded-full bg-primary/10 text-xs font-medium shrink-0">
                        {index + 1}
                      </div>
                      {workflow.mode === "sequential" && index < tasks.length - 1 && (
                        <ArrowRight className="h-3 w-3 text-muted-foreground" />
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <h4 className="font-medium text-sm truncate" data-testid={`text-task-name-${task.id}`}>
                            {task.name}
                          </h4>
                          <Badge variant="secondary" className="text-xs shrink-0">
                            {task.type.replace("_", " ")}
                          </Badge>
                        </div>
                        {task.command && (
                          <p className="text-xs text-muted-foreground font-mono mt-0.5 truncate">
                            {task.command}
                          </p>
                        )}
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => deleteTaskMutation.mutate(task.id)}
                        disabled={deletingTaskId === task.id}
                        data-testid={`button-delete-task-${task.id}`}
                      >
                        {deletingTaskId === task.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="h-3.5 w-3.5" />
                        )}
                      </Button>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="executions" className="space-y-3">
              {executionsLoading ? (
                <div className="space-y-2">
                  {[1, 2, 3].map((i) => (
                    <Card key={i} className="p-3">
                      <Skeleton className="h-5 w-full" />
                    </Card>
                  ))}
                </div>
              ) : executions.length === 0 ? (
                <Card className="p-8 text-center">
                  <Terminal className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground">
                    No executions yet. Run this workflow to see execution history.
                  </p>
                </Card>
              ) : (
                <div className="space-y-2">
                  {executions.map((execution) => (
                    <Card key={execution.id} className="p-3" data-testid={`card-execution-${execution.id}`}>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            {getStatusBadge(execution.status)}
                            <span className="text-xs text-muted-foreground">
                              {execution.startedAt
                                ? format(new Date(execution.startedAt), "MMM d, yyyy HH:mm:ss")
                                : execution.createdAt
                                ? format(new Date(execution.createdAt), "MMM d, yyyy HH:mm:ss")
                                : "N/A"}
                            </span>
                          </div>
                          {execution.error && (
                            <p className="text-xs text-destructive mt-1 font-mono">{execution.error}</p>
                          )}
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>

      <Dialog open={createTaskDialogOpen} onOpenChange={setCreateTaskDialogOpen}>
        <DialogContent data-testid="dialog-create-task">
          <DialogHeader>
            <DialogTitle>Add Task</DialogTitle>
            <DialogDescription>Add a new task to this workflow</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitTask}>
            <div className="space-y-3 py-3">
              <div className="space-y-1.5">
                <Label htmlFor="task-name">Task Name</Label>
                <Input
                  id="task-name"
                  value={taskFormData.name}
                  onChange={(e) => setTaskFormData({ ...taskFormData, name: e.target.value })}
                  placeholder="Run tests"
                  required
                  data-testid="input-task-name"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="task-type">Task Type</Label>
                <Select
                  value={taskFormData.type}
                  onValueChange={(value: any) => setTaskFormData({ ...taskFormData, type: value })}
                >
                  <SelectTrigger data-testid="select-task-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="command">Shell Command</SelectItem>
                    <SelectItem value="install_packages">Install Packages</SelectItem>
                    <SelectItem value="run_workflow">Run Workflow</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {taskFormData.type === "command" && (
                <div className="space-y-1.5">
                  <Label htmlFor="command">Command</Label>
                  <Input
                    id="command"
                    value={taskFormData.command}
                    onChange={(e) => setTaskFormData({ ...taskFormData, command: e.target.value })}
                    placeholder="npm test"
                    required
                    data-testid="input-task-command"
                  />
                </div>
              )}
              {taskFormData.type === "install_packages" && (
                <div className="space-y-1.5">
                  <Label htmlFor="packages">Packages (comma-separated)</Label>
                  <Input
                    id="packages"
                    value={taskFormData.packages}
                    onChange={(e) => setTaskFormData({ ...taskFormData, packages: e.target.value })}
                    placeholder="express, react, typescript"
                    required
                    data-testid="input-task-packages"
                  />
                </div>
              )}
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateTaskDialogOpen(false)}
                data-testid="button-cancel-task"
              >
                Cancel
              </Button>
              <Button type="submit" disabled={createTaskMutation.isPending} data-testid="button-submit-task">
                {createTaskMutation.isPending ? "Adding..." : "Add Task"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
