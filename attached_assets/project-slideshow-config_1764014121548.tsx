import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import BrandedLayout from "@/components/BrandedLayout";
import SlideshowBrandingSettings from "@/components/SlideshowBrandingSettings";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Layers, Palette, Code2, Check, Copy, CheckCheck } from "lucide-react";

interface Template {
  id: string;
  name: string;
  description: string;
  features: string[];
}

// Wireframe components for template previews
const HorizontalWireframe = () => (
  <svg viewBox="0 0 400 225" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
    <rect width="400" height="225" fill="#ffffff"/>
    {/* Main Container with generous padding */}
    <rect x="15" y="15" width="370" height="195" fill="#f8f9fa" rx="20"/>
    {/* Large Image with rounded corners */}
    <rect x="30" y="30" width="220" height="165" fill="#e5e7eb" rx="20" stroke="#9ca3af" strokeWidth="2"/>
    {/* Side Content Panel */}
    <rect x="270" y="30" width="100" height="165" fill="#ffffff" rx="16"/>
    {/* Content Text Lines */}
    <rect x="280" y="45" width="80" height="10" fill="#d1d5db" rx="5"/>
    <rect x="280" y="65" width="70" height="8" fill="#e5e7eb" rx="4"/>
    <rect x="280" y="80" width="75" height="8" fill="#e5e7eb" rx="4"/>
    {/* Rounded Button */}
    <rect x="280" y="110" width="60" height="28" fill="#3b82f6" rx="14"/>
    {/* Navigation dots at bottom */}
    <circle cx="185" cy="210" r="4" fill="#d1d5db"/>
    <circle cx="200" cy="210" r="4" fill="#3b82f6"/>
    <circle cx="215" cy="210" r="4" fill="#d1d5db"/>
  </svg>
);

const AvatarWireframe = () => (
  <svg viewBox="0 0 400 225" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
    <rect width="400" height="225" fill="#f8f9fa"/>
    
    {/* Main slideshow container - left side */}
    <rect x="20" y="30" width="220" height="170" fill="#e5e7eb" rx="6"/>
    
    {/* Search box at top */}
    <rect x="35" y="45" width="190" height="14" fill="#ffffff" rx="7" stroke="#9ca3af" strokeWidth="1.5"/>
    <circle cx="210" cy="52" r="4" fill="#3b82f6"/>
    
    {/* Main slideshow image */}
    <rect x="60" y="70" width="140" height="80" fill="#ffffff" rx="3" stroke="#9ca3af" strokeWidth="2"/>
    
    {/* Answer box at bottom */}
    <rect x="35" y="160" width="190" height="30" fill="#ffffff" rx="3" stroke="#9ca3af" strokeWidth="1"/>
    <rect x="45" y="167" width="160" height="3" fill="#d1d5db" rx="1"/>
    <rect x="45" y="174" width="140" height="3" fill="#d1d5db" rx="1"/>
    <rect x="45" y="181" width="150" height="3" fill="#d1d5db" rx="1"/>
    
    {/* Floating Avatar Modal - upper right, overlapping */}
    <rect x="240" y="20" width="140" height="140" fill="#ffffff" rx="8" stroke="#3b82f6" strokeWidth="3" filter="url(#shadow)"/>
    
    {/* Avatar circle in modal */}
    <circle cx="310" cy="70" r="35" fill="#e5e7eb" stroke="#3b82f6" strokeWidth="2"/>
    <circle cx="310" cy="65" r="15" fill="#9ca3af"/>
    <path d="M 285 95 Q 310 85 335 95" fill="#9ca3af" stroke="none"/>
    
    {/* Avatar name/text below */}
    <rect x="260" y="115" width="100" height="5" fill="#d1d5db" rx="2"/>
    <rect x="275" y="125" width="70" height="4" fill="#e5e7eb" rx="2"/>
    
    {/* Shadow filter definition */}
    <defs>
      <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="2" dy="2" stdDeviation="3" floodOpacity="0.3"/>
      </filter>
    </defs>
  </svg>
);


