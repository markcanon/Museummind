import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useBranding } from "@/contexts/BrandingContext";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Mic } from "lucide-react";

import VoiceUsageCard from "./voice/VoiceUsageCard";
import VoiceCreationForm from "./voice/VoiceCreationForm";
import VoiceProfileItem from "./voice/VoiceProfileItem";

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

interface VoiceUsage {
  characterCount: number;
  characterLimit: number;
  voiceLimit: number;
  tier: string;
}

export default function VoiceTab() {
  const { branding } = useBranding();
  const { toast } = useToast();

  const { data: voiceProfiles, isLoading: voiceLoading } = useQuery<VoiceProfile[]>({
    queryKey: ['/api/voice-profiles'],
  });

  const { data: voiceUsage } = useQuery<VoiceUsage>({
    queryKey: ['/api/voice-profiles/usage'],
  });

  const [ttsText, setTtsText] = useState("Hello, welcome to the museum. I'm excited to guide you through our collection today.");
  const [selectedVoice, setSelectedVoice] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioElement, setAudioElement] = useState<HTMLAudioElement | null>(null);

  const cloneVoiceMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest('POST', `/api/voice-profiles/${id}/clone`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/voice-profiles'] });
      toast({ title: "Success", description: "Voice cloning completed! You can now use this voice for text-to-speech." });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Voice cloning failed", variant: "destructive" });
    }
  });

  const deleteVoiceMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest('DELETE', `/api/voice-profiles/${id}/elevenlabs`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/voice-profiles'] });
      toast({ title: "Success", description: "Voice profile deleted" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to delete voice", variant: "destructive" });
    }
  });

  const setDefaultVoiceMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest('POST', `/api/voice-profiles/${id}/set-default`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/voice-profiles'] });
      toast({ title: "Success", description: "Default voice updated" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });

  const updateVoiceSettingsMutation = useMutation({
    mutationFn: async ({ id, settings }: { id: number; settings: { stability?: number; similarityBoost?: number; style?: number; speed?: number; useSpeakerBoost?: boolean } }) => {
      return apiRequest('PATCH', `/api/voice-profiles/${id}/settings`, settings);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/voice-profiles'] });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });

  const handlePlayTTS = async (voiceId: number) => {
    if (isPlaying && audioElement) {
      audioElement.pause();
      setIsPlaying(false);
      return;
    }

    if (!ttsText.trim()) {
      toast({ title: "Error", description: "Please enter some text to speak", variant: "destructive" });
      return;
    }

    try {
      const response = await fetch(`/api/voice-profiles/${voiceId}/tts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: ttsText }),
        credentials: 'include'
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'TTS failed');
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      
      audio.onended = () => {
        setIsPlaying(false);
        URL.revokeObjectURL(url);
      };
      
      audio.play();
      setAudioElement(audio);
      setIsPlaying(true);
      setSelectedVoice(voiceId);
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const handleUpdateSettings = (id: number, settings: { stability?: number; similarityBoost?: number; style?: number; speed?: number; useSpeakerBoost?: boolean }) => {
    updateVoiceSettingsMutation.mutate({ id, settings });
  };

  const voices = voiceProfiles || [];

  return (
    <div className="space-y-6">
      <div className="mb-2">
        <h2 className="text-xl font-semibold">Voice Cloning</h2>
        <p className="text-sm text-muted-foreground">Create and manage AI voice clones for your museum guides</p>
      </div>

      {voiceUsage && (
        <VoiceUsageCard voiceUsage={voiceUsage} cardColor={branding.cardColor} />
      )}

      <VoiceCreationForm cardColor={branding.cardColor} />

      <Card style={{ backgroundColor: branding.cardColor }}>
        <CardHeader>
          <CardTitle className="text-lg">Your Voice Profiles</CardTitle>
          <CardDescription>Manage and test your cloned voices</CardDescription>
        </CardHeader>
        <CardContent>
          {voiceLoading ? (
            <div className="space-y-4">
              {[1, 2].map((i) => (
                <div key={i} className="animate-pulse">
                  <div className="h-20 bg-muted rounded" />
                </div>
              ))}
            </div>
          ) : voices.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Mic className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>No voice profiles yet</p>
              <p className="text-sm">Create your first voice clone above</p>
            </div>
          ) : (
            <div className="space-y-4">
              {voices.map((voice) => (
                <VoiceProfileItem
                  key={voice.id}
                  voice={voice}
                  ttsText={ttsText}
                  onTtsTextChange={setTtsText}
                  isPlaying={isPlaying}
                  selectedVoice={selectedVoice}
                  onClone={(id) => cloneVoiceMutation.mutate(id)}
                  onDelete={(id) => deleteVoiceMutation.mutate(id)}
                  onSetDefault={(id) => setDefaultVoiceMutation.mutate(id)}
                  onUpdateSettings={handleUpdateSettings}
                  onPlayTTS={handlePlayTTS}
                  isClonePending={cloneVoiceMutation.isPending}
                  isDeletePending={deleteVoiceMutation.isPending}
                  isSetDefaultPending={setDefaultVoiceMutation.isPending}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
