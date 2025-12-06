import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { TopBar } from "@/components/top-bar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { User, Bell, Palette, Globe, UserPlus, Trash2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { ThemeToggle } from "@/components/theme-toggle";
import type { WorkspaceMember } from "@shared/schema";

function MembersSection({ workspaceId }: { workspaceId: string }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [inviteEmail, setInviteEmail] = useState("");

  const { data: members = [], isLoading } = useQuery<(WorkspaceMember & { user?: any })[]>({
    queryKey: ["/api/workspaces", workspaceId, "members"],
    enabled: !!workspaceId,
  });

  const inviteMutation = useMutation({
    mutationFn: async (email: string) => {
      return await apiRequest("POST", `/api/workspaces/${workspaceId}/members`, {
        email,
        role: "member",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/workspaces", workspaceId, "members"] });
      setInviteEmail("");
      toast({
        title: "Success",
        description: "Team member invited successfully",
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

  const removeMutation = useMutation({
    mutationFn: async (memberId: string) => {
      return await apiRequest("DELETE", `/api/workspaces/${workspaceId}/members/${memberId}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/workspaces", workspaceId, "members"] });
      toast({
        title: "Success",
        description: "Member removed from workspace",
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

  const isValidEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handleInvite = () => {
    if (inviteEmail.trim() && isValidEmail(inviteEmail)) {
      inviteMutation.mutate(inviteEmail);
    }
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case "owner":
        return "default";
      case "admin":
        return "secondary";
      default:
        return "outline";
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <Input
          placeholder="Email address"
          value={inviteEmail}
          onChange={(e) => setInviteEmail(e.target.value)}
          className="h-8 text-sm flex-1"
          data-testid="input-invite-email"
        />
        <Button
          size="sm"
          onClick={handleInvite}
          disabled={inviteMutation.isPending || !isValidEmail(inviteEmail)}
          data-testid="button-send-invite"
        >
          <UserPlus className="h-3 w-3 mr-1.5" />
          Invite
        </Button>
      </div>

      {isLoading ? (
        <div className="text-xs text-muted-foreground">Loading members...</div>
      ) : members.length > 0 ? (
        <div className="space-y-1.5">
          {members.map((member) => (
            <div
              key={member.id}
              className="flex items-center justify-between gap-2 p-2 rounded-md border border-border"
              data-testid={`member-${member.id}`}
            >
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <Avatar className="h-7 w-7">
                  <AvatarImage src={member.user?.profileImageUrl} />
                  <AvatarFallback className="text-xs">
                    {member.user?.email?.[0]?.toUpperCase() || "?"}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium truncate">
                    {member.user?.firstName && member.user?.lastName
                      ? `${member.user.firstName} ${member.user.lastName}`
                      : member.user?.email || "Unknown"}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {member.user?.email}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={getRoleColor(member.role)} className="text-xs" data-testid={`badge-role-${member.id}`}>
                  {member.role}
                </Badge>
                {member.role !== "owner" && (
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => removeMutation.mutate(member.id)}
                    data-testid={`button-remove-${member.id}`}
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-xs text-muted-foreground text-center py-3">
          No team members yet. Invite someone to collaborate!
        </div>
      )}
    </div>
  );
}

export default function Settings() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: workspace } = useQuery<{ id: string; name: string }>({
    queryKey: ["/api/workspaces/current"],
  });

  const [workspaceName, setWorkspaceName] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [taskReminders, setTaskReminders] = useState(true);
  const [weeklyDigest, setWeeklyDigest] = useState(false);

  useEffect(() => {
    if (workspace?.name) {
      setWorkspaceName(workspace.name);
    }
  }, [workspace]);

  useEffect(() => {
    if (user) {
      setFirstName(user.firstName || "");
      setLastName(user.lastName || "");
    }
  }, [user]);

  const updateWorkspaceMutation = useMutation({
    mutationFn: async (name: string) => {
      if (!workspace?.id) throw new Error("No workspace found");
      return await apiRequest("PATCH", `/api/workspaces/${workspace.id}`, {
        name,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/workspaces/current"] });
      toast({
        title: "Success",
        description: "Workspace settings updated",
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

  const updateProfileMutation = useMutation({
    mutationFn: async (data: { firstName: string; lastName: string }) => {
      return await apiRequest("PATCH", "/api/profile", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      toast({
        title: "Success",
        description: "Profile updated successfully",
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

  const handleUpdateWorkspace = () => {
    if (workspaceName.trim() && workspaceName !== workspace?.name) {
      updateWorkspaceMutation.mutate(workspaceName);
    }
  };

  const handleUpdateProfile = () => {
    if (firstName.trim() || lastName.trim()) {
      updateProfileMutation.mutate({ firstName, lastName });
    }
  };

  const handleNotificationChange = (setting: string, value: boolean) => {
    // For now, just update local state. In a real app, this would persist to backend
    switch (setting) {
      case 'email':
        setEmailNotifications(value);
        break;
      case 'reminders':
        setTaskReminders(value);
        break;
      case 'digest':
        setWeeklyDigest(value);
        break;
    }
    toast({
      title: "Preference saved",
      description: `${setting} notifications ${value ? 'enabled' : 'disabled'}`,
    });
  };

  return (
    <div className="flex flex-col h-screen">
      <TopBar breadcrumbs={[{ label: "Settings" }]} />

      <div className="flex-1 overflow-y-auto p-3">
        <div className="max-w-4xl mx-auto space-y-3">
          <div>
            <h1 className="text-lg font-semibold">Settings</h1>
            <p className="text-xs text-muted-foreground">
              Manage your account and workspace preferences
            </p>
          </div>

          <Tabs defaultValue="profile" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="profile" className="text-xs" data-testid="tab-profile">
                <User className="h-3 w-3 mr-1.5" />
                Profile
              </TabsTrigger>
              <TabsTrigger value="workspace" className="text-xs" data-testid="tab-workspace">
                <Globe className="h-3 w-3 mr-1.5" />
                Workspace
              </TabsTrigger>
              <TabsTrigger value="notifications" className="text-xs" data-testid="tab-notifications">
                <Bell className="h-3 w-3 mr-1.5" />
                Notifications
              </TabsTrigger>
              <TabsTrigger value="appearance" className="text-xs" data-testid="tab-appearance">
                <Palette className="h-3 w-3 mr-1.5" />
                Appearance
              </TabsTrigger>
            </TabsList>

            <TabsContent value="profile" className="space-y-3 mt-3">
              <Card className="p-4">
                <h3 className="text-sm font-semibold mb-3">Profile Information</h3>
                <div className="space-y-4">
                  <div className="flex items-center gap-4 flex-wrap">
                    <Avatar className="h-16 w-16">
                      <AvatarImage src={user?.profileImageUrl || undefined} />
                      <AvatarFallback>
                        {user?.firstName?.[0]}{user?.lastName?.[0]}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">
                        {user?.firstName} {user?.lastName}
                      </p>
                      <p className="text-xs text-muted-foreground">{user?.email}</p>
                    </div>
                  </div>

                  <Separator />

                  <div className="grid gap-3">
                    <div className="grid gap-1.5">
                      <Label htmlFor="firstName" className="text-xs">First Name</Label>
                      <Input
                        id="firstName"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        className="h-8 text-sm"
                        data-testid="input-first-name"
                      />
                    </div>
                    <div className="grid gap-1.5">
                      <Label htmlFor="lastName" className="text-xs">Last Name</Label>
                      <Input
                        id="lastName"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        className="h-8 text-sm"
                        data-testid="input-last-name"
                      />
                    </div>
                    <div className="grid gap-1.5">
                      <Label htmlFor="email" className="text-xs">Email</Label>
                      <Input
                        id="email"
                        type="email"
                        value={user?.email || ""}
                        className="h-8 text-sm"
                        disabled
                        data-testid="input-email"
                      />
                    </div>
                  </div>

                  <Button 
                    size="sm" 
                    onClick={handleUpdateProfile}
                    disabled={updateProfileMutation.isPending}
                    data-testid="button-save-profile"
                  >
                    {updateProfileMutation.isPending ? "Saving..." : "Save Changes"}
                  </Button>
                </div>
              </Card>
            </TabsContent>

            <TabsContent value="workspace" className="space-y-3 mt-3">
              <Card className="p-4">
                <h3 className="text-sm font-semibold mb-3">Workspace Settings</h3>
                <div className="space-y-4">
                  <div className="grid gap-1.5">
                    <Label htmlFor="workspaceName" className="text-xs">Workspace Name</Label>
                    <Input
                      id="workspaceName"
                      value={workspaceName}
                      onChange={(e) => setWorkspaceName(e.target.value)}
                      placeholder="Enter workspace name"
                      className="h-8 text-sm"
                      data-testid="input-workspace-name"
                    />
                  </div>

                  <Button
                    size="sm"
                    onClick={handleUpdateWorkspace}
                    disabled={updateWorkspaceMutation.isPending}
                    data-testid="button-save-workspace"
                  >
                    {updateWorkspaceMutation.isPending ? "Saving..." : "Save Changes"}
                  </Button>

                  <Separator />

                  <div className="space-y-2">
                    <h4 className="text-xs font-medium">Workspace Members</h4>
                    <p className="text-xs text-muted-foreground">
                      Team members who can access this workspace
                    </p>
                    {workspace && <MembersSection workspaceId={workspace.id} />}
                  </div>
                </div>
              </Card>
            </TabsContent>

            <TabsContent value="notifications" className="space-y-3 mt-3">
              <Card className="p-4">
                <h3 className="text-sm font-semibold mb-3">Notification Preferences</h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="space-y-0.5">
                      <Label className="text-xs font-medium">Email Notifications</Label>
                      <p className="text-xs text-muted-foreground">
                        Receive emails about task updates and mentions
                      </p>
                    </div>
                    <Switch
                      checked={emailNotifications}
                      onCheckedChange={(v) => handleNotificationChange('email', v)}
                      data-testid="switch-email-notifications"
                    />
                  </div>

                  <Separator />

                  <div className="flex items-center justify-between gap-2">
                    <div className="space-y-0.5">
                      <Label className="text-xs font-medium">Task Reminders</Label>
                      <p className="text-xs text-muted-foreground">
                        Get reminded about upcoming due dates
                      </p>
                    </div>
                    <Switch
                      checked={taskReminders}
                      onCheckedChange={(v) => handleNotificationChange('reminders', v)}
                      data-testid="switch-task-reminders"
                    />
                  </div>

                  <Separator />

                  <div className="flex items-center justify-between gap-2">
                    <div className="space-y-0.5">
                      <Label className="text-xs font-medium">Weekly Digest</Label>
                      <p className="text-xs text-muted-foreground">
                        Receive a weekly summary of your activity
                      </p>
                    </div>
                    <Switch
                      checked={weeklyDigest}
                      onCheckedChange={(v) => handleNotificationChange('digest', v)}
                      data-testid="switch-weekly-digest"
                    />
                  </div>
                </div>
              </Card>
            </TabsContent>

            <TabsContent value="appearance" className="space-y-3 mt-3">
              <Card className="p-4">
                <h3 className="text-sm font-semibold mb-3">Appearance</h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="space-y-0.5">
                      <Label className="text-xs font-medium">Theme</Label>
                      <p className="text-xs text-muted-foreground">
                        Choose between light and dark mode
                      </p>
                    </div>
                    <ThemeToggle />
                  </div>

                  <Separator />

                  <div className="space-y-2">
                    <Label className="text-xs font-medium">Density</Label>
                    <p className="text-xs text-muted-foreground">
                      Adjust spacing and element sizes
                    </p>
                    {/* TODO: Implement density settings functionality - currently visual only */}
                    <div className="grid grid-cols-3 gap-2 mt-2">
                      <Button variant="outline" size="sm" data-testid="button-density-compact">
                        Compact
                      </Button>
                      <Button variant="secondary" size="sm" data-testid="button-density-normal">
                        Normal
                      </Button>
                      <Button variant="outline" size="sm" data-testid="button-density-comfortable">
                        Comfortable
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
