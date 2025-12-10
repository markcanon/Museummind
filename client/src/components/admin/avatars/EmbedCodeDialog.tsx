import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { 
  Video,
  Radio,
  Code,
  Copy,
} from "lucide-react";

interface Avatar {
  id: number;
  name: string;
}

interface EmbedCodeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedAvatar: Avatar | null;
}

export default function EmbedCodeDialog({
  open,
  onOpenChange,
  selectedAvatar,
}: EmbedCodeDialogProps) {
  const { toast } = useToast();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Code className="w-5 h-5" />
            Embed Avatar: {selectedAvatar?.name}
          </DialogTitle>
          <DialogDescription>
            Copy embed code to display this avatar on your website
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <Video className="w-4 h-4" />
              Static Video Embed
            </Label>
            <p className="text-xs text-muted-foreground">
              Embed pre-generated Q&A videos on your website
            </p>
            <div className="relative">
              <pre className="bg-muted p-3 rounded-lg text-xs overflow-x-auto">
                {`<iframe 
  src="${window.location.origin}/embed/avatar/${selectedAvatar?.id}/video?autoplay=true"
  width="400" 
  height="300"
  frameborder="0"
  allow="autoplay"
></iframe>`}
              </pre>
              <Button
                size="sm"
                variant="ghost"
                className="absolute top-2 right-2"
                onClick={() => {
                  navigator.clipboard.writeText(`<iframe src="${window.location.origin}/embed/avatar/${selectedAvatar?.id}/video?autoplay=true" width="400" height="300" frameborder="0" allow="autoplay"></iframe>`);
                  toast({ title: "Copied", description: "Embed code copied to clipboard" });
                }}
                data-testid="button-copy-video-embed"
              >
                <Copy className="w-4 h-4" />
              </Button>
            </div>
          </div>

          <Separator />

          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <Radio className="w-4 h-4" />
              Interactive Streaming Widget
            </Label>
            <p className="text-xs text-muted-foreground">
              Enable visitors to ask questions and receive live avatar responses
            </p>
            <div className="relative">
              <pre className="bg-muted p-3 rounded-lg text-xs overflow-x-auto">
                {`<script 
  src="${window.location.origin}/embed/streaming-widget.js" 
  data-avatar-id="${selectedAvatar?.id}"
  data-theme="light"
></script>`}
              </pre>
              <Button
                size="sm"
                variant="ghost"
                className="absolute top-2 right-2"
                onClick={() => {
                  navigator.clipboard.writeText(`<script src="${window.location.origin}/embed/streaming-widget.js" data-avatar-id="${selectedAvatar?.id}" data-theme="light"></script>`);
                  toast({ title: "Copied", description: "Streaming widget code copied to clipboard" });
                }}
                data-testid="button-copy-streaming-embed"
              >
                <Copy className="w-4 h-4" />
              </Button>
            </div>
          </div>

          <div className="bg-muted/50 p-4 rounded-lg space-y-2">
            <h4 className="text-sm font-medium">Widget Configuration</h4>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-muted-foreground">data-theme</span>
                <p>"light" or "dark"</p>
              </div>
              <div>
                <span className="text-muted-foreground">data-position</span>
                <p>"bottom-right", "bottom-left"</p>
              </div>
              <div>
                <span className="text-muted-foreground">data-autostart</span>
                <p>"true" or "false"</p>
              </div>
              <div>
                <span className="text-muted-foreground">data-language</span>
                <p>"en", "es", "fr", etc.</p>
              </div>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