export default function ProjectSlideshowConfig() {
  const { projectId } = useParams<{ projectId: string }>();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("template");
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);
  const [copiedSnippet, setCopiedSnippet] = useState<string | null>(null);

  const { data: project } = useQuery<any>({
    queryKey: [`/api/projects/${projectId}`],
  });

  const { data: branding } = useQuery<any>({
    queryKey: [`/api/projects/${projectId}/branding`],
  });

  const copyToClipboard = (code: string, label: string) => {
    navigator.clipboard.writeText(code);
    setCopiedSnippet(label);
    toast({
      title: "Copied!",
      description: `${label} copied to clipboard`,
    });
    setTimeout(() => setCopiedSnippet(null), 2000);
  };

  // Get the current hostname for code snippets
  const hostname = typeof window !== 'undefined' ? window.location.hostname : 'your-museum.app';
  const protocol = typeof window !== 'undefined' ? window.location.protocol : 'https:';

  // Code snippets
  const directLinkUrl = `${protocol}//${hostname}/app/${projectId}`;
  
  const htmlEmbedCode = `<!-- Slideshow Embed -->
<iframe 
  src="${protocol}//${hostname}/app/${projectId}" 
  width="100%" 
  height="600px"
  frameborder="0"
  allowfullscreen
  style="max-width: 1200px; border-radius: 8px;">
</iframe>`;

  const javascriptCode = `<!-- JavaScript Embed (Coming Soon) -->
<div id="museum-slideshow-${projectId}"></div>
<script src="${protocol}//${hostname}/embed.js"></script>
<script>
  MuseumMind.renderSlideshow({
    projectId: "${projectId}",
    container: "#museum-slideshow-${projectId}",
    theme: "auto"
  });
</script>`;

  const apiCode = `// Fetch slideshow data via API
const projectId = "${projectId}";

// Get project metadata
const project = await fetch(\`${protocol}//${hostname}/api/public/projects/\${projectId}\`);
const projectData = await project.json();

// Get branding settings
const branding = await fetch(\`${protocol}//${hostname}/api/public/projects/\${projectId}/branding\`);
const brandingData = await branding.json();

// Get questions and answers
const questions = await fetch(\`${protocol}//${hostname}/api/public/projects/\${projectId}/questions\`);
const questionsData = await questions.json();

console.log("Project:", projectData);
console.log("Branding:", brandingData);
console.log("Questions:", questionsData);`;

  const templates: Template[] = [
    {
      id: "horizontal",
      name: "Horizontal",
      description: "Contemporary design with dynamic layouts and bold visual elements",
      features: [
        "Asymmetric layouts",
        "Slide animations",
        "Modern typography",
        "Bold color accents"
      ],
    },
    {
      id: "avatar",
      name: "Avatar",
      description: "Clean experience with floating avatar panel for personal storytelling",
      features: [
        "Floating avatar modal",
        "Personal storytelling",
        "Clean typography",
        "Content-first design"
      ],
    },
  ];

  // Map template IDs to wireframe components
  const getWireframeComponent = (templateId: string) => {
    switch (templateId) {
      case "horizontal":
        return <HorizontalWireframe />;
      case "avatar":
        return <AvatarWireframe />;
      default:
        return <HorizontalWireframe />;
    }
  };

  const applyTemplateMutation = useMutation({
    mutationFn: async (templateId: string) => {
      const response = await apiRequest("PATCH", `/api/projects/${projectId}`, {
        templateId,
      });
      if (!response.ok) {
        throw new Error("Failed to save template selection");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}`] });
      toast({
        title: "Template Selected",
        description: "Your template choice has been saved",
      });
      setActiveTab("branding");
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to save template selection",
        variant: "destructive",
      });
    },
  });

  return (
    <BrandedLayout>
      <div className="max-w-7xl mx-auto">
        {/* Header with Back Button */}
        <div className="mb-6">
          <Button
            variant="ghost"
            onClick={() => navigate(`/staff/projects/${projectId}/branding`)}
            className="mb-4"
            data-testid="button-back"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Configure
          </Button>
          <div>
            <h1 className="text-3xl font-bold mb-2">Configure Slideshow</h1>
            <p className="text-muted-foreground">
              {project?.projectName || "Loading..."}
            </p>
          </div>
        </div>

        {/* Three-Tab Interface */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="template" data-testid="tab-template">
              <Layers className="w-4 h-4 mr-2" />
              Select Template
            </TabsTrigger>
            <TabsTrigger value="branding" data-testid="tab-branding">
              <Palette className="w-4 h-4 mr-2" />
              Apply Branding
            </TabsTrigger>
            <TabsTrigger value="code" data-testid="tab-code">
              <Code2 className="w-4 h-4 mr-2" />
              Generate Code
            </TabsTrigger>
          </TabsList>

          {/* Tab 1: Select Template */}
          <TabsContent value="template" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Choose a Template</CardTitle>
                <CardDescription>
                  Select a slideshow layout template that best fits your content presentation style
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {templates.map((template) => (
                    <Card
                      key={template.id}
                      className={`relative cursor-pointer transition-all hover:shadow-lg ${
                        selectedTemplate === template.id
                          ? "ring-2 ring-primary"
                          : "hover:ring-1 hover:ring-muted-foreground"
                      }`}
                      onClick={() => setSelectedTemplate(template.id)}
                      data-testid={`card-template-${template.id}`}
                    >
                      <CardHeader className="pb-6">
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex-1 text-center">
                            <h3 className="text-lg font-semibold">{template.name}</h3>
                          </div>
                          {selectedTemplate === template.id && (
                            <Check className="w-5 h-5 text-primary absolute top-4 right-4" data-testid={`check-${template.id}`} />
                          )}
                        </div>
                        {/* Template Preview - Much Larger (50% bigger), no border */}
                        <div className="rounded-lg overflow-hidden" style={{ aspectRatio: '3 / 2', minHeight: '300px' }}>
                          {getWireframeComponent(template.id)}
                        </div>
                      </CardHeader>
                    </Card>
                  ))}
                </div>

                {/* Configure Button */}
                <div className="mt-6 flex justify-end">
                  <Button
                    onClick={() => {
                      if (selectedTemplate) {
                        applyTemplateMutation.mutate(selectedTemplate);
                      }
                    }}
                    disabled={!selectedTemplate || applyTemplateMutation.isPending}
                    data-testid="button-configure-template"
                  >
                    {applyTemplateMutation.isPending ? "Configuring..." : "Configure"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Tab 2: Apply Branding */}
          <TabsContent value="branding" className="space-y-6">
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold mb-2">Apply Branding</h2>
                <p className="text-muted-foreground">
                  Customize colors, logo, and styling for your slideshow presentation
                </p>
              </div>

              {/* Reuse existing SlideshowBrandingSettings component */}
              <SlideshowBrandingSettings projectId={projectId!} />

              {/* Navigate to Code Tab Button */}
              <div className="flex justify-end">
                <Button
                  onClick={() => setActiveTab("code")}
                  data-testid="button-apply-branding"
                >
                  Configure
                </Button>
              </div>
            </div>
          </TabsContent>

          {/* Tab 3: Generate Code */}
          <TabsContent value="code" className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold mb-2">Integration Code Snippets</h2>
              <p className="text-muted-foreground mb-6">
                Choose the integration method that works best for your website
              </p>
            </div>

            {/* 1. Direct Link */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-lg">Direct Link</CardTitle>
                    <CardDescription>
                      Share a direct URL to your slideshow
                    </CardDescription>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => copyToClipboard(directLinkUrl, "Direct Link")}
                    data-testid="button-copy-direct-link"
                  >
                    {copiedSnippet === "Direct Link" ? (
                      <>
                        <CheckCheck className="w-4 h-4 mr-2" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 mr-2" />
                        Copy
                      </>
                    )}
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <pre className="bg-muted p-4 rounded-lg overflow-x-auto text-sm">
                  <code>{directLinkUrl}</code>
                </pre>
              </CardContent>
            </Card>

            {/* 2. HTML Embed */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-lg">HTML Embed (iframe)</CardTitle>
                    <CardDescription>
                      Embed the slideshow in any webpage using an iframe
                    </CardDescription>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => copyToClipboard(htmlEmbedCode, "HTML Embed")}
                    data-testid="button-copy-html-embed"
                  >
                    {copiedSnippet === "HTML Embed" ? (
                      <>
                        <CheckCheck className="w-4 h-4 mr-2" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 mr-2" />
                        Copy
                      </>
                    )}
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <pre className="bg-muted p-4 rounded-lg overflow-x-auto text-sm">
                  <code>{htmlEmbedCode}</code>
                </pre>
              </CardContent>
            </Card>

            {/* 3. JavaScript Snippet */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-lg">JavaScript Integration</CardTitle>
                    <CardDescription>
                      Advanced integration with custom configuration options
                    </CardDescription>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => copyToClipboard(javascriptCode, "JavaScript Snippet")}
                    data-testid="button-copy-javascript"
                  >
                    {copiedSnippet === "JavaScript Snippet" ? (
                      <>
                        <CheckCheck className="w-4 h-4 mr-2" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 mr-2" />
                        Copy
                      </>
                    )}
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <pre className="bg-muted p-4 rounded-lg overflow-x-auto text-sm">
                  <code>{javascriptCode}</code>
                </pre>
                <div className="mt-4 p-3 bg-yellow-50 dark:bg-yellow-950/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
                  <p className="text-sm text-yellow-800 dark:text-yellow-200">
                    <strong>Coming Soon:</strong> JavaScript SDK is currently in development
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* 4. API Integration */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-lg">API Integration</CardTitle>
                    <CardDescription>
                      Build your own custom integration using our REST API
                    </CardDescription>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => copyToClipboard(apiCode, "API Code")}
                    data-testid="button-copy-api"
                  >
                    {copiedSnippet === "API Code" ? (
                      <>
                        <CheckCheck className="w-4 h-4 mr-2" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 mr-2" />
                        Copy
                      </>
                    )}
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <pre className="bg-muted p-4 rounded-lg overflow-x-auto text-sm">
                  <code>{apiCode}</code>
                </pre>
              </CardContent>
            </Card>

            {/* Done Button */}
            <div className="flex justify-end gap-3">
              <Button
                variant="outline"
                onClick={() => navigate(`/staff/projects/${projectId}/branding`)}
                data-testid="button-back-to-configure"
              >
                Back to Configure
              </Button>
              <Button
                onClick={() => navigate(`/staff/projects/${projectId}/distribute`)}
                data-testid="button-go-to-distribute"
              >
                Go to Distribute
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </BrandedLayout>
  );
}
