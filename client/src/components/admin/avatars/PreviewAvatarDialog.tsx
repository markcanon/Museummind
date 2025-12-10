import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { 
  Mic,
  Loader2,
  Video,
  ExternalLink,
  PlayCircle,
} from "lucide-react";
import type { UseMutationResult } from "@tanstack/react-query";

interface Avatar {
  id: number;
  name: string;
  description: string | null;
  sourceType: string;
  sourceUrl: string | null;
  voiceProfileId: number | null;
}

interface VoiceProfile {
  id: number;
  name: string;
  cloningStatus: string;
}

interface AvatarPreview {
  id: number;
  avatarId: number;
  textPrompt: string;
  status: string;
  mediaUrl: string | null;
}

interface PreviewAvatarDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedAvatar: Avatar | null;
  setSelectedAvatar: (avatar: Avatar | null) => void;
  previewText: string;
  setPreviewText: (text: string) => void;
  voices: VoiceProfile[];
  generatePreviewMutation: UseMutationResult<any, any, { avatarId: number; textPrompt: string; voiceProfileId?: number }, unknown>;
  avatarPreviews: AvatarPreview[];
}

export default function PreviewAvatarDialog({
  open,
  onOpenChange,
  selectedAvatar,
  setSelectedAvatar,
  previewText,
  setPreviewText,
  voices,
  generatePreviewMutation,
  avatarPreviews,
}: PreviewAvatarDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <PlayCircle className="w-5 h-5" />
            Preview Avatar: {selectedAvatar?.name}
          </DialogTitle>
          <DialogDescription>
            Generate a preview video with your avatar speaking custom text
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="flex items-start gap-4">
            <div className="w-24 h-24 rounded-lg bg-muted flex items-center justify-center overflow-hidden shrink-0">
              {selectedAvatar?.sourceUrl ? (
                <img 
                  src={selectedAvatar.sourceUrl} 
                  alt={selectedAvatar.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <Video className="w-10 h-10 text-muted-foreground" />
              )}
            </div>
            <div className="flex-1">
              <h4 className="font-medium">{selectedAvatar?.name}</h4>
              <p className="text-sm text-muted-foreground">{selectedAvatar?.description || "No description"}</p>
              <div className="flex items-center gap-2 mt-2">
                <Badge variant="outline">{selectedAvatar?.sourceType}</Badge>
                {selectedAvatar?.voiceProfileId && (
                  <Badge variant="secondary" className="flex items-center gap-1">
                    <Mic className="w-3 h-3" />
                    Voice linked
                  </Badge>
                )}
              </div>
            </div>
          </div>

          <Separator />

          <div className="space-y-2">
            <Label>Text to Speak</Label>
            <Textarea
              value={previewText}
              onChange={(e) => setPreviewText(e.target.value)}
              placeholder="Enter the text you want the avatar to speak..."
              className="min-h-[100px]"
              data-testid="textarea-preview-text"
            />
            <p className="text-xs text-muted-foreground">
              Keep text under 500 characters for best results
            </p>
          </div>

          {voices.length > 0 && (
            <div className="space-y-2">
              <Label>Voice Profile</Label>
              <Select
                value={selectedAvatar?.voiceProfileId?.toString() || ""}
                onValueChange={(value) => {
                  if (selectedAvatar) {
                    setSelectedAvatar({ ...selectedAvatar, voiceProfileId: value ? parseInt(value) : null });
                  }
                }}
              >
                <SelectTrigger data-testid="select-preview-voice">
                  <SelectValue placeholder="Select voice" />
                </SelectTrigger>
                <SelectContent>
                  {voices.filter((v) => v.cloningStatus === "completed").map((voice) => (
                    <SelectItem key={voice.id} value={voice.id.toString()}>
                      {voice.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {avatarPreviews.length > 0 && (
            <div className="space-y-2">
              <Label>Recent Previews</Label>
              <div className="border rounded-lg divide-y max-h-[200px] overflow-y-auto">
                {avatarPreviews.filter((p) => p.avatarId === selectedAvatar?.id).map((preview) => (
                  <div key={preview.id} className="p-3 flex items-center justify-between">
                    <div className="flex-1">
                      <p className="text-sm line-clamp-1">{preview.textPrompt}</p>
                      <Badge variant={
                        preview.status === 'ready' ? 'default' :
                        preview.status === 'processing' ? 'secondary' :
                        preview.status === 'failed' ? 'destructive' : 'outline'
                      } className="text-xs mt-1">
                        {preview.status === 'processing' && <Loader2 className="w-3 h-3 mr-1 animate-spin" />}
                        {preview.status}
                      </Badge>
                    </div>
                    {preview.status === 'ready' && preview.mediaUrl && (
                      <Button size="sm" variant="ghost" onClick={() => window.open(preview.mediaUrl!, '_blank')}>
                        <ExternalLink className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Close
          </Button>
          <Button
            onClick={() => {
              if (selectedAvatar && previewText.trim()) {
                generatePreviewMutation.mutate({
                  avatarId: selectedAvatar.id,
                  textPrompt: previewText,
                  voiceProfileId: selectedAvatar.voiceProfileId || undefined
                });
              }
            }}
            disabled={!previewText.trim() || generatePreviewMutation.isPending}
            data-testid="button-generate-preview"
          >
            {generatePreviewMutation.isPending ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <PlayCircle className="w-4 h-4 mr-2" />
                Generate Preview
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
