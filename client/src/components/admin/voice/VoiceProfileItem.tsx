import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import {
  Play,
  Pause,
  Trash2,
  Loader2,
  Star
} from "lucide-react";

interface VoiceProfile {
  id: number;
  name: string;
  description: string | null;
  audioFileUrl: string | null;
  audioFileName: string | null;
  elevenLabsVoiceId: string | null;
  cloningStatus: string;
  cloningError: string | null;
  stability: string | null;
  similarityBoost: string | null;
  style: string | null;
  speed: string | null;
  useSpeakerBoost: boolean | null;
  isDefault: boolean;
  usageCount: number;
  createdAt: string;
}

interface VoiceProfileItemProps {
  voice: VoiceProfile;
  ttsText: string;
  onTtsTextChange: (text: string) => void;
  isPlaying: boolean;
  selectedVoice: number | null;
  onClone: (id: number) => void;
  onDelete: (id: number) => void;
  onSetDefault: (id: number) => void;
  onUpdateSettings: (id: number, settings: { stability?: number; similarityBoost?: number; style?: number; speed?: number; useSpeakerBoost?: boolean }) => void;
  onPlayTTS: (id: number) => void;
  isClonePending: boolean;
  isDeletePending: boolean;
  isSetDefaultPending: boolean;
}

