import { useState, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import BrandedLayout from "@/components/BrandedLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Mic,
  Upload,
  Trash2,
  Star,
  Play,
  Square,
  Check,
  Loader2,
  User,
  X,
  ArrowLeft,
} from "lucide-react";

interface VoiceProfile {
  id: string;
  museumId: string;
  name: string;
  description: string | null;
  audioFileUrl: string | null;
  audioFileName: string | null;
  audioFileSize: number | null;
  audioDuration: number | null;
  elevenLabsVoiceId: string | null;
  cloningStatus: 'pending' | 'processing' | 'completed' | 'failed';
  cloningError: string | null;
  sampleRate: number | null;
  sampleQuality: string | null;
  isDefault: boolean;
  isActive: boolean;
  usageCount: number;
  createdAt: string;
  updatedAt: string;
}

export default function VoiceProfilesPage() {
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [uploadMode, setUploadMode] = useState<'upload' | 'record'>('upload');
  const [deleteProfileId, setDeleteProfileId] = useState<string | null>(null);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  
  // Form state
  const [profileName, setProfileName] = useState("");
  const [profileDescription, setProfileDescription] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // Fetch voice profiles
  const { data: profiles = [], isLoading } = useQuery<VoiceProfile[]>({
    queryKey: ['/api/voice-profiles'],
  });

  // Create voice profile mutation
  const createProfileMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      return apiRequest('POST', '/api/voice-profiles', formData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/voice-profiles'] });
      toast({
        title: "Voice profile created",
        description: "Your voice profile has been created successfully.",
      });
      setIsCreateDialogOpen(false);
      resetForm();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create voice profile",
        variant: "destructive",
      });
    },
  });

  // Clone voice mutation
  const cloneVoiceMutation = useMutation({
    mutationFn: async (profileId: string) => {
      return apiRequest('POST', `/api/voice-profiles/${profileId}/clone`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/voice-profiles'] });
      toast({
        title: "Voice cloning started",
        description: "Your voice is being cloned. This may take a few minutes.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to clone voice",
        variant: "destructive",
      });
    },
  });

  // Set default voice mutation
  const setDefaultMutation = useMutation({
    mutationFn: async (profileId: string) => {
      return apiRequest('POST', `/api/voice-profiles/${profileId}/set-default`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/voice-profiles'] });
      toast({
        title: "Default voice set",
        description: "This voice profile is now your default.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to set default voice",
        variant: "destructive",
      });
    },
  });

  // Delete voice profile mutation
  const deleteProfileMutation = useMutation({
    mutationFn: async (profileId: string) => {
      return apiRequest('DELETE', `/api/voice-profiles/${profileId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/voice-profiles'] });
      toast({
        title: "Voice profile deleted",
        description: "The voice profile has been deleted successfully.",
      });
      setDeleteProfileId(null);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete voice profile",
        variant: "destructive",
      });
    },
  });

  // Start recording
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        setRecordedBlob(audioBlob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      
      toast({
        title: "Recording started",
        description: "Speak clearly for 30-60 seconds for best results.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Could not access microphone. Please check permissions.",
        variant: "destructive",
      });
    }
  };

  // Stop recording
  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  // Reset form
  const resetForm = () => {
    setProfileName("");
    setProfileDescription("");
    setSelectedFile(null);
    setRecordedBlob(null);
    setUploadMode('upload');
  };

  // Handle create profile
  const handleCreateProfile = () => {
    if (!profileName.trim()) {
      toast({
        title: "Error",
        description: "Please enter a profile name",
        variant: "destructive",
      });
      return;
    }

    if (uploadMode === 'upload' && !selectedFile) {
      toast({
        title: "Error",
        description: "Please select an audio file",
        variant: "destructive",
      });
      return;
    }

    if (uploadMode === 'record' && !recordedBlob) {
      toast({
        title: "Error",
        description: "Please record audio first",
        variant: "destructive",
      });
      return;
    }

    const formData = new FormData();
    formData.append('name', profileName);
    formData.append('description', profileDescription);

    if (uploadMode === 'upload' && selectedFile) {
      formData.append('audio', selectedFile);
    } else if (uploadMode === 'record' && recordedBlob) {
      formData.append('audio', recordedBlob, 'recorded-voice.webm');
    }

    createProfileMutation.mutate(formData);
  };

  // Get status badge
  const getStatusBadge = (profile: VoiceProfile) => {
    switch (profile.cloningStatus) {
      case 'completed':
        return <Badge className="bg-green-500"><Check className="w-3 h-3 mr-1" />Cloned</Badge>;
      case 'processing':
        return <Badge variant="secondary"><Loader2 className="w-3 h-3 mr-1 animate-spin" />Processing</Badge>;
      case 'failed':
        return <Badge variant="destructive"><X className="w-3 h-3 mr-1" />Failed</Badge>;
      default:
        return <Badge variant="outline">Pending</Badge>;
    }
  };

  // Format file size
  const formatFileSize = (bytes: number | null) => {
    if (!bytes) return 'Unknown';
    const mb = bytes / (1024 * 1024);
    return `${mb.toFixed(2)} MB`;
  };

  return (
    <BrandedLayout>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-4 mb-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/staff/projects')}
              data-testid="button-back"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Projects
            </Button>
          </div>
          <h1 className="text-3xl font-bold mb-2" data-testid="text-page-title">
            Voice Profiles
          </h1>
          <p className="text-muted-foreground">
            Create and manage voice profiles for AI-generated narration using ElevenLabs voice cloning
          </p>
        </div>

        {/* Create Button */}
        <div className="mb-6">
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button data-testid="button-create-profile">
                <User className="w-4 h-4 mr-2" />
                Create Voice Profile
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl" data-testid="dialog-create-profile">
              <DialogHeader>
                <DialogTitle>Create Voice Profile</DialogTitle>
                <DialogDescription>
                  Record or upload a voice sample to create a cloned voice for narration
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                {/* Profile Name */}
                <div>
                  <Label htmlFor="profile-name">Profile Name *</Label>
                  <Input
                    id="profile-name"
                    placeholder="e.g., Dr. Sarah Johnson - Lead Curator"
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    data-testid="input-profile-name"
                  />
                </div>

                {/* Description */}
                <div>
                  <Label htmlFor="profile-description">Description (Optional)</Label>
                  <Textarea
                    id="profile-description"
                    placeholder="Additional context about this voice..."
                    value={profileDescription}
                    onChange={(e) => setProfileDescription(e.target.value)}
                    rows={2}
                    data-testid="input-profile-description"
                  />
                </div>

                {/* Upload/Record Tabs */}
                <div className="border rounded-lg p-4">
                  <div className="flex gap-2 mb-4">
                    <Button
                      variant={uploadMode === 'upload' ? 'default' : 'outline'}
                      onClick={() => setUploadMode('upload')}
                      className="flex-1"
                      data-testid="button-upload-mode"
                    >
                      <Upload className="w-4 h-4 mr-2" />
                      Upload Audio
                    </Button>
                    <Button
                      variant={uploadMode === 'record' ? 'default' : 'outline'}
                      onClick={() => setUploadMode('record')}
                      className="flex-1"
                      data-testid="button-record-mode"
                    >
                      <Mic className="w-4 h-4 mr-2" />
                      Record Voice
                    </Button>
                  </div>

                  {uploadMode === 'upload' ? (
                    <div>
                      <Label htmlFor="audio-upload">Audio File (MP3, WAV, M4A)</Label>
                      <Input
                        id="audio-upload"
                        type="file"
                        accept="audio/*"
                        onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                        data-testid="input-audio-file"
                      />
                      {selectedFile && (
                        <p className="text-sm text-muted-foreground mt-2">
                          Selected: {selectedFile.name} ({(selectedFile.size / (1024 * 1024)).toFixed(2)} MB)
                        </p>
                      )}
                      <p className="text-sm text-muted-foreground mt-2">
                        Recommended: 1-2 minutes of clear speech, 25MB max
                      </p>
                    </div>
                  ) : (
                    <div>
                      <div className="flex flex-col items-center gap-4">
                        {!isRecording && !recordedBlob && (
                          <Button
                            onClick={startRecording}
                            size="lg"
                            className="bg-red-500 hover:bg-red-600"
                            data-testid="button-start-recording"
                          >
                            <Mic className="w-5 h-5 mr-2" />
                            Start Recording
                          </Button>
                        )}

                        {isRecording && (
                          <div className="flex flex-col items-center gap-4">
                            <div className="flex items-center gap-2">
                              <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
                              <span className="text-sm font-medium">Recording...</span>
                            </div>
                            <Button
                              onClick={stopRecording}
                              variant="outline"
                              data-testid="button-stop-recording"
                            >
                              <Square className="w-4 h-4 mr-2" />
                              Stop Recording
                            </Button>
                          </div>
                        )}

                        {recordedBlob && !isRecording && (
                          <div className="flex flex-col items-center gap-2">
                            <div className="flex items-center gap-2">
                              <Check className="w-5 h-5 text-green-500" />
                              <span className="text-sm font-medium">Recording complete!</span>
                            </div>
                            <Button
                              onClick={() => {
                                setRecordedBlob(null);
                                startRecording();
                              }}
                              variant="outline"
                              size="sm"
                              data-testid="button-re-record"
                            >
                              Re-record
                            </Button>
                          </div>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground mt-4 text-center">
                        Speak clearly for 30-60 seconds for best voice cloning results
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsCreateDialogOpen(false);
                    resetForm();
                  }}
                  data-testid="button-cancel"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleCreateProfile}
                  disabled={createProfileMutation.isPending}
                  data-testid="button-submit-profile"
                >
                  {createProfileMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    'Create Profile'
                  )}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        {/* Voice Profiles List */}
        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
          </div>
        ) : profiles.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <User className="w-12 h-12 text-muted-foreground mb-4" />
              <p className="text-lg font-medium mb-2">No Voice Profiles Yet</p>
              <p className="text-sm text-muted-foreground text-center max-w-md">
                Create your first voice profile to enable personalized AI narration for your museum content
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {profiles.map((profile) => (
              <Card key={profile.id} data-testid={`card-profile-${profile.id}`}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <CardTitle>{profile.name}</CardTitle>
                        {profile.isDefault && (
                          <Badge className="bg-yellow-500">
                            <Star className="w-3 h-3 mr-1" />
                            Default
                          </Badge>
                        )}
                        {getStatusBadge(profile)}
                      </div>
                      {profile.description && (
                        <CardDescription className="mt-2">{profile.description}</CardDescription>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {/* Audio Info */}
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-muted-foreground">File:</span>{' '}
                        {profile.audioFileName || 'N/A'}
                      </div>
                      <div>
                        <span className="text-muted-foreground">Size:</span>{' '}
                        {formatFileSize(profile.audioFileSize)}
                      </div>
                      <div>
                        <span className="text-muted-foreground">Created:</span>{' '}
                        {new Date(profile.createdAt).toLocaleDateString()}
                      </div>
                      <div>
                        <span className="text-muted-foreground">Usage:</span>{' '}
                        {profile.usageCount} times
                      </div>
                    </div>

                    {/* Error Message */}
                    {profile.cloningError && (
                      <div className="bg-red-50 text-red-900 p-3 rounded text-sm">
                        <strong>Error:</strong> {profile.cloningError}
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex gap-2 flex-wrap">
                      {profile.cloningStatus === 'pending' && profile.audioFileUrl && (
                        <Button
                          onClick={() => cloneVoiceMutation.mutate(profile.id)}
                          disabled={cloneVoiceMutation.isPending}
                          size="sm"
                          data-testid={`button-clone-${profile.id}`}
                        >
                          {cloneVoiceMutation.isPending ? (
                            <>
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              Cloning...
                            </>
                          ) : (
                            <>
                              <User className="w-4 h-4 mr-2" />
                              Clone Voice
                            </>
                          )}
                        </Button>
                      )}

                      {profile.cloningStatus === 'failed' && profile.audioFileUrl && (
                        <Button
                          onClick={() => cloneVoiceMutation.mutate(profile.id)}
                          disabled={cloneVoiceMutation.isPending}
                          size="sm"
                          variant="outline"
                          data-testid={`button-retry-${profile.id}`}
                        >
                          Retry Cloning
                        </Button>
                      )}

                      {!profile.isDefault && profile.cloningStatus === 'completed' && (
                        <Button
                          onClick={() => setDefaultMutation.mutate(profile.id)}
                          disabled={setDefaultMutation.isPending}
                          size="sm"
                          variant="outline"
                          data-testid={`button-set-default-${profile.id}`}
                        >
                          <Star className="w-4 h-4 mr-2" />
                          Set as Default
                        </Button>
                      )}

                      <Button
                        onClick={() => setDeleteProfileId(profile.id)}
                        size="sm"
                        variant="destructive"
                        data-testid={`button-delete-${profile.id}`}
                      >
                        <Trash2 className="w-4 h-4 mr-2" />
                        Delete
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Delete Confirmation Dialog */}
        <AlertDialog open={!!deleteProfileId} onOpenChange={() => setDeleteProfileId(null)}>
          <AlertDialogContent data-testid="dialog-confirm-delete">
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Voice Profile?</AlertDialogTitle>
              <AlertDialogDescription>
                This action cannot be undone. The voice profile and its audio file will be permanently deleted.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel data-testid="button-cancel-delete">Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => deleteProfileId && deleteProfileMutation.mutate(deleteProfileId)}
                className="bg-red-500 hover:bg-red-600"
                data-testid="button-confirm-delete"
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </BrandedLayout>
  );
}
