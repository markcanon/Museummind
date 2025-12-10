import { useState, useRef, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import BrandedLayout from "@/components/BrandedLayout";
import WizardProgressBar from "@/components/WizardProgressBar";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Progress } from "@/components/ui/progress";
import { 
  Plus,
  Image as ImageIcon,
  GripVertical,
  Trash2,
  Edit,
  Eye,
  EyeOff,
  Loader2,
  Save,
  Mic,
  Keyboard,
  ArrowRight,
  ArrowLeft,
  PlayCircle,
  Upload,
  X,
} from "lucide-react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  rectSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { Project, ContentModule } from "@shared/schema";

const POSITIVE_FRICTION_BLUE = "#4a90a4";

interface SortableImageCardProps {
  module: ContentModule;
  index: number;
  expandedModules: Set<number>;
  toggleExpand: (id: number) => void;
  onEdit: (module: ContentModule) => void;
  onDelete: (id: number) => void;
}

function SortableImageCard({
  module,
  index,
  expandedModules,
  toggleExpand,
  onEdit,
  onDelete,
}: SortableImageCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: module.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const isExpanded = expandedModules.has(module.id);

  return (
    <Card
      ref={setNodeRef}
      style={style}
      data-testid={`module-${module.id}`}
      className="overflow-hidden bg-white"
    >
      <div className="relative aspect-square flex items-center justify-center bg-gray-100">
        {module.imageUrl ? (
          <img
            src={module.imageUrl}
            alt={module.contentText?.substring(0, 50) || "Image"}
            className="max-w-full max-h-full object-contain"
            onError={(e) => {
              (e.target as HTMLImageElement).src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100"><rect fill="%23f3f4f6" width="100" height="100"/><text x="50" y="50" text-anchor="middle" fill="%239ca3af" font-size="14">No Image</text></svg>';
            }}
          />
        ) : (
          <ImageIcon className="w-12 h-12 text-gray-400" />
        )}
      </div>

      <CardContent className="p-2 flex items-center justify-center gap-1 border-t bg-gray-50">
        <Button
          {...attributes}
          {...listeners}
          variant="ghost"
          size="icon"
          className="h-8 w-8 cursor-grab active:cursor-grabbing"
          data-testid={`button-drag-${module.id}`}
          title="Drag to reorder"
        >
          <GripVertical className="w-4 h-4 text-gray-600" />
        </Button>
        
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={() => toggleExpand(module.id)}
          data-testid={`button-expand-${module.id}`}
          title={isExpanded ? "Hide content" : "Show content"}
        >
          {isExpanded ? (
            <EyeOff className="w-4 h-4 text-gray-600" />
          ) : (
            <Eye className="w-4 h-4 text-gray-600" />
          )}
        </Button>

        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={() => onEdit(module)}
          data-testid={`button-edit-${module.id}`}
          title="Edit image"
        >
          <Edit className="w-4 h-4 text-gray-600" />
        </Button>

        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={() => onDelete(module.id)}
          data-testid={`button-delete-${module.id}`}
          title="Delete image"
        >
          <Trash2 className="w-4 h-4 text-gray-600" />
        </Button>
      </CardContent>

      {isExpanded && (
        <CardContent className="p-3 border-t bg-white">
          {module.contentText ? (
            <p className="text-xs text-gray-600 whitespace-pre-wrap line-clamp-4">
              {module.contentText}
            </p>
          ) : (
            <p className="text-xs text-gray-400 italic">
              No content added. Click edit to add description.
            </p>
          )}
        </CardContent>
      )}
    </Card>
  );
}

