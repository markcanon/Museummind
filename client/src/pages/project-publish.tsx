import { useState, useEffect, Fragment } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import BrandedLayout from "@/components/BrandedLayout";
import ProjectWorkflowHeader from "@/components/ProjectWorkflowHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { 
  AlertCircle, 
  MonitorPlay,
  Video,
  Layers,
  Download,
  Share2,
  User,
  PlayCircle,
  Smartphone,
  Grid3X3,
  Code,
  Copy,
  ExternalLink,
  Check,
  ChevronDown,
  ChevronUp,
  MessageSquare,
  X
} from "lucide-react";
import { SiYoutube, SiMeta, SiTiktok } from "react-icons/si";
import type { Project, ContentModule, MobileAppProject } from "@shared/schema";

const POSITIVE_FRICTION_BLUE = "#4a90a4";

interface TemplateRow {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  status: "available" | "coming_soon";
  hasPreview?: boolean; // Can be previewed in popup
  downloadable?: boolean; // Can be downloaded as file
}

const TEMPLATE_ROWS: TemplateRow[] = [
  {
    id: "slideshow",
    name: "Slideshow",
    description: "Image slideshow with Q&A panel",
    icon: <Layers className="w-5 h-5" />,
    status: "available",
    hasPreview: true,
  },
  {
    id: "slideshow-avatar",
    name: "Slideshow with Avatar",
    description: "Image slideshow with AI avatar presenter",
    icon: <User className="w-5 h-5" />,
    status: "available",
    hasPreview: true,
  },
  {
    id: "mobile-app",
    name: "Mobile App",
    description: "Progressive web app for mobile devices",
    icon: <Smartphone className="w-5 h-5" />,
    status: "available",
    hasPreview: true, // Only shows when app exists
  },
  {
    id: "mp4",
    name: "MP4 Video",
    description: "Downloadable video with narration",
    icon: <Video className="w-5 h-5" />,
    status: "available",
    hasPreview: false, // MP4s are downloaded, not previewed
    downloadable: true,
  },
  {
    id: "marketing-avatar",
    name: "Marketing Avatar",
    description: "AI-powered avatar for marketing content",
    icon: <User className="w-5 h-5" />,
    status: "coming_soon",
  },
  {
    id: "simple-query",
    name: "Simple Query Box",
    description: "Embeddable Q&A widget for websites",
    icon: <MessageSquare className="w-5 h-5" />,
    status: "coming_soon",
  },
  {
    id: "developer-api",
    name: "Developer API",
    description: "RESTful API endpoints for custom integrations",
    icon: <Code className="w-5 h-5" />,
    status: "available",
    hasPreview: false,
  },
];

