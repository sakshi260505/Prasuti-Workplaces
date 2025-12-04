import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { 
  Video, 
  Link as LinkIcon, 
  Play, 
  X, 
  Edit2, 
  Check,
  ExternalLink,
  Clock,
  Calendar
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

interface DailyCallCardProps {
  className?: string;
}

export function DailyCallCard({ className }: DailyCallCardProps) {
  const { toast } = useToast();
  const [meetLink, setMeetLink] = useState("");
  const [inputValue, setInputValue] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [callLauncherOpen, setCallLauncherOpen] = useState(false);

  useEffect(() => {
    const savedLink = localStorage.getItem("dailyCallMeetLink");
    if (savedLink) {
      setMeetLink(savedLink);
      setInputValue(savedLink);
    }
  }, []);

  const isValidMeetLink = (link: string) => {
    const meetPatterns = [
      /^https?:\/\/meet\.google\.com\/[a-z]{3}-[a-z]{4}-[a-z]{3}/i,
      /^https?:\/\/meet\.google\.com\/[a-zA-Z0-9-]+/i,
    ];
    return meetPatterns.some(pattern => pattern.test(link));
  };

  const handleSaveLink = () => {
    const trimmedLink = inputValue.trim();
    
    if (!trimmedLink) {
      localStorage.removeItem("dailyCallMeetLink");
      setMeetLink("");
      setIsEditing(false);
      toast({
        title: "Link removed",
        description: "Daily call link has been removed.",
      });
      return;
    }

    if (!isValidMeetLink(trimmedLink)) {
      toast({
        title: "Invalid link",
        description: "Please enter a valid Google Meet link.",
        variant: "destructive",
      });
      return;
    }

    localStorage.setItem("dailyCallMeetLink", trimmedLink);
    setMeetLink(trimmedLink);
    setIsEditing(false);
    toast({
      title: "Link saved",
      description: "Your daily call link has been saved.",
    });
  };

  const handleJoinCall = () => {
    if (!meetLink) {
      toast({
        title: "No link set",
        description: "Please add a Google Meet link first.",
        variant: "destructive",
      });
      return;
    }
    window.open(meetLink, "_blank");
    toast({
      title: "Opening Google Meet",
      description: "Your call is opening in a new tab.",
    });
  };

  const handleOpenLauncher = () => {
    if (!meetLink) {
      toast({
        title: "No link set",
        description: "Please add a Google Meet link first.",
        variant: "destructive",
      });
      return;
    }
    setCallLauncherOpen(true);
  };

  const handleJoinFromLauncher = () => {
    window.open(meetLink, "_blank");
    setCallLauncherOpen(false);
    toast({
      title: "Opening Google Meet",
      description: "Your call has opened in a new tab.",
    });
  };

  const getMeetingCode = () => {
    try {
      const match = meetLink.match(/meet\.google\.com\/([a-zA-Z0-9-]+)/);
      return match ? match[1] : meetLink;
    } catch {
      return meetLink;
    }
  };

  const getCurrentTime = () => {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const getCurrentDate = () => {
    return new Date().toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' });
  };

  return (
    <>
      <Card className={cn("overflow-hidden", className)}>
        <div className="p-4 border-b border-border flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Video className="h-5 w-5 text-primary" />
            <h2 className="font-semibold">Daily Call</h2>
          </div>
          {meetLink && !isEditing && (
            <Badge variant="secondary" className="text-xs">
              Ready
            </Badge>
          )}
        </div>
        
        <div className="p-4 space-y-4">
          {isEditing || !meetLink ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <LinkIcon className="h-4 w-4 text-muted-foreground shrink-0" />
                <Input
                  placeholder="Paste Google Meet link..."
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      handleSaveLink();
                    }
                  }}
                  data-testid="input-meet-link"
                />
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  onClick={handleSaveLink}
                  className="gap-2"
                  data-testid="button-save-link"
                >
                  <Check className="h-4 w-4" />
                  Save
                </Button>
                {meetLink && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setInputValue(meetLink);
                      setIsEditing(false);
                    }}
                    data-testid="button-cancel-edit"
                  >
                    Cancel
                  </Button>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                Add your recurring daily standup or team call link
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/50">
                <LinkIcon className="h-4 w-4 text-muted-foreground shrink-0" />
                <span className="text-sm truncate flex-1">{getMeetingCode()}</span>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-7 w-7 shrink-0"
                  onClick={() => setIsEditing(true)}
                  data-testid="button-edit-link"
                >
                  <Edit2 className="h-3 w-3" />
                </Button>
              </div>
              
              <div className="flex items-center gap-2">
                <Button
                  className="flex-1 gap-2"
                  onClick={handleJoinCall}
                  data-testid="button-join-call"
                >
                  <Play className="h-4 w-4" />
                  Join Call
                </Button>
                <Button
                  size="icon"
                  variant="outline"
                  onClick={handleOpenLauncher}
                  data-testid="button-open-launcher"
                >
                  <Video className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </Card>

      <Dialog open={callLauncherOpen} onOpenChange={setCallLauncherOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Video className="h-5 w-5 text-primary" />
              Daily Call
            </DialogTitle>
            <DialogDescription>
              Join your daily standup meeting
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-6">
            <div className="text-center py-4">
              <div className="h-20 w-20 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                <Video className="h-10 w-10 text-primary" />
              </div>
              <div className="flex items-center justify-center gap-4 text-sm text-muted-foreground mb-2">
                <span className="flex items-center gap-1">
                  <Clock className="h-4 w-4" />
                  {getCurrentTime()}
                </span>
                <span className="flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  {getCurrentDate()}
                </span>
              </div>
            </div>
            
            <div className="space-y-3">
              <div className="flex items-center gap-2 p-3 rounded-lg bg-muted/50">
                <LinkIcon className="h-4 w-4 text-muted-foreground shrink-0" />
                <span className="text-sm truncate flex-1">{getMeetingCode()}</span>
              </div>
              
              <Button
                className="w-full gap-2"
                size="lg"
                onClick={handleJoinFromLauncher}
                data-testid="button-join-from-launcher"
              >
                <ExternalLink className="h-5 w-5" />
                Join Now
              </Button>
            </div>
            
            <div className="flex justify-end gap-2 pt-2 border-t">
              <Button
                variant="outline"
                onClick={() => setCallLauncherOpen(false)}
                data-testid="button-close-launcher"
              >
                <X className="h-4 w-4 mr-2" />
                Close
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
