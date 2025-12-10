import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams } from "wouter";
import { ChatSidebar } from "@/components/chat-sidebar";
import { WorkspaceSectionSwitcher } from "@/components/workspace-section-switcher";
import { CallDialog } from "@/components/call-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Send, Hash, Lock, Users, Plus, Video, Phone, Settings as SettingsIcon, Search, CheckSquare, FileText } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { format, isToday, isYesterday } from "date-fns";
import type { ChatChannelWithDetails, ChatMessageWithUser, User } from "@shared/schema";

export default function Chat() {
  const params = useParams();
  const channelId = params.id && typeof params.id === 'string' ? params.id : undefined;
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const channelIdRef = useRef<string | undefined>(channelId); // Bug #6 fix: Track channelId in ref
  const isNearBottomRef = useRef(true); // Bug #18 fix: Track scroll position

  // Keep channelId ref updated
  channelIdRef.current = channelId;

  const [messageInput, setMessageInput] = useState("");
  const [callDialogOpen, setCallDialogOpen] = useState(false);
  const [callType, setCallType] = useState<"voice" | "video">("voice");

  const { data: workspace } = useQuery<{ id: string; name: string }>({
    queryKey: ["/api/workspaces/current"],
  });

  const { data: channel, isLoading: channelLoading } = useQuery<ChatChannelWithDetails>({
    queryKey: ["/api/chat/channels", channelId],
    enabled: !!channelId,
  });

  const { data: messages = [], isLoading: messagesLoading } = useQuery<ChatMessageWithUser[]>({
    queryKey: ["/api/chat/channels", channelId, "messages"],
    enabled: !!channelId,
  });

  const { data: channelMembers = [] } = useQuery<User[]>({
    queryKey: ["/api/chat/channels", channelId, "members"],
    enabled: !!channelId,
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (content: string) => {
      return await apiRequest("POST", "/api/chat/messages", {
        channelId,
        content,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/chat/channels", channelId, "messages"] });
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
    if (!channelId) return;

    let reconnectAttempts = 0;
    const maxReconnectAttempts = 5;
    let reconnectTimeout: NodeJS.Timeout | null = null;
    let hasShownError = false;
    let isAborted = false;

    const connect = () => {
      if (isAborted) return;
      
      // Bug #2 fix: Also close if in CONNECTING state to prevent multiple connections
      if (wsRef.current && (wsRef.current.readyState === WebSocket.OPEN || 
          wsRef.current.readyState === WebSocket.CONNECTING)) {
        wsRef.current.close();
      }
      
      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);

      ws.onopen = () => {
        if (isAborted) {
          ws.close();
          return;
        }
        if (reconnectTimeout) {
          clearTimeout(reconnectTimeout);
          reconnectTimeout = null;
        }
        reconnectAttempts = 0;
        hasShownError = false;
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: "subscribe_channel", channelId }));
        }
      };

      ws.onmessage = (event) => {
        if (isAborted) return;
        try {
          const data = JSON.parse(event.data);
          // Bug #6, #13 fix: Validate message structure and use ref for current channelId
          if (data && typeof data === 'object' && data.type === "new_message" && data.message) {
            // Use ref to get current channelId to avoid stale closure
            const currentChannelId = channelIdRef.current;
            if (currentChannelId) {
              queryClient.invalidateQueries({ queryKey: ["/api/chat/channels", currentChannelId, "messages"] });
            }
          }
        } catch (error) {
          console.error("WebSocket message error:", error);
        }
      };

      ws.onerror = (error) => {
        console.error("WebSocket error:", error);
        if (!hasShownError && reconnectAttempts >= maxReconnectAttempts - 1) {
          hasShownError = true;
          toast({
            title: "Connection issue",
            description: "Real-time updates may be delayed. Please refresh if messages don't appear.",
            variant: "destructive",
          });
        }
        if (ws.readyState !== WebSocket.CLOSED) {
          ws.close();
        }
      };

      ws.onclose = () => {
        if (isAborted) return;
        if (reconnectAttempts < maxReconnectAttempts) {
          const delay = Math.min(1000 * Math.pow(2, reconnectAttempts), 30000);
          reconnectTimeout = setTimeout(() => {
            if (isAborted) return;
            reconnectAttempts++;
            connect();
          }, delay);
        } else if (!hasShownError) {
          hasShownError = true;
          toast({
            title: "Connection lost",
            description: "Real-time updates are unavailable. Please refresh the page.",
            variant: "destructive",
          });
        }
      };

      wsRef.current = ws;
    };

    connect();

    return () => {
      isAborted = true;
      if (reconnectTimeout) {
        clearTimeout(reconnectTimeout);
      }
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [channelId, queryClient, toast]);

  // Bug #18 fix: Only auto-scroll when user is near bottom
  useEffect(() => {
    if (isNearBottomRef.current) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageInput.trim()) return;
    sendMessageMutation.mutate(messageInput.trim());
  };

  const handleStartCall = (type: "voice" | "video") => {
    setCallType(type);
    setCallDialogOpen(true);
  };

  const getUserInitials = (user?: User) => {
    if (!user) return "?";
    const first = user.firstName?.[0] || "";
    const last = user.lastName?.[0] || "";
    return (first + last) || user.email?.[0]?.toUpperCase() || "?";
  };

  // Bug #14 fix: Improved date handling - try-catch only where needed
  const getMessageDateLabel = (date: Date) => {
    const messageDate = new Date(date);
    if (isNaN(messageDate.getTime())) {
      return "Unknown Date";
    }
    if (isToday(messageDate)) {
      return "Today";
    } else if (isYesterday(messageDate)) {
      return "Yesterday";
    } else {
      try {
        return format(messageDate, "EEEE, MMMM d");
      } catch {
        return "Unknown Date";
      }
    }
  };

  const groupMessagesByDate = (messages: ChatMessageWithUser[]) => {
    const groups: { date: string; messages: ChatMessageWithUser[] }[] = [];
    let currentDate: string | null = null;

    messages.forEach((message) => {
      if (!message.createdAt) return;
      const dateLabel = getMessageDateLabel(message.createdAt);
      if (dateLabel !== currentDate) {
        currentDate = dateLabel;
        groups.push({ date: dateLabel, messages: [message] });
      } else {
        groups[groups.length - 1].messages.push(message);
      }
    });

    return groups;
  };

  const messageGroups = groupMessagesByDate(messages);

  const QUICK_ACTIONS = [
    {
      title: "Track Tasks",
      description: "Manage tasks, goals, and more",
      icon: CheckSquare,
      color: "bg-purple-500/10 text-purple-600 dark:text-purple-400",
      testId: "action-track-tasks",
    },
    {
      title: "Add Doc",
      description: "Take notes or create detailed documents",
      icon: FileText,
      color: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
      testId: "action-add-doc",
    },
    {
      title: "Start SyncUp",
      description: "Jump on a quick call or video call",
      icon: Video,
      color: "bg-green-500/10 text-green-600 dark:text-green-400",
      testId: "action-start-syncup",
    },
  ];

  const chatContent = !channelId ? (
    <div className="flex flex-col h-full">
      <div className="border-b bg-background px-6 py-3">
        <WorkspaceSectionSwitcher />
      </div>
      <div className="flex-1 flex items-center justify-center text-muted-foreground">
        <div className="text-center">
          <Hash className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
          <p className="text-lg">Select a channel to start chatting</p>
        </div>
      </div>
    </div>
  ) : (
    <div className="flex flex-col h-full">
      <div className="border-b bg-background px-6 py-3">
        <WorkspaceSectionSwitcher />
      </div>
      <header className="flex h-14 items-center justify-between gap-4 border-b border-border bg-background px-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            {channel?.isPrivate ? (
              <Lock className="h-4 w-4 text-muted-foreground" />
            ) : (
              <Hash className="h-4 w-4 text-muted-foreground" />
            )}
            <h1 className="text-base font-semibold" data-testid="text-channel-name">
              {channelLoading ? <Skeleton className="h-4 w-32" /> : channel?.name}
            </h1>
          </div>
          {channel?.description && (
            <>
              <Separator orientation="vertical" className="h-4" />
              <p className="text-sm text-muted-foreground">{channel.description}</p>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button 
            size="icon" 
            variant="ghost" 
            onClick={() => handleStartCall("voice")}
            data-testid="button-voice-call"
          >
            <Phone className="h-4 w-4" />
          </Button>
          <Button 
            size="icon" 
            variant="ghost" 
            onClick={() => handleStartCall("video")}
            data-testid="button-video-call"
          >
            <Video className="h-4 w-4" />
          </Button>
          <Button size="icon" variant="ghost" data-testid="button-add-people">
            <Users className="h-4 w-4" />
          </Button>
          <div className="relative w-64 hidden md:block">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search in channel..."
              className="pl-9"
              data-testid="input-channel-search"
            />
          </div>
          <Button size="icon" variant="ghost" data-testid="button-channel-settings">
            <SettingsIcon className="h-4 w-4" />
          </Button>
        </div>
      </header>

      <ScrollArea 
        className="flex-1 p-4"
        onScrollCapture={(e) => {
          // Bug #18 fix: Track if user is near bottom for auto-scroll
          const target = e.target as HTMLElement;
          const { scrollTop, scrollHeight, clientHeight } = target;
          isNearBottomRef.current = scrollHeight - scrollTop - clientHeight < 100;
        }}
      >
        <div className="max-w-4xl mx-auto space-y-6">
          {/* Quick Actions */}
          {messages.length === 0 && !messagesLoading && (
            <div className="grid gap-3 md:grid-cols-3 mb-6">
              {QUICK_ACTIONS.map((action) => (
                <button
                  key={action.title}
                  className="flex flex-col gap-2 p-4 rounded-lg border border-border hover-elevate text-left group"
                  onClick={() => action.testId === "action-start-syncup" && handleStartCall("video")}
                  data-testid={action.testId}
                >
                  <div className={`h-10 w-10 rounded-md flex items-center justify-center ${action.color}`}>
                    <action.icon className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="font-semibold text-sm mb-0.5">{action.title}</div>
                    <div className="text-xs text-muted-foreground">
                      {action.description}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}

          {messagesLoading ? (
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex gap-3">
                  <Skeleton className="h-10 w-10 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-4 w-full" />
                  </div>
                </div>
              ))}
            </div>
          ) : messages.length === 0 ? (
            <div className="text-center py-12">
              <Hash className="h-16 w-16 mx-auto mb-4 text-muted-foreground/30" />
              <h3 className="text-lg font-semibold mb-2">No messages yet</h3>
              <p className="text-sm text-muted-foreground">
                Be the first to send a message in {channel?.name}
              </p>
            </div>
          ) : (
            messageGroups.map((group, groupIdx) => (
              <div key={groupIdx} className="space-y-4">
                <div className="flex items-center gap-4 my-4">
                  <Separator className="flex-1" />
                  <Badge variant="secondary" className="text-xs">
                    {group.date}
                  </Badge>
                  <Separator className="flex-1" />
                </div>

                {group.messages.map((message) => (
                  <div
                    key={message.id}
                    className="flex gap-3 hover-elevate rounded-md p-2 -mx-2"
                    data-testid={`message-${message.id}`}
                  >
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={message.user?.profileImageUrl || undefined} />
                      <AvatarFallback>{getUserInitials(message.user)}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline gap-2 mb-1">
                        <span className="font-semibold text-sm" data-testid="text-message-author">
                          {message.user?.firstName && message.user?.lastName
                            ? `${message.user.firstName} ${message.user.lastName}`
                            : message.user?.email}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {message.createdAt ? format(new Date(message.createdAt), "h:mm a") : ""}
                        </span>
                      </div>
                      <p className="text-sm whitespace-pre-wrap" data-testid="text-message-content">
                        {message.content}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ))
          )}
          <div ref={messagesEndRef} />
        </div>
      </ScrollArea>

      <div className="border-t border-border p-4">
        <form onSubmit={handleSendMessage} className="max-w-4xl mx-auto">
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <Input
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                placeholder={`Message ${channel?.name || "channel"}...`}
                className="resize-none"
                data-testid="input-message"
                disabled={sendMessageMutation.isPending}
              />
            </div>
            <Button
              type="submit"
              size="icon"
              disabled={!messageInput.trim() || sendMessageMutation.isPending}
              data-testid="button-send-message"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </form>
      </div>
    </div>
  );

  return (
    <div className="flex h-full w-full">
      <ChatSidebar />
      {chatContent}
      <CallDialog
        open={callDialogOpen}
        onOpenChange={setCallDialogOpen}
        callType={callType}
        channelName={channel?.name || "Channel"}
        members={channelMembers}
      />
    </div>
  );
}
