import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation, useParams } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  Plus,
  Image as ImageIcon,
  Type,
  GripVertical,
  Trash2,
  Edit,
  Eye,
  EyeOff,
  Download,
  Loader2,
  Save,
  ChevronUp,
  ChevronDown,
  Mic,
  Keyboard,
  ChevronRight,
  FileText,
  PlayCircle,
} from "lucide-react";
import BrandedLayout from "@/components/BrandedLayout";
import { useBranding } from "@/contexts/BrandingContext";
import { TutorialModal } from "@/components/TutorialModal";
import ProjectWorkflowHeader from "@/components/ProjectWorkflowHeader";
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

interface ContentModule {
  id: string;
  projectId: string;
  museumId: string;
  imageUrl?: string | null;
  imageCaption?: string | null;
  contentText?: string | null;
  contentMethod?: string | null;
  audioTranscript?: string | null;
  order: number;
  moduleType: string;
  imageAnalysis?: string | null;
  copyrightInfo?: string | null;
  hasPermission: boolean;
  createdAt: string;
  updatedAt: string;
}

interface SortableImageCardProps {
  module: ContentModule;
  expandedModules: Set<string>;
  toggleExpand: (id: string) => void;
  setEditingModule: (module: ContentModule) => void;
  deleteModuleMutation: any;
}

function SortableImageCard({
  module,
  expandedModules,
  toggleExpand,
  setEditingModule,
  deleteModuleMutation,
}: SortableImageCardProps) {
  const { branding } = useBranding();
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
    backgroundColor: branding.moduleBackgroundColor,
  };

  const iconStyle = { color: branding.iconColor };

  const isExpanded = expandedModules.has(module.id);

  return (
    <Card
      ref={setNodeRef}
      style={style}
      data-testid={`module-${module.id}`}
      className="overflow-hidden"
    >
      {/* Square Image Container */}
      <div 
        className="relative aspect-square flex items-center justify-center"
        style={{ backgroundColor: branding.imageContainerBackground }}
      >
        {module.imageUrl ? (
          <img
            src={module.imageUrl}
            alt={module.contentText?.substring(0, 50) || "Image"}
            className="max-w-full max-h-full object-contain"
          />
        ) : (
          <ImageIcon className="w-12 h-12 text-muted-foreground" />
        )}
      </div>

      {/* Bottom Icon Tray */}
      <CardContent className="p-2 flex items-center justify-center gap-1 border-t bg-muted/20">
        <Button
          {...attributes}
          {...listeners}
          variant="ghost"
          size="icon"
          className="h-8 w-8 cursor-grab active:cursor-grabbing"
          data-testid={`button-drag-${module.id}`}
          tabIndex={0}
          title="Drag to reorder"
        >
          <GripVertical className="w-4 h-4" style={iconStyle} />
        </Button>
        
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={() => toggleExpand(module.id)}
          data-testid={`button-expand-${module.id}`}
          title={isExpanded ? "Hide content" : "Show content"}
        >
          {isExpanded ? <EyeOff className="w-4 h-4" style={iconStyle} /> : <Eye className="w-4 h-4" style={iconStyle} />}
        </Button>

        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={() => setEditingModule(module)}
          data-testid={`button-edit-${module.id}`}
          title="Edit image"
        >
          <Edit className="w-4 h-4" style={iconStyle} />
        </Button>

        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={() => deleteModuleMutation.mutate(module.id)}
          data-testid={`button-delete-${module.id}`}
          title="Delete image"
        >
          <Trash2 className="w-4 h-4" style={iconStyle} />
        </Button>
      </CardContent>

      {/* Expandable Content Section */}
      {isExpanded && module.contentText && (
        <CardContent className="p-3 pt-0 border-t">
          <p className="text-xs text-muted-foreground whitespace-pre-wrap">
            {module.contentText}
          </p>
        </CardContent>
      )}
    </Card>
  );
}

