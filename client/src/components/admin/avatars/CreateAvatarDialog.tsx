import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { 
  Plus,
  X,
  Upload,
  Loader2,
  Image,
  Video,
} from "lucide-react";

interface VoiceProfile {
  id: number;
  name: string;
  cloningStatus: string;
}

interface CreateAvatarDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  avatarName: string;
  setAvatarName: (name: string) => void;
  avatarDescription: string;
  setAvatarDescription: (description: string) => void;
  avatarFile: File | null;
  setAvatarFile: (file: File | null) => void;
  avatarSourceType: "image" | "video";
  setAvatarSourceType: (type: "image" | "video") => void;
  selectedVoiceProfileForAvatar: number | null;
  setSelectedVoiceProfileForAvatar: (id: number | null) => void;
  voices: VoiceProfile[];
  onCreateAvatar: () => void;
  isPending: boolean;
}

export default function CreateAvatarDialog({
  open,
  onOpenChange,
  avatarName,
  setAvatarName,
  avatarDescription,
  setAvatarDescription,
  avatarFile,
  setAvatarFile,
  avatarSourceType,
  setAvatarSourceType,
  selectedVoiceProfileForAvatar,
  setSelectedVoiceProfileForAvatar,
  voices,
  onCreateAvatar,
  isPending,
}: CreateAvatarDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Video className="w-5 h-5" />
            Create New Avatar
          </DialogTitle>
          <DialogDescription>
            Upload an image or video to create an AI-powered talking head avatar
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="avatar-name">Avatar Name</Label>
            <Input
              id="avatar-name"
              placeholder="e.g., Museum Guide, Dr. Smith"
              value={avatarName}
              onChange={(e) => setAvatarName(e.target.value)}
              data-testid="input-avatar-name"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="avatar-description">Description (optional)</Label>
            <Textarea
              id="avatar-description"
              placeholder="Brief description of this avatar..."
              value={avatarDescription}
              onChange={(e) => setAvatarDescription(e.target.value)}
              className="min-h-[60px]"
              data-testid="textarea-avatar-description"
            />
          </div>
          <div className="space-y-2">
            <Label>Source Type</Label>
            <div className="flex gap-4">
              <Button
                type="button"
                variant={avatarSourceType === "image" ? "default" : "outline"}
                onClick={() => setAvatarSourceType("image")}
                className="flex-1"
                data-testid="button-source-image"
              >
                <Image className="w-4 h-4 mr-2" />
                Image
              </Button>
              <Button
                type="button"
                variant={avatarSourceType === "video" ? "default" : "outline"}
                onClick={() => setAvatarSourceType("video")}
                className="flex-1"
                data-testid="button-source-video"
              >
                <Video className="w-4 h-4 mr-2" />
                Video
              </Button>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Upload {avatarSourceType === "image" ? "Image" : "Video"}</Label>
            <div className="border-2 border-dashed rounded-lg p-6 text-center">
              {avatarFile ? (
                <div className="flex items-center justify-center gap-2">
                  {avatarSourceType === "image" ? (
                    <Image className="w-6 h-6 text-muted-foreground" />
                  ) : (
                    <Video className="w-6 h-6 text-muted-foreground" />
                  )}
                  <span className="text-sm">{avatarFile.name}</span>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setAvatarFile(null)}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              ) : (
                <label className="cursor-pointer block">
                  <input
                    type="file"
                    className="hidden"
                    accept={avatarSourceType === "image" ? "image/*" : "video/*"}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) setAvatarFile(file);
                    }}
                    data-testid="input-avatar-file"
                  />
                  <Upload className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
                  <p className="text-sm text-muted-foreground">
                    Click to upload {avatarSourceType === "image" ? "an image" : "a video"}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {avatarSourceType === "image" 
                      ? "PNG, JPG, or WEBP up to 10MB"
                      : "MP4 or MOV up to 50MB"}
                  </p>
                </label>
              )}
            </div>
          </div>
          {voices.length > 0 && (
            <div className="space-y-2">
              <Label>Link Voice Profile (optional)</Label>
              <Select
                value={selectedVoiceProfileForAvatar?.toString() || ""}
                onValueChange={(value) => setSelectedVoiceProfileForAvatar(value ? parseInt(value) : null)}
              >
                <SelectTrigger data-testid="select-voice-profile">
                  <SelectValue placeholder="Select a voice profile" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">No voice profile</SelectItem>
                  {voices.filter((v) => v.cloningStatus === "completed").map((voice) => (
                    <SelectItem key={voice.id} value={voice.id.toString()}>
                      {voice.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Link a cloned voice to enable text-to-speech for this avatar
              </p>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            data-testid="button-cancel-avatar"
          >
            Cancel
          </Button>
          <Button
            onClick={onCreateAvatar}
            disabled={!avatarName.trim() || !avatarFile || isPending}
            data-testid="button-submit-avatar"
          >
            {isPending ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Creating...
              </>
            ) : (
              <>
                <Plus className="w-4 h-4 mr-2" />
                Create Avatar
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
