import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
  SidebarMenuSub,
  SidebarMenuSubItem,
  SidebarMenuSubButton,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";
import {
  ChevronDown,
  ChevronRight,
  Plus,
  Home,
  Inbox,
  Star,
  CheckSquare,
  Folder,
  ListTodo,
  Settings,
  LogOut,
  MessageSquare,
  Sparkles,
  Target,
  Zap,
  Circle,
  Clock,
} from "lucide-react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { CreateSpaceDialog } from "@/components/create-space-dialog";
import { CreateFolderDialog } from "@/components/create-folder-dialog";
import { CreateListDialog } from "@/components/create-list-dialog";
import { CreateTaskDialog } from "@/components/create-task-dialog";
import type { Space, Folder as FolderType, List, User, Task } from "@shared/schema";
import { format } from "date-fns";

interface SpaceWithDetails extends Space {
  folders?: (FolderType & { lists?: List[] })[];
  lists?: List[];
}

const priorityColors: Record<string, string> = {
  urgent: "text-red-500",
  high: "text-orange-500",
  normal: "text-blue-500",
  low: "text-gray-400",
};

const statusIcons: Record<string, string> = {
  todo: "border-gray-400",
  in_progress: "border-blue-500",
  review: "border-yellow-500",
  done: "border-green-500 bg-green-500",
};