export default function ProjectProgramming() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  
  const parsedId = id !== undefined ? parseInt(id, 10) : undefined;
  const isValidId = parsedId !== undefined && !isNaN(parsedId) && parsedId > 0;
  const projectId = isValidId ? parsedId : null;

  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [editingModule, setEditingModule] = useState<ContentModule | null>(null);
  const [moduleContent, setModuleContent] = useState("");
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [inputMethod, setInputMethod] = useState<"type" | "voice">("type");
  const [isRecording, setIsRecording] = useState(false);
  const [expandedModules, setExpandedModules] = useState<Set<number>>(new Set());
  const recognitionRef = useRef<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Bulk upload state
  const [showBulkUploadDialog, setShowBulkUploadDialog] = useState(false);
  const [bulkFiles, setBulkFiles] = useState<File[]>([]);
  const [bulkPreviews, setBulkPreviews] = useState<string[]>([]);
  const [bulkUploadProgress, setBulkUploadProgress] = useState(0);
  const [isBulkUploading, setIsBulkUploading] = useState(false);
  const bulkFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  useEffect(() => {
    if (id !== undefined && !isValidId) {
      navigate("/dashboard");
    }
  }, [id, isValidId, navigate]);

  const { data: project, isLoading: projectLoading, isError } = useQuery<Project>({
    queryKey: ['/api/projects', projectId],
    queryFn: async () => {
      const res = await fetch(`/api/projects/${projectId}`, { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to fetch project');
      return res.json();
    },
    enabled: isValidId,
    retry: false,
  });

  const { data: modules = [], isLoading: modulesLoading } = useQuery<ContentModule[]>({
    queryKey: ['/api/projects', projectId, 'content-modules'],
    queryFn: async () => {
      const res = await fetch(`/api/projects/${projectId}/content-modules`, { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to fetch content modules');
      return res.json();
    },
    enabled: isValidId && !!project,
  });

  useEffect(() => {
    if (project?.name) {
      document.title = `Content Programming - ${project.name} - MuseumMind V2`;
    } else {
      document.title = "Content Programming - MuseumMind V2";
    }
  }, [project?.name]);

  useEffect(() => {
    if (isError) {
      navigate("/dashboard");
    }
  }, [isError, navigate]);

  const createModuleMutation = useMutation({
    mutationFn: async (data: { content: string; image?: File }) => {
      const formData = new FormData();
      formData.append("content", data.content || "");
      formData.append("projectId", String(projectId));
      
      if (data.image) {
        formData.append("image", data.image);
      }
      
      const res = await fetch(`/api/projects/${projectId}/content-modules`, {
        method: "POST",
        body: formData,
        credentials: "include",
      });
      
      if (!res.ok) {
        throw new Error(await res.text());
      }
      
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/projects', projectId, 'content-modules'] });
      toast({ title: "Image saved successfully" });
      resetForm();
    },
    onError: (error: any) => {
      toast({ title: "Failed to save", description: error.message, variant: "destructive" });
    }
  });

  const updateModuleMutation = useMutation({
    mutationFn: async ({ moduleId, data }: { moduleId: number; data: Partial<ContentModule> }) => {
      const res = await fetch(`/api/projects/${projectId}/content-modules/${moduleId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(data)
      });
      if (!res.ok) throw new Error('Failed to update content module');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/projects', projectId, 'content-modules'] });
      toast({ title: "Image updated" });
      resetForm();
    },
    onError: (error: any) => {
      toast({ title: "Failed to update", description: error.message, variant: "destructive" });
    }
  });

  const deleteModuleMutation = useMutation({
    mutationFn: async (moduleId: number) => {
      const res = await fetch(`/api/projects/${projectId}/content-modules/${moduleId}`, {
        method: 'DELETE',
        credentials: 'include'
      });
      if (!res.ok) throw new Error('Failed to delete content module');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/projects', projectId, 'content-modules'] });
      toast({ title: "Image deleted" });
    },
    onError: (error: any) => {
      toast({ title: "Failed to delete", description: error.message, variant: "destructive" });
    }
  });

  const resetForm = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    
    setModuleContent("");
    setSelectedImage(null);
    setImagePreview(null);
    setShowCreateDialog(false);
    setEditingModule(null);
    setInputMethod("type");
    setIsRecording(false);
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setSelectedImage(file);
    
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    } else {
      setImagePreview(null);
    }
  };

  // Bulk upload handlers
  const handleBulkFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    
    setBulkFiles(files);
    
    // Generate previews for all files
    const previewPromises = files.map((file) => {
      return new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.readAsDataURL(file);
      });
    });
    
    Promise.all(previewPromises).then(setBulkPreviews);
  };

  const removeBulkFile = (index: number) => {
    setBulkFiles((prev) => prev.filter((_, i) => i !== index));
    setBulkPreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const resetBulkUpload = () => {
    setBulkFiles([]);
    setBulkPreviews([]);
    setBulkUploadProgress(0);
    setIsBulkUploading(false);
    setShowBulkUploadDialog(false);
    if (bulkFileInputRef.current) {
      bulkFileInputRef.current.value = "";
    }
  };

  const handleBulkUpload = async () => {
    if (bulkFiles.length === 0) return;
    
    setIsBulkUploading(true);
    setBulkUploadProgress(0);
    
    let successCount = 0;
    let errorCount = 0;
    
    for (let i = 0; i < bulkFiles.length; i++) {
      const file = bulkFiles[i];
      const formData = new FormData();
      formData.append("content", "");
      formData.append("projectId", String(projectId));
      formData.append("image", file);
      
      try {
        const res = await fetch(`/api/projects/${projectId}/content-modules`, {
          method: "POST",
          body: formData,
          credentials: "include",
        });
        
        if (res.ok) {
          successCount++;
        } else {
          errorCount++;
        }
      } catch {
        errorCount++;
      }
      
      // Update progress
      setBulkUploadProgress(Math.round(((i + 1) / bulkFiles.length) * 100));
    }
    
    // Refresh the modules list
    queryClient.invalidateQueries({ queryKey: ['/api/projects', projectId, 'content-modules'] });
    
    if (errorCount === 0) {
      toast({ title: `${successCount} images uploaded successfully` });
    } else {
      toast({ 
        title: `Upload complete`, 
        description: `${successCount} succeeded, ${errorCount} failed`,
        variant: errorCount > 0 ? "destructive" : "default"
      });
    }
    
    resetBulkUpload();
  };

  const handleVoiceInput = () => {
    if (isRecording && recognitionRef.current) {
      recognitionRef.current.stop();
      return;
    }

    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      toast({
        variant: "destructive",
        title: "Voice input not supported",
        description: "Your browser doesn't support voice recognition",
      });
      return;
    }

    const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
    const recognition = new SpeechRecognition();
    recognitionRef.current = recognition;
    
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onstart = () => {
      setIsRecording(true);
    };

    recognition.onresult = (event: any) => {
      let finalTranscript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcript + ' ';
        }
      }
      if (finalTranscript) {
        setModuleContent(prev => prev + finalTranscript);
      }
    };

    recognition.onerror = (event: any) => {
      setIsRecording(false);
      recognitionRef.current = null;
      toast({
        variant: "destructive",
        title: "Voice recognition error",
        description: event.error,
      });
    };

    recognition.onend = () => {
      setIsRecording(false);
      recognitionRef.current = null;
    };

    recognition.start();
  };

  const handleCreate = () => {
    if (!moduleContent.trim() && !selectedImage) {
      toast({
        variant: "destructive",
        title: "Content required",
        description: "Please add content or an image",
      });
      return;
    }

    createModuleMutation.mutate({
      content: moduleContent,
      image: selectedImage || undefined,
    });
  };

  const handleEdit = (module: ContentModule) => {
    setEditingModule(module);
    setModuleContent(module.contentText || "");
    setImagePreview(module.imageUrl || null);
    setShowCreateDialog(true);
  };

  const handleSaveEdit = () => {
    if (!editingModule) return;
    updateModuleMutation.mutate({
      moduleId: editingModule.id,
      data: {
        contentText: moduleContent || undefined,
      }
    });
  };

  const toggleExpand = (moduleId: number) => {
    setExpandedModules(prev => {
      const newSet = new Set(prev);
      if (newSet.has(moduleId)) {
        newSet.delete(moduleId);
      } else {
        newSet.add(moduleId);
      }
      return newSet;
    });
  };

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const sortedModules = [...modules].sort((a, b) => (a.order || 0) - (b.order || 0));

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = sortedModules.findIndex((m) => m.id === active.id);
      const newIndex = sortedModules.findIndex((m) => m.id === over.id);

      if (oldIndex !== -1 && newIndex !== -1) {
        const reordered = arrayMove(sortedModules, oldIndex, newIndex);
        
        queryClient.setQueryData(['/api/projects', projectId, 'content-modules'], reordered);

        try {
          await Promise.all(
            reordered.map((module, index) =>
              fetch(`/api/projects/${projectId}/content-modules/${module.id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ order: index })
              })
            )
          );
          queryClient.invalidateQueries({ queryKey: ['/api/projects', projectId, 'content-modules'] });
        } catch (error) {
          toast({ title: "Failed to update order", variant: "destructive" });
          queryClient.invalidateQueries({ queryKey: ['/api/projects', projectId, 'content-modules'] });
        }
      }
    }
  };

  if (id === undefined || projectLoading) {
    return (
      <BrandedLayout>
        <div 
          className="min-h-screen -mx-6 -my-6 px-6 py-8 flex items-center justify-center"
          style={{ backgroundColor: POSITIVE_FRICTION_BLUE }}
        >
          <div className="text-center">
            <div className="h-8 w-8 border-4 border-white border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-white">Loading project...</p>
          </div>
        </div>
      </BrandedLayout>
    );
  }

  if (!project || isError) {
    return (
      <BrandedLayout>
        <div 
          className="min-h-screen -mx-6 -my-6 px-6 py-8 flex items-center justify-center"
          style={{ backgroundColor: POSITIVE_FRICTION_BLUE }}
        >
          <div className="text-center text-white">
            <h2 className="text-xl font-semibold mb-4">Project not found</h2>
            <Button 
              onClick={() => navigate("/dashboard")} 
              variant="outline"
              className="bg-white text-gray-800"
              data-testid="button-back-dashboard"
            >
              Back to Dashboard
            </Button>
          </div>
        </div>
      </BrandedLayout>
    );
  }

  return (
    <BrandedLayout>
      <div 
        className="min-h-screen -mx-6 -my-6 px-6 py-8"
        style={{ backgroundColor: POSITIVE_FRICTION_BLUE }}
      >
        <div className="max-w-5xl mx-auto">
          {/* Header with title and navigation */}
          <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
            <h1 className="text-2xl font-bold text-white" data-testid="heading-content-programming">
              Content Programming - {project.name}
            </h1>
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                className="bg-white/10 border-white/30 text-white hover:bg-white/20"
                onClick={() => navigate(`/projects/${projectId}/upload`)}
                data-testid="button-back"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back: Upload & Interview
              </Button>
              <Button
                className="text-white"
                style={{ backgroundColor: POSITIVE_FRICTION_BLUE, border: '1px solid white' }}
                onClick={() => navigate(`/projects/${projectId}/configure`)}
                data-testid="button-next"
              >
                Next: Configure
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </div>

          {/* Progress bar */}
          <WizardProgressBar currentStep={3} className="mb-6" />

          {/* Tutorial button */}
          <div className="flex justify-end mb-4">
            <Button
              variant="outline"
              className="bg-white/10 border-white/30 text-white hover:bg-white/20"
              data-testid="button-tutorial"
            >
              <PlayCircle className="w-4 h-4 mr-2" />
              Tutorial
            </Button>
          </div>

          {/* Content Grid */}
          {modulesLoading ? (
            <Card className="bg-gray-100 border-0">
              <CardContent className="flex items-center justify-center py-12">
                <Loader2 className="w-6 h-6 animate-spin text-gray-500" />
              </CardContent>
            </Card>
          ) : modules.length === 0 ? (
            <Card className="bg-gray-100 border-0">
              <CardContent className="text-center py-12">
                <ImageIcon className="w-16 h-16 mx-auto text-gray-400 mb-4" />
                <h3 className="text-xl font-semibold mb-2 text-gray-900">No images yet</h3>
                <p className="text-gray-600 mb-6">
                  Create your first image to get started
                </p>
                <div className="flex items-center justify-center gap-3">
                  <Button 
                    onClick={() => setShowCreateDialog(true)}
                    className="text-white"
                    style={{ backgroundColor: POSITIVE_FRICTION_BLUE }}
                    data-testid="button-add-first"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add Image
                  </Button>
                  <Button 
                    onClick={() => setShowBulkUploadDialog(true)}
                    variant="outline"
                    className="border-gray-400"
                    data-testid="button-bulk-upload-first"
                  >
                    <Upload className="w-4 h-4 mr-2" />
                    Bulk Upload
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <>
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
              >
                <SortableContext
                  items={sortedModules.map((m) => m.id)}
                  strategy={rectSortingStrategy}
                >
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {sortedModules.map((module, index) => (
                      <SortableImageCard
                        key={module.id}
                        module={module}
                        index={index}
                        expandedModules={expandedModules}
                        toggleExpand={toggleExpand}
                        onEdit={handleEdit}
                        onDelete={(id) => deleteModuleMutation.mutate(id)}
                      />
                    ))}
                  </div>
                </SortableContext>
              </DndContext>

              {/* Add Image Buttons */}
              <div className="flex justify-end mt-6 gap-3">
                <Button
                  onClick={() => setShowBulkUploadDialog(true)}
                  variant="outline"
                  className="bg-white/10 border-white/30 text-white hover:bg-white/20"
                  data-testid="button-bulk-upload"
                >
                  <Upload className="w-4 h-4 mr-2" />
                  Bulk Upload
                </Button>
                <Button
                  onClick={() => setShowCreateDialog(true)}
                  className="text-white"
                  style={{ backgroundColor: POSITIVE_FRICTION_BLUE, border: '1px solid white' }}
                  data-testid="button-add-image"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Image
                </Button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Create/Edit Image Dialog (Lightbox) */}
      <Dialog open={showCreateDialog} onOpenChange={(open) => !open && resetForm()}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingModule ? "Edit" : "Add"} Image
            </DialogTitle>
            <DialogDescription>
              Upload an image and add descriptive content
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            {/* Image Upload */}
            <div>
              <Label htmlFor="module-image">Image</Label>
              <input
                ref={fileInputRef}
                id="module-image"
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="hidden"
                data-testid="input-module-image"
              />
              <div className="mt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full"
                >
                  Choose File
                </Button>
              </div>
              {imagePreview && (
                <div className="mt-3">
                  <img
                    src={imagePreview}
                    alt="Preview"
                    className="w-full max-h-64 object-contain rounded border"
                  />
                </div>
              )}
            </div>

            {/* Content Input */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <Label htmlFor="module-content">Content</Label>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant={inputMethod === "type" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setInputMethod("type")}
                    className={inputMethod === "type" ? "text-white" : ""}
                    style={inputMethod === "type" ? { backgroundColor: POSITIVE_FRICTION_BLUE } : {}}
                    data-testid="button-type-input"
                  >
                    <Keyboard className="w-4 h-4 mr-1" />
                    Type
                  </Button>
                  <Button
                    type="button"
                    variant={inputMethod === "voice" ? "default" : "outline"}
                    size="sm"
                    onClick={() => {
                      setInputMethod("voice");
                      handleVoiceInput();
                    }}
                    className={inputMethod === "voice" ? "text-white" : ""}
                    style={inputMethod === "voice" ? { backgroundColor: POSITIVE_FRICTION_BLUE } : {}}
                    data-testid="button-voice-input"
                  >
                    <Mic className={`w-4 h-4 mr-1 ${isRecording ? 'text-red-500 animate-pulse' : ''}`} />
                    {isRecording ? "Recording..." : "Voice"}
                  </Button>
                </div>
              </div>
              <Textarea
                id="module-content"
                value={moduleContent}
                onChange={(e) => setModuleContent(e.target.value)}
                placeholder={inputMethod === "voice" ? "Click 'Voice' to start recording..." : "Type your content here..."}
                rows={6}
                className="bg-gray-50"
                data-testid="input-module-content"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={resetForm} data-testid="button-cancel">
              Cancel
            </Button>
            <Button
              onClick={editingModule ? handleSaveEdit : handleCreate}
              disabled={createModuleMutation.isPending || updateModuleMutation.isPending}
              className="text-white"
              style={{ backgroundColor: POSITIVE_FRICTION_BLUE }}
              data-testid="button-save-module"
            >
              {(createModuleMutation.isPending || updateModuleMutation.isPending) ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Save Image
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bulk Upload Dialog */}
      <Dialog open={showBulkUploadDialog} onOpenChange={(open) => !isBulkUploading && !open && resetBulkUpload()}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Bulk Upload Images</DialogTitle>
            <DialogDescription>
              Select multiple images to upload at once. You can add descriptions later.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            {/* File Input */}
            <div>
              <input
                ref={bulkFileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleBulkFileSelect}
                className="hidden"
                data-testid="input-bulk-files"
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => bulkFileInputRef.current?.click()}
                className="w-full h-24 border-dashed border-2"
                disabled={isBulkUploading}
              >
                <div className="flex flex-col items-center gap-2">
                  <Upload className="w-8 h-8 text-gray-400" />
                  <span className="text-gray-600">Click to select multiple images</span>
                </div>
              </Button>
            </div>

            {/* Preview Grid */}
            {bulkPreviews.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label>{bulkFiles.length} images selected</Label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setBulkFiles([]);
                      setBulkPreviews([]);
                      if (bulkFileInputRef.current) bulkFileInputRef.current.value = "";
                    }}
                    disabled={isBulkUploading}
                  >
                    Clear All
                  </Button>
                </div>
                <div className="grid grid-cols-4 md:grid-cols-6 gap-2 max-h-64 overflow-y-auto p-2 bg-gray-50 rounded-lg">
                  {bulkPreviews.map((preview, index) => (
                    <div key={index} className="relative group aspect-square">
                      <img
                        src={preview}
                        alt={`Preview ${index + 1}`}
                        className="w-full h-full object-cover rounded border"
                      />
                      {!isBulkUploading && (
                        <button
                          onClick={() => removeBulkFile(index)}
                          className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                          data-testid={`button-remove-bulk-${index}`}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Progress Bar */}
            {isBulkUploading && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span>Uploading...</span>
                  <span>{bulkUploadProgress}%</span>
                </div>
                <Progress value={bulkUploadProgress} className="h-2" />
              </div>
            )}
          </div>

          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={resetBulkUpload} 
              disabled={isBulkUploading}
              data-testid="button-cancel-bulk"
            >
              Cancel
            </Button>
            <Button
              onClick={handleBulkUpload}
              disabled={bulkFiles.length === 0 || isBulkUploading}
              className="text-white"
              style={{ backgroundColor: POSITIVE_FRICTION_BLUE }}
              data-testid="button-upload-bulk"
            >
              {isBulkUploading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4 mr-2" />
                  Upload {bulkFiles.length} Images
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </BrandedLayout>
  );
}
