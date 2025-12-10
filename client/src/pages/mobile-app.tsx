import { useState, useEffect, useRef } from "react";
import { useParams } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import {
  ChevronLeft,
  ChevronRight,
  Volume2,
  VolumeX,
  HelpCircle,
  Send,
  X,
  Loader2,
  Home,
  MessageCircle,
  Download,
  Wifi,
  WifiOff
} from "lucide-react";

interface MobileAppData {
  id: number;
  name: string;
  splashTitle: string;
  splashSubtitle: string;
  splashBackgroundColor: string;
  splashTextColor: string;
  splashLogoUrl: string | null;
  enableQuestions: boolean;
  enableAudioPlayback: boolean;
  slides: {
    id: number;
    imageUrl: string;
    narrativeText: string;
    audioUrl: string | null;
    order: number;
  }[];
  questions: {
    id: number;
    question: string;
    answer: string;
    tier: string;
  }[];
}

export default function MobileApp() {
  const { token } = useParams<{ token: string }>();
  const { toast } = useToast();
  
  // App state
  const [showSplash, setShowSplash] = useState(true);
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const [showQaDialog, setShowQaDialog] = useState(false);
  const [questionInput, setQuestionInput] = useState("");
  const [currentAnswer, setCurrentAnswer] = useState("");
  const [isAnswering, setIsAnswering] = useState(false);
  
  // PWA state
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [showInstallPrompt, setShowInstallPrompt] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  
  // Touch/swipe handling
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  
  // Minimum swipe distance
  const minSwipeDistance = 50;

  // Fetch mobile app data
  const { data: appData, isLoading, isError } = useQuery<MobileAppData>({
    queryKey: ['/api/public/mobile-app', token],
    queryFn: async () => {
      const res = await fetch(`/api/public/mobile-app/${token}`);
      if (!res.ok) throw new Error('Failed to load app');
      return res.json();
    },
    enabled: !!token,
    retry: false,
  });

  // Ask question mutation
  const askQuestionMutation = useMutation({
    mutationFn: async (question: string) => {
      const res = await fetch(`/api/public/mobile-app/${token}/ask`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question })
      });
      if (!res.ok) throw new Error('Failed to get answer');
      return res.json();
    },
    onSuccess: (data) => {
      setCurrentAnswer(data.answer);
      setIsAnswering(false);
      // Play audio response if available
      if (data.audioUrl && isAudioEnabled && audioRef.current) {
        audioRef.current.src = data.audioUrl;
        audioRef.current.play().catch(console.error);
      }
    },
    onError: () => {
      toast({ title: "Couldn't get an answer", variant: "destructive" });
      setIsAnswering(false);
    }
  });

  // Handle splash screen dismissal
  useEffect(() => {
    if (appData && showSplash) {
      const timer = setTimeout(() => setShowSplash(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [appData, showSplash]);

  // Play audio when slide changes
  useEffect(() => {
    if (appData && isAudioEnabled && appData.slides[currentSlideIndex]?.audioUrl) {
      const slide = appData.slides[currentSlideIndex];
      if (audioRef.current && slide.audioUrl) {
        audioRef.current.src = slide.audioUrl;
        audioRef.current.play().catch(console.error);
      }
    }
  }, [currentSlideIndex, appData, isAudioEnabled]);

  // PWA: Register service worker and set up install prompt
  useEffect(() => {
    if (!token) return;

    // Update PWA meta tags dynamically
    const updatePWAMeta = () => {
      let manifestLink = document.querySelector('link[rel="manifest"]');
      if (!manifestLink) {
        manifestLink = document.createElement('link');
        manifestLink.setAttribute('rel', 'manifest');
        document.head.appendChild(manifestLink);
      }
      manifestLink.setAttribute('href', `/api/public/mobile-app/${token}/manifest.json`);

      // Add apple-mobile-web-app meta tags
      const addMeta = (name: string, content: string) => {
        let meta = document.querySelector(`meta[name="${name}"]`);
        if (!meta) {
          meta = document.createElement('meta');
          meta.setAttribute('name', name);
          document.head.appendChild(meta);
        }
        meta.setAttribute('content', content);
      };

      addMeta('apple-mobile-web-app-capable', 'yes');
      addMeta('apple-mobile-web-app-status-bar-style', 'black-translucent');
      addMeta('apple-mobile-web-app-title', appData?.name || 'Museum Tour');
      addMeta('mobile-web-app-capable', 'yes');
    };

    updatePWAMeta();

    // Register service worker with proper scope
    // The Service-Worker-Allowed header on the server allows wider scope
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register(`/api/public/mobile-app/${token}/sw.js`, {
        scope: `/mobile/${token}/`
      }).then((registration) => {
        console.log('[PWA] Service worker registered:', registration.scope);
        
        // Handle service worker updates
        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing;
          if (newWorker) {
            newWorker.addEventListener('statechange', () => {
              if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                // New version available
                console.log('[PWA] New version available');
              }
            });
          }
        });
      }).catch((error) => {
        console.error('[PWA] Service worker registration failed:', error);
      });
    }

    // Check if already installed
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsInstalled(true);
    }

    // Handle install prompt
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowInstallPrompt(true);
    };

    // Handle online/offline status
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [token, appData?.name]);

  // Handle PWA install
  const handleInstallPWA = async () => {
    if (!deferredPrompt) return;
    
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    
    if (outcome === 'accepted') {
      toast({ title: "App installed!", description: "You can now use this tour offline" });
      setIsInstalled(true);
    }
    
    setDeferredPrompt(null);
    setShowInstallPrompt(false);
  };

  // Touch handlers for swipe
  const onTouchStart = (e: React.TouchEvent) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  };

  const onTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const onTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > minSwipeDistance;
    const isRightSwipe = distance < -minSwipeDistance;
    
    if (isLeftSwipe && appData && currentSlideIndex < appData.slides.length - 1) {
      setCurrentSlideIndex(prev => prev + 1);
    }
    if (isRightSwipe && currentSlideIndex > 0) {
      setCurrentSlideIndex(prev => prev - 1);
    }
  };

  const handleAskQuestion = () => {
    if (!questionInput.trim()) return;
    setIsAnswering(true);
    setCurrentAnswer("");
    askQuestionMutation.mutate(questionInput);
  };

  const goToNextSlide = () => {
    if (appData && currentSlideIndex < appData.slides.length - 1) {
      setCurrentSlideIndex(prev => prev + 1);
    }
  };

  const goToPrevSlide = () => {
    if (currentSlideIndex > 0) {
      setCurrentSlideIndex(prev => prev - 1);
    }
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-white" />
      </div>
    );
  }

  // Error state
  if (isError || !appData) {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center text-white p-4">
        <HelpCircle className="w-12 h-12 mb-4 opacity-50" />
        <h1 className="text-xl font-semibold mb-2">App Not Found</h1>
        <p className="text-sm opacity-70 text-center">
          This mobile app link may have expired or doesn't exist.
        </p>
      </div>
    );
  }

  // Splash screen
  if (showSplash) {
    return (
      <div 
        className="min-h-screen flex flex-col items-center justify-center p-8"
        style={{ 
          backgroundColor: appData.splashBackgroundColor || '#1a1a2e',
          color: appData.splashTextColor || '#ffffff'
        }}
        onClick={() => setShowSplash(false)}
        data-testid="splash-screen"
      >
        {appData.splashLogoUrl && (
          <img 
            src={appData.splashLogoUrl} 
            alt="Logo" 
            className="w-24 h-24 mb-6 object-contain"
          />
        )}
        <h1 className="text-3xl font-bold text-center mb-2">
          {appData.splashTitle || appData.name}
        </h1>
        {appData.splashSubtitle && (
          <p className="text-lg opacity-80 text-center">
            {appData.splashSubtitle}
          </p>
        )}
        <p className="mt-8 text-sm opacity-50 animate-pulse">
          Tap to continue
        </p>
      </div>
    );
  }

  const currentSlide = appData.slides[currentSlideIndex];

  return (
    <div className="min-h-screen bg-black flex flex-col">
      {/* Hidden audio element */}
      <audio ref={audioRef} className="hidden" />
      
      {/* Main content area with swipe */}
      <div 
        className="flex-1 relative"
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
      >
        {/* Current slide image */}
        {currentSlide && (
          <div className="absolute inset-0">
            <img
              src={currentSlide.imageUrl}
              alt={`Slide ${currentSlideIndex + 1}`}
              className="w-full h-full object-contain"
              data-testid={`slide-image-${currentSlideIndex}`}
            />
          </div>
        )}

        {/* Slide counter */}
        <div className="absolute top-4 left-4 z-10 flex items-center gap-2">
          <Badge variant="secondary" className="bg-black/50 text-white border-0">
            {currentSlideIndex + 1} / {appData.slides.length}
          </Badge>
          {/* Offline indicator */}
          {!isOnline && (
            <Badge variant="secondary" className="bg-yellow-600/80 text-white border-0">
              <WifiOff className="w-3 h-3 mr-1" />
              Offline
            </Badge>
          )}
        </div>

        {/* Audio toggle and install button */}
        <div className="absolute top-4 right-4 z-10 flex items-center gap-2">
          {/* Install PWA button */}
          {showInstallPrompt && !isInstalled && (
            <Button
              size="sm"
              className="bg-blue-600 text-white hover:bg-blue-700"
              onClick={handleInstallPWA}
              data-testid="button-install-pwa"
            >
              <Download className="w-4 h-4 mr-1" />
              Install
            </Button>
          )}
          <Button
            size="icon"
            variant="ghost"
            className="bg-black/50 text-white hover:bg-black/70"
            onClick={() => setIsAudioEnabled(!isAudioEnabled)}
            data-testid="button-toggle-audio"
          >
            {isAudioEnabled ? (
              <Volume2 className="w-5 h-5" />
            ) : (
              <VolumeX className="w-5 h-5" />
            )}
          </Button>
        </div>

        {/* Navigation arrows (visible on larger screens) */}
        <div className="absolute inset-y-0 left-0 flex items-center z-10">
          <Button
            size="icon"
            variant="ghost"
            className="bg-black/30 text-white hover:bg-black/50 h-12 w-8 rounded-l-none"
            onClick={goToPrevSlide}
            disabled={currentSlideIndex === 0}
            data-testid="button-prev-slide"
          >
            <ChevronLeft className="w-6 h-6" />
          </Button>
        </div>
        <div className="absolute inset-y-0 right-0 flex items-center z-10">
          <Button
            size="icon"
            variant="ghost"
            className="bg-black/30 text-white hover:bg-black/50 h-12 w-8 rounded-r-none"
            onClick={goToNextSlide}
            disabled={currentSlideIndex === appData.slides.length - 1}
            data-testid="button-next-slide"
          >
            <ChevronRight className="w-6 h-6" />
          </Button>
        </div>

        {/* Narrative text overlay */}
        {currentSlide?.narrativeText && (
          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 to-transparent p-4 pt-12">
            <p className="text-white text-sm leading-relaxed" data-testid="narrative-text">
              {currentSlide.narrativeText}
            </p>
          </div>
        )}
      </div>

      {/* Bottom navigation bar */}
      <div className="bg-black/90 border-t border-white/10 p-3 flex items-center justify-around">
        <Button
          variant="ghost"
          size="sm"
          className="text-white/70 hover:text-white flex flex-col items-center gap-1 h-auto py-2"
          onClick={() => setCurrentSlideIndex(0)}
          data-testid="button-home"
        >
          <Home className="w-5 h-5" />
          <span className="text-xs">Home</span>
        </Button>
        
        {appData.enableQuestions && (
          <Button
            variant="ghost"
            size="sm"
            className="text-white/70 hover:text-white flex flex-col items-center gap-1 h-auto py-2"
            onClick={() => setShowQaDialog(true)}
            data-testid="button-ask-question"
          >
            <MessageCircle className="w-5 h-5" />
            <span className="text-xs">Ask</span>
          </Button>
        )}
        
        {/* Slide dots indicator */}
        <div className="flex gap-1 items-center">
          {appData.slides.map((_, idx) => (
            <button
              key={idx}
              className={`w-2 h-2 rounded-full transition-all ${
                idx === currentSlideIndex 
                  ? 'bg-white w-4' 
                  : 'bg-white/30 hover:bg-white/50'
              }`}
              onClick={() => setCurrentSlideIndex(idx)}
              data-testid={`dot-${idx}`}
            />
          ))}
        </div>
      </div>

      {/* Q&A Dialog */}
      <Dialog open={showQaDialog} onOpenChange={setShowQaDialog}>
        <DialogContent className="max-w-md bg-gray-900 text-white border-gray-700">
          <DialogHeader>
            <DialogTitle className="text-white">Ask a Question</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex gap-2">
              <Input
                placeholder="Type your question..."
                value={questionInput}
                onChange={(e) => setQuestionInput(e.target.value)}
                className="bg-gray-800 border-gray-700 text-white"
                onKeyDown={(e) => e.key === 'Enter' && handleAskQuestion()}
                data-testid="input-question"
              />
              <Button
                onClick={handleAskQuestion}
                disabled={isAnswering || !questionInput.trim()}
                data-testid="button-submit-question"
              >
                {isAnswering ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </Button>
            </div>
            
            {currentAnswer && (
              <div className="bg-gray-800 rounded-lg p-4">
                <p className="text-sm leading-relaxed" data-testid="answer-text">
                  {currentAnswer}
                </p>
              </div>
            )}

            {/* Quick questions from approved list */}
            {appData.questions.length > 0 && !currentAnswer && (
              <div className="space-y-2">
                <p className="text-xs text-gray-400">Suggested questions:</p>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {appData.questions.slice(0, 5).map((q) => (
                    <button
                      key={q.id}
                      className="w-full text-left text-sm p-2 bg-gray-800 hover:bg-gray-700 rounded-lg transition-colors"
                      onClick={() => {
                        setQuestionInput(q.question);
                        setCurrentAnswer(q.answer);
                        // Play audio if available
                        if (isAudioEnabled && audioRef.current) {
                          // Would need audio URL for pre-generated answers
                        }
                      }}
                      data-testid={`suggested-question-${q.id}`}
                    >
                      {q.question}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