export function AppSidebar() {
  const { user } = useAuth();
  const { state } = useSidebar();
  const [location] = useLocation();
  const [expandedSpaces, setExpandedSpaces] = useState<Set<string>>(new Set());
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set());
  const [tasksExpanded, setTasksExpanded] = useState(true);
  const [createSpaceOpen, setCreateSpaceOpen] = useState(false);
  const [createFolderOpen, setCreateFolderOpen] = useState(false);
  const [createFolderSpaceId, setCreateFolderSpaceId] = useState<string>("");
  const [createListOpen, setCreateListOpen] = useState(false);
  const [createListSpaceId, setCreateListSpaceId] = useState<string | undefined>();
  const [createListFolderId, setCreateListFolderId] = useState<string | undefined>();
  const [createTaskOpen, setCreateTaskOpen] = useState(false);

  const { data: workspace } = useQuery<{ id: string; name: string }>({
    queryKey: ["/api/workspaces/current"],
  });

  const { data: spaces = [] } = useQuery<SpaceWithDetails[]>({
    queryKey: ["/api/workspaces", workspace?.id || "no-workspace", "spaces"],
    enabled: !!workspace,
  });

  const { data: myTasks = [] } = useQuery<Task[]>({
    queryKey: ["/api/workspaces", workspace?.id || "no-workspace", "my-tasks"],
    enabled: !!workspace,
  });

  const toggleSpace = (spaceId: string) => {
    setExpandedSpaces((prev) => {
      const next = new Set(prev);
      if (next.has(spaceId)) {
        next.delete(spaceId);
      } else {
        next.add(spaceId);
      }
      return next;
    });
  };

  const toggleFolder = (folderId: string) => {
    setExpandedFolders((prev) => {
      const next = new Set(prev);
      if (next.has(folderId)) {
        next.delete(folderId);
      } else {
        next.add(folderId);
      }
      return next;
    });
  };

  const getUserInitials = (userParam: User | null | undefined) => {
    if (!userParam) return "U";
    const first = userParam.firstName?.[0] || "";
    const last = userParam.lastName?.[0] || "";
    return (first + last) || userParam.email?.[0]?.toUpperCase() || "U";
  };

  const pendingTasks = myTasks.filter((t) => t.status !== "done").slice(0, 10);

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="border-b border-sidebar-border p-4">
        <div className="flex items-center justify-between gap-2">
          <Link href="/">
            <a className="flex items-center gap-2 hover-elevate rounded-md px-2 py-1.5" data-testid="link-home">
              <div className="h-6 w-6 rounded bg-primary flex items-center justify-center text-primary-foreground font-semibold text-sm">
                P
              </div>
              <span className="font-semibold text-sm truncate group-data-[collapsible=icon]:hidden">
                {workspace?.name || "My Workspace"}
              </span>
            </a>
          </Link>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarMenu>
            <SidebarMenuItem>
              <Tooltip>
                <TooltipTrigger asChild>
                  <SidebarMenuButton asChild data-active={location === "/"}>
                    <Link href="/">
                      <a className="flex items-center gap-2" data-testid="link-dashboard">
                        <Home className="h-4 w-4" />
                        <span className="group-data-[collapsible=icon]:hidden">Home</span>
                      </a>
                    </Link>
                  </SidebarMenuButton>
                </TooltipTrigger>
                <TooltipContent side="right">Home</TooltipContent>
              </Tooltip>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <Tooltip>
                <TooltipTrigger asChild>
                  <SidebarMenuButton asChild data-active={location === "/inbox"}>
                    <Link href="/inbox">
                      <a className="flex items-center gap-2" data-testid="link-inbox">
                        <Inbox className="h-4 w-4" />
                        <span className="group-data-[collapsible=icon]:hidden">Inbox</span>
                      </a>
                    </Link>
                  </SidebarMenuButton>
                </TooltipTrigger>
                <TooltipContent side="right">
                  Inbox
                </TooltipContent>
              </Tooltip>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <Tooltip>
                <TooltipTrigger asChild>
                  <SidebarMenuButton asChild data-active={location === "/tasks"}>
                    <Link href="/tasks">
                      <a className="flex items-center gap-2" data-testid="link-tasks">
                        <CheckSquare className="h-4 w-4" />
                        <span className="group-data-[collapsible=icon]:hidden">Tasks</span>
                      </a>
                    </Link>
                  </SidebarMenuButton>
                </TooltipTrigger>
                <TooltipContent side="right">
                  Tasks
                </TooltipContent>
              </Tooltip>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <Tooltip>
                <TooltipTrigger asChild>
                  <SidebarMenuButton asChild data-active={location.startsWith("/chat")}>
                    <Link href="/chat">
                      <a className="flex items-center gap-2" data-testid="link-chat">
                        <MessageSquare className="h-4 w-4" />
                        <span className="group-data-[collapsible=icon]:hidden">Chat</span>
                      </a>
                    </Link>
                  </SidebarMenuButton>
                </TooltipTrigger>
                <TooltipContent side="right">
                  Chat
                </TooltipContent>
              </Tooltip>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <Tooltip>
                <TooltipTrigger asChild>
                  <SidebarMenuButton asChild data-active={location.startsWith("/brain")}>
                    <Link href="/brain">
                      <a className="flex items-center gap-2" data-testid="link-brain">
                        <Sparkles className="h-4 w-4" />
                        <span className="group-data-[collapsible=icon]:hidden">Brain</span>
                      </a>
                    </Link>
                  </SidebarMenuButton>
                </TooltipTrigger>
                <TooltipContent side="right">
                  Brain
                </TooltipContent>
              </Tooltip>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <Tooltip>
                <TooltipTrigger asChild>
                  <SidebarMenuButton asChild data-active={location === "/goals"}>
                    <Link href="/goals">
                      <a className="flex items-center gap-2" data-testid="link-goals">
                        <Target className="h-4 w-4" />
                        <span className="group-data-[collapsible=icon]:hidden">Goals</span>
                      </a>
                    </Link>
                  </SidebarMenuButton>
                </TooltipTrigger>
                <TooltipContent side="right">
                  Goals
                </TooltipContent>
              </Tooltip>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <Tooltip>
                <TooltipTrigger asChild>
                  <SidebarMenuButton asChild data-active={location.startsWith("/workflows")}>
                    <Link href="/workflows">
                      <a className="flex items-center gap-2" data-testid="link-workflows">
                        <Zap className="h-4 w-4" />
                        <span className="group-data-[collapsible=icon]:hidden">Workflows</span>
                      </a>
                    </Link>
                  </SidebarMenuButton>
                </TooltipTrigger>
                <TooltipContent side="right">
                  Workflows
                </TooltipContent>
              </Tooltip>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <Tooltip>
                <TooltipTrigger asChild>
                  <SidebarMenuButton asChild data-active={location === "/settings"}>
                    <Link href="/settings">
                      <a className="flex items-center gap-2" data-testid="link-settings">
                        <Settings className="h-4 w-4" />
                        <span className="group-data-[collapsible=icon]:hidden">Settings</span>
                      </a>
                    </Link>
                  </SidebarMenuButton>
                </TooltipTrigger>
                <TooltipContent side="right">
                  Settings
                </TooltipContent>
              </Tooltip>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel className="flex items-center justify-between">
            <span>Favorites</span>
            <Button size="sm" variant="ghost" className="h-5 w-5 p-0" data-testid="button-add-favorite">
              <Star className="h-3 w-3" />
            </Button>
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {spaces.filter((s) => s.isFavorite).map((space) => (
                <SidebarMenuItem key={space.id}>
                  <SidebarMenuButton asChild>
                    <Link href={`/space/${space.id}`}>
                      <a className="flex items-center gap-2" data-testid={`link-favorite-${space.id}`}>
                        <div
                          className="h-2 w-2 rounded-sm"
                          style={{ backgroundColor: space.color || "#7B68EE" }}
                        />
                        <span className="truncate">{space.name}</span>
                      </a>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel className="flex items-center justify-between">
            <span>Spaces</span>
            <Button
              size="sm"
              variant="ghost"
              className="h-5 w-5 p-0"
              onClick={() => setCreateSpaceOpen(true)}
              data-testid="button-add-space"
            >
              <Plus className="h-3 w-3" />
            </Button>
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {spaces.map((space) => (
                <Collapsible
                  key={space.id}
                  open={expandedSpaces.has(space.id)}
                  onOpenChange={() => toggleSpace(space.id)}
                >
                  <SidebarMenuItem>
                    <div className="flex items-center w-full gap-1">
                      <CollapsibleTrigger asChild>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-6 w-6 p-0 shrink-0"
                          data-testid={`button-toggle-space-${space.id}`}
                        >
                          {expandedSpaces.has(space.id) ? (
                            <ChevronDown className="h-3 w-3" />
                          ) : (
                            <ChevronRight className="h-3 w-3" />
                          )}
                        </Button>
                      </CollapsibleTrigger>
                      <SidebarMenuButton asChild className="flex-1">
                        <Link href={`/space/${space.id}`}>
                          <a className="flex items-center gap-2 flex-1" data-testid={`link-space-${space.id}`}>
                            <div
                              className="h-2 w-2 rounded-sm shrink-0"
                              style={{ backgroundColor: space.color || "#7B68EE" }}
                            />
                            <span className="truncate">{space.name}</span>
                          </a>
                        </Link>
                      </SidebarMenuButton>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-6 w-6 p-0 shrink-0"
                        onClick={() => {
                          setCreateFolderSpaceId(space.id);
                          setCreateFolderOpen(true);
                        }}
                        data-testid={`button-add-folder-${space.id}`}
                      >
                        <Folder className="h-3 w-3" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-6 w-6 p-0 shrink-0"
                        onClick={() => {
                          setCreateListSpaceId(space.id);
                          setCreateListFolderId(undefined);
                          setCreateListOpen(true);
                        }}
                        data-testid={`button-add-list-${space.id}`}
                      >
                        <Plus className="h-3 w-3" />
                      </Button>
                    </div>
                    <CollapsibleContent>
                      <SidebarMenuSub>
                        {space.folders?.map((folder) => (
                          <Collapsible
                            key={folder.id}
                            open={expandedFolders.has(folder.id)}
                            onOpenChange={() => toggleFolder(folder.id)}
                          >
                            <SidebarMenuSubItem>
                              <div className="flex items-center w-full gap-1">
                                <CollapsibleTrigger asChild>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-6 w-6 p-0 shrink-0"
                                    data-testid={`button-toggle-folder-${folder.id}`}
                                  >
                                    {expandedFolders.has(folder.id) ? (
                                      <ChevronDown className="h-3 w-3" />
                                    ) : (
                                      <ChevronRight className="h-3 w-3" />
                                    )}
                                  </Button>
                                </CollapsibleTrigger>
                                <SidebarMenuSubButton asChild className="flex-1">
                                  <span className="flex items-center gap-2">
                                    <Folder className="h-3 w-3" />
                                    <span className="truncate">{folder.name}</span>
                                  </span>
                                </SidebarMenuSubButton>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-6 w-6 p-0 shrink-0"
                                  onClick={() => {
                                    setCreateListSpaceId(undefined);
                                    setCreateListFolderId(folder.id);
                                    setCreateListOpen(true);
                                  }}
                                  data-testid={`button-add-list-folder-${folder.id}`}
                                >
                                  <Plus className="h-3 w-3" />
                                </Button>
                              </div>
                              <CollapsibleContent>
                                <SidebarMenuSub>
                                  {folder.lists?.map((list) => (
                                    <SidebarMenuSubItem key={list.id}>
                                      <SidebarMenuSubButton asChild>
                                        <Link href={`/list/${list.id}`}>
                                          <a className="flex items-center gap-2 pl-6" data-testid={`link-list-${list.id}`}>
                                            <ListTodo className="h-3 w-3" />
                                            <span className="truncate">{list.name}</span>
                                          </a>
                                        </Link>
                                      </SidebarMenuSubButton>
                                    </SidebarMenuSubItem>
                                  ))}
                                </SidebarMenuSub>
                              </CollapsibleContent>
                            </SidebarMenuSubItem>
                          </Collapsible>
                        ))}
                        {space.lists?.map((list) => (
                          <SidebarMenuSubItem key={list.id}>
                            <SidebarMenuSubButton asChild>
                              <Link href={`/list/${list.id}`}>
                                <a className="flex items-center gap-2" data-testid={`link-list-${list.id}`}>
                                  <ListTodo className="h-3 w-3" />
                                  <span className="truncate">{list.name}</span>
                                </a>
                              </Link>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        ))}
                      </SidebarMenuSub>
                    </CollapsibleContent>
                  </SidebarMenuItem>
                </Collapsible>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup className="group-data-[collapsible=icon]:hidden">
          <Collapsible open={tasksExpanded} onOpenChange={setTasksExpanded}>
            <SidebarGroupLabel className="flex items-center justify-between">
              <CollapsibleTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-5 p-0 gap-1 font-semibold text-xs uppercase tracking-widest text-sidebar-foreground/70 hover:text-sidebar-foreground"
                  data-testid="button-toggle-tasks-section"
                >
                  {tasksExpanded ? (
                    <ChevronDown className="h-3 w-3" />
                  ) : (
                    <ChevronRight className="h-3 w-3" />
                  )}
                  <span>My Tasks</span>
                  {pendingTasks.length > 0 && (
                    <Badge variant="secondary" className="ml-1 h-4 px-1 text-[10px]">
                      {pendingTasks.length}
                    </Badge>
                  )}
                </Button>
              </CollapsibleTrigger>
              <Button
                size="sm"
                variant="ghost"
                className="h-5 w-5 p-0"
                onClick={() => setCreateTaskOpen(true)}
                data-testid="button-add-task"
              >
                <Plus className="h-3 w-3" />
              </Button>
            </SidebarGroupLabel>
            <CollapsibleContent>
              <SidebarGroupContent>
                <SidebarMenu>
                  {pendingTasks.length === 0 ? (
                    <SidebarMenuItem>
                      <p className="text-xs text-muted-foreground px-2 py-1">No pending tasks</p>
                    </SidebarMenuItem>
                  ) : (
                    pendingTasks.map((task) => (
                      <SidebarMenuItem key={task.id}>
                        <SidebarMenuButton asChild>
                          <Link href={`/tasks?task=${task.id}`}>
                            <a className="flex items-center gap-2 w-full" data-testid={`link-task-${task.id}`}>
                              <Circle
                                className={`h-3 w-3 shrink-0 border-2 rounded-full ${statusIcons[task.status]}`}
                              />
                              <span className={`flex-1 truncate text-xs ${priorityColors[task.priority || 'normal']}`}>
                                {task.name}
                              </span>
                              {task.dueDate && (
                                <span className="text-[10px] text-muted-foreground shrink-0 flex items-center gap-0.5">
                                  <Clock className="h-2.5 w-2.5" />
                                  {format(new Date(task.dueDate), "MMM d")}
                                </span>
                              )}
                            </a>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    ))
                  )}
                  {myTasks.length > 10 && (
                    <SidebarMenuItem>
                      <SidebarMenuButton asChild>
                        <Link href="/tasks">
                          <a className="text-xs text-muted-foreground hover:text-foreground" data-testid="link-view-all-tasks">
                            View all {myTasks.length} tasks
                          </a>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )}
                </SidebarMenu>
              </SidebarGroupContent>
            </CollapsibleContent>
          </Collapsible>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border p-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <Tooltip>
              <TooltipTrigger asChild>
                <SidebarMenuButton asChild>
                  <a
                    href="/api/logout"
                    className="flex items-center gap-2 w-full"
                    data-testid="button-logout"
                  >
                    <Avatar className="h-7 w-7">
                      <AvatarImage src={user?.profileImageUrl || ""} />
                      <AvatarFallback className="text-xs">{getUserInitials(user)}</AvatarFallback>
                    </Avatar>
                    <div className="flex flex-col flex-1 min-w-0 group-data-[collapsible=icon]:hidden">
                      <span className="text-xs font-medium truncate">
                        {user?.firstName || user?.lastName
                          ? `${user.firstName || ""} ${user.lastName || ""}`.trim()
                          : user?.email || "User"}
                      </span>
                    </div>
                    <LogOut className="h-3 w-3 shrink-0 group-data-[collapsible=icon]:hidden" />
                  </a>
                </SidebarMenuButton>
              </TooltipTrigger>
              <TooltipContent side="right">
                Logout
              </TooltipContent>
            </Tooltip>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>

      <SidebarRail />

      {workspace && (
        <>
          <CreateSpaceDialog
            open={createSpaceOpen}
            onOpenChange={setCreateSpaceOpen}
            workspaceId={workspace.id}
          />
          <CreateFolderDialog
            open={createFolderOpen}
            onOpenChange={setCreateFolderOpen}
            spaceId={createFolderSpaceId}
            workspaceId={workspace.id}
          />
          <CreateListDialog
            open={createListOpen}
            onOpenChange={setCreateListOpen}
            spaceId={createListSpaceId}
            folderId={createListFolderId}
            workspaceId={workspace.id}
          />
          <CreateTaskDialog
            open={createTaskOpen}
            onOpenChange={setCreateTaskOpen}
            workspaceId={workspace.id}
          />
        </>
      )}
    </Sidebar>
  );
}
