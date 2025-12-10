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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Target, Calendar, TrendingUp, CheckCircle2, Clock, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { format } from "date-fns";
import type { GoalWithDetails } from "@shared/schema";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function Goals() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<GoalWithDetails | null>(null);
  const [deleteGoalId, setDeleteGoalId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    targetValue: "",
    unit: "tasks",
    dueDate: "",
    status: "active" as "active" | "completed" | "archived",
  });

  const { data: workspace } = useQuery<{ id: string; name: string }>({
    queryKey: ["/api/workspaces/current"],
  });

  const { data: goals = [], isLoading } = useQuery<GoalWithDetails[]>({
    queryKey: ["/api/workspaces", workspace?.id, "goals"],
    enabled: !!workspace?.id,
  });

  const createGoalMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      if (!workspace?.id) throw new Error("No workspace found");
      const parsedTargetValue = parseInt(data.targetValue, 10);
      if (isNaN(parsedTargetValue) || parsedTargetValue <= 0) throw new Error("Target value must be a valid positive number");
      return await apiRequest("POST", "/api/goals", {
        ...data,
        workspaceId: workspace.id,
        targetValue: parsedTargetValue,
        dueDate: data.dueDate && data.dueDate.trim() !== "" ? data.dueDate : undefined,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/workspaces", workspace?.id, "goals"] });
      setCreateDialogOpen(false);
      resetForm();
      toast({
        title: "Success",
        description: "Goal created successfully",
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

  const updateGoalMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: typeof formData }) => {
      let parsedTargetValue: number | undefined = undefined;
      if (data.targetValue) {
        parsedTargetValue = parseInt(data.targetValue, 10);
        if (isNaN(parsedTargetValue) || parsedTargetValue <= 0) {
          throw new Error("Target value must be a valid positive number");
        }
      }
      return await apiRequest("PATCH", `/api/goals/${id}`, {
        ...data,
        targetValue: parsedTargetValue,
        dueDate: data.dueDate && data.dueDate.trim() !== "" ? data.dueDate : null,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/workspaces", workspace?.id, "goals"] });
      setEditingGoal(null);
      resetForm();
      toast({
        title: "Success",
        description: "Goal updated successfully",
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

  const deleteGoalMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/goals/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/workspaces", workspace?.id, "goals"] });
      toast({
        title: "Success",
        description: "Goal deleted successfully",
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

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      targetValue: "",
      unit: "tasks",
      dueDate: "",
      status: "active",
    });
  };

  const handleCreateOrUpdate = () => {
    if (!formData.name || !formData.targetValue) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    if (editingGoal) {
      updateGoalMutation.mutate({
        id: editingGoal.id,
        data: formData,
      });
    } else {
      createGoalMutation.mutate(formData);
    }
  };

  const handleEdit = (goal: GoalWithDetails) => {
    setEditingGoal(goal);
    let formattedDueDate = "";
    if (goal.dueDate) {
      try {
        formattedDueDate = format(new Date(goal.dueDate), "yyyy-MM-dd");
      } catch {
        formattedDueDate = "";
      }
    }
    setFormData({
      name: goal.name,
      description: goal.description || "",
      targetValue: goal.targetValue.toString(),
      unit: goal.unit || "tasks",
      dueDate: formattedDueDate,
      status: (goal.status as "active" | "completed" | "archived") || "active",
    });
  };

  const handleDelete = (id: string) => {
    setDeleteGoalId(id);
  };

  const confirmDelete = () => {
    if (deleteGoalId) {
      deleteGoalMutation.mutate(deleteGoalId, {
        onSettled: () => setDeleteGoalId(null),
      });
    }
  };

  const getProgress = (goal: GoalWithDetails) => {
    const current = goal.currentValue || 0;
    if (!goal.targetValue || goal.targetValue === 0) return 0;
    return Math.min(100, Math.round((current / goal.targetValue) * 100));
  };

  const activeGoals = goals.filter((g) => g.status === "active");
  const completedGoals = goals.filter((g) => g.status === "completed");
  const archivedGoals = goals.filter((g) => g.status === "archived");

  return (
    <div className="flex flex-col h-full">
      <TopBar breadcrumbs={[{ label: "Goals" }]} />

      <div className="flex-1 overflow-y-auto p-2">
        <div className="max-w-7xl mx-auto space-y-2">
          <div className="flex items-center justify-between px-1">
            <div>
              <h1 className="text-base font-semibold">Goals</h1>
              <p className="text-xs text-muted-foreground">
                Track progress towards your objectives
              </p>
            </div>
            <Button
              size="sm"
              onClick={() => setCreateDialogOpen(true)}
              data-testid="button-create-goal"
            >
              <Plus className="h-3.5 w-3.5 mr-1.5" />
              New Goal
            </Button>
          </div>

          {isLoading ? (
            <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-3">
              {[...Array(3)].map((_, i) => (
                <Card key={i} className="p-3">
                  <Skeleton className="h-4 w-3/4 mb-2" />
                  <Skeleton className="h-2 w-full mb-2" />
                  <Skeleton className="h-8 w-full" />
                </Card>
              ))}
            </div>
          ) : goals.length === 0 ? (
            <EmptyState
              icon={Target}
              title="No goals yet"
              description="Create your first goal to start tracking progress"
              actionLabel="Create Goal"
              onAction={() => setCreateDialogOpen(true)}
            />
          ) : (
            <div className="space-y-2">
              {activeGoals.length > 0 && (
                <div>
                  <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide px-1 mb-1.5">
                    Active — {activeGoals.length}
                  </h2>
                  <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-3">
                    {activeGoals.map((goal) => (
                      <Card key={goal.id} className="p-3 hover-elevate" data-testid={`card-goal-${goal.id}`}>
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1 min-w-0">
                              <h3 className="text-sm font-semibold truncate">{goal.name}</h3>
                              {goal.description && (
                                <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                                  {goal.description}
                                </p>
                              )}
                            </div>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="shrink-0"
                              onClick={() => handleDelete(goal.id)}
                              data-testid={`button-delete-goal-${goal.id}`}
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>

                          <div className="space-y-1">
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="text-muted-foreground" data-testid={`text-goal-progress-${goal.id}`}>
                                {goal.currentValue} / {goal.targetValue} {goal.unit}
                              </span>
                              <span className="font-medium" data-testid={`text-goal-percent-${goal.id}`}>{getProgress(goal)}%</span>
                            </div>
                            <Progress value={getProgress(goal)} className="h-1.5" data-testid={`progress-goal-${goal.id}`} />
                          </div>

                          <div className="flex items-center gap-1.5 flex-wrap">
                            {goal.dueDate && (
                              <Badge variant="outline" className="text-xs gap-1" data-testid={`badge-goal-due-${goal.id}`}>
                                <Calendar className="h-2.5 w-2.5" />
                                {format(new Date(goal.dueDate), "MMM d, yyyy")}
                              </Badge>
                            )}
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleEdit(goal)}
                              data-testid={`button-edit-goal-${goal.id}`}
                            >
                              Edit
                            </Button>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              {completedGoals.length > 0 && (
                <div className="mt-3">
                  <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide px-1 mb-1.5">
                    Completed — {completedGoals.length}
                  </h2>
                  <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-3">
                    {completedGoals.map((goal) => (
                      <Card key={goal.id} className="p-3 hover-elevate opacity-80" data-testid={`card-goal-${goal.id}`}>
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5">
                                <CheckCircle2 className="h-3.5 w-3.5 text-green-500 shrink-0" />
                                <h3 className="text-sm font-semibold truncate">{goal.name}</h3>
                              </div>
                            </div>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="shrink-0"
                              onClick={() => handleDelete(goal.id)}
                              data-testid={`button-delete-goal-${goal.id}`}
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                          <div className="text-xs text-muted-foreground" data-testid={`text-completed-goal-progress-${goal.id}`}>
                            {goal.currentValue} / {goal.targetValue} {goal.unit}
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              {archivedGoals.length > 0 && (
                <div className="mt-3">
                  <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide px-1 mb-1.5">
                    Archived — {archivedGoals.length}
                  </h2>
                  <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-3">
                    {archivedGoals.map((goal) => (
                      <Card key={goal.id} className="p-3 hover-elevate opacity-60" data-testid={`card-goal-${goal.id}`}>
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5">
                                <Clock className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                                <h3 className="text-sm font-semibold truncate">{goal.name}</h3>
                              </div>
                            </div>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="shrink-0"
                              onClick={() => handleDelete(goal.id)}
                              data-testid={`button-delete-goal-${goal.id}`}
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                          <div className="text-xs text-muted-foreground" data-testid={`text-archived-goal-progress-${goal.id}`}>
                            {goal.currentValue} / {goal.targetValue} {goal.unit}
                          </div>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleEdit(goal)}
                            data-testid={`button-edit-goal-${goal.id}`}
                          >
                            Edit
                          </Button>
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

      <Dialog open={createDialogOpen || !!editingGoal} onOpenChange={(open) => {
        if (!open) {
          setCreateDialogOpen(false);
          setEditingGoal(null);
          resetForm();
        }
      }}>
        <DialogContent data-testid="dialog-create-goal">
          <DialogHeader>
            <DialogTitle>{editingGoal ? "Edit Goal" : "Create New Goal"}</DialogTitle>
            <DialogDescription>
              Set a target and track progress towards achieving it
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="name" className="text-xs">Goal Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Complete Q1 Sprint"
                className="h-8 text-sm"
                data-testid="input-goal-name"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="description" className="text-xs">Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Describe the goal..."
                className="text-sm resize-none"
                rows={2}
                data-testid="input-goal-description"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1.5">
                <Label htmlFor="targetValue" className="text-xs">Target Value *</Label>
                <Input
                  id="targetValue"
                  type="number"
                  value={formData.targetValue}
                  onChange={(e) => setFormData({ ...formData, targetValue: e.target.value })}
                  placeholder="100"
                  className="h-8 text-sm"
                  data-testid="input-goal-target"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="unit" className="text-xs">Unit</Label>
                <Select
                  value={formData.unit}
                  onValueChange={(value) => setFormData({ ...formData, unit: value })}
                >
                  <SelectTrigger className="h-8 text-sm" data-testid="select-goal-unit">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="tasks">Tasks</SelectItem>
                    <SelectItem value="points">Points</SelectItem>
                    <SelectItem value="hours">Hours</SelectItem>
                    <SelectItem value="revenue">Revenue</SelectItem>
                    <SelectItem value="users">Users</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dueDate" className="text-xs">Due Date</Label>
              <Input
                id="dueDate"
                type="date"
                value={formData.dueDate}
                onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                className="h-8 text-sm"
                data-testid="input-goal-due-date"
              />
            </div>
            {editingGoal && (
              <div className="space-y-1.5">
                <Label htmlFor="status" className="text-xs">Status</Label>
                <Select
                  value={formData.status}
                  onValueChange={(value: "active" | "completed" | "archived") => setFormData({ ...formData, status: value })}
                >
                  <SelectTrigger className="h-8 text-sm" data-testid="select-goal-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="archived">Archived</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setCreateDialogOpen(false);
                setEditingGoal(null);
                resetForm();
              }}
              data-testid="button-cancel-goal"
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleCreateOrUpdate}
              disabled={createGoalMutation.isPending || updateGoalMutation.isPending}
              data-testid="button-save-goal"
            >
              {createGoalMutation.isPending || updateGoalMutation.isPending ? "Saving..." : editingGoal ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteGoalId} onOpenChange={(open) => !open && setDeleteGoalId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Goal</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this goal? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete">Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={confirmDelete}
              disabled={deleteGoalMutation.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="button-confirm-delete"
            >
              {deleteGoalMutation.isPending ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