export default function ProjectPublish() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const [activeTab, setActiveTab] = useState("templates");
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [previewPopup, setPreviewPopup] = useState<{ templateId: string; url: string } | null>(null);
  const { toast } = useToast();

  const toggleRowExpanded = (templateId: string) => {
    setExpandedRows(prev => {
      const next = new Set(prev);
      if (next.has(templateId)) {
        next.delete(templateId);
      } else {
        next.add(templateId);
      }
      return next;
    });
  };

  const openPreviewPopup = (templateId: string, url: string) => {
    setPreviewPopup({ templateId, url });
  };

  const closePreviewPopup = () => {
    setPreviewPopup(null);
  };

  const parsedId = id !== undefined ? parseInt(id, 10) : undefined;
  const isValidId = parsedId !== undefined && !isNaN(parsedId) && parsedId > 0;
  const projectId = isValidId ? parsedId : null;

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

  const { data: modules } = useQuery<ContentModule[]>({
    queryKey: ['/api/projects', projectId, 'content-modules'],
    queryFn: async () => {
      const res = await fetch(`/api/projects/${projectId}/content-modules`, { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to fetch modules');
      return res.json();
    },
    enabled: isValidId && !!project,
  });

  const { data: embedToken } = useQuery<{ token: string }>({
    queryKey: ['/api/projects', projectId, 'embed-token'],
    queryFn: async () => {
      const res = await fetch(`/api/projects/${projectId}/embed-token`, {
        method: 'POST',
        credentials: 'include',
      });
      if (!res.ok) throw new Error('Failed to get embed token');
      return res.json();
    },
    enabled: isValidId && !!project,
  });

  const { data: mobileApps } = useQuery<MobileAppProject[]>({
    queryKey: ['/api/projects', projectId, 'mobile-apps'],
    queryFn: async () => {
      const res = await fetch(`/api/projects/${projectId}/mobile-apps`, { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to fetch mobile apps');
      return res.json();
    },
    enabled: isValidId && !!project,
  });

  useEffect(() => {
    if (project?.name) {
      document.title = `Publish - ${project.name} - MuseumMind V2`;
    } else {
      document.title = "Publish - MuseumMind V2";
    }
  }, [project?.name]);

  useEffect(() => {
    if (id !== undefined && !isValidId) {
      navigate("/");
    }
  }, [id, isValidId, navigate]);

  useEffect(() => {
    if (isError) {
      navigate("/");
    }
  }, [isError, navigate]);

  const handleCopyCode = (code: string, codeId: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(codeId);
    toast({ title: "Copied to clipboard" });
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const getEmbedCode = (templateId: string, mobileApp?: MobileAppProject) => {
    const token = embedToken?.token || "YOUR_TOKEN";
    const baseUrl = window.location.origin;
    
    if (templateId === "slideshow") {
      return `<iframe src="${baseUrl}/embed/slideshow/${projectId}/${token}" width="100%" height="600" frameborder="0" allowfullscreen></iframe>`;
    }
    if (templateId === "slideshow-avatar") {
      return `<iframe src="${baseUrl}/embed/slideshow-avatar/${projectId}/${token}" width="100%" height="700" frameborder="0" allowfullscreen></iframe>`;
    }
    if (templateId === "mobile-app" && mobileApp) {
      return `<iframe src="${baseUrl}/mobile/${mobileApp.accessToken}" width="100%" height="700" frameborder="0" allowfullscreen></iframe>`;
    }
    if (templateId === "mp4") {
      return `<!-- MP4 videos can be downloaded and embedded using a standard video tag -->
<video controls width="100%">
  <source src="${baseUrl}/api/projects/${projectId}/mp4/download" type="video/mp4">
</video>`;
    }
    if (templateId === "developer-api") {
      return `// API Endpoints for Project ${projectId}

// Get project data
GET ${baseUrl}/api/public/projects/${projectId}?token=${token}

// Get approved questions
GET ${baseUrl}/api/public/projects/${projectId}/questions?token=${token}

// Ask a question (RAG)
POST ${baseUrl}/api/public/projects/${projectId}/ask?token=${token}
Body: { "question": "Your question here" }

// Get avatar info
GET ${baseUrl}/api/public/projects/${projectId}/avatar?token=${token}`;
    }
    return `<iframe src="${baseUrl}/embed/${templateId}/${projectId}/${token}" width="100%" height="600" frameborder="0" allowfullscreen></iframe>`;
  };

  const getPreviewUrl = (templateId: string) => {
    const token = embedToken?.token || "";
    const baseUrl = window.location.origin;
    
    if (templateId === "slideshow") {
      return `${baseUrl}/embed/slideshow/${projectId}/${token}`;
    }
    if (templateId === "slideshow-avatar") {
      return `${baseUrl}/embed/slideshow-avatar/${projectId}/${token}`;
    }
    if (templateId === "mobile-app") {
      if (mobileApps && mobileApps.length > 0) {
        return `${baseUrl}/mobile/${mobileApps[0].accessToken}`;
      }
      return ""; // No mobile app exists yet
    }
    return "";
  };

  const hasMobileApp = mobileApps && mobileApps.length > 0;

  const getApiCode = (language: "javascript" | "curl" | "python") => {
    const token = embedToken?.token || "YOUR_TOKEN";
    const baseUrl = window.location.origin;
    
    if (language === "javascript") {
      return `// Fetch project data
const response = await fetch("${baseUrl}/api/public/projects/${projectId}?token=${token}");
const project = await response.json();

// Fetch questions
const questionsRes = await fetch("${baseUrl}/api/public/projects/${projectId}/questions?token=${token}");
const questions = await questionsRes.json();

// Ask a question (RAG)
const askRes = await fetch("${baseUrl}/api/public/projects/${projectId}/ask?token=${token}", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ question: "What is this exhibit about?" })
});
const answer = await askRes.json();

// Fetch avatar info
const avatarRes = await fetch("${baseUrl}/api/public/projects/${projectId}/avatar?token=${token}");
const avatar = await avatarRes.json();

// Fetch all videos
const videosRes = await fetch("${baseUrl}/api/public/projects/${projectId}/videos?token=${token}");
const videos = await videosRes.json();`;
    }
    
    if (language === "curl") {
      return `# Fetch project data
curl "${baseUrl}/api/public/projects/${projectId}?token=${token}"

# Fetch questions
curl "${baseUrl}/api/public/projects/${projectId}/questions?token=${token}"

# Ask a question (RAG)
curl -X POST "${baseUrl}/api/public/projects/${projectId}/ask?token=${token}" \\
  -H "Content-Type: application/json" \\
  -d '{"question": "What is this exhibit about?"}'

# Fetch avatar info
curl "${baseUrl}/api/public/projects/${projectId}/avatar?token=${token}"

# Fetch all videos
curl "${baseUrl}/api/public/projects/${projectId}/videos?token=${token}"`;
    }
    
    if (language === "python") {
      return `import requests

BASE_URL = "${baseUrl}"
TOKEN = "${token}"
PROJECT_ID = ${projectId}

# Fetch project data
project = requests.get(f"{BASE_URL}/api/public/projects/{PROJECT_ID}?token={TOKEN}").json()

# Fetch questions
questions = requests.get(f"{BASE_URL}/api/public/projects/{PROJECT_ID}/questions?token={TOKEN}").json()

# Ask a question (RAG)
answer = requests.post(
    f"{BASE_URL}/api/public/projects/{PROJECT_ID}/ask?token={TOKEN}",
    json={"question": "What is this exhibit about?"}
).json()

# Fetch avatar info
avatar = requests.get(f"{BASE_URL}/api/public/projects/{PROJECT_ID}/avatar?token={TOKEN}").json()

# Fetch all videos
videos = requests.get(f"{BASE_URL}/api/public/projects/{PROJECT_ID}/videos?token={TOKEN}").json()`;
    }
    
    return "";
  };

  const [apiCodeLang, setApiCodeLang] = useState<"javascript" | "curl" | "python">("javascript");

  if (id === undefined || projectLoading) {
    return (
      <BrandedLayout>
        <div className="max-w-6xl mx-auto px-6 py-8">
          <Skeleton className="h-32 w-full mb-6" />
          <Skeleton className="h-96 w-full" />
        </div>
      </BrandedLayout>
    );
  }

  if (isError || !project) {
    return (
      <BrandedLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <AlertCircle className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <h2 className="text-xl font-semibold mb-2">Project not found</h2>
            <Button onClick={() => navigate("/")} data-testid="button-back-dashboard">
              Back to Dashboard
            </Button>
          </div>
        </div>
      </BrandedLayout>
    );
  }

  return (
    <BrandedLayout>
      <div className="max-w-6xl mx-auto px-6 py-8">
        <ProjectWorkflowHeader
          currentStep={4}
          projectId={id || ""}
          projectName={project.name}
          showNextButton={false}
        />

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-3" data-testid="publish-tabs">
            <TabsTrigger value="templates" data-testid="tab-templates">
              <Layers className="w-4 h-4 mr-2" />
              Templates
            </TabsTrigger>
            <TabsTrigger value="code" data-testid="tab-code">
              <Code className="w-4 h-4 mr-2" />
              Embed Code
            </TabsTrigger>
            <TabsTrigger value="distribute" data-testid="tab-distribute">
              <Share2 className="w-4 h-4 mr-2" />
              Distribute
            </TabsTrigger>
          </TabsList>

          <TabsContent value="templates" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Layers className="w-5 h-5" />
                  Content Templates
                </CardTitle>
                <CardDescription>
                  Preview and embed your content using different formats
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[250px]">Template</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead className="w-[100px]">Status</TableHead>
                      <TableHead className="w-[280px] text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {TEMPLATE_ROWS.map((template) => {
                      const isExpanded = expandedRows.has(template.id);
                      const mobileApp = template.id === "mobile-app" && mobileApps && mobileApps.length > 0 ? mobileApps[0] : undefined;
                      const previewUrl = getPreviewUrl(template.id);
                      const needsMobileApp = template.id === "mobile-app" && !hasMobileApp;
                      // Show preview button if template supports preview AND has a valid preview URL
                      const showPreview = template.hasPreview && template.status === "available" && previewUrl && previewUrl.length > 0;
                      const embedCode = template.id === "mobile-app" && !mobileApp 
                        ? "<!-- Create a Mobile App first in the Produce stage -->" 
                        : getEmbedCode(template.id, mobileApp);
                      const canEmbed = template.status === "available" && !needsMobileApp;
                      
                      return (
                        <Fragment key={template.id}>
                          <TableRow className="hover-elevate">
                            <TableCell>
                              <div className="flex items-center gap-3">
                                <div
                                  className="p-2 rounded-lg"
                                  style={{ backgroundColor: `${POSITIVE_FRICTION_BLUE}20` }}
                                >
                                  {template.icon}
                                </div>
                                <span className="font-medium">{template.name}</span>
                              </div>
                            </TableCell>
                            <TableCell className="text-muted-foreground">
                              {template.description}
                            </TableCell>
                            <TableCell>
                              {template.status === "coming_soon" ? (
                                <Badge variant="outline">Coming Soon</Badge>
                              ) : needsMobileApp ? (
                                <Badge variant="outline">Create App First</Badge>
                              ) : (
                                <Badge variant="secondary">Available</Badge>
                              )}
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex items-center justify-end gap-2">
                                {template.status === "coming_soon" ? (
                                  <span className="text-muted-foreground text-sm">Coming Soon</span>
                                ) : needsMobileApp ? (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => navigate(`/projects/${projectId}/produce?tab=mobile`)}
                                    data-testid={`button-create-${template.id}`}
                                  >
                                    Create Mobile App
                                  </Button>
                                ) : (
                                  <>
                                    {showPreview && (
                                      <Button
                                        size="sm"
                                        onClick={() => openPreviewPopup(template.id, previewUrl)}
                                        style={{ backgroundColor: POSITIVE_FRICTION_BLUE }}
                                        className="text-white hover:opacity-90"
                                        data-testid={`button-preview-${template.id}`}
                                      >
                                        <PlayCircle className="w-4 h-4 mr-1" />
                                        Preview
                                      </Button>
                                    )}
                                    {template.downloadable && (
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => {
                                          window.open(`/api/projects/${projectId}/mp4/download`, "_blank");
                                        }}
                                        data-testid={`button-download-${template.id}`}
                                      >
                                        <Download className="w-4 h-4 mr-1" />
                                        Download
                                      </Button>
                                    )}
                                    {canEmbed && (
                                      <Button
                                        size="sm"
                                        style={{ backgroundColor: POSITIVE_FRICTION_BLUE }}
                                        className="text-white hover:opacity-90"
                                        onClick={() => toggleRowExpanded(template.id)}
                                        data-testid={`button-embed-${template.id}`}
                                      >
                                        <Code className="w-4 h-4 mr-1" />
                                        Embed Code
                                        {isExpanded ? <ChevronUp className="w-4 h-4 ml-1" /> : <ChevronDown className="w-4 h-4 ml-1" />}
                                      </Button>
                                    )}
                                  </>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                          {isExpanded && canEmbed && (
                            <TableRow>
                              <TableCell colSpan={4} className="bg-muted/50 p-0">
                                <div className="p-4 space-y-3">
                                  <div className="flex items-center justify-between">
                                    <span className="text-sm font-medium">Embed Code</span>
                                    <div className="flex items-center gap-2">
                                      <Button
                                        size="sm"
                                        variant="ghost"
                                        onClick={() => handleCopyCode(embedCode, template.id)}
                                        data-testid={`button-copy-${template.id}`}
                                      >
                                        {copiedCode === template.id ? (
                                          <Check className="w-4 h-4 text-green-600" />
                                        ) : (
                                          <Copy className="w-4 h-4" />
                                        )}
                                        <span className="ml-2">{copiedCode === template.id ? "Copied!" : "Copy"}</span>
                                      </Button>
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => toggleRowExpanded(template.id)}
                                        data-testid={`button-collapse-${template.id}`}
                                      >
                                        <ChevronUp className="w-4 h-4 mr-1" />
                                        Collapse
                                      </Button>
                                    </div>
                                  </div>
                                  <pre className="p-3 bg-muted rounded-lg text-xs whitespace-pre-wrap break-all">
                                    <code>{embedCode}</code>
                                  </pre>
                                </div>
                              </TableCell>
                            </TableRow>
                          )}
                        </Fragment>
                      );
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            {/* Preview Popup */}
            {previewPopup && (
              <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                <div className="bg-background rounded-lg shadow-xl w-[90vw] max-w-4xl h-[80vh] flex flex-col">
                  <div className="flex items-center justify-between p-4 border-b">
                    <h3 className="font-semibold">Preview: {TEMPLATE_ROWS.find(t => t.id === previewPopup.templateId)?.name}</h3>
                    <Button size="icon" variant="ghost" onClick={closePreviewPopup} data-testid="button-close-preview">
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                  <div className="flex-1 p-4">
                    <iframe
                      src={previewPopup.url}
                      className="w-full h-full border rounded-lg"
                      title="Preview"
                    />
                  </div>
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="code" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Code className="w-5 h-5" />
                  Embed Code
                </CardTitle>
                <CardDescription>
                  Copy the embed code to add to your website
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {TEMPLATE_ROWS.filter(t => t.status === "available").map((template) => {
                  const isMobileApp = template.id === "mobile-app";
                  const mobileApp = isMobileApp && mobileApps && mobileApps.length > 0 ? mobileApps[0] : undefined;
                  const needsMobileApp = isMobileApp && !mobileApp;
                  const embedCode = needsMobileApp 
                    ? "<!-- Create a Mobile App first in the Produce stage -->" 
                    : getEmbedCode(template.id, mobileApp);
                  
                  return (
                    <div key={template.id} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label className="flex items-center gap-2">
                          {template.icon}
                          <span>{template.name}</span>
                          {needsMobileApp && (
                            <Badge variant="outline" className="text-xs">Create App First</Badge>
                          )}
                        </Label>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleCopyCode(embedCode, `code-${template.id}`)}
                          disabled={needsMobileApp}
                          data-testid={`button-copy-code-${template.id}`}
                        >
                          {copiedCode === `code-${template.id}` ? (
                            <Check className="w-4 h-4 text-green-600" />
                          ) : (
                            <Copy className="w-4 h-4" />
                          )}
                        </Button>
                      </div>
                      <div className="relative">
                        <pre className={`p-3 bg-muted rounded-lg text-xs overflow-x-auto ${needsMobileApp ? 'opacity-50' : ''}`}>
                          <code>{embedCode}</code>
                        </pre>
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Code className="w-5 h-5" />
                  API Code
                </CardTitle>
                <CardDescription>
                  Access project data programmatically via the public API
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant={apiCodeLang === "javascript" ? "default" : "outline"}
                    onClick={() => setApiCodeLang("javascript")}
                    data-testid="button-api-javascript"
                  >
                    JavaScript
                  </Button>
                  <Button
                    size="sm"
                    variant={apiCodeLang === "curl" ? "default" : "outline"}
                    onClick={() => setApiCodeLang("curl")}
                    data-testid="button-api-curl"
                  >
                    cURL
                  </Button>
                  <Button
                    size="sm"
                    variant={apiCodeLang === "python" ? "default" : "outline"}
                    onClick={() => setApiCodeLang("python")}
                    data-testid="button-api-python"
                  >
                    Python
                  </Button>
                </div>
                <div className="relative">
                  <div className="flex justify-end mb-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleCopyCode(getApiCode(apiCodeLang), `api-${apiCodeLang}`)}
                      data-testid="button-copy-api"
                    >
                      {copiedCode === `api-${apiCodeLang}` ? (
                        <Check className="w-4 h-4 text-green-600" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </Button>
                  </div>
                  <pre className="p-4 bg-muted rounded-lg text-xs overflow-x-auto max-h-96">
                    <code>{getApiCode(apiCodeLang)}</code>
                  </pre>
                </div>
                <div className="text-sm text-muted-foreground space-y-2 pt-4 border-t">
                  <p className="font-medium">Available Endpoints:</p>
                  <ul className="list-disc list-inside space-y-1">
                    <li><code className="text-xs bg-muted px-1 rounded">GET /api/public/projects/:id</code> - Get project details</li>
                    <li><code className="text-xs bg-muted px-1 rounded">GET /api/public/projects/:id/questions</code> - Get all questions</li>
                    <li><code className="text-xs bg-muted px-1 rounded">POST /api/public/projects/:id/ask</code> - Ask a question (RAG)</li>
                    <li><code className="text-xs bg-muted px-1 rounded">GET /api/public/projects/:id/avatar</code> - Get avatar info</li>
                    <li><code className="text-xs bg-muted px-1 rounded">GET /api/public/projects/:id/videos</code> - Get all videos</li>
                  </ul>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="distribute" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Share2 className="w-5 h-5" />
                  Distribution Channels
                </CardTitle>
                <CardDescription>
                  Share your content across platforms (coming soon)
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Card className="p-4 opacity-50">
                    <div className="flex items-center gap-3 mb-3">
                      <SiYoutube className="w-6 h-6 text-red-600" />
                      <span className="font-medium">YouTube</span>
                    </div>
                    <p className="text-sm text-muted-foreground mb-3">
                      Publish videos directly to YouTube
                    </p>
                    <Badge variant="outline">Coming Soon</Badge>
                  </Card>
                  <Card className="p-4 opacity-50">
                    <div className="flex items-center gap-3 mb-3">
                      <SiMeta className="w-6 h-6 text-blue-600" />
                      <span className="font-medium">Meta</span>
                    </div>
                    <p className="text-sm text-muted-foreground mb-3">
                      Share to Facebook and Instagram
                    </p>
                    <Badge variant="outline">Coming Soon</Badge>
                  </Card>
                  <Card className="p-4 opacity-50">
                    <div className="flex items-center gap-3 mb-3">
                      <SiTiktok className="w-6 h-6" />
                      <span className="font-medium">TikTok</span>
                    </div>
                    <p className="text-sm text-muted-foreground mb-3">
                      Create short-form content for TikTok
                    </p>
                    <Badge variant="outline">Coming Soon</Badge>
                  </Card>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Direct Links</CardTitle>
                <CardDescription>
                  Share direct links to your content
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-2">
                  <Input
                    readOnly
                    value={`${window.location.origin}/embed/slideshow/${projectId}/${embedToken?.token || ""}`}
                    data-testid="input-direct-link"
                  />
                  <Button
                    variant="outline"
                    onClick={() => handleCopyCode(
                      `${window.location.origin}/embed/slideshow/${projectId}/${embedToken?.token || ""}`,
                      "direct-link"
                    )}
                    data-testid="button-copy-direct-link"
                  >
                    {copiedCode === "direct-link" ? (
                      <Check className="w-4 h-4 text-green-600" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => window.open(
                      `${window.location.origin}/embed/slideshow/${projectId}/${embedToken?.token || ""}`,
                      "_blank"
                    )}
                    data-testid="button-open-link"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </BrandedLayout>
  );
}

function Label({ children, className }: { children: React.ReactNode; className?: string }) {
  return <label className={`text-sm font-medium ${className || ""}`}>{children}</label>;
}

function Input({ readOnly, value, className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      readOnly={readOnly}
      value={value}
      className={`flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 ${className || ""}`}
      {...props}
    />
  );
}
