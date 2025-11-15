import { useState, useEffect } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Phone, Video, Mic, MicOff, VideoOff, PhoneOff, Users } from "lucide-react";
import type { User } from "@shared/schema";

interface CallDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  callType: "voice" | "video";
  channelName: string;
  members?: User[];
}

export function CallDialog({
  open,
  onOpenChange,
  callType,
  channelName,
  members = [],
}: CallDialogProps) {
  const [callState, setCallState] = useState<"connecting" | "connected">("connecting");
  const [duration, setDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOn, setIsVideoOn] = useState(callType === "video");

  useEffect(() => {
    if (!open) {
      setCallState("connecting");
      setDuration(0);
      setIsMuted(false);
      setIsVideoOn(callType === "video");
      return;
    }

    const connectTimer = setTimeout(() => {
      setCallState("connected");
    }, 2000);

    return () => clearTimeout(connectTimer);
  }, [open, callType]);

  useEffect(() => {
    if (!open || callState !== "connected") return;

    const interval = setInterval(() => {
      setDuration((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [open, callState]);

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const handleEndCall = () => {
    onOpenChange(false);
  };

  const getUserInitials = (user: User) => {
    const first = user.firstName?.[0] || "";
    const last = user.lastName?.[0] || "";
    return (first + last) || user.email?.[0]?.toUpperCase() || "?";
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl p-0 gap-0">
        <div className="flex flex-col h-[500px]">
          {/* Header */}
          <div className="px-6 py-4 border-b">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {callType === "video" ? (
                  <Video className="h-5 w-5 text-primary" />
                ) : (
                  <Phone className="h-5 w-5 text-primary" />
                )}
                <div>
                  <h2 className="text-base font-semibold" data-testid="text-call-channel">
                    {channelName}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {callType === "video" ? "Video call" : "Voice call"}
                  </p>
                </div>
              </div>
              {callState === "connected" && (
                <Badge variant="secondary" className="font-mono" data-testid="text-call-duration">
                  {formatDuration(duration)}
                </Badge>
              )}
            </div>
          </div>

          {/* Call area */}
          <div className="flex-1 flex items-center justify-center bg-muted/20 relative">
            {callState === "connecting" ? (
              <div className="text-center" data-testid="status-connecting">
                <div className="mb-4 relative">
                  <div className="h-24 w-24 rounded-full bg-primary/20 animate-pulse mx-auto" />
                  {callType === "video" ? (
                    <Video className="h-12 w-12 text-primary absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                  ) : (
                    <Phone className="h-12 w-12 text-primary absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                  )}
                </div>
                <p className="text-sm font-medium">Connecting...</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Waiting for others to join
                </p>
              </div>
            ) : (
              <div className="w-full h-full p-6">
                {callType === "video" ? (
                  <div className="h-full bg-gradient-to-br from-primary/10 to-primary/5 rounded-lg border flex items-center justify-center relative">
                    {isVideoOn ? (
                      <div className="text-center">
                        <Video className="h-16 w-16 text-muted-foreground/50 mx-auto mb-4" />
                        <p className="text-sm text-muted-foreground">
                          Video call active
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {members.length || 1} participant{members.length !== 1 ? 's' : ''}
                        </p>
                      </div>
                    ) : (
                      <div className="text-center">
                        <VideoOff className="h-16 w-16 text-muted-foreground/50 mx-auto mb-4" />
                        <p className="text-sm text-muted-foreground">
                          Camera is off
                        </p>
                      </div>
                    )}
                    
                    {/* Participants overlay */}
                    <div className="absolute top-4 right-4">
                      <div className="flex items-center gap-2 bg-background/80 backdrop-blur-sm rounded-full px-3 py-2 border">
                        <Users className="h-4 w-4" />
                        <span className="text-xs font-medium">{members.length || 1}</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center">
                    <div className="grid grid-cols-2 gap-4 mb-6">
                      {members.slice(0, 4).map((member, idx) => (
                        <div key={member.id || idx} className="text-center">
                          <Avatar className="h-20 w-20 mx-auto mb-2 border-2 border-primary/20">
                            <AvatarImage src={member.profileImageUrl || undefined} />
                            <AvatarFallback className="text-lg">
                              {getUserInitials(member)}
                            </AvatarFallback>
                          </Avatar>
                          <p className="text-sm font-medium">
                            {member.firstName && member.lastName
                              ? `${member.firstName} ${member.lastName}`
                              : member.email}
                          </p>
                          {!isMuted && (
                            <div className="flex items-center justify-center gap-1 mt-1">
                              <div className="h-1 w-1 bg-primary rounded-full animate-pulse" />
                              <span className="text-xs text-muted-foreground">Speaking</span>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                    {members.length > 4 && (
                      <Badge variant="secondary" className="mb-4">
                        +{members.length - 4} more
                      </Badge>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Controls */}
          <div className="px-6 py-4 border-t bg-background">
            <div className="flex items-center justify-center gap-3">
              <Button
                size="icon"
                variant={isMuted ? "destructive" : "secondary"}
                className="h-12 w-12 rounded-full"
                onClick={() => setIsMuted(!isMuted)}
                disabled={callState !== "connected"}
                data-testid="button-toggle-mute"
              >
                {isMuted ? (
                  <MicOff className="h-5 w-5" />
                ) : (
                  <Mic className="h-5 w-5" />
                )}
              </Button>

              {callType === "video" && (
                <Button
                  size="icon"
                  variant={isVideoOn ? "secondary" : "destructive"}
                  className="h-12 w-12 rounded-full"
                  onClick={() => setIsVideoOn(!isVideoOn)}
                  disabled={callState !== "connected"}
                  data-testid="button-toggle-video"
                >
                  {isVideoOn ? (
                    <Video className="h-5 w-5" />
                  ) : (
                    <VideoOff className="h-5 w-5" />
                  )}
                </Button>
              )}

              <Button
                size="icon"
                variant="destructive"
                className="h-14 w-14 rounded-full"
                onClick={handleEndCall}
                data-testid="button-end-call"
              >
                <PhoneOff className="h-6 w-6" />
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
