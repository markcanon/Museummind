import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useBranding } from "@/contexts/BrandingContext";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { 
  Plus,
  Mic,
  Trash2,
  Loader2,
  Star,
  CheckCircle,
  AlertCircle,
  Video,
  Radio,
  Code,
  ExternalLink,
  Copy,
  PlayCircle,
  Layers,
} from "lucide-react";

import CreateAvatarDialog from "./avatars/CreateAvatarDialog";
import PreviewAvatarDialog from "./avatars/PreviewAvatarDialog";
import EmbedCodeDialog from "./avatars/EmbedCodeDialog";
import StreamingSessionDialog from "./avatars/StreamingSessionDialog";
import VideoGeneratorDialog from "./avatars/VideoGeneratorDialog";
import ContentSourcesManager from "./avatars/ContentSourcesManager";

export default function AvatarsTab() {
  const { branding } = useBranding();
  const { toast } = useToast();

  const [showCreateAvatar, setShowCreateAvatar] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [showEmbedModal, setShowEmbedModal] = useState(false);
  const [showStreamingModal, setShowStreamingModal] = useState(false);
  const [showContentSourcesModal, setShowContentSourcesModal] = useState(false);
  const [selectedAvatar, setSelectedAvatar] = useState<any>(null);
  const [streamingEnabled, setStreamingEnabled] = useState(false);
  const [avatarSourceType, setAvatarSourceType] = useState<"image" | "video">("image");
  const [avatarName, setAvatarName] = useState("");
  const [avatarDescription, setAvatarDescription] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [selectedVoiceProfileForAvatar, setSelectedVoiceProfileForAvatar] = useState<number | null>(null);
  const [previewText, setPreviewText] = useState("Hello, welcome to our museum. I'm here to guide you through our remarkable collection and share fascinating stories about the artifacts you'll discover today.");
  const [avatarPreviews, setAvatarPreviews] = useState<any[]>([]);
  const [showVideoGeneratorModal, setShowVideoGeneratorModal] = useState(false);
  const [selectedProjectForVideo, setSelectedProjectForVideo] = useState<number | null>(null);
  const [selectedQuestionsForVideo, setSelectedQuestionsForVideo] = useState<number[]>([]);
  const [selectedAvatarForVideo, setSelectedAvatarForVideo] = useState<number | null>(null);

  const { data: avatarsData, isLoading: avatarsLoading } = useQuery<Array<{
    id: number;
    name: string;
    description: string | null;
    sourceType: string;
    sourceUrl: string | null;
    heygenAvatarId: string | null;
    status: string;
    voiceProfileId: number | null;
    aspectRatio: string | null;
    isDefault: boolean;
    isActive: boolean;
    usageCount: number;
    createdAt: string;
  }>>({
    queryKey: ['/api/avatars'],
  });

  const { data: avatarVideosData, isLoading: avatarVideosLoading } = useQuery<Array<{
    id: number;
    avatarId: number;
    status: string;
    mediaUrl: string | null;
    thumbnailUrl: string | null;
    adHocQuestionText: string | null;
    answerText: string;
    createdAt: string;
  }>>({
    queryKey: ['/api/avatar-videos'],
    enabled: avatarsData && avatarsData.length > 0,
  });

  const { data: projectsForVideo } = useQuery<Array<{
    id: number;
    name: string;
    projectType: string;
    status: string;
    questionsCount: number;
  }>>({
    queryKey: ['/api/projects/summary'],
    enabled: showVideoGeneratorModal,
  });

  const { data: questionsForProject, isLoading: questionsLoading } = useQuery<Array<{
    id: number;
    question: string;
    answer: string | null;
    status: string;
    isApproved: boolean;
    targetAudience: string;
  }>>({
    queryKey: ['/api/projects', selectedProjectForVideo, 'questions'],
    enabled: !!selectedProjectForVideo,
  });

  const { data: voiceProfilesData } = useQuery<Array<{
    id: number;
    name: string;
    cloningStatus: string;
  }>>({
    queryKey: ['/api/voice-profiles'],
  });

  const voices = voiceProfilesData || [];

  const createAvatarMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      const response = await fetch('/api/avatars', {
        method: 'POST',
        body: formData,
        credentials: 'include'
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to create avatar');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/avatars'] });
      toast({ title: "Success", description: "Avatar created successfully. Processing will begin shortly." });
      setShowCreateAvatar(false);
      setAvatarName("");
      setAvatarDescription("");
      setAvatarFile(null);
      setSelectedVoiceProfileForAvatar(null);
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });

  const deleteAvatarMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest('DELETE', `/api/avatars/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/avatars'] });
      toast({ title: "Success", description: "Avatar deleted" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to delete avatar", variant: "destructive" });
    }
  });

  const setDefaultAvatarMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest('POST', `/api/avatars/${id}/set-default`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/avatars'] });
      toast({ title: "Success", description: "Default avatar updated" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });

  const generatePreviewMutation = useMutation({
    mutationFn: async ({ avatarId, textPrompt, voiceProfileId }: { avatarId: number; textPrompt: string; voiceProfileId?: number }) => {
      const response = await fetch(`/api/avatars/${avatarId}/previews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ textPrompt, voiceProfileId, generationType: 'tts_sample' }),
        credentials: 'include'
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to generate preview');
      }
      return response.json();
    },
    onSuccess: (data) => {
      setAvatarPreviews(prev => [data, ...prev]);
      toast({ title: "Preview Queued", description: "Your preview video is being generated. This may take a few minutes." });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });

  const batchGenerateVideosMutation = useMutation({
    mutationFn: async ({ avatarId, questionIds, projectId }: { avatarId: number; questionIds: number[]; projectId?: number }) => {
      const response = await fetch('/api/avatar-videos/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ avatarId, questionIds, projectId }),
        credentials: 'include'
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to start batch video generation');
      }
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/avatar-videos'] });
      toast({ 
        title: "Videos Queued", 
        description: `${data.count || selectedQuestionsForVideo.length} videos have been queued for generation. This may take several minutes.` 
      });
      setShowVideoGeneratorModal(false);
      setSelectedQuestionsForVideo([]);
      setSelectedProjectForVideo(null);
      setSelectedAvatarForVideo(null);
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });

  const handleCreateAvatar = () => {
    if (!avatarName.trim()) {
      toast({ title: "Error", description: "Please enter an avatar name", variant: "destructive" });
      return;
    }
    if (!avatarFile) {
      toast({ title: "Error", description: "Please upload an image or video file", variant: "destructive" });
      return;
    }

    const formData = new FormData();
    formData.append('name', avatarName);
    formData.append('description', avatarDescription);
    formData.append('sourceType', avatarSourceType);
    formData.append('source', avatarFile);
    if (selectedVoiceProfileForAvatar) {
      formData.append('voiceProfileId', selectedVoiceProfileForAvatar.toString());
    }

    createAvatarMutation.mutate(formData);
  };

  const handleDeleteAvatar = (id: number) => {
    if (confirm("Are you sure you want to delete this avatar? This action cannot be undone.")) {
      deleteAvatarMutation.mutate(id);
    }
  };

  const handleSetDefaultAvatar = (id: number) => {
    setDefaultAvatarMutation.mutate(id);
  };

  return (
    <>
      <div className="space-y-6">
        <Card style={{ backgroundColor: branding.cardColor }}>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Video className="w-5 h-5" />
                HeyGen Avatars
              </div>
              <Button onClick={() => setShowCreateAvatar(true)} data-testid="button-create-avatar">
                <Plus className="w-4 h-4 mr-2" />
                Create Avatar
              </Button>
            </CardTitle>
            <CardDescription>
              Create AI-powered talking head avatars that can speak your Q&A content
            </CardDescription>
          </CardHeader>
          <CardContent>
            {avatarsLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
              </div>
            ) : avatarsData && avatarsData.length > 0 ? (
              <div className="space-y-4">
                {avatarsData.map((avatar: any) => (
                  <div
                    key={avatar.id}
                    className="border rounded-lg p-4 flex items-start gap-4"
                    data-testid={`avatar-item-${avatar.id}`}
                  >
                    <div className="w-20 h-20 bg-muted rounded-lg flex items-center justify-center overflow-hidden">
                      {avatar.sourceUrl ? (
                        avatar.sourceType === 'image' ? (
                          <img 
                            src={avatar.sourceUrl} 
                            alt={avatar.name} 
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Video className="w-8 h-8 text-muted-foreground" />
                        )
                      ) : (
                        <Video className="w-8 h-8 text-muted-foreground" />
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h4 className="font-semibold">{avatar.name}</h4>
                        {avatar.isDefault && (
                          <Badge variant="secondary">
                            <Star className="w-3 h-3 mr-1" />
                            Default
                          </Badge>
                        )}
                        <Badge variant={
                          avatar.status === 'ready' ? 'default' :
                          avatar.status === 'processing' ? 'secondary' :
                          avatar.status === 'failed' ? 'destructive' : 'outline'
                        }>
                          {avatar.status === 'ready' && <CheckCircle className="w-3 h-3 mr-1" />}
                          {avatar.status === 'processing' && <Loader2 className="w-3 h-3 mr-1 animate-spin" />}
                          {avatar.status === 'failed' && <AlertCircle className="w-3 h-3 mr-1" />}
                          {avatar.status}
                        </Badge>
                      </div>
                      {avatar.description && (
                        <p className="text-sm text-muted-foreground mt-1">{avatar.description}</p>
                      )}
                      <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                        <span>Source: {avatar.sourceType}</span>
                        <span>Aspect: {avatar.aspectRatio}</span>
                        <span>Used: {avatar.usageCount} times</span>
                        {avatar.voiceProfileId && (
                          <span className="flex items-center gap-1">
                            <Mic className="w-3 h-3" />
                            Voice linked
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {avatar.status === 'ready' && (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSelectedAvatar(avatar);
                              setShowContentSourcesModal(true);
                            }}
                            data-testid={`button-content-${avatar.id}`}
                          >
                            <Layers className="w-4 h-4 mr-1" />
                            Content
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSelectedAvatar(avatar);
                              setShowPreviewModal(true);
                            }}
                            data-testid={`button-preview-${avatar.id}`}
                          >
                            <PlayCircle className="w-4 h-4 mr-1" />
                            Preview
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSelectedAvatar(avatar);
                              setShowEmbedModal(true);
                            }}
                            data-testid={`button-embed-${avatar.id}`}
                          >
                            <Code className="w-4 h-4 mr-1" />
                            Embed
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSelectedAvatar(avatar);
                              setShowStreamingModal(true);
                            }}
                            data-testid={`button-stream-${avatar.id}`}
                          >
                            <Radio className="w-4 h-4 mr-1" />
                            Stream
                          </Button>
                        </>
                      )}
                      {!avatar.isDefault && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleSetDefaultAvatar(avatar.id)}
                          data-testid={`button-default-${avatar.id}`}
                        >
                          <Star className="w-4 h-4" />
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-destructive"
                        onClick={() => handleDeleteAvatar(avatar.id)}
                        data-testid={`button-delete-${avatar.id}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <Video className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="font-medium mb-2">No Avatars Created</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Create an AI avatar to generate talking head videos for your Q&A content
                </p>
                <Button onClick={() => setShowCreateAvatar(true)} data-testid="button-create-avatar-empty">
                  <Plus className="w-4 h-4 mr-2" />
                  Create Your First Avatar
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {avatarsData && avatarsData.length > 0 && (
          <Card style={{ backgroundColor: branding.cardColor }}>
            <CardHeader className="flex flex-row items-center justify-between gap-4">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <PlayCircle className="w-5 h-5" />
                  Generated Videos
                </CardTitle>
                <CardDescription>
                  Videos generated from your Q&A content using avatars
                </CardDescription>
              </div>
              {avatarsData.some((a: any) => a.status === 'ready') && (
                <Button 
                  onClick={() => setShowVideoGeneratorModal(true)} 
                  data-testid="button-generate-qa-videos"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Generate Q&A Videos
                </Button>
              )}
            </CardHeader>
            <CardContent>
              {avatarVideosLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                </div>
              ) : avatarVideosData && avatarVideosData.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {avatarVideosData.map((video: any) => (
                    <div
                      key={video.id}
                      className="border rounded-lg overflow-hidden"
                      data-testid={`video-item-${video.id}`}
                    >
                      <div className="aspect-video bg-muted flex items-center justify-center">
                        {video.thumbnailUrl ? (
                          <img 
                            src={video.thumbnailUrl} 
                            alt="Video thumbnail" 
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Video className="w-8 h-8 text-muted-foreground" />
                        )}
                      </div>
                      <div className="p-3">
                        <p className="text-sm line-clamp-2 mb-2">
                          {video.adHocQuestionText || "Q&A Response"}
                        </p>
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <Badge variant={
                            video.status === 'ready' ? 'default' :
                            video.status === 'processing' ? 'secondary' :
                            video.status === 'failed' ? 'destructive' : 'outline'
                          } className="text-xs">
                            {video.status}
                          </Badge>
                          <div className="flex items-center gap-1">
                            {video.status === 'ready' && video.mediaUrl && (
                              <>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => window.open(`/api/avatar-videos/${video.id}/download`, '_blank')}
                                  title="Download MP4"
                                  data-testid={`button-download-video-${video.id}`}
                                >
                                  <Video className="w-4 h-4" />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => {
                                    navigator.clipboard.writeText(`<video src="${video.mediaUrl}" controls preload="metadata" style="max-width:100%;height:auto;"></video>`);
                                    toast({ title: "Embed code copied to clipboard" });
                                  }}
                                  title="Copy embed code"
                                  data-testid={`button-embed-video-${video.id}`}
                                >
                                  <Code className="w-4 h-4" />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => window.open(video.mediaUrl, '_blank')}
                                  title="Open in new tab"
                                >
                                  <ExternalLink className="w-4 h-4" />
                                </Button>
                              </>
                            )}
                            {(video.status === 'failed' || video.status === 'queued') && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={async () => {
                                  try {
                                    await apiRequest('POST', `/api/avatar-videos/${video.id}/render`);
                                    queryClient.invalidateQueries({ queryKey: ['/api/avatar-videos'] });
                                    toast({ title: "Video generation started" });
                                  } catch (error: any) {
                                    toast({ title: "Error", description: error.message, variant: "destructive" });
                                  }
                                }}
                                title="Re-render video"
                                data-testid={`button-rerender-video-${video.id}`}
                              >
                                <Loader2 className="w-4 h-4" />
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Video className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No videos generated yet</p>
                  <p className="text-xs mt-1">Generate videos from your Q&A pairs using avatars</p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {avatarsData && avatarsData.some((a: any) => a.status === 'ready') && (
          <Card style={{ backgroundColor: branding.cardColor }}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Radio className="w-5 h-5" />
                Interactive Streaming
              </CardTitle>
              <CardDescription>
                Enable real-time avatar interactions for visitors
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div>
                    <h4 className="font-medium">Enable Interactive Avatar</h4>
                    <p className="text-sm text-muted-foreground">
                      Allow visitors to have real-time conversations with your AI avatar
                    </p>
                  </div>
                  <Switch 
                    checked={streamingEnabled}
                    onCheckedChange={setStreamingEnabled}
                    data-testid="switch-streaming"
                  />
                </div>
                
                {streamingEnabled && (
                  <div className="p-4 bg-muted rounded-lg space-y-3">
                    <Label>Embed Widget Code</Label>
                    <div className="relative">
                      <code className="block p-3 bg-background rounded text-xs overflow-x-auto">
                        {`<script src="${window.location.origin}/embed/streaming-widget.js" data-avatar-id="${selectedAvatar?.id || 'YOUR_AVATAR_ID'}"></script>`}
                      </code>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="absolute top-2 right-2"
                        onClick={() => {
                          navigator.clipboard.writeText(`<script src="${window.location.origin}/embed/streaming-widget.js" data-avatar-id="${selectedAvatar?.id || 'YOUR_AVATAR_ID'}"></script>`);
                          toast({ title: "Copied to clipboard" });
                        }}
                        data-testid="button-copy-embed"
                      >
                        <Copy className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <CreateAvatarDialog
        open={showCreateAvatar}
        onOpenChange={setShowCreateAvatar}
        avatarName={avatarName}
        setAvatarName={setAvatarName}
        avatarDescription={avatarDescription}
        setAvatarDescription={setAvatarDescription}
        avatarFile={avatarFile}
        setAvatarFile={setAvatarFile}
        avatarSourceType={avatarSourceType}
        setAvatarSourceType={setAvatarSourceType}
        selectedVoiceProfileForAvatar={selectedVoiceProfileForAvatar}
        setSelectedVoiceProfileForAvatar={setSelectedVoiceProfileForAvatar}
        voices={voices}
        onCreateAvatar={handleCreateAvatar}
        isPending={createAvatarMutation.isPending}
      />

      <PreviewAvatarDialog
        open={showPreviewModal}
        onOpenChange={setShowPreviewModal}
        selectedAvatar={selectedAvatar}
        setSelectedAvatar={setSelectedAvatar}
        previewText={previewText}
        setPreviewText={setPreviewText}
        voices={voices}
        generatePreviewMutation={generatePreviewMutation}
        avatarPreviews={avatarPreviews}
      />

      <EmbedCodeDialog
        open={showEmbedModal}
        onOpenChange={setShowEmbedModal}
        selectedAvatar={selectedAvatar}
      />

      <StreamingSessionDialog
        open={showStreamingModal}
        onOpenChange={setShowStreamingModal}
        selectedAvatar={selectedAvatar}
        streamingEnabled={streamingEnabled}
        setStreamingEnabled={setStreamingEnabled}
      />

      <VideoGeneratorDialog
        open={showVideoGeneratorModal}
        onOpenChange={setShowVideoGeneratorModal}
        avatarsData={avatarsData}
        projectsForVideo={projectsForVideo}
        questionsForProject={questionsForProject}
        questionsLoading={questionsLoading}
        selectedProjectForVideo={selectedProjectForVideo}
        setSelectedProjectForVideo={setSelectedProjectForVideo}
        selectedQuestionsForVideo={selectedQuestionsForVideo}
        setSelectedQuestionsForVideo={setSelectedQuestionsForVideo}
        selectedAvatarForVideo={selectedAvatarForVideo}
        setSelectedAvatarForVideo={setSelectedAvatarForVideo}
        batchGenerateVideosMutation={batchGenerateVideosMutation}
      />

      <Dialog open={showContentSourcesModal && selectedAvatar !== null} onOpenChange={(open) => {
        setShowContentSourcesModal(open);
        if (!open) setSelectedAvatar(null);
      }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Layers className="w-5 h-5" />
              Content Sources for {selectedAvatar?.name}
            </DialogTitle>
            <DialogDescription>
              Assign projects to this avatar to use their Q&A content for slideshow interactions
            </DialogDescription>
          </DialogHeader>
          <ContentSourcesManager avatarId={selectedAvatar?.id} />
        </DialogContent>
      </Dialog>
    </>
  );
}