export default function ProjectProgramming() {
  const { projectId } = useParams();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const { branding } = useBranding();
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [editingModule, setEditingModule] = useState<ContentModule | null>(null);
  const [moduleContent, setModuleContent] = useState("");
  const [moduleType, setModuleType] = useState<"text" | "image">("text");
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [inputMethod, setInputMethod] = useState<"type" | "voice">("type");
  const [isRecording, setIsRecording] = useState(false);
  const recognitionRef = useRef<any>(null);
  const [expandedModules, setExpandedModules] = useState<Set<string>>(new Set());
  const [showTutorial, setShowTutorial] = useState(false);

  // Cleanup recognition on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  // Fetch project
  const { data: project } = useQuery<any>({
    queryKey: ["/api/projects", projectId],
  });

  // Fetch content modules
  const { data: modules = [], isLoading } = useQuery<ContentModule[]>({
    queryKey: ["/api/content-modules", projectId],
  });

  // Create module mutation
  const createModuleMutation = useMutation({
    mutationFn: async (data: any) => {
      console.log("Creating module with projectId:", projectId);
      if (!projectId) {
        throw new Error("Project ID is required");
      }
      
      const formData = new FormData();
      formData.append("content", data.content || "");
      formData.append("type", data.type || "text");
      formData.append("projectId", projectId);
      
      if (data.image) {
        formData.append("image", data.image);
        console.log("Image attached:", data.image.name);
      }
      
      // For FormData, we need to use fetch directly (not apiRequest which adds JSON headers)
      const res = await fetch("/api/content-modules", {
        method: "POST",
        body: formData,
        credentials: "include",
      });
      
      if (!res.ok) {
        throw new Error(await res.text());
      }
      
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/content-modules"] });
      toast({ title: "Image saved successfully" });
      resetForm();
    },
  });

  // Update module mutation
  const updateModuleMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const res = await apiRequest("PATCH", `/api/content-modules/${id}`, data);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/content-modules"] });
      toast({ title: "Image updated" });
      setEditingModule(null);
    },
  });

  // Delete module mutation
  const deleteModuleMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/content-modules/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/content-modules"] });
      toast({ title: "Image deleted" });
    },
  });

  const resetForm = () => {
    // Stop any active voice recognition
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    
    setModuleContent("");
    setModuleType("text");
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

  const handleVoiceInput = () => {
    // If already recording, stop it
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
      let interimTranscript = '';
      let finalTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcript + ' ';
        } else {
          interimTranscript += transcript;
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
    if (!projectId) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Project ID not found",
      });
      return;
    }

    if (!moduleContent.trim() && !selectedImage) {
      toast({
        variant: "destructive",
        title: "Content required",
        description: "Please add content or an image for the module",
      });
      return;
    }

    createModuleMutation.mutate({
      content: moduleContent,
      type: moduleType,
      image: selectedImage,
    });
  };

  const sortedModules = [...modules].sort((a, b) => a.order - b.order);

  const toggleExpand = (moduleId: string) => {
    const newExpanded = new Set(expandedModules);
    if (newExpanded.has(moduleId)) {
      newExpanded.delete(moduleId);
    } else {
      newExpanded.add(moduleId);
    }
    setExpandedModules(newExpanded);
  };

  // Drag and drop sensors
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Handle drag end
  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = sortedModules.findIndex((m) => m.id === active.id);
      const newIndex = sortedModules.findIndex((m) => m.id === over.id);

      if (oldIndex !== -1 && newIndex !== -1) {
        const reordered = arrayMove(sortedModules, oldIndex, newIndex);
        
        // Optimistically update the UI
        queryClient.setQueryData(["/api/content-modules", projectId], reordered);

        // Update order on backend
        try {
          await Promise.all(
            reordered.map((module, index) =>
              apiRequest("PATCH", `/api/content-modules/${module.id}`, {
                order: index,
              })
            )
          );
          queryClient.invalidateQueries({ queryKey: ["/api/content-modules"] });
        } catch (error) {
          toast({ title: "Failed to update order", variant: "destructive" });
          queryClient.invalidateQueries({ queryKey: ["/api/content-modules"] });
        }
      }
    }
  };

  return (
    <BrandedLayout>
      <div className="max-w-7xl mx-auto">
        <ProjectWorkflowHeader
          currentStep={3}
          projectId={projectId!}
          projectName={project?.name}
          showBackButton={true}
          showNextButton={true}
          nextButtonLabel="Next: Configure"
        />

        {/* Tutorial Button */}
        <div className="flex justify-end mb-4">
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => setShowTutorial(true)}
            data-testid="button-tutorial"
          >
            <PlayCircle className="w-4 h-4 mr-2" />
            Tutorial
          </Button>
        </div>

        {/* Images Grid with Drag & Drop */}
        {isLoading ? (
          <Card>
            <CardContent className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin" />
            </CardContent>
          </Card>
        ) : modules.length === 0 ? (
          <Card className="col-span-full">
            <CardContent className="text-center py-12">
              <ImageIcon className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No images yet</h3>
              <p className="text-muted-foreground mb-4">
                Create your first image to get started
              </p>
              <Button 
                onClick={() => setShowCreateDialog(true)}
                className="border-2 border-white"
                style={{ backgroundColor: branding.buttonColor }}
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Image
              </Button>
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
                <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {sortedModules.map((module) => (
                    <SortableImageCard
                      key={module.id}
                      module={module}
                      expandedModules={expandedModules}
                      toggleExpand={toggleExpand}
                      setEditingModule={setEditingModule}
                      deleteModuleMutation={deleteModuleMutation}
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>

            {/* Add Image Button - Bottom Right */}
            <div className="flex justify-end mt-6">
              <Button
                onClick={() => setShowCreateDialog(true)}
                className="border-2 border-white"
                style={{ backgroundColor: branding.buttonColor }}
                data-testid="button-create-module"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Image
              </Button>
            </div>
          </>
        )}
      </div>

      {/* Create/Edit Module Dialog */}
      <Dialog open={showCreateDialog || !!editingModule} onOpenChange={() => resetForm()}>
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
            <div>
              <Label htmlFor="module-image">Image</Label>
              <Input
                id="module-image"
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                data-testid="input-module-image"
              />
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
            <div>
              <div className="flex items-center justify-between mb-2">
                <Label htmlFor="module-content">Content</Label>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant={inputMethod === "type" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setInputMethod("type")}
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
                rows={8}
                data-testid="input-module-content"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={resetForm}>
              Cancel
            </Button>
            <Button
              onClick={handleCreate}
              disabled={createModuleMutation.isPending}
              data-testid="button-save-module"
            >
              {createModuleMutation.isPending ? (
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

      {/* Tutorial Modal */}
      <TutorialModal
        open={showTutorial}
        onClose={() => setShowTutorial(false)}
        title="Step 3: Content Programming Tutorial"
        scribeId={undefined} // TODO: Add Scribe ID after creating tutorial
      />
    </BrandedLayout>
  );
}
