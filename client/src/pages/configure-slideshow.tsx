import { useState, useEffect, useRef } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import BrandedLayout from "@/components/BrandedLayout";
import WizardProgressBar from "@/components/WizardProgressBar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { 
  ArrowLeft,
  Layers,
  Palette,
  Code,
  Check,
  Copy,
  Save,
  Upload,
  Loader2,
} from "lucide-react";
import type { Project } from "@shared/schema";

const POSITIVE_FRICTION_BLUE = "#4a90a4";

interface SlideshowBranding {
  logoUrl?: string;
  logoPlacement: string;
  slideBackgroundColor: string;
  infoPanelBackgroundColor: string;
  accentColor: string;
  iconColor: string;
  buttonColor: string;
  textColor: string;
}

const defaultBranding: SlideshowBranding = {
  logoUrl: "",
  logoPlacement: "top-left",
  slideBackgroundColor: "#5191cd",
  infoPanelBackgroundColor: "#ecedf3",
  accentColor: "#000000",
  iconColor: "#666666",
  buttonColor: "#5191cd",
  textColor: "#000000",
};

export default function ConfigureSlideshow() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  
  const parsedId = id !== undefined ? parseInt(id, 10) : undefined;
  const isValidId = parsedId !== undefined && !isNaN(parsedId) && parsedId > 0;
  const projectId = isValidId ? parsedId : null;

  const [activeTab, setActiveTab] = useState("template");
  const [selectedTemplate, setSelectedTemplate] = useState("horizontal");
  const [branding, setBranding] = useState<SlideshowBranding>(defaultBranding);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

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
      document.title = `Configure Slideshow - ${project.name} - MuseumMind V2`;
    } else {
      document.title = "Configure Slideshow - MuseumMind V2";
    }
  }, [project?.name]);

  useEffect(() => {
    if (isError) {
      navigate("/dashboard");
    }
  }, [isError, navigate]);

  // Load existing branding from project when it loads
  useEffect(() => {
    if (project) {
      let loadedBranding = { ...defaultBranding };
      
      // Load logo URL
      if (project.brandingLogoUrl) {
        loadedBranding.logoUrl = project.brandingLogoUrl;
      }
      
      // Load colorTheme if it exists (stored as JSON string or object)
      if (project.colorTheme) {
        try {
          const colorTheme = typeof project.colorTheme === 'string' 
            ? JSON.parse(project.colorTheme) 
            : project.colorTheme;
          
          if (colorTheme.logoPlacement) loadedBranding.logoPlacement = colorTheme.logoPlacement;
          if (colorTheme.slideBackgroundColor) loadedBranding.slideBackgroundColor = colorTheme.slideBackgroundColor;
          if (colorTheme.infoPanelBackgroundColor) loadedBranding.infoPanelBackgroundColor = colorTheme.infoPanelBackgroundColor;
          if (colorTheme.accentColor) loadedBranding.accentColor = colorTheme.accentColor;
          if (colorTheme.iconColor) loadedBranding.iconColor = colorTheme.iconColor;
          if (colorTheme.buttonColor) loadedBranding.buttonColor = colorTheme.buttonColor;
          if (colorTheme.textColor) loadedBranding.textColor = colorTheme.textColor;
        } catch (e) {
          console.error("Failed to parse colorTheme:", e);
        }
      }
      
      // Fallback to individual fields if colorTheme didn't have them
      if (project.primaryColor && !loadedBranding.accentColor) {
        loadedBranding.accentColor = project.primaryColor;
      }
      if (project.brandingColor && !loadedBranding.buttonColor) {
        loadedBranding.buttonColor = project.brandingColor;
      }
      
      setBranding(loadedBranding);
    }
  }, [project]);

  const saveBrandingMutation = useMutation({
    mutationFn: async (data: SlideshowBranding) => {
      const res = await fetch(`/api/projects/${projectId}/branding`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ template: selectedTemplate, ...data }),
      });
      if (!res.ok) throw new Error('Failed to save branding');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/projects', projectId] });
      toast({ title: "Settings saved successfully" });
    },
    onError: (error: any) => {
      toast({ title: "Failed to save", description: error.message, variant: "destructive" });
    },
  });

  const handleColorChange = (field: keyof SlideshowBranding, value: string) => {
    setBranding((prev) => ({ ...prev, [field]: value }));
  };

  const copyToClipboard = async (text: string, field: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
      toast({ title: "Copied to clipboard" });
    } catch {
      toast({ title: "Failed to copy", variant: "destructive" });
    }
  };

  const getDirectLink = () => {
    const baseUrl = window.location.origin;
    return `${baseUrl}/app/${projectId}`;
  };

  const getIframeCode = () => {
    const url = getDirectLink();
    return `<!-- Slideshow Embed -->
<iframe
  src="${url}"
  width="100%"
  height="600px"
  frameborder="0"
  allowfullscreen
  style="max-width: 1200px; border-radius: 8px;">
</iframe>`;
  };

  const getJsCode = () => {
    const baseUrl = window.location.origin;
    return `<!-- JavaScript Embed (Coming Soon) -->
<div id="museum-slideshow-${projectId}"></div>
<script src="${baseUrl}/embed.js"></script>
<script>
  MuseumMind.renderSlideshow({
    projectId: '${projectId}',
    container: '#museum-slideshow-${projectId}',
    theme: 'auto'
  });
</script>`;
  };

  const getApiCode = () => {
    const baseUrl = window.location.origin;
    const pid = projectId;
    return `// Fetch slideshow data via API
const projectId = '${pid}';

// Get project metadata
const project = await fetch('${baseUrl}/api/public/projects/${pid}');
const projectData = await project.json();

// Get branding settings
const branding = await fetch('${baseUrl}/api/public/projects/${pid}/branding');
const brandingData = await branding.json();

// Get questions and answers
const questions = await fetch('${baseUrl}/api/public/projects/${pid}/questions');
const questionsData = await questions.json();

console.log('Project:', projectData);
console.log('Branding:', brandingData);
console.log('Questions:', questionsData);`;
  };

  if (id === undefined || projectLoading) {
    return (
      <BrandedLayout>
        <div 
          className="min-h-screen -mx-6 -my-6 px-6 py-8 flex items-center justify-center"
          style={{ backgroundColor: POSITIVE_FRICTION_BLUE }}
        >
          <div className="text-center">
            <div className="h-8 w-8 border-4 border-white border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-white">Loading...</p>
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
          {/* Back Link */}
          <Button
            variant="ghost"
            className="text-white hover:bg-white/10 mb-4"
            onClick={() => navigate(`/projects/${projectId}/configure`)}
            data-testid="button-back-configure"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Configure
          </Button>

          {/* Header */}
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-white" data-testid="heading-configure-slideshow">
              Configure Slideshow
            </h1>
            <p className="text-white/80">{project.name}</p>
          </div>

          {/* Progress bar */}
          <WizardProgressBar currentStep={4} className="mb-6" />

          {/* Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <TabsList className="grid w-full grid-cols-3 bg-white">
              <TabsTrigger 
                value="template" 
                className="data-[state=active]:bg-gray-100"
                data-testid="tab-template"
              >
                <Layers className="w-4 h-4 mr-2" />
                Select Template
              </TabsTrigger>
              <TabsTrigger 
                value="branding" 
                className="data-[state=active]:bg-gray-100"
                data-testid="tab-branding"
              >
                <Palette className="w-4 h-4 mr-2" />
                Apply Branding
              </TabsTrigger>
              <TabsTrigger 
                value="code" 
                className="data-[state=active]:bg-gray-100"
                data-testid="tab-code"
              >
                <Code className="w-4 h-4 mr-2" />
                Generate Code
              </TabsTrigger>
            </TabsList>

            {/* Template Selection Tab */}
            <TabsContent value="template">
              <Card className="bg-white border-0">
                <CardHeader>
                  <CardTitle className="text-gray-900">Choose a Template</CardTitle>
                  <CardDescription>
                    Select a slideshow layout template that best fits your content presentation style
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Horizontal Template */}
                    <div
                      className={`relative p-4 rounded-lg border-2 cursor-pointer transition-all ${
                        selectedTemplate === "horizontal"
                          ? "border-blue-500 bg-blue-50"
                          : "border-gray-200 hover:border-gray-300"
                      }`}
                      onClick={() => setSelectedTemplate("horizontal")}
                      data-testid="template-horizontal"
                    >
                      {selectedTemplate === "horizontal" && (
                        <div className="absolute top-2 right-2">
                          <Check className="w-5 h-5 text-blue-500" />
                        </div>
                      )}
                      <h3 className="font-semibold text-gray-900 mb-4">Horizontal</h3>
                      {/* Template Preview */}
                      <div className="bg-gray-100 rounded-lg p-4 aspect-video">
                        <div className="flex h-full gap-4">
                          <div className="flex-1 bg-gray-200 rounded" />
                          <div className="w-1/3 space-y-2">
                            <div className="h-4 bg-gray-300 rounded w-full" />
                            <div className="h-4 bg-gray-300 rounded w-3/4" />
                            <div className="h-4 bg-gray-300 rounded w-1/2" />
                            <div className="mt-4 h-8 rounded w-20" style={{ backgroundColor: POSITIVE_FRICTION_BLUE }} />
                          </div>
                        </div>
                        <div className="flex justify-center mt-3 gap-1">
                          <div className="w-2 h-2 rounded-full bg-gray-400" />
                          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: POSITIVE_FRICTION_BLUE }} />
                          <div className="w-2 h-2 rounded-full bg-gray-400" />
                        </div>
                      </div>
                    </div>

                    {/* Avatar Template */}
                    <div
                      className={`relative p-4 rounded-lg border-2 cursor-pointer transition-all ${
                        selectedTemplate === "avatar"
                          ? "border-blue-500 bg-blue-50"
                          : "border-gray-200 hover:border-gray-300"
                      }`}
                      onClick={() => setSelectedTemplate("avatar")}
                      data-testid="template-avatar"
                    >
                      {selectedTemplate === "avatar" && (
                        <div className="absolute top-2 right-2">
                          <Check className="w-5 h-5 text-blue-500" />
                        </div>
                      )}
                      <h3 className="font-semibold text-gray-900 mb-4 underline">Avatar</h3>
                      {/* Template Preview */}
                      <div className="bg-gray-100 rounded-lg p-4 aspect-video">
                        <div className="flex h-full gap-2">
                          <div className="flex-1 space-y-2">
                            <div className="h-1/2 bg-gray-200 rounded" />
                            <div className="h-1/4 bg-gray-200 rounded" />
                          </div>
                          <div className="w-1/3 border-2 border-blue-400 rounded p-2 flex flex-col items-center justify-center">
                            <div className="w-12 h-12 bg-gray-300 rounded-full mb-2" />
                            <div className="h-3 bg-gray-300 rounded w-full" />
                            <div className="h-3 bg-gray-300 rounded w-3/4 mt-1" />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end mt-6">
                    <Button
                      onClick={() => setActiveTab("branding")}
                      className="text-white"
                      style={{ backgroundColor: POSITIVE_FRICTION_BLUE }}
                      data-testid="button-configure-template"
                    >
                      Configure
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Branding Tab */}
            <TabsContent value="branding">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Branding Controls */}
                <div className="lg:col-span-2 space-y-6">
                  <Card className="bg-white border-0">
                    <CardHeader className="flex flex-row items-center justify-between">
                      <div>
                        <CardTitle className="text-gray-900">Apply Branding</CardTitle>
                        <CardDescription>
                          Customize colors, logo, and styling for your slideshow presentation
                        </CardDescription>
                      </div>
                      <Button
                        onClick={() => saveBrandingMutation.mutate(branding)}
                        disabled={saveBrandingMutation.isPending}
                        className="text-white"
                        style={{ backgroundColor: POSITIVE_FRICTION_BLUE }}
                        data-testid="button-save-branding"
                      >
                        {saveBrandingMutation.isPending ? (
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        ) : (
                          <Save className="w-4 h-4 mr-2" />
                        )}
                        Save Settings
                      </Button>
                    </CardHeader>
                  </Card>

                  <Card className="bg-white border-0">
                    <CardHeader>
                      <CardTitle className="text-lg text-gray-900">Slideshow Branding</CardTitle>
                      <CardDescription>
                        Customize how this slideshow appears to visitors. These settings override museum-wide defaults.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      {/* Logo Upload */}
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label className="flex items-center gap-2 mb-2">
                            <Upload className="w-4 h-4" style={{ color: POSITIVE_FRICTION_BLUE }} />
                            Slideshow Logo
                          </Label>
                          <p className="text-sm text-gray-500 mb-2">Upload a logo for this slideshow (optional)</p>
                          <input
                            ref={logoInputRef}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            data-testid="input-logo"
                          />
                          <Button
                            variant="outline"
                            onClick={() => logoInputRef.current?.click()}
                            data-testid="button-choose-logo"
                          >
                            <Upload className="w-4 h-4 mr-2" />
                            Choose Logo
                          </Button>
                          {branding.logoUrl && (
                            <p className="text-xs text-gray-500 mt-2">Current: {branding.logoUrl}</p>
                          )}
                        </div>
                        <div>
                          <Label className="mb-2 block">Logo Placement</Label>
                          <Select
                            value={branding.logoPlacement}
                            onValueChange={(value) => handleColorChange("logoPlacement", value)}
                          >
                            <SelectTrigger data-testid="select-logo-placement">
                              <SelectValue placeholder="Select placement" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="top-left">Top Left</SelectItem>
                              <SelectItem value="top-right">Top Right</SelectItem>
                              <SelectItem value="bottom-left">Bottom Left</SelectItem>
                              <SelectItem value="bottom-right">Bottom Right</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      {/* Color Pickers - Row 1 */}
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label className="flex items-center gap-2 mb-2">
                            <Palette className="w-4 h-4" style={{ color: POSITIVE_FRICTION_BLUE }} />
                            Slide Background Color
                          </Label>
                          <p className="text-sm text-gray-500 mb-2">Background color behind the slide image</p>
                          <div className="flex items-center gap-2">
                            <input
                              type="color"
                              value={branding.slideBackgroundColor}
                              onChange={(e) => handleColorChange("slideBackgroundColor", e.target.value)}
                              className="w-10 h-10 rounded border cursor-pointer"
                              data-testid="input-slide-bg-color"
                            />
                            <Input
                              value={branding.slideBackgroundColor}
                              onChange={(e) => handleColorChange("slideBackgroundColor", e.target.value)}
                              className="flex-1"
                              data-testid="input-slide-bg-hex"
                            />
                          </div>
                        </div>
                        <div>
                          <Label className="flex items-center gap-2 mb-2">
                            <Palette className="w-4 h-4" style={{ color: POSITIVE_FRICTION_BLUE }} />
                            Info Panel Background
                          </Label>
                          <p className="text-sm text-gray-500 mb-2">Background color for description/answer panel</p>
                          <div className="flex items-center gap-2">
                            <input
                              type="color"
                              value={branding.infoPanelBackgroundColor}
                              onChange={(e) => handleColorChange("infoPanelBackgroundColor", e.target.value)}
                              className="w-10 h-10 rounded border cursor-pointer"
                              data-testid="input-info-bg-color"
                            />
                            <Input
                              value={branding.infoPanelBackgroundColor}
                              onChange={(e) => handleColorChange("infoPanelBackgroundColor", e.target.value)}
                              className="flex-1"
                              data-testid="input-info-bg-hex"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Color Pickers - Row 2 */}
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label className="flex items-center gap-2 mb-2">
                            <Palette className="w-4 h-4" style={{ color: POSITIVE_FRICTION_BLUE }} />
                            Accent Color
                          </Label>
                          <p className="text-sm text-gray-500 mb-2">Color for borders, highlights, and accents</p>
                          <div className="flex items-center gap-2">
                            <input
                              type="color"
                              value={branding.accentColor}
                              onChange={(e) => handleColorChange("accentColor", e.target.value)}
                              className="w-10 h-10 rounded border cursor-pointer"
                              data-testid="input-accent-color"
                            />
                            <Input
                              value={branding.accentColor}
                              onChange={(e) => handleColorChange("accentColor", e.target.value)}
                              className="flex-1"
                              data-testid="input-accent-hex"
                            />
                          </div>
                        </div>
                        <div>
                          <Label className="flex items-center gap-2 mb-2">
                            <Palette className="w-4 h-4" style={{ color: POSITIVE_FRICTION_BLUE }} />
                            Icon Color
                          </Label>
                          <p className="text-sm text-gray-500 mb-2">Color for icons and small UI elements</p>
                          <div className="flex items-center gap-2">
                            <input
                              type="color"
                              value={branding.iconColor}
                              onChange={(e) => handleColorChange("iconColor", e.target.value)}
                              className="w-10 h-10 rounded border cursor-pointer"
                              data-testid="input-icon-color"
                            />
                            <Input
                              value={branding.iconColor}
                              onChange={(e) => handleColorChange("iconColor", e.target.value)}
                              className="flex-1"
                              data-testid="input-icon-hex"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Color Pickers - Row 3 */}
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label className="flex items-center gap-2 mb-2">
                            <Palette className="w-4 h-4" style={{ color: POSITIVE_FRICTION_BLUE }} />
                            Button Color
                          </Label>
                          <p className="text-sm text-gray-500 mb-2">Color for interactive buttons</p>
                          <div className="flex items-center gap-2">
                            <input
                              type="color"
                              value={branding.buttonColor}
                              onChange={(e) => handleColorChange("buttonColor", e.target.value)}
                              className="w-10 h-10 rounded border cursor-pointer"
                              data-testid="input-button-color"
                            />
                            <Input
                              value={branding.buttonColor}
                              onChange={(e) => handleColorChange("buttonColor", e.target.value)}
                              className="flex-1"
                              data-testid="input-button-hex"
                            />
                          </div>
                        </div>
                        <div>
                          <Label className="flex items-center gap-2 mb-2">
                            <Palette className="w-4 h-4" style={{ color: POSITIVE_FRICTION_BLUE }} />
                            Text Color
                          </Label>
                          <p className="text-sm text-gray-500 mb-2">Color for descriptions and answers</p>
                          <div className="flex items-center gap-2">
                            <input
                              type="color"
                              value={branding.textColor}
                              onChange={(e) => handleColorChange("textColor", e.target.value)}
                              className="w-10 h-10 rounded border cursor-pointer"
                              data-testid="input-text-color"
                            />
                            <Input
                              value={branding.textColor}
                              onChange={(e) => handleColorChange("textColor", e.target.value)}
                              className="flex-1"
                              data-testid="input-text-hex"
                            />
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Live Preview */}
                <div className="space-y-4">
                  {/* Slideshow Preview */}
                  <Card className="bg-white border-0" data-testid="card-preview-slideshow">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm text-gray-900">Slideshow Preview</CardTitle>
                      <CardDescription className="text-xs">Background, panel & button colors</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div 
                        className="rounded-lg p-3 text-xs"
                        style={{ backgroundColor: branding.slideBackgroundColor }}
                        data-testid="preview-slideshow-container"
                      >
                        <div className="text-white/70 mb-1">Logo</div>
                        <div 
                          className="rounded p-2 mb-2"
                          style={{ backgroundColor: branding.infoPanelBackgroundColor }}
                        >
                          <div className="text-gray-500 mb-1">Slide Image</div>
                          <div style={{ color: branding.textColor }}>Description text</div>
                          <button 
                            className="mt-1 px-2 py-1 rounded text-white text-xs"
                            style={{ backgroundColor: branding.buttonColor }}
                          >
                            Button
                          </button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Progress Bar Preview */}
                  <Card className="bg-white border-0" data-testid="card-preview-progress">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm text-gray-900">Progress Bar Preview</CardTitle>
                      <CardDescription className="text-xs">Active & inactive step colors</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center gap-1 mb-2">
                        {["Create", "Upload", "Program", "Configure", "Distribute"].map((step, i) => (
                          <div key={step} className="flex-1">
                            <div 
                              className="h-1 rounded"
                              style={{ 
                                backgroundColor: i < 3 ? branding.buttonColor : '#e5e7eb' 
                              }}
                            />
                            <div className="text-xs text-gray-500 mt-1 text-center">{step}</div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Module Card Preview */}
                  <Card className="bg-white border-0" data-testid="card-preview-module">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm text-gray-900">Module Card Preview</CardTitle>
                      <CardDescription className="text-xs">Panel & icon colors</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div 
                        className="rounded-lg p-3 flex items-center gap-2"
                        style={{ backgroundColor: branding.infoPanelBackgroundColor }}
                      >
                        <div 
                          className="w-8 h-8 rounded flex items-center justify-center"
                          style={{ backgroundColor: branding.iconColor + '20' }}
                        >
                          <Layers className="w-4 h-4" style={{ color: branding.iconColor }} />
                        </div>
                        <div className="flex-1 h-3 bg-gray-300 rounded" />
                      </div>
                    </CardContent>
                  </Card>

                  {/* Full Interface Preview */}
                  <Card className="bg-white border-0" data-testid="card-preview-full">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm text-gray-900">Full Interface Preview</CardTitle>
                      <CardDescription className="text-xs">All colors in context</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div 
                        className="rounded-lg p-3"
                        style={{ backgroundColor: branding.infoPanelBackgroundColor }}
                      >
                        <div className="h-12 bg-gray-200 rounded mb-2 flex items-center justify-center text-gray-400 text-xs">
                          Image
                        </div>
                        <div style={{ color: branding.textColor }} className="text-xs mb-1">
                          Description
                        </div>
                        <button 
                          className="px-2 py-1 rounded text-white text-xs"
                          style={{ backgroundColor: branding.accentColor }}
                        >
                          Action
                        </button>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </TabsContent>

            {/* Generate Code Tab */}
            <TabsContent value="code">
              <Card className="bg-white border-0">
                <CardHeader>
                  <CardTitle className="text-gray-900">Integration Code Snippets</CardTitle>
                  <CardDescription>
                    Choose the integration method that works best for your website
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Direct Link */}
                  <div className="border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <h4 className="font-semibold text-gray-900">Direct Link</h4>
                        <p className="text-sm text-gray-500">Share a direct URL to your slideshow</p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => copyToClipboard(getDirectLink(), "direct")}
                        data-testid="button-copy-direct"
                      >
                        {copiedField === "direct" ? <Check className="w-4 h-4 mr-1" /> : <Copy className="w-4 h-4 mr-1" />}
                        Copy
                      </Button>
                    </div>
                    <code className="block bg-gray-100 p-3 rounded text-sm text-gray-800 overflow-x-auto" data-testid="text-code-direct">
                      {getDirectLink()}
                    </code>
                  </div>

                  {/* HTML Embed */}
                  <div className="border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <h4 className="font-semibold text-gray-900">HTML Embed (iframe)</h4>
                        <p className="text-sm text-gray-500">Embed the slideshow in any webpage using an iframe</p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => copyToClipboard(getIframeCode(), "iframe")}
                        data-testid="button-copy-iframe"
                      >
                        {copiedField === "iframe" ? <Check className="w-4 h-4 mr-1" /> : <Copy className="w-4 h-4 mr-1" />}
                        Copy
                      </Button>
                    </div>
                    <pre className="bg-gray-100 p-3 rounded text-sm text-gray-800 overflow-x-auto whitespace-pre-wrap" data-testid="text-code-iframe">
                      {getIframeCode()}
                    </pre>
                  </div>

                  {/* JavaScript Integration */}
                  <div className="border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <h4 className="font-semibold text-gray-900">JavaScript Integration</h4>
                        <p className="text-sm text-gray-500">Advanced integration with custom configuration options</p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => copyToClipboard(getJsCode(), "js")}
                        data-testid="button-copy-js"
                      >
                        {copiedField === "js" ? <Check className="w-4 h-4 mr-1" /> : <Copy className="w-4 h-4 mr-1" />}
                        Copy
                      </Button>
                    </div>
                    <pre className="bg-gray-100 p-3 rounded text-sm text-gray-800 overflow-x-auto whitespace-pre-wrap" data-testid="text-code-js">
                      {getJsCode()}
                    </pre>
                    <div className="mt-2 bg-yellow-50 border border-yellow-200 rounded p-2 text-sm text-yellow-800" data-testid="text-js-coming-soon">
                      Coming Soon: JavaScript SDK is currently in development
                    </div>
                  </div>

                  {/* API Integration */}
                  <div className="border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <h4 className="font-semibold text-gray-900">API Integration</h4>
                        <p className="text-sm text-gray-500">Build your own custom integration using our REST API</p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => copyToClipboard(getApiCode(), "api")}
                        data-testid="button-copy-api"
                      >
                        {copiedField === "api" ? <Check className="w-4 h-4 mr-1" /> : <Copy className="w-4 h-4 mr-1" />}
                        Copy
                      </Button>
                    </div>
                    <pre className="bg-gray-100 p-3 rounded text-sm text-gray-800 overflow-x-auto whitespace-pre-wrap" data-testid="text-code-api">
                      {getApiCode()}
                    </pre>
                  </div>

                  {/* Footer Buttons */}
                  <div className="flex justify-end gap-3 pt-4">
                    <Button
                      variant="outline"
                      onClick={() => navigate(`/projects/${projectId}/configure`)}
                      data-testid="button-back-to-configure"
                    >
                      Back to Configure
                    </Button>
                    <Button
                      className="text-white"
                      style={{ backgroundColor: POSITIVE_FRICTION_BLUE }}
                      onClick={() => navigate(`/projects/${projectId}/distribute`)}
                      data-testid="button-go-distribute"
                    >
                      Go to Distribute
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </BrandedLayout>
  );
}
