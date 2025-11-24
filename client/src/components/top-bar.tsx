import { Search, Plus, Bell, Settings, FolderPlus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

interface TopBarProps {
  breadcrumbs?: { label: string; href?: string }[];
  onCreateTask?: () => void;
  onCreateSpace?: () => void;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
}

export function TopBar({ breadcrumbs = [], onCreateTask, onCreateSpace, searchQuery = "", onSearchChange }: TopBarProps) {
  return (
    <header className="flex h-14 items-center justify-between gap-4 border-b border-border bg-background px-4">
      <div className="flex items-center gap-2 flex-1 min-w-0">
        <SidebarTrigger data-testid="button-sidebar-toggle" />
        
        {breadcrumbs.length > 0 && (
          <Breadcrumb>
            <BreadcrumbList>
              {breadcrumbs.map((item, index) => (
                <div key={index} className="flex items-center gap-1">
                  {index > 0 && <BreadcrumbSeparator />}
                  <BreadcrumbItem>
                    {item.href ? (
                      <BreadcrumbLink href={item.href}>{item.label}</BreadcrumbLink>
                    ) : (
                      <BreadcrumbPage>{item.label}</BreadcrumbPage>
                    )}
                  </BreadcrumbItem>
                </div>
              ))}
            </BreadcrumbList>
          </Breadcrumb>
        )}
      </div>

      <div className="flex items-center gap-2">
        <div className="relative w-96 max-w-md hidden md:block">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search tasks..."
            className="pl-9"
            value={searchQuery}
            onChange={(e) => onSearchChange?.(e.target.value)}
            data-testid="input-search"
          />
        </div>

        {onCreateSpace && (
          <Button
            onClick={onCreateSpace}
            variant="outline"
            className="gap-2"
            data-testid="button-create-space"
          >
            <FolderPlus className="h-4 w-4" />
            <span className="hidden md:inline">New Space</span>
          </Button>
        )}

        {onCreateTask && (
          <Button
            onClick={onCreateTask}
            className="gap-2"
            data-testid="button-create-task"
          >
            <Plus className="h-4 w-4" />
            <span className="hidden md:inline">New Task</span>
          </Button>
        )}

        <ThemeToggle />

        <Button size="icon" variant="ghost" data-testid="button-notifications">
          <Bell className="h-4 w-4" />
        </Button>

        <Button size="icon" variant="ghost" data-testid="button-settings">
          <Settings className="h-4 w-4" />
        </Button>
      </div>
    </header>
  );
}
