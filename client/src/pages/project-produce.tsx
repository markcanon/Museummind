import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import BrandedLayout from "@/components/BrandedLayout";
import ProjectWorkflowHeader from "@/components/ProjectWorkflowHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { 
  Palette,
  User,
  Mic,
  Layers,
  Film,
  Smartphone,
  Grid3X3,
  Loader2,
  Upload,
  Check,
  AlertCircle,
  Image,
  LayoutGrid,
  Droplet,
  Play,
  Star,
  Volume2,
  Video,
  Trash2,
  GripVertical,
  MessageSquare,
  ChevronLeft,
  ChevronRight,
  X,
  Save,
  Eye,
  HelpCircle,
  Send,
  ZoomIn,
  QrCode,
  RefreshCw,
  Edit,
  FolderOpen,
  Plus,
  ExternalLink,
  Copy,
  Download
} from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, DragEndEvent } from "@dnd-kit/core";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, rectSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { Project, HeygenAvatar, VoiceProfile, ContentModule, GeneratedQuestion, ProjectImage } from "@shared/schema";
import { QRCodeSVG } from "qrcode.react";

interface SlideshowItem {
  id: string;
  imageId: number;
  fileUrl: string;
  fileName: string;
  description: string;
  order: number;
}

interface Mp4SegmentItem {
  id: string;
  imageId: number;
  fileUrl: string;
  fileName: string;
  narrativeText: string;
  duration: number; // milliseconds
  audioUrl?: string;
  order: number;
  isSelected?: boolean;
}

interface MobileAppSlideItem {
  id: string;
  imageId: number;
  fileUrl: string;
  fileName: string;
  narrativeText: string;
  audioUrl?: string;
  order: number;
  isSelected?: boolean;
}

const POSITIVE_FRICTION_BLUE = "#4a90a4";
const WORDS_PER_MINUTE = 150; // Average speaking rate

// Calculate duration from text length
function calculateDurationFromText(text: string): number {
  if (!text || text.trim().length === 0) return 5000; // Default 5 seconds
  const wordCount = text.trim().split(/\s+/).length;
  const minutes = wordCount / WORDS_PER_MINUTE;
  const milliseconds = Math.max(3000, Math.ceil(minutes * 60 * 1000)); // Minimum 3 seconds
  return milliseconds;
}

// Format duration for display
function formatDuration(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return minutes > 0 
    ? `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`
    : `${seconds}s`;
}

// Sortable slide item component for drag and drop
function SortableSlideItem({ 
  item, 
  onRemove, 
  onEditDescription 
}: { 
  item: SlideshowItem; 
  onRemove: (id: string) => void;
  onEditDescription: (id: string, description: string) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="relative group"
      data-testid={`slideshow-item-${item.imageId}`}
    >
      {/* Image with rounded corners */}
      <div className="aspect-[4/3] rounded-xl overflow-hidden border-2 border-border bg-muted">
        <img
          src={item.fileUrl}
          alt={item.fileName}
          className="w-full h-full object-cover"
        />
        {item.description && (
          <div className="absolute top-2 right-2">
            <Badge variant="secondary" className="text-xs">
              <MessageSquare className="w-3 h-3 mr-1" />
              Has caption
            </Badge>
          </div>
        )}
      </div>
      
      {/* Tray below image with action icons */}
      <div className="mt-2 flex items-center justify-between bg-muted/50 rounded-lg px-2 py-1.5">
        <div className="flex items-center gap-1">
          {/* Drag handle */}
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7 cursor-grab active:cursor-grabbing"
            {...attributes}
            {...listeners}
            data-testid={`button-drag-${item.imageId}`}
          >
            <GripVertical className="w-4 h-4 text-muted-foreground" />
          </Button>
          
          {/* Add/Edit description */}
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7"
            onClick={() => onEditDescription(item.id, item.description)}
            data-testid={`button-description-${item.imageId}`}
          >
            <MessageSquare className={`w-4 h-4 ${item.description ? 'text-primary' : 'text-muted-foreground'}`} />
          </Button>
        </div>
        
        {/* Delete from slideshow */}
        <Button
          size="icon"
          variant="ghost"
          className="h-7 w-7 text-destructive hover:text-destructive"
          onClick={() => onRemove(item.id)}
          data-testid={`button-remove-slide-${item.imageId}`}
        >
          <Trash2 className="w-4 h-4" />
        </Button>
      </div>
      
      {/* Order badge */}
      <div className="absolute top-2 left-2 bg-background/80 backdrop-blur-sm rounded-full w-6 h-6 flex items-center justify-center text-xs font-medium border">
        {item.order + 1}
      </div>
    </div>
  );
}

