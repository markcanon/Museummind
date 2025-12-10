import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import BrandedLayout from "@/components/BrandedLayout";
import WizardProgressBar from "@/components/WizardProgressBar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { 
  AlertCircle, 
  MonitorPlay,
  Video,
  Layers,
  Download,
  Share2,
  User,
  ChevronDown,
  ChevronRight,
  PlayCircle,
  Smartphone,
  Grid3X3,
  Code,
  ArrowLeft,
  Eye,
  Copy,
  ExternalLink,
  FolderOpen,
} from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import type { CollectionProject } from "@shared/schema";
import { SiYoutube, SiMeta, SiTiktok, SiGoogle } from "react-icons/si";
import type { Project, ContentModule } from "@shared/schema";

const POSITIVE_FRICTION_BLUE = "#4a90a4";

export default function ProjectDistribute() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const { toast } = useToast();

  const parsedId = id !== undefined ? parseInt(id, 10) : undefined;
  const isValidId = parsedId !== undefined && !isNaN(parsedId) && parsedId > 0;
  const projectId = isValidId ? parsedId : null;

  const [expandedInstructions, setExpandedInstructions] = useState<string | null>(null);
  const [expandedEmbedRow, setExpandedEmbedRow] = useState<string | null>(null);

  useEffect(() => {
    if (id !== undefined && !isValidId) {
      navigate("/");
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

  const { data: modules } = useQuery<ContentModule[]>({
    queryKey: ['/api/projects', projectId, 'content-modules'],
    queryFn: async () => {
      const res = await fetch(`/api/projects/${projectId}/content-modules`, { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to fetch modules');
      return res.json();
    },
    enabled: isValidId && !!project,
  });

  const { data: collections } = useQuery<CollectionProject[]>({
    queryKey: ['/api/projects', projectId, 'collections'],
    queryFn: async () => {
      const res = await fetch(`/api/projects/${projectId}/collections`, { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to fetch collections');
      return res.json();
    },
    enabled: isValidId && !!project,
  });

  useEffect(() => {
    if (isError) {
      navigate("/");
    }
  }, [isError, navigate]);

  const copyEmbedCode = (token: string) => {
    const embedCode = `<iframe src="${window.location.origin}/collection/${token}" width="100%" height="600" frameborder="0"></iframe>`;
    navigator.clipboard.writeText(embedCode);
    toast({ title: "Embed code copied", description: "Paste this into any website" });
  };

  const copyPublicLink = (token: string) => {
    const link = `${window.location.origin}/collection/${token}`;
    navigator.clipboard.writeText(link);
    toast({ title: "Link copied", description: "Share this public link" });
  };

  const openPreviewPopup = (url: string, title: string) => {
    const width = 1024;
    const height = 768;
    const left = (window.screen.width - width) / 2;
    const top = (window.screen.height - height) / 2;
    window.open(
      url,
      title,
      `width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes`
    );
  };

  const toggleEmbedRow = (rowId: string) => {
    setExpandedEmbedRow(expandedEmbedRow === rowId ? null : rowId);
  };

  const copySlideshowEmbed = () => {
    const embedCode = `<iframe src="${window.location.origin}/projects/${projectId}/preview" width="100%" height="600" frameborder="0"></iframe>`;
    navigator.clipboard.writeText(embedCode);
    toast({ title: "Embed code copied", description: "Paste this into any website" });
  };

  const copyMobileAppEmbed = () => {
    const embedCode = `<a href="${window.location.origin}/mobile/preview/${projectId}" target="_blank">Open Mobile App</a>`;
    navigator.clipboard.writeText(embedCode);
    toast({ title: "Mobile app link copied", description: "Share this link for mobile access" });
  };

  const projectModules = modules || [];

  if (id === undefined || projectLoading) {
    return (
      <div className="min-h-screen" style={{ backgroundColor: POSITIVE_FRICTION_BLUE }}>
        <div className="max-w-7xl mx-auto px-6 py-8">
          <Skeleton className="h-16 w-full mb-8 bg-white/20" />
          <Skeleton className="h-64 w-full bg-white/20" />
        </div>
      </div>
    );
  }

  if (isError || !project) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: POSITIVE_FRICTION_BLUE }}>
        <div className="text-center text-white">
          <AlertCircle className="h-12 w-12 mx-auto mb-4" />
          <h2 className="text-xl font-semibold mb-2">Project not found</h2>
          <Button 
            onClick={() => navigate("/")} 
            variant="outline"
            className="bg-white text-gray-900"
            data-testid="button-back-dashboard"
          >
            Back to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  return (
    <BrandedLayout>
      <div className="min-h-screen" style={{ backgroundColor: POSITIVE_FRICTION_BLUE }}>
        <div className="max-w-7xl mx-auto px-6 py-8">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-xl font-semibold text-white">
              Distribute - {project.name}
            </h1>
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                className="bg-white/10 border-white/30 text-white hover:bg-white/20"
                onClick={() => navigate(`/projects/${projectId}/configure`)}
                data-testid="button-back-configure"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Configure
              </Button>
              <Button
                variant="outline"
                className="bg-white/10 border-white/30 text-white hover:bg-white/20"
                onClick={() => navigate("/")}
                data-testid="button-back-projects"
              >
                Back to Projects
              </Button>
            </div>
          </div>

          {/* Wizard Progress Bar */}
          <WizardProgressBar currentStep={5} />

          {/* Module Count */}
          <p className="text-sm text-white/80 mb-6 text-center" data-testid="text-module-count">
            {projectModules.length} module{projectModules.length !== 1 ? "s" : ""} ready to distribute
          </p>

          {/* Tutorial Button */}
          <div className="flex justify-end mb-4">
            <Button 
              variant="outline" 
              size="sm"
              className="bg-white text-gray-900 hover:bg-gray-100"
              onClick={() => window.open(`/projects/${projectId}/preview`, '_blank')}
              data-testid="button-tutorial"
            >
              <PlayCircle className="w-4 h-4 mr-2" />
              Tutorial
            </Button>
          </div>

          {/* Tabs */}
          <Tabs defaultValue="layout" className="w-full">
            <TabsList className="grid w-full grid-cols-2 bg-white/10" data-testid="tabs-distribute">
              <TabsTrigger 
                value="layout" 
                className="text-white data-[state=active]:bg-white data-[state=active]:text-gray-900"
                data-testid="tab-layout"
              >
                <Layers className="w-4 h-4 mr-2" />
                Layout
              </TabsTrigger>
              <TabsTrigger 
                value="integrate" 
                className="text-white data-[state=active]:bg-white data-[state=active]:text-gray-900"
                data-testid="tab-integrate"
              >
                <Share2 className="w-4 h-4 mr-2" />
                Integrate
              </TabsTrigger>
            </TabsList>

            {/* Layout Tab - Template Table */}
            <TabsContent value="layout" className="mt-6">
              <Card className="bg-white border-0" data-testid="card-templates-table">
                <CardHeader>
                  <CardTitle className="text-gray-900">Content Templates</CardTitle>
                  <CardDescription>Preview and get embed codes for your project outputs</CardDescription>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-gray-700">Template</TableHead>
                        <TableHead className="text-gray-700">Description</TableHead>
                        <TableHead className="text-gray-700 text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {/* Slideshow Template */}
                      <TableRow data-testid="row-template-slideshow">
                        <TableCell className="font-medium text-gray-900">
                          <div className="flex items-center gap-2">
                            <MonitorPlay className="w-5 h-5" style={{ color: POSITIVE_FRICTION_BLUE }} />
                            Slideshow Template
                          </div>
                        </TableCell>
                        <TableCell className="text-gray-600 text-sm">
                          Auto-advancing presentation with images and captions
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              className="text-white"
                              style={{ backgroundColor: POSITIVE_FRICTION_BLUE }}
                              onClick={() => openPreviewPopup(`/projects/${projectId}/preview`, 'Slideshow Preview')}
                              data-testid="button-preview-slideshow"
                            >
                              <Eye className="w-4 h-4 mr-2" />
                              Preview
                            </Button>
                            <Button
                              className="text-white"
                              style={{ backgroundColor: POSITIVE_FRICTION_BLUE }}
                              onClick={() => toggleEmbedRow('slideshow')}
                              data-testid="button-embed-slideshow"
                            >
                              <Code className="w-4 h-4 mr-2" />
                              Embed Code
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                      {expandedEmbedRow === 'slideshow' && (
                        <TableRow data-testid="row-embed-slideshow">
                          <TableCell colSpan={3} className="bg-gray-50">
                            <div className="p-4 space-y-3">
                              <p className="text-sm font-medium text-gray-700">Embed Code:</p>
                              <div className="bg-gray-900 rounded-md p-3 font-mono text-sm text-green-400 overflow-x-auto">
                                {`<iframe src="${window.location.origin}/projects/${projectId}/preview" width="100%" height="600" frameborder="0"></iframe>`}
                              </div>
                              <Button onClick={copySlideshowEmbed} variant="outline" size="sm" data-testid="button-copy-slideshow-embed">
                                <Copy className="w-4 h-4 mr-2" />
                                Copy to Clipboard
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      )}

                      {/* Mobile App Template */}
                      <TableRow data-testid="row-template-mobile">
                        <TableCell className="font-medium text-gray-900">
                          <div className="flex items-center gap-2">
                            <Smartphone className="w-5 h-5" style={{ color: POSITIVE_FRICTION_BLUE }} />
                            Mobile App Template
                          </div>
                        </TableCell>
                        <TableCell className="text-gray-600 text-sm">
                          Touch-friendly mobile experience with swipe navigation
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              className="text-white"
                              style={{ backgroundColor: POSITIVE_FRICTION_BLUE }}
                              onClick={() => openPreviewPopup(`/projects/${projectId}/produce?tab=mobile`, 'Mobile App Preview')}
                              data-testid="button-preview-mobile"
                            >
                              <Eye className="w-4 h-4 mr-2" />
                              Preview
                            </Button>
                            <Button
                              className="text-white"
                              style={{ backgroundColor: POSITIVE_FRICTION_BLUE }}
                              onClick={() => toggleEmbedRow('mobile')}
                              data-testid="button-embed-mobile"
                            >
                              <Code className="w-4 h-4 mr-2" />
                              Embed Code
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                      {expandedEmbedRow === 'mobile' && (
                        <TableRow data-testid="row-embed-mobile">
                          <TableCell colSpan={3} className="bg-gray-50">
                            <div className="p-4 space-y-3">
                              <p className="text-sm font-medium text-gray-700">Mobile App Link:</p>
                              <div className="bg-gray-900 rounded-md p-3 font-mono text-sm text-green-400 overflow-x-auto">
                                {`<a href="${window.location.origin}/mobile/preview/${projectId}" target="_blank">Open Mobile App</a>`}
                              </div>
                              <Button onClick={copyMobileAppEmbed} variant="outline" size="sm" data-testid="button-copy-mobile-embed">
                                <Copy className="w-4 h-4 mr-2" />
                                Copy to Clipboard
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      )}

                      {/* MP4 Template */}
                      <TableRow data-testid="row-template-mp4">
                        <TableCell className="font-medium text-gray-900">
                          <div className="flex items-center gap-2">
                            <Video className="w-5 h-5" style={{ color: POSITIVE_FRICTION_BLUE }} />
                            MP4 Video Template
                          </div>
                        </TableCell>
                        <TableCell className="text-gray-600 text-sm">
                          Downloadable video with narration for YouTube, social media
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              className="text-white"
                              style={{ backgroundColor: POSITIVE_FRICTION_BLUE }}
                              onClick={() => navigate(`/projects/${projectId}/produce?tab=mp4`)}
                              data-testid="button-preview-mp4"
                            >
                              <Eye className="w-4 h-4 mr-2" />
                              Preview
                            </Button>
                            <Button
                              variant="outline"
                              onClick={() => toast({ title: "Coming Soon", description: "MP4 download will be available soon" })}
                              data-testid="button-download-mp4"
                            >
                              <Download className="w-4 h-4 mr-2" />
                              Download
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>

                      {/* Collection Templates */}
                      {collections && collections.map((collection) => (
                        <>
                          <TableRow key={collection.id} data-testid={`row-template-collection-${collection.id}`}>
                            <TableCell className="font-medium text-gray-900">
                              <div className="flex items-center gap-2">
                                <FolderOpen className="w-5 h-5" style={{ color: POSITIVE_FRICTION_BLUE }} />
                                Collection: {collection.name}
                              </div>
                            </TableCell>
                            <TableCell className="text-gray-600 text-sm">
                              Filterable image gallery with metadata search
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex items-center justify-end gap-2">
                                <Button
                                  className="text-white"
                                  style={{ backgroundColor: POSITIVE_FRICTION_BLUE }}
                                  onClick={() => openPreviewPopup(`/collection/${collection.accessToken}`, collection.name)}
                                  data-testid={`button-preview-collection-${collection.id}`}
                                >
                                  <Eye className="w-4 h-4 mr-2" />
                                  Preview
                                </Button>
                                <Button
                                  className="text-white"
                                  style={{ backgroundColor: POSITIVE_FRICTION_BLUE }}
                                  onClick={() => toggleEmbedRow(`collection-${collection.id}`)}
                                  data-testid={`button-embed-collection-${collection.id}`}
                                >
                                  <Code className="w-4 h-4 mr-2" />
                                  Embed Code
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                          {expandedEmbedRow === `collection-${collection.id}` && (
                            <TableRow key={`embed-${collection.id}`} data-testid={`row-embed-collection-${collection.id}`}>
                              <TableCell colSpan={3} className="bg-gray-50">
                                <div className="p-4 space-y-3">
                                  <p className="text-sm font-medium text-gray-700">Embed Code:</p>
                                  <div className="bg-gray-900 rounded-md p-3 font-mono text-sm text-green-400 overflow-x-auto">
                                    {`<iframe src="${window.location.origin}/collection/${collection.accessToken}" width="100%" height="600" frameborder="0"></iframe>`}
                                  </div>
                                  <div className="flex gap-2">
                                    <Button onClick={() => copyEmbedCode(collection.accessToken)} variant="outline" size="sm" data-testid={`button-copy-collection-embed-${collection.id}`}>
                                      <Copy className="w-4 h-4 mr-2" />
                                      Copy Embed
                                    </Button>
                                    <Button onClick={() => copyPublicLink(collection.accessToken)} variant="outline" size="sm" data-testid={`button-copy-collection-link-${collection.id}`}>
                                      <ExternalLink className="w-4 h-4 mr-2" />
                                      Copy Link
                                    </Button>
                                  </div>
                                </div>
                              </TableCell>
                            </TableRow>
                          )}
                        </>
                      ))}

                      {/* Marketing Avatar (Placeholder) */}
                      <TableRow data-testid="row-template-marketing-avatar">
                        <TableCell className="font-medium text-gray-900">
                          <div className="flex items-center gap-2">
                            <User className="w-5 h-5" style={{ color: POSITIVE_FRICTION_BLUE }} />
                            Marketing Avatar
                            <Badge variant="outline" className="ml-2 text-xs">Coming Soon</Badge>
                          </div>
                        </TableCell>
                        <TableCell className="text-gray-600 text-sm">
                          AI avatar for promotional videos and marketing content
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="outline"
                              disabled
                              data-testid="button-preview-marketing-avatar"
                            >
                              <Eye className="w-4 h-4 mr-2" />
                              Preview
                            </Button>
                            <Button
                              variant="outline"
                              disabled
                              data-testid="button-embed-marketing-avatar"
                            >
                              <Code className="w-4 h-4 mr-2" />
                              Embed Code
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>

                      {/* Simple Query Box (Placeholder) */}
                      <TableRow data-testid="row-template-query-box">
                        <TableCell className="font-medium text-gray-900">
                          <div className="flex items-center gap-2">
                            <Grid3X3 className="w-5 h-5" style={{ color: POSITIVE_FRICTION_BLUE }} />
                            Simple Query Box
                            <Badge variant="outline" className="ml-2 text-xs">Coming Soon</Badge>
                          </div>
                        </TableCell>
                        <TableCell className="text-gray-600 text-sm">
                          Embeddable search widget for Q&A interactions
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="outline"
                              disabled
                              data-testid="button-preview-query-box"
                            >
                              <Eye className="w-4 h-4 mr-2" />
                              Preview
                            </Button>
                            <Button
                              variant="outline"
                              disabled
                              data-testid="button-embed-query-box"
                            >
                              <Code className="w-4 h-4 mr-2" />
                              Embed Code
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Integrate Tab */}
            <TabsContent value="integrate" className="mt-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* YouTube */}
                <Card className="bg-white border-0" data-testid="card-integrate-youtube">
                  <CardHeader>
                    <div className="flex items-center gap-3">
                      <SiYoutube className="w-8 h-8 text-red-600" />
                      <div>
                        <CardTitle className="text-gray-900">YouTube</CardTitle>
                        <CardDescription>Upload video content</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-gray-600 mb-4">
                      Export your slideshow as an MP4 video and upload directly to your YouTube channel.
                    </p>
                    <div className="bg-gray-50 rounded-lg p-4 mb-4">
                      <h4 className="font-medium text-sm text-gray-900 mb-2">Best practices:</h4>
                      <ul className="text-sm text-gray-600 space-y-1">
                        <li>• Use 1920×1080 HD resolution</li>
                        <li>• Add museum branding overlay</li>
                        <li>• Include chapter markers</li>
                        <li>• Optimize titles & descriptions for SEO</li>
                      </ul>
                    </div>
                    <Collapsible 
                      open={expandedInstructions === 'youtube'}
                      onOpenChange={(open) => setExpandedInstructions(open ? 'youtube' : null)}
                    >
                      <CollapsibleTrigger asChild>
                        <Button variant="ghost" className="w-full justify-between text-sm mb-3" data-testid="button-youtube-instructions">
                          Step-by-Step Instructions
                          {expandedInstructions === 'youtube' ? (
                            <ChevronDown className="h-4 w-4" />
                          ) : (
                            <ChevronRight className="h-4 w-4" />
                          )}
                        </Button>
                      </CollapsibleTrigger>
                      <CollapsibleContent className="space-y-2 text-sm text-gray-600 mb-4">
                        <p>1. Generate an MP4 video from the Layout tab</p>
                        <p>2. Download the video file</p>
                        <p>3. Upload to YouTube Studio</p>
                        <p>4. Add your exhibition link in the description</p>
                      </CollapsibleContent>
                    </Collapsible>
                    <Button 
                      className="w-full text-white"
                      style={{ backgroundColor: POSITIVE_FRICTION_BLUE }}
                      data-testid="button-export-youtube"
                    >
                      <SiYoutube className="w-4 h-4 mr-2" />
                      Export for YouTube
                    </Button>
                  </CardContent>
                </Card>

                {/* Meta Platforms */}
                <Card className="bg-white border-0" data-testid="card-integrate-meta">
                  <CardHeader>
                    <div className="flex items-center gap-3">
                      <SiMeta className="w-8 h-8 text-blue-600" />
                      <div>
                        <CardTitle className="text-gray-900">Meta Platforms</CardTitle>
                        <CardDescription>Instagram & Facebook</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-gray-600 mb-4">
                      Share to Instagram Stories, Reels, Facebook posts, and Stories.
                    </p>
                    <div className="bg-gray-50 rounded-lg p-4 mb-4">
                      <h4 className="font-medium text-sm text-gray-900 mb-2">Format options:</h4>
                      <ul className="text-sm text-gray-600 space-y-1">
                        <li>• Instagram Stories (9:16 vertical)</li>
                        <li>• Instagram Reels (max 90 seconds)</li>
                        <li>• Facebook carousel posts</li>
                        <li>• Collection highlights</li>
                      </ul>
                    </div>
                    <Collapsible 
                      open={expandedInstructions === 'meta'}
                      onOpenChange={(open) => setExpandedInstructions(open ? 'meta' : null)}
                    >
                      <CollapsibleTrigger asChild>
                        <Button variant="ghost" className="w-full justify-between text-sm mb-3" data-testid="button-meta-instructions">
                          Step-by-Step Instructions
                          {expandedInstructions === 'meta' ? (
                            <ChevronDown className="h-4 w-4" />
                          ) : (
                            <ChevronRight className="h-4 w-4" />
                          )}
                        </Button>
                      </CollapsibleTrigger>
                      <CollapsibleContent className="space-y-2 text-sm text-gray-600 mb-4">
                        <p>1. Export Story format videos from the Layout tab</p>
                        <p>2. Download the vertical video files</p>
                        <p>3. Upload to Instagram or Facebook</p>
                        <p>4. Add exhibition hashtags and mentions</p>
                      </CollapsibleContent>
                    </Collapsible>
                    <Button 
                      className="w-full text-white"
                      style={{ backgroundColor: POSITIVE_FRICTION_BLUE }}
                      data-testid="button-export-meta"
                    >
                      <SiMeta className="w-4 h-4 mr-2" />
                      Export for Meta
                    </Button>
                  </CardContent>
                </Card>

                {/* TikTok */}
                <Card className="bg-white border-0" data-testid="card-integrate-tiktok">
                  <CardHeader>
                    <div className="flex items-center gap-3">
                      <SiTiktok className="w-8 h-8 text-black" />
                      <div>
                        <CardTitle className="text-gray-900">TikTok</CardTitle>
                        <CardDescription>Short-form educational content</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-gray-600 mb-4">
                      Reach Gen Z audiences with vertical 9:16 educational content.
                    </p>
                    <div className="bg-gray-50 rounded-lg p-4 mb-4">
                      <h4 className="font-medium text-sm text-gray-900 mb-2">TikTok tips:</h4>
                      <ul className="text-sm text-gray-600 space-y-1">
                        <li>• Max 10 minutes (3 min ideal)</li>
                        <li>• Use trending sounds</li>
                        <li>• Add #LearnOnTikTok hashtag</li>
                        <li>• Include captions for accessibility</li>
                      </ul>
                    </div>
                    <Collapsible 
                      open={expandedInstructions === 'tiktok'}
                      onOpenChange={(open) => setExpandedInstructions(open ? 'tiktok' : null)}
                    >
                      <CollapsibleTrigger asChild>
                        <Button variant="ghost" className="w-full justify-between text-sm mb-3" data-testid="button-tiktok-instructions">
                          Step-by-Step Instructions
                          {expandedInstructions === 'tiktok' ? (
                            <ChevronDown className="h-4 w-4" />
                          ) : (
                            <ChevronRight className="h-4 w-4" />
                          )}
                        </Button>
                      </CollapsibleTrigger>
                      <CollapsibleContent className="space-y-2 text-sm text-gray-600 mb-4">
                        <p>1. Export Story format from Layout tab</p>
                        <p>2. Keep videos under 3 minutes for best engagement</p>
                        <p>3. Upload directly to TikTok app</p>
                        <p>4. Use educational hashtags</p>
                      </CollapsibleContent>
                    </Collapsible>
                    <Button 
                      className="w-full text-white"
                      style={{ backgroundColor: POSITIVE_FRICTION_BLUE }}
                      data-testid="button-export-tiktok"
                    >
                      <SiTiktok className="w-4 h-4 mr-2" />
                      Export for TikTok
                    </Button>
                  </CardContent>
                </Card>

                {/* Google Arts & Culture */}
                <Card className="bg-white border-0" data-testid="card-integrate-google">
                  <CardHeader>
                    <div className="flex items-center gap-3">
                      <SiGoogle className="w-8 h-8 text-blue-500" />
                      <div>
                        <CardTitle className="text-gray-900">Google Arts & Culture</CardTitle>
                        <CardDescription>Global discovery platform</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-gray-600 mb-4">
                      Partner with Google to reach millions through their cultural platform.
                    </p>
                    <div className="bg-gray-50 rounded-lg p-4 mb-4">
                      <h4 className="font-medium text-sm text-gray-900 mb-2">Requirements:</h4>
                      <ul className="text-sm text-gray-600 space-y-1">
                        <li>• High-resolution images (300 DPI+)</li>
                        <li>• Comprehensive metadata</li>
                        <li>• Partnership agreement</li>
                        <li>• Rights clearance documentation</li>
                      </ul>
                    </div>
                    <Collapsible 
                      open={expandedInstructions === 'google'}
                      onOpenChange={(open) => setExpandedInstructions(open ? 'google' : null)}
                    >
                      <CollapsibleTrigger asChild>
                        <Button variant="ghost" className="w-full justify-between text-sm mb-3" data-testid="button-google-instructions">
                          Step-by-Step Instructions
                          {expandedInstructions === 'google' ? (
                            <ChevronDown className="h-4 w-4" />
                          ) : (
                            <ChevronRight className="h-4 w-4" />
                          )}
                        </Button>
                      </CollapsibleTrigger>
                      <CollapsibleContent className="space-y-2 text-sm text-gray-600 mb-4">
                        <p>1. Review Google Arts & Culture partner program</p>
                        <p>2. Prepare high-resolution assets</p>
                        <p>3. Complete metadata templates</p>
                        <p>4. Submit partnership application</p>
                      </CollapsibleContent>
                    </Collapsible>
                    <Button 
                      variant="outline"
                      className="w-full"
                      data-testid="button-learn-google"
                    >
                      <SiGoogle className="w-4 h-4 mr-2" />
                      Learn About Partnership
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </BrandedLayout>
  );
}
