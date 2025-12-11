import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ChevronRight, Plus, Trash2, Loader2 } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import type { Task } from "@shared/schema";

interface SubtasksSectionProps {
  taskId: string;
  listId: string;
  workspaceId?: string;
}

export function SubtasksSection({ taskId, listId, workspaceId }: SubtasksSectionProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [newSubtaskName, setNewSubtaskName] = useState("");
  const [isOpen, setIsOpen] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const { data: subtasks = [], isLoading } = useQuery<Task[]>({
    queryKey: ["/api/tasks", taskId, "subtasks"],
    enabled: !!taskId,
  });

  const createSubtaskMutation = useMutation({
    mutationFn: async (name: string) => {
      return await apiRequest("POST", "/api/tasks", {
        name,
        listId,
        parentTaskId: taskId,
        status: "todo",
        workspaceId,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks", taskId, "subtasks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/tasks", taskId] });
      setNewSubtaskName("");
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateSubtaskMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      return await apiRequest("PATCH", `/api/tasks/${id}`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks", taskId, "subtasks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/tasks", taskId] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteSubtaskMutation = useMutation({
    mutationFn: async (subtaskId: string) => {
      setDeletingId(subtaskId);
      return await apiRequest("DELETE", `/api/tasks/${subtaskId}`);
    },
    onSuccess: () => {
      setDeletingId(null);
      queryClient.invalidateQueries({ queryKey: ["/api/tasks", taskId, "subtasks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/tasks", taskId] });
    },
    onError: (error: Error) => {
      setDeletingId(null);
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleAddSubtask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubtaskName.trim() || createSubtaskMutation.isPending) return;
    createSubtaskMutation.mutate(newSubtaskName.trim());
  };

  const completedCount = subtasks.filter(s => s.status === "done").length;
  const progress = subtasks.length > 0 ? (completedCount / subtasks.length) * 100 : 0;

  const getStatusColor = (status: string) => {
    switch (status) {
      case "done": return "bg-green-500";
      case "in_progress": return "bg-blue-500";
      case "review": return "bg-purple-500";
      default: return "bg-gray-400";
    }
  };

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen} className="space-y-2">
      <CollapsibleTrigger asChild>
        <Button variant="ghost" className="w-full justify-start gap-2 p-0 h-auto hover:bg-transparent">
          <ChevronRight className={cn("h-4 w-4 transition-transform", isOpen && "rotate-90")} />
          <span className="text-xs font-medium">Subtasks</span>
          <Badge variant="secondary" className="ml-auto">
            {completedCount}/{subtasks.length}
          </Badge>
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent className="space-y-2">
        {subtasks.length > 0 && (
          <Progress value={progress} className="h-1.5" />
        )}

        {isLoading ? (
          <div className="flex items-center justify-center py-4">
            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="space-y-1">
            {subtasks.map((subtask) => (
              <div
                key={subtask.id}
                className="flex items-center gap-2 p-2 rounded hover-elevate group"
                data-testid={`subtask-${subtask.id}`}
              >
                <Checkbox
                  checked={subtask.status === "done"}
                  onCheckedChange={(checked) =>
                    updateSubtaskMutation.mutate({
                      id: subtask.id,
                      status: checked ? "done" : "todo",
                    })
                  }
                  data-testid={`checkbox-subtask-${subtask.id}`}
                />
                <span className={cn(
                  "flex-1 text-sm truncate",
                  subtask.status === "done" && "line-through text-muted-foreground"
                )}>
                  {subtask.name}
                </span>
                <div className={cn("h-2 w-2 rounded-full", getStatusColor(subtask.status))} />
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={() => deleteSubtaskMutation.mutate(subtask.id)}
                  disabled={deletingId === subtask.id}
                  data-testid={`button-delete-subtask-${subtask.id}`}
                >
                  {deletingId === subtask.id ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Trash2 className="h-3 w-3" />
                  )}
                </Button>
              </div>
            ))}
          </div>
        )}

        <form onSubmit={handleAddSubtask} className="flex gap-2">
          <Input
            placeholder="Add a subtask..."
            value={newSubtaskName}
            onChange={(e) => setNewSubtaskName(e.target.value)}
            className="h-8 text-sm"
            data-testid="input-new-subtask"
          />
          <Button
            type="submit"
            size="sm"
            className="h-8"
            disabled={!newSubtaskName.trim() || createSubtaskMutation.isPending}
            data-testid="button-add-subtask"
          >
            {createSubtaskMutation.isPending ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <Plus className="h-3 w-3" />
            )}
          </Button>
        </form>
      </CollapsibleContent>
    </Collapsible>
  );
}
