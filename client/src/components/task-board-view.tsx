import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { PriorityBadge } from "./priority-badge";
import { Calendar, MessageSquare, Paperclip } from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import type { TaskWithDetails } from "@shared/schema";

interface TaskBoardViewProps {
  tasks: TaskWithDetails[];
  onTaskClick?: (taskId: string) => void;
}

const statusColumns = [
  { id: "todo", label: "To Do", color: "text-gray-600" },
  { id: "in_progress", label: "In Progress", color: "text-blue-600" },
  { id: "review", label: "Review", color: "text-purple-600" },
  { id: "done", label: "Done", color: "text-green-600" },
];

export function TaskBoardView({ tasks, onTaskClick }: TaskBoardViewProps) {
  const getUserInitials = (user: any) => {
    if (!user) return "";
    const first = user.firstName?.[0] || "";
    const last = user.lastName?.[0] || "";
    return (first + last) || user.email?.[0]?.toUpperCase() || "";
  };

  const getTasksByStatus = (status: string) => {
    return tasks.filter((task) => task.status === status && !task.parentTaskId);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 p-4">
      {statusColumns.map((column) => {
        const columnTasks = getTasksByStatus(column.id);
        return (
          <div key={column.id} className="flex flex-col gap-3">
            <div className="flex items-center justify-between px-2">
              <h3 className={cn("font-semibold text-sm", column.color)}>
                {column.label}
              </h3>
              <Badge variant="secondary" className="text-xs">
                {columnTasks.length}
              </Badge>
            </div>

            <div className="flex flex-col gap-2">
              {columnTasks.map((task) => (
                <Card
                  key={task.id}
                  className="p-3 hover-elevate cursor-pointer group"
                  onClick={() => onTaskClick?.(task.id)}
                  data-testid={`card-task-${task.id}`}
                >
                  <div className="flex flex-col gap-2">
                    {task.priority && task.priority !== "normal" && (
                      <div
                        className={cn(
                          "h-1 w-full rounded-full",
                          task.priority === "urgent" && "bg-red-500",
                          task.priority === "high" && "bg-orange-500",
                          task.priority === "low" && "bg-gray-400"
                        )}
                      />
                    )}

                    <div className="text-sm font-medium">{task.name}</div>

                    {task.description && (
                      <p className="text-xs text-muted-foreground line-clamp-2">
                        {task.description}
                      </p>
                    )}

                    {task.tags && task.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {task.tags.map((tagData: any) => (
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

                    <div className="flex items-center justify-between mt-1">
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        {task.dueDate && (
                          <div className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            <span>{format(new Date(task.dueDate), "MMM d")}</span>
                          </div>
                        )}
                        {task.comments && task.comments.length > 0 && (
                          <div className="flex items-center gap-1">
                            <MessageSquare className="h-3 w-3" />
                            <span>{task.comments.length}</span>
                          </div>
                        )}
                      </div>

                      {task.assignee && (
                        <Avatar className="h-6 w-6">
                          <AvatarImage src={task.assignee.profileImageUrl || ""} />
                          <AvatarFallback className="text-xs">
                            {getUserInitials(task.assignee)}
                          </AvatarFallback>
                        </Avatar>
                      )}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