export default function VoiceProfileItem({
  voice,
  ttsText,
  onTtsTextChange,
  isPlaying,
  selectedVoice,
  onClone,
  onDelete,
  onSetDefault,
  onUpdateSettings,
  onPlayTTS,
  isClonePending,
  isDeletePending,
  isSetDefaultPending
}: VoiceProfileItemProps) {
  return (
    <div 
      className="border rounded-lg p-4"
      data-testid={`voice-profile-main-${voice.id}`}
    >
      <div className="flex items-start justify-between mb-3">
        <div>
          <div className="flex items-center gap-2">
            <h4 className="font-medium">{voice.name}</h4>
            {voice.isDefault && (
              <Badge variant="secondary" className="text-xs">
                <Star className="w-3 h-3 mr-1" />
                Default
              </Badge>
            )}
            <Badge 
              variant={
                voice.cloningStatus === "completed" ? "default" :
                voice.cloningStatus === "processing" ? "secondary" :
                voice.cloningStatus === "failed" ? "destructive" : "outline"
              }
            >
              {voice.cloningStatus}
            </Badge>
          </div>
          {voice.description && (
            <p className="text-sm text-muted-foreground mt-1">{voice.description}</p>
          )}
          <p className="text-xs text-muted-foreground mt-1">
            Used {voice.usageCount} times
          </p>
        </div>
        <div className="flex items-center gap-2">
          {voice.cloningStatus === "pending" && (
            <Button
              size="sm"
              onClick={() => onClone(voice.id)}
              disabled={isClonePending}
              data-testid={`button-clone-main-${voice.id}`}
            >
              {isClonePending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                "Clone Voice"
              )}
            </Button>
          )}
          {!voice.isDefault && voice.cloningStatus === "completed" && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => onSetDefault(voice.id)}
              disabled={isSetDefaultPending}
              data-testid={`button-default-main-${voice.id}`}
            >
              Set Default
            </Button>
          )}
          <Button
            size="icon"
            variant="ghost"
            onClick={() => onDelete(voice.id)}
            disabled={isDeletePending}
            data-testid={`button-delete-main-${voice.id}`}
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {voice.cloningStatus === "completed" && (
        <div className="space-y-4 mt-4 pt-4 border-t">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label className="text-xs">Stability: {parseFloat(voice.stability || "0.5").toFixed(2)}</Label>
              <Slider
                value={[parseFloat(voice.stability || "0.5") * 100]}
                min={0}
                max={100}
                step={1}
                onValueCommit={(value) => onUpdateSettings(voice.id, { stability: value[0] / 100 })}
                data-testid={`slider-stability-main-${voice.id}`}
              />
              <p className="text-xs text-muted-foreground">Higher = more consistent</p>
            </div>
            <div className="space-y-2">
              <Label className="text-xs">Similarity: {parseFloat(voice.similarityBoost || "0.75").toFixed(2)}</Label>
              <Slider
                value={[parseFloat(voice.similarityBoost || "0.75") * 100]}
                min={0}
                max={100}
                step={1}
                onValueCommit={(value) => onUpdateSettings(voice.id, { similarityBoost: value[0] / 100 })}
                data-testid={`slider-similarity-main-${voice.id}`}
              />
              <p className="text-xs text-muted-foreground">Higher = closer to original</p>
            </div>
            <div className="space-y-2">
              <Label className="text-xs">Style: {parseFloat(voice.style || "0").toFixed(2)}</Label>
              <Slider
                value={[parseFloat(voice.style || "0") * 100]}
                min={0}
                max={100}
                step={1}
                onValueCommit={(value) => onUpdateSettings(voice.id, { style: value[0] / 100 })}
                data-testid={`slider-style-main-${voice.id}`}
              />
              <p className="text-xs text-muted-foreground">Higher = more expressive</p>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-xs">Speed: {parseFloat(voice.speed || "1.0").toFixed(2)}x</Label>
              <Slider
                value={[(parseFloat(voice.speed || "1.0") - 0.25) / 3.75 * 100]}
                min={0}
                max={100}
                step={1}
                onValueCommit={(value) => onUpdateSettings(voice.id, { speed: (value[0] / 100) * 3.75 + 0.25 })}
                data-testid={`slider-speed-main-${voice.id}`}
              />
              <p className="text-xs text-muted-foreground">Range: 0.25x (slow) to 4.0x (fast)</p>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-xs">Speaker Boost</Label>
                <Switch
                  checked={voice.useSpeakerBoost ?? true}
                  onCheckedChange={(checked) => onUpdateSettings(voice.id, { useSpeakerBoost: checked })}
                  data-testid={`switch-speaker-boost-main-${voice.id}`}
                />
              </div>
              <p className="text-xs text-muted-foreground">Enhances similarity to original voice. Keep enabled for best results.</p>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t">
            <Label className="text-xs font-medium">Quick Presets</Label>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => onUpdateSettings(voice.id, { stability: 0.75, similarityBoost: 0.5, style: 0, speed: 1.0 })}
                data-testid={`preset-consistent-main-${voice.id}`}
              >
                Consistent
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => onUpdateSettings(voice.id, { stability: 0.35, similarityBoost: 0.85, style: 0.65, speed: 1.0 })}
                data-testid={`preset-expressive-main-${voice.id}`}
              >
                Expressive
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => onUpdateSettings(voice.id, { stability: 0.5, similarityBoost: 0.75, style: 0, speed: 1.0 })}
                data-testid={`preset-balanced-main-${voice.id}`}
              >
                Balanced
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => onUpdateSettings(voice.id, { stability: 0.3, similarityBoost: 0.9, style: 0.8, speed: 1.0 })}
                data-testid={`preset-dramatic-main-${voice.id}`}
              >
                Dramatic
              </Button>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t">
            <Label className="text-xs font-medium">Test Voice</Label>
            <Textarea
              placeholder="Enter text to hear this voice speak..."
              value={ttsText}
              onChange={(e) => onTtsTextChange(e.target.value)}
              className="min-h-[80px]"
              data-testid={`textarea-tts-main-${voice.id}`}
            />
            <Button
              size="sm"
              variant="outline"
              onClick={() => onPlayTTS(voice.id)}
              disabled={!ttsText.trim()}
              data-testid={`button-play-main-${voice.id}`}
            >
              {isPlaying && selectedVoice === voice.id ? (
                <>
                  <Pause className="w-4 h-4 mr-2" />
                  Stop
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 mr-2" />
                  Play Preview
                </>
              )}
            </Button>
          </div>
        </div>
      )}

      {voice.cloningStatus === "failed" && voice.cloningError && (
        <div className="mt-3 p-2 bg-destructive/10 rounded text-sm text-destructive">
          Error: {voice.cloningError}
        </div>
      )}
    </div>
  );
}
