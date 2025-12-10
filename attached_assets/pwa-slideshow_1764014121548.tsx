import { useState, useEffect } from 'react';
import { useParams } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { useSwipeable } from 'react-swipeable';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight, WifiOff, Wifi } from 'lucide-react';
import QABottomSheet from '@/components/pwa/QABottomSheet';

interface Project {
  id: string;
  name: string;
  description: string;
  museumName: string;
  branding: {
    primaryColor: string;
    backgroundColor: string;
    logoUrl: string | null;
  };
}

interface Slide {
  id: string;
  imageUrl: string;
  title: string;
  description: string;
  order: number;
}

export default function PWASlideshow() {
  const { projectId } = useParams<{ projectId: string }>();
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [sessionId] = useState(() => crypto.randomUUID());

  // Add PWA manifest link to document head
  useEffect(() => {
    if (!projectId) return;

    const manifestLink = document.createElement('link');
    manifestLink.rel = 'manifest';
    manifestLink.href = `/app/${projectId}/manifest.json`;
    document.head.appendChild(manifestLink);

    return () => {
      document.head.removeChild(manifestLink);
    };
  }, [projectId]);

  // Monitor online/offline status
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Fetch project metadata
  const { data: project, isLoading: projectLoading } = useQuery<Project>({
    queryKey: ['/api/public/projects', projectId],
    queryFn: async () => {
      const res = await fetch(`/api/public/projects/${projectId}`);
      if (!res.ok) throw new Error('Project not found');
      return res.json();
    },
  });

  // Fetch slides
  const { data: slides = [], isLoading: slidesLoading } = useQuery<Slide[]>({
    queryKey: ['/api/public/projects', projectId, 'slides'],
    queryFn: async () => {
      const res = await fetch(`/api/public/projects/${projectId}/slides`);
      if (!res.ok) throw new Error('Failed to load slides');
      const data = await res.json();
      return data.slides || []; // Extract slides array from response object
    },
  });

  // Track slide views
  useEffect(() => {
    if (!slides.length || !project) return;

    const currentSlide = slides[currentSlideIndex];
    if (!currentSlide) return;

    // Track slide view in visitor analytics
    fetch(`/api/public/projects/${projectId}/analytics`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId,
        event: 'view_slide',
        metadata: { slideId: currentSlide.id },
      }),
    }).catch((err) => console.error('Failed to track slide view:', err));
  }, [currentSlideIndex, slides, projectId, sessionId, project]);

  const nextSlide = () => {
    setCurrentSlideIndex((prev) => (prev + 1) % slides.length);
  };

  const prevSlide = () => {
    setCurrentSlideIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  // Configure swipe handlers for touch gestures
  const swipeHandlers = useSwipeable({
    onSwipedLeft: () => nextSlide(),
    onSwipedRight: () => prevSlide(),
    trackMouse: true, // Enable mouse dragging on desktop
    preventScrollOnSwipe: true,
  });

  // Handle keyboard navigation
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') nextSlide();
      if (e.key === 'ArrowLeft') prevSlide();
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [slides.length]);

  if (projectLoading || slidesLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading exhibition...</p>
        </div>
      </div>
    );
  }

  if (!project || !slides.length) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <Card className="p-8 text-center max-w-md">
          <h2 className="text-xl font-semibold mb-2">Exhibition Not Found</h2>
          <p className="text-gray-600">
            This exhibition is not available or has been removed.
          </p>
        </Card>
      </div>
    );
  }

  const currentSlide = slides[currentSlideIndex];
  const primaryColor = project.branding?.primaryColor || '#000000';
  const backgroundColor = project.branding?.backgroundColor || '#ffffff';

  return (
    <div 
      className="min-h-screen flex flex-col"
      style={{ backgroundColor }}
    >
      {/* Header */}
      <header className="p-6 border-b bg-white/50 backdrop-blur-sm" style={{ borderColor: `${primaryColor}15` }}>
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold" style={{ color: primaryColor }}>
              {project.name}
            </h1>
            <p className="text-sm text-gray-600 font-medium mt-1">{project.museumName}</p>
          </div>
          <div className="flex items-center gap-2">
            <div className={`flex items-center gap-2 px-3 py-2 rounded-xl ${isOnline ? 'bg-green-50' : 'bg-red-50'}`}>
              {isOnline ? (
                <>
                  <Wifi className="w-4 h-4 text-green-600" data-testid="status-online" />
                  <span className="text-xs font-medium text-green-700">Online</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-4 h-4 text-red-600" data-testid="status-offline" />
                  <span className="text-xs font-medium text-red-700">Offline</span>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-4xl">
          {/* Slide Image - Swipeable */}
          <div {...swipeHandlers} className="select-none">
            <Card className="overflow-hidden rounded-3xl shadow-2xl transition-transform duration-300 border-0">
              {currentSlide.imageUrl ? (
                <img
                  src={currentSlide.imageUrl}
                  alt={currentSlide.title}
                  className="w-full aspect-video object-cover"
                  data-testid={`slide-image-${currentSlideIndex}`}
                  draggable="false"
                />
              ) : (
                <div 
                  className="w-full aspect-video flex items-center justify-center rounded-3xl"
                  style={{ backgroundColor: `${primaryColor}10` }}
                >
                  <p className="text-gray-400">No image available</p>
                </div>
              )}
              
              {/* Slide Info */}
              <div className="p-8">
                <h2 className="text-2xl font-bold mb-3" style={{ color: primaryColor }}>
                  {currentSlide.title}
                </h2>
                <p className="text-gray-700 leading-relaxed">
                  {currentSlide.description}
                </p>
              </div>
            </Card>
          </div>

          {/* Navigation Controls */}
          <div className="flex items-center justify-between mt-8">
            <Button
              variant="outline"
              onClick={prevSlide}
              disabled={slides.length <= 1}
              className="flex items-center gap-2 rounded-2xl h-12 px-6 shadow-lg border-2 disabled:opacity-50 bg-white/90 hover:bg-white"
              data-testid="button-prev-slide"
            >
              <ChevronLeft className="w-5 h-5" />
              <span className="font-medium">Previous</span>
            </Button>

            <div className="text-sm font-medium text-gray-600 bg-white/80 px-4 py-2 rounded-xl">
              {currentSlideIndex + 1} / {slides.length}
            </div>

            <Button
              variant="outline"
              onClick={nextSlide}
              disabled={slides.length <= 1}
              className="flex items-center gap-2 rounded-2xl h-12 px-6 shadow-lg border-2 disabled:opacity-50 bg-white/90 hover:bg-white"
              data-testid="button-next-slide"
            >
              <span className="font-medium">Next</span>
              <ChevronRight className="w-5 h-5" />
            </Button>
          </div>

          {/* Progress Indicators */}
          {slides.length > 1 && (
            <div className="flex justify-center gap-3 mt-6" data-testid="progress-indicators">
              {slides.map((_, index) => (
                <button
                  key={index}
                  onClick={() => setCurrentSlideIndex(index)}
                  className="transition-all duration-300 hover:scale-110"
                  aria-label={`Go to slide ${index + 1}`}
                  data-testid={`indicator-${index}`}
                >
                  <div
                    className={`rounded-full transition-all shadow-sm ${
                      index === currentSlideIndex ? 'w-10 h-3' : 'w-3 h-3 opacity-60 hover:opacity-80'
                    }`}
                    style={{ backgroundColor: primaryColor }}
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="p-6 border-t text-center text-sm text-gray-600 bg-white/50 backdrop-blur-sm" style={{ borderColor: `${primaryColor}15` }}>
        <p className="font-medium">{project.description}</p>
      </footer>

      {/* Q&A Bottom Sheet */}
      <QABottomSheet
        projectId={projectId!}
        sessionId={sessionId}
        isOnline={isOnline}
        primaryColor={primaryColor}
      />
    </div>
  );
}
