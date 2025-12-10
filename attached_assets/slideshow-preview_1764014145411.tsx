import { useEffect, useState, useRef, useMemo } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { X, Type, Volume2, Search, ChevronLeft, ChevronRight, Eye, Code } from "lucide-react";
import { SlideshowPlayer } from "@/components/SlideshowPlayer";
import { nanoid } from "nanoid";
import { queryClient } from "@/lib/queryClient";

interface ContentModule {
  id: string;
  imageUrl: string;
  imageCaption: string | null;
  contentText: string | null;
  order: number;
}

interface Question {
  id: string;
  question: string;
  answer: string | null;
  targetAudience: string;
}

interface SlideshowData {
  project: {
    id: string;
    name: string;
    description: string | null;
  };
  contentModules: ContentModule[];
  questionsByLevel: {
    'Casual Visitor': Question[];
    'Student': Question[];
    'Informed Viewer': Question[];
    'Scholar': Question[];
  };
  totalQuestions: number;
}

interface ConversationEntry {
  id: string;
  question: string;
  answer: string;
  followUps: string[];
  timestamp: string;
}

type PreviewMode = 'interactive' | 'template';

export default function SlideshowPreview() {
  const { projectId } = useParams<{ projectId: string }>();
  const [, navigate] = useLocation();
  const [sessionId] = useState(() => nanoid());
  const [selectionHistory, setSelectionHistory] = useState<any[]>([]);
  const [conversationThread, setConversationThread] = useState<ConversationEntry[]>([]);
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [previewMode, setPreviewMode] = useState<PreviewMode>('interactive');
  const latestAnswerRef = useRef<string | null>(null);

  // Fetch slideshow data
  const { data: slideshowData, isLoading } = useQuery<SlideshowData>({
    queryKey: ['/api/projects', projectId, 'slideshow-preview'],
  });

  // Fetch default voice profile
  const { data: defaultVoiceProfile } = useQuery<{ id: string; name: string; elevenLabsVoiceId?: string }>({
    queryKey: ['/api/voice-profiles/default/get'],
  });

  // Fetch project branding settings
  const { data: branding } = useQuery<any>({
    queryKey: ['/api/projects', projectId, 'branding'],
  });

  // Memoized question selector for dropdown - MUST be before conditional returns
  const suggestedQuestions = useMemo(() => {
    if (!slideshowData) return [];
    
    const questions: Question[] = [];
    const levels: Array<keyof typeof slideshowData.questionsByLevel> = ['Casual Visitor', 'Informed Viewer', 'Scholar'];
    const counts = [4, 4, 2];
    
    levels.forEach((level, idx) => {
      const levelQuestions = slideshowData.questionsByLevel[level] || [];
      questions.push(...levelQuestions.slice(0, counts[idx]));
    });
    
    return questions.slice(0, 10);
  }, [slideshowData, selectionHistory.length]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          <p className="mt-4 text-muted-foreground">Loading slideshow...</p>
        </div>
      </div>
    );
  }

  if (!slideshowData) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <div className="text-center">
          <p className="text-muted-foreground">Slideshow not found</p>
          <Button onClick={() => navigate('/staff/projects')} className="mt-4">
            Return to Projects
          </Button>
        </div>
      </div>
    );
  }

  const handleQuestionSelect = async (question: Question) => {
    // Add to selection history
    const newSelection = {
      questionId: question.id,
      targetAudience: question.targetAudience,
      timestamp: new Date().toISOString()
    };
    setSelectionHistory(prev => [...prev, newSelection]);

    // Fetch answer
    const response = await fetch('/api/slideshow/answer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        projectId,
        questionId: question.id,
        questionText: question.question
      })
    });

    const answerData = await response.json();

    // Fetch follow-ups
    const followUpResponse = await fetch('/api/slideshow/follow-ups', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        projectId,
        question: question.question,
        answer: answerData.answer,
        difficultyLevel: question.targetAudience
      })
    });

    const followUpData = await followUpResponse.json();

    // Add to conversation thread
    const newEntry: ConversationEntry = {
      id: nanoid(),
      question: question.question,
      answer: answerData.answer,
      followUps: followUpData.followUpQuestions || [],
      timestamp: new Date().toISOString()
    };

    setConversationThread(prev => [...prev, newEntry]);

    // Auto-play answer if voice is enabled
    if (voiceEnabled && answerData.answer) {
      latestAnswerRef.current = answerData.answer;
      playAnswer(answerData.answer);
    }
  };

  const playAnswer = async (text: string) => {
    try {
      const voiceProfileId = defaultVoiceProfile?.id || null;
      
      if (voiceProfileId) {
        const response = await fetch('/api/elevenlabs/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, voiceProfileId })
        });
        
        if (response.ok) {
          const audioBlob = await response.blob();
          const audioUrl = URL.createObjectURL(audioBlob);
          const audio = new Audio(audioUrl);
          await audio.play();
          return;
        }
      }
      
      // Fallback to browser TTS
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 0.9;
        utterance.pitch = 1;
        window.speechSynthesis.speak(utterance);
      }
    } catch (error) {
      console.error('Error playing answer:', error);
    }
  };

  const handleSearchQuery = async (query: string) => {
    try {
      // Perform semantic search
      const searchResponse = await fetch('/api/slideshow/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId, query })
      });

      const searchData = await searchResponse.json();

      // Get answer (with automatic dynamic generation if needed)
      const answerResponse = await fetch('/api/slideshow/answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          questionText: query,
          generateDynamic: searchData.shouldGenerateDynamic
        })
      });

      const answerData = await answerResponse.json();
      
      // If answer is empty, provide a fallback message
      const finalAnswer = answerData.answer || "I couldn't find a specific answer to that question in the available content. Please try rephrasing your question or select one of the suggested questions.";

      // Only fetch follow-ups if we have an answer
      let followUps: string[] = [];
      if (answerData.answer) {
        try {
          const followUpResponse = await fetch('/api/slideshow/follow-ups', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              projectId,
              question: query,
              answer: answerData.answer,
              difficultyLevel: 'Student'
            })
          });

          if (followUpResponse.ok) {
            const followUpData = await followUpResponse.json();
            followUps = followUpData.followUpQuestions || [];
          }
        } catch (error) {
          console.error('Error fetching follow-ups:', error);
        }
      }

      // Update selection history (for adaptive questions)
      setSelectionHistory(prev => [...prev, {
        questionId: nanoid(),
        targetAudience: 'Student',
        timestamp: new Date().toISOString()
      }]);

      // Add to conversation thread
      const newEntry: ConversationEntry = {
        id: nanoid(),
        question: query,
        answer: finalAnswer,
        followUps,
        timestamp: new Date().toISOString()
      };

      setConversationThread(prev => [...prev, newEntry]);

      // Auto-play answer if voice is enabled
      if (voiceEnabled && finalAnswer) {
        latestAnswerRef.current = finalAnswer;
        playAnswer(finalAnswer);
      }
    } catch (error) {
      console.error('Error processing search query:', error);
      
      // Add error message to conversation thread
      const errorEntry: ConversationEntry = {
        id: nanoid(),
        question: query,
        answer: "Sorry, there was an error processing your question. Please try again.",
        followUps: [],
        timestamp: new Date().toISOString()
      };
      
      setConversationThread(prev => [...prev, errorEntry]);
    }
  };

  const handleFollowUpClick = (followUpQuestion: string) => {
    handleSearchQuery(followUpQuestion);
  };

  return (
    <div className="fixed inset-0 bg-background overflow-hidden">
      {/* Header */}
      <div className="h-16 border-b bg-card flex items-center justify-between px-6">
        <div className="flex-1">
          <h1 className="text-xl font-semibold" data-testid="text-project-name">
            {slideshowData.project.name} - Slideshow Preview
          </h1>
          {slideshowData.project.description && (
            <p className="text-sm text-muted-foreground">{slideshowData.project.description}</p>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* Preview Mode Toggle */}
          <div className="flex items-center gap-1 border rounded-md p-1">
            <Button
              variant={previewMode === 'interactive' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setPreviewMode('interactive')}
              className="h-8"
              data-testid="button-preview-mode-interactive"
            >
              <Eye className="h-4 w-4 mr-2" />
              Interactive
            </Button>
            <Button
              variant={previewMode === 'template' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setPreviewMode('template')}
              className="h-8"
              data-testid="button-preview-mode-template"
            >
              <Code className="h-4 w-4 mr-2" />
              Template
            </Button>
          </div>
          
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate(`/staff/projects/${projectId}/programming`)}
            data-testid="button-close-preview"
          >
            <X className="h-4 w-4 mr-2" />
            Close Preview
          </Button>
        </div>
      </div>

      {/* Main Content - Responsive Layout */}
      <div className="flex flex-col h-[calc(100vh-4rem)]">
        {previewMode === 'template' ? (
          /* Template Mode: Show rendered HTML in iframe */
          <iframe
            src={`/api/projects/${projectId}/slideshow-template-render`}
            className="w-full h-full border-0"
            title="Template Preview"
            sandbox="allow-same-origin allow-scripts"
            data-testid="iframe-template-preview"
          />
        ) : (
          /* Interactive Mode: Show React component */
        <>
        {/* Responsive Content Area */}
        <div
          className="flex flex-col h-full"
          style={{
            backgroundColor: branding?.slideBackgroundColor || '#f8f9fa'
          }}
        >
          {/* Logo - if configured */}
          {branding?.logoUrl && (
            <div
              className={`px-6 py-4 flex ${
                branding.logoPlacement === 'top-center'
                  ? 'justify-center'
                  : branding.logoPlacement === 'top-right'
                  ? 'justify-end'
                  : 'justify-start'
              }`}
            >
              <img
                src={branding.logoUrl}
                alt="Logo"
                className="max-h-16 max-w-xs object-contain"
                data-testid="img-branding-logo"
              />
            </div>
          )}
          
          {/* Responsive Main Layout - Stacks on mobile, side-by-side on desktop */}
            <div className="flex flex-col lg:flex-row h-full lg:h-[90%] border-b">
              {/* Left Column: Image + Controls (60% on desktop, full width on mobile) */}
              <div className="w-full lg:w-[60%] flex flex-col border-r px-3 sm:px-6 py-1.5 lg:py-0 h-full">
                {/* Image Section - Responsive height */}
                <div className="flex-shrink-0 max-h-[280px] sm:max-h-[320px] lg:max-h-none lg:h-[60%]">
                  <SlideshowPlayer
                    modules={slideshowData.contentModules}
                    currentIndex={currentSlideIndex}
                    onIndexChange={setCurrentSlideIndex}
                    showNavigation={false}
                  />
                </div>
                
                {/* Controls Section - Responsive spacing */}
                <div className="mt-2 lg:mt-6 pb-1 lg:pb-4 flex-1 lg:flex-shrink-0 flex flex-col gap-2">
                  
                  {/* Text Description Box - Shows ABOVE search on mobile/tablet, HIDDEN on desktop (shown in right column) */}
                  {/* Only show if there's content (Q&A conversation OR image description) */}
                  {(conversationThread.length > 0 || slideshowData.contentModules[currentSlideIndex]?.contentText) && (
                    <div
                      className="lg:hidden border rounded-md p-2 overflow-y-auto h-[100px] sm:h-[150px]"
                      style={{
                        backgroundColor: branding?.infoPanelBackgroundColor || '#ffffff',
                        borderColor: branding?.accentColor || '#e5e7eb'
                      }}
                    >
                      <div
                        className="prose prose-xs max-w-none leading-relaxed"
                        data-testid="text-description-answer"
                        style={{ color: branding?.textColor || '#000000' }}
                      >
                        {conversationThread.length > 0 ? (
                          <div className="space-y-1.5">
                            <p className="whitespace-pre-wrap leading-relaxed text-xs">{conversationThread[conversationThread.length - 1].answer}</p>
                            {conversationThread[conversationThread.length - 1].followUps.length > 0 && (
                              <div className="mt-2 pt-2 border-t">
                                <p className="font-medium text-xs mb-1.5">Follow-up questions:</p>
                                <div className="space-y-1">
                                  {conversationThread[conversationThread.length - 1].followUps.map((followUp, idx) => (
                                    <Button
                                      key={idx}
                                      variant="outline"
                                      size="sm"
                                      className="w-full text-left justify-start h-auto p-1.5 text-xs"
                                      onClick={() => handleFollowUpClick(followUp)}
                                      data-testid={`button-followup-${idx}`}
                                    >
                                      {followUp}
                                    </Button>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        ) : (
                          <p className="whitespace-pre-wrap text-muted-foreground leading-relaxed text-xs">
                            {slideshowData.contentModules[currentSlideIndex]?.contentText}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                  
                  {/* Search Box with Question Dropdown - Responsive padding */}
                  <Card className="p-1.5 lg:p-3 flex-shrink-0">
                    <form onSubmit={(e) => {
                      e.preventDefault();
                      const input = e.currentTarget.elements.namedItem('search') as HTMLInputElement;
                      if (input.value.trim()) {
                        handleSearchQuery(input.value);
                        input.value = '';
                      }
                    }} className="flex gap-2 mb-1.5 lg:mb-3">
                      <Input
                        name="search"
                        type="text"
                        placeholder="What do you want to know?"
                        className="flex-1 h-6 lg:h-10 text-xs lg:text-sm placeholder:text-xs lg:placeholder:text-sm"
                        data-testid="input-search-query"
                      />
                      <Button
                        type="submit"
                        size="sm"
                        className="px-2 py-0.5 lg:px-4 lg:py-2 h-auto text-white"
                        style={{ backgroundColor: branding?.buttonColor || '#000000' }}
                        data-testid="button-search-submit"
                      >
                        <Search className="h-2 w-2 lg:h-4 lg:w-4" />
                      </Button>
                    </form>
                    
                    {/* Question Dropdown */}
                    <div className="border-t pt-1.5 lg:pt-3">
                      <Select onValueChange={(value) => {
                        const question = suggestedQuestions.find(q => q.id === value);
                        if (question) {
                          handleQuestionSelect(question);
                        }
                      }}>
                        <SelectTrigger className="w-full h-6 lg:h-10 text-xs lg:text-sm" data-testid="button-question-menu">
                          <SelectValue placeholder="What others ask" />
                        </SelectTrigger>
                        <SelectContent className="max-h-56 overflow-y-auto">
                          {suggestedQuestions.length === 0 ? (
                            <div className="p-2 text-sm text-muted-foreground">No questions available</div>
                          ) : (
                            suggestedQuestions.map((question, index) => (
                              <SelectItem 
                                key={question.id} 
                                value={question.id}
                                data-testid={`question-option-${index}`}
                              >
                                <div className="text-xs leading-snug">{question.question}</div>
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
                    </div>
                  </Card>

                  {/* Navigation + Text/Voice Toggle - Responsive sizing */}
                  <div className="flex gap-2 justify-center items-center text-xs flex-shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentSlideIndex(Math.max(0, currentSlideIndex - 1))}
                      disabled={currentSlideIndex === 0}
                      className="disabled:opacity-50 font-bold lg:w-10 lg:h-10"
                      data-testid="button-nav-prev"
                    >
                      <ChevronLeft className="h-3 w-3 lg:h-4 lg:w-4" />
                    </Button>
                    
                    <Button
                      variant={!voiceEnabled ? "default" : "outline"}
                      size="sm"
                      onClick={() => setVoiceEnabled(false)}
                      data-testid="button-text-mode"
                      className="flex items-center gap-0.5 lg:gap-2 px-1 lg:px-4 py-px lg:py-2 text-[10px] lg:text-sm h-auto"
                    >
                      <Type className="h-2 w-2 lg:h-4 lg:w-4" />
                      <span>Text</span>
                    </Button>
                    <Button
                      variant={voiceEnabled ? "default" : "outline"}
                      size="sm"
                      onClick={() => setVoiceEnabled(true)}
                      data-testid="button-voice-mode"
                      className="flex items-center gap-0.5 lg:gap-2 px-1 lg:px-4 py-px lg:py-2 text-[10px] lg:text-sm h-auto"
                    >
                      <Volume2 className="h-2 w-2 lg:h-4 lg:w-4" />
                      <span>Voice</span>
                    </Button>
                    
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentSlideIndex(Math.min(slideshowData.contentModules.length - 1, currentSlideIndex + 1))}
                      disabled={currentSlideIndex === slideshowData.contentModules.length - 1}
                      className="disabled:opacity-50 font-bold lg:w-10 lg:h-10"
                      data-testid="button-nav-next"
                    >
                      <ChevronRight className="h-3 w-3 lg:h-4 lg:w-4" />
                    </Button>
                  </div>

                  {/* Questions answered counter */}
                  {selectionHistory.length > 0 && (
                    <div className="mt-4 text-center">
                      <p className="text-sm text-muted-foreground">
                        Questions answered: {selectionHistory.length}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: Description/Answer Box - Hidden on mobile (shown above search instead), visible on desktop */}
              {/* Only show if there's content (Q&A conversation OR image description) */}
              {(conversationThread.length > 0 || slideshowData.contentModules[currentSlideIndex]?.contentText) && (
                <div className="hidden lg:flex lg:w-[40%] flex-col">
                  {/* Description/Answer Box - Full height on desktop */}
                  <div
                    className="flex-1 overflow-y-auto p-4"
                    style={{
                      backgroundColor: branding?.infoPanelBackgroundColor || '#f8f9fa',
                      borderColor: branding?.accentColor || '#e5e7eb'
                    }}
                  >
                    <div
                      className="prose prose-sm max-w-none leading-relaxed"
                      data-testid="text-description-answer-desktop"
                      style={{ color: branding?.textColor || '#000000' }}
                    >
                      {conversationThread.length > 0 ? (
                        <div className="space-y-3">
                          <p className="whitespace-pre-wrap leading-relaxed text-base">{conversationThread[conversationThread.length - 1].answer}</p>
                          {conversationThread[conversationThread.length - 1].followUps.length > 0 && (
                            <div className="mt-4 pt-4 border-t">
                              <p className="font-medium text-sm mb-3">Follow-up questions:</p>
                              <div className="space-y-2">
                                {conversationThread[conversationThread.length - 1].followUps.map((followUp, idx) => (
                                  <Button
                                    key={idx}
                                    variant="outline"
                                    size="sm"
                                    className="w-full text-left justify-start h-auto p-3 text-sm"
                                    onClick={() => handleFollowUpClick(followUp)}
                                    data-testid={`button-followup-${idx}`}
                                  >
                                    {followUp}
                                  </Button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      ) : (
                        <p className="whitespace-pre-wrap text-muted-foreground leading-relaxed text-base">
                          {slideshowData.contentModules[currentSlideIndex]?.contentText}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

          {/* Bottom Section */}
          <div className="flex h-[10%] overflow-hidden">
          </div>
        </div>
        </>
        )}
      </div>
    </div>
  );
}
