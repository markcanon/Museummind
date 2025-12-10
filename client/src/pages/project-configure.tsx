import { useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import BrandedLayout from "@/components/BrandedLayout";
import WizardProgressBar from "@/components/WizardProgressBar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  AlertCircle, 
  Settings,
  MonitorPlay,
  Smartphone,
  Video,
  ArrowLeft,
  ArrowRight,
  PlayCircle,
} from "lucide-react";
import type { Project } from "@shared/schema";

const POSITIVE_FRICTION_BLUE = "#4a90a4";

export default function ProjectConfigure() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();

  const parsedId = id !== undefined ? parseInt(id, 10) : undefined;
  const isValidId = parsedId !== undefined && !isNaN(parsedId) && parsedId > 0;
  const projectId = isValidId ? parsedId : null;

  useEffect(() => {
    if (id !== undefined && !isValidId) {
      navigate("/dashboard");
    }
  }, [id, isValidId, navigate]);

  const { data: project, isLoading: projectLoading, isError } = useQuery<Project>({
    queryKey: ['/api/projects', projectId],
    queryFn: async () => {
      const res = await fetch(`/api/projects/${projectId}`, { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to fetch project');
      return res.json();
    },
    enabled: isValidId,
    retry: false,
  });

  useEffect(() => {
    if (project?.name) {
      document.title = `Configure - ${project.name} - MuseumMind V2`;
    } else {
      document.title = "Configure - MuseumMind V2";
    }
  }, [project?.name]);

  useEffect(() => {
    if (isError) {
      navigate("/dashboard");
    }
  }, [isError, navigate]);

  const modules = [
    {
      id: "slideshow",
      name: "Slideshow",
      description: "Web-based interactive slideshow with responsive design and Q&A",
      icon: MonitorPlay,
      badge: "Available",
      features: [
        "Responsive design",
        "Template selection",
        "Custom branding",
        "Code generation"
      ],
      available: true,
    },
    {
      id: "pwa",
      name: "PWA Mobile App",
      description: "Installable Progressive Web App for mobile visitors",
      icon: Smartphone,
      badge: "Coming Soon",
      features: [
        "Installable app",
        "Offline support",
        "QR code access",
        "Native experience"
      ],
      available: false,
    },
    {
      id: "video",
      name: "MP4 Video",
      description: "Rendered video for YouTube, social media, and presentations",
      icon: Video,
      badge: "Coming Soon",
      features: [
        "HD quality",
        "Voice narration",
        "Custom duration",
        "Social-ready"
      ],
      available: false,
    },
  ];

  if (id === undefined || projectLoading) {
    return (
      <BrandedLayout>
        <div 
          className="min-h-screen -mx-6 -my-6 px-6 py-8 flex items-center justify-center"
          style={{ backgroundColor: POSITIVE_FRICTION_BLUE }}
        >
          <div className="text-center">
            <div className="h-8 w-8 border-4 border-white border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-white">Loading project...</p>
          </div>
        </div>
      </BrandedLayout>
    );
  }

  if (!project || isError) {
    return (
      <BrandedLayout>
        <div 
          className="min-h-screen -mx-6 -my-6 px-6 py-8 flex items-center justify-center"
          style={{ backgroundColor: POSITIVE_FRICTION_BLUE }}
        >
          <div className="text-center text-white">
            <AlertCircle className="h-12 w-12 mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-4">Project not found</h2>
            <Button 
              onClick={() => navigate("/dashboard")} 
              variant="outline"
              className="bg-white text-gray-800"
              data-testid="button-back-dashboard"
            >
              Back to Dashboard
            </Button>
          </div>
        </div>
      </BrandedLayout>
    );
  }

  return (
    <BrandedLayout>
      <div 
        className="min-h-screen -mx-6 -my-6 px-6 py-8"
        style={{ backgroundColor: POSITIVE_FRICTION_BLUE }}
      >
        <div className="max-w-5xl mx-auto">
          {/* Header with title and navigation */}
          <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
            <h1 className="text-2xl font-bold text-white" data-testid="heading-configure">
              Configure - {project.name}
            </h1>
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                className="bg-white/10 border-white/30 text-white hover:bg-white/20"
                onClick={() => navigate(`/projects/${projectId}/programming`)}
                data-testid="button-back"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back: Content Programming
              </Button>
              <Button
                variant="outline"
                className="bg-white/10 border-white/30 text-white hover:bg-white/20"
                onClick={() => navigate("/dashboard")}
                data-testid="button-back-projects"
              >
                Back to Projects
              </Button>
              <Button
                className="text-white"
                style={{ backgroundColor: POSITIVE_FRICTION_BLUE, border: '1px solid white' }}
                onClick={() => navigate(`/projects/${projectId}/distribute`)}
                data-testid="button-next"
              >
                Continue to Distribute
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </div>

          {/* Progress bar */}
          <WizardProgressBar currentStep={4} className="mb-6" />

          {/* Tutorial button */}
          <div className="flex justify-end mb-4">
            <Button
              variant="outline"
              className="bg-white/10 border-white/30 text-white hover:bg-white/20"
              data-testid="button-tutorial"
            >
              <PlayCircle className="w-4 h-4 mr-2" />
              Tutorial
            </Button>
          </div>

          {/* Header Card */}
          <Card className="bg-white border-0 mb-6">
            <CardHeader>
              <div className="flex items-center gap-3">
                <Settings className="h-6 w-6" style={{ color: POSITIVE_FRICTION_BLUE }} />
                <div>
                  <CardTitle className="text-gray-900">Configure Presentation Modules</CardTitle>
                  <CardDescription className="text-gray-600">
                    Choose how to present your content to visitors. Each module can be customized with templates, branding, and styling.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
          </Card>

          {/* Module Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {modules.map((module) => {
              const Icon = module.icon;
              return (
                <Card 
                  key={module.id} 
                  className={`bg-white border-0 ${module.available ? "hover:shadow-lg transition-shadow" : "opacity-80"}`}
                  data-testid={`card-module-${module.id}`}
                >
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <Icon 
                        className="w-8 h-8" 
                        style={{ color: module.available ? POSITIVE_FRICTION_BLUE : '#9ca3af' }} 
                      />
                      <Badge 
                        variant={module.available ? "default" : "secondary"}
                        className={module.available ? "text-white" : ""}
                        style={module.available ? { backgroundColor: POSITIVE_FRICTION_BLUE } : {}}
                      >
                        {module.badge}
                      </Badge>
                    </div>
                    <CardTitle className="mt-4 text-gray-900">{module.name}</CardTitle>
                    <CardDescription className="text-gray-600">{module.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ul className="text-sm space-y-1 text-gray-500 mb-4">
                      {module.features.map((feature, idx) => (
                        <li key={idx}>• {feature}</li>
                      ))}
                    </ul>
                    <Button
                      className="w-full text-white"
                      disabled={!module.available}
                      onClick={() => navigate(`/projects/${projectId}/configure/${module.id}`)}
                      style={module.available ? { backgroundColor: POSITIVE_FRICTION_BLUE } : {}}
                      data-testid={`button-configure-${module.id}`}
                    >
                      <Settings className="w-4 h-4 mr-2" />
                      Configure
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </div>
    </BrandedLayout>
  );
}
