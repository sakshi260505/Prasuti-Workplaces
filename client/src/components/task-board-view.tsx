import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Calendar, MessageSquare } from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import type { TaskWithDetails } from "@shared/schema";
import {
  DndContext,
  DragOverlay,
  closestCorners,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

interface TaskBoardViewProps {
  tasks: TaskWithDetails[];
  onTaskClick?: (taskId: string) => void;
  onTaskStatusChange?: (taskId: string, newStatus: string) => void;
}

const statusColumns = [
  { id: "todo", label: "To Do", color: "text-gray-600" },
  { id: "in_progress", label: "In Progress", color: "text-blue-600" },
  { id: "review", label: "Review", color: "text-purple-600" },
  { id: "done", label: "Done", color: "text-green-600" },
];

function SortableTaskCard({
  task,
  onTaskClick,
}: {
  task: TaskWithDetails;
  onTaskClick?: (taskId: string) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const getUserInitials = (user: any) => {
    if (!user) return "";
    const first = user.firstName?.[0] || "";
    const last = user.lastName?.[0] || "";
    return (first + last) || user.email?.[0]?.toUpperCase() || "";
  };

  return (
    <Card
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className="p-3 hover-elevate cursor-grab active:cursor-grabbing group touch-none"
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
  );
}

function TaskCardOverlay({ task }: { task: TaskWithDetails }) {
  const getUserInitials = (user: any) => {
    if (!user) return "";
    const first = user.firstName?.[0] || "";
    const last = user.lastName?.[0] || "";
    return (first + last) || user.email?.[0]?.toUpperCase() || "";
  };

  return (
    <Card className="p-3 shadow-lg cursor-grabbing opacity-90">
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

        <div className="flex items-center justify-between mt-1">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            {task.dueDate && (
              <div className="flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                <span>{format(new Date(task.dueDate), "MMM d")}</span>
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
  );
}

function DroppableColumn({
  column,
  tasks,
  onTaskClick,
}: {
  column: { id: string; label: string; color: string };
  tasks: TaskWithDetails[];
  onTaskClick?: (taskId: string) => void;
}) {
  return (
    <div
      className="flex flex-col gap-3 min-h-[200px]"
      data-testid={`column-${column.id}`}
    >
      <div className="flex items-center justify-between px-2">
        <h3 className={cn("font-semibold text-sm", column.color)}>
          {column.label}
        </h3>
        <Badge variant="secondary" className="text-xs">
          {tasks.length}
        </Badge>
      </div>

      <SortableContext
        items={tasks.map((t) => t.id)}
        strategy={verticalListSortingStrategy}
      >
        <div
          className="flex flex-col gap-2 min-h-[100px] p-1 rounded-md transition-colors"
          data-column-id={column.id}
        >
          {tasks.map((task) => (
            <SortableTaskCard
              key={task.id}
              task={task}
              onTaskClick={onTaskClick}
            />
          ))}
          {tasks.length === 0 && (
            <div className="flex items-center justify-center h-20 border-2 border-dashed border-muted rounded-md text-xs text-muted-foreground">
              Drop tasks here
            </div>
          )}
        </div>
      </SortableContext>
    </div>
  );
}

export function TaskBoardView({
  tasks,
  onTaskClick,
  onTaskStatusChange,
}: TaskBoardViewProps) {
  const [activeTask, setActiveTask] = useState<TaskWithDetails | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor)
  );

  const getTasksByStatus = (status: string) => {
    return tasks.filter((task) => task.status === status && !task.parentTaskId);
  };

  const findColumnByTaskId = (taskId: string): string | null => {
    const task = tasks.find((t) => t.id === taskId);
    return task?.status || null;
  };

  const handleDragStart = (event: DragStartEvent) => {
    const { active } = event;
    const task = tasks.find((t) => t.id === active.id);
    if (task) {
      setActiveTask(task);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveTask(null);

    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    // Check if dropped over a column or another task
    let targetStatus: string | null = null;

    // Check if dropped directly on a column
    const columnElement = document.querySelector(`[data-column-id="${overId}"]`);
    if (columnElement) {
      targetStatus = overId;
    } else {
      // Dropped on another task - find its column
      const overTask = tasks.find((t) => t.id === overId);
      if (overTask) {
        targetStatus = overTask.status;
      }
    }

    // If no target found, check closest column
    if (!targetStatus) {
      const overElement = document.elementFromPoint(
        (event.activatorEvent as PointerEvent)?.clientX || 0,
        (event.activatorEvent as PointerEvent)?.clientY || 0
      );
      const closestColumn = overElement?.closest("[data-column-id]");
      if (closestColumn) {
        targetStatus = closestColumn.getAttribute("data-column-id");
      }
    }

    const currentStatus = findColumnByTaskId(activeId);

    if (targetStatus && currentStatus !== targetStatus && onTaskStatusChange) {
      onTaskStatusChange(activeId, targetStatus);
    }
  };

  const handleDragOver = (event: any) => {
    const { over } = event;
    if (!over) return;

    // Visual feedback could be added here
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragOver={handleDragOver}
    >
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 p-4">
        {statusColumns.map((column) => {
          const columnTasks = getTasksByStatus(column.id);
          return (
            <DroppableColumn
              key={column.id}
              column={column}
              tasks={columnTasks}
              onTaskClick={onTaskClick}
            />
          );
        })}
      </div>

      <DragOverlay>
        {activeTask ? <TaskCardOverlay task={activeTask} /> : null}
      </DragOverlay>
    </DndContext>
  );
}
