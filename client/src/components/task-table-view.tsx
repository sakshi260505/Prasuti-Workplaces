import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Calendar, Flag, User, Clock, Plus } from "lucide-react";
import { StatusBadge } from "@/components/status-badge";
import { PriorityBadge } from "@/components/priority-badge";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { TaskWithDetails } from "@shared/schema";
import { format } from "date-fns";

interface TaskTableViewProps {
  tasks: TaskWithDetails[];
  onTaskClick: (taskId: string) => void;
}

export function TaskTableView({ tasks, onTaskClick }: TaskTableViewProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const toggleTaskMutation = useMutation({
    mutationFn: async ({ taskId, done }: { taskId: string; done: boolean }) => {
      return await apiRequest("PATCH", `/api/tasks/${taskId}`, {
        status: done ? "done" : "todo",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/lists"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateTaskMutation = useMutation({
    mutationFn: async ({ taskId, data }: { taskId: string; data: any }) => {
      return await apiRequest("PATCH", `/api/tasks/${taskId}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/lists"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleToggleComplete = (taskId: string, done: boolean) => {
    toggleTaskMutation.mutate({ taskId, done });
  };

  const handleStatusChange = (taskId: string, status: string) => {
    updateTaskMutation.mutate({ taskId, data: { status } });
  };

  const handlePriorityChange = (taskId: string, priority: string) => {
    updateTaskMutation.mutate({ taskId, data: { priority } });
  };

  const getUserInitials = (task: TaskWithDetails) => {
    const user = task.assignee || task.creator;
    if (!user) return "?";
    const first = user.firstName?.[0] || "";
    const last = user.lastName?.[0] || "";
    return (first + last) || user.email?.[0]?.toUpperCase() || "?";
  };

  if (tasks.length === 0) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <p className="text-muted-foreground">No tasks to display</p>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b border-border bg-muted/30">
            <th className="text-left p-3 text-xs font-semibold text-muted-foreground uppercase w-10">
              <Checkbox data-testid="checkbox-select-all" />
            </th>
            <th className="text-left p-3 text-xs font-semibold text-muted-foreground uppercase min-w-[300px]">
              Task Name
            </th>
            <th className="text-left p-3 text-xs font-semibold text-muted-foreground uppercase w-[140px]">
              Status
            </th>
            <th className="text-left p-3 text-xs font-semibold text-muted-foreground uppercase w-[140px]">
              Priority
            </th>
            <th className="text-left p-3 text-xs font-semibold text-muted-foreground uppercase w-[120px]">
              Assignee
            </th>
            <th className="text-left p-3 text-xs font-semibold text-muted-foreground uppercase w-[140px]">
              Due Date
            </th>
            <th className="text-left p-3 text-xs font-semibold text-muted-foreground uppercase w-[100px]">
              Time
            </th>
          </tr>
        </thead>
        <tbody>
          {tasks.map((task) => (
            <tr
              key={task.id}
              className="border-b border-border hover-elevate cursor-pointer"
              onClick={() => onTaskClick(task.id)}
              data-testid={`row-task-${task.id}`}
            >
              <td className="p-3" onClick={(e) => e.stopPropagation()}>
                <Checkbox
                  checked={task.status === "done"}
                  onCheckedChange={(checked) =>
                    handleToggleComplete(task.id, !!checked)
                  }
                  data-testid={`checkbox-task-${task.id}`}
                />
              </td>
              <td className="p-3">
                <div className="flex flex-col gap-1">
                  <div className="font-medium text-sm">{task.name}</div>
                  {task.description && (
                    <div className="text-xs text-muted-foreground line-clamp-1">
                      {task.description}
                    </div>
                  )}
                  {task.subtasks && task.subtasks.length > 0 && (
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <span>
                        {task.subtasks.filter((st) => st.status === "done").length}/
                        {task.subtasks.length} subtasks
                      </span>
                    </div>
                  )}
                </div>
              </td>
              <td className="p-3">
                <div onClick={(e) => e.stopPropagation()}>
                  <Select
                    value={task.status}
                    onValueChange={(value) => handleStatusChange(task.id, value)}
                  >
                    <SelectTrigger className="h-8 w-full" data-testid={`select-status-${task.id}`}>
                      <SelectValue>
                        <StatusBadge status={task.status} />
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="todo">
                        <StatusBadge status="todo" />
                      </SelectItem>
                      <SelectItem value="in_progress">
                        <StatusBadge status="in_progress" />
                      </SelectItem>
                      <SelectItem value="review">
                        <StatusBadge status="review" />
                      </SelectItem>
                      <SelectItem value="done">
                        <StatusBadge status="done" />
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </td>
              <td className="p-3">
                <div onClick={(e) => e.stopPropagation()}>
                  <Select
                    value={task.priority || "normal"}
                    onValueChange={(value) => handlePriorityChange(task.id, value)}
                  >
                    <SelectTrigger className="h-8 w-full" data-testid={`select-priority-${task.id}`}>
                      <SelectValue>
                        <PriorityBadge priority={task.priority || "normal"} />
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">
                        <PriorityBadge priority="low" />
                      </SelectItem>
                      <SelectItem value="normal">
                        <PriorityBadge priority="normal" />
                      </SelectItem>
                      <SelectItem value="high">
                        <PriorityBadge priority="high" />
                      </SelectItem>
                      <SelectItem value="urgent">
                        <PriorityBadge priority="urgent" />
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </td>
              <td className="p-3">
                {task.assignee ? (
                  <div className="flex items-center gap-2">
                    <Avatar className="h-6 w-6">
                      <AvatarImage src={task.assignee.profileImageUrl || ""} />
                      <AvatarFallback className="text-xs">
                        {getUserInitials(task)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-sm truncate">
                      {task.assignee.firstName || task.assignee.email}
                    </span>
                  </div>
                ) : (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 text-muted-foreground"
                    onClick={(e) => {
                      e.stopPropagation();
                      // TODO: Open assignee picker
                    }}
                    data-testid={`button-add-assignee-${task.id}`}
                  >
                    <User className="h-3 w-3 mr-1" />
                    Assign
                  </Button>
                )}
              </td>
              <td className="p-3">
                {task.dueDate ? (
                  <div className="flex items-center gap-1.5 text-sm">
                    <Calendar className="h-3 w-3 text-muted-foreground" />
                    {format(new Date(task.dueDate), "MMM d")}
                  </div>
                ) : (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 text-muted-foreground"
                    onClick={(e) => {
                      e.stopPropagation();
                      // TODO: Open date picker
                    }}
                    data-testid={`button-add-due-date-${task.id}`}
                  >
                    <Calendar className="h-3 w-3 mr-1" />
                    Add
                  </Button>
                )}
              </td>
              <td className="p-3">
                {task.timeSpent ? (
                  <div className="flex items-center gap-1.5 text-sm">
                    <Clock className="h-3 w-3 text-muted-foreground" />
                    {Math.floor(task.timeSpent / 60)}h {task.timeSpent % 60}m
                  </div>
                ) : (
                  <span className="text-sm text-muted-foreground">-</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
