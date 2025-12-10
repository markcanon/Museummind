import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { 
  Loader2,
  Video,
  Radio,
  Send,
} from "lucide-react";

interface Avatar {
  id: number;
  name: string;
  voiceProfileId: number | null;
}

interface StreamingSessionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedAvatar: Avatar | null;
  streamingEnabled: boolean;
  setStreamingEnabled: (enabled: boolean) => void;
}

export default function StreamingSessionDialog({
  open,
  onOpenChange,
  selectedAvatar,
  streamingEnabled,
  setStreamingEnabled,
}: StreamingSessionDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Radio className="w-5 h-5" />
            Live Streaming: {selectedAvatar?.name}
          </DialogTitle>
          <DialogDescription>
            Start an interactive streaming session with your avatar
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div className="flex items-center gap-3">
              <div className={`w-3 h-3 rounded-full ${streamingEnabled ? 'bg-green-500 animate-pulse' : 'bg-muted'}`} />
              <div>
                <p className="font-medium">Streaming Status</p>
                <p className="text-sm text-muted-foreground">
                  {streamingEnabled ? "Live session active" : "No active session"}
                </p>
              </div>
            </div>
            <Switch
              checked={streamingEnabled}
              onCheckedChange={setStreamingEnabled}
              data-testid="switch-streaming-modal"
            />
          </div>

          <div className="aspect-video bg-muted rounded-lg flex items-center justify-center">
            {streamingEnabled ? (
              <div className="text-center">
                <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">Connecting to streaming session...</p>
                <p className="text-xs text-muted-foreground mt-1">HeyGen Interactive Avatar API integration pending</p>
              </div>
            ) : (
              <div className="text-center">
                <Video className="w-12 h-12 mx-auto mb-2 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">Enable streaming to start a live session</p>
                <p className="text-xs text-muted-foreground mt-1">Visitors can ask questions in real-time</p>
              </div>
            )}
          </div>

          {streamingEnabled && (
            <div className="space-y-2">
              <Label>Ask a Question</Label>
              <div className="flex gap-2">
                <Input
                  placeholder="Type a question for the avatar..."
                  className="flex-1"
                  data-testid="input-streaming-question"
                />
                <Button data-testid="button-send-question">
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}

          <div className="bg-muted/50 p-4 rounded-lg space-y-2">
            <h4 className="text-sm font-medium">Session Information</h4>
            <div className="grid grid-cols-3 gap-3 text-sm">
              <div>
                <span className="text-muted-foreground">Avatar</span>
                <p>{selectedAvatar?.name}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Voice</span>
                <p>{selectedAvatar?.voiceProfileId ? "Linked" : "Default"}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Duration</span>
                <p>0:00</p>
              </div>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => {
            setStreamingEnabled(false);
            onOpenChange(false);
          }}>
            End Session
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
