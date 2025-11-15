import { useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PriorityBadge } from "./priority-badge";
import { StatusBadge } from "./status-badge";
import { ChevronRight, ChevronDown, MoreHorizontal, Calendar, MessageSquare, Clock } from "lucide-react";
import { cn, formatDuration } from "@/lib/utils";
import { format } from "date-fns";
import type { TaskWithDetails } from "@shared/schema";

interface TaskRowProps {
  task: TaskWithDetails;
  isSubtask?: boolean;
  onTaskClick?: (taskId: string) => void;
  onToggleComplete?: (taskId: string, done: boolean) => void;
}

export function TaskRow({ task, isSubtask = false, onTaskClick, onToggleComplete }: TaskRowProps) {
  const [expanded, setExpanded] = useState(false);
  const hasSubtasks = task.subtasks && task.subtasks.length > 0;
  const isDone = task.status === "done";

  const getUserInitials = (user: any) => {
    if (!user) return "";
    const first = user.firstName?.[0] || "";
    const last = user.lastName?.[0] || "";
    return (first + last) || user.email?.[0]?.toUpperCase() || "";
  };

  return (
    <>
      <div
        className={cn(
          "group flex items-center gap-2.5 px-3 py-2.5 border-b border-border hover-elevate rounded-none",
          isSubtask && "pl-10 bg-muted/30"
        )}
      >
        <div className="flex items-center gap-2 flex-1 min-w-0">
          {hasSubtasks && (
            <Button
              size="icon"
              variant="ghost"
              onClick={() => setExpanded(!expanded)}
              data-testid={`button-expand-task-${task.id}`}
            >
              {expanded ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
            </Button>
          )}

          <Checkbox
            checked={isDone}
            onCheckedChange={(checked) => onToggleComplete?.(task.id, !!checked)}
            className="shrink-0"
            data-testid={`checkbox-task-${task.id}`}
          />

          <button
            onClick={() => onTaskClick?.(task.id)}
            className="flex-1 text-left text-sm hover:text-primary transition-colors truncate"
            data-testid={`button-task-name-${task.id}`}
          >
            <span className={cn(isDone && "line-through text-muted-foreground")}>
              {task.name}
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {task.tags && task.tags.length > 0 && (
            <div className="flex gap-1">
              {task.tags.slice(0, 2).map((tagData: any) => (
                <Badge
                  key={tagData.tagId}
                  variant="secondary"
                  className="text-xs"
                  style={{
                    backgroundColor: tagData.color ? `${tagData.color}20` : undefined,
                    color: tagData.color || undefined,
                  }}
                >
                  {tagData.name}
                </Badge>
              ))}
            </div>
          )}

          {(task.timeEstimate || task.timeSpent) && (
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Clock className="h-3.5 w-3.5" />
              <span>
                {task.timeSpent ? `${Math.floor((task.timeSpent || 0) / 60)}h` : ""}
                {task.timeSpent && task.timeEstimate && "/"}
                {task.timeEstimate ? `${Math.floor(task.timeEstimate / 60)}h` : ""}
              </span>
            </div>
          )}

          {task.dueDate && (
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Calendar className="h-3.5 w-3.5" />
              <span>{format(new Date(task.dueDate), "MMM d")}</span>
            </div>
          )}

          {task.priority && task.priority !== "normal" && (
            <PriorityBadge priority={task.priority} showLabel={false} />
          )}

          <StatusBadge status={task.status} />

          {task.assignee && (
            <Avatar className="h-6 w-6" data-testid={`avatar-assignee-${task.id}`}>
              <AvatarImage src={task.assignee.profileImageUrl || ""} />
              <AvatarFallback className="text-xs">
                {getUserInitials(task.assignee)}
              </AvatarFallback>
            </Avatar>
          )}

          {task.comments && task.comments.length > 0 && (
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <MessageSquare className="h-3.5 w-3.5" />
              <span>{task.comments.length}</span>
            </div>
          )}

          <Button
            size="icon"
            variant="ghost"
            className="opacity-0 group-hover:opacity-100"
            data-testid={`button-task-menu-${task.id}`}
          >
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {expanded && hasSubtasks && (
        <div>
          {task.subtasks?.map((subtask) => (
            <TaskRow
              key={subtask.id}
              task={subtask as TaskWithDetails}
              isSubtask
              onTaskClick={onTaskClick}
              onToggleComplete={onToggleComplete}
            />
          ))}
        </div>
      )}
    </>
  );
}
