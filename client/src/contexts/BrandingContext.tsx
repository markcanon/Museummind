import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";

interface Branding {
  primaryColor: string;
  secondaryColor: string;
  buttonColor: string;
  cardColor: string;
  backgroundColor: string;
  textColor: string;
  iconColor: string;
  headerColor: string;
  moduleBackgroundColor: string;
  imageContainerBackground: string;
  logoUrl?: string;
  museumName?: string;
}

const defaultBranding: Branding = {
  primaryColor: "hsl(var(--primary))",
  secondaryColor: "hsl(var(--secondary))",
  buttonColor: "hsl(var(--primary))",
  cardColor: "hsl(var(--card))",
  backgroundColor: "hsl(var(--background))",
  textColor: "hsl(var(--foreground))",
  iconColor: "hsl(var(--muted-foreground))",
  headerColor: "hsl(var(--card))",
  moduleBackgroundColor: "hsl(var(--card))",
  imageContainerBackground: "hsl(var(--muted))",
  museumName: "MuseumMind",
};

interface BrandingContextType {
  branding: Branding;
  setBranding: (branding: Partial<Branding>) => void;
  isLoading: boolean;
}

const BrandingContext = createContext<BrandingContextType | undefined>(undefined);

export function BrandingProvider({ children }: { children: ReactNode }) {
  const [branding, setBrandingState] = useState<Branding>(defaultBranding);

  const { data: museum, isLoading } = useQuery<any>({
    queryKey: ["/api/museum"],
  });

  useEffect(() => {
    if (museum) {
      setBrandingState(prev => ({
        ...prev,
        primaryColor: museum.brandColor || prev.primaryColor,
        buttonColor: museum.brandColor || prev.buttonColor,
        logoUrl: museum.logo,
        museumName: museum.name || "MuseumMind",
      }));
    }
  }, [museum]);

  const setBranding = (updates: Partial<Branding>) => {
    setBrandingState(prev => ({ ...prev, ...updates }));
  };

  return (
    <BrandingContext.Provider value={{ branding, setBranding, isLoading }}>
      {children}
    </BrandingContext.Provider>
  );
}

export function useBranding() {
  const context = useContext(BrandingContext);
  if (context === undefined) {
    return { 
      branding: defaultBranding, 
      setBranding: () => {}, 
      isLoading: false 
    };
  }
  return context;
}
