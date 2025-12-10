import { useState, useEffect, useRef } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import BrandedLayout from "@/components/BrandedLayout";
import ProjectWorkflowHeader from "@/components/ProjectWorkflowHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { 
  FileText,
  Upload,
  Globe,
  MessageSquare,
  Loader2,
  Trash2,
  HelpCircle,
  Check,
  X,
  Video,
  Play,
  AlertCircle,
  ArrowRight,
  Plus,
  Image,
  Mic,
  MicOff,
  StopCircle,
  FileAudio,
  Download,
  Clock
} from "lucide-react";
import type { Project, Document, WebCrawl, GeneratedQuestion, ProjectImage, InterviewRecording } from "@shared/schema";

const POSITIVE_FRICTION_BLUE = "#4a90a4";

// Dublin Core metadata field options
const DUBLIN_CORE_FIELDS = [
  { value: "", label: "-- Select Field --" },
  { value: "title", label: "Title" },
  { value: "creator", label: "Creator" },
  { value: "subject", label: "Subject" },
  { value: "description", label: "Description" },
  { value: "publisher", label: "Publisher" },
  { value: "contributor", label: "Contributor" },
  { value: "date", label: "Date" },
  { value: "type", label: "Type" },
  { value: "format", label: "Format" },
  { value: "identifier", label: "Identifier" },
  { value: "source", label: "Source" },
  { value: "language", label: "Language" },
  { value: "relation", label: "Relation" },
  { value: "coverage", label: "Coverage" },
  { value: "rights", label: "Rights" },
] as const;

type DublinCoreField = typeof DUBLIN_CORE_FIELDS[number]["value"];

interface BulkUploadFile {
  file: File;
  preview: string;
  metadata: Record<string, string>;
}

interface FieldMapping {
  field: DublinCoreField;
  value: string;
}

