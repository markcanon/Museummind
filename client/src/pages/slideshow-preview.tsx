import { useState, useMemo, useEffect, useRef } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { useHeygenStreaming } from "@/hooks/useHeygenStreaming";
import { 
  Send, 
  Loader2,
  Play,
  ArrowLeft,
  ZoomIn,
  ZoomOut,
  HelpCircle,
  User,
  Video,
  Wifi,
  WifiOff,
  RefreshCw
} from "lucide-react";
import type { Project, ContentModule, GeneratedQuestion } from "@shared/schema";

interface ConversationEntry {
  id: string;
  question: string;
  answer: string;
  followUps: string[];
  timestamp: string;
  isVideoGenerated?: boolean;
}

type SophisticationLevel = 'casual_visitor' | 'informed_viewer' | 'scholar';

// Sophistication mix ratios - how many questions to show from each level
// Goal: gradually move visitors up the knowledge ladder (scaled for 10 questions)
const SOPHISTICATION_MIX: Record<SophisticationLevel, { casual_visitor: number; informed_viewer: number; scholar: number }> = {
  casual_visitor: { casual_visitor: 7, informed_viewer: 3, scholar: 0 },
  informed_viewer: { casual_visitor: 2, informed_viewer: 5, scholar: 3 },
  scholar: { casual_visitor: 0, informed_viewer: 2, scholar: 8 },
};

