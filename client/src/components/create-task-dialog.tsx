import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Calendar as CalendarIcon, Users, X } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { InsertTask, User, WorkspaceMember } from "@shared/schema";

interface CreateTaskDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  listId?: string;
  workspaceId?: string;
  parentTaskId?: string;
}

export function CreateTaskDialog({ open, onOpenChange, listId, workspaceId, parentTaskId }: CreateTaskDialogProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<"urgent" | "high" | "normal" | "low">("normal");
  const [status, setStatus] = useState<"todo" | "in_progress" | "review" | "done">("todo");
  const [dueDate, setDueDate] = useState<Date>();
  const [timeEstimate, setTimeEstimate] = useState<string>("");
  const [selectedAssignees, setSelectedAssignees] = useState<string[]>([]);
  const [assigneesOpen, setAssigneesOpen] = useState(false);

  const { data: currentWorkspace, isLoading: workspaceLoading } = useQuery<{ id: string; name: string }>({
    queryKey: ["/api/workspaces/current"],
  });

  const effectiveWorkspaceId = workspaceId || currentWorkspace?.id;

  const { data: membersData = [] } = useQuery<(WorkspaceMember & { user: User })[]>({
    queryKey: ["/api/workspaces", effectiveWorkspaceId, "members"],
    enabled: !!effectiveWorkspaceId && open,
  });

  const createTaskMutation = useMutation({
    mutationFn: async (data: InsertTask & { assigneeIds?: string[] }) => {
      return await apiRequest("POST", "/api/tasks", data);
    },
    onSuccess: () => {
      if (listId) {
        queryClient.invalidateQueries({ queryKey: ["/api/lists", listId, "tasks"] });
      }
      queryClient.invalidateQueries({ queryKey: ["/api/workspaces"] });
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/lists"] });
      toast({
        title: "Success",
        description: "Task created successfully",
      });
      resetForm();
      onOpenChange(false);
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
    setName("");
    setDescription("");
    setPriority("normal");
    setStatus("todo");
    setDueDate(undefined);
    setTimeEstimate("");
    setSelectedAssignees([]);
  };

  useEffect(() => {
    if (!open) {
      resetForm();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    
    if (!effectiveWorkspaceId) {
      toast({
        title: workspaceLoading ? "Please wait" : "No workspace found",
        description: workspaceLoading 
          ? "Loading workspace data..." 
          : "Please create or select a workspace first.",
        variant: "destructive",
      });
      return;
    }

    createTaskMutation.mutate({
      name: name.trim(),
      description: description.trim() || undefined,
      listId,
      workspaceId: effectiveWorkspaceId,
      parentTaskId,
      priority,
      status,
      dueDate: dueDate || undefined,
      timeEstimate: timeEstimate ? (isNaN(parseInt(timeEstimate, 10)) || parseInt(timeEstimate, 10) < 0 ? undefined : parseInt(timeEstimate, 10)) : undefined,
      assigneeIds: selectedAssignees.length > 0 ? selectedAssignees : undefined,
    });
  };

  const toggleAssignee = (userId: string) => {
    setSelectedAssignees((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  const removeAssignee = (userId: string) => {
    setSelectedAssignees((prev) => prev.filter((id) => id !== userId));
  };

  const getInitials = (user: User) => {
    const first = user.firstName?.[0] || "";
    const last = user.lastName?.[0] || "";
    return (first + last) || user.email?.[0]?.toUpperCase() || "U";
  };

  const getUserName = (user: User) => {
    if (user.firstName || user.lastName) {
      return `${user.firstName || ""} ${user.lastName || ""}`.trim();
    }
    return user.email || "Unknown User";
  };

  const selectedUsers = membersData.filter((m) => selectedAssignees.includes(m.userId));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[550px]" data-testid="dialog-create-task">
        <DialogHeader>
          <DialogTitle>{parentTaskId ? "Create Subtask" : "Create Task"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="task-name">Task Name</Label>
            <Input
              id="task-name"
              placeholder="Enter task name..."
              value={name}
              onChange={(e) => setName(e.target.value)}
              data-testid="input-task-name"
              autoFocus
            />
            {!name.trim() && (
              <p className="text-xs text-muted-foreground" data-testid="hint-task-name">
                Task name is required
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="task-description">Description</Label>
            <Textarea
              id="task-description"
              placeholder="Add description..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              data-testid="textarea-task-description"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="task-priority">Priority</Label>
              <Select value={priority} onValueChange={(value: "urgent" | "high" | "normal" | "low") => setPriority(value)}>
                <SelectTrigger id="task-priority" data-testid="select-task-priority">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="normal">Normal</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="urgent">Urgent</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="task-status">Status</Label>
              <Select value={status} onValueChange={(value: "todo" | "in_progress" | "review" | "done") => setStatus(value)}>
                <SelectTrigger id="task-status" data-testid="select-task-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todo">To Do</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="review">Review</SelectItem>
                  <SelectItem value="done">Done</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Due Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !dueDate && "text-muted-foreground"
                    )}
                    data-testid="button-select-due-date"
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {dueDate ? format(dueDate, "PPP") : "Pick a date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={dueDate}
                    onSelect={setDueDate}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div className="space-y-2">
              <Label htmlFor="task-time-estimate">Time Estimate (min)</Label>
              <Input
                id="task-time-estimate"
                type="number"
                min="0"
                placeholder="0"
                value={timeEstimate}
                onChange={(e) => setTimeEstimate(e.target.value)}
                data-testid="input-time-estimate"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Assignees</Label>
            <Popover open={assigneesOpen} onOpenChange={setAssigneesOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal",
                    selectedAssignees.length === 0 && "text-muted-foreground"
                  )}
                  data-testid="button-select-assignees"
                >
                  <Users className="mr-2 h-4 w-4" />
                  {selectedAssignees.length > 0
                    ? `${selectedAssignees.length} assignee${selectedAssignees.length > 1 ? "s" : ""} selected`
                    : "Select assignees"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-80 p-0" align="start">
                <ScrollArea className="h-64">
                  <div className="p-2 space-y-1">
                    {membersData.length === 0 ? (
                      <p className="text-sm text-muted-foreground p-2">No members found</p>
                    ) : (
                      membersData.map((member) => (
                        <div
                          key={member.userId}
                          className="flex items-center gap-2 p-2 rounded-md hover-elevate cursor-pointer"
                          onClick={() => toggleAssignee(member.userId)}
                          data-testid={`assignee-option-${member.userId}`}
                        >
                          <Checkbox
                            checked={selectedAssignees.includes(member.userId)}
                            onCheckedChange={(checked) => {
                              if (checked !== "indeterminate") {
                                toggleAssignee(member.userId);
                              }
                            }}
                            onClick={(e) => e.stopPropagation()}
                          />
                          <Avatar className="h-6 w-6">
                            <AvatarImage src={member.user?.profileImageUrl || ""} />
                            <AvatarFallback className="text-xs">
                              {member.user ? getInitials(member.user) : "?"}
                            </AvatarFallback>
                          </Avatar>
                          <span className="text-sm flex-1 truncate">
                            {member.user ? getUserName(member.user) : "Unknown User"}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </ScrollArea>
              </PopoverContent>
            </Popover>

            {selectedUsers.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-2">
                {selectedUsers.map((member) => (
                  <Badge
                    key={member.userId}
                    variant="secondary"
                    className="gap-1"
                    data-testid={`selected-assignee-${member.userId}`}
                  >
                    <Avatar className="h-4 w-4">
                      <AvatarImage src={member.user?.profileImageUrl || ""} />
                      <AvatarFallback className="text-[10px]">
                        {getInitials(member.user)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-xs">{getUserName(member.user)}</span>
                    <X
                      className="h-3 w-3 cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeAssignee(member.userId);
                      }}
                    />
                  </Badge>
                ))}
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              data-testid="button-cancel-task"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={!name.trim() || createTaskMutation.isPending || !effectiveWorkspaceId}
              data-testid="button-submit-task"
            >
              {createTaskMutation.isPending 
                ? "Creating..." 
                : workspaceLoading 
                  ? "Loading..." 
                  : !effectiveWorkspaceId 
                    ? "No Workspace" 
                    : "Create Task"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
