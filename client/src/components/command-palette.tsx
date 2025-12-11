import { useState, useEffect, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import {
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandSeparator,
} from "@/components/ui/command";
import { Badge } from "@/components/ui/badge";
import {
  Home,
  Inbox,
  ListTodo,
  MessageSquare,
  Brain,
  Target,
  Zap,
  Settings,
  Search,
  Plus,
  CheckSquare,
  Folder,
  LayoutGrid,
  Calendar,
  Bell,
  User,
  Hash,
} from "lucide-react";
import type { Task, Space, List as ListType, ChatChannel, Goal } from "@shared/schema";

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  const [, navigate] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");

  const { data: workspace } = useQuery<{ id: string; name: string }>({
    queryKey: ["/api/workspaces/current"],
  });

  const { data: allTasks = [] } = useQuery<Task[]>({
    queryKey: ["/api/workspaces", workspace?.id, "tasks"],
    enabled: !!workspace?.id && open,
  });

  const { data: spaces = [] } = useQuery<Space[]>({
    queryKey: ["/api/workspaces", workspace?.id, "spaces"],
    enabled: !!workspace?.id && open,
  });

  const { data: channels = [] } = useQuery<ChatChannel[]>({
    queryKey: ["/api/chat/channels"],
    enabled: !!workspace?.id && open,
  });

  const { data: goals = [] } = useQuery<Goal[]>({
    queryKey: ["/api/goals", workspace?.id],
    enabled: !!workspace?.id && open,
  });

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, [open, onOpenChange]);

  const handleSelect = useCallback((callback: () => void) => {
    onOpenChange(false);
    callback();
  }, [onOpenChange]);

  const filteredTasks = allTasks.filter(task =>
    task.name.toLowerCase().includes(searchQuery.toLowerCase())
  ).slice(0, 5);

  const filteredSpaces = spaces.filter(space =>
    space.name.toLowerCase().includes(searchQuery.toLowerCase())
  ).slice(0, 5);

  const filteredChannels = channels.filter(channel =>
    channel.name.toLowerCase().includes(searchQuery.toLowerCase())
  ).slice(0, 5);

  const filteredGoals = goals.filter(goal =>
    goal.name.toLowerCase().includes(searchQuery.toLowerCase())
  ).slice(0, 3);

  const navigationItems = [
    { icon: Home, label: "Home", path: "/", shortcut: "G H" },
    { icon: Inbox, label: "Inbox", path: "/inbox", shortcut: "G I" },
    { icon: ListTodo, label: "Tasks", path: "/tasks", shortcut: "G T" },
    { icon: MessageSquare, label: "Chat", path: "/chat", shortcut: "G C" },
    { icon: Brain, label: "Brain", path: "/brain", shortcut: "G B" },
    { icon: Target, label: "Goals", path: "/goals", shortcut: "G O" },
    { icon: Zap, label: "Workflows", path: "/workflows", shortcut: "G W" },
    { icon: Settings, label: "Settings", path: "/settings", shortcut: "G S" },
  ];

  const quickActions = [
    { icon: Plus, label: "Create Task", action: () => {}, shortcut: "C" },
    { icon: Search, label: "Search Everything", action: () => setSearchQuery(""), shortcut: "/" },
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case "done": return "bg-green-500";
      case "in_progress": return "bg-blue-500";
      case "review": return "bg-purple-500";
      default: return "bg-gray-400";
    }
  };

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput
        placeholder="Type a command or search..."
        value={searchQuery}
        onValueChange={setSearchQuery}
        data-testid="input-command-search"
      />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>

        {searchQuery && filteredTasks.length > 0 && (
          <CommandGroup heading="Tasks">
            {filteredTasks.map((task) => (
              <CommandItem
                key={task.id}
                onSelect={() => handleSelect(() => navigate(`/tasks?taskId=${task.id}`))}
                data-testid={`command-task-${task.id}`}
              >
                <CheckSquare className="mr-2 h-4 w-4" />
                <span className="flex-1 truncate">{task.name}</span>
                <div className={`h-2 w-2 rounded-full ${getStatusColor(task.status)}`} />
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {searchQuery && filteredSpaces.length > 0 && (
          <CommandGroup heading="Spaces">
            {filteredSpaces.map((space) => (
              <CommandItem
                key={space.id}
                onSelect={() => handleSelect(() => navigate(`/spaces/${space.id}`))}
                data-testid={`command-space-${space.id}`}
              >
                <Folder className="mr-2 h-4 w-4" style={{ color: space.color || "#7B68EE" }} />
                <span>{space.name}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {searchQuery && filteredChannels.length > 0 && (
          <CommandGroup heading="Chat Channels">
            {filteredChannels.map((channel) => (
              <CommandItem
                key={channel.id}
                onSelect={() => handleSelect(() => navigate(`/chat/${channel.id}`))}
                data-testid={`command-channel-${channel.id}`}
              >
                <Hash className="mr-2 h-4 w-4" />
                <span>{channel.name}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {searchQuery && filteredGoals.length > 0 && (
          <CommandGroup heading="Goals">
            {filteredGoals.map((goal) => (
              <CommandItem
                key={goal.id}
                onSelect={() => handleSelect(() => navigate(`/goals?goalId=${goal.id}`))}
                data-testid={`command-goal-${goal.id}`}
              >
                <Target className="mr-2 h-4 w-4" />
                <span>{goal.name}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {!searchQuery && (
          <>
            <CommandGroup heading="Navigation">
              {navigationItems.map((item) => (
                <CommandItem
                  key={item.path}
                  onSelect={() => handleSelect(() => navigate(item.path))}
                  data-testid={`command-nav-${item.label.toLowerCase()}`}
                >
                  <item.icon className="mr-2 h-4 w-4" />
                  <span>{item.label}</span>
                  <kbd className="ml-auto pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground opacity-100">
                    {item.shortcut}
                  </kbd>
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandSeparator />
            <CommandGroup heading="Quick Actions">
              {quickActions.map((item) => (
                <CommandItem
                  key={item.label}
                  onSelect={() => handleSelect(item.action)}
                  data-testid={`command-action-${item.label.toLowerCase().replace(/\s/g, "-")}`}
                >
                  <item.icon className="mr-2 h-4 w-4" />
                  <span>{item.label}</span>
                  <kbd className="ml-auto pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground opacity-100">
                    {item.shortcut}
                  </kbd>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}
      </CommandList>
    </CommandDialog>
  );
}