export default function ProjectAssemble() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const [activeTab, setActiveTab] = useState("interview");
  const [isUploading, setIsUploading] = useState(false);
  const [urlInput, setUrlInput] = useState("");
  const [currentAnswer, setCurrentAnswer] = useState("");
  const [inputMode, setInputMode] = useState<"text" | "voice">("text");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const bulkImageInputRef = useRef<HTMLInputElement>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const { toast } = useToast();
  
  // Bulk upload state
  const [showBulkUploadDialog, setShowBulkUploadDialog] = useState(false);
  const [bulkUploadFiles, setBulkUploadFiles] = useState<BulkUploadFile[]>([]);
  const [noMetadata, setNoMetadata] = useState(false);
  const [fieldMappings, setFieldMappings] = useState<FieldMapping[]>(
    Array(15).fill(null).map(() => ({ field: "", value: "" }))
  );
  const [isBulkUploading, setIsBulkUploading] = useState(false);
  const [selectedBulkFileIndex, setSelectedBulkFileIndex] = useState<number | null>(null);
  
  // Interview recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingType, setRecordingType] = useState<"video" | "audio">("video");
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [recordedChunks, setRecordedChunks] = useState<Blob[]>([]);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const recordingTimerRef = useRef<NodeJS.Timeout | null>(null);
  const videoPreviewRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [showNewInterviewDialog, setShowNewInterviewDialog] = useState(false);
  const [newInterviewTitle, setNewInterviewTitle] = useState("");
  const [newIntervieweeName, setNewIntervieweeName] = useState("");
  const [newIntervieweeRole, setNewIntervieweeRole] = useState("");
  const [selectedInterview, setSelectedInterview] = useState<InterviewRecording | null>(null);
  const [isTranscribing, setIsTranscribing] = useState(false);

  const parsedId = id !== undefined ? parseInt(id, 10) : undefined;
  const isValidId = parsedId !== undefined && !isNaN(parsedId) && parsedId > 0;
  const projectId = isValidId ? parsedId : null;

  const { data: project, isLoading, isError } = useQuery<Project>({
    queryKey: ['/api/projects', projectId],
    queryFn: async () => {
      const res = await fetch(`/api/projects/${projectId}`, { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to fetch project');
      return res.json();
    },
    enabled: isValidId,
    retry: false,
  });

  const { data: documents } = useQuery<Document[]>({
    queryKey: ['/api/projects', projectId, 'documents'],
    queryFn: async () => {
      const res = await fetch(`/api/projects/${projectId}/documents`, { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to fetch documents');
      return res.json();
    },
    enabled: isValidId && !!project,
  });

  const { data: webCrawls } = useQuery<WebCrawl[]>({
    queryKey: ['/api/projects', projectId, 'web-crawls'],
    queryFn: async () => {
      const res = await fetch(`/api/projects/${projectId}/web-crawls`, { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to fetch web crawls');
      return res.json();
    },
    enabled: isValidId && !!project,
  });

  const { data: questions, isLoading: questionsLoading } = useQuery<GeneratedQuestion[]>({
    queryKey: ['/api/projects', projectId, 'questions'],
    queryFn: async () => {
      const res = await fetch(`/api/projects/${projectId}/questions`, { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to fetch questions');
      return res.json();
    },
    enabled: isValidId && !!project,
  });

  const { data: projectImages, isLoading: imagesLoading } = useQuery<ProjectImage[]>({
    queryKey: ['/api/projects', projectId, 'images'],
    queryFn: async () => {
      const res = await fetch(`/api/projects/${projectId}/images`, { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to fetch images');
      return res.json();
    },
    enabled: isValidId && !!project,
  });

  const { data: interviews, isLoading: interviewsLoading } = useQuery<InterviewRecording[]>({
    queryKey: ['/api/projects', projectId, 'interviews'],
    queryFn: async () => {
      const res = await fetch(`/api/projects/${projectId}/interviews`, { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to fetch interviews');
      return res.json();
    },
    enabled: isValidId && !!project,
  });

  const addWebCrawlMutation = useMutation({
    mutationFn: async (url: string) => {
      return apiRequest('POST', `/api/projects/${projectId}/web-crawls`, { url });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/projects', projectId, 'web-crawls'] });
      toast({ title: "URL added", description: "Web page has been queued for crawling" });
      setUrlInput("");
    },
    onError: (error: any) => {
      toast({ title: "Failed to add URL", description: error.message, variant: "destructive" });
    }
  });

  const flushWebCrawlsMutation = useMutation({
    mutationFn: async () => {
      return apiRequest('DELETE', `/api/projects/${projectId}/web-crawls`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/projects', projectId, 'web-crawls'] });
      toast({ title: "Crawled pages cleared", description: "All crawled pages have been removed" });
    },
    onError: (error: any) => {
      toast({ title: "Failed to clear pages", description: error.message, variant: "destructive" });
    }
  });

  const uploadImageMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch(`/api/projects/${projectId}/images`, {
        method: 'POST',
        credentials: 'include',
        body: formData,
      });
      if (!res.ok) throw new Error('Failed to upload image');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/projects', projectId, 'images'] });
      toast({ title: "Image uploaded successfully" });
    },
    onError: (error: any) => {
      toast({ title: "Failed to upload image", description: error.message, variant: "destructive" });
    }
  });

  const deleteImageMutation = useMutation({
    mutationFn: async (imageId: number) => {
      return apiRequest('DELETE', `/api/projects/${projectId}/images/${imageId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/projects', projectId, 'images'] });
      toast({ title: "Image deleted" });
    },
    onError: (error: any) => {
      toast({ title: "Failed to delete image", description: error.message, variant: "destructive" });
    }
  });

  const createInterviewMutation = useMutation({
    mutationFn: async (data: { title: string; intervieweeName?: string; intervieweeRole?: string; recordingUrl?: string; recordingType: string; recordingDuration?: number }) => {
      return apiRequest('POST', `/api/projects/${projectId}/interviews`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/projects', projectId, 'interviews'] });
      toast({ title: "Interview saved", description: "Recording has been saved successfully" });
      setShowNewInterviewDialog(false);
      setNewInterviewTitle("");
      setNewIntervieweeName("");
      setNewIntervieweeRole("");
    },
    onError: (error: any) => {
      toast({ title: "Failed to save interview", description: error.message, variant: "destructive" });
    }
  });

  const transcribeInterviewMutation = useMutation({
    mutationFn: async (interviewId: number) => {
      const res = await fetch(`/api/interviews/${interviewId}/transcribe`, {
        method: 'POST',
        credentials: 'include'
      });
      if (!res.ok) throw new Error('Failed to transcribe interview');
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/projects', projectId, 'interviews'] });
      toast({ title: "Transcription complete", description: "Interview has been transcribed successfully" });
      setIsTranscribing(false);
    },
    onError: (error: any) => {
      toast({ title: "Failed to transcribe", description: error.message, variant: "destructive" });
      setIsTranscribing(false);
    }
  });

  const deleteInterviewMutation = useMutation({
    mutationFn: async (interviewId: number) => {
      return apiRequest('DELETE', `/api/interviews/${interviewId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/projects', projectId, 'interviews'] });
      toast({ title: "Interview deleted" });
      setSelectedInterview(null);
    },
    onError: (error: any) => {
      toast({ title: "Failed to delete interview", description: error.message, variant: "destructive" });
    }
  });

  const [isGenerating, setIsGenerating] = useState(false);
  const [showAddQuestionDialog, setShowAddQuestionDialog] = useState(false);
  const [newQuestionText, setNewQuestionText] = useState("");
  const [newQuestionTier, setNewQuestionTier] = useState<"casual_visitor" | "informed_viewer" | "scholar">("casual_visitor");
  const [isAddingQuestion, setIsAddingQuestion] = useState(false);

  const approveQuestionMutation = useMutation({
    mutationFn: async ({ questionId, approved }: { questionId: number; approved: boolean }) => {
      return apiRequest('PATCH', `/api/questions/${questionId}`, { isApproved: approved });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/projects', projectId, 'questions'] });
    }
  });

  const deleteQuestionMutation = useMutation({
    mutationFn: async (questionId: number) => {
      return apiRequest('DELETE', `/api/questions/${questionId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/projects', projectId, 'questions'] });
      toast({ title: "Question deleted" });
    }
  });

  const addQuestionMutation = useMutation({
    mutationFn: async (data: { question: string; targetAudience: string }) => {
      return apiRequest('POST', `/api/projects/${projectId}/questions`, {
        question: data.question,
        targetAudience: data.targetAudience,
        source: "manual",
        generateAnswer: true
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/projects', projectId, 'questions'] });
      toast({ title: "Question added", description: "Answer generated automatically" });
      setShowAddQuestionDialog(false);
      setNewQuestionText("");
      setNewQuestionTier("casual_visitor");
    },
    onError: (error: any) => {
      toast({ title: "Failed to add question", description: error.message, variant: "destructive" });
    }
  });

  const handleAddQuestion = () => {
    if (addQuestionMutation.isPending) return; // Prevent double submission
    if (!newQuestionText.trim()) {
      toast({ title: "Please enter a question", variant: "destructive" });
      return;
    }
    addQuestionMutation.mutate({
      question: newQuestionText.trim(),
      targetAudience: newQuestionTier
    });
  };

  useEffect(() => {
    if (project?.name) {
      document.title = `Assemble Assets - ${project.name} - MuseumMind V2`;
    } else {
      document.title = "Assemble Assets - MuseumMind V2";
    }
  }, [project?.name]);

  useEffect(() => {
    if (id !== undefined && !isValidId) {
      navigate("/dashboard");
    }
  }, [id, isValidId, navigate]);

  useEffect(() => {
    if (isError) {
      navigate("/dashboard");
    }
  }, [isError, navigate]);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    
    setIsUploading(true);
    
    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const formData = new FormData();
        formData.append('file', file);
        
        const response = await fetch(`/api/projects/${projectId}/documents`, {
          method: 'POST',
          body: formData,
          credentials: 'include'
        });
        
        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.message || 'Upload failed');
        }
      }
      
      toast({
        title: "Upload complete",
        description: `${files.length} file(s) uploaded successfully`
      });
      
      queryClient.invalidateQueries({ queryKey: ['/api/projects', projectId, 'documents'] });
    } catch (error: any) {
      toast({
        title: "Upload failed",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleAddUrl = () => {
    if (!urlInput.trim()) {
      toast({ title: "URL required", description: "Please enter a URL", variant: "destructive" });
      return;
    }
    try {
      new URL(urlInput);
    } catch {
      toast({ title: "Invalid URL", description: "Please enter a valid URL", variant: "destructive" });
      return;
    }
    addWebCrawlMutation.mutate(urlInput);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files?.length) return;

    setIsUploadingImage(true);
    try {
      for (let i = 0; i < files.length; i++) {
        await uploadImageMutation.mutateAsync(files[i]);
      }
    } finally {
      setIsUploadingImage(false);
      if (imageInputRef.current) {
        imageInputRef.current.value = '';
      }
    }
  };

  // Interview recording handlers
  const startRecording = async () => {
    try {
      const constraints = recordingType === "video" 
        ? { video: true, audio: true }
        : { audio: true };
      
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;
      
      if (videoPreviewRef.current && recordingType === "video") {
        videoPreviewRef.current.srcObject = stream;
        videoPreviewRef.current.play();
      }
      
      const mimeType = recordingType === "video" ? "video/webm" : "audio/webm";
      const recorder = new MediaRecorder(stream, { mimeType });
      
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          setRecordedChunks((prev) => [...prev, e.data]);
        }
      };
      
      recorder.start(1000);
      setMediaRecorder(recorder);
      setIsRecording(true);
      setRecordingDuration(0);
      
      recordingTimerRef.current = setInterval(() => {
        setRecordingDuration((prev) => prev + 1);
      }, 1000);
      
    } catch (err: any) {
      toast({ 
        title: "Recording failed", 
        description: err.message || "Could not access camera/microphone", 
        variant: "destructive" 
      });
    }
  };

  const stopRecording = () => {
    if (mediaRecorder && mediaRecorder.state !== "inactive") {
      mediaRecorder.stop();
    }
    
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    
    if (videoPreviewRef.current) {
      videoPreviewRef.current.srcObject = null;
    }
    
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    
    setIsRecording(false);
    setShowNewInterviewDialog(true);
  };

  const saveRecording = async () => {
    if (!newInterviewTitle.trim()) {
      toast({ title: "Title required", description: "Please enter a title for the interview", variant: "destructive" });
      return;
    }
    
    if (recordedChunks.length === 0) {
      toast({ title: "No recording", description: "No recording data found", variant: "destructive" });
      return;
    }
    
    const mimeType = recordingType === "video" ? "video/webm" : "audio/webm";
    const blob = new Blob(recordedChunks, { type: mimeType });
    
    const reader = new FileReader();
    reader.onloadend = async () => {
      const dataUrl = reader.result as string;
      
      createInterviewMutation.mutate({
        title: newInterviewTitle.trim(),
        intervieweeName: newIntervieweeName.trim() || undefined,
        intervieweeRole: newIntervieweeRole.trim() || undefined,
        recordingUrl: dataUrl,
        recordingType,
        recordingDuration: recordingDuration * 1000
      });
      
      setRecordedChunks([]);
      setRecordingDuration(0);
    };
    
    reader.readAsDataURL(blob);
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleTranscribe = (interview: InterviewRecording) => {
    setIsTranscribing(true);
    transcribeInterviewMutation.mutate(interview.id);
  };

  // Bulk upload handlers
  const handleBulkFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files?.length) return;

    const newFiles: BulkUploadFile[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      newFiles.push({
        file,
        preview: URL.createObjectURL(file),
        metadata: {}
      });
    }
    setBulkUploadFiles(prev => [...prev, ...newFiles]);
    
    if (bulkImageInputRef.current) {
      bulkImageInputRef.current.value = '';
    }
  };

  const removeBulkFile = (index: number) => {
    setBulkUploadFiles(prev => {
      const updated = [...prev];
      URL.revokeObjectURL(updated[index].preview);
      updated.splice(index, 1);
      return updated;
    });
    if (selectedBulkFileIndex === index) {
      setSelectedBulkFileIndex(null);
    } else if (selectedBulkFileIndex !== null && selectedBulkFileIndex > index) {
      setSelectedBulkFileIndex(selectedBulkFileIndex - 1);
    }
  };

  const updateFieldMapping = (index: number, field: DublinCoreField) => {
    setFieldMappings(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], field };
      return updated;
    });
  };

  const updateFieldValue = (index: number, value: string) => {
    setFieldMappings(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], value };
      return updated;
    });
  };

  const applyMappingsToSelectedFile = () => {
    if (selectedBulkFileIndex === null) return;
    
    setBulkUploadFiles(prev => {
      const updated = [...prev];
      const metadata: Record<string, string> = {};
      
      fieldMappings.forEach(mapping => {
        if (mapping.field && mapping.value.trim()) {
          metadata[mapping.field] = mapping.value.trim();
        }
      });
      
      updated[selectedBulkFileIndex] = {
        ...updated[selectedBulkFileIndex],
        metadata
      };
      return updated;
    });
    
    toast({ title: "Metadata applied", description: "Dublin Core metadata saved for this image" });
  };

  const applyMappingsToAllFiles = () => {
    setBulkUploadFiles(prev => {
      const metadata: Record<string, string> = {};
      
      fieldMappings.forEach(mapping => {
        if (mapping.field && mapping.value.trim()) {
          metadata[mapping.field] = mapping.value.trim();
        }
      });
      
      return prev.map(file => ({
        ...file,
        metadata: { ...metadata }
      }));
    });
    
    toast({ title: "Metadata applied to all", description: "Dublin Core metadata saved for all images" });
  };

  const handleBulkUpload = async () => {
    if (bulkUploadFiles.length === 0) {
      toast({ title: "No files selected", description: "Please select images to upload", variant: "destructive" });
      return;
    }

    setIsBulkUploading(true);
    let successCount = 0;
    let failCount = 0;

    try {
      for (const uploadFile of bulkUploadFiles) {
        try {
          const formData = new FormData();
          formData.append('file', uploadFile.file);
          if (!noMetadata && Object.keys(uploadFile.metadata).length > 0) {
            formData.append('dublinCore', JSON.stringify(uploadFile.metadata));
          }
          
          const res = await fetch(`/api/projects/${projectId}/images`, {
            method: 'POST',
            credentials: 'include',
            body: formData,
          });
          
          if (res.ok) {
            successCount++;
          } else {
            failCount++;
          }
        } catch {
          failCount++;
        }
      }

      queryClient.invalidateQueries({ queryKey: ['/api/projects', projectId, 'images'] });
      
      toast({
        title: "Bulk upload complete",
        description: `${successCount} image(s) uploaded successfully${failCount > 0 ? `, ${failCount} failed` : ''}`
      });

      // Clean up previews
      bulkUploadFiles.forEach(f => URL.revokeObjectURL(f.preview));
      setBulkUploadFiles([]);
      setFieldMappings(Array(15).fill(null).map(() => ({ field: "", value: "" })));
      setSelectedBulkFileIndex(null);
      setShowBulkUploadDialog(false);
    } finally {
      setIsBulkUploading(false);
    }
  };

  const resetBulkUpload = () => {
    bulkUploadFiles.forEach(f => URL.revokeObjectURL(f.preview));
    setBulkUploadFiles([]);
    setFieldMappings(Array(15).fill(null).map(() => ({ field: "", value: "" })));
    setSelectedBulkFileIndex(null);
    setNoMetadata(false);
  };

  const approvedQuestions = questions?.filter(q => q.isApproved) || [];
  const pendingQuestions = questions?.filter(q => !q.isApproved && q.status !== 'failed') || [];

  if (isLoading) {
    return (
      <BrandedLayout>
        <div className="max-w-6xl mx-auto px-6 py-8">
          <Skeleton className="h-32 w-full mb-6" />
          <Skeleton className="h-96 w-full" />
        </div>
      </BrandedLayout>
    );
  }

  if (!project) {
    return (
      <BrandedLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <AlertCircle className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <h2 className="text-xl font-semibold mb-2">Project not found</h2>
            <Button onClick={() => navigate("/dashboard")} data-testid="button-back-dashboard">
              Back to Dashboard
            </Button>
          </div>
        </div>
      </BrandedLayout>
    );
  }

  return (
    <BrandedLayout>
      <div className="max-w-6xl mx-auto px-6 py-8">
        <ProjectWorkflowHeader
          currentStep={2}
          projectId={id || ""}
          projectName={project.name}
        />

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-4" data-testid="assemble-tabs">
            <TabsTrigger value="interview" data-testid="tab-interview">
              <MessageSquare className="w-4 h-4 mr-2" />
              Interview
            </TabsTrigger>
            <TabsTrigger value="documents" data-testid="tab-documents">
              <FileText className="w-4 h-4 mr-2" />
              Content Upload
            </TabsTrigger>
            <TabsTrigger value="images" data-testid="tab-images">
              <Image className="w-4 h-4 mr-2" />
              Images
            </TabsTrigger>
            <TabsTrigger value="url" data-testid="tab-url">
              <Globe className="w-4 h-4 mr-2" />
              Crawled Content
            </TabsTrigger>
          </TabsList>

          {/* Interview Tab - Combined with Questions */}
          <TabsContent value="interview" className="space-y-6">
            {/* Interview Recording Panel */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Video className="w-5 h-5" />
                      Expert Interview Recording
                    </CardTitle>
                    <CardDescription>
                      Record video or audio interviews with subject matter experts. Recordings are automatically transcribed using AI.
                    </CardDescription>
                  </div>
                  {isRecording && (
                    <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200 animate-pulse">
                      <StopCircle className="w-3 h-3 mr-1" />
                      Recording: {formatDuration(recordingDuration)}
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Recording Type Toggle */}
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">Recording Type:</span>
                  <Button
                    variant={recordingType === "video" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setRecordingType("video")}
                    disabled={isRecording}
                    data-testid="button-recording-video"
                  >
                    <Video className="w-4 h-4 mr-2" />
                    Video
                  </Button>
                  <Button
                    variant={recordingType === "audio" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setRecordingType("audio")}
                    disabled={isRecording}
                    data-testid="button-recording-audio"
                  >
                    <Mic className="w-4 h-4 mr-2" />
                    Audio Only
                  </Button>
                </div>

                {/* Video Preview */}
                {recordingType === "video" && (
                  <div className="relative bg-black rounded-lg overflow-hidden aspect-video max-w-lg">
                    <video
                      ref={videoPreviewRef}
                      className="w-full h-full object-cover"
                      muted
                      playsInline
                    />
                    {!isRecording && !streamRef.current && (
                      <div className="absolute inset-0 flex items-center justify-center text-white/60">
                        <Video className="w-12 h-12" />
                      </div>
                    )}
                  </div>
                )}

                {/* Audio Recording Indicator */}
                {recordingType === "audio" && isRecording && (
                  <div className="bg-muted rounded-lg p-8 flex flex-col items-center justify-center max-w-lg">
                    <div className="relative">
                      <Mic className="w-16 h-16 text-red-500 animate-pulse" />
                      <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 text-lg font-mono">
                        {formatDuration(recordingDuration)}
                      </span>
                    </div>
                    <p className="mt-6 text-sm text-muted-foreground">Recording audio...</p>
                  </div>
                )}

                {/* Recording Controls */}
                <div className="flex items-center gap-2">
                  {!isRecording ? (
                    <Button 
                      onClick={startRecording}
                      data-testid="button-start-recording"
                    >
                      {recordingType === "video" ? (
                        <Video className="w-4 h-4 mr-2" />
                      ) : (
                        <Mic className="w-4 h-4 mr-2" />
                      )}
                      Start Recording
                    </Button>
                  ) : (
                    <Button 
                      variant="destructive"
                      onClick={stopRecording}
                      data-testid="button-stop-recording"
                    >
                      <StopCircle className="w-4 h-4 mr-2" />
                      Stop Recording
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Recorded Interviews List */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <FileAudio className="w-5 h-5" />
                    Recorded Interviews
                  </CardTitle>
                  <CardDescription>
                    Manage your expert interview recordings ({interviews?.length ?? 0} total)
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                {interviewsLoading ? (
                  <div className="space-y-2">
                    <Skeleton className="h-16 w-full" />
                    <Skeleton className="h-16 w-full" />
                  </div>
                ) : (interviews ?? []).length > 0 ? (
                  <ScrollArea className="h-[300px]">
                    <div className="space-y-2">
                      {(interviews ?? []).map((interview) => (
                        <div
                          key={interview.id}
                          className="p-4 border rounded-lg"
                          data-testid={`interview-row-${interview.id}`}
                        >
                          <div className="flex items-start justify-between gap-4 flex-wrap">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1 flex-wrap">
                                <span className="font-medium">{interview.title}</span>
                                <Badge variant="outline">
                                  {interview.recordingType === "video" ? (
                                    <><Video className="w-3 h-3 mr-1" /> Video</>
                                  ) : (
                                    <><Mic className="w-3 h-3 mr-1" /> Audio</>
                                  )}
                                </Badge>
                                {interview.transcript ? (
                                  <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                                    <Check className="w-3 h-3 mr-1" />
                                    Transcribed
                                  </Badge>
                                ) : interview.status === "transcribing" ? (
                                  <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                                    <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                                    Transcribing...
                                  </Badge>
                                ) : (
                                  <Badge variant="outline" className="bg-gray-50 text-gray-600 border-gray-200">
                                    Not Transcribed
                                  </Badge>
                                )}
                              </div>
                              {interview.intervieweeName && (
                                <p className="text-sm text-muted-foreground">
                                  Interviewee: {interview.intervieweeName}
                                  {interview.intervieweeRole && ` (${interview.intervieweeRole})`}
                                </p>
                              )}
                              {interview.recordingDuration && (
                                <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                                  <Clock className="w-3 h-3" />
                                  Duration: {formatDuration(Math.floor((interview.recordingDuration || 0) / 1000))}
                                </p>
                              )}
                              {interview.transcript && (
                                <p className="text-sm mt-2 line-clamp-2 text-muted-foreground">{interview.transcript}</p>
                              )}
                            </div>
                            <div className="flex items-center gap-1 flex-shrink-0">
                              {interview.recordingUrl && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => setSelectedInterview(interview)}
                                  data-testid={`button-play-${interview.id}`}
                                >
                                  <Play className="w-4 h-4" />
                                </Button>
                              )}
                              {!interview.transcript && interview.status !== "transcribing" && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleTranscribe(interview)}
                                  disabled={isTranscribing || transcribeInterviewMutation.isPending}
                                  data-testid={`button-transcribe-${interview.id}`}
                                >
                                  {transcribeInterviewMutation.isPending ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                  ) : (
                                    <FileText className="w-4 h-4" />
                                  )}
                                </Button>
                              )}
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => deleteInterviewMutation.mutate(interview.id)}
                                disabled={deleteInterviewMutation.isPending}
                                data-testid={`button-delete-interview-${interview.id}`}
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <FileAudio className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>No interview recordings yet</p>
                    <p className="text-sm mt-1">Start recording an expert interview above</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Questions Panel - Below Interview */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <HelpCircle className="w-5 h-5" />
                    Questions
                  </CardTitle>
                  <CardDescription>
                    Manage questions for your project ({questions?.length ?? 0} total, {approvedQuestions.length} approved)
                  </CardDescription>
                </div>
                <Button 
                  onClick={() => setShowAddQuestionDialog(true)}
                  data-testid="button-add-question"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Question
                </Button>
              </CardHeader>
              <CardContent className="space-y-4">
                {questionsLoading ? (
                  <div className="space-y-2">
                    <Skeleton className="h-16 w-full" />
                    <Skeleton className="h-16 w-full" />
                    <Skeleton className="h-16 w-full" />
                  </div>
                ) : (questions ?? []).length > 0 ? (
                  <ScrollArea className="h-[400px]">
                    <div className="space-y-2">
                      {(questions ?? []).map((q) => (
                        <div
                          key={q.id}
                          className="p-3 border rounded-lg flex items-start justify-between gap-4"
                          data-testid={`question-row-${q.id}`}
                        >
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1 flex-wrap">
                              <Badge 
                                variant="outline" 
                                className={
                                  q.targetAudience === "casual_visitor" 
                                    ? "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950 dark:text-blue-300 dark:border-blue-800" 
                                    : q.targetAudience === "informed_viewer"
                                    ? "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-800"
                                    : "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950 dark:text-purple-300 dark:border-purple-800"
                                }
                                data-testid={`badge-tier-${q.id}`}
                              >
                                {q.targetAudience === "casual_visitor" 
                                  ? "Casual" 
                                  : q.targetAudience === "informed_viewer" 
                                  ? "Informed" 
                                  : "Scholar"}
                              </Badge>
                              {q.answer && q.answer.trim().length > 0 ? (
                                <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 dark:bg-green-950 dark:text-green-300 dark:border-green-800">
                                  Answered
                                </Badge>
                              ) : (
                                <Badge variant="outline" className="bg-gray-50 text-gray-600 border-gray-200 dark:bg-gray-900 dark:text-gray-400 dark:border-gray-700">
                                  Pending Answer
                                </Badge>
                              )}
                              {q.isApproved ? (
                                <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-800">
                                  <Check className="w-3 h-3 mr-1" />
                                  Approved
                                </Badge>
                              ) : (
                                <Badge variant="outline" className="bg-orange-50 text-orange-600 border-orange-200 dark:bg-orange-950 dark:text-orange-400 dark:border-orange-800">
                                  Unapproved
                                </Badge>
                              )}
                            </div>
                            <p className="text-sm font-medium">{q.question}</p>
                            {q.answer && q.answer.trim().length > 0 && (
                              <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{q.answer}</p>
                            )}
                          </div>
                          <div className="flex items-center gap-1 flex-shrink-0">
                            <Button
                              size="sm"
                              variant={q.isApproved ? "outline" : "default"}
                              className="h-8"
                              onClick={() => approveQuestionMutation.mutate({ questionId: q.id, approved: !q.isApproved })}
                              disabled={approveQuestionMutation.isPending || !(q.answer && q.answer.trim().length > 0)}
                              title={!(q.answer && q.answer.trim().length > 0) ? "Question needs an answer before approval" : (q.isApproved ? "Click to unapprove" : "Click to approve")}
                              data-testid={`button-approve-${q.id}`}
                            >
                              {q.isApproved ? "Unapprove" : "Approve"}
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => deleteQuestionMutation.mutate(q.id)}
                              disabled={deleteQuestionMutation.isPending}
                              data-testid={`button-delete-${q.id}`}
                            >
                              <Trash2 className="w-4 h-4 text-muted-foreground" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                ) : (
                  <div className="text-center py-12">
                    <HelpCircle className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                    <h3 className="font-medium mb-2">No Questions Yet</h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      Questions are generated automatically when you upload content, or you can add them manually.
                    </p>
                    <Button onClick={() => setShowAddQuestionDialog(true)} data-testid="button-add-first-question">
                      <Plus className="w-4 h-4 mr-2" />
                      Add Your First Question
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Content Upload Tab */}
          <TabsContent value="documents" className="space-y-6">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".pdf,.doc,.docx,.txt"
              onChange={handleFileSelect}
              className="hidden"
              data-testid="input-file"
            />
            
            {/* Upload Section */}
            <Card>
              <CardContent className="p-6">
                <h2 className="text-xl font-bold mb-1">Upload Documents</h2>
                <p className="text-muted-foreground text-sm mb-4">
                  Upload PDF, DOCX, or TXT files. Questions will be generated automatically.
                </p>
                
                <div className="space-y-2">
                  <label className="text-sm font-medium block">
                    Select File
                  </label>
                  <div className="flex items-center gap-3">
                    <div className="flex-1 border rounded-md px-3 py-2 text-muted-foreground">
                      {isUploading ? "Uploading..." : "Choose File  No file chosen"}
                    </div>
                    <Button
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isUploading}
                      data-testid="button-upload"
                    >
                      {isUploading ? (
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      ) : (
                        <Upload className="w-4 h-4 mr-2" />
                      )}
                      Upload
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Document Library */}
            <Card>
              <CardContent className="p-6">
                <h2 className="text-xl font-bold mb-1">Document Library</h2>
                <p className="text-muted-foreground text-sm mb-4">
                  {documents?.length || 0} documents uploaded
                </p>
                
                {(!documents || documents.length === 0) ? (
                  <div className="text-center py-8 text-muted-foreground">
                    No documents uploaded yet
                  </div>
                ) : (
                  <div className="space-y-3">
                    {documents.map((doc) => (
                      <div
                        key={doc.id}
                        className="flex items-center justify-between p-4 bg-muted rounded-lg gap-2"
                        data-testid={`document-${doc.id}`}
                      >
                        <div className="flex items-center gap-3 flex-1">
                          <FileText className="h-5 w-5 text-muted-foreground flex-shrink-0" />
                          <div className="flex-1 min-w-0">
                            <div className="font-medium truncate">{doc.fileName}</div>
                            <div className="text-sm text-muted-foreground">
                              {(doc.fileSize / 1024).toFixed(1)} KB
                            </div>
                          </div>
                        </div>
                        <Badge variant="secondary">{doc.status}</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Images Tab */}
          <TabsContent value="images" className="space-y-6">
            <input
              ref={imageInputRef}
              type="file"
              multiple
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
              data-testid="input-image-file"
            />
            <input
              ref={bulkImageInputRef}
              type="file"
              multiple
              accept="image/*"
              onChange={handleBulkFileSelect}
              className="hidden"
              data-testid="input-bulk-image-file"
            />
            
            {/* Upload Section */}
            <Card>
              <CardContent className="p-6">
                <h2 className="text-xl font-bold mb-1">Upload Images</h2>
                <p className="text-muted-foreground text-sm mb-4">
                  Upload images for your project slideshows, videos, and presentations.
                </p>
                
                <div className="flex items-center gap-3">
                  <div className="flex-1 border rounded-md px-3 py-2 text-muted-foreground">
                    {isUploadingImage ? "Uploading..." : "Choose images (JPG, PNG, GIF, WebP)"}
                  </div>
                  <Button
                    onClick={() => imageInputRef.current?.click()}
                    disabled={isUploadingImage}
                    data-testid="button-upload-image"
                  >
                    {isUploadingImage ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <Upload className="w-4 h-4 mr-2" />
                    )}
                    Quick Upload
                  </Button>
                  <Button
                    onClick={() => setShowBulkUploadDialog(true)}
                    data-testid="button-bulk-upload"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Bulk Upload
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Image Library */}
            <Card>
              <CardContent className="p-6">
                <h2 className="text-xl font-bold mb-1">Image Library</h2>
                <p className="text-muted-foreground text-sm mb-4">
                  {projectImages?.length || 0} images uploaded
                </p>
                
                {imagesLoading ? (
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {[1, 2, 3, 4].map((i) => (
                      <Skeleton key={i} className="aspect-square rounded-lg" />
                    ))}
                  </div>
                ) : (!projectImages || projectImages.length === 0) ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Image className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>No images uploaded yet</p>
                    <p className="text-sm mt-1">Upload images to use in your slideshows and videos</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {projectImages.map((img) => (
                      <div
                        key={img.id}
                        className="group relative aspect-square rounded-lg overflow-hidden border bg-muted"
                        data-testid={`image-card-${img.id}`}
                      >
                        <img
                          src={img.fileUrl}
                          alt={img.altText || img.fileName}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="text-white hover:bg-white/20"
                            onClick={() => deleteImageMutation.mutate(img.id)}
                            disabled={deleteImageMutation.isPending}
                            data-testid={`button-delete-image-${img.id}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                        <div className="absolute bottom-0 left-0 right-0 p-2 bg-gradient-to-t from-black/70 to-transparent">
                          <p className="text-white text-xs truncate">{img.fileName}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* URL Tab */}
          <TabsContent value="url" className="space-y-6">
            {/* Crawl Section */}
            <Card>
              <CardContent className="p-6">
                <h2 className="text-xl font-bold mb-1">Crawl Web Pages</h2>
                <p className="text-muted-foreground text-sm mb-4">
                  Enter a URL to crawl and extract content. Questions will be generated automatically.
                </p>
                
                <div className="space-y-2">
                  <label className="text-sm font-medium block">
                    Website URL
                  </label>
                  <div className="flex items-center gap-3">
                    <Input
                      type="url"
                      placeholder="https://example.com/page"
                      value={urlInput}
                      onChange={(e) => setUrlInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleAddUrl()}
                      className="flex-1"
                      data-testid="input-url"
                    />
                    <Button
                      onClick={handleAddUrl}
                      disabled={addWebCrawlMutation.isPending}
                      data-testid="button-crawl"
                    >
                      {addWebCrawlMutation.isPending ? (
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      ) : (
                        <Globe className="w-4 h-4 mr-2" />
                      )}
                      Crawl Page
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Crawled Pages */}
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
                  <div>
                    <h2 className="text-xl font-bold">Crawled Pages</h2>
                    <p className="text-muted-foreground text-sm">
                      {webCrawls?.length || 0} pages crawled
                    </p>
                  </div>
                  {webCrawls && webCrawls.length > 0 && (
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => flushWebCrawlsMutation.mutate()}
                      disabled={flushWebCrawlsMutation.isPending}
                      data-testid="button-flush-all"
                    >
                      Flush All
                    </Button>
                  )}
                </div>
                
                {(!webCrawls || webCrawls.length === 0) ? (
                  <div className="text-center py-8 text-muted-foreground">
                    No pages crawled yet
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b">
                          <th className="text-left py-3 px-4 font-medium">Page Title</th>
                          <th className="text-left py-3 px-4 font-medium">URL</th>
                          <th className="text-left py-3 px-4 font-medium">Crawled</th>
                        </tr>
                      </thead>
                      <tbody>
                        {webCrawls.map((crawl) => (
                          <tr 
                            key={crawl.id} 
                            className="border-b"
                            data-testid={`crawl-row-${crawl.id}`}
                          >
                            <td className="py-3 px-4">{crawl.url.split('/').pop() || 'Page'}</td>
                            <td className="py-3 px-4 text-blue-600 truncate max-w-xs">{crawl.url}</td>
                            <td className="py-3 px-4 text-muted-foreground">
                              {crawl.createdAt ? new Date(crawl.createdAt).toLocaleDateString() : '-'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

        </Tabs>
      </div>

      {/* Add Question Dialog */}
      <Dialog open={showAddQuestionDialog} onOpenChange={setShowAddQuestionDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New Question</DialogTitle>
            <DialogDescription>
              Enter your question and select the audience tier. An answer will be generated automatically.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="question">Question</Label>
              <Textarea
                id="question"
                placeholder="Enter your question here..."
                value={newQuestionText}
                onChange={(e) => setNewQuestionText(e.target.value)}
                rows={3}
                disabled={addQuestionMutation.isPending}
                data-testid="input-new-question"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tier">Audience Tier</Label>
              <Select 
                value={newQuestionTier} 
                onValueChange={(v) => setNewQuestionTier(v as "casual_visitor" | "informed_viewer" | "scholar")}
                disabled={addQuestionMutation.isPending}
              >
                <SelectTrigger data-testid="select-tier">
                  <SelectValue placeholder="Select audience tier" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="casual_visitor">Casual Visitor</SelectItem>
                  <SelectItem value="informed_viewer">Informed Viewer</SelectItem>
                  <SelectItem value="scholar">Scholar</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                {newQuestionTier === "casual_visitor" 
                  ? "For first-time museum visitors without prior knowledge"
                  : newQuestionTier === "informed_viewer"
                  ? "For visitors with working knowledge of the subject"
                  : "For researchers and art professionals seeking deep analysis"}
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setShowAddQuestionDialog(false)}
              disabled={addQuestionMutation.isPending}
              data-testid="button-cancel-question"
            >
              Cancel
            </Button>
            <Button 
              onClick={handleAddQuestion}
              disabled={addQuestionMutation.isPending || !newQuestionText.trim()}
              data-testid="button-save-question"
            >
              {addQuestionMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Generating Answer...
                </>
              ) : (
                "Add Question"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Save New Interview Dialog */}
      <Dialog open={showNewInterviewDialog} onOpenChange={(open) => {
        if (!open) {
          setRecordedChunks([]);
          setRecordingDuration(0);
        }
        setShowNewInterviewDialog(open);
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Save Interview Recording</DialogTitle>
            <DialogDescription>
              Enter details about this interview recording. Duration: {formatDuration(recordingDuration)}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="interview-title">Title *</Label>
              <Input
                id="interview-title"
                placeholder="e.g., Interview with Curator about Renaissance Collection"
                value={newInterviewTitle}
                onChange={(e) => setNewInterviewTitle(e.target.value)}
                data-testid="input-interview-title"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="interviewee-name">Interviewee Name</Label>
              <Input
                id="interviewee-name"
                placeholder="e.g., Dr. Sarah Johnson"
                value={newIntervieweeName}
                onChange={(e) => setNewIntervieweeName(e.target.value)}
                data-testid="input-interviewee-name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="interviewee-role">Interviewee Role</Label>
              <Input
                id="interviewee-role"
                placeholder="e.g., Senior Curator, Conservation Specialist"
                value={newIntervieweeRole}
                onChange={(e) => setNewIntervieweeRole(e.target.value)}
                data-testid="input-interviewee-role"
              />
            </div>
          </div>
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => {
                setShowNewInterviewDialog(false);
                setRecordedChunks([]);
                setRecordingDuration(0);
              }}
              disabled={createInterviewMutation.isPending}
              data-testid="button-cancel-interview"
            >
              Discard
            </Button>
            <Button 
              onClick={saveRecording}
              disabled={createInterviewMutation.isPending || !newInterviewTitle.trim()}
              data-testid="button-save-interview"
            >
              {createInterviewMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save Interview"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Interview Playback Dialog */}
      <Dialog open={!!selectedInterview} onOpenChange={(open) => !open && setSelectedInterview(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{selectedInterview?.title}</DialogTitle>
            <DialogDescription>
              {selectedInterview?.intervieweeName && (
                <>Interviewee: {selectedInterview.intervieweeName}
                {selectedInterview.intervieweeRole && ` (${selectedInterview.intervieweeRole})`}</>
              )}
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            {selectedInterview?.recordingType === "video" ? (
              <video
                src={selectedInterview?.recordingUrl || ""}
                controls
                className="w-full rounded-lg"
                data-testid="video-playback"
              />
            ) : (
              <audio
                src={selectedInterview?.recordingUrl || ""}
                controls
                className="w-full"
                data-testid="audio-playback"
              />
            )}
            {selectedInterview?.transcript && (
              <div className="mt-4 p-4 bg-muted rounded-lg">
                <h4 className="font-medium mb-2">Transcript</h4>
                <ScrollArea className="h-48">
                  <p className="text-sm whitespace-pre-wrap">{selectedInterview.transcript}</p>
                </ScrollArea>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedInterview(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bulk Upload Dialog */}
      <Dialog open={showBulkUploadDialog} onOpenChange={(open) => {
        if (!open) {
          resetBulkUpload();
        }
        setShowBulkUploadDialog(open);
      }}>
        <DialogContent className="max-w-5xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Bulk Upload with Dublin Core Metadata</DialogTitle>
            <DialogDescription>
              Upload multiple images and apply standardized Dublin Core metadata fields for collection cataloging.
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex items-center gap-2 py-2 border-b">
            <Checkbox
              id="no-metadata"
              checked={noMetadata}
              onCheckedChange={(checked) => setNoMetadata(checked === true)}
              data-testid="checkbox-no-metadata"
            />
            <label htmlFor="no-metadata" className="text-sm cursor-pointer">
              No metadata (upload images only)
            </label>
          </div>
          
          <div className="flex-1 overflow-hidden flex gap-4">
            {/* Left Panel - Files */}
            <div className="w-1/3 flex flex-col border-r pr-4">
              <div className="mb-3">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => bulkImageInputRef.current?.click()}
                  className="w-full"
                  data-testid="button-add-bulk-files"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Images
                </Button>
              </div>
              
              <div className="text-sm font-medium mb-2">
                Selected Files ({bulkUploadFiles.length})
              </div>
              
              <ScrollArea className="flex-1 h-[300px]">
                <div className="space-y-2 pr-2">
                  {bulkUploadFiles.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground text-sm">
                      <Image className="w-8 h-8 mx-auto mb-2 opacity-50" />
                      <p>No images selected</p>
                      <p className="text-xs mt-1">Click "Add Images" to get started</p>
                    </div>
                  ) : (
                    bulkUploadFiles.map((file, index) => (
                      <div
                        key={index}
                        className={`flex items-center gap-2 p-2 rounded-md cursor-pointer transition-colors ${
                          selectedBulkFileIndex === index 
                            ? 'bg-primary/10 border border-primary' 
                            : 'bg-muted hover-elevate'
                        }`}
                        onClick={() => setSelectedBulkFileIndex(index)}
                        data-testid={`bulk-file-${index}`}
                      >
                        <img
                          src={file.preview}
                          alt={file.file.name}
                          className="w-10 h-10 object-cover rounded"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{file.file.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {Object.keys(file.metadata).length} fields
                          </p>
                        </div>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-6 w-6"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeBulkFile(index);
                          }}
                          data-testid={`button-remove-bulk-file-${index}`}
                        >
                          <X className="w-3 h-3" />
                        </Button>
                      </div>
                    ))
                  )}
                </div>
              </ScrollArea>
            </div>
            
            {/* Right Panel - Metadata Fields */}
            <div className="flex-1 flex flex-col">
              {noMetadata ? (
                <div className="flex-1 flex items-center justify-center">
                  <div className="text-center text-muted-foreground">
                    <Image className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p className="font-medium">No metadata mode</p>
                    <p className="text-sm mt-1">Images will be uploaded without Dublin Core metadata</p>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
                    <div className="text-sm font-medium">
                      Dublin Core Fields
                      {selectedBulkFileIndex !== null && (
                        <span className="text-muted-foreground ml-2">
                          (editing: {bulkUploadFiles[selectedBulkFileIndex]?.file.name})
                        </span>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={applyMappingsToSelectedFile}
                        disabled={selectedBulkFileIndex === null}
                        data-testid="button-apply-to-selected"
                      >
                        Apply to Selected
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={applyMappingsToAllFiles}
                        disabled={bulkUploadFiles.length === 0}
                        data-testid="button-apply-to-all"
                      >
                        Apply to All
                      </Button>
                    </div>
                  </div>
                  
                  <ScrollArea className="flex-1 h-[300px]">
                    <div className="space-y-3 pr-4">
                      {fieldMappings.map((mapping, index) => (
                        <div key={index} className="flex items-center gap-3">
                          <div className="text-sm text-muted-foreground w-6">{index + 1}.</div>
                          <Select
                            value={mapping.field}
                            onValueChange={(v) => updateFieldMapping(index, v as DublinCoreField)}
                          >
                            <SelectTrigger className="w-40" data-testid={`select-dc-field-${index}`}>
                              <SelectValue placeholder="Select field" />
                            </SelectTrigger>
                            <SelectContent>
                              {DUBLIN_CORE_FIELDS.map((dcField) => (
                                <SelectItem key={dcField.value} value={dcField.value || "empty"}>
                                  {dcField.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <Input
                            placeholder={mapping.field ? `Enter ${mapping.field}...` : "Select a field first"}
                            value={mapping.value}
                            onChange={(e) => updateFieldValue(index, e.target.value)}
                            disabled={!mapping.field}
                            className="flex-1"
                            data-testid={`input-dc-value-${index}`}
                          />
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                  
                  <div className="mt-4 p-3 bg-muted/50 rounded-lg">
                    <p className="text-xs text-muted-foreground">
                      <strong>Dublin Core</strong> is an internationally recognized metadata standard for describing digital resources. 
                      Select fields from the dropdown and enter values. Use "Apply to Selected" for individual images or "Apply to All" for batch metadata.
                    </p>
                  </div>
                </>
              )}
            </div>
          </div>
          
          <DialogFooter className="mt-4">
            <Button
              variant="outline"
              onClick={() => {
                resetBulkUpload();
                setShowBulkUploadDialog(false);
              }}
              disabled={isBulkUploading}
              data-testid="button-cancel-bulk-upload"
            >
              Cancel
            </Button>
            <Button
              onClick={handleBulkUpload}
              disabled={isBulkUploading || bulkUploadFiles.length === 0}
              data-testid="button-submit-bulk-upload"
            >
              {isBulkUploading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4 mr-2" />
                  Upload {bulkUploadFiles.length} Image{bulkUploadFiles.length !== 1 ? 's' : ''}
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </BrandedLayout>
  );
}
