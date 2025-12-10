import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { useParams, useSearch } from "wouter";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { 
  Send, 
  Loader2,
  HelpCircle,
  User,
  Video,
  TrendingUp,
  ChevronDown,
  Play,
  Pause,
  Volume2
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { GeneratedQuestion } from "@shared/schema";

interface ConversationEntry {
  id: string;
  question: string;
  answer: string;
  timestamp: string;
}

type SophisticationLevel = 'casual_visitor' | 'informed_viewer' | 'scholar';

interface RecommendedQuestion extends GeneratedQuestion {
  recommendationScore?: number;
  recommendationReason?: string;
}

interface SessionData {
  sessionToken: string;
  tier: SophisticationLevel;
}

interface RecommendationsResponse {
  questions: RecommendedQuestion[];
  sessionTier: SophisticationLevel;
  proficiencyScore: number;
}

interface PublicAvatar {
  id: number;
  name: string;
  sourceUrl: string | null;
  thumbnailUrl: string | null;
  isDefault: boolean;
  heygenAvatarId: string | null;
}

interface QuestionVideoResponse {
  hasVideo: boolean;
  id?: number;
  mediaUrl?: string;
  thumbnailUrl?: string;
  duration?: number;
  avatarId?: number;
}


export default function SlideshowEmbed() {
  const { projectId: projectIdParam, token } = useParams<{ projectId: string; token: string }>();
  const searchString = useSearch();
  const searchParams = new URLSearchParams(searchString);
  const queryClient = useQueryClient();
  
  const projectId = projectIdParam ? parseInt(projectIdParam) : undefined;
  const theme = searchParams.get('theme') || 'light';
  const useAdaptive = searchParams.get('adaptive') !== 'false';
  
  const [searchQuery, setSearchQuery] = useState("");
  const [conversationThread, setConversationThread] = useState<ConversationEntry[]>([]);
  const [questionsAsked, setQuestionsAsked] = useState<Set<number>>(new Set());
  const [isLoadingResponse, setIsLoadingResponse] = useState(false);
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [currentTier, setCurrentTier] = useState<SophisticationLevel>('casual_visitor');
  const [proficiencyScore, setProficiencyScore] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const sessionInitRef = useRef(false);
  
  // Avatar and video state
  const [selectedAvatarId, setSelectedAvatarId] = useState<number | null>(null);
  const [currentVideo, setCurrentVideo] = useState<{ url: string; thumbnail?: string } | null>(null);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const [isReadingAnswer, setIsReadingAnswer] = useState(false);
  const [readingText, setReadingText] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const readingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeRequestIdRef = useRef<string | null>(null); // Track active request to prevent race conditions

  // Fetch public project data
  interface PublicProjectData {
    id: number;
    name: string;
    type: string;
    colorTheme: any;
    primaryColor: string;
    brandingColor: string;
    brandingLogoUrl: string;
  }
  
  const { data: project, isLoading: projectLoading } = useQuery<PublicProjectData>({
    queryKey: ["/api/public/projects", projectId, token],
    queryFn: async () => {
      const res = await fetch(`/api/public/projects/${projectId}?token=${token}`);
      if (!res.ok) throw new Error("Project not found or invalid token");
      return res.json();
    },
    enabled: !!projectId && !!token,
  });

  // Fetch public questions
  const { data: questions = [] } = useQuery<GeneratedQuestion[]>({
    queryKey: ["/api/public/projects", projectId, "questions", token],
    queryFn: async () => {
      const res = await fetch(`/api/public/projects/${projectId}/questions?token=${token}`);
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!projectId && !!token,
  });

  // Fetch available avatars
  const { data: avatars = [] } = useQuery<PublicAvatar[]>({
    queryKey: ["/api/public/projects", projectId, "avatars", token],
    queryFn: async () => {
      const res = await fetch(`/api/public/projects/${projectId}/avatars?token=${token}`);
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!projectId && !!token,
  });

  // Set default avatar when avatars load
  useEffect(() => {
    if (avatars.length > 0 && selectedAvatarId === null) {
      const defaultAvatar = avatars.find(a => a.isDefault) || avatars[0];
      setSelectedAvatarId(defaultAvatar.id);
    }
  }, [avatars, selectedAvatarId]);

  // Get currently selected avatar
  const selectedAvatar = useMemo(() => {
    return avatars.find(a => a.id === selectedAvatarId) || avatars[0] || null;
  }, [avatars, selectedAvatarId]);

  // Initialize adaptive session
  useEffect(() => {
    if (!useAdaptive || sessionInitRef.current || !projectId || !token) return;
    
    sessionInitRef.current = true; // Prevent duplicate requests
    
    const initSession = async () => {
      try {
        const res = await fetch(`/api/public/projects/${projectId}/session?token=${token}`, {
          method: "POST",
        });
        if (res.ok) {
          const data: SessionData = await res.json();
          setSessionToken(data.sessionToken);
          setCurrentTier(data.tier);
        } else {
          sessionInitRef.current = false; // Allow retry on failure
        }
      } catch (err) {
        console.error("Failed to initialize session:", err);
        sessionInitRef.current = false; // Allow retry on failure
      }
    };
    
    initSession();
  }, [projectId, token, useAdaptive]);

  // Stable key for questions asked (prevents query key instability)
  const questionsAskedKey = useMemo(() => Array.from(questionsAsked).sort((a, b) => a - b).join('-'), [questionsAsked]);

  // Fetch adaptive recommendations
  const { data: recommendations, refetch: refetchRecommendations } = useQuery<RecommendationsResponse>({
    queryKey: ["/api/public/projects", projectId, "recommendations", token, sessionToken, questionsAskedKey],
    queryFn: async () => {
      if (!sessionToken) throw new Error("No session token");
      const excludeIds = Array.from(questionsAsked).join(",");
      const res = await fetch(
        `/api/public/projects/${projectId}/recommendations?token=${token}&session=${sessionToken}&limit=10${excludeIds ? `&exclude=${excludeIds}` : ""}`
      );
      if (!res.ok) throw new Error("Failed to fetch recommendations");
      return res.json();
    },
    enabled: !!projectId && !!token && !!sessionToken && useAdaptive,
    staleTime: 10000,
  });

  // Update tier and proficiency when recommendations change
  useEffect(() => {
    if (recommendations) {
      setCurrentTier(recommendations.sessionTier);
      setProficiencyScore(recommendations.proficiencyScore);
    }
  }, [recommendations]);

  // Log question event and refresh recommendations
  const logEvent = useCallback(async (
    questionId: number, 
    eventType: "question_shown" | "question_selected" | "answer_viewed" | "followup_clicked" | "satisfaction_positive" | "satisfaction_negative",
    timeSpentMs?: number,
    shouldRefetch: boolean = false
  ) => {
    if (!sessionToken || !useAdaptive) return;
    
    try {
      await fetch(`/api/public/projects/${projectId}/events?token=${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionToken, questionId, eventType, timeSpentMs }),
      });
      
      // Refetch recommendations to reflect updated proficiency/tier
      if (shouldRefetch) {
        queryClient.invalidateQueries({ 
          queryKey: ["/api/public/projects", projectId, "recommendations"] 
        });
      }
    } catch (err) {
      console.error("Failed to log event:", err);
    }
  }, [sessionToken, projectId, token, useAdaptive, queryClient]);

  // Parse branding
  const branding = useMemo(() => {
    const defaults = {
      primaryColor: "#4a90a4",
      buttonColor: "#4a90a4",
      infoPanelBackgroundColor: "#ffffff",
    };
    
    if (!project) return defaults;
    
    if (project.colorTheme) {
      try {
        const colorTheme = typeof project.colorTheme === 'string' 
          ? JSON.parse(project.colorTheme) 
          : project.colorTheme;
        
        return {
          primaryColor: colorTheme.accentColor || project.primaryColor || defaults.primaryColor,
          buttonColor: colorTheme.buttonColor || project.brandingColor || defaults.buttonColor,
          infoPanelBackgroundColor: colorTheme.infoPanelBackgroundColor || defaults.infoPanelBackgroundColor,
        };
      } catch (e) {
        console.error("Failed to parse colorTheme:", e);
      }
    }
    
    return {
      ...defaults,
      primaryColor: project.primaryColor || defaults.primaryColor,
      buttonColor: project.brandingColor || defaults.buttonColor,
    };
  }, [project]);

  const primaryColor = branding.primaryColor;

  // Fallback: client-side filtering when adaptive is disabled
  const approvedQuestions = useMemo(() => {
    return questions.filter(q => q.status === 'answered' && q.answer);
  }, [questions]);

  const fallbackQuestions = useMemo(() => {
    if (useAdaptive && recommendations?.questions) {
      return recommendations.questions;
    }
    
    const available = approvedQuestions.filter(q => !questionsAsked.has(q.id));
    return available.slice(0, 10).sort(() => Math.random() - 0.5);
  }, [useAdaptive, recommendations, approvedQuestions, questionsAsked]);

  const suggestedQuestions = useAdaptive && recommendations?.questions 
    ? recommendations.questions 
    : fallbackQuestions;

  // Check for pre-recorded video for a question
  const checkForVideo = useCallback(async (questionId: number): Promise<QuestionVideoResponse> => {
    try {
      const avatarParam = selectedAvatarId ? `&avatarId=${selectedAvatarId}` : '';
      const res = await fetch(
        `/api/public/projects/${projectId}/questions/${questionId}/video?token=${token}${avatarParam}`
      );
      if (!res.ok) return { hasVideo: false };
      return res.json();
    } catch (err) {
      console.error("Error checking for video:", err);
      return { hasVideo: false };
    }
  }, [projectId, token, selectedAvatarId]);

  // Show text answer with reading indicator (used when no pre-recorded video exists)
  const showTextAnswer = useCallback((text: string) => {
    // Clear any existing timeout to prevent stale timers
    if (readingTimeoutRef.current) {
      clearTimeout(readingTimeoutRef.current);
      readingTimeoutRef.current = null;
    }
    
    setIsReadingAnswer(true);
    setReadingText(text);
    
    // Estimate reading duration based on word count (~150 words/min)
    const wordCount = text.split(/\s+/).length;
    const durationMs = Math.min(Math.max(wordCount * 400, 3000), 30000);
    
    readingTimeoutRef.current = setTimeout(() => {
      setIsReadingAnswer(false);
      setReadingText(null);
      readingTimeoutRef.current = null;
    }, durationMs);
  }, []);
  
  // Cleanup reading timeout on unmount
  useEffect(() => {
    return () => {
      if (readingTimeoutRef.current) {
        clearTimeout(readingTimeoutRef.current);
      }
    };
  }, []);


  // Clear all media states - ensures mutual exclusivity between video and reading states
  const clearMediaStates = useCallback(() => {
    // Clear reading state and timer
    if (readingTimeoutRef.current) {
      clearTimeout(readingTimeoutRef.current);
      readingTimeoutRef.current = null;
    }
    setIsReadingAnswer(false);
    setReadingText(null);
    
    // Clear video state
    setIsVideoPlaying(false);
    setCurrentVideo(null);
  }, []);

  // Handle question click with video/text answer support
  const handleQuestionClick = async (q: GeneratedQuestion | RecommendedQuestion) => {
    // Generate unique request ID to track this specific request
    const requestId = crypto.randomUUID();
    activeRequestIdRef.current = requestId;
    
    // Set loading immediately to prevent concurrent clicks
    clearMediaStates();
    setIsLoadingResponse(true);
    
    // Track question asked
    setQuestionsAsked(prev => {
      const newSet = new Set(prev);
      newSet.add(q.id);
      return newSet;
    });
    
    // Log event (non-blocking for UI updates)
    logEvent(q.id, "question_selected", undefined, true).catch(console.error);
    
    try {
      // Check for pre-recorded video first
      const videoData = await checkForVideo(q.id);
      
      // If this request is no longer active (newer request was made), abort
      if (activeRequestIdRef.current !== requestId) {
        return;
      }
      
      if (videoData.hasVideo && videoData.mediaUrl) {
        // Play pre-recorded video
        setCurrentVideo({ 
          url: videoData.mediaUrl, 
          thumbnail: videoData.thumbnailUrl 
        });
        setIsVideoPlaying(true);
        
        // Add to conversation
        setConversationThread(prev => [...prev, {
          id: crypto.randomUUID(),
          question: q.question,
          answer: q.answer || "Watch the video above for the answer.",
          timestamp: new Date().toISOString(),
        }]);
      } else if (q.answer) {
        // No video available - show text answer with reading indicator
        showTextAnswer(q.answer);
        
        // Add to conversation
        setConversationThread(prev => [...prev, {
          id: crypto.randomUUID(),
          question: q.question,
          answer: q.answer,
          timestamp: new Date().toISOString(),
        }]);
      } else {
        // No video and no answer
        setConversationThread(prev => [...prev, {
          id: crypto.randomUUID(),
          question: q.question,
          answer: "I couldn't find an answer to that question.",
          timestamp: new Date().toISOString(),
        }]);
      }
    } catch (err) {
      // Only handle error if this request is still active
      if (activeRequestIdRef.current !== requestId) {
        return;
      }
      console.error("Error handling question click:", err);
      setConversationThread(prev => [...prev, {
        id: crypto.randomUUID(),
        question: q.question,
        answer: q.answer || "Sorry, there was an error processing your question.",
        timestamp: new Date().toISOString(),
      }]);
    } finally {
      // Only update loading state if this request is still active
      if (activeRequestIdRef.current === requestId) {
        setIsLoadingResponse(false);
      }
    }
  };

  // Handle video end
  const handleVideoEnd = useCallback(() => {
    setIsVideoPlaying(false);
    setCurrentVideo(null);
  }, []);

  // Handle video error - fallback to text answer
  const handleVideoError = useCallback(() => {
    console.error("Video playback error");
    setIsVideoPlaying(false);
    setCurrentVideo(null);
    // The answer is already in the conversation thread
  }, []);

  // Handle custom question
  const handleCustomQuestionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    
    const query = searchQuery;
    setSearchQuery("");
    setIsLoadingResponse(true);
    
    try {
      const res = await fetch(`/api/public/projects/${projectId}/ask?token=${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: query }),
      });
      
      if (!res.ok) throw new Error("Failed to get answer");
      
      const data = await res.json();
      
      setConversationThread(prev => [...prev, {
        id: crypto.randomUUID(),
        question: query,
        answer: data.answer || "I couldn't find an answer to that question.",
        timestamp: new Date().toISOString(),
      }]);
    } catch (err) {
      console.error("Failed to get answer:", err);
      setConversationThread(prev => [...prev, {
        id: crypto.randomUUID(),
        question: query,
        answer: "Sorry, I couldn't process your question. Please try again.",
        timestamp: new Date().toISOString(),
      }]);
    } finally {
      setIsLoadingResponse(false);
    }
  };

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [conversationThread]);

  if (projectLoading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-100">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-100">
        <p className="text-gray-500">Content not available</p>
      </div>
    );
  }

  const isDark = theme === 'dark';

  return (
    <div className={`h-screen flex flex-col ${isDark ? 'bg-gray-900 text-white' : 'bg-gray-50 text-gray-900'}`}>
      {/* Avatar Section with Video Player */}
      <div className="shrink-0 p-3">
        {/* Avatar Selector */}
        {avatars.length > 1 && (
          <div className="mb-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button 
                  variant="outline" 
                  size="sm" 
                  className={`w-full justify-between ${isDark ? 'bg-gray-800 border-gray-700 text-white' : ''}`}
                  data-testid="embed-avatar-selector"
                >
                  <div className="flex items-center gap-2">
                    {selectedAvatar?.sourceUrl ? (
                      <img 
                        src={selectedAvatar.sourceUrl} 
                        alt={selectedAvatar.name} 
                        className="w-5 h-5 rounded-full object-cover"
                      />
                    ) : (
                      <User className="w-4 h-4" />
                    )}
                    <span className="text-sm">{selectedAvatar?.name || 'Select Avatar'}</span>
                  </div>
                  <ChevronDown className="h-4 w-4 opacity-50" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-56">
                {avatars.map((avatar) => (
                  <DropdownMenuItem
                    key={avatar.id}
                    onClick={() => setSelectedAvatarId(avatar.id)}
                    className="flex items-center gap-2"
                    data-testid={`embed-avatar-option-${avatar.id}`}
                  >
                    {avatar.sourceUrl ? (
                      <img 
                        src={avatar.sourceUrl} 
                        alt={avatar.name} 
                        className="w-6 h-6 rounded-full object-cover"
                      />
                    ) : (
                      <User className="w-5 h-5" />
                    )}
                    <span>{avatar.name}</span>
                    {avatar.isDefault && (
                      <Badge variant="secondary" className="ml-auto text-xs">Default</Badge>
                    )}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}

        <div 
          className={`aspect-video max-h-64 rounded-xl overflow-hidden relative ${isDark ? 'bg-gray-800' : 'bg-gray-200'}`}
          data-testid="embed-avatar-container"
        >
          {/* Video Player - Shows when video is playing */}
          {currentVideo && isVideoPlaying ? (
            <div className="w-full h-full relative">
              <video
                ref={videoRef}
                src={currentVideo.url}
                poster={currentVideo.thumbnail}
                autoPlay
                onEnded={handleVideoEnd}
                onError={handleVideoError}
                className="w-full h-full object-cover"
                data-testid="embed-video-player"
              />
              <div className="absolute bottom-2 right-2 flex items-center gap-1">
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 bg-black/50 text-white hover:bg-black/70"
                  onClick={handleVideoEnd}
                  data-testid="embed-button-stop-video"
                >
                  <Pause className="h-4 w-4" />
                </Button>
              </div>
              <div className="absolute top-2 left-2 flex items-center gap-1 bg-black/50 px-2 py-1 rounded-full">
                <Play className="h-3 w-3 text-green-400" />
                <span className="text-xs text-white">Playing</span>
              </div>
            </div>
          ) : selectedAvatar?.sourceUrl ? (
            <div className="w-full h-full relative">
              <img
                src={selectedAvatar.sourceUrl}
                alt={selectedAvatar.name || "Avatar"}
                className="w-full h-full object-cover"
                data-testid="embed-img-avatar"
              />
              <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                <div className="text-center text-white">
                  <p className="text-sm font-medium">{selectedAvatar.name}</p>
                  <p className="text-xs mt-1 opacity-80">
                    {isReadingAnswer ? 'Reading answer...' : 'Ask a question below'}
                  </p>
                </div>
              </div>
              
              {/* Reading indicator - shows when displaying text answer */}
              {isReadingAnswer && (
                <div className="absolute top-2 left-2 flex items-center gap-1 bg-blue-500/80 px-2 py-1 rounded-full">
                  <Volume2 className="h-3 w-3 text-white animate-pulse" />
                  <span className="text-xs text-white">Reading Answer</span>
                </div>
              )}
            </div>
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <div className="text-center text-gray-400">
                <div className={`w-16 h-16 rounded-full mx-auto mb-2 flex items-center justify-center ${isDark ? 'bg-gray-700' : 'bg-gray-300'}`}>
                  <User className="h-8 w-8" />
                </div>
                <p className="text-xs">Ask a question below</p>
              </div>
            </div>
          )}
          
          {/* Status indicator - shows Ready when not playing or reading */}
          {!currentVideo && !isReadingAnswer && !isVideoPlaying && (
            <div className="absolute top-2 right-2 flex items-center gap-1 bg-black/50 px-2 py-1 rounded-full">
              <Video className="h-3 w-3 text-gray-400" />
              <span className="text-xs text-gray-400">Ready</span>
            </div>
          )}
        </div>
      </div>
      
      {/* Questions Section */}
      <div className="flex-1 flex flex-col min-h-0 p-3 pt-0">
        <div 
          className={`flex-1 flex flex-col rounded-xl overflow-hidden ${isDark ? 'bg-gray-800' : 'bg-white'} shadow-sm`}
          style={{ borderColor: isDark ? 'transparent' : branding.primaryColor }}
        >
          <div className="shrink-0 p-3 border-b" style={{ borderColor: isDark ? '#374151' : '#e5e7eb' }}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <HelpCircle className="h-4 w-4" style={{ color: primaryColor }} />
                <h2 
                  className="text-sm font-semibold"
                  style={{ color: primaryColor }}
                  data-testid="embed-text-questions-header"
                >
                  Questions Visitors Ask Us
                </h2>
              </div>
              
              {useAdaptive && sessionToken && (
                <div className="flex items-center gap-1" data-testid="embed-tier-indicator">
                  <TrendingUp className="h-3 w-3 text-muted-foreground" />
                  <Badge 
                    variant="outline" 
                    className={`text-xs px-1.5 py-0 h-5 ${
                      currentTier === 'scholar' 
                        ? 'border-purple-500 text-purple-600' 
                        : currentTier === 'informed_viewer' 
                        ? 'border-blue-500 text-blue-600' 
                        : 'border-green-500 text-green-600'
                    }`}
                  >
                    {currentTier === 'casual_visitor' ? 'Explorer' : 
                     currentTier === 'informed_viewer' ? 'Enthusiast' : 'Expert'}
                  </Badge>
                </div>
              )}
            </div>
          </div>
          
          <ScrollArea className="flex-1 p-3" ref={scrollRef}>
            <div className="space-y-2">
              {suggestedQuestions.length > 0 ? (
                suggestedQuestions.map((q) => (
                  <button
                    key={q.id}
                    onClick={() => handleQuestionClick(q)}
                    disabled={isLoadingResponse}
                    className={`w-full text-left px-3 py-2.5 rounded-lg text-sm transition-colors border disabled:opacity-50 ${
                      isDark 
                        ? 'bg-gray-700 hover:bg-gray-600 text-gray-200 border-gray-600' 
                        : 'bg-gray-50 hover:bg-gray-100 text-gray-700 border-gray-200'
                    }`}
                    data-testid={`embed-button-question-${q.id}`}
                  >
                    {q.question}
                  </button>
                ))
              ) : (
                <div className={`text-center py-4 text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                  <HelpCircle className="h-6 w-6 mx-auto mb-2 opacity-50" />
                  <p>No questions available</p>
                </div>
              )}
              
              {/* Conversation thread */}
              {conversationThread.map((entry) => (
                <div 
                  key={entry.id} 
                  className={`p-3 rounded-lg ${isDark ? 'bg-gray-700' : 'bg-blue-50'}`}
                  data-testid={`embed-conversation-${entry.id}`}
                >
                  <p className={`text-sm font-medium ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>
                    {entry.question}
                  </p>
                  <p className={`text-sm mt-1 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                    {entry.answer}
                  </p>
                </div>
              ))}
            </div>
          </ScrollArea>
        </div>
        
        {/* Input */}
        <div className="shrink-0 mt-3">
          <form onSubmit={handleCustomQuestionSubmit} className="flex gap-2" data-testid="embed-form-question">
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Ask about ${project.name?.toLowerCase() || 'this exhibition'}...`}
              className={`flex-1 h-10 text-sm ${isDark ? 'bg-gray-800 border-gray-700 text-white' : ''}`}
              disabled={isLoadingResponse}
              data-testid="embed-input-question"
            />
            <Button
              type="submit"
              disabled={isLoadingResponse || !searchQuery.trim()}
              className="h-10 w-10 shrink-0 text-white"
              style={{ backgroundColor: branding.buttonColor }}
              data-testid="embed-button-submit"
            >
              {isLoadingResponse ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
