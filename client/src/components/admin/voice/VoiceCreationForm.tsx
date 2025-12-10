import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useMutation, useQuery } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  Mic,
  Upload,
  Play,
  Pause,
  Trash2,
  Loader2,
  Volume2,
  Plus,
  Check
} from "lucide-react";

interface InterviewRecording {
  id: number;
  question: string;
  answer: string;
  audioUrl: string;
  duration: number | null;
  createdAt: string;
}

interface VoiceCreationFormProps {
  cardColor?: string;
}

export default function VoiceCreationForm({ cardColor }: VoiceCreationFormProps) {
  const { toast } = useToast();

  const [voiceName, setVoiceName] = useState("");
  const [voiceDescription, setVoiceDescription] = useState("");
  const [voiceFile, setVoiceFile] = useState<File | null>(null);
  const [voiceSourceType, setVoiceSourceType] = useState<"upload" | "record" | "interview">("upload");
  const [isRecording, setIsRecording] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [recordingTime, setRecordingTime] = useState(0);
  const [selectedInterviewId, setSelectedInterviewId] = useState<number | null>(null);

  const { data: interviewRecordings, isLoading: interviewRecordingsLoading } = useQuery<InterviewRecording[]>({
    queryKey: ['/api/voice-profiles/interview-recordings'],
  });

  const createVoiceMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      const response = await fetch('/api/voice-profiles', {
        method: 'POST',
        body: formData,
        credentials: 'include'
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to create voice profile');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/voice-profiles'] });
      toast({ title: "Success", description: "Voice profile created. Click 'Clone Voice' to train the AI voice." });
      setVoiceName("");
      setVoiceDescription("");
      setVoiceFile(null);
      setRecordedBlob(null);
      setRecordingTime(0);
      setVoiceSourceType("upload");
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });

  const createFromInterviewMutation = useMutation({
    mutationFn: async (data: { interviewResponseId: number; name: string; description: string }) => {
      return apiRequest('POST', '/api/voice-profiles/from-interview', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/voice-profiles'] });
      toast({ title: "Success", description: "Voice profile created from interview. Click 'Clone Voice' to train the AI voice." });
      setVoiceName("");
      setVoiceDescription("");
      setSelectedInterviewId(null);
      setVoiceSourceType("upload");
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });

  const handleCreateVoice = () => {
    if (!voiceName.trim()) {
      toast({ title: "Error", description: "Please enter a voice name", variant: "destructive" });
      return;
    }

    if (voiceSourceType === "interview") {
      if (!selectedInterviewId) {
        toast({ title: "Error", description: "Please select an interview recording", variant: "destructive" });
        return;
      }
      createFromInterviewMutation.mutate({
        interviewResponseId: selectedInterviewId,
        name: voiceName,
        description: voiceDescription
      });
      return;
    }

    if (voiceSourceType === "record") {
      if (!recordedBlob) {
        toast({ title: "Error", description: "Please record audio first", variant: "destructive" });
        return;
      }
      const formData = new FormData();
      formData.append('name', voiceName);
      formData.append('description', voiceDescription);
      formData.append('audio', recordedBlob, 'recording.webm');
      createVoiceMutation.mutate(formData);
      return;
    }

    if (!voiceFile) {
      toast({ title: "Error", description: "Please select an audio file", variant: "destructive" });
      return;
    }
    const formData = new FormData();
    formData.append('name', voiceName);
    formData.append('description', voiceDescription);
    formData.append('audio', voiceFile);
    createVoiceMutation.mutate(formData);
  };

  const handleSourceTypeChange = (newType: "upload" | "record" | "interview") => {
    setVoiceFile(null);
    setRecordedBlob(null);
    setRecordingTime(0);
    setSelectedInterviewId(null);
    
    if (isRecording && mediaRecorder) {
      clearInterval((mediaRecorder as any).timerInterval);
      mediaRecorder.stop();
      setIsRecording(false);
      setMediaRecorder(null);
    }
    
    setVoiceSourceType(newType);
  };

  const startRecording = async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      toast({ title: "Error", description: "Your browser does not support audio recording.", variant: "destructive" });
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      const chunks: Blob[] = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunks.push(e.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        setRecordedBlob(blob);
        stream.getTracks().forEach(track => track.stop());
        setMediaRecorder(null);
      };

      recorder.onerror = () => {
        toast({ title: "Error", description: "Recording failed. Please try again.", variant: "destructive" });
        stream.getTracks().forEach(track => track.stop());
        setIsRecording(false);
        setMediaRecorder(null);
      };

      setMediaRecorder(recorder);
      recorder.start(1000);
      setIsRecording(true);
      setRecordingTime(0);
      setRecordedBlob(null);

      const interval = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);

      (recorder as any).timerInterval = interval;
    } catch (error: any) {
      if (error.name === 'NotAllowedError') {
        toast({ title: "Permission Denied", description: "Microphone access was denied. Please enable it in your browser settings.", variant: "destructive" });
      } else if (error.name === 'NotFoundError') {
        toast({ title: "No Microphone", description: "No microphone found. Please connect a microphone and try again.", variant: "destructive" });
      } else {
        toast({ title: "Error", description: "Could not access microphone. Please check permissions.", variant: "destructive" });
      }
    }
  };

  const stopRecording = () => {
    if (mediaRecorder && isRecording) {
      if ((mediaRecorder as any).timerInterval) {
        clearInterval((mediaRecorder as any).timerInterval);
      }
      mediaRecorder.stop();
      setIsRecording(false);
    }
  };

  const discardRecording = () => {
    if (isRecording && mediaRecorder) {
      stopRecording();
    }
    setRecordedBlob(null);
    setRecordingTime(0);
  };

  const formatRecordingTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <Card style={{ backgroundColor: cardColor }}>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <Mic className="w-5 h-5" />
          Create Voice Clone
        </CardTitle>
        <CardDescription>
          Create an AI voice clone from audio samples
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="voice-name-main">Voice Name</Label>
          <Input
            id="voice-name-main"
            placeholder="e.g., Museum Guide Voice"
            value={voiceName}
            onChange={(e) => setVoiceName(e.target.value)}
            data-testid="input-voice-name-main"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="voice-description-main">Description (optional)</Label>
          <Input
            id="voice-description-main"
            placeholder="Describe the voice characteristics"
            value={voiceDescription}
            onChange={(e) => setVoiceDescription(e.target.value)}
            data-testid="input-voice-description-main"
          />
        </div>

        <div className="space-y-3">
          <Label>Audio Source</Label>
          <Tabs value={voiceSourceType} onValueChange={(v) => handleSourceTypeChange(v as "upload" | "record" | "interview")}>
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="upload" data-testid="tab-voice-upload-main">
                <Upload className="w-4 h-4 mr-2" />
                Upload
              </TabsTrigger>
              <TabsTrigger value="record" data-testid="tab-voice-record-main">
                <Mic className="w-4 h-4 mr-2" />
                Record
              </TabsTrigger>
              <TabsTrigger value="interview" data-testid="tab-voice-interview-main">
                <Volume2 className="w-4 h-4 mr-2" />
                Interview
              </TabsTrigger>
            </TabsList>

            <TabsContent value="upload" className="mt-4">
              <div className="border-2 border-dashed rounded-lg p-6 text-center">
                <input
                  type="file"
                  id="voice-file-main"
                  accept="audio/*"
                  onChange={(e) => setVoiceFile(e.target.files?.[0] || null)}
                  className="hidden"
                  data-testid="input-voice-file-main"
                />
                <label 
                  htmlFor="voice-file-main" 
                  className="cursor-pointer flex flex-col items-center gap-2"
                >
                  <Upload className="w-8 h-8 text-muted-foreground" />
                  {voiceFile ? (
                    <span className="text-sm font-medium">{voiceFile.name}</span>
                  ) : (
                    <>
                      <span className="text-sm font-medium">Click to upload audio file</span>
                      <span className="text-xs text-muted-foreground">MP3 or WAV, 1-3 minutes recommended</span>
                    </>
                  )}
                </label>
              </div>
            </TabsContent>

            <TabsContent value="record" className="mt-4">
              <div className="border-2 border-dashed rounded-lg p-6 text-center space-y-4">
                {!isRecording && !recordedBlob && (
                  <>
                    <Mic className="w-12 h-12 mx-auto text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">Click to start recording</p>
                    <Button onClick={startRecording} data-testid="button-start-recording-main">
                      <Mic className="w-4 h-4 mr-2" />
                      Start Recording
                    </Button>
                  </>
                )}
                {isRecording && (
                  <>
                    <div className="w-16 h-16 mx-auto rounded-full bg-red-500 animate-pulse flex items-center justify-center">
                      <Mic className="w-8 h-8 text-white" />
                    </div>
                    <p className="text-lg font-mono">{formatRecordingTime(recordingTime)}</p>
                    <p className="text-sm text-muted-foreground">Recording... Speak clearly</p>
                    <Button variant="destructive" onClick={stopRecording} data-testid="button-stop-recording-main">
                      <Pause className="w-4 h-4 mr-2" />
                      Stop Recording
                    </Button>
                  </>
                )}
                {recordedBlob && !isRecording && (
                  <>
                    <Check className="w-12 h-12 mx-auto text-green-500" />
                    <p className="text-sm font-medium">Recording complete ({formatRecordingTime(recordingTime)})</p>
                    <div className="flex gap-2 justify-center">
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => {
                          const url = URL.createObjectURL(recordedBlob);
                          const audio = new Audio(url);
                          audio.play();
                        }}
                        data-testid="button-preview-recording-main"
                      >
                        <Play className="w-4 h-4 mr-1" />
                        Preview
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={discardRecording}
                        data-testid="button-discard-recording-main"
                      >
                        <Trash2 className="w-4 h-4 mr-1" />
                        Discard
                      </Button>
                    </div>
                  </>
                )}
              </div>
            </TabsContent>

            <TabsContent value="interview" className="mt-4">
              {interviewRecordingsLoading ? (
                <div className="border-2 border-dashed rounded-lg p-6 text-center">
                  <Loader2 className="w-8 h-8 mx-auto text-muted-foreground mb-2 animate-spin" />
                  <p className="text-sm text-muted-foreground">Loading interview recordings...</p>
                </div>
              ) : interviewRecordings && interviewRecordings.length > 0 ? (
                <div className="space-y-2 max-h-64 overflow-y-auto" data-testid="interview-recordings-list-main">
                  {interviewRecordings.map((recording) => (
                    <div
                      key={recording.id}
                      className={`p-3 border rounded-lg cursor-pointer transition-colors hover-elevate ${
                        selectedInterviewId === recording.id 
                          ? 'border-primary bg-primary/5' 
                          : ''
                      }`}
                      onClick={() => setSelectedInterviewId(recording.id)}
                      data-testid={`interview-recording-main-${recording.id}`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">
                            {recording.question.length > 60 
                              ? `${recording.question.substring(0, 60)}...` 
                              : recording.question}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {recording.duration ? `${Math.round(recording.duration / 1000)}s` : 'Duration unknown'} 
                            {' - '}
                            {new Date(recording.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                        {selectedInterviewId === recording.id && (
                          <Check className="w-5 h-5 text-primary ml-2" />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="border-2 border-dashed rounded-lg p-6 text-center" data-testid="no-interview-recordings-main">
                  <Volume2 className="w-12 h-12 mx-auto text-muted-foreground mb-2" />
                  <p className="text-sm text-muted-foreground">
                    No interview recordings found
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Record audio responses during the Interview process to use them here
                  </p>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>

        <Button 
          onClick={handleCreateVoice}
          disabled={
            createVoiceMutation.isPending || 
            createFromInterviewMutation.isPending ||
            !voiceName.trim() || 
            (voiceSourceType === "upload" && !voiceFile) ||
            (voiceSourceType === "record" && !recordedBlob) ||
            (voiceSourceType === "interview" && !selectedInterviewId)
          }
          data-testid="button-create-voice-main"
        >
          {(createVoiceMutation.isPending || createFromInterviewMutation.isPending) ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Creating...
            </>
          ) : (
            <>
              <Plus className="w-4 h-4 mr-2" />
              Create Voice Profile
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
