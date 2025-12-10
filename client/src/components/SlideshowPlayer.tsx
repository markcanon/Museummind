import { useState, useEffect, useCallback } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Image as ImageIcon } from "lucide-react";

interface ContentModule {
  id: number;
  imageUrl: string | null;
  imageCaption: string | null;
  contentText: string | null;
  order: number;
}

interface SlideshowPlayerProps {
  modules: ContentModule[];
  currentIndex: number;
  onIndexChange: (index: number) => void;
  showNavigation?: boolean;
  autoplay?: boolean;
  autoplayInterval?: number;
  primaryColor?: string;
}

export function SlideshowPlayer({
  modules,
  currentIndex,
  onIndexChange,
  showNavigation = true,
  autoplay = false,
  autoplayInterval = 5000,
  primaryColor = "#000000"
}: SlideshowPlayerProps) {
  const [imageLoaded, setImageLoaded] = useState(false);

  const goToNext = useCallback(() => {
    if (currentIndex < modules.length - 1) {
      onIndexChange(currentIndex + 1);
    }
  }, [currentIndex, modules.length, onIndexChange]);

  const goToPrev = useCallback(() => {
    if (currentIndex > 0) {
      onIndexChange(currentIndex - 1);
    }
  }, [currentIndex, onIndexChange]);

  useEffect(() => {
    setImageLoaded(false);
  }, [currentIndex]);

  useEffect(() => {
    if (!autoplay) return;
    
    const timer = setInterval(() => {
      if (currentIndex < modules.length - 1) {
        goToNext();
      } else {
        onIndexChange(0);
      }
    }, autoplayInterval);
    
    return () => clearInterval(timer);
  }, [autoplay, autoplayInterval, currentIndex, modules.length, goToNext, onIndexChange]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") {
        goToPrev();
      } else if (e.key === "ArrowRight") {
        goToNext();
      }
    };
    
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [goToNext, goToPrev]);

  if (modules.length === 0) {
    return (
      <Card className="h-full flex items-center justify-center bg-muted">
        <div className="text-center text-muted-foreground">
          <ImageIcon className="h-16 w-16 mx-auto mb-4 opacity-50" />
          <p>No slides available</p>
        </div>
      </Card>
    );
  }

  const currentModule = modules[currentIndex];

  return (
    <div className="relative h-full flex flex-col">
      <div className="flex-1 relative overflow-hidden rounded-lg bg-black">
        {currentModule?.imageUrl ? (
          <>
            {!imageLoaded && (
              <div className="absolute inset-0 flex items-center justify-center bg-muted animate-pulse">
                <ImageIcon className="h-16 w-16 text-muted-foreground/50" />
              </div>
            )}
            <img
              src={currentModule.imageUrl}
              alt={currentModule.imageCaption || `Slide ${currentIndex + 1}`}
              className={`w-full h-full object-contain transition-opacity duration-300 ${
                imageLoaded ? "opacity-100" : "opacity-0"
              }`}
              onLoad={() => setImageLoaded(true)}
              data-testid="img-slideshow-current"
            />
          </>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-muted">
            <ImageIcon className="h-16 w-16 text-muted-foreground/50" />
          </div>
        )}
        
        {showNavigation && modules.length > 1 && (
          <>
            <Button
              variant="outline"
              size="icon"
              className="absolute left-2 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white shadow-lg"
              onClick={goToPrev}
              disabled={currentIndex === 0}
              data-testid="button-slide-prev"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white shadow-lg"
              onClick={goToNext}
              disabled={currentIndex === modules.length - 1}
              data-testid="button-slide-next"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </>
        )}
      </div>

      {currentModule?.imageCaption && (
        <div className="mt-2 text-center">
          <p className="text-sm text-muted-foreground" data-testid="text-slide-caption">
            {currentModule.imageCaption}
          </p>
        </div>
      )}
      
      {modules.length > 1 && (
        <div className="mt-2 flex justify-center gap-1" data-testid="slideshow-indicators">
          {modules.map((_, index) => (
            <button
              key={index}
              className={`w-2 h-2 rounded-full transition-all ${
                index === currentIndex 
                  ? "w-6"
                  : "bg-muted-foreground/30 hover:bg-muted-foreground/50"
              }`}
              style={index === currentIndex ? { backgroundColor: primaryColor } : undefined}
              onClick={() => onIndexChange(index)}
              data-testid={`button-slide-indicator-${index}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
