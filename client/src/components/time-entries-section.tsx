import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ChevronRight, Clock, Plus, Trash2, Loader2 } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { format, formatDistanceToNow } from "date-fns";
import type { TimeEntry } from "@shared/schema";

interface TimeEntryWithDetails extends TimeEntry {
  user?: {
    firstName?: string;
    lastName?: string;
    email?: string;
  };
}

interface TimeEntriesSectionProps {
  taskId: string;
}

export function TimeEntriesSection({ taskId }: TimeEntriesSectionProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [hours, setHours] = useState("");
  const [minutes, setMinutes] = useState("");
  const [description, setDescription] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const { data: timeEntries = [], isLoading } = useQuery<TimeEntryWithDetails[]>({
    queryKey: ["/api/tasks", taskId, "time-entries"],
    enabled: !!taskId,
  });

  const createMutation = useMutation({
    mutationFn: async (data: { duration: number; description: string }) => {
      return await apiRequest("POST", `/api/tasks/${taskId}/time-entries`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks", taskId, "time-entries"] });
      queryClient.invalidateQueries({ queryKey: ["/api/tasks", taskId] });
      setDialogOpen(false);
      setHours("");
      setMinutes("");
      setDescription("");
      toast({
        title: "Success",
        description: "Time entry added",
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

  const deleteMutation = useMutation({
    mutationFn: async (entryId: string) => {
      setDeletingId(entryId);
      return await apiRequest("DELETE", `/api/time-entries/${entryId}`);
    },
    onSuccess: () => {
      setDeletingId(null);
      queryClient.invalidateQueries({ queryKey: ["/api/tasks", taskId, "time-entries"] });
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const h = parseInt(hours) || 0;
    const m = parseInt(minutes) || 0;
    const duration = h * 60 + m;
    if (duration <= 0) {
      toast({
        title: "Error",
        description: "Please enter a valid duration",
        variant: "destructive",
      });
      return;
    }
    createMutation.mutate({ duration, description });
  };

  const formatDuration = (minutes: number) => {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    if (h > 0 && m > 0) return `${h}h ${m}m`;
    if (h > 0) return `${h}h`;
    return `${m}m`;
  };

  const totalMinutes = timeEntries.reduce((sum, entry) => sum + entry.duration, 0);

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen} className="space-y-2">
      <CollapsibleTrigger asChild>
        <Button variant="ghost" className="w-full justify-start gap-2 p-0 h-auto hover:bg-transparent">
          <ChevronRight className={cn("h-4 w-4 transition-transform", isOpen && "rotate-90")} />
          <Clock className="h-3.5 w-3.5" />
          <span className="text-xs font-medium">Time Entries</span>
          {timeEntries.length > 0 && (
            <Badge variant="secondary" className="ml-auto">
              {formatDuration(totalMinutes)}
            </Badge>
          )}
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent className="space-y-2">
        {isLoading ? (
          <div className="flex items-center justify-center py-4">
            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="space-y-1">
            {timeEntries.map((entry) => (
              <div
                key={entry.id}
                className="flex items-center gap-2 p-2 rounded hover-elevate group"
                data-testid={`time-entry-${entry.id}`}
              >
                <div className="h-8 w-8 rounded bg-muted flex items-center justify-center flex-shrink-0">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{formatDuration(entry.duration)}</p>
                  {entry.description && (
                    <p className="text-xs text-muted-foreground truncate">{entry.description}</p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    {entry.createdAt && formatDistanceToNow(new Date(entry.createdAt), { addSuffix: true })}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={() => deleteMutation.mutate(entry.id)}
                  disabled={deletingId === entry.id}
                  data-testid={`button-delete-time-entry-${entry.id}`}
                >
                  {deletingId === entry.id ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Trash2 className="h-3 w-3" />
                  )}
                </Button>
              </div>
            ))}
          </div>
        )}

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className="w-full gap-2"
              data-testid="button-add-time-entry"
            >
              <Plus className="h-3 w-3" />
              Add Time Entry
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Time Entry</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex gap-4">
                <div className="flex-1">
                  <Label htmlFor="hours">Hours</Label>
                  <Input
                    id="hours"
                    type="number"
                    min="0"
                    placeholder="0"
                    value={hours}
                    onChange={(e) => setHours(e.target.value)}
                    data-testid="input-hours"
                  />
                </div>
                <div className="flex-1">
                  <Label htmlFor="minutes">Minutes</Label>
                  <Input
                    id="minutes"
                    type="number"
                    min="0"
                    max="59"
                    placeholder="0"
                    value={minutes}
                    onChange={(e) => setMinutes(e.target.value)}
                    data-testid="input-minutes"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="description">Description (optional)</Label>
                <Textarea
                  id="description"
                  placeholder="What did you work on?"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  data-testid="input-time-description"
                />
              </div>
              <Button
                type="submit"
                className="w-full"
                disabled={createMutation.isPending}
                data-testid="button-submit-time-entry"
              >
                {createMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  "Add Entry"
                )}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </CollapsibleContent>
    </Collapsible>
  );
}
