import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { TopBar } from "@/components/top-bar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import { EmptyState } from "@/components/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Play, Settings, Clock, CheckCircle2, XCircle, Loader2, Zap } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Link } from "wouter";
import type { Workflow, WorkflowExecution } from "@shared/schema";

export default function Workflows() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [executingWorkflowId, setExecutingWorkflowId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    mode: "sequential" as "sequential" | "parallel",
  });

  const { data: workspace } = useQuery<{ id: string; name: string }>({
    queryKey: ["/api/workspaces/current"],
  });

  const { data: workflows = [], isLoading } = useQuery<Workflow[]>({
    queryKey: ["/api/workspaces", workspace?.id, "workflows"],
    enabled: !!workspace?.id,
  });

  const createWorkflowMutation = useMutation({
    mutationFn: async (data: any) => {
      if (!workspace?.id) throw new Error("No workspace found");
      return await apiRequest("POST", "/api/workflows", {
        ...data,
        workspaceId: workspace.id,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/workspaces", workspace?.id, "workflows"] });
      setCreateDialogOpen(false);
      resetForm();
      toast({
        title: "Success",
        description: "Workflow created successfully",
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

  const executeWorkflowMutation = useMutation({
    mutationFn: async (workflowId: string) => {
      setExecutingWorkflowId(workflowId);
      return await apiRequest("POST", `/api/workflows/${workflowId}/execute`, {});
    },
    onSuccess: () => {
      setExecutingWorkflowId(null);
      queryClient.invalidateQueries({ queryKey: ["/api/workspaces", workspace?.id, "workflows"] });
      toast({
        title: "Success",
        description: "Workflow execution started",
      });
    },
    onError: (error: Error) => {
      setExecutingWorkflowId(null);
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      mode: "sequential",
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createWorkflowMutation.mutate(formData);
  };

  const handleExecute = (workflowId: string) => {
    executeWorkflowMutation.mutate(workflowId);
  };

  const getStatusIcon = (status?: string) => {
    switch (status) {
      case "running":
        return <Loader2 className="h-4 w-4 animate-spin text-blue-500" />;
      case "completed":
        return <CheckCircle2 className="h-4 w-4 text-green-500" />;
      case "failed":
        return <XCircle className="h-4 w-4 text-red-500" />;
      default:
        return <Clock className="h-4 w-4 text-muted-foreground" />;
    }
  };

  return (
    <div className="flex flex-col h-screen">
      <TopBar breadcrumbs={[{ label: "Workflows" }]} />

      <div className="flex-1 overflow-y-auto p-3">
        <div className="max-w-7xl mx-auto space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-lg font-semibold">Workflows</h1>
              <p className="text-xs text-muted-foreground">
                Automate tasks with sequential or parallel execution
              </p>
            </div>
            <Button
              onClick={() => setCreateDialogOpen(true)}
              className="gap-1.5"
              size="sm"
              data-testid="button-create-workflow"
            >
              <Plus className="h-3.5 w-3.5" />
              Create Workflow
            </Button>
          </div>

          {isLoading ? (
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <Card key={i} className="p-3">
                  <Skeleton className="h-5 w-full mb-2" />
                  <Skeleton className="h-3 w-3/4 mb-3" />
                  <Skeleton className="h-8 w-full" />
                </Card>
              ))}
            </div>
          ) : workflows.length === 0 ? (
            <EmptyState
              icon={Zap}
              title="No workflows yet"
              description="Create your first workflow to automate tasks"
              actionLabel="Create Workflow"
              onAction={() => setCreateDialogOpen(true)}
            />
          ) : (
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {workflows.map((workflow) => (
                <Card key={workflow.id} className="p-3 hover-elevate" data-testid={`card-workflow-${workflow.id}`}>
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <Link href={`/workflows/${workflow.id}`}>
                          <h3 className="font-medium truncate hover:underline cursor-pointer" data-testid={`text-workflow-name-${workflow.id}`}>
                            {workflow.name}
                          </h3>
                        </Link>
                        {workflow.description && (
                          <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                            {workflow.description}
                          </p>
                        )}
                      </div>
                      <Badge variant="outline" className="shrink-0">
                        {workflow.mode}
                      </Badge>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        onClick={() => handleExecute(workflow.id)}
                        disabled={!workflow.isActive || executingWorkflowId === workflow.id}
                        className="gap-1"
                        data-testid={`button-execute-${workflow.id}`}
                      >
                        {executingWorkflowId === workflow.id ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Play className="h-3 w-3" />
                        )}
                        Execute
                      </Button>
                      <Link href={`/workflows/${workflow.id}`}>
                        <Button size="sm" variant="outline" className="gap-1" data-testid={`button-view-${workflow.id}`}>
                          <Settings className="h-3 w-3" />
                          Manage
                        </Button>
                      </Link>
                    </div>

                    {!workflow.isActive && (
                      <Badge variant="secondary" className="text-xs">
                        Inactive
                      </Badge>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>

      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent data-testid="dialog-create-workflow">
          <DialogHeader>
            <DialogTitle>Create Workflow</DialogTitle>
            <DialogDescription>
              Create a new automated workflow to execute tasks
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="space-y-3 py-3">
              <div className="space-y-1.5">
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Deploy to production"
                  required
                  data-testid="input-workflow-name"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Describe what this workflow does..."
                  rows={3}
                  data-testid="input-workflow-description"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mode">Execution Mode</Label>
                <Select
                  value={formData.mode}
                  onValueChange={(value: "sequential" | "parallel") =>
                    setFormData({ ...formData, mode: value })
                  }
                >
                  <SelectTrigger data-testid="select-workflow-mode">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="sequential">Sequential</SelectItem>
                    <SelectItem value="parallel">Parallel</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Sequential runs tasks one after another, parallel runs them simultaneously
                </p>
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateDialogOpen(false)}
                data-testid="button-cancel-workflow"
              >
                Cancel
              </Button>
              <Button type="submit" disabled={createWorkflowMutation.isPending} data-testid="button-submit-workflow">
                {createWorkflowMutation.isPending ? "Creating..." : "Create Workflow"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
