import { Link, useLocation } from "wouter";
import { MessageSquare, Inbox as InboxIcon, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

const sections = [
  { id: "inbox", label: "Inbox", icon: InboxIcon, path: "/inbox" },
  { id: "chat", label: "Chat", icon: MessageSquare, path: "/chat" },
  { id: "brain", label: "Brain", icon: Sparkles, path: "/brain" },
] as const;

export function WorkspaceSectionSwitcher() {
  const [location] = useLocation();

  const currentSection = sections.find((section) => 
    location.startsWith(section.path)
  )?.id || null;

  return (
    <div className="flex items-center gap-1 p-1 bg-muted rounded-md" data-testid="workspace-section-switcher">
      {sections.map((section) => {
        const Icon = section.icon;
        const isActive = currentSection === section.id;
        
        const content = (
          <span
            className={cn(
              "flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-sm transition-colors",
              isActive
                ? "bg-background text-foreground shadow-sm cursor-default"
                : "text-muted-foreground hover:text-foreground hover:bg-background/50 cursor-pointer"
            )}
            data-testid={`link-section-${section.id}`}
          >
            <Icon className="h-4 w-4" />
            <span>{section.label}</span>
          </span>
        );
        
        return isActive ? (
          <div key={section.id}>{content}</div>
        ) : (
          <Link key={section.id} href={section.path}>
            <a>{content}</a>
          </Link>
        );
      })}
    </div>
  );
}
