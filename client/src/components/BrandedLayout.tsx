import { ReactNode, useState } from "react";
import { Link, useLocation } from "wouter";
import { useBranding } from "@/contexts/BrandingContext";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

interface BrandedLayoutProps {
  children: ReactNode;
  className?: string;
  hideNav?: boolean;
}

const POSITIVE_FRICTION_BLUE = "#4a90a4";
const POSITIVE_FRICTION_DARK_BLUE = "#3d7a8c";

export default function BrandedLayout({ children, className = "", hideNav = false }: BrandedLayoutProps) {
  const { branding } = useBranding();
  const [location, setLocation] = useLocation();
  const { toast } = useToast();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include"
      });
      
      if (response.ok) {
        toast({
          title: "Signed out",
          description: "You have been logged out successfully."
        });
      }
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      setIsLoggingOut(false);
      setLocation("/login");
    }
  };

  const navItems = [
    { label: "Projects", href: "/dashboard", active: location.startsWith("/dashboard") || location.startsWith("/projects") },
    { label: "Admin", href: "/admin", active: location.startsWith("/admin") },
    { label: "Help", href: "/help", active: location.startsWith("/help") },
  ];

  const isActiveLink = (href: string, active: boolean) => {
    if (active) return true;
    return location === href;
  };

  return (
    <div 
      className={`min-h-screen flex flex-col ${className}`}
      style={{ 
        backgroundColor: branding.backgroundColor,
        color: branding.textColor,
      }}
    >
      {!hideNav && (
        <header 
          className="sticky top-0 z-50 border-b"
          style={{ 
            backgroundColor: POSITIVE_FRICTION_BLUE,
            borderColor: POSITIVE_FRICTION_DARK_BLUE,
          }}
        >
          <div className="max-w-7xl mx-auto px-6">
            <div className="flex items-center justify-between h-14">
              <Link href="/dashboard">
                <div 
                  className="flex items-center gap-2 cursor-pointer"
                  data-testid="link-logo"
                >
                  {branding.logoUrl ? (
                    <img 
                      src={branding.logoUrl} 
                      alt={branding.museumName || "MuseumMind"} 
                      className="h-8 w-auto"
                      data-testid="img-logo"
                    />
                  ) : (
                    <div className="flex items-center gap-2">
                      <div 
                        className="w-8 h-8 rounded flex items-center justify-center text-white font-bold text-sm"
                        style={{ backgroundColor: POSITIVE_FRICTION_DARK_BLUE }}
                        data-testid="logo-placeholder"
                      >
                        PF
                      </div>
                      <span 
                        className="font-semibold text-white hidden sm:inline"
                        data-testid="text-brand-name"
                      >
                        Positive Friction
                      </span>
                    </div>
                  )}
                </div>
              </Link>

              <nav className="flex items-center gap-1">
                {navItems.map((item) => (
                  <Link key={item.href} href={item.href}>
                    <Button
                      variant="ghost"
                      size="sm"
                      className={`text-white hover:bg-white/10 ${
                        isActiveLink(item.href, item.active) 
                          ? "bg-white/20 font-medium" 
                          : "opacity-90"
                      }`}
                      data-testid={`nav-${item.label.toLowerCase()}`}
                    >
                      {item.label}
                    </Button>
                  </Link>
                ))}

                <div className="w-px h-6 bg-white/30 mx-2" />

                <Button
                  variant="ghost"
                  size="sm"
                  className="text-white hover:bg-white/10 opacity-90 gap-1"
                  data-testid="nav-logout"
                  onClick={handleLogout}
                  disabled={isLoggingOut}
                >
                  <LogOut className="w-4 h-4" />
                  <span className="hidden sm:inline">{isLoggingOut ? "..." : "Logout"}</span>
                </Button>
              </nav>
            </div>
          </div>
        </header>
      )}

      <main className="flex-1">
        <div className="px-6 py-6">
          {children}
        </div>
      </main>
    </div>
  );
}
