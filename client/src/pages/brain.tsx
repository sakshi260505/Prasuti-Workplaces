import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { WorkspaceSectionSwitcher } from "@/components/workspace-section-switcher";
import { 
  Sparkles, 
  Send, 
  Plus, 
  Search, 
  FileText, 
  BarChart, 
  Zap,
  Calendar,
  Mail,
  Github,
  Image as ImageIcon,
  Clock,
  Lightbulb,
  ChevronRight
} from "lucide-react";
import { SiSlack, SiGooglecalendar, SiNotion } from "react-icons/si";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import type { BrainConversation, BrainConversationWithMessages, BrainMessage } from "@shared/schema";
import { format } from "date-fns";

const SUGGESTED_PROMPTS = [
  { icon: Search, text: "Find all tasks assigned to me this week", category: "Search" },
  { icon: Lightbulb, text: "Brainstorm three new feature ideas", category: "Suggested" },
  { icon: Mail, text: "Generate a welcome email template for new users", category: "Suggested" },
  { icon: FileText, text: "Create task creation for learning", category: "Suggested" },
];

const INTEGRATIONS = [
  { icon: Zap, text: "Create Autopilot Agent", label: "New", category: "Integrations" },
  { icon: ImageIcon, text: "Generate image", label: "New", category: "Integrations" },
  { icon: SiGooglecalendar, text: "Ask about my Google Calendar", label: "New", category: "Integrations" },
  { icon: SiNotion, text: "Ask about my Meeting notes", label: "New", category: "Integrations" },
  { icon: Github, text: "Help using Prasuti Workplaces", category: "Integrations" },
];

const SEARCH_OPTIONS = [
  { icon: Search, text: "Deep Search", label: "New", category: "Search" },
  { icon: Github, text: "Search Prasuti Workplaces", category: "Search" },
  { icon: Search, text: "Search the Web", category: "Search" },
];

const CONNECTED_APPS = [
  { icon: SiSlack, name: "Slack", color: "#4A154B" },
  { icon: SiGooglecalendar, name: "Google Calendar", color: "#4285F4" },
  { icon: SiNotion, name: "Notion", color: "#000000" },
  { icon: Mail, name: "Email", color: "#EA4335" },
];