// Sortable Mobile App slide component
function SortableMobileSlide({ 
  item, 
  onRemove,
  onNarrativeChange,
  onToggleSelect,
  onMicClick,
  isRecording,
  recordingSlideId
}: { 
  item: MobileAppSlideItem; 
  onRemove: (id: string) => void;
  onNarrativeChange: (id: string, text: string) => void;
  onToggleSelect: (id: string) => void;
  onMicClick: (id: string) => void;
  isRecording: boolean;
  recordingSlideId: string | null;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const isThisRecording = isRecording && recordingSlideId === item.id;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`relative group flex flex-col ${item.isSelected ? 'ring-2 ring-primary' : ''}`}
      data-testid={`mobile-slide-${item.imageId}`}
    >
      <div className="border rounded-lg overflow-hidden bg-card">
        <div className="aspect-video relative">
          <img
            src={item.fileUrl}
            alt={item.fileName}
            className="w-full h-full object-cover"
          />
          <div className="absolute top-2 left-2 bg-background/80 backdrop-blur-sm rounded-full w-6 h-6 flex items-center justify-center text-xs font-medium border">
            {item.order + 1}
          </div>
          <div className="absolute top-2 right-2">
            <Checkbox
              checked={item.isSelected}
              onCheckedChange={() => onToggleSelect(item.id)}
              className="bg-background/80"
              data-testid={`checkbox-mobile-select-${item.imageId}`}
            />
          </div>
        </div>
        
        <div className="p-3 space-y-2">
          <Textarea
            placeholder="Enter narrative for this slide..."
            value={item.narrativeText}
            onChange={(e) => onNarrativeChange(item.id, e.target.value)}
            className="min-h-[60px] text-sm resize-none"
            data-testid={`textarea-mobile-narrative-${item.imageId}`}
          />
          
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1">
              <Button
                size="icon"
                variant="ghost"
                className="h-7 w-7 cursor-grab active:cursor-grabbing"
                {...attributes}
                {...listeners}
                data-testid={`button-drag-mobile-${item.imageId}`}
              >
                <GripVertical className="w-4 h-4 text-muted-foreground" />
              </Button>
              
              <Button
                size="icon"
                variant={isThisRecording ? "default" : "ghost"}
                className={`h-7 w-7 ${isThisRecording ? 'animate-pulse bg-red-500 hover:bg-red-600' : ''}`}
                onClick={() => onMicClick(item.id)}
                data-testid={`button-mobile-mic-${item.imageId}`}
              >
                <Mic className={`w-4 h-4 ${isThisRecording ? 'text-white' : 'text-muted-foreground'}`} />
              </Button>
              
              {item.narrativeText && (
                <Badge variant="outline" className="text-xs">
                  <MessageSquare className="w-3 h-3 mr-1" />
                  {item.narrativeText.split(/\s+/).length} words
                </Badge>
              )}
              
              {item.audioUrl && (
                <Badge variant="secondary" className="text-xs bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300">
                  <Volume2 className="w-3 h-3 mr-1" />
                  Audio
                </Badge>
              )}
            </div>
            
            <Button
              size="icon"
              variant="ghost"
              className="h-7 w-7 text-destructive hover:text-destructive"
              onClick={() => onRemove(item.id)}
              data-testid={`button-remove-mobile-${item.imageId}`}
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Sortable MP4 segment component for timeline editor
function SortableMp4Segment({ 
  item, 
  onRemove,
  onNarrativeChange,
  onToggleSelect,
  onMicClick,
  isRecording,
  recordingSegmentId
}: { 
  item: Mp4SegmentItem; 
  onRemove: (id: string) => void;
  onNarrativeChange: (id: string, text: string) => void;
  onToggleSelect: (id: string) => void;
  onMicClick: (id: string) => void;
  isRecording: boolean;
  recordingSegmentId: string | null;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const isThisRecording = isRecording && recordingSegmentId === item.id;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`relative group flex flex-col ${item.isSelected ? 'ring-2 ring-primary' : ''}`}
      data-testid={`mp4-segment-${item.imageId}`}
    >
      {/* Timeline segment card */}
      <div className="border rounded-lg overflow-hidden bg-card">
        {/* Image thumbnail */}
        <div className="aspect-video relative">
          <img
            src={item.fileUrl}
            alt={item.fileName}
            className="w-full h-full object-cover"
          />
          {/* Order badge */}
          <div className="absolute top-2 left-2 bg-background/80 backdrop-blur-sm rounded-full w-6 h-6 flex items-center justify-center text-xs font-medium border">
            {item.order + 1}
          </div>
          {/* Duration badge */}
          <div className="absolute bottom-2 right-2">
            <Badge variant="secondary" className="text-xs">
              {formatDuration(item.duration)}
            </Badge>
          </div>
          {/* Selection checkbox */}
          <div className="absolute top-2 right-2">
            <Checkbox
              checked={item.isSelected}
              onCheckedChange={() => onToggleSelect(item.id)}
              className="bg-background/80"
              data-testid={`checkbox-select-${item.imageId}`}
            />
          </div>
        </div>
        
        {/* Narrative input area */}
        <div className="p-3 space-y-2">
          <Textarea
            placeholder="Enter narrative for this image..."
            value={item.narrativeText}
            onChange={(e) => onNarrativeChange(item.id, e.target.value)}
            className="min-h-[60px] text-sm resize-none"
            data-testid={`textarea-narrative-${item.imageId}`}
          />
          
          {/* Tray with action buttons */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1">
              {/* Drag handle */}
              <Button
                size="icon"
                variant="ghost"
                className="h-7 w-7 cursor-grab active:cursor-grabbing"
                {...attributes}
                {...listeners}
                data-testid={`button-drag-mp4-${item.imageId}`}
              >
                <GripVertical className="w-4 h-4 text-muted-foreground" />
              </Button>
              
              {/* Speech-to-text microphone button */}
              <Button
                size="icon"
                variant={isThisRecording ? "default" : "ghost"}
                className={`h-7 w-7 ${isThisRecording ? 'animate-pulse bg-red-500 hover:bg-red-600' : ''}`}
                onClick={() => onMicClick(item.id)}
                data-testid={`button-mic-${item.imageId}`}
              >
                <Mic className={`w-4 h-4 ${isThisRecording ? 'text-white' : 'text-muted-foreground'}`} />
              </Button>
              
              {/* Text indicator */}
              {item.narrativeText && (
                <Badge variant="outline" className="text-xs">
                  <MessageSquare className="w-3 h-3 mr-1" />
                  {item.narrativeText.split(/\s+/).length} words
                </Badge>
              )}
              
              {/* Audio indicator */}
              {item.audioUrl && (
                <Badge variant="secondary" className="text-xs bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300">
                  <Volume2 className="w-3 h-3 mr-1" />
                  Audio Ready
                </Badge>
              )}
            </div>
            
            {/* Delete button */}
            <Button
              size="icon"
              variant="ghost"
              className="h-7 w-7 text-destructive hover:text-destructive"
              onClick={() => onRemove(item.id)}
              data-testid={`button-remove-mp4-${item.imageId}`}
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

const COLOR_THEMES = [
  { value: "museum-classic", label: "Museum Classic" },
  { value: "modern-minimal", label: "Modern Minimal" },
  { value: "warm-heritage", label: "Warm Heritage" },
  { value: "dark-elegant", label: "Dark Elegant" },
  { value: "custom", label: "Custom Colors" },
];

interface LayoutColors {
  slideBackgroundColor: string;
  infoPanelBackgroundColor: string;
  buttonColor: string;
  textColor: string;
  overlayColor: string;
  overlayOpacity: number;
}

export default function ProjectProduce() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const [activeTab, setActiveTab] = useState("branding");
  const [templateTab, setTemplateTab] = useState("slideshow");
  
  // Slideshow builder state
  const [showSlideshowBuilder, setShowSlideshowBuilder] = useState(false);
  const [showPreviewDialog, setShowPreviewDialog] = useState(false);
  const [showZoomDialog, setShowZoomDialog] = useState(false);
  const [embedAvatar, setEmbedAvatar] = useState(false);
  const [slideshowItems, setSlideshowItems] = useState<SlideshowItem[]>([]);
  const [editingDescriptionId, setEditingDescriptionId] = useState<string | null>(null);
  const [descriptionText, setDescriptionText] = useState("");
  const [previewIndex, setPreviewIndex] = useState(0);
  
  // Layout colors state (for template configuration)
  const [layoutColors, setLayoutColors] = useState<LayoutColors>({
    slideBackgroundColor: "#1a1a2e",
    infoPanelBackgroundColor: "#16213e",
    buttonColor: POSITIVE_FRICTION_BLUE,
    textColor: "#ffffff",
    overlayColor: "#000000",
    overlayOpacity: 40,
  });
  
  // MP4 builder state
  const [showMp4Builder, setShowMp4Builder] = useState(false);
  const [showMp4PreviewDialog, setShowMp4PreviewDialog] = useState(false);
  const [mp4Segments, setMp4Segments] = useState<Mp4SegmentItem[]>([]);
  const [selectedVoiceProfileId, setSelectedVoiceProfileId] = useState<number | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSegmentId, setRecordingSegmentId] = useState<string | null>(null);
  const [batchNarrativeText, setBatchNarrativeText] = useState("");
  const [mp4PreviewIndex, setMp4PreviewIndex] = useState(0);
  const [isGeneratingAudio, setIsGeneratingAudio] = useState(false);
  const [isBatchRecording, setIsBatchRecording] = useState(false);
  const [isRenderingVideo, setIsRenderingVideo] = useState(false);
  const [renderProgress, setRenderProgress] = useState(0);
  const [renderedVideoUrl, setRenderedVideoUrl] = useState<string | null>(null);
  
  // Mobile App builder state
  const [showMobileAppBuilder, setShowMobileAppBuilder] = useState(false);
  const [mobileAppSlides, setMobileAppSlides] = useState<MobileAppSlideItem[]>([]);
  const [mobileAppName, setMobileAppName] = useState("");
  const [mobileAppVoiceProfileId, setMobileAppVoiceProfileId] = useState<number | null>(null);
  const [mobileAppBatchText, setMobileAppBatchText] = useState("");
  const [isMobileRecording, setIsMobileRecording] = useState(false);
  const [mobileRecordingSlideId, setMobileRecordingSlideId] = useState<string | null>(null);
  const [isMobileBatchRecording, setIsMobileBatchRecording] = useState(false);
  const [isGeneratingMobileAudio, setIsGeneratingMobileAudio] = useState(false);
  const [showMobilePreviewDialog, setShowMobilePreviewDialog] = useState(false);
  const [mobilePreviewIndex, setMobilePreviewIndex] = useState(0);
  const [showQrCodeDialog, setShowQrCodeDialog] = useState(false);
  const [mobileAppAccessToken, setMobileAppAccessToken] = useState("");
  
  // Collection builder state
  const [showCollectionBuilder, setShowCollectionBuilder] = useState(false);
  const [selectedCollectionId, setSelectedCollectionId] = useState<number | null>(null);
  const [collectionName, setCollectionName] = useState("");
  const [collectionDescription, setCollectionDescription] = useState("");
  const [collectionGridLayout, setCollectionGridLayout] = useState("3x3");
  const [subCollections, setSubCollections] = useState<Array<{
    id?: number;
    name: string;
    collectionArea: string;
    description: string;
    sortOrder: number;
  }>>([]);
  const [newSubCollectionName, setNewSubCollectionName] = useState("");
  const [selectedSubCollectionId, setSelectedSubCollectionId] = useState<number | null>(null);
  const [collectionImages, setCollectionImages] = useState<Array<{
    id?: number;
    fileUrl: string;
    fileName: string;
    subCollectionId: number | null;
    dublinCore: Record<string, string>;
    sortOrder: number;
  }>>([]);
  const [showCollectionUploadDialog, setShowCollectionUploadDialog] = useState(false);
  const [bulkCollectionFiles, setBulkCollectionFiles] = useState<Array<{
    file: File;
    preview: string;
    metadata: Record<string, string>;
  }>>([]);
  const [selectedCollectionFileIndex, setSelectedCollectionFileIndex] = useState<number | null>(null);
  const [collectionMetadataMappings, setCollectionMetadataMappings] = useState<Array<{
    field: string;
    value: string;
  }>>(Array(16).fill(null).map(() => ({ field: "", value: "" })));
  const [collectionAccessToken, setCollectionAccessToken] = useState("");
  const [showCollectionPreviewDialog, setShowCollectionPreviewDialog] = useState(false);

  const handleLayoutColorChange = (key: keyof LayoutColors, value: string | number) => {
    setLayoutColors(prev => ({ ...prev, [key]: value }));
  };
  const { toast } = useToast();

  // Slideshow builder functions
  const initializeSlideshowBuilder = () => {
    if (projectImages && projectImages.length > 0) {
      const items: SlideshowItem[] = projectImages.map((img, index) => ({
        id: `slide-${img.id}`,
        imageId: img.id,
        fileUrl: img.fileUrl,
        fileName: img.fileName,
        description: img.description || "",
        order: index,
      }));
      setSlideshowItems(items);
      setPreviewIndex(0);
    }
    setShowSlideshowBuilder(true);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      setSlideshowItems((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);
        return arrayMove(items, oldIndex, newIndex).map((item, idx) => ({
          ...item,
          order: idx,
        }));
      });
    }
  };

  const removeSlideItem = (id: string) => {
    setSlideshowItems((items) => items.filter((item) => item.id !== id));
    toast({ title: "Slide removed", description: "Image removed from slideshow (not deleted from library)" });
  };

  const openDescriptionDialog = (id: string, currentDescription: string) => {
    setEditingDescriptionId(id);
    setDescriptionText(currentDescription);
  };

  const saveDescription = () => {
    if (editingDescriptionId) {
      setSlideshowItems((items) =>
        items.map((item) =>
          item.id === editingDescriptionId
            ? { ...item, description: descriptionText }
            : item
        )
      );
      setEditingDescriptionId(null);
      setDescriptionText("");
      toast({ title: "Description saved" });
    }
  };

  const saveSlideshowOrder = () => {
    // For now, just close the builder - in future this would persist to backend
    toast({ title: "Slideshow saved", description: `${slideshowItems.length} slides in your slideshow` });
    setShowSlideshowBuilder(false);
  };

  // MP4 builder functions
  const initializeMp4Builder = () => {
    if (projectImages && projectImages.length > 0) {
      const items: Mp4SegmentItem[] = projectImages.map((img, index) => ({
        id: `mp4-${img.id}`,
        imageId: img.id,
        fileUrl: img.fileUrl,
        fileName: img.fileName,
        narrativeText: "",
        duration: 5000, // Default 5 seconds
        order: index,
        isSelected: false,
      }));
      setMp4Segments(items);
      setMp4PreviewIndex(0);
      
      // Set default voice if available
      if (voiceProfiles && voiceProfiles.length > 0) {
        const defaultVoice = voiceProfiles.find(v => v.isDefault) || voiceProfiles[0];
        if (defaultVoice.cloningStatus === 'completed') {
          setSelectedVoiceProfileId(defaultVoice.id);
        }
      }
    }
    setShowMp4Builder(true);
  };

  const handleMp4DragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      setMp4Segments((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);
        return arrayMove(items, oldIndex, newIndex).map((item, idx) => ({
          ...item,
          order: idx,
        }));
      });
    }
  };

  const removeMp4Segment = (id: string) => {
    setMp4Segments((items) => items.filter((item) => item.id !== id));
    toast({ title: "Segment removed" });
  };

  const updateSegmentNarrative = (id: string, text: string) => {
    setMp4Segments((items) =>
      items.map((item) =>
        item.id === id
          ? { ...item, narrativeText: text, duration: calculateDurationFromText(text) }
          : item
      )
    );
  };

  const toggleSegmentSelection = (id: string) => {
    setMp4Segments((items) =>
      items.map((item) =>
        item.id === id ? { ...item, isSelected: !item.isSelected } : item
      )
    );
  };

  const selectAllSegments = () => {
    setMp4Segments((items) => items.map((item) => ({ ...item, isSelected: true })));
  };

  const deselectAllSegments = () => {
    setMp4Segments((items) => items.map((item) => ({ ...item, isSelected: false })));
  };

  const applyBatchNarrative = () => {
    const selectedIds = mp4Segments.filter(s => s.isSelected).map(s => s.id);
    if (selectedIds.length === 0) {
      toast({ title: "No segments selected", variant: "destructive" });
      return;
    }
    
    // Split text evenly across selected segments
    const words = batchNarrativeText.trim().split(/\s+/);
    const wordsPerSegment = Math.ceil(words.length / selectedIds.length);
    
    setMp4Segments((items) => {
      let wordIndex = 0;
      return items.map((item) => {
        if (item.isSelected) {
          const segmentWords = words.slice(wordIndex, wordIndex + wordsPerSegment);
          wordIndex += wordsPerSegment;
          const text = segmentWords.join(' ');
          return { 
            ...item, 
            narrativeText: text,
            duration: calculateDurationFromText(text),
            isSelected: false 
          };
        }
        return item;
      });
    });
    
    setBatchNarrativeText("");
    toast({ title: "Narrative applied", description: `Text distributed across ${selectedIds.length} segments` });
  };

  // Speech-to-text using Web Speech API
  const handleMicClick = (segmentId: string) => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      toast({ 
        title: "Speech recognition not supported", 
        description: "Please use Chrome or Edge browser",
        variant: "destructive" 
      });
      return;
    }

    if (isRecording && recordingSegmentId === segmentId) {
      // Stop recording
      setIsRecording(false);
      setRecordingSegmentId(null);
      return;
    }

    // Start recording
    const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    let finalTranscript = '';

    recognition.onstart = () => {
      setIsRecording(true);
      setRecordingSegmentId(segmentId);
    };

    recognition.onresult = (event: any) => {
      let interimTranscript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcript + ' ';
        } else {
          interimTranscript += transcript;
        }
      }
      
      // Update the segment with the transcript
      const currentSegment = mp4Segments.find(s => s.id === segmentId);
      const newText = (currentSegment?.narrativeText || '') + finalTranscript;
      if (finalTranscript) {
        updateSegmentNarrative(segmentId, newText.trim());
        finalTranscript = '';
      }
    };

    recognition.onerror = (event: any) => {
      console.error('Speech recognition error:', event.error);
      setIsRecording(false);
      setRecordingSegmentId(null);
      toast({ 
        title: "Recording error", 
        description: event.error,
        variant: "destructive" 
      });
    };

    recognition.onend = () => {
      setIsRecording(false);
      setRecordingSegmentId(null);
    };

    recognition.start();
    
    // Auto-stop after 30 seconds
    setTimeout(() => {
      if (isRecording) {
        recognition.stop();
      }
    }, 30000);
  };

  // Batch voice transcription for batch narrative field
  const handleBatchMicClick = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      toast({ 
        title: "Speech recognition not supported", 
        description: "Please use Chrome or Edge browser",
        variant: "destructive" 
      });
      return;
    }

    if (isBatchRecording) {
      setIsBatchRecording(false);
      return;
    }

    const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    let finalTranscript = '';

    recognition.onstart = () => {
      setIsBatchRecording(true);
    };

    recognition.onresult = (event: any) => {
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcript + ' ';
        }
      }
      
      if (finalTranscript) {
        setBatchNarrativeText(prev => (prev + ' ' + finalTranscript).trim());
        finalTranscript = '';
      }
    };

    recognition.onerror = (event: any) => {
      console.error('Speech recognition error:', event.error);
      setIsBatchRecording(false);
      toast({ 
        title: "Recording error", 
        description: event.error,
        variant: "destructive" 
      });
    };

    recognition.onend = () => {
      setIsBatchRecording(false);
    };

    recognition.start();
    
    // Auto-stop after 60 seconds for batch recording
    setTimeout(() => {
      if (isBatchRecording) {
        recognition.stop();
      }
    }, 60000);
  };

  const getTotalDuration = () => {
    return mp4Segments.reduce((total, segment) => total + segment.duration, 0);
  };

  // Generate audio for all segments with narrative text
  const handleGenerateAllAudio = async () => {
    if (!selectedVoiceProfileId) {
      toast({ title: "Please select a voice", variant: "destructive" });
      return;
    }

    const segmentsToGenerate = mp4Segments.filter(s => s.narrativeText.trim().length > 0);
    if (segmentsToGenerate.length === 0) {
      toast({ title: "No segments with narrative text", variant: "destructive" });
      return;
    }

    setIsGeneratingAudio(true);
    
    try {
      let successCount = 0;
      
      // Generate audio for each segment sequentially
      for (const segment of segmentsToGenerate) {
        try {
          const response = await fetch(`/api/voice-profiles/${selectedVoiceProfileId}/tts`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ text: segment.narrativeText }),
          });
          
          if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            console.error(`Failed to generate audio for segment ${segment.id}:`, errorData);
            continue;
          }
          
          // Convert audio response to base64 data URL
          const audioBlob = await response.blob();
          const reader = new FileReader();
          const audioUrl = await new Promise<string>((resolve) => {
            reader.onload = () => resolve(reader.result as string);
            reader.readAsDataURL(audioBlob);
          });
          
          // Update segment with audio URL
          setMp4Segments((items) =>
            items.map((item) =>
              item.id === segment.id
                ? { ...item, audioUrl }
                : item
            )
          );
          
          successCount++;
        } catch (err) {
          console.error(`Error generating audio for segment ${segment.id}:`, err);
        }
      }
      
      if (successCount > 0) {
        toast({ 
          title: "Audio generated", 
          description: `Generated audio for ${successCount} of ${segmentsToGenerate.length} segments` 
        });
      } else {
        toast({ 
          title: "Audio generation failed", 
          description: "Could not generate audio for any segments",
          variant: "destructive" 
        });
      }
    } catch (error: any) {
      console.error("Error generating audio:", error);
      toast({ 
        title: "Error generating audio", 
        description: error.message,
        variant: "destructive" 
      });
    } finally {
      setIsGeneratingAudio(false);
    }
  };

  const selectedSegmentsCount = mp4Segments.filter(s => s.isSelected).length;
  const segmentsWithNarrative = mp4Segments.filter(s => s.narrativeText.trim().length > 0).length;
  const segmentsWithAudio = mp4Segments.filter(s => s.audioUrl).length;

  // Render final MP4 video from segments
  const handleRenderVideo = async () => {
    if (mp4Segments.length === 0) {
      toast({ title: "No segments to render", variant: "destructive" });
      return;
    }

    const segmentsWithAudioCount = mp4Segments.filter(s => s.audioUrl).length;
    if (segmentsWithAudioCount === 0) {
      toast({ 
        title: "No audio generated", 
        description: "Generate audio for at least one segment before rendering",
        variant: "destructive" 
      });
      return;
    }

    setIsRenderingVideo(true);
    setRenderProgress(0);
    setRenderedVideoUrl(null);
    
    try {
      // First, we need to save/create the MP4 project with segments to the backend
      const createResponse = await apiRequest('POST', `/api/projects/${projectId}/mp4-projects`, {
        name: project?.name ? `${project.name} Video` : 'Video Export',
        segments: mp4Segments.map((s, index) => ({
          projectImageId: s.imageId,
          narrativeText: s.narrativeText,
          audioUrl: s.audioUrl,
          duration: s.duration,
          sortOrder: index
        }))
      });

      const mp4Project = await createResponse.json();

      // Start video rendering
      const renderResponse = await apiRequest('POST', `/api/mp4-projects/${mp4Project.id}/render-video`, {});

      const renderResult = await renderResponse.json();

      if (renderResult.outputUrl) {
        setRenderedVideoUrl(renderResult.outputUrl);
        toast({ 
          title: "Video rendered successfully!", 
          description: `Duration: ${formatDuration(renderResult.duration || 0)}` 
        });
      }
    } catch (error: any) {
      console.error("Error rendering video:", error);
      toast({ 
        title: "Error rendering video", 
        description: error.message || "Failed to render video",
        variant: "destructive" 
      });
    } finally {
      setIsRenderingVideo(false);
      setRenderProgress(100);
    }
  };

  // Download rendered video
  const handleDownloadVideo = () => {
    if (!renderedVideoUrl) return;
    
    // Create a download link for the base64 video
    const link = document.createElement('a');
    link.href = renderedVideoUrl;
    link.download = `${project?.name || 'video'}_export.mp4`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // ==================== MOBILE APP FUNCTIONS ====================
  
  const initializeMobileAppBuilder = () => {
    if (projectImages && projectImages.length > 0) {
      const items: MobileAppSlideItem[] = projectImages.map((img, index) => ({
        id: `mobile-${img.id}`,
        imageId: img.id,
        fileUrl: img.fileUrl,
        fileName: img.fileName,
        narrativeText: "",
        order: index,
        isSelected: false
      }));
      setMobileAppSlides(items);
      setMobileAppName(project?.name || "Mobile Tour");
      // Generate a unique access token
      setMobileAppAccessToken(crypto.randomUUID().replace(/-/g, '').substring(0, 16));
    }
    setShowMobileAppBuilder(true);
  };

  const handleMobileAppDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      setMobileAppSlides((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);
        return arrayMove(items, oldIndex, newIndex).map((item, idx) => ({
          ...item,
          order: idx,
        }));
      });
    }
  };

  const removeMobileSlide = (id: string) => {
    setMobileAppSlides((items) => 
      items.filter((item) => item.id !== id).map((item, idx) => ({
        ...item,
        order: idx,
      }))
    );
  };

  const updateMobileSlideNarrative = (id: string, text: string) => {
    setMobileAppSlides((items) =>
      items.map((item) => (item.id === id ? { ...item, narrativeText: text } : item))
    );
  };

  const toggleMobileSlideSelection = (id: string) => {
    setMobileAppSlides((items) =>
      items.map((item) =>
        item.id === id ? { ...item, isSelected: !item.isSelected } : item
      )
    );
  };

  const selectAllMobileSlides = () => {
    setMobileAppSlides((items) => items.map((item) => ({ ...item, isSelected: true })));
  };

  const deselectAllMobileSlides = () => {
    setMobileAppSlides((items) => items.map((item) => ({ ...item, isSelected: false })));
  };

  const applyMobileBatchNarrative = () => {
    const selectedIds = mobileAppSlides.filter(s => s.isSelected).map(s => s.id);
    if (selectedIds.length === 0 || !mobileAppBatchText.trim()) return;
    
    const words = mobileAppBatchText.trim().split(/\s+/);
    const wordsPerSlide = Math.ceil(words.length / selectedIds.length);
    
    setMobileAppSlides((items) => {
      let wordIndex = 0;
      return items.map((item) => {
        if (item.isSelected) {
          const slideWords = words.slice(wordIndex, wordIndex + wordsPerSlide);
          wordIndex += wordsPerSlide;
          const text = slideWords.join(' ');
          return { ...item, narrativeText: text, isSelected: false };
        }
        return item;
      });
    });
    
    setMobileAppBatchText("");
    toast({ title: "Narrative applied", description: `Text distributed across ${selectedIds.length} slides` });
  };

  // Mobile app batch voice recording
  const handleMobileBatchMicClick = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      toast({ 
        title: "Speech recognition not supported", 
        description: "Please use Chrome or Edge browser",
        variant: "destructive" 
      });
      return;
    }

    if (isMobileBatchRecording) {
      setIsMobileBatchRecording(false);
      return;
    }

    const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    let finalTranscript = '';

    recognition.onstart = () => {
      setIsMobileBatchRecording(true);
    };

    recognition.onresult = (event: any) => {
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcript + ' ';
        }
      }
      
      if (finalTranscript) {
        setMobileAppBatchText(prev => (prev + ' ' + finalTranscript).trim());
        finalTranscript = '';
      }
    };

    recognition.onerror = (event: any) => {
      setIsMobileBatchRecording(false);
      toast({ title: "Recording error", description: event.error, variant: "destructive" });
    };

    recognition.onend = () => {
      setIsMobileBatchRecording(false);
    };

    recognition.start();
    setTimeout(() => { if (isMobileBatchRecording) recognition.stop(); }, 60000);
  };

  // Mobile app individual slide recording
  const handleMobileSlideMicClick = (slideId: string) => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      toast({ title: "Speech recognition not supported", description: "Please use Chrome or Edge", variant: "destructive" });
      return;
    }

    if (isMobileRecording && mobileRecordingSlideId === slideId) {
      setIsMobileRecording(false);
      setMobileRecordingSlideId(null);
      return;
    }

    const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    let finalTranscript = '';

    recognition.onstart = () => {
      setIsMobileRecording(true);
      setMobileRecordingSlideId(slideId);
    };

    recognition.onresult = (event: any) => {
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcript + ' ';
        }
      }
      
      const currentSlide = mobileAppSlides.find(s => s.id === slideId);
      const newText = (currentSlide?.narrativeText || '') + finalTranscript;
      if (finalTranscript) {
        updateMobileSlideNarrative(slideId, newText.trim());
        finalTranscript = '';
      }
    };

    recognition.onerror = () => {
      setIsMobileRecording(false);
      setMobileRecordingSlideId(null);
    };

    recognition.onend = () => {
      setIsMobileRecording(false);
      setMobileRecordingSlideId(null);
    };

    recognition.start();
    setTimeout(() => { if (isMobileRecording) recognition.stop(); }, 30000);
  };

  // Generate audio for all mobile app slides
  const handleGenerateMobileAudio = async () => {
    if (!mobileAppVoiceProfileId) {
      toast({ title: "Please select a voice", variant: "destructive" });
      return;
    }

    const slidesToGenerate = mobileAppSlides.filter(s => s.narrativeText.trim().length > 0);
    if (slidesToGenerate.length === 0) {
      toast({ title: "No slides with narrative text", variant: "destructive" });
      return;
    }

    setIsGeneratingMobileAudio(true);
    
    try {
      let successCount = 0;
      
      for (const slide of slidesToGenerate) {
        try {
          const response = await fetch(`/api/voice-profiles/${mobileAppVoiceProfileId}/tts`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ text: slide.narrativeText })
          });
          
          if (!response.ok) continue;
          
          const audioBlob = await response.blob();
          const reader = new FileReader();
          const audioUrl = await new Promise<string>((resolve) => {
            reader.onload = () => resolve(reader.result as string);
            reader.readAsDataURL(audioBlob);
          });
          
          setMobileAppSlides((items) =>
            items.map((item) => item.id === slide.id ? { ...item, audioUrl } : item)
          );
          
          successCount++;
        } catch (err) {
          console.error(`Error generating audio for slide ${slide.id}:`, err);
        }
      }
      
      if (successCount > 0) {
        toast({ title: "Audio generated", description: `Generated audio for ${successCount} slides` });
      } else {
        toast({ title: "Audio generation failed", variant: "destructive" });
      }
    } finally {
      setIsGeneratingMobileAudio(false);
    }
  };

  const selectedMobileSlidesCount = mobileAppSlides.filter(s => s.isSelected).length;
  const mobileSlidesWithNarrative = mobileAppSlides.filter(s => s.narrativeText.trim().length > 0).length;
  const mobileSlidesWithAudio = mobileAppSlides.filter(s => s.audioUrl).length;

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

  const { data: avatars } = useQuery<HeygenAvatar[]>({
    queryKey: ['/api/avatars'],
    enabled: !!project,
  });

  const { data: voiceProfiles } = useQuery<VoiceProfile[]>({
    queryKey: ['/api/voice-profiles'],
    enabled: !!project,
  });

  // Query for project images (for slideshow builder)
  const { data: projectImages } = useQuery<ProjectImage[]>({
    queryKey: ['/api/projects', projectId, 'images'],
    queryFn: async () => {
      const res = await fetch(`/api/projects/${projectId}/images`, { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to fetch images');
      return res.json();
    },
    enabled: !!projectId,
  });

  // DnD sensors for slideshow reordering
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const { data: modules } = useQuery<ContentModule[]>({
    queryKey: ['/api/projects', projectId, 'content-modules'],
    queryFn: async () => {
      const res = await fetch(`/api/projects/${projectId}/content-modules`, { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to fetch modules');
      return res.json();
    },
    enabled: isValidId && !!project,
  });

  const { data: questions } = useQuery<GeneratedQuestion[]>({
    queryKey: ['/api/projects', projectId, 'questions'],
    queryFn: async () => {
      const res = await fetch(`/api/projects/${projectId}/questions`, { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to fetch questions');
      return res.json();
    },
    enabled: isValidId && !!project,
  });

  // Query for collections
  const { data: collections, refetch: refetchCollections } = useQuery<Array<{
    id: number;
    name: string;
    description: string | null;
    defaultGridLayout: string;
    accessToken: string;
    status: string;
    createdAt: string;
  }>>({
    queryKey: ['/api/projects', projectId, 'collections'],
    queryFn: async () => {
      const res = await fetch(`/api/projects/${projectId}/collections`, { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to fetch collections');
      return res.json();
    },
    enabled: isValidId && !!project,
  });

  const [selectedQuestions, setSelectedQuestions] = useState<number[]>([]);
  const approvedQuestions = questions?.filter(q => q.isApproved && q.answer) || [];

  const updateProjectMutation = useMutation({
    mutationFn: async (data: Partial<Project>) => {
      return apiRequest('PATCH', `/api/projects/${projectId}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/projects', projectId] });
      toast({ title: "Settings saved" });
    },
    onError: (error: any) => {
      toast({ title: "Failed to save", description: error.message, variant: "destructive" });
    }
  });

  useEffect(() => {
    if (project?.name) {
      document.title = `Produce Content - ${project.name} - MuseumMind V2`;
    } else {
      document.title = "Produce Content - MuseumMind V2";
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

  const readyAvatars = avatars?.filter(a => a.status === 'ready') || [];
  const clonedVoices = voiceProfiles?.filter(v => v.cloningStatus === 'cloned') || [];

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
          currentStep={3}
          projectId={id || ""}
          projectName={project.name}
        />

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-5" data-testid="produce-tabs">
            <TabsTrigger value="branding" data-testid="tab-branding">
              <Palette className="w-4 h-4 mr-2" />
              Branding
            </TabsTrigger>
            <TabsTrigger value="voice" data-testid="tab-voice">
              <Mic className="w-4 h-4 mr-2" />
              Voice
            </TabsTrigger>
            <TabsTrigger value="avatar" data-testid="tab-avatar">
              <User className="w-4 h-4 mr-2" />
              Avatar
            </TabsTrigger>
            <TabsTrigger value="videos" data-testid="tab-videos">
              <Video className="w-4 h-4 mr-2" />
              Videos
            </TabsTrigger>
            <TabsTrigger value="templates" data-testid="tab-templates">
              <LayoutGrid className="w-4 h-4 mr-2" />
              Templates
            </TabsTrigger>
          </TabsList>

          {/* Branding Tab - Using Existing Schema Fields */}
          <TabsContent value="branding" className="space-y-6">
            {/* Logo Section */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Image className="w-5 h-5" />
                  Logo & Hero Image
                </CardTitle>
                <CardDescription>
                  Set your branding visuals for this project
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label>Logo URL</Label>
                    <Input
                      type="url"
                      value={project.brandingLogoUrl || ""}
                      onChange={(e) => updateProjectMutation.mutate({ brandingLogoUrl: e.target.value })}
                      placeholder="https://example.com/logo.png"
                      data-testid="input-logo-url"
                    />
                    {project.brandingLogoUrl && (
                      <div className="p-3 border rounded-lg bg-muted/50">
                        <img 
                          src={project.brandingLogoUrl} 
                          alt="Logo Preview" 
                          className="h-16 object-contain mx-auto"
                        />
                      </div>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label>Hero Image URL</Label>
                    <Input
                      type="url"
                      value={project.heroImage || ""}
                      onChange={(e) => updateProjectMutation.mutate({ heroImage: e.target.value })}
                      placeholder="https://example.com/hero.jpg"
                      data-testid="input-hero-image"
                    />
                    {project.heroImage && (
                      <div className="p-3 border rounded-lg bg-muted/50">
                        <img 
                          src={project.heroImage} 
                          alt="Hero Preview" 
                          className="h-24 w-full object-cover rounded"
                        />
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Color Palette Section */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Droplet className="w-5 h-5" />
                  Color Palette
                </CardTitle>
                <CardDescription>
                  Define your brand colors
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Color Theme</Label>
                  <Select 
                    value={project.colorTheme || "custom"}
                    onValueChange={(v) => updateProjectMutation.mutate({ colorTheme: v })}
                  >
                    <SelectTrigger data-testid="select-color-theme">
                      <SelectValue placeholder="Select theme" />
                    </SelectTrigger>
                    <SelectContent>
                      {COLOR_THEMES.map((theme) => (
                        <SelectItem key={theme.value} value={theme.value}>
                          {theme.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t">
                  <div className="space-y-2">
                    <Label>Primary Color</Label>
                    <div className="flex items-center gap-2">
                      <Input
                        type="color"
                        value={project.primaryColor || POSITIVE_FRICTION_BLUE}
                        onChange={(e) => updateProjectMutation.mutate({ primaryColor: e.target.value })}
                        className="w-12 h-10 p-1 cursor-pointer"
                        data-testid="input-primary-color"
                      />
                      <Input
                        type="text"
                        value={project.primaryColor || POSITIVE_FRICTION_BLUE}
                        onChange={(e) => updateProjectMutation.mutate({ primaryColor: e.target.value })}
                        className="flex-1"
                        placeholder="#4a90a4"
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">Used for buttons and key elements</p>
                  </div>
                  <div className="space-y-2">
                    <Label>Accent Color</Label>
                    <div className="flex items-center gap-2">
                      <Input
                        type="color"
                        value={project.brandingColor || POSITIVE_FRICTION_BLUE}
                        onChange={(e) => updateProjectMutation.mutate({ brandingColor: e.target.value })}
                        className="w-12 h-10 p-1 cursor-pointer"
                        data-testid="input-accent-color"
                      />
                      <Input
                        type="text"
                        value={project.brandingColor || POSITIVE_FRICTION_BLUE}
                        onChange={(e) => updateProjectMutation.mutate({ brandingColor: e.target.value })}
                        className="flex-1"
                        placeholder="#4a90a4"
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">Used for highlights and accents</p>
                  </div>
                </div>

                {/* Layout Element Colors */}
                <div className="pt-4 border-t">
                  <Label className="text-base font-medium mb-4 block">Layout Element Colors</Label>
                  <p className="text-sm text-muted-foreground mb-4">
                    Configure colors for slideshow and video output elements
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label className="text-sm">Slide Background</Label>
                      <div className="flex items-center gap-2">
                        <Input
                          type="color"
                          value={layoutColors.slideBackgroundColor}
                          onChange={(e) => handleLayoutColorChange('slideBackgroundColor', e.target.value)}
                          className="w-10 h-9 p-1 cursor-pointer"
                          data-testid="input-slide-bg-color"
                        />
                        <Input
                          type="text"
                          value={layoutColors.slideBackgroundColor}
                          onChange={(e) => handleLayoutColorChange('slideBackgroundColor', e.target.value)}
                          className="flex-1 text-sm"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-sm">Info Panel Background</Label>
                      <div className="flex items-center gap-2">
                        <Input
                          type="color"
                          value={layoutColors.infoPanelBackgroundColor}
                          onChange={(e) => handleLayoutColorChange('infoPanelBackgroundColor', e.target.value)}
                          className="w-10 h-9 p-1 cursor-pointer"
                          data-testid="input-info-panel-bg-color"
                        />
                        <Input
                          type="text"
                          value={layoutColors.infoPanelBackgroundColor}
                          onChange={(e) => handleLayoutColorChange('infoPanelBackgroundColor', e.target.value)}
                          className="flex-1 text-sm"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-sm">Button Color</Label>
                      <div className="flex items-center gap-2">
                        <Input
                          type="color"
                          value={layoutColors.buttonColor}
                          onChange={(e) => handleLayoutColorChange('buttonColor', e.target.value)}
                          className="w-10 h-9 p-1 cursor-pointer"
                          data-testid="input-button-color"
                        />
                        <Input
                          type="text"
                          value={layoutColors.buttonColor}
                          onChange={(e) => handleLayoutColorChange('buttonColor', e.target.value)}
                          className="flex-1 text-sm"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-sm">Text Color</Label>
                      <div className="flex items-center gap-2">
                        <Input
                          type="color"
                          value={layoutColors.textColor}
                          onChange={(e) => handleLayoutColorChange('textColor', e.target.value)}
                          className="w-10 h-9 p-1 cursor-pointer"
                          data-testid="input-text-color"
                        />
                        <Input
                          type="text"
                          value={layoutColors.textColor}
                          onChange={(e) => handleLayoutColorChange('textColor', e.target.value)}
                          className="flex-1 text-sm"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-sm">Overlay Color</Label>
                      <div className="flex items-center gap-2">
                        <Input
                          type="color"
                          value={layoutColors.overlayColor}
                          onChange={(e) => handleLayoutColorChange('overlayColor', e.target.value)}
                          className="w-10 h-9 p-1 cursor-pointer"
                          data-testid="input-overlay-color"
                        />
                        <Input
                          type="text"
                          value={layoutColors.overlayColor}
                          onChange={(e) => handleLayoutColorChange('overlayColor', e.target.value)}
                          className="flex-1 text-sm"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-sm">Overlay Opacity ({layoutColors.overlayOpacity}%)</Label>
                      <Input
                        type="range"
                        min="0"
                        max="100"
                        value={layoutColors.overlayOpacity}
                        onChange={(e) => handleLayoutColorChange('overlayOpacity', parseInt(e.target.value))}
                        className="w-full cursor-pointer"
                        data-testid="input-overlay-opacity"
                      />
                    </div>
                  </div>
                </div>

                {/* Preview Section */}
                <div className="pt-4 border-t">
                  <Label className="mb-3 block">Branding Preview</Label>
                  <div
                    className="rounded-lg overflow-hidden border"
                    style={{ backgroundColor: layoutColors.slideBackgroundColor }}
                  >
                    {/* Hero Section Preview */}
                    <div 
                      className="h-24 relative flex items-center justify-center"
                      style={{ 
                        backgroundColor: project.primaryColor || POSITIVE_FRICTION_BLUE,
                        backgroundImage: project.heroImage ? `url(${project.heroImage})` : undefined,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center'
                      }}
                    >
                      <div 
                        className="absolute inset-0"
                        style={{ 
                          backgroundColor: layoutColors.overlayColor,
                          opacity: layoutColors.overlayOpacity / 100
                        }}
                      />
                      {project.brandingLogoUrl ? (
                        <img 
                          src={project.brandingLogoUrl} 
                          alt="Logo" 
                          className="h-12 object-contain relative z-10"
                        />
                      ) : (
                        <span 
                          className="font-bold text-xl relative z-10"
                          style={{ color: layoutColors.textColor }}
                        >
                          {project.name}
                        </span>
                      )}
                    </div>
                    {/* Content Preview */}
                    <div 
                      className="p-4"
                      style={{ backgroundColor: layoutColors.infoPanelBackgroundColor }}
                    >
                      <h3 
                        className="text-lg font-bold mb-2"
                        style={{ color: layoutColors.textColor }}
                      >
                        Sample Title
                      </h3>
                      <p 
                        className="text-sm mb-3"
                        style={{ color: layoutColors.textColor, opacity: 0.7 }}
                      >
                        This is a preview of how your content will appear.
                      </p>
                      <Button
                        size="sm"
                        style={{ 
                          backgroundColor: layoutColors.buttonColor,
                          color: layoutColors.textColor
                        }}
                      >
                        Learn More
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Voice Tab - Project-Scoped Selection */}
          <TabsContent value="voice" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Mic className="w-5 h-5" />
                  Voice Selection
                </CardTitle>
                <CardDescription>
                  Choose a voice profile for this project's audio content
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label>Voice Personality</Label>
                  <Select 
                    value={project.voicePersonality || "educational"}
                    onValueChange={(v) => updateProjectMutation.mutate({ voicePersonality: v })}
                  >
                    <SelectTrigger data-testid="select-voice-personality">
                      <SelectValue placeholder="Select personality" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="educational">Educational - Clear and informative</SelectItem>
                      <SelectItem value="conversational">Conversational - Friendly and casual</SelectItem>
                      <SelectItem value="formal">Formal - Professional and authoritative</SelectItem>
                      <SelectItem value="enthusiastic">Enthusiastic - Energetic and engaging</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Select Voice Profile</Label>
                  {clonedVoices.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {clonedVoices.map((voice) => (
                        <div 
                          key={voice.id}
                          className={`p-4 border rounded-lg cursor-pointer transition-all hover-elevate ${
                            voice.isDefault ? 'border-primary bg-primary/5' : ''
                          }`}
                          data-testid={`voice-card-${voice.id}`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <Volume2 className="w-4 h-4 text-muted-foreground" />
                                <span className="font-medium">{voice.name}</span>
                                {voice.isDefault && (
                                  <Badge variant="secondary" className="text-xs">
                                    <Star className="w-3 h-3 mr-1" />
                                    Default
                                  </Badge>
                                )}
                              </div>
                              {voice.description && (
                                <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                                  {voice.description}
                                </p>
                              )}
                            </div>
                            <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 dark:bg-green-950 dark:text-green-300">
                              <Check className="w-3 h-3 mr-1" />
                              Ready
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-6 border rounded-lg text-center">
                      <Mic className="w-10 h-10 mx-auto mb-3 text-muted-foreground opacity-50" />
                      <h3 className="font-medium mb-1">No Voice Profiles Available</h3>
                      <p className="text-sm text-muted-foreground mb-4">
                        Voice profiles need to be created and cloned in the Admin section first.
                      </p>
                      <Button variant="outline" onClick={() => navigate("/admin")}>
                        Go to Admin
                      </Button>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between pt-4 border-t">
                  <div className="space-y-0.5">
                    <Label>Enable Voice Responses</Label>
                    <p className="text-xs text-muted-foreground">Allow audio responses for questions</p>
                  </div>
                  <Switch
                    checked={project.voiceEnabled}
                    onCheckedChange={(checked) => updateProjectMutation.mutate({ voiceEnabled: checked })}
                    data-testid="switch-voice-enabled"
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Audio Responses</Label>
                    <p className="text-xs text-muted-foreground">Generate audio for all answers</p>
                  </div>
                  <Switch
                    checked={project.audioResponsesEnabled}
                    onCheckedChange={(checked) => updateProjectMutation.mutate({ audioResponsesEnabled: checked })}
                    data-testid="switch-audio-responses"
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Avatar Tab - Project-Scoped Selection */}
          <TabsContent value="avatar" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="w-5 h-5" />
                  Avatar Selection
                </CardTitle>
                <CardDescription>
                  Choose an avatar for this project's video content
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {readyAvatars.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {readyAvatars.map((avatar) => (
                      <div 
                        key={avatar.id}
                        className={`border rounded-lg overflow-hidden cursor-pointer transition-all hover-elevate ${
                          avatar.isDefault ? 'border-primary ring-2 ring-primary/20' : ''
                        }`}
                        data-testid={`avatar-card-${avatar.id}`}
                      >
                        <div className="aspect-video bg-muted flex items-center justify-center">
                          {avatar.sourceUrl ? (
                            <img 
                              src={avatar.sourceUrl} 
                              alt={avatar.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <User className="w-12 h-12 text-muted-foreground opacity-50" />
                          )}
                        </div>
                        <div className="p-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium text-sm">{avatar.name}</span>
                            {avatar.isDefault && (
                              <Badge variant="secondary" className="text-xs">
                                <Star className="w-3 h-3 mr-1" />
                                Default
                              </Badge>
                            )}
                          </div>
                          {avatar.description && (
                            <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                              {avatar.description}
                            </p>
                          )}
                          <div className="flex items-center gap-2 mt-2">
                            <Badge variant="outline" className="text-xs">
                              {avatar.sourceType}
                            </Badge>
                            <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 dark:bg-green-950 dark:text-green-300 text-xs">
                              <Check className="w-3 h-3 mr-1" />
                              Ready
                            </Badge>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-8 border rounded-lg text-center">
                    <User className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                    <h3 className="font-medium mb-2">No Avatars Available</h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      Avatars need to be created in the Admin section first.
                    </p>
                    <Button variant="outline" onClick={() => navigate("/admin")}>
                      Go to Admin
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Answer Videos Tab */}
          <TabsContent value="videos" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Video className="w-5 h-5" />
                  Generate Answer Videos
                </CardTitle>
                <CardDescription>
                  Create avatar videos for your approved Q&A pairs
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {approvedQuestions.length === 0 ? (
                  <div className="text-center py-12">
                    <Video className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                    <h3 className="font-medium mb-2">No Approved Questions</h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      Approve questions with answers in the Assemble step first, then generate videos for them here.
                    </p>
                    <Button 
                      variant="outline" 
                      onClick={() => navigate(`/projects/${id}/assemble`)} 
                      data-testid="button-go-to-assemble"
                    >
                      Go to Assemble Assets
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <p className="text-sm text-muted-foreground">
                        Select questions to generate videos for ({selectedQuestions.length} selected of {approvedQuestions.length} available)
                      </p>
                      <Button
                        disabled={selectedQuestions.length === 0}
                        data-testid="button-generate-videos"
                      >
                        <Play className="w-4 h-4 mr-2" />
                        Generate Videos ({selectedQuestions.length})
                      </Button>
                    </div>
                    <ScrollArea className="h-80">
                      <div className="space-y-2">
                        {approvedQuestions.map((q) => (
                          <div
                            key={q.id}
                            className="p-3 border rounded-lg flex items-start gap-3"
                            data-testid={`video-question-${q.id}`}
                          >
                            <Checkbox
                              checked={selectedQuestions.includes(q.id)}
                              onCheckedChange={(checked) => {
                                if (checked) {
                                  setSelectedQuestions([...selectedQuestions, q.id]);
                                } else {
                                  setSelectedQuestions(selectedQuestions.filter(qId => qId !== q.id));
                                }
                              }}
                              data-testid={`checkbox-question-${q.id}`}
                            />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <p className="text-sm font-medium">{q.question}</p>
                                <Badge variant="outline" className="text-xs capitalize">
                                  {q.targetAudience?.replace('_', ' ')}
                                </Badge>
                              </div>
                              {q.answer && (
                                <p className="text-xs text-muted-foreground line-clamp-2">{q.answer}</p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Templates Tab - Nested Sub-tabs */}
          <TabsContent value="templates" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <LayoutGrid className="w-5 h-5" />
                  Content Templates
                </CardTitle>
                <CardDescription>
                  Build and configure different content output formats
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Tabs value={templateTab} onValueChange={setTemplateTab}>
                  <TabsList className="grid w-full grid-cols-4 mb-6" data-testid="template-tabs">
                    <TabsTrigger value="slideshow" data-testid="tab-template-slideshow">
                      <Layers className="w-4 h-4 mr-2" />
                      Slideshows
                    </TabsTrigger>
                    <TabsTrigger value="mp4" data-testid="tab-template-mp4">
                      <Film className="w-4 h-4 mr-2" />
                      MP4 Movies
                    </TabsTrigger>
                    <TabsTrigger value="pwa" data-testid="tab-template-pwa">
                      <Smartphone className="w-4 h-4 mr-2" />
                      Mobile App
                    </TabsTrigger>
                    <TabsTrigger value="collection" data-testid="tab-template-collection">
                      <Grid3X3 className="w-4 h-4 mr-2" />
                      Collections
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="slideshow">
                    {!showSlideshowBuilder ? (
                      <div className="text-center py-12 border rounded-lg">
                        <Layers className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                        <h3 className="font-medium mb-2">Slideshow Builder</h3>
                        <p className="text-sm text-muted-foreground mb-4">
                          {projectImages && projectImages.length > 0 
                            ? `${projectImages.length} images available from your library.`
                            : "Upload images in the Assemble Assets stage first."
                          }
                        </p>
                        <Button 
                          onClick={initializeSlideshowBuilder}
                          disabled={!projectImages || projectImages.length === 0}
                          data-testid="button-open-slideshow-builder"
                        >
                          Open Builder
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-6">
                        {/* Builder Header */}
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <div>
                            <h3 className="font-medium">Slideshow Builder</h3>
                            <p className="text-sm text-muted-foreground">
                              {slideshowItems.length} slides • Drag to reorder, click icons to manage
                            </p>
                          </div>
                          <div className="flex gap-2">
                            <Button 
                              variant={embedAvatar ? "default" : "outline"}
                              onClick={() => setEmbedAvatar(!embedAvatar)}
                              data-testid="button-embed-avatar"
                            >
                              <User className="w-4 h-4 mr-2" />
                              {embedAvatar ? "Avatar Embedded" : "Embed Avatar"}
                            </Button>
                            <Button 
                              variant="outline" 
                              onClick={() => setShowPreviewDialog(true)}
                              disabled={slideshowItems.length === 0}
                              data-testid="button-preview-slideshow"
                            >
                              <Eye className="w-4 h-4 mr-2" />
                              Preview
                            </Button>
                            <Button 
                              variant="outline" 
                              onClick={() => setShowSlideshowBuilder(false)}
                              data-testid="button-cancel-slideshow"
                            >
                              <X className="w-4 h-4 mr-2" />
                              Cancel
                            </Button>
                            <Button 
                              onClick={saveSlideshowOrder}
                              data-testid="button-save-slideshow"
                            >
                              <Save className="w-4 h-4 mr-2" />
                              Save Slideshow
                            </Button>
                          </div>
                        </div>

                        {/* Image Grid - Full Width */}
                        <div className="border rounded-lg p-4">
                          <h4 className="font-medium mb-3 text-sm text-muted-foreground">
                            Slide Order (drag to reorder)
                          </h4>
                          {slideshowItems.length === 0 ? (
                            <div className="text-center py-8 text-muted-foreground">
                              <Image className="w-10 h-10 mx-auto mb-2 opacity-50" />
                              <p className="text-sm">All slides removed</p>
                              <Button 
                                variant="outline" 
                                size="sm" 
                                className="mt-2"
                                onClick={initializeSlideshowBuilder}
                              >
                                Reset to library images
                              </Button>
                            </div>
                          ) : (
                            <DndContext
                              sensors={sensors}
                              collisionDetection={closestCenter}
                              onDragEnd={handleDragEnd}
                            >
                              <SortableContext
                                items={slideshowItems.map(item => item.id)}
                                strategy={rectSortingStrategy}
                              >
                                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                                  {slideshowItems.map((item) => (
                                    <SortableSlideItem
                                      key={item.id}
                                      item={item}
                                      onRemove={removeSlideItem}
                                      onEditDescription={openDescriptionDialog}
                                    />
                                  ))}
                                </div>
                              </SortableContext>
                            </DndContext>
                          )}
                        </div>
                      </div>
                    )}
                  </TabsContent>

                  <TabsContent value="mp4">
                    {!showMp4Builder ? (
                      <div className="text-center py-12 border rounded-lg">
                        <Film className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                        <h3 className="font-medium mb-2">MP4 Timeline Builder</h3>
                        <p className="text-sm text-muted-foreground mb-4">
                          {projectImages && projectImages.length > 0 
                            ? `${projectImages.length} images available. Add narratives and generate video.`
                            : "Upload images in the Assemble Assets stage first."
                          }
                        </p>
                        <Button 
                          onClick={initializeMp4Builder}
                          disabled={!projectImages || projectImages.length === 0}
                          data-testid="button-open-timeline-builder"
                        >
                          Open Timeline Builder
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-6">
                        {/* Builder Header */}
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <div className="flex items-center gap-4">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setShowMp4Builder(false)}
                              data-testid="button-close-mp4-builder"
                            >
                              <X className="w-4 h-4 mr-2" />
                              Close Builder
                            </Button>
                            <div className="text-sm text-muted-foreground">
                              {mp4Segments.length} segments | {formatDuration(getTotalDuration())} total
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setShowMp4PreviewDialog(true)}
                              disabled={mp4Segments.length === 0}
                              data-testid="button-preview-mp4"
                            >
                              <Eye className="w-4 h-4 mr-2" />
                              Preview
                            </Button>
                            <Button
                              size="sm"
                              onClick={() => {
                                toast({ title: "MP4 saved", description: `${mp4Segments.length} segments ready` });
                                setShowMp4Builder(false);
                              }}
                              data-testid="button-save-mp4"
                            >
                              <Save className="w-4 h-4 mr-2" />
                              Save
                            </Button>
                          </div>
                        </div>

                        {/* Voice Selection */}
                        <Card>
                          <CardHeader className="pb-3">
                            <div className="flex items-center justify-between">
                              <div>
                                <CardTitle className="text-base">Voice Selection</CardTitle>
                                <CardDescription>Choose a voice for narration</CardDescription>
                              </div>
                              <Button
                                onClick={handleGenerateAllAudio}
                                disabled={!selectedVoiceProfileId || segmentsWithNarrative === 0 || isGeneratingAudio}
                                data-testid="button-generate-audio"
                              >
                                {isGeneratingAudio ? (
                                  <>
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    Generating...
                                  </>
                                ) : (
                                  <>
                                    <Volume2 className="w-4 h-4 mr-2" />
                                    Generate Audio ({segmentsWithNarrative})
                                  </>
                                )}
                              </Button>
                            </div>
                          </CardHeader>
                          <CardContent>
                            <Select
                              value={selectedVoiceProfileId?.toString() || ""}
                              onValueChange={(val) => setSelectedVoiceProfileId(parseInt(val))}
                            >
                              <SelectTrigger data-testid="select-voice-profile">
                                <SelectValue placeholder="Select a voice..." />
                              </SelectTrigger>
                              <SelectContent>
                                {voiceProfiles?.filter(v => v.cloningStatus === 'completed').map((voice) => (
                                  <SelectItem key={voice.id} value={voice.id.toString()}>
                                    <div className="flex items-center gap-2">
                                      <Volume2 className="w-4 h-4" />
                                      {voice.name}
                                      {voice.isDefault && <Badge variant="secondary" className="ml-2">Default</Badge>}
                                    </div>
                                  </SelectItem>
                                ))}
                                {(!voiceProfiles || voiceProfiles.filter(v => v.cloningStatus === 'completed').length === 0) && (
                                  <SelectItem value="none" disabled>
                                    No voices available - create one in Admin
                                  </SelectItem>
                                )}
                              </SelectContent>
                            </Select>
                          </CardContent>
                        </Card>

                        {/* Video Rendering */}
                        <Card>
                          <CardHeader className="pb-3">
                            <div className="flex items-center justify-between flex-wrap gap-2">
                              <div>
                                <CardTitle className="text-base">Video Output</CardTitle>
                                <CardDescription>
                                  {segmentsWithAudio > 0 
                                    ? `${segmentsWithAudio} segments with audio ready for rendering`
                                    : "Generate audio first, then render the final video"
                                  }
                                </CardDescription>
                              </div>
                              <div className="flex items-center gap-2">
                                {renderedVideoUrl ? (
                                  <Button
                                    onClick={handleDownloadVideo}
                                    data-testid="button-download-video"
                                  >
                                    <Download className="w-4 h-4 mr-2" />
                                    Download Video
                                  </Button>
                                ) : (
                                  <Button
                                    onClick={handleRenderVideo}
                                    disabled={segmentsWithAudio === 0 || isRenderingVideo}
                                    data-testid="button-render-video"
                                  >
                                    {isRenderingVideo ? (
                                      <>
                                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                        Rendering...
                                      </>
                                    ) : (
                                      <>
                                        <Film className="w-4 h-4 mr-2" />
                                        Render Video
                                      </>
                                    )}
                                  </Button>
                                )}
                              </div>
                            </div>
                          </CardHeader>
                          {isRenderingVideo && (
                            <CardContent>
                              <div className="space-y-2">
                                <div className="flex justify-between text-sm">
                                  <span>Rendering progress</span>
                                  <span>{renderProgress}%</span>
                                </div>
                                <div className="w-full bg-muted rounded-full h-2">
                                  <div 
                                    className="bg-primary h-2 rounded-full transition-all duration-300"
                                    style={{ width: `${renderProgress}%` }}
                                  />
                                </div>
                              </div>
                            </CardContent>
                          )}
                          {renderedVideoUrl && (
                            <CardContent>
                              <div className="flex items-center gap-3 p-3 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
                                <Check className="w-5 h-5 text-green-600" />
                                <div className="flex-1">
                                  <p className="font-medium text-green-700 dark:text-green-400">Video ready!</p>
                                  <p className="text-sm text-green-600 dark:text-green-500">Your video has been rendered and is ready for download.</p>
                                </div>
                              </div>
                            </CardContent>
                          )}
                        </Card>

                        {/* Batch Narrative Input */}
                        <Card>
                          <CardHeader className="pb-3">
                            <div className="flex items-center justify-between">
                              <div>
                                <CardTitle className="text-base">Batch Narrative</CardTitle>
                                <CardDescription>Apply narrative across multiple selected segments</CardDescription>
                              </div>
                              <div className="flex items-center gap-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={selectAllSegments}
                                  data-testid="button-select-all"
                                >
                                  Select All
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={deselectAllSegments}
                                  data-testid="button-deselect-all"
                                >
                                  Clear Selection
                                </Button>
                                <Button
                                  variant={isBatchRecording ? "default" : "outline"}
                                  size="sm"
                                  onClick={handleBatchMicClick}
                                  className={isBatchRecording ? 'animate-pulse bg-red-500 hover:bg-red-600' : ''}
                                  data-testid="button-batch-record"
                                >
                                  <Mic className={`w-4 h-4 mr-1 ${isBatchRecording ? 'text-white' : ''}`} />
                                  {isBatchRecording ? 'Stop Recording' : 'Record Narration'}
                                </Button>
                              </div>
                            </div>
                          </CardHeader>
                          <CardContent className="space-y-3">
                            <Textarea
                              placeholder="Type or record a narrative to distribute across selected segments..."
                              value={batchNarrativeText}
                              onChange={(e) => setBatchNarrativeText(e.target.value)}
                              className="min-h-[100px]"
                              data-testid="textarea-batch-narrative"
                            />
                            <div className="flex items-center justify-between">
                              <div className="text-sm text-muted-foreground">
                                {selectedSegmentsCount} segment{selectedSegmentsCount !== 1 ? 's' : ''} selected
                              </div>
                              <Button
                                onClick={applyBatchNarrative}
                                disabled={selectedSegmentsCount === 0 || !batchNarrativeText.trim()}
                                data-testid="button-apply-batch"
                              >
                                <Send className="w-4 h-4 mr-2" />
                                Apply to Selected
                              </Button>
                            </div>
                          </CardContent>
                        </Card>

                        {/* Timeline Grid */}
                        <div>
                          <div className="flex items-center justify-between mb-4">
                            <h4 className="font-medium">Timeline Segments</h4>
                            <Badge variant="outline">
                              {segmentsWithNarrative} of {mp4Segments.length} with narrative
                            </Badge>
                          </div>
                          <DndContext
                            sensors={sensors}
                            collisionDetection={closestCenter}
                            onDragEnd={handleMp4DragEnd}
                          >
                            <SortableContext
                              items={mp4Segments.map(s => s.id)}
                              strategy={rectSortingStrategy}
                            >
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                {mp4Segments.map((segment) => (
                                  <SortableMp4Segment
                                    key={segment.id}
                                    item={segment}
                                    onRemove={removeMp4Segment}
                                    onNarrativeChange={updateSegmentNarrative}
                                    onToggleSelect={toggleSegmentSelection}
                                    onMicClick={handleMicClick}
                                    isRecording={isRecording}
                                    recordingSegmentId={recordingSegmentId}
                                  />
                                ))}
                              </div>
                            </SortableContext>
                          </DndContext>
                        </div>
                      </div>
                    )}

                    {/* MP4 Preview Dialog */}
                    <Dialog open={showMp4PreviewDialog} onOpenChange={setShowMp4PreviewDialog}>
                      <DialogContent className="max-w-4xl">
                        <DialogHeader>
                          <DialogTitle>MP4 Preview</DialogTitle>
                          <DialogDescription>
                            Preview your video with narration timing
                          </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4">
                          {/* Preview display */}
                          {mp4Segments[mp4PreviewIndex] && (
                            <div className="relative aspect-video rounded-lg overflow-hidden bg-black">
                              <img
                                src={mp4Segments[mp4PreviewIndex].fileUrl}
                                alt={mp4Segments[mp4PreviewIndex].fileName}
                                className="w-full h-full object-contain"
                              />
                              {/* Narrative overlay */}
                              {mp4Segments[mp4PreviewIndex].narrativeText && (
                                <div className="absolute bottom-0 left-0 right-0 bg-black/70 p-4">
                                  <p className="text-white text-center">
                                    {mp4Segments[mp4PreviewIndex].narrativeText}
                                  </p>
                                </div>
                              )}
                              {/* Status badges */}
                              <div className="absolute top-4 right-4 flex gap-2">
                                <Badge variant="secondary">
                                  {formatDuration(mp4Segments[mp4PreviewIndex].duration)}
                                </Badge>
                                {mp4Segments[mp4PreviewIndex].audioUrl ? (
                                  <Badge className="bg-green-600 text-white">
                                    <Volume2 className="w-3 h-3 mr-1" />
                                    Audio
                                  </Badge>
                                ) : (
                                  <Badge variant="outline" className="bg-black/50 text-white border-white/50">
                                    No Audio
                                  </Badge>
                                )}
                              </div>
                            </div>
                          )}
                          
                          {/* Audio player for current segment */}
                          {mp4Segments[mp4PreviewIndex]?.audioUrl && (
                            <div className="flex items-center gap-3 p-3 border rounded-lg bg-muted/50">
                              <Volume2 className="w-5 h-5 text-muted-foreground" />
                              <audio 
                                controls 
                                className="flex-1"
                                src={mp4Segments[mp4PreviewIndex].audioUrl}
                                key={mp4PreviewIndex}
                              />
                            </div>
                          )}
                          
                          {/* Navigation controls */}
                          <div className="flex items-center justify-center gap-4">
                            <Button
                              variant="outline"
                              size="icon"
                              onClick={() => setMp4PreviewIndex(Math.max(0, mp4PreviewIndex - 1))}
                              disabled={mp4PreviewIndex === 0}
                              data-testid="button-preview-prev"
                            >
                              <ChevronLeft className="w-4 h-4" />
                            </Button>
                            <span className="text-sm text-muted-foreground">
                              {mp4PreviewIndex + 1} of {mp4Segments.length}
                            </span>
                            <Button
                              variant="outline"
                              size="icon"
                              onClick={() => setMp4PreviewIndex(Math.min(mp4Segments.length - 1, mp4PreviewIndex + 1))}
                              disabled={mp4PreviewIndex === mp4Segments.length - 1}
                              data-testid="button-preview-next"
                            >
                              <ChevronRight className="w-4 h-4" />
                            </Button>
                          </div>
                          
                          {/* Timeline scrubber */}
                          <div className="flex gap-1 overflow-x-auto py-2">
                            {mp4Segments.map((segment, idx) => (
                              <button
                                key={segment.id}
                                onClick={() => setMp4PreviewIndex(idx)}
                                className={`flex-shrink-0 w-16 h-12 rounded overflow-hidden border-2 transition-all ${
                                  idx === mp4PreviewIndex ? 'border-primary ring-2 ring-primary/50' : 'border-transparent opacity-60 hover:opacity-100'
                                }`}
                                data-testid={`button-preview-thumb-${segment.imageId}`}
                              >
                                <img
                                  src={segment.fileUrl}
                                  alt=""
                                  className="w-full h-full object-cover"
                                />
                              </button>
                            ))}
                          </div>
                        </div>
                        <DialogFooter>
                          <Button variant="outline" onClick={() => setShowMp4PreviewDialog(false)}>
                            Close
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  </TabsContent>

                  <TabsContent value="pwa">
                    {!showMobileAppBuilder ? (
                      <div className="text-center py-12 border rounded-lg">
                        <Smartphone className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                        <h3 className="font-medium mb-2">Mobile App Builder</h3>
                        <p className="text-sm text-muted-foreground mb-4">
                          {projectImages && projectImages.length > 0 
                            ? `${projectImages.length} images available. Create a mobile tour experience.`
                            : "Upload images in the Assemble Assets stage first."
                          }
                        </p>
                        <Button 
                          onClick={initializeMobileAppBuilder}
                          disabled={!projectImages || projectImages.length === 0}
                          data-testid="button-open-mobile-builder"
                        >
                          Open Builder
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-6">
                        {/* Builder Header */}
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <div>
                            <h3 className="font-medium">Mobile App Builder</h3>
                            <p className="text-sm text-muted-foreground">
                              {mobileAppSlides.length} slides • Swipe navigation with audio narration
                            </p>
                          </div>
                          <div className="flex gap-2 flex-wrap">
                            <Button
                              variant="outline"
                              onClick={() => setShowQrCodeDialog(true)}
                              data-testid="button-show-qr"
                            >
                              <QrCode className="w-4 h-4 mr-2" />
                              Show QR Code
                            </Button>
                            <Button
                              variant="outline"
                              onClick={() => setShowMobilePreviewDialog(true)}
                              disabled={mobileAppSlides.length === 0}
                              data-testid="button-preview-mobile"
                            >
                              <Play className="w-4 h-4 mr-2" />
                              Preview
                            </Button>
                            <Button
                              onClick={handleGenerateMobileAudio}
                              disabled={mobileSlidesWithNarrative === 0 || !mobileAppVoiceProfileId || isGeneratingMobileAudio}
                              data-testid="button-generate-mobile-audio"
                            >
                              {isGeneratingMobileAudio ? (
                                <>
                                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                                  Generating...
                                </>
                              ) : (
                                <>
                                  <Volume2 className="w-4 h-4 mr-2" />
                                  Generate Audio ({mobileSlidesWithNarrative})
                                </>
                              )}
                            </Button>
                            <Button
                              variant="ghost"
                              onClick={() => setShowMobileAppBuilder(false)}
                              data-testid="button-close-mobile-builder"
                            >
                              <X className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>

                        {/* App Name Input */}
                        <Card>
                          <CardHeader className="pb-3">
                            <CardTitle className="text-base">App Settings</CardTitle>
                            <CardDescription>Configure your mobile app name and voice</CardDescription>
                          </CardHeader>
                          <CardContent className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div>
                                <Label>App Name (shown on splash screen)</Label>
                                <Input
                                  value={mobileAppName}
                                  onChange={(e) => setMobileAppName(e.target.value)}
                                  placeholder="Enter app name..."
                                  data-testid="input-mobile-app-name"
                                />
                              </div>
                              <div>
                                <Label>Narration Voice</Label>
                                <Select
                                  value={mobileAppVoiceProfileId?.toString() || ""}
                                  onValueChange={(val) => setMobileAppVoiceProfileId(parseInt(val))}
                                >
                                  <SelectTrigger data-testid="select-mobile-voice">
                                    <SelectValue placeholder="Select a voice..." />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {voiceProfiles?.filter(v => v.cloningStatus === 'completed').map((voice) => (
                                      <SelectItem key={voice.id} value={voice.id.toString()}>
                                        <div className="flex items-center gap-2">
                                          <Volume2 className="w-4 h-4" />
                                          {voice.name}
                                          {voice.isDefault && <Badge variant="secondary" className="ml-2">Default</Badge>}
                                        </div>
                                      </SelectItem>
                                    ))}
                                    {(!voiceProfiles || voiceProfiles.filter(v => v.cloningStatus === 'completed').length === 0) && (
                                      <SelectItem value="none" disabled>
                                        No voices available - create one in Admin
                                      </SelectItem>
                                    )}
                                  </SelectContent>
                                </Select>
                              </div>
                            </div>
                          </CardContent>
                        </Card>

                        {/* Batch Narrative Input */}
                        <Card>
                          <CardHeader className="pb-3">
                            <div className="flex items-center justify-between flex-wrap gap-2">
                              <div>
                                <CardTitle className="text-base">Batch Narrative</CardTitle>
                                <CardDescription>Apply narrative across multiple selected slides</CardDescription>
                              </div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={selectAllMobileSlides}
                                  data-testid="button-mobile-select-all"
                                >
                                  Select All
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={deselectAllMobileSlides}
                                  data-testid="button-mobile-deselect-all"
                                >
                                  Clear Selection
                                </Button>
                                <Button
                                  variant={isMobileBatchRecording ? "default" : "outline"}
                                  size="sm"
                                  onClick={handleMobileBatchMicClick}
                                  className={isMobileBatchRecording ? 'animate-pulse bg-red-500 hover:bg-red-600' : ''}
                                  data-testid="button-mobile-batch-record"
                                >
                                  <Mic className={`w-4 h-4 mr-1 ${isMobileBatchRecording ? 'text-white' : ''}`} />
                                  {isMobileBatchRecording ? 'Stop Recording' : 'Record Narration'}
                                </Button>
                              </div>
                            </div>
                          </CardHeader>
                          <CardContent className="space-y-3">
                            <Textarea
                              placeholder="Type or record a narrative to distribute across selected slides..."
                              value={mobileAppBatchText}
                              onChange={(e) => setMobileAppBatchText(e.target.value)}
                              className="min-h-[100px]"
                              data-testid="textarea-mobile-batch-narrative"
                            />
                            <div className="flex items-center justify-between flex-wrap gap-2">
                              <div className="text-sm text-muted-foreground">
                                {selectedMobileSlidesCount} slide{selectedMobileSlidesCount !== 1 ? 's' : ''} selected
                              </div>
                              <Button
                                onClick={applyMobileBatchNarrative}
                                disabled={selectedMobileSlidesCount === 0 || !mobileAppBatchText.trim()}
                                data-testid="button-mobile-apply-batch"
                              >
                                <Send className="w-4 h-4 mr-2" />
                                Apply to Selected
                              </Button>
                            </div>
                          </CardContent>
                        </Card>

                        {/* Slides Grid */}
                        <div>
                          <div className="flex items-center justify-between mb-4">
                            <h4 className="font-medium">App Slides</h4>
                            <div className="flex gap-2">
                              <Badge variant="outline">
                                {mobileSlidesWithNarrative} of {mobileAppSlides.length} with narrative
                              </Badge>
                              <Badge variant="outline" className={mobileSlidesWithAudio > 0 ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200" : ""}>
                                {mobileSlidesWithAudio} with audio
                              </Badge>
                            </div>
                          </div>
                          <DndContext
                            sensors={sensors}
                            collisionDetection={closestCenter}
                            onDragEnd={handleMobileAppDragEnd}
                          >
                            <SortableContext
                              items={mobileAppSlides.map(s => s.id)}
                              strategy={rectSortingStrategy}
                            >
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                {mobileAppSlides.map((slide) => (
                                  <SortableMobileSlide
                                    key={slide.id}
                                    item={slide}
                                    onRemove={removeMobileSlide}
                                    onNarrativeChange={updateMobileSlideNarrative}
                                    onToggleSelect={toggleMobileSlideSelection}
                                    onMicClick={handleMobileSlideMicClick}
                                    isRecording={isMobileRecording}
                                    recordingSlideId={mobileRecordingSlideId}
                                  />
                                ))}
                              </div>
                            </SortableContext>
                          </DndContext>
                        </div>
                      </div>
                    )}

                    {/* QR Code Dialog */}
                    <Dialog open={showQrCodeDialog} onOpenChange={setShowQrCodeDialog}>
                      <DialogContent className="max-w-md">
                        <DialogHeader>
                          <DialogTitle>Download Mobile App</DialogTitle>
                          <DialogDescription>
                            Scan this QR code with your phone to access the mobile tour
                          </DialogDescription>
                        </DialogHeader>
                        <div className="flex flex-col items-center space-y-4 py-6">
                          <div className="bg-white p-4 rounded-lg">
                            <QRCodeSVG 
                              value={`${window.location.origin}/mobile-app/${mobileAppAccessToken}`}
                              size={200}
                              level="H"
                              includeMargin
                            />
                          </div>
                          <p className="text-sm text-muted-foreground text-center">
                            {mobileAppName || "Mobile Tour"}
                          </p>
                          <div className="text-xs text-muted-foreground bg-muted px-3 py-2 rounded">
                            {window.location.origin}/mobile-app/{mobileAppAccessToken}
                          </div>
                        </div>
                        <DialogFooter>
                          <Button variant="outline" onClick={() => setShowQrCodeDialog(false)}>
                            Close
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>

                    {/* Mobile Preview Dialog */}
                    <Dialog open={showMobilePreviewDialog} onOpenChange={setShowMobilePreviewDialog}>
                      <DialogContent className="max-w-lg">
                        <DialogHeader>
                          <DialogTitle>Mobile App Preview</DialogTitle>
                          <DialogDescription>
                            Swipe through slides with audio narration
                          </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4">
                          {mobileAppSlides[mobilePreviewIndex] && (
                            <div className="relative aspect-[9/16] max-h-[400px] rounded-lg overflow-hidden bg-black mx-auto">
                              <img
                                src={mobileAppSlides[mobilePreviewIndex].fileUrl}
                                alt={mobileAppSlides[mobilePreviewIndex].fileName}
                                className="w-full h-full object-contain"
                              />
                              {mobileAppSlides[mobilePreviewIndex].narrativeText && (
                                <div className="absolute bottom-0 left-0 right-0 bg-black/70 p-3">
                                  <p className="text-white text-sm">
                                    {mobileAppSlides[mobilePreviewIndex].narrativeText}
                                  </p>
                                </div>
                              )}
                              {mobileAppSlides[mobilePreviewIndex].audioUrl && (
                                <div className="absolute top-3 right-3">
                                  <Badge className="bg-green-500">
                                    <Volume2 className="w-3 h-3 mr-1" />
                                    Audio
                                  </Badge>
                                </div>
                              )}
                            </div>
                          )}
                          
                          {/* Audio Player */}
                          {mobileAppSlides[mobilePreviewIndex]?.audioUrl && (
                            <audio
                              controls
                              src={mobileAppSlides[mobilePreviewIndex].audioUrl}
                              className="w-full"
                              data-testid="audio-mobile-preview"
                            />
                          )}

                          {/* Navigation */}
                          <div className="flex items-center justify-between">
                            <Button
                              variant="outline"
                              onClick={() => setMobilePreviewIndex(Math.max(0, mobilePreviewIndex - 1))}
                              disabled={mobilePreviewIndex === 0}
                            >
                              <ChevronLeft className="w-4 h-4 mr-1" />
                              Previous
                            </Button>
                            <span className="text-sm text-muted-foreground">
                              {mobilePreviewIndex + 1} of {mobileAppSlides.length}
                            </span>
                            <Button
                              variant="outline"
                              onClick={() => setMobilePreviewIndex(Math.min(mobileAppSlides.length - 1, mobilePreviewIndex + 1))}
                              disabled={mobilePreviewIndex === mobileAppSlides.length - 1}
                            >
                              Next
                              <ChevronRight className="w-4 h-4 ml-1" />
                            </Button>
                          </div>
                        </div>
                      </DialogContent>
                    </Dialog>
                  </TabsContent>

                  <TabsContent value="collection">
                    {!showCollectionBuilder ? (
                      <div className="space-y-6">
                        {/* Collection List */}
                        <div className="flex items-center justify-between">
                          <h3 className="font-medium">Your Collections</h3>
                          <Button 
                            onClick={() => {
                              setSelectedCollectionId(null);
                              setCollectionName("New Collection");
                              setCollectionDescription("");
                              setCollectionGridLayout("3x3");
                              setSubCollections([]);
                              setCollectionImages([]);
                              setShowCollectionBuilder(true);
                            }}
                            data-testid="button-create-collection"
                          >
                            <Plus className="w-4 h-4 mr-2" />
                            Create Collection
                          </Button>
                        </div>
                        
                        {collections && collections.length > 0 ? (
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {collections.map((collection) => (
                              <Card key={collection.id} className="hover-elevate cursor-pointer" data-testid={`card-collection-${collection.id}`}>
                                <CardHeader className="pb-2">
                                  <div className="flex items-start justify-between">
                                    <div>
                                      <CardTitle className="text-lg">{collection.name}</CardTitle>
                                      <p className="text-sm text-muted-foreground mt-1">
                                        {collection.description || "No description"}
                                      </p>
                                    </div>
                                    <Badge variant={collection.status === 'published' ? 'default' : 'secondary'}>
                                      {collection.status}
                                    </Badge>
                                  </div>
                                </CardHeader>
                                <CardContent>
                                  <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4">
                                    <Grid3X3 className="w-4 h-4" />
                                    <span>{collection.defaultGridLayout} grid</span>
                                  </div>
                                  <div className="flex gap-2">
                                    <Button 
                                      variant="outline" 
                                      size="sm" 
                                      className="flex-1"
                                      onClick={async () => {
                                        // Load collection data
                                        const res = await fetch(`/api/collections/${collection.id}`, { credentials: 'include' });
                                        if (res.ok) {
                                          const data = await res.json();
                                          setSelectedCollectionId(collection.id);
                                          setCollectionName(data.name);
                                          setCollectionDescription(data.description || "");
                                          setCollectionGridLayout(data.defaultGridLayout || "3x3");
                                          setCollectionAccessToken(data.accessToken);
                                          setSubCollections(data.subCollections || []);
                                          setCollectionImages(data.images || []);
                                          setShowCollectionBuilder(true);
                                        }
                                      }}
                                      data-testid={`button-edit-collection-${collection.id}`}
                                    >
                                      <Edit className="w-4 h-4 mr-1" />
                                      Edit
                                    </Button>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => {
                                        setCollectionAccessToken(collection.accessToken);
                                        setShowCollectionPreviewDialog(true);
                                      }}
                                      data-testid={`button-preview-collection-${collection.id}`}
                                    >
                                      <ExternalLink className="w-4 h-4" />
                                    </Button>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={async () => {
                                        if (confirm("Delete this collection?")) {
                                          await fetch(`/api/collections/${collection.id}`, {
                                            method: 'DELETE',
                                            credentials: 'include'
                                          });
                                          refetchCollections();
                                          toast({ title: "Collection deleted" });
                                        }
                                      }}
                                      data-testid={`button-delete-collection-${collection.id}`}
                                    >
                                      <Trash2 className="w-4 h-4 text-destructive" />
                                    </Button>
                                  </div>
                                </CardContent>
                              </Card>
                            ))}
                          </div>
                        ) : (
                          <div className="text-center py-12 border rounded-lg">
                            <Grid3X3 className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                            <h3 className="font-medium mb-2">No Collections Yet</h3>
                            <p className="text-sm text-muted-foreground mb-4">
                              Create curated collections with sub-collections and metadata filtering.
                            </p>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-6">
                        {/* Collection Builder Header */}
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <Button 
                              variant="ghost" 
                              size="icon"
                              onClick={() => setShowCollectionBuilder(false)}
                              data-testid="button-back-to-collections"
                            >
                              <ChevronLeft className="w-5 h-5" />
                            </Button>
                            <div>
                              <Input
                                value={collectionName}
                                onChange={(e) => setCollectionName(e.target.value)}
                                className="text-xl font-semibold border-none p-0 h-auto focus-visible:ring-0"
                                placeholder="Collection Name"
                                data-testid="input-collection-name"
                              />
                              <Input
                                value={collectionDescription}
                                onChange={(e) => setCollectionDescription(e.target.value)}
                                className="text-sm text-muted-foreground border-none p-0 h-auto focus-visible:ring-0 mt-1"
                                placeholder="Add a description..."
                                data-testid="input-collection-description"
                              />
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Select value={collectionGridLayout} onValueChange={setCollectionGridLayout}>
                              <SelectTrigger className="w-32" data-testid="select-grid-layout">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="1">1 Image</SelectItem>
                                <SelectItem value="2x2">2x2 Grid</SelectItem>
                                <SelectItem value="3x3">3x3 Grid</SelectItem>
                                <SelectItem value="4x4">4x4 Grid</SelectItem>
                                <SelectItem value="5x5">5x5 Grid</SelectItem>
                              </SelectContent>
                            </Select>
                            <Button
                              onClick={async () => {
                                try {
                                  if (selectedCollectionId) {
                                    // Update existing collection
                                    await fetch(`/api/collections/${selectedCollectionId}`, {
                                      method: 'PATCH',
                                      headers: { 'Content-Type': 'application/json' },
                                      credentials: 'include',
                                      body: JSON.stringify({
                                        name: collectionName,
                                        description: collectionDescription,
                                        defaultGridLayout: collectionGridLayout
                                      })
                                    });
                                    toast({ title: "Collection saved" });
                                  } else {
                                    // Create new collection
                                    const res = await fetch(`/api/projects/${projectId}/collections`, {
                                      method: 'POST',
                                      headers: { 'Content-Type': 'application/json' },
                                      credentials: 'include',
                                      body: JSON.stringify({
                                        name: collectionName,
                                        description: collectionDescription,
                                        defaultGridLayout: collectionGridLayout
                                      })
                                    });
                                    if (res.ok) {
                                      const newCollection = await res.json();
                                      setSelectedCollectionId(newCollection.id);
                                      setCollectionAccessToken(newCollection.accessToken);
                                      toast({ title: "Collection created" });
                                    }
                                  }
                                  refetchCollections();
                                } catch (error) {
                                  toast({ title: "Error saving collection", variant: "destructive" });
                                }
                              }}
                              data-testid="button-save-collection"
                            >
                              <Save className="w-4 h-4 mr-2" />
                              Save Collection
                            </Button>
                          </div>
                        </div>

                        {/* Sub-Collections Section */}
                        <Card>
                          <CardHeader>
                            <CardTitle className="text-base">Sub-Collections</CardTitle>
                            <p className="text-sm text-muted-foreground">
                              Create sub-collections to organize your content. Each sub-collection has a "Collection Area" identifier.
                            </p>
                          </CardHeader>
                          <CardContent>
                            <div className="flex gap-2 mb-4">
                              <Input
                                value={newSubCollectionName}
                                onChange={(e) => setNewSubCollectionName(e.target.value)}
                                placeholder="Sub-collection name (e.g., Impressionists)"
                                data-testid="input-new-subcollection"
                              />
                              <Button
                                onClick={async () => {
                                  if (!newSubCollectionName.trim()) return;
                                  if (!selectedCollectionId) {
                                    toast({ title: "Save the collection first", variant: "destructive" });
                                    return;
                                  }
                                  try {
                                    const res = await fetch(`/api/collections/${selectedCollectionId}/sub-collections`, {
                                      method: 'POST',
                                      headers: { 'Content-Type': 'application/json' },
                                      credentials: 'include',
                                      body: JSON.stringify({
                                        name: newSubCollectionName,
                                        collectionArea: newSubCollectionName,
                                        sortOrder: subCollections.length
                                      })
                                    });
                                    if (res.ok) {
                                      const newSub = await res.json();
                                      setSubCollections([...subCollections, newSub]);
                                      setNewSubCollectionName("");
                                      toast({ title: "Sub-collection created" });
                                    }
                                  } catch (error) {
                                    toast({ title: "Error creating sub-collection", variant: "destructive" });
                                  }
                                }}
                                data-testid="button-add-subcollection"
                              >
                                <Plus className="w-4 h-4 mr-1" />
                                Add
                              </Button>
                            </div>
                            
                            {subCollections.length > 0 ? (
                              <div className="space-y-2">
                                {subCollections.map((sub, index) => (
                                  <div 
                                    key={sub.id || index} 
                                    className={`flex items-center justify-between p-3 border rounded-lg ${selectedSubCollectionId === sub.id ? 'border-primary bg-primary/5' : ''}`}
                                    data-testid={`subcollection-item-${sub.id || index}`}
                                  >
                                    <div 
                                      className="flex items-center gap-3 flex-1 cursor-pointer"
                                      onClick={() => setSelectedSubCollectionId(sub.id || null)}
                                    >
                                      <FolderOpen className="w-4 h-4 text-muted-foreground" />
                                      <div>
                                        <p className="font-medium">{sub.name}</p>
                                        <p className="text-xs text-muted-foreground">
                                          Collection Area: {sub.collectionArea}
                                        </p>
                                      </div>
                                    </div>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      onClick={async () => {
                                        if (sub.id) {
                                          await fetch(`/api/sub-collections/${sub.id}`, {
                                            method: 'DELETE',
                                            credentials: 'include'
                                          });
                                          setSubCollections(subCollections.filter(s => s.id !== sub.id));
                                          toast({ title: "Sub-collection deleted" });
                                        }
                                      }}
                                    >
                                      <Trash2 className="w-4 h-4 text-destructive" />
                                    </Button>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className="text-sm text-muted-foreground text-center py-4">
                                No sub-collections yet. Add one above.
                              </p>
                            )}
                          </CardContent>
                        </Card>

                        {/* Images Section */}
                        <Card>
                          <CardHeader>
                            <div className="flex items-center justify-between">
                              <div>
                                <CardTitle className="text-base">Collection Images</CardTitle>
                                <p className="text-sm text-muted-foreground">
                                  Upload images with Dublin Core metadata. The "Collection Area" field links images to sub-collections.
                                </p>
                              </div>
                              <Button
                                onClick={() => setShowCollectionUploadDialog(true)}
                                disabled={!selectedCollectionId}
                                data-testid="button-upload-collection-images"
                              >
                                <Upload className="w-4 h-4 mr-2" />
                                Upload Images
                              </Button>
                            </div>
                          </CardHeader>
                          <CardContent>
                            {collectionImages.length > 0 ? (
                              <div className={`grid gap-4 ${
                                collectionGridLayout === '1' ? 'grid-cols-1' :
                                collectionGridLayout === '2x2' ? 'grid-cols-2' :
                                collectionGridLayout === '3x3' ? 'grid-cols-3' :
                                collectionGridLayout === '4x4' ? 'grid-cols-4' :
                                'grid-cols-5'
                              }`}>
                                {collectionImages.map((img, index) => (
                                  <div 
                                    key={img.id || index} 
                                    className="relative aspect-square rounded-lg overflow-hidden border group"
                                    data-testid={`collection-image-${img.id || index}`}
                                  >
                                    <img
                                      src={img.fileUrl}
                                      alt={img.fileName}
                                      className="w-full h-full object-cover"
                                    />
                                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                      <div className="text-white text-center p-2">
                                        <p className="text-sm font-medium truncate">{img.dublinCore?.title || img.fileName}</p>
                                        {img.dublinCore?.collectionArea && (
                                          <Badge variant="secondary" className="mt-1 text-xs">
                                            {img.dublinCore.collectionArea}
                                          </Badge>
                                        )}
                                      </div>
                                    </div>
                                    <Button
                                      variant="destructive"
                                      size="icon"
                                      className="absolute top-2 right-2 w-6 h-6 opacity-0 group-hover:opacity-100"
                                      onClick={async () => {
                                        if (img.id) {
                                          await fetch(`/api/collection-images/${img.id}`, {
                                            method: 'DELETE',
                                            credentials: 'include'
                                          });
                                          setCollectionImages(collectionImages.filter(i => i.id !== img.id));
                                          toast({ title: "Image removed" });
                                        }
                                      }}
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </Button>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <div className="text-center py-8 border-2 border-dashed rounded-lg">
                                <Image className="w-10 h-10 mx-auto mb-2 text-muted-foreground opacity-50" />
                                <p className="text-sm text-muted-foreground">
                                  No images yet. Upload images to build your collection.
                                </p>
                              </div>
                            )}
                          </CardContent>
                        </Card>

                        {/* Public Link */}
                        {collectionAccessToken && (
                          <Card>
                            <CardHeader>
                              <CardTitle className="text-base">Public Access</CardTitle>
                            </CardHeader>
                            <CardContent>
                              <div className="flex gap-2">
                                <Input
                                  value={`${window.location.origin}/collection/${collectionAccessToken}`}
                                  readOnly
                                  className="flex-1"
                                  data-testid="input-collection-public-url"
                                />
                                <Button
                                  variant="outline"
                                  onClick={() => {
                                    navigator.clipboard.writeText(`${window.location.origin}/collection/${collectionAccessToken}`);
                                    toast({ title: "Link copied!" });
                                  }}
                                >
                                  <Copy className="w-4 h-4" />
                                </Button>
                                <Button
                                  variant="outline"
                                  onClick={() => window.open(`/collection/${collectionAccessToken}`, '_blank')}
                                >
                                  <ExternalLink className="w-4 h-4" />
                                </Button>
                              </div>
                            </CardContent>
                          </Card>
                        )}
                      </div>
                    )}
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Description Edit Dialog */}
      <Dialog open={!!editingDescriptionId} onOpenChange={(open) => !open && setEditingDescriptionId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Slide Description</DialogTitle>
            <DialogDescription>
              Add a caption or description for this slide. This will be displayed as an overlay on the slideshow.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Textarea
              value={descriptionText}
              onChange={(e) => setDescriptionText(e.target.value)}
              placeholder="Enter a description for this slide..."
              rows={4}
              data-testid="input-slide-description"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingDescriptionId(null)}>
              Cancel
            </Button>
            <Button onClick={saveDescription} data-testid="button-save-description">
              Save Description
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Slideshow Preview Dialog - Side-by-side Layout */}
      <Dialog open={showPreviewDialog} onOpenChange={setShowPreviewDialog}>
        <DialogContent className="max-w-5xl p-4 overflow-hidden">
          <div className="flex gap-6 h-[550px]">
            {/* Left Side - Image with Search Below */}
            <div className="flex-1 flex flex-col">
              {/* Main Image Area */}
              <div className="flex-1 rounded-lg overflow-hidden bg-gray-200 dark:bg-gray-800 relative">
                {slideshowItems.length > 0 ? (
                  <>
                    <img
                      src={slideshowItems[previewIndex]?.fileUrl}
                      alt={slideshowItems[previewIndex]?.fileName}
                      className="w-full h-full object-cover"
                      data-testid="preview-img-slide"
                    />
                    {/* Text caption overlay at bottom */}
                    {slideshowItems[previewIndex]?.description && (
                      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 via-black/60 to-transparent p-4 pt-8">
                        <p className="text-white text-base leading-relaxed">
                          {slideshowItems[previewIndex].description}
                        </p>
                      </div>
                    )}
                    {/* Navigation arrows */}
                    {slideshowItems.length > 1 && (
                      <>
                        <button
                          onClick={() => setPreviewIndex(prev => prev > 0 ? prev - 1 : slideshowItems.length - 1)}
                          className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/40 flex items-center justify-center text-white hover:bg-black/60"
                          data-testid="preview-button-prev"
                        >
                          <ChevronLeft className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => setPreviewIndex(prev => prev < slideshowItems.length - 1 ? prev + 1 : 0)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/40 flex items-center justify-center text-white hover:bg-black/60"
                          data-testid="preview-button-next"
                        >
                          <ChevronRight className="w-5 h-5" />
                        </button>
                      </>
                    )}
                    {/* Slide counter */}
                    <div className="absolute top-3 right-3 bg-black/50 px-2 py-1 rounded-full">
                      <span className="text-xs text-white">{previewIndex + 1} / {slideshowItems.length}</span>
                    </div>
                  </>
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Image className="w-16 h-16 text-gray-400" />
                  </div>
                )}
              </div>
              
              {/* Search Field Below Image */}
              <div className="mt-4 flex gap-2">
                <Input
                  placeholder={`Search ${project?.name?.toLowerCase() || 'exhibition'}...`}
                  className="flex-1 h-10 text-sm"
                  disabled
                  data-testid="preview-input-search"
                />
                <Button
                  variant="outline"
                  size="icon"
                  className="h-10 w-10 shrink-0"
                  onClick={() => setShowZoomDialog(true)}
                  disabled={slideshowItems.length === 0}
                  data-testid="preview-button-zoom"
                >
                  <ZoomIn className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Right Side - Avatar (if embedded) + Questions */}
            <div className="w-72 flex flex-col">
              {/* Avatar Section - Only shown if embedAvatar is true */}
              {embedAvatar && (
                <div className="shrink-0 mb-4">
                  <div className="aspect-[3/4] rounded-lg bg-gray-200 dark:bg-gray-800 flex items-center justify-center border-2 border-dashed border-gray-300 dark:border-gray-600">
                    <div className="text-center text-gray-400">
                      <User className="w-10 h-10 mx-auto mb-2" />
                      <span className="text-xs">Avatar placeholder</span>
                    </div>
                  </div>
                </div>
              )}
              
              {/* Questions Section - Takes full height when no avatar, or remaining space with avatar */}
              <div className={`flex-1 flex flex-col min-h-0 ${!embedAvatar ? '' : ''}`}>
                <div className="flex items-center mb-2">
                  <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Things Our Visitors Ask Us</span>
                </div>
                <div className="flex-1 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 overflow-hidden">
                  <ScrollArea className="h-full p-3">
                    <div className="space-y-2">
                      {/* Sample questions */}
                      {[
                        "What inspired this exhibition?",
                        "Tell me about the artist's technique",
                        "When was this piece created?",
                        "What materials were used?",
                        "How does this relate to the period?",
                        "Who commissioned this work?",
                        "What is the historical significance?"
                      ].map((q, idx) => (
                        <button
                          key={idx}
                          className="w-full text-left px-3 py-2 rounded-md text-sm transition-colors bg-white dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-gray-600"
                          data-testid={`preview-question-${idx}`}
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </ScrollArea>
                </div>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Zoom Dialog - Full size current image only */}
      <Dialog open={showZoomDialog} onOpenChange={setShowZoomDialog}>
        <DialogContent className="max-w-5xl max-h-[90vh] p-4">
          <div className="flex items-center justify-center">
            {slideshowItems.length > 0 && slideshowItems[previewIndex] && (
              <img
                src={slideshowItems[previewIndex].fileUrl}
                alt={slideshowItems[previewIndex].fileName}
                className="max-w-full max-h-[80vh] object-contain rounded-lg"
                data-testid="zoom-img-slide"
              />
            )}
          </div>
          {slideshowItems[previewIndex]?.description && (
            <p className="text-center text-sm text-muted-foreground mt-4">
              {slideshowItems[previewIndex].description}
            </p>
          )}
        </DialogContent>
      </Dialog>

      {/* Collection Bulk Upload Dialog */}
      <Dialog open={showCollectionUploadDialog} onOpenChange={setShowCollectionUploadDialog}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-auto">
          <DialogHeader>
            <DialogTitle>Upload Collection Images</DialogTitle>
            <DialogDescription>
              Upload images with Dublin Core metadata. The "Collection Area" field links images to sub-collections.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-6">
            {/* File Selection */}
            <div className="border-2 border-dashed rounded-lg p-8 text-center">
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => {
                  const files = Array.from(e.target.files || []);
                  const newFiles = files.map(file => ({
                    file,
                    preview: URL.createObjectURL(file),
                    metadata: {
                      collectionArea: "",
                      title: file.name.replace(/\.[^/.]+$/, ""),
                      creator: "",
                      subject: "",
                      description: "",
                      publisher: "",
                      contributor: "",
                      date: "",
                      type: "",
                      format: file.type,
                      identifier: "",
                      source: "",
                      language: "",
                      relation: "",
                      coverage: "",
                      rights: ""
                    }
                  }));
                  setBulkCollectionFiles([...bulkCollectionFiles, ...newFiles]);
                }}
                className="hidden"
                id="collection-file-input"
                data-testid="input-collection-files"
              />
              <label htmlFor="collection-file-input" className="cursor-pointer">
                <Upload className="w-10 h-10 mx-auto mb-2 text-muted-foreground" />
                <p className="text-muted-foreground">Click to select images or drag and drop</p>
                <p className="text-xs text-muted-foreground mt-1">Supports JPG, PNG, WebP</p>
              </label>
            </div>

            {/* File List with Thumbnails */}
            {bulkCollectionFiles.length > 0 && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium">{bulkCollectionFiles.length} images selected</h4>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => setBulkCollectionFiles([])}
                  >
                    Clear All
                  </Button>
                </div>
                
                <div className="grid grid-cols-4 gap-2">
                  {bulkCollectionFiles.map((item, index) => (
                    <div 
                      key={index}
                      className={`relative aspect-square rounded-lg overflow-hidden border-2 cursor-pointer ${
                        selectedCollectionFileIndex === index ? 'border-primary' : 'border-transparent'
                      }`}
                      onClick={() => setSelectedCollectionFileIndex(index)}
                      data-testid={`collection-upload-thumbnail-${index}`}
                    >
                      <img
                        src={item.preview}
                        alt={item.file.name}
                        className="w-full h-full object-cover"
                      />
                      <Button
                        variant="destructive"
                        size="icon"
                        className="absolute top-1 right-1 w-5 h-5"
                        onClick={(e) => {
                          e.stopPropagation();
                          const newFiles = [...bulkCollectionFiles];
                          URL.revokeObjectURL(newFiles[index].preview);
                          newFiles.splice(index, 1);
                          setBulkCollectionFiles(newFiles);
                          if (selectedCollectionFileIndex === index) {
                            setSelectedCollectionFileIndex(null);
                          }
                        }}
                      >
                        <X className="w-3 h-3" />
                      </Button>
                    </div>
                  ))}
                </div>

                {/* Metadata Editor for Selected Image */}
                {selectedCollectionFileIndex !== null && bulkCollectionFiles[selectedCollectionFileIndex] && (
                  <div className="border rounded-lg p-4 space-y-4">
                    <h4 className="font-medium">Dublin Core Metadata: {bulkCollectionFiles[selectedCollectionFileIndex].file.name}</h4>
                    
                    <div className="grid grid-cols-2 gap-4 max-h-60 overflow-y-auto">
                      {/* Collection Area - First/Most Important */}
                      <div className="col-span-2">
                        <Label className="text-sm font-medium">Collection Area *</Label>
                        <Select
                          value={bulkCollectionFiles[selectedCollectionFileIndex].metadata.collectionArea}
                          onValueChange={(value) => {
                            const newFiles = [...bulkCollectionFiles];
                            newFiles[selectedCollectionFileIndex].metadata.collectionArea = value;
                            setBulkCollectionFiles(newFiles);
                          }}
                        >
                          <SelectTrigger data-testid="select-collection-area">
                            <SelectValue placeholder="Select sub-collection" />
                          </SelectTrigger>
                          <SelectContent>
                            {subCollections.map((sub) => (
                              <SelectItem key={sub.id || sub.name} value={sub.collectionArea}>
                                {sub.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      
                      {/* Title */}
                      <div>
                        <Label className="text-sm">Title</Label>
                        <Input
                          value={bulkCollectionFiles[selectedCollectionFileIndex].metadata.title}
                          onChange={(e) => {
                            const newFiles = [...bulkCollectionFiles];
                            newFiles[selectedCollectionFileIndex].metadata.title = e.target.value;
                            setBulkCollectionFiles(newFiles);
                          }}
                          placeholder="Work title"
                          data-testid="input-dc-title"
                        />
                      </div>
                      
                      {/* Creator */}
                      <div>
                        <Label className="text-sm">Creator</Label>
                        <Input
                          value={bulkCollectionFiles[selectedCollectionFileIndex].metadata.creator}
                          onChange={(e) => {
                            const newFiles = [...bulkCollectionFiles];
                            newFiles[selectedCollectionFileIndex].metadata.creator = e.target.value;
                            setBulkCollectionFiles(newFiles);
                          }}
                          placeholder="Artist name"
                          data-testid="input-dc-creator"
                        />
                      </div>
                      
                      {/* Subject */}
                      <div>
                        <Label className="text-sm">Subject</Label>
                        <Input
                          value={bulkCollectionFiles[selectedCollectionFileIndex].metadata.subject}
                          onChange={(e) => {
                            const newFiles = [...bulkCollectionFiles];
                            newFiles[selectedCollectionFileIndex].metadata.subject = e.target.value;
                            setBulkCollectionFiles(newFiles);
                          }}
                          placeholder="Topic/theme"
                          data-testid="input-dc-subject"
                        />
                      </div>
                      
                      {/* Date */}
                      <div>
                        <Label className="text-sm">Date</Label>
                        <Input
                          value={bulkCollectionFiles[selectedCollectionFileIndex].metadata.date}
                          onChange={(e) => {
                            const newFiles = [...bulkCollectionFiles];
                            newFiles[selectedCollectionFileIndex].metadata.date = e.target.value;
                            setBulkCollectionFiles(newFiles);
                          }}
                          placeholder="Creation date"
                          data-testid="input-dc-date"
                        />
                      </div>
                      
                      {/* Description */}
                      <div className="col-span-2">
                        <Label className="text-sm">Description</Label>
                        <Textarea
                          value={bulkCollectionFiles[selectedCollectionFileIndex].metadata.description}
                          onChange={(e) => {
                            const newFiles = [...bulkCollectionFiles];
                            newFiles[selectedCollectionFileIndex].metadata.description = e.target.value;
                            setBulkCollectionFiles(newFiles);
                          }}
                          placeholder="Description of the work"
                          rows={2}
                          data-testid="input-dc-description"
                        />
                      </div>
                      
                      {/* Publisher */}
                      <div>
                        <Label className="text-sm">Publisher</Label>
                        <Input
                          value={bulkCollectionFiles[selectedCollectionFileIndex].metadata.publisher}
                          onChange={(e) => {
                            const newFiles = [...bulkCollectionFiles];
                            newFiles[selectedCollectionFileIndex].metadata.publisher = e.target.value;
                            setBulkCollectionFiles(newFiles);
                          }}
                          placeholder="Publisher"
                          data-testid="input-dc-publisher"
                        />
                      </div>
                      
                      {/* Rights */}
                      <div>
                        <Label className="text-sm">Rights</Label>
                        <Input
                          value={bulkCollectionFiles[selectedCollectionFileIndex].metadata.rights}
                          onChange={(e) => {
                            const newFiles = [...bulkCollectionFiles];
                            newFiles[selectedCollectionFileIndex].metadata.rights = e.target.value;
                            setBulkCollectionFiles(newFiles);
                          }}
                          placeholder="Copyright info"
                          data-testid="input-dc-rights"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <DialogFooter className="gap-2">
            <Button 
              variant="outline" 
              onClick={() => {
                bulkCollectionFiles.forEach(f => URL.revokeObjectURL(f.preview));
                setBulkCollectionFiles([]);
                setSelectedCollectionFileIndex(null);
                setShowCollectionUploadDialog(false);
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={async () => {
                if (bulkCollectionFiles.length === 0) return;
                if (!selectedCollectionId) {
                  toast({ title: "Save the collection first", variant: "destructive" });
                  return;
                }
                
                try {
                  let successCount = 0;
                  for (const item of bulkCollectionFiles) {
                    const formData = new FormData();
                    formData.append('files', item.file);
                    formData.append('dublinCore', JSON.stringify(item.metadata));
                    formData.append('sortOrder', String(collectionImages.length + successCount));
                    
                    // Find sub-collection ID from collectionArea
                    const matchingSub = subCollections.find(s => s.collectionArea === item.metadata.collectionArea);
                    if (matchingSub?.id) {
                      formData.append('subCollectionId', String(matchingSub.id));
                    }
                    
                    const res = await fetch(`/api/collections/${selectedCollectionId}/images`, {
                      method: 'POST',
                      credentials: 'include',
                      body: formData
                    });
                    
                    if (res.ok) {
                      const newImages = await res.json();
                      const imageArray = Array.isArray(newImages) ? newImages : [newImages];
                      setCollectionImages(prev => [...prev, ...imageArray]);
                      successCount += imageArray.length;
                    }
                  }
                  
                  bulkCollectionFiles.forEach(f => URL.revokeObjectURL(f.preview));
                  setBulkCollectionFiles([]);
                  setSelectedCollectionFileIndex(null);
                  setShowCollectionUploadDialog(false);
                  toast({ title: "Images uploaded", description: `${bulkCollectionFiles.length} images added to collection` });
                } catch (error) {
                  toast({ title: "Upload error", variant: "destructive" });
                }
              }}
              disabled={bulkCollectionFiles.length === 0}
              data-testid="button-upload-collection-confirm"
            >
              <Upload className="w-4 h-4 mr-2" />
              Upload {bulkCollectionFiles.length} Images
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </BrandedLayout>
  );
}