export default function SlideshowPreview() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const projectId = id ? parseInt(id) : undefined;
  const [searchQuery, setSearchQuery] = useState("");
  const [conversationThread, setConversationThread] = useState<ConversationEntry[]>([]);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [sophisticationLevel, setSophisticationLevel] = useState<SophisticationLevel>('casual_visitor');
  const [questionsAsked, setQuestionsAsked] = useState<Set<number>>(new Set());
  const scrollRef = useRef<HTMLDivElement>(null);
  
  // Avatar video state (for pre-generated videos fallback)
  const [currentAvatarVideo, setCurrentAvatarVideo] = useState<string | null>(null);
  const [isLoadingResponse, setIsLoadingResponse] = useState(false);
  const fallbackVideoRef = useRef<HTMLVideoElement>(null);

  const handleZoomIn = () => setZoomLevel(prev => Math.min(prev + 0.25, 2));
  const handleZoomOut = () => setZoomLevel(prev => Math.max(prev - 0.25, 0.5));

  const { data: project, isLoading: projectLoading } = useQuery<Project>({
    queryKey: ["/api/projects", projectId],
    queryFn: async () => {
      const res = await fetch(`/api/projects/${projectId}`);
      if (!res.ok) throw new Error("Project not found");
      return res.json();
    },
    enabled: !!projectId,
  });

  const { data: modules = [], isLoading: modulesLoading } = useQuery<ContentModule[]>({
    queryKey: ["/api/projects", projectId, "content-modules"],
    queryFn: async () => {
      const res = await fetch(`/api/projects/${projectId}/content-modules`);
      if (!res.ok) throw new Error("Failed to load modules");
      return res.json();
    },
    enabled: !!projectId,
  });

  const { data: questions = [] } = useQuery<GeneratedQuestion[]>({
    queryKey: ["/api/projects", projectId, "questions"],
    queryFn: async () => {
      const res = await fetch(`/api/projects/${projectId}/questions`);
      if (!res.ok) throw new Error("Failed to load questions");
      return res.json();
    },
    enabled: !!projectId,
  });

  // Fetch pre-generated avatar videos for this project
  interface AvatarVideoData {
    id: number;
    generatedQuestionId: number | null;
    mediaUrl: string | null;
    status: string;
  }
  const { data: avatarVideos = [] } = useQuery<AvatarVideoData[]>({
    queryKey: ["/api/projects", projectId, "avatar-videos"],
    queryFn: async () => {
      const res = await fetch(`/api/projects/${projectId}/avatar-videos`, { credentials: 'include' });
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!projectId,
  });

  // Fetch default avatar for this museum to show in the placeholder
  interface AvatarData {
    id: number;
    name: string;
    sourceUrl: string | null;
    status: string;
    isDefault: boolean;
  }
  const { data: defaultAvatar } = useQuery<AvatarData | null>({
    queryKey: ["/api/avatars/default"],
    queryFn: async () => {
      const res = await fetch(`/api/avatars`, { credentials: 'include' });
      if (!res.ok) return null;
      const avatars: AvatarData[] = await res.json();
      return avatars.find(a => a.isDefault && a.status === 'ready') || avatars.find(a => a.status === 'ready') || null;
    },
    enabled: !!projectId,
  });

  // Create a map of question ID to avatar video URL for quick lookup
  const questionVideoMap = useMemo(() => {
    const map = new Map<number, string>();
    avatarVideos.forEach(video => {
      if (video.generatedQuestionId && video.mediaUrl && video.status === 'ready') {
        map.set(video.generatedQuestionId, video.mediaUrl);
      }
    });
    return map;
  }, [avatarVideos]);

  // HeyGen streaming hook for real-time avatar responses
  const {
    videoRef: streamingVideoRef,
    isConnected: isStreamingConnected,
    isConnecting: isStreamingConnecting,
    isSpeaking: isStreamingSpeaking,
    error: streamingError,
    speak: streamingSpeak,
    interrupt: streamingInterrupt,
    reconnect: streamingReconnect,
  } = useHeygenStreaming({
    avatarId: defaultAvatar?.id,
    projectId,
    onError: (error) => {
      toast({
        title: "Streaming Error",
        description: error,
        variant: "destructive",
      });
    },
  });

  // Use streaming if connected, otherwise fall back to pre-generated videos
  const useStreaming = Boolean(isStreamingConnected && defaultAvatar?.id);

  const sortedModules = useMemo(() => {
    return [...modules].sort((a, b) => a.order - b.order);
  }, [modules]);

  const currentModule = sortedModules[0];
  
  // Parse branding settings from project
  const branding = useMemo(() => {
    const defaults = {
      primaryColor: "#1a1a3e",
      buttonColor: "#1a1a3e",
      slideBackgroundColor: "#1f2937",
      infoPanelBackgroundColor: "#ffffff",
      textColor: "#000000",
      accentColor: "#1a1a3e",
      logoUrl: "",
    };
    
    if (!project) return defaults;
    
    // Try to parse colorTheme first
    if (project.colorTheme) {
      try {
        const colorTheme = typeof project.colorTheme === 'string' 
          ? JSON.parse(project.colorTheme) 
          : project.colorTheme;
        
        return {
          primaryColor: colorTheme.accentColor || project.primaryColor || defaults.primaryColor,
          buttonColor: colorTheme.buttonColor || project.brandingColor || defaults.buttonColor,
          slideBackgroundColor: colorTheme.slideBackgroundColor || defaults.slideBackgroundColor,
          infoPanelBackgroundColor: colorTheme.infoPanelBackgroundColor || defaults.infoPanelBackgroundColor,
          textColor: colorTheme.textColor || defaults.textColor,
          accentColor: colorTheme.accentColor || defaults.accentColor,
          logoUrl: project.brandingLogoUrl || colorTheme.logoUrl || defaults.logoUrl,
        };
      } catch (e) {
        console.error("Failed to parse colorTheme:", e);
      }
    }
    
    // Fallback to individual fields
    return {
      ...defaults,
      primaryColor: project.primaryColor || defaults.primaryColor,
      buttonColor: project.brandingColor || defaults.buttonColor,
      logoUrl: project.brandingLogoUrl || defaults.logoUrl,
    };
  }, [project]);
  
  const primaryColor = branding.primaryColor;

  // Create a mixed set of suggested questions based on current sophistication level
  const suggestedQuestions = useMemo(() => {
    if (!questions.length) return [];
    
    const mix = SOPHISTICATION_MIX[sophisticationLevel];
    // Filter to approved questions that haven't been asked yet
    const available = questions.filter(q => !questionsAsked.has(q.id) && q.isApproved);
    
    // Group by target audience (sophistication level)
    const byLevel: Record<string, GeneratedQuestion[]> = {
      casual_visitor: available.filter(q => q.targetAudience === 'casual_visitor'),
      informed_viewer: available.filter(q => q.targetAudience === 'informed_viewer'),
      scholar: available.filter(q => q.targetAudience === 'scholar'),
    };
    
    // Select questions according to mix ratios
    const selected: GeneratedQuestion[] = [];
    
    const selectFromLevel = (level: string, count: number) => {
      const levelQuestions = byLevel[level] || [];
      const shuffled = [...levelQuestions].sort(() => Math.random() - 0.5);
      return shuffled.slice(0, count);
    };
    
    selected.push(...selectFromLevel('casual_visitor', mix.casual_visitor));
    selected.push(...selectFromLevel('informed_viewer', mix.informed_viewer));
    selected.push(...selectFromLevel('scholar', mix.scholar));
    
    // Shuffle the final selection - show up to 10 questions
    return selected.sort(() => Math.random() - 0.5).slice(0, 10);
  }, [questions, sophisticationLevel, questionsAsked]);

  // Adjust sophistication based on question complexity when user asks
  // This moves visitors up the knowledge ladder based on their selections
  const updateSophistication = (targetAudience: string | null | undefined) => {
    if (!targetAudience) return;
    
    if (targetAudience === 'scholar' && sophisticationLevel !== 'scholar') {
      setSophisticationLevel('scholar');
    } else if (targetAudience === 'informed_viewer' && sophisticationLevel === 'casual_visitor') {
      setSophisticationLevel('informed_viewer');
    }
  };

  const introMessage = useMemo(() => {
    if (project?.name) {
      return `Hi! I'm the AI assistant for ${project.name}. Ask me anything about this ${project.type?.replace(/-/g, ' ') || 'exhibition'}.`;
    }
    return "Hi! I'm the AI assistant. Ask me anything about this exhibition.";
  }, [project]);

  useEffect(() => {
    if (project && conversationThread.length === 0) {
      setConversationThread([{
        id: 'intro',
        question: '',
        answer: introMessage,
        followUps: [],
        timestamp: new Date().toISOString(),
        isVideoGenerated: true
      }]);
    }
  }, [project, introMessage]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [conversationThread]);

  const askQuestionMutation = useMutation({
    mutationFn: async ({ question, questionId }: { question: string; questionId?: number }) => {
      const res = await fetch(`/api/projects/${projectId}/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, questionId }),
      });
      if (!res.ok) {
        throw new Error("Failed to get answer");
      }
      return res.json() as Promise<{ answer: string; followUps: string[] }>;
    },
    onSuccess: (data, variables) => {
      const entry: ConversationEntry = {
        id: crypto.randomUUID(),
        question: variables.question,
        answer: data.answer || "I couldn't find a specific answer to that question.",
        followUps: data.followUps || [],
        timestamp: new Date().toISOString(),
        isVideoGenerated: true
      };
      setConversationThread(prev => [...prev, entry]);
    },
  });

  const handleSuggestedQuestionClick = async (q: GeneratedQuestion) => {
    // Mark as asked
    setQuestionsAsked(prev => {
      const newSet = new Set(prev);
      newSet.add(q.id);
      return newSet;
    });
    // Update sophistication based on question's target audience
    updateSophistication(q.targetAudience);
    
    setIsLoadingResponse(true);
    
    // Get the answer - either from the question object or fetch it
    let answerText = q.answer;
    
    if (!answerText) {
      // Fetch the answer from the backend
      try {
        const res = await fetch(`/api/projects/${projectId}/ask`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: 'include',
          body: JSON.stringify({ question: q.question, questionId: q.id }),
        });
        if (res.ok) {
          const data = await res.json();
          answerText = data.answer;
        }
      } catch (err) {
        console.error("Failed to fetch answer:", err);
      }
    }
    
    // Determine the delivery method
    const videoUrl = questionVideoMap.get(q.id);
    const hasPrerecordedVideo = !!videoUrl;
    const willStream = Boolean(useStreaming && answerText?.trim());
    
    // Build the conversation entry - always add one, even if answer is empty
    const conversationEntry = {
      id: crypto.randomUUID(),
      question: q.question,
      answer: answerText || "I couldn't find a specific answer to that question.",
      followUps: [],
      timestamp: new Date().toISOString(),
      isVideoGenerated: willStream || hasPrerecordedVideo
    };
    setConversationThread(prev => [...prev, conversationEntry]);
    
    // If streaming is available and we have an answer, use it for real-time avatar response
    if (willStream) {
      try {
        // Interrupt any current speech first
        await streamingInterrupt();
        // Send the answer to the streaming avatar
        await streamingSpeak(answerText!);
        setIsLoadingResponse(false);
        return;
      } catch (err) {
        console.error("Streaming failed, falling back:", err);
        // Fall through to fallback handling
      }
    }
    
    // Fallback: Check if there's a pre-generated avatar video for this question
    if (hasPrerecordedVideo) {
      // Play the pre-generated video
      setCurrentAvatarVideo(videoUrl);
    }
    
    setIsLoadingResponse(false);
  };

  // Handle custom search submit - for ad-hoc questions
  const handleCustomQuestionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    
    const query = searchQuery;
    setSearchQuery("");
    setIsLoadingResponse(true);
    
    try {
      // Fetch the answer from the backend
      const res = await fetch(`/api/projects/${projectId}/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: 'include',
        body: JSON.stringify({ question: query }),
      });
      
      if (!res.ok) {
        throw new Error("Failed to get answer");
      }
      
      const data = await res.json();
      const answerText = data.answer;
      
      // Add to conversation thread
      setConversationThread(prev => [...prev, {
        id: crypto.randomUUID(),
        question: query,
        answer: answerText || "I couldn't find an answer to that question.",
        followUps: data.followUps || [],
        timestamp: new Date().toISOString(),
        isVideoGenerated: useStreaming
      }]);
      
      // If streaming is available, speak the answer
      if (useStreaming && answerText) {
        try {
          await streamingInterrupt();
          await streamingSpeak(answerText);
        } catch (err) {
          console.error("Streaming failed:", err);
        }
      }
    } catch (err) {
      console.error("Failed to get answer:", err);
      setConversationThread(prev => [...prev, {
        id: crypto.randomUUID(),
        question: query,
        answer: "Sorry, I couldn't process your question. Please try again.",
        followUps: [],
        timestamp: new Date().toISOString(),
        isVideoGenerated: false
      }]);
    } finally {
      setIsLoadingResponse(false);
    }
  };

  if (projectLoading || modulesLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-100">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin mx-auto text-gray-400" />
          <p className="mt-4 text-gray-500">Loading preview...</p>
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-100">
        <div className="text-center">
          <p className="text-gray-500">Project not found</p>
          <Button 
            onClick={() => navigate("/dashboard")} 
            className="mt-4"
            data-testid="button-return"
          >
            Return to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-gray-100 flex flex-col overflow-hidden">
      {/* Back Button - Minimal height */}
      <div className="shrink-0 px-4 py-2 sm:px-6 sm:py-3">
        <Button
          variant="ghost"
          size="sm"
          className="text-gray-600 hover:text-gray-900"
          onClick={() => navigate(`/projects/${projectId}/distribute`)}
          data-testid="button-back"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Distribute
        </Button>
      </div>

      {/* Main Content - Takes remaining height */}
      <div className="flex-1 min-h-0 px-4 pb-4 sm:px-6 sm:pb-6">
        <div className="h-full flex flex-col lg:flex-row gap-4 max-w-6xl mx-auto">
          
          {/* Left Column - Video/Image + Input */}
          <div className="flex-1 flex flex-col min-h-0 lg:max-w-[65%]">
            {/* Video/Image Container - Preserves aspect ratio */}
            <div 
              className="relative flex-1 min-h-0 rounded-2xl overflow-hidden shadow-lg"
              style={{ backgroundColor: branding.slideBackgroundColor }}
              data-testid="slideshow-container"
            >
              {/* Image with correct aspect ratio - 12px padding on edges */}
              {currentModule?.imageUrl ? (
                <div className="absolute inset-3 flex items-center justify-center overflow-hidden">
                  <img
                    src={currentModule.imageUrl}
                    alt={currentModule.imageCaption || "Slideshow"}
                    className="w-full h-full object-contain transition-transform duration-200"
                    style={{ transform: `scale(${zoomLevel})` }}
                    data-testid="img-current-slide"
                  />
                </div>
              ) : (
                <div 
                  className="absolute inset-0 bg-gradient-to-br from-gray-600 to-gray-800"
                />
              )}

              {/* Dark gradient overlay at bottom */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent pointer-events-none" />

              {/* Play Button - Center */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <button
                  className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-white/20 backdrop-blur-sm border-2 border-white/40 flex items-center justify-center hover:bg-white/30 transition-all pointer-events-auto"
                  data-testid="button-play-video"
                >
                  <Play className="h-5 w-5 sm:h-6 sm:w-6 text-white ml-0.5" fill="white" />
                </button>
              </div>

              {/* Zoom Controls - Bottom Right */}
              <div className="absolute bottom-3 right-3 flex items-center gap-1 bg-black/50 backdrop-blur-sm rounded-lg p-1">
                <button
                  onClick={handleZoomOut}
                  disabled={zoomLevel <= 0.5}
                  className="w-7 h-7 flex items-center justify-center rounded text-white/80 hover:text-white hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                  data-testid="button-zoom-out"
                >
                  <ZoomOut className="h-4 w-4" />
                </button>
                <span className="text-white/80 text-xs min-w-[3rem] text-center" data-testid="text-zoom-level">
                  {Math.round(zoomLevel * 100)}%
                </span>
                <button
                  onClick={handleZoomIn}
                  disabled={zoomLevel >= 2}
                  className="w-7 h-7 flex items-center justify-center rounded text-white/80 hover:text-white hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                  data-testid="button-zoom-in"
                >
                  <ZoomIn className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Intro Text Below Image */}
            <div className="shrink-0 mt-3 px-1">
              <p className="text-gray-700 text-sm sm:text-base leading-relaxed" data-testid="text-intro-message">
                "{introMessage}"
              </p>
            </div>

            {/* Input Field Below Text */}
            <div className="shrink-0 mt-3">
              <form onSubmit={handleCustomQuestionSubmit} className="flex gap-2" data-testid="form-ask-question">
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={`Ask about ${project.name?.toLowerCase() || 'this exhibition'}...`}
                  className="flex-1 h-11 sm:h-12 rounded-lg border-gray-200 bg-white text-sm sm:text-base"
                  disabled={askQuestionMutation.isPending}
                  data-testid="input-search-query"
                />
                <Button
                  type="submit"
                  disabled={askQuestionMutation.isPending || isLoadingResponse || !searchQuery.trim()}
                  className="h-11 w-11 sm:h-12 sm:w-12 rounded-lg text-white shrink-0"
                  style={{ backgroundColor: branding.buttonColor }}
                  data-testid="button-search-submit"
                >
                  {askQuestionMutation.isPending ? (
                    <Loader2 className="h-4 w-4 sm:h-5 sm:w-5 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4 sm:h-5 sm:w-5" />
                  )}
                </Button>
              </form>
            </div>
          </div>

          {/* Right Column - Avatar Video + Questions */}
          <div className="w-full lg:w-80 xl:w-96 flex flex-col gap-4 shrink-0 min-h-[200px] lg:min-h-0">
            
            {/* Avatar Video Player - Top of right column */}
            <div 
              className="shrink-0 rounded-2xl shadow-lg overflow-hidden bg-gray-900"
              data-testid="avatar-video-container"
            >
              <div className="aspect-[3/4] relative flex items-center justify-center">
                {/* Priority 1: Streaming video when connected */}
                {isStreamingConnected && (
                  <video
                    ref={streamingVideoRef}
                    className="w-full h-full object-cover"
                    autoPlay
                    playsInline
                    muted={false}
                    data-testid="video-avatar-streaming"
                  />
                )}
                
                {/* Priority 2: Pre-generated video fallback */}
                {!isStreamingConnected && currentAvatarVideo && (
                  <video
                    ref={fallbackVideoRef}
                    src={currentAvatarVideo}
                    className="w-full h-full object-cover"
                    controls={false}
                    autoPlay
                    onEnded={() => setCurrentAvatarVideo(null)}
                    data-testid="video-avatar-fallback"
                  />
                )}
                
                {/* Priority 3: Static avatar image placeholder */}
                {!isStreamingConnected && !currentAvatarVideo && defaultAvatar?.sourceUrl && (
                  <div className="w-full h-full relative">
                    <img
                      src={defaultAvatar.sourceUrl}
                      alt={defaultAvatar.name || "Avatar"}
                      className="w-full h-full object-cover"
                      data-testid="img-avatar-placeholder"
                    />
                    <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                      <div className="text-center text-white">
                        <p className="text-sm font-medium">{defaultAvatar.name}</p>
                        <p className="text-xs mt-1 opacity-80">Ask a question to hear the response</p>
                      </div>
                    </div>
                  </div>
                )}
                
                {/* Priority 4: No avatar available */}
                {!isStreamingConnected && !currentAvatarVideo && !defaultAvatar?.sourceUrl && (
                  <div className="text-center text-gray-400">
                    <div className="w-20 h-20 rounded-full bg-gray-700 mx-auto mb-3 flex items-center justify-center">
                      <User className="h-10 w-10 text-gray-500" />
                    </div>
                    <p className="text-sm">Avatar Ready</p>
                    <p className="text-xs mt-1 text-gray-500">Ask a question to hear the response</p>
                  </div>
                )}
                
                {/* Connection status indicator */}
                <div className="absolute top-3 right-3 flex items-center gap-1.5 bg-black/60 px-2 py-1 rounded-full">
                  {isStreamingConnecting ? (
                    <>
                      <Loader2 className="h-3 w-3 text-yellow-400 animate-spin" />
                      <span className="text-xs text-yellow-400">Connecting...</span>
                    </>
                  ) : isStreamingConnected ? (
                    <>
                      <Wifi className="h-3 w-3 text-green-400" />
                      <span className="text-xs text-green-400">Live</span>
                    </>
                  ) : streamingError ? (
                    <button
                      onClick={streamingReconnect}
                      className="flex items-center gap-1.5 text-red-400 hover:text-red-300"
                      data-testid="button-reconnect"
                    >
                      <WifiOff className="h-3 w-3" />
                      <span className="text-xs">Reconnect</span>
                      <RefreshCw className="h-3 w-3" />
                    </button>
                  ) : (
                    <>
                      <Video className="h-3 w-3 text-gray-400" />
                      <span className="text-xs text-gray-400">Video</span>
                    </>
                  )}
                </div>
                
                {/* Speaking indicator */}
                {isStreamingSpeaking && (
                  <div className="absolute bottom-3 left-3 flex items-center gap-2 bg-black/60 px-3 py-1.5 rounded-full">
                    <div className="flex gap-0.5">
                      <span className="w-1 h-3 bg-green-400 rounded-full animate-pulse" />
                      <span className="w-1 h-4 bg-green-400 rounded-full animate-pulse" style={{ animationDelay: '0.1s' }} />
                      <span className="w-1 h-2 bg-green-400 rounded-full animate-pulse" style={{ animationDelay: '0.2s' }} />
                    </div>
                    <span className="text-xs text-white">Speaking...</span>
                  </div>
                )}

                {/* Loading indicator */}
                {isLoadingResponse && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                    <div className="text-center">
                      <Loader2 className="h-8 w-8 animate-spin text-white mx-auto" />
                      <p className="text-sm text-white mt-2">Generating response...</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
            
            {/* Questions Visitors Ask Us Pane */}
            <div 
              className="flex-1 flex flex-col rounded-2xl shadow-lg overflow-hidden min-h-0"
              style={{ backgroundColor: branding.infoPanelBackgroundColor }}
            >
              <div className="shrink-0 p-4 border-b border-gray-100">
                <div className="flex items-center gap-2">
                  <HelpCircle className="h-4 w-4" style={{ color: primaryColor }} />
                  <h2 
                    className="text-xs sm:text-sm font-semibold tracking-wide uppercase"
                    style={{ color: primaryColor }}
                    data-testid="text-questions-header"
                  >
                    Questions Visitors Ask Us
                  </h2>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Click a question to hear the answer
                </p>
              </div>
              
              <ScrollArea className="flex-1 p-3">
                <div className="space-y-2">
                  {suggestedQuestions.length > 0 ? (
                    suggestedQuestions.map((q) => (
                      <button
                        key={q.id}
                        onClick={() => handleSuggestedQuestionClick(q)}
                        disabled={askQuestionMutation.isPending || isLoadingResponse || isStreamingSpeaking}
                        className="w-full text-left px-3 py-2.5 rounded-lg bg-gray-50 hover:bg-gray-100 text-sm text-gray-700 transition-colors border border-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
                        data-testid={`button-suggested-question-${q.id}`}
                      >
                        {q.question}
                      </button>
                    ))
                  ) : (
                    <div className="text-center py-4 text-gray-400 text-sm">
                      <HelpCircle className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p>No questions available yet</p>
                      <p className="text-xs mt-1">Questions will appear once content is processed</p>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