export default function Brain() {
  const params = useParams();
  const conversationId = params.id as string | undefined;
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [messageInput, setMessageInput] = useState("");

  const { data: workspace } = useQuery<{ id: string; name: string }>({
    queryKey: ["/api/workspaces/current"],
  });

  const { data: conversations = [], isLoading: conversationsLoading } = useQuery<BrainConversationWithMessages[]>({
    queryKey: ["/api/brain/conversations", workspace?.id],
    enabled: !!workspace,
  });

  const { data: currentConversation } = useQuery<BrainConversationWithMessages>({
    queryKey: ["/api/brain/conversations", conversationId],
    enabled: !!conversationId,
  });

  const createConversationMutation = useMutation({
    mutationFn: async (title: string): Promise<BrainConversation> => {
      return await apiRequest<BrainConversation>("POST", "/api/brain/conversations", {
        title,
        workspaceId: workspace?.id,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/brain/conversations", workspace?.id] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const sendMessageMutation = useMutation({
    mutationFn: async ({ conversationId, content }: { conversationId: string; content: string }) => {
      return await apiRequest("POST", "/api/brain/messages", {
        conversationId,
        content,
        role: "user",
      });
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/brain/conversations", variables.conversationId] });
      queryClient.invalidateQueries({ queryKey: ["/api/brain/conversations", workspace?.id] });
      setMessageInput("");
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [currentConversation?.messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageInput.trim()) return;

    try {
      let targetConversationId = conversationId;
      const shouldRedirect = !conversationId;

      if (!targetConversationId) {
        const newConversation = await createConversationMutation.mutateAsync(messageInput.slice(0, 50));
        targetConversationId = newConversation.id;
        if (!targetConversationId) {
          throw new Error("Failed to create conversation");
        }
      }

      await sendMessageMutation.mutateAsync({
        conversationId: targetConversationId,
        content: messageInput.trim(),
      });

      if (shouldRedirect && targetConversationId) {
        await queryClient.invalidateQueries({ queryKey: ["/api/brain/conversations", targetConversationId] });
        setLocation(`/brain/${targetConversationId}`);
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to send message",
        variant: "destructive",
      });
    }
  };

  const handleSuggestedPrompt = async (text: string) => {
    setMessageInput(text);
  };

  const getUserInitials = () => {
    if (!user) return "U";
    const first = user.firstName?.[0] || "";
    const last = user.lastName?.[0] || "";
    return (first + last) || user.email?.[0]?.toUpperCase() || "U";
  };

  return (
    <div className="flex h-full">
      {/* Left Sidebar - Conversations */}
      <div className="w-60 border-r border-border flex flex-col bg-muted/20">
        <div className="p-4 border-b border-border">
          <div className="flex items-center justify-between mb-2">
            <h2 className="font-semibold text-sm">Brain</h2>
            <Button
              size="icon"
              variant="ghost"
              className="h-7 w-7"
              onClick={() => createConversationMutation.mutate("New Conversation")}
              data-testid="button-new-conversation"
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">This Week</p>
        </div>

        <ScrollArea className="flex-1">
          <div className="p-2 space-y-1">
            {conversationsLoading ? (
              <>
                {[...Array(5)].map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </>
            ) : conversations.length === 0 ? (
              <div className="text-center py-8 px-4">
                <p className="text-xs text-muted-foreground">No conversations yet</p>
              </div>
            ) : (
              conversations.map((conv) => (
                <Link
                  key={conv.id}
                  href={`/brain/${conv.id}`}
                  className={`block w-full text-left p-2 rounded-md hover-elevate text-sm ${conversationId === conv.id ? "bg-primary/10" : ""}`}
                  data-testid={`link-conversation-${conv.id}`}
                >
                  <div className="font-medium truncate">{conv.title}</div>
                  {conv.updatedAt && !isNaN(new Date(conv.updatedAt).getTime()) && (
                    <div className="text-xs text-muted-foreground">
                      {format(new Date(conv.updatedAt), "MMM d")}
                    </div>
                  )}
                </Link>
              ))
            )}
          </div>
        </ScrollArea>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        <div className="border-b bg-background px-6 py-3">
          <WorkspaceSectionSwitcher />
        </div>

        <ScrollArea className="flex-1">
          <div className="max-w-3xl mx-auto p-6 space-y-6">
            {!conversationId && !currentConversation ? (
              <>
                {/* Welcome Message */}
                <div className="text-center space-y-4 py-8">
                  <div className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-primary/10 mb-4">
                    <Sparkles className="h-8 w-8 text-primary" />
                  </div>
                  <h2 className="text-2xl font-bold">Hi {user?.firstName || "there"}! How can I help you today?</h2>
                  <p className="text-muted-foreground">
                    Ask me about anything in connected apps, or add more to make me more powerful.
                  </p>

                  {/* Connected Apps */}
                  <div className="flex items-center justify-center gap-2 pt-4">
                    <span className="text-sm font-medium">Connected Apps:</span>
                    <div className="flex items-center gap-2">
                      {CONNECTED_APPS.map((app, i) => (
                        <div
                          key={i}
                          className="h-8 w-8 rounded-md flex items-center justify-center"
                          style={{ backgroundColor: `${app.color}20`, color: app.color }}
                          title={app.name}
                        >
                          <app.icon className="h-4 w-4" />
                        </div>
                      ))}
                      <Button size="sm" variant="default" className="h-8" data-testid="button-add-more-apps">
                        <Plus className="h-3 w-3 mr-1" />
                        Add more
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Suggested Actions */}
                <div className="space-y-4">
                  <div>
                    <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                      <Lightbulb className="h-4 w-4" />
                      Suggested
                    </h3>
                    <div className="grid gap-2">
                      {SUGGESTED_PROMPTS.map((prompt, i) => (
                        <button
                          key={i}
                          onClick={() => handleSuggestedPrompt(prompt.text)}
                          className="flex items-center gap-3 p-3 rounded-md border border-border hover-elevate text-left group"
                          data-testid={`button-suggested-${i}`}
                        >
                          <prompt.icon className="h-4 w-4 text-muted-foreground shrink-0" />
                          <span className="text-sm flex-1">{prompt.text}</span>
                          <ChevronRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Integrations */}
                  <div>
                    <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                      <Zap className="h-4 w-4" />
                      Integrations
                    </h3>
                    <div className="grid gap-2">
                      {INTEGRATIONS.map((item, i) => (
                        <button
                          key={i}
                          onClick={() => handleSuggestedPrompt(item.text)}
                          className="flex items-center gap-3 p-3 rounded-md border border-border hover-elevate text-left group"
                          data-testid={`button-integration-${i}`}
                        >
                          <item.icon className="h-4 w-4 text-muted-foreground shrink-0" />
                          <span className="text-sm flex-1">{item.text}</span>
                          {item.label && (
                            <Badge variant="secondary" className="text-xs">
                              {item.label}
                            </Badge>
                          )}
                          <ChevronRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Search */}
                  <div>
                    <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                      <Search className="h-4 w-4" />
                      Search
                    </h3>
                    <div className="grid gap-2">
                      {SEARCH_OPTIONS.map((item, i) => (
                        <button
                          key={i}
                          onClick={() => handleSuggestedPrompt(item.text)}
                          className="flex items-center gap-3 p-3 rounded-md border border-border hover-elevate text-left group"
                          data-testid={`button-search-${i}`}
                        >
                          <item.icon className="h-4 w-4 text-muted-foreground shrink-0" />
                          <span className="text-sm flex-1">{item.text}</span>
                          {item.label && (
                            <Badge variant="secondary" className="text-xs">
                              {item.label}
                            </Badge>
                          )}
                          <ChevronRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Report */}
                  <div>
                    <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                      <BarChart className="h-4 w-4" />
                      Report
                    </h3>
                    <button
                      onClick={() => handleSuggestedPrompt("Generate weekly report")}
                      className="flex items-center gap-3 p-3 rounded-md border border-border hover-elevate text-left group w-full"
                      data-testid="button-report"
                    >
                      <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
                      <span className="text-sm flex-1">Generate weekly report</span>
                      <ChevronRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                    </button>
                  </div>
                </div>
              </>
            ) : (
              /* Conversation Messages */
              <div className="space-y-6">
                {currentConversation?.messages?.map((message: BrainMessage) => (
                  <div key={message.id} className="flex gap-4">
                    <Avatar className="h-8 w-8 shrink-0">
                      {message.role === "user" ? (
                        <>
                          <AvatarImage src={user?.profileImageUrl || ""} />
                          <AvatarFallback>{getUserInitials()}</AvatarFallback>
                        </>
                      ) : (
                        <AvatarFallback className="bg-primary/10">
                          <Sparkles className="h-4 w-4 text-primary" />
                        </AvatarFallback>
                      )}
                    </Avatar>
                    <div className="flex-1 space-y-2">
                      <div className="font-semibold text-sm">
                        {message.role === "user" ? user?.firstName || "You" : "Brain"}
                      </div>
                      <div className="text-sm whitespace-pre-wrap">{message.content}</div>
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>
        </ScrollArea>

        {/* Input Area */}
        <div className="border-t border-border p-4 bg-background">
          <form onSubmit={handleSendMessage} className="max-w-3xl mx-auto">
            <div className="flex items-end gap-2">
              <div className="flex-1 relative">
                <Input
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  placeholder="Ask, create, search, @ to mention"
                  className="pr-24"
                  data-testid="input-brain-message"
                  disabled={sendMessageMutation.isPending}
                />
                <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7"
                    data-testid="button-attach"
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                  <Separator orientation="vertical" className="h-4" />
                  <div className="flex items-center gap-1 text-xs text-muted-foreground px-2">
                    <Sparkles className="h-3 w-3" />
                    <span className="hidden sm:inline">All Sources</span>
                  </div>
                </div>
              </div>
              <Button
                type="submit"
                size="icon"
                disabled={!messageInput.trim() || sendMessageMutation.isPending}
                data-testid="button-send-brain-message"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
