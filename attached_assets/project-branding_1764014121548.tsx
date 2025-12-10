import { useParams, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import BrandedLayout from "@/components/BrandedLayout";
import ProjectWorkflowHeader from "@/components/ProjectWorkflowHeader";
import { Settings, MonitorPlay, Smartphone, Video } from "lucide-react";

export default function ProjectBranding() {
  const { projectId } = useParams<{ projectId: string }>();
  const [, navigate] = useLocation();

  const { data: project } = useQuery<any>({
    queryKey: [`/api/projects/${projectId}`],
  });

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

  return (
    <BrandedLayout>
      <div className="max-w-7xl mx-auto">
        <ProjectWorkflowHeader
          currentStep={4}
          projectId={projectId!}
          projectName={project?.name}
          showBackButton={true}
          showNextButton={true}
          nextButtonLabel="Continue to Distribute"
        />

        <div className="space-y-6">
          {/* Page Description */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <Settings className="h-6 w-6 text-primary" />
                <div>
                  <CardTitle>Configure Presentation Modules</CardTitle>
                  <CardDescription>
                    Choose how to present your content to visitors. Each module can be customized with templates, branding, and styling.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
          </Card>

          {/* Module Selection Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {modules.map((module) => {
              const Icon = module.icon;
              return (
                <Card 
                  key={module.id} 
                  className={module.available ? "hover:shadow-lg transition-shadow" : "opacity-60"}
                  data-testid={`card-module-${module.id}`}
                >
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <Icon className="w-8 h-8 text-primary" />
                      <Badge variant={module.available ? "default" : "secondary"}>
                        {module.badge}
                      </Badge>
                    </div>
                    <CardTitle className="mt-4">{module.name}</CardTitle>
                    <CardDescription>{module.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ul className="text-sm space-y-1 text-muted-foreground mb-4">
                      {module.features.map((feature, idx) => (
                        <li key={idx}>• {feature}</li>
                      ))}
                    </ul>
                    <Button
                      className="w-full"
                      disabled={!module.available}
                      onClick={() => navigate(`/staff/projects/${projectId}/configure/${module.id}`)}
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
