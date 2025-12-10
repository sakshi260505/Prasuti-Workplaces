import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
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
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Switch } from "@/components/ui/switch";
import { Hash, Lock, Plus, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertChatChannelSchema, type ChatChannel, type InsertChatChannel } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";

const formSchema = insertChatChannelSchema.extend({
  name: z.string().min(1, "Name is required"),
});

export function ChatSidebar() {
  const [location] = useLocation();
  const { toast } = useToast();
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const { data: workspace } = useQuery<{ id: string; name: string }>({
    queryKey: ["/api/workspaces/current"],
  });

  const { data: channels = [] } = useQuery<ChatChannel[]>({
    queryKey: ["/api/workspaces", workspace?.id, "chat/channels"],
    enabled: !!workspace?.id,
  });

  const form = useForm<InsertChatChannel>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      description: "",
      workspaceId: "",
      isPrivate: false,
      isDirect: false,
    },
  });

  // Update form workspaceId when workspace changes or becomes unavailable
  useEffect(() => {
    form.setValue("workspaceId", workspace?.id || "");
  }, [workspace?.id, form]);

  const onSubmit = async (data: InsertChatChannel) => {
    if (!workspace?.id) {
      toast({
        title: "Error",
        description: "No workspace found. Please try again.",
        variant: "destructive",
      });
      return;
    }
    try {
      await apiRequest("POST", "/api/chat/channels", {
        ...data,
        workspaceId: workspace.id,
      });

      queryClient.invalidateQueries({ queryKey: ["/api/workspaces", workspace?.id, "chat/channels"] });
      setCreateDialogOpen(false);
      form.reset();

      toast({
        title: "Success",
        description: "Channel created successfully",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to create channel",
        variant: "destructive",
      });
    }
  };

  const filteredChannels = channels.filter((channel) =>
    channel.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const publicChannels = filteredChannels.filter((c) => !c.isPrivate && !c.isDirect);
  const privateChannels = filteredChannels.filter((c) => c.isPrivate && !c.isDirect);
  const directMessages = filteredChannels.filter((c) => c.isDirect);

  return (
    <Sidebar>
      <SidebarHeader className="p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold">Chat</h2>
          <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button size="icon" variant="ghost" data-testid="button-create-channel">
                <Plus className="h-4 w-4" />
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Channel</DialogTitle>
                <DialogDescription>
                  Create a new channel for your team to collaborate
                </DialogDescription>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Name</FormLabel>
                        <FormControl>
                          <Input placeholder="general" {...field} data-testid="input-channel-name" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description (optional)</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="What's this channel about?"
                            {...field}
                            value={field.value || ""}
                            data-testid="input-channel-description"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="isPrivate"
                    render={({ field }) => (
                      <FormItem className="flex items-center justify-between rounded-lg border p-3">
                        <div className="space-y-0.5">
                          <FormLabel>Private Channel</FormLabel>
                          <div className="text-sm text-muted-foreground">
                            Only invited members can access
                          </div>
                        </div>
                        <FormControl>
                          <Switch
                            checked={field.value || false}
                            onCheckedChange={field.onChange}
                            data-testid="switch-private-channel"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  <DialogFooter>
                    <Button type="submit" data-testid="button-submit-channel">
                      Create Channel
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search channels..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
            data-testid="input-search-channels"
          />
        </div>
      </SidebarHeader>

      <SidebarContent>
        {publicChannels.length > 0 && (
          <SidebarGroup>
            <SidebarGroupLabel>Channels</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {publicChannels.map((channel) => (
                  <SidebarMenuItem key={channel.id}>
                    <SidebarMenuButton
                      asChild
                      isActive={location === `/chat/${channel.id}`}
                      data-testid={`channel-link-${channel.id}`}
                    >
                      <Link href={`/chat/${channel.id}`}>
                        <Hash className="h-4 w-4" />
                        <span>{channel.name}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}

        {privateChannels.length > 0 && (
          <SidebarGroup>
            <SidebarGroupLabel>Private Channels</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {privateChannels.map((channel) => (
                  <SidebarMenuItem key={channel.id}>
                    <SidebarMenuButton
                      asChild
                      isActive={location === `/chat/${channel.id}`}
                      data-testid={`channel-link-${channel.id}`}
                    >
                      <Link href={`/chat/${channel.id}`}>
                        <Lock className="h-4 w-4" />
                        <span>{channel.name}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}

        {directMessages.length > 0 && (
          <SidebarGroup>
            <SidebarGroupLabel>Direct Messages</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {directMessages.map((channel) => (
                  <SidebarMenuItem key={channel.id}>
                    <SidebarMenuButton
                      asChild
                      isActive={location === `/chat/${channel.id}`}
                      data-testid={`channel-link-${channel.id}`}
                    >
                      <Link href={`/chat/${channel.id}`}>
                        <Hash className="h-4 w-4" />
                        <span>{channel.name}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>
    </Sidebar>
  );
}
