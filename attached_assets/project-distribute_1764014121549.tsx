import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  MonitorPlay,
  Video,
  Smartphone,
  Code2,
  Layers,
  Copy,
  Download,
  Youtube,
  Share2,
  Globe,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  User,
  PlayCircle,
} from "lucide-react";
import { SiMeta, SiTiktok, SiGooglecloud } from "react-icons/si";
import BrandedLayout from "@/components/BrandedLayout";
import { useToast } from "@/hooks/use-toast";
import { TutorialModal } from "@/components/TutorialModal";
import ProjectWorkflowHeader from "@/components/ProjectWorkflowHeader";
import { VideoExportDialog } from "@/components/VideoExportDialog";

export default function ProjectDistribute() {
  const { projectId } = useParams<{ projectId: string }>();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [expandedInstructions, setExpandedInstructions] = useState<string | null>(null);
  const [showTutorial, setShowTutorial] = useState(false);
  const [showVideoDialog, setShowVideoDialog] = useState(false);

  const { data: project } = useQuery<any>({
    queryKey: [`/api/projects/${projectId}`],
  });

  const { data: modules = [] } = useQuery<any[]>({
    queryKey: ["/api/content-modules"],
    enabled: !!projectId,
  });

  const projectModules = modules.filter((m: any) => m.projectId === projectId);

  const copyToClipboard = (code: string, label: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(label);
    toast({ title: `${label} copied to clipboard!` });
    setTimeout(() => setCopiedCode(null), 2000);
  };

  // Code examples
  const htmlEmbedCode = `<!-- Embed Slideshow or Video Player -->
<iframe 
  src="https://your-museum.replit.app/embed/${projectId}" 
  width="800" 
  height="600"
  frameborder="0"
  allowfullscreen>
</iframe>`;

  const javascriptWidgetCode = `<!-- JavaScript Widget for Slideshow/Video -->
<div id="museum-content-${projectId}"></div>
<script src="https://your-museum.replit.app/widget.js"></script>
<script>
  MuseumContent.init({
    containerId: 'museum-content-${projectId}',
    projectId: '${projectId}',
    type: 'slideshow', // or 'video' for MP4 playback
    autoplay: true,
    interval: 5000
  });
</script>`;

  const reactComponentCode = `import { MuseumContent } from '@museum/content';

function Exhibition() {
  return (
    <MuseumContent
      projectId="${projectId}"
      type="slideshow" // or "video" for MP4
      autoplay={true}
      interval={5000}
      theme="light"
    />
  );
}`;

  const apiIntegrationCode = `// Fetch content data via API (works for both slideshow and video)
const response = await fetch(
  'https://your-museum.replit.app/api/projects/${projectId}/export'
);
const data = await response.json();

// data.modules contains all images and content for slideshow
// data.videoUrl contains MP4 video URL (if generated)
data.modules.forEach(module => {
  console.log(module.imageUrl, module.contentText);
});`;

  return (
    <BrandedLayout>
      <div className="max-w-7xl mx-auto">
        <ProjectWorkflowHeader
          currentStep={5}
          projectId={projectId!}
          projectName={project?.name}
          showBackButton={true}
          showNextButton={false}
        />

        {/* Tutorial Button */}
        <div className="flex justify-end mb-4">
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => setShowTutorial(true)}
            data-testid="button-tutorial"
          >
            <PlayCircle className="w-4 h-4 mr-2" />
            Tutorial
          </Button>
        </div>

        <p className="text-sm text-muted-foreground mb-8 text-center">
          {projectModules.length} module{projectModules.length !== 1 ? "s" : ""} ready to distribute
        </p>

        <Tabs defaultValue="layout" className="w-full">
          <TabsList className="grid w-full grid-cols-3" data-testid="tabs-export">
            <TabsTrigger value="layout" data-testid="tab-layout">
              <Layers className="w-4 h-4 mr-2" />
              Layout
            </TabsTrigger>
            <TabsTrigger value="code" data-testid="tab-code">
              <Code2 className="w-4 h-4 mr-2" />
              Code
            </TabsTrigger>
            <TabsTrigger value="integrate" data-testid="tab-integrate">
              <Share2 className="w-4 h-4 mr-2" />
              Integrate
            </TabsTrigger>
          </TabsList>

          {/* Layout Tab */}
          <TabsContent value="layout" className="space-y-6 mt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* Slideshow */}
              <Card className="hover:shadow-lg transition-shadow" data-testid="card-layout-slideshow">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <MonitorPlay className="w-8 h-8 text-primary" />
                    <Badge variant="secondary">Interactive</Badge>
                  </div>
                  <CardTitle className="mt-4">Slideshow</CardTitle>
                  <CardDescription>
                    Auto-advancing presentation with images and captions
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="bg-muted rounded-lg p-4 mb-4 border-2 border-dashed">
                    <div className="aspect-video bg-background rounded flex items-center justify-center text-xs text-muted-foreground">
                      [Image → Caption → Next]
                    </div>
                  </div>
                  <ul className="text-sm space-y-1 text-muted-foreground mb-4">
                    <li>• Auto-advance every 5-10 seconds</li>
                    <li>• Manual navigation controls</li>
                    <li>• Fullscreen mode</li>
                    <li>• Responsive design</li>
                  </ul>
                  <div className="flex gap-2">
                    <Button 
                      variant="default" 
                      className="flex-1" 
                      onClick={() => {
                        window.open(
                          `/staff/projects/${projectId}/slideshow-preview`,
                          'slideshowPreview',
                          'width=1200,height=800,resizable=yes,scrollbars=yes,toolbar=no,menubar=no,location=no'
                        );
                      }}
                      data-testid="button-preview-slideshow"
                    >
                      <MonitorPlay className="w-4 h-4 mr-2" />
                      Preview
                    </Button>
                    <Button variant="outline" className="flex-1" data-testid="button-export-slideshow">
                      <Download className="w-4 h-4 mr-2" />
                      Export
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Slideshow with Video Avatar */}
              <Card className="hover:shadow-lg transition-shadow border-2 border-primary/20" data-testid="card-layout-slideshow-avatar">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="relative">
                      <MonitorPlay className="w-8 h-8 text-primary" />
                      <User className="w-4 h-4 text-primary absolute -bottom-1 -right-1 bg-background rounded-full" />
                    </div>
                    <Badge className="bg-gradient-to-r from-purple-500 to-pink-500 text-white">AI Avatar</Badge>
                  </div>
                  <CardTitle className="mt-4">Slideshow with Video Avatar</CardTitle>
                  <CardDescription>
                    AI-powered talking avatar presents your content
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="bg-muted rounded-lg p-4 mb-4 border-2 border-dashed border-primary/30">
                    <div className="aspect-video bg-background rounded flex items-center justify-center text-xs text-muted-foreground">
                      [👤 Avatar + Image → Next]
                    </div>
                  </div>
                  <ul className="text-sm space-y-1 text-muted-foreground mb-4">
                    <li>• HeyGen AI avatar narration</li>
                    <li>• 150-180 word scripts (60s videos)</li>
                    <li>• 90% pre-generated content</li>
                    <li>• Natural voice synthesis</li>
                  </ul>
                  <Button variant="outline" className="w-full border-primary/50" data-testid="button-export-slideshow-avatar">
                    <Download className="w-4 h-4 mr-2" />
                    Generate with Avatar
                  </Button>
                </CardContent>
              </Card>

              {/* MP4 Video */}
              <Card className="hover:shadow-lg transition-shadow" data-testid="card-layout-video">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <Video className="w-8 h-8 text-primary" />
                    <Badge variant="secondary">Video</Badge>
                  </div>
                  <CardTitle className="mt-4">MP4 Video</CardTitle>
                  <CardDescription>
                    Downloadable video file for YouTube, social media
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="bg-muted rounded-lg p-4 mb-4 border-2 border-dashed">
                    <div className="aspect-video bg-background rounded flex items-center justify-center text-xs text-muted-foreground">
                      [▶ Video Timeline]
                    </div>
                  </div>
                  <ul className="text-sm space-y-1 text-muted-foreground mb-4">
                    <li>• 720p/1080p HD quality</li>
                    <li>• Configurable duration per slide</li>
                    <li>• AI voice narration</li>
                    <li>• Museum branding overlay</li>
                  </ul>
                  <Button 
                    variant="outline" 
                    className="w-full" 
                    onClick={() => setShowVideoDialog(true)}
                    data-testid="button-export-video"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Generate MP4
                  </Button>
                </CardContent>
              </Card>

              {/* PWA Mobile App */}
              <Card className="hover:shadow-lg transition-shadow" data-testid="card-layout-pwa">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <Smartphone className="w-8 h-8 text-primary" />
                    <Badge variant="secondary">App</Badge>
                  </div>
                  <CardTitle className="mt-4">PWA Mobile App</CardTitle>
                  <CardDescription>
                    Progressive web app installable on any device
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="bg-muted rounded-lg p-4 mb-4 border-2 border-dashed">
                    <div className="aspect-[9/16] bg-background rounded max-w-[120px] mx-auto flex items-center justify-center text-xs text-muted-foreground">
                      [📱 App]
                    </div>
                  </div>
                  <ul className="text-sm space-y-1 text-muted-foreground mb-4">
                    <li>• Works offline</li>
                    <li>• Add to home screen</li>
                    <li>• Push notifications</li>
                    <li>• Cross-platform</li>
                  </ul>
                  <Button variant="outline" className="w-full" data-testid="button-export-pwa">
                    <Download className="w-4 h-4 mr-2" />
                    Generate PWA
                  </Button>
                </CardContent>
              </Card>

              {/* PWA Mobile App with Video Avatar */}
              <Card className="hover:shadow-lg transition-shadow border-2 border-primary/20" data-testid="card-layout-pwa-avatar">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="relative">
                      <Smartphone className="w-8 h-8 text-primary" />
                      <User className="w-4 h-4 text-primary absolute -bottom-1 -right-1 bg-background rounded-full" />
                    </div>
                    <Badge className="bg-gradient-to-r from-purple-500 to-pink-500 text-white">AI Avatar</Badge>
                  </div>
                  <CardTitle className="mt-4">PWA Mobile App with Avatar</CardTitle>
                  <CardDescription>
                    Mobile app featuring AI avatar video guides
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="bg-muted rounded-lg p-4 mb-4 border-2 border-dashed border-primary/30">
                    <div className="aspect-[9/16] bg-background rounded max-w-[120px] mx-auto flex items-center justify-center text-xs text-muted-foreground">
                      [📱 👤]
                    </div>
                  </div>
                  <ul className="text-sm space-y-1 text-muted-foreground mb-4">
                    <li>• HeyGen avatar video guides</li>
                    <li>• Offline video playback</li>
                    <li>• Interactive Q&A responses</li>
                    <li>• Multi-language support</li>
                  </ul>
                  <Button variant="outline" className="w-full border-primary/50" data-testid="button-export-pwa-avatar">
                    <Download className="w-4 h-4 mr-2" />
                    Generate PWA + Avatar
                  </Button>
                </CardContent>
              </Card>

              {/* Interactive Gallery */}
              <Card className="hover:shadow-lg transition-shadow" data-testid="card-layout-gallery">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <Layers className="w-8 h-8 text-primary" />
                    <Badge variant="secondary">Web</Badge>
                  </div>
                  <CardTitle className="mt-4">Interactive Gallery</CardTitle>
                  <CardDescription>
                    Grid-based browsable gallery with lightbox
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="bg-muted rounded-lg p-4 mb-4 border-2 border-dashed">
                    <div className="grid grid-cols-3 gap-1">
                      {[1, 2, 3, 4, 5, 6].map((i) => (
                        <div key={i} className="aspect-square bg-background rounded"></div>
                      ))}
                    </div>
                  </div>
                  <ul className="text-sm space-y-1 text-muted-foreground mb-4">
                    <li>• Click to expand images</li>
                    <li>• Keyboard navigation</li>
                    <li>• Lazy loading</li>
                    <li>• SEO optimized</li>
                  </ul>
                  <Button variant="outline" className="w-full" data-testid="button-export-gallery">
                    <Download className="w-4 h-4 mr-2" />
                    Export Gallery
                  </Button>
                </CardContent>
              </Card>

              {/* Embed Widget */}
              <Card className="hover:shadow-lg transition-shadow" data-testid="card-layout-widget">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <Code2 className="w-8 h-8 text-primary" />
                    <Badge variant="secondary">Embed</Badge>
                  </div>
                  <CardTitle className="mt-4">Embed Widget</CardTitle>
                  <CardDescription>
                    Drop-in widget for any website
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="bg-muted rounded-lg p-4 mb-4 border-2 border-dashed">
                    <div className="bg-background rounded p-2 text-xs font-mono text-muted-foreground">
                      &lt;script src="..."&gt;
                    </div>
                  </div>
                  <ul className="text-sm space-y-1 text-muted-foreground mb-4">
                    <li>• One-line integration</li>
                    <li>• Customizable styling</li>
                    <li>• No backend required</li>
                    <li>• Auto-updates content</li>
                  </ul>
                  <Button variant="outline" className="w-full" data-testid="button-export-widget">
                    <Code2 className="w-4 h-4 mr-2" />
                    Get Embed Code
                  </Button>
                </CardContent>
              </Card>

              {/* Story Format */}
              <Card className="hover:shadow-lg transition-shadow" data-testid="card-layout-story">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <MonitorPlay className="w-8 h-8 text-primary" />
                    <Badge variant="secondary">Social</Badge>
                  </div>
                  <CardTitle className="mt-4">Story Format</CardTitle>
                  <CardDescription>
                    Vertical 9:16 format for Instagram, TikTok
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="bg-muted rounded-lg p-4 mb-4 border-2 border-dashed">
                    <div className="aspect-[9/16] bg-background rounded max-w-[120px] mx-auto flex items-center justify-center text-xs text-muted-foreground">
                      [Story]
                    </div>
                  </div>
                  <ul className="text-sm space-y-1 text-muted-foreground mb-4">
                    <li>• 1080x1920 vertical</li>
                    <li>• Tap to advance</li>
                    <li>• Auto-sized text</li>
                    <li>• Platform-optimized</li>
                  </ul>
                  <Button variant="outline" className="w-full" data-testid="button-export-story">
                    <Download className="w-4 h-4 mr-2" />
                    Export Stories
                  </Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Code Tab */}
          <TabsContent value="code" className="space-y-6 mt-6">
            <Card data-testid="card-code-html">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Code2 className="w-5 h-5" />
                  HTML Embed Code
                </CardTitle>
                <CardDescription>
                  Use an iframe to embed your slideshow or video player on any website
                </CardDescription>
              </CardHeader>
              <CardContent>
                <pre className="bg-muted p-4 rounded-lg overflow-x-auto text-sm">
                  <code>{htmlEmbedCode}</code>
                </pre>
                <Button
                  variant="outline"
                  className="mt-4"
                  onClick={() => copyToClipboard(htmlEmbedCode, "HTML Embed Code")}
                  data-testid="button-copy-html"
                >
                  {copiedCode === "HTML Embed Code" ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 mr-2" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 mr-2" />
                      Copy Code
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>

            <Card data-testid="card-code-javascript">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Code2 className="w-5 h-5" />
                  JavaScript Widget
                </CardTitle>
                <CardDescription>
                  Drop-in widget for slideshow or video playback with customization options
                </CardDescription>
              </CardHeader>
              <CardContent>
                <pre className="bg-muted p-4 rounded-lg overflow-x-auto text-sm">
                  <code>{javascriptWidgetCode}</code>
                </pre>
                <Button
                  variant="outline"
                  className="mt-4"
                  onClick={() => copyToClipboard(javascriptWidgetCode, "JavaScript Widget")}
                  data-testid="button-copy-javascript"
                >
                  {copiedCode === "JavaScript Widget" ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 mr-2" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 mr-2" />
                      Copy Code
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>

            <Card data-testid="card-code-react">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Code2 className="w-5 h-5" />
                  React Component
                </CardTitle>
                <CardDescription>
                  Import as a React component supporting slideshow and video playback
                </CardDescription>
              </CardHeader>
              <CardContent>
                <pre className="bg-muted p-4 rounded-lg overflow-x-auto text-sm">
                  <code>{reactComponentCode}</code>
                </pre>
                <Button
                  variant="outline"
                  className="mt-4"
                  onClick={() => copyToClipboard(reactComponentCode, "React Component")}
                  data-testid="button-copy-react"
                >
                  {copiedCode === "React Component" ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 mr-2" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 mr-2" />
                      Copy Code
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>

            <Card data-testid="card-code-api">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Code2 className="w-5 h-5" />
                  API Integration
                </CardTitle>
                <CardDescription>
                  Direct API access to fetch content data and video URLs programmatically
                </CardDescription>
              </CardHeader>
              <CardContent>
                <pre className="bg-muted p-4 rounded-lg overflow-x-auto text-sm">
                  <code>{apiIntegrationCode}</code>
                </pre>
                <Button
                  variant="outline"
                  className="mt-4"
                  onClick={() => copyToClipboard(apiIntegrationCode, "API Integration")}
                  data-testid="button-copy-api"
                >
                  {copiedCode === "API Integration" ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 mr-2" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 mr-2" />
                      Copy Code
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Integrate Tab */}
          <TabsContent value="integrate" className="space-y-6 mt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* YouTube */}
              <Card className="hover:shadow-lg transition-shadow" data-testid="card-integrate-youtube">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <Youtube className="w-8 h-8 text-red-600" />
                    <div>
                      <CardTitle>YouTube</CardTitle>
                      <CardDescription>Upload video content</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    Export your slideshow as an MP4 video and upload directly to your YouTube channel.
                  </p>
                  <div className="bg-muted p-3 rounded text-sm space-y-2">
                    <p className="font-semibold">Best practices:</p>
                    <ul className="space-y-1 ml-4 list-disc text-muted-foreground">
                      <li>Use 1920x1080 HD resolution</li>
                      <li>Add museum branding overlay</li>
                      <li>Include chapter markers</li>
                      <li>Optimize titles & descriptions for SEO</li>
                    </ul>
                  </div>
                  
                  <Collapsible
                    open={expandedInstructions === "youtube"}
                    onOpenChange={(open) => setExpandedInstructions(open ? "youtube" : null)}
                  >
                    <CollapsibleTrigger asChild>
                      <Button variant="outline" className="w-full justify-between" data-testid="button-toggle-youtube-instructions">
                        <span>Step-by-Step Instructions</span>
                        {expandedInstructions === "youtube" ? (
                          <ChevronDown className="w-4 h-4" />
                        ) : (
                          <ChevronRight className="w-4 h-4" />
                        )}
                      </Button>
                    </CollapsibleTrigger>
                    <CollapsibleContent className="mt-3">
                      <div className="bg-background border rounded-lg p-4 text-sm space-y-3">
                        <div>
                          <p className="font-semibold mb-2">1. Export Your Video</p>
                          <p className="text-muted-foreground">Click "Export for YouTube" above to generate your MP4 video file. This may take a few minutes depending on the number of slides.</p>
                        </div>
                        <div>
                          <p className="font-semibold mb-2">2. Sign In to YouTube Studio</p>
                          <p className="text-muted-foreground">Go to <a href="https://studio.youtube.com" target="_blank" className="text-primary underline">studio.youtube.com</a> and sign in with your museum's YouTube account.</p>
                        </div>
                        <div>
                          <p className="font-semibold mb-2">3. Upload Video</p>
                          <p className="text-muted-foreground">Click "Create" → "Upload videos" and select your downloaded MP4 file.</p>
                        </div>
                        <div>
                          <p className="font-semibold mb-2">4. Add Video Details</p>
                          <ul className="text-muted-foreground ml-4 list-disc space-y-1">
                            <li>Title: Include artist/exhibition name and museum</li>
                            <li>Description: Add context, dates, and museum website link</li>
                            <li>Tags: Add relevant keywords (artist name, art movement, museum name)</li>
                            <li>Thumbnail: Upload a custom thumbnail featuring your best artwork</li>
                          </ul>
                        </div>
                        <div>
                          <p className="font-semibold mb-2">5. Set Visibility</p>
                          <p className="text-muted-foreground">Choose Public (discoverable), Unlisted (only with link), or Schedule for a specific date/time.</p>
                        </div>
                        <div>
                          <p className="font-semibold mb-2">6. Add to Playlists</p>
                          <p className="text-muted-foreground">Organize into playlists like "Current Exhibitions", "Artist Spotlights", or "Collection Highlights" for better discoverability.</p>
                        </div>
                      </div>
                    </CollapsibleContent>
                  </Collapsible>
                  
                  <Button className="w-full" data-testid="button-integrate-youtube">
                    <Youtube className="w-4 h-4 mr-2" />
                    Export for YouTube
                  </Button>
                </CardContent>
              </Card>

              {/* Meta (Instagram & Facebook) */}
              <Card className="hover:shadow-lg transition-shadow" data-testid="card-integrate-meta">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <SiMeta className="w-8 h-8 text-blue-600" />
                    <div>
                      <CardTitle>Meta Platforms</CardTitle>
                      <CardDescription>Instagram & Facebook</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    Share to Instagram Stories, Reels, Facebook posts, and Stories.
                  </p>
                  <div className="bg-muted p-3 rounded text-sm space-y-2">
                    <p className="font-semibold">Format options:</p>
                    <ul className="space-y-1 ml-4 list-disc text-muted-foreground">
                      <li>Instagram Stories (9:16 vertical)</li>
                      <li>Instagram Reels (max 90 seconds)</li>
                      <li>Facebook carousel posts</li>
                      <li>Collection highlights</li>
                    </ul>
                  </div>
                  
                  <Collapsible
                    open={expandedInstructions === "meta"}
                    onOpenChange={(open) => setExpandedInstructions(open ? "meta" : null)}
                  >
                    <CollapsibleTrigger asChild>
                      <Button variant="outline" className="w-full justify-between" data-testid="button-toggle-meta-instructions">
                        <span>Step-by-Step Instructions</span>
                        {expandedInstructions === "meta" ? (
                          <ChevronDown className="w-4 h-4" />
                        ) : (
                          <ChevronRight className="w-4 h-4" />
                        )}
                      </Button>
                    </CollapsibleTrigger>
                    <CollapsibleContent className="mt-3">
                      <div className="bg-background border rounded-lg p-4 text-sm space-y-3">
                        <div className="border-b pb-3">
                          <p className="font-semibold text-base mb-2">Instagram Stories & Reels</p>
                        </div>
                        <div>
                          <p className="font-semibold mb-2">1. Export Vertical Format</p>
                          <p className="text-muted-foreground">Click "Export for Meta" and select "Instagram Stories (9:16)" format. Download the vertical video files.</p>
                        </div>
                        <div>
                          <p className="font-semibold mb-2">2. Open Instagram App</p>
                          <p className="text-muted-foreground">On mobile, tap the "+" icon → "Story" or "Reel" depending on your choice.</p>
                        </div>
                        <div>
                          <p className="font-semibold mb-2">3. Upload Content</p>
                          <ul className="text-muted-foreground ml-4 list-disc space-y-1">
                            <li>For Stories: Swipe up to upload each slide, add stickers/text, post to Story</li>
                            <li>For Reels: Upload full video, add music/effects, add captions for accessibility</li>
                            <li>Use hashtags: #MuseumFromHome, #ArtHistory, #[ArtistName], #[MuseumName]</li>
                          </ul>
                        </div>
                        <div>
                          <p className="font-semibold mb-2">4. Save to Highlights</p>
                          <p className="text-muted-foreground">After 24 hours, save Stories to permanent Highlights like "Exhibitions", "Collection", or specific artist names.</p>
                        </div>
                        
                        <div className="border-b pb-3 pt-2">
                          <p className="font-semibold text-base mb-2">Facebook Posts</p>
                        </div>
                        <div>
                          <p className="font-semibold mb-2">1. Choose Format</p>
                          <p className="text-muted-foreground">Export as individual images for carousel posts, or as video for single video post.</p>
                        </div>
                        <div>
                          <p className="font-semibold mb-2">2. Create Post on Facebook</p>
                          <p className="text-muted-foreground">Go to your museum's Facebook Page → Create post → Upload images/video.</p>
                        </div>
                        <div>
                          <p className="font-semibold mb-2">3. Write Engaging Caption</p>
                          <ul className="text-muted-foreground ml-4 list-disc space-y-1">
                            <li>Include exhibition/artist context and dates</li>
                            <li>Add a call-to-action (visit, learn more, share)</li>
                            <li>Tag relevant pages/organizations</li>
                            <li>Include museum website link</li>
                          </ul>
                        </div>
                        <div>
                          <p className="font-semibold mb-2">4. Boost Post (Optional)</p>
                          <p className="text-muted-foreground">Use Facebook Ads Manager to promote to targeted audiences (art lovers, local visitors, specific demographics).</p>
                        </div>
                      </div>
                    </CollapsibleContent>
                  </Collapsible>
                  
                  <Button className="w-full" data-testid="button-integrate-meta">
                    <SiMeta className="w-4 h-4 mr-2" />
                    Export for Meta
                  </Button>
                </CardContent>
              </Card>

              {/* TikTok */}
              <Card className="hover:shadow-lg transition-shadow" data-testid="card-integrate-tiktok">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <SiTiktok className="w-8 h-8" />
                    <div>
                      <CardTitle>TikTok</CardTitle>
                      <CardDescription>Short-form educational content</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    Reach Gen Z audiences with vertical 9:16 educational content.
                  </p>
                  <div className="bg-muted p-3 rounded text-sm space-y-2">
                    <p className="font-semibold">TikTok tips:</p>
                    <ul className="space-y-1 ml-4 list-disc text-muted-foreground">
                      <li>Max 10 minutes (3 min ideal)</li>
                      <li>Use trending sounds</li>
                      <li>Add #LearnOnTikTok hashtag</li>
                      <li>Include captions for accessibility</li>
                    </ul>
                  </div>
                  
                  <Collapsible
                    open={expandedInstructions === "tiktok"}
                    onOpenChange={(open) => setExpandedInstructions(open ? "tiktok" : null)}
                  >
                    <CollapsibleTrigger asChild>
                      <Button variant="outline" className="w-full justify-between" data-testid="button-toggle-tiktok-instructions">
                        <span>Step-by-Step Instructions</span>
                        {expandedInstructions === "tiktok" ? (
                          <ChevronDown className="w-4 h-4" />
                        ) : (
                          <ChevronRight className="w-4 h-4" />
                        )}
                      </Button>
                    </CollapsibleTrigger>
                    <CollapsibleContent className="mt-3">
                      <div className="bg-background border rounded-lg p-4 text-sm space-y-3">
                        <div>
                          <p className="font-semibold mb-2">1. Export Vertical Video</p>
                          <p className="text-muted-foreground">Click "Export for TikTok" and select vertical 9:16 format. Keep videos under 3 minutes for maximum engagement.</p>
                        </div>
                        <div>
                          <p className="font-semibold mb-2">2. Open TikTok App</p>
                          <p className="text-muted-foreground">On mobile, tap the "+" icon at the bottom center to create a new video.</p>
                        </div>
                        <div>
                          <p className="font-semibold mb-2">3. Upload Your Video</p>
                          <p className="text-muted-foreground">Tap "Upload" → Select your exported video file → Trim if needed → Tap "Next".</p>
                        </div>
                        <div>
                          <p className="font-semibold mb-2">4. Add Enhancements</p>
                          <ul className="text-muted-foreground ml-4 list-disc space-y-1">
                            <li>Sounds: Add classical music or trending educational sounds</li>
                            <li>Text: Add on-screen titles/captions for key facts</li>
                            <li>Stickers: Use sparingly to highlight dates or artist names</li>
                            <li>Effects: Keep minimal to maintain professional museum tone</li>
                          </ul>
                        </div>
                        <div>
                          <p className="font-semibold mb-2">5. Write Caption & Add Hashtags</p>
                          <ul className="text-muted-foreground ml-4 list-disc space-y-1">
                            <li>Start with a hook: "Did you know..." or "Fun fact..."</li>
                            <li>Essential hashtags: #LearnOnTikTok #ArtHistory #Museum #[ArtistName]</li>
                            <li>Trending hashtags: Check TikTok's Discover page for relevant trends</li>
                            <li>Museum hashtag: Create your own branded hashtag</li>
                          </ul>
                        </div>
                        <div>
                          <p className="font-semibold mb-2">6. Enable Auto-Captions</p>
                          <p className="text-muted-foreground">Tap "Captions" to auto-generate subtitles for accessibility. Edit for accuracy.</p>
                        </div>
                        <div>
                          <p className="font-semibold mb-2">7. Set Cover Image</p>
                          <p className="text-muted-foreground">Choose a striking frame from your video that showcases the artwork clearly.</p>
                        </div>
                        <div>
                          <p className="font-semibold mb-2">8. Post & Engage</p>
                          <p className="text-muted-foreground">Tap "Post" → Reply to comments within first hour → Pin educational comments → Share to other platforms.</p>
                        </div>
                        <div className="bg-muted p-3 rounded">
                          <p className="font-semibold mb-1">Pro Tip:</p>
                          <p className="text-muted-foreground text-xs">60% of Gen Z use TikTok as a search engine. Optimize your captions with natural language questions people might search like "Who painted [artwork]?" or "What is [art movement]?"</p>
                        </div>
                      </div>
                    </CollapsibleContent>
                  </Collapsible>
                  
                  <Button className="w-full" data-testid="button-integrate-tiktok">
                    <SiTiktok className="w-4 h-4 mr-2" />
                    Export for TikTok
                  </Button>
                </CardContent>
              </Card>

              {/* Google Arts & Culture */}
              <Card className="hover:shadow-lg transition-shadow" data-testid="card-integrate-google-arts">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <SiGooglecloud className="w-8 h-8 text-blue-500" />
                    <div>
                      <CardTitle>Google Arts & Culture</CardTitle>
                      <CardDescription>Global discovery platform</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    Partner with Google to reach millions through their cultural platform.
                  </p>
                  <div className="bg-muted p-3 rounded text-sm space-y-2">
                    <p className="font-semibold">Requirements:</p>
                    <ul className="space-y-1 ml-4 list-disc text-muted-foreground">
                      <li>High-resolution images (300 DPI+)</li>
                      <li>Comprehensive metadata</li>
                      <li>Partnership agreement</li>
                      <li>Rights clearance documentation</li>
                    </ul>
                  </div>
                  
                  <Collapsible
                    open={expandedInstructions === "google"}
                    onOpenChange={(open) => setExpandedInstructions(open ? "google" : null)}
                  >
                    <CollapsibleTrigger asChild>
                      <Button variant="outline" className="w-full justify-between" data-testid="button-toggle-google-instructions">
                        <span>Step-by-Step Instructions</span>
                        {expandedInstructions === "google" ? (
                          <ChevronDown className="w-4 h-4" />
                        ) : (
                          <ChevronRight className="w-4 h-4" />
                        )}
                      </Button>
                    </CollapsibleTrigger>
                    <CollapsibleContent className="mt-3">
                      <div className="bg-background border rounded-lg p-4 text-sm space-y-3">
                        <div>
                          <p className="font-semibold mb-2">1. Apply for Partnership</p>
                          <p className="text-muted-foreground">Visit <a href="https://artsandculture.google.com/partner" target="_blank" className="text-primary underline">Google Arts & Culture Partner Program</a> and submit your museum's application. Include institutional details and collection overview.</p>
                        </div>
                        <div>
                          <p className="font-semibold mb-2">2. Prepare Your Images</p>
                          <ul className="text-muted-foreground ml-4 list-disc space-y-1">
                            <li>Resolution: Minimum 300 DPI, recommended 2000+ pixels on longest side</li>
                            <li>Format: JPEG or TIFF</li>
                            <li>Color profile: sRGB or Adobe RGB</li>
                            <li>File naming: Use consistent, descriptive names (artist_title_date.jpg)</li>
                          </ul>
                        </div>
                        <div>
                          <p className="font-semibold mb-2">3. Complete Metadata</p>
                          <ul className="text-muted-foreground ml-4 list-disc space-y-1">
                            <li>Title of artwork</li>
                            <li>Artist name and dates</li>
                            <li>Date created</li>
                            <li>Medium and dimensions</li>
                            <li>Current location/accession number</li>
                            <li>Provenance (if applicable)</li>
                            <li>Rights and permissions information</li>
                          </ul>
                        </div>
                        <div>
                          <p className="font-semibold mb-2">4. Rights Clearance</p>
                          <p className="text-muted-foreground">Ensure you have reproduction rights for all artworks. For works under copyright, obtain permission from rights holders or use public domain works.</p>
                        </div>
                        <div>
                          <p className="font-semibold mb-2">5. Use Google's Upload Tool</p>
                          <p className="text-muted-foreground">Once approved as a partner, you'll receive access to the Google Cultural Institute platform. Upload images and metadata through their web interface or bulk upload API.</p>
                        </div>
                        <div>
                          <p className="font-semibold mb-2">6. Create Online Exhibitions</p>
                          <p className="text-muted-foreground">Use Google's curation tools to create themed online exhibitions, virtual tours, and storytelling experiences combining multiple artworks.</p>
                        </div>
                        <div>
                          <p className="font-semibold mb-2">7. Leverage Advanced Features</p>
                          <ul className="text-muted-foreground ml-4 list-disc space-y-1">
                            <li>Gigapixel: Ultra high-resolution zoom capabilities</li>
                            <li>Street View: 360° virtual museum tours</li>
                            <li>Art Camera: Extreme detail capture for select works</li>
                            <li>AR experiences: Augmented reality features</li>
                          </ul>
                        </div>
                        <div>
                          <p className="font-semibold mb-2">8. Promote Your Collection</p>
                          <p className="text-muted-foreground">Share your Google Arts & Culture profile on social media, website, and marketing materials. Google will also promote select exhibitions on their homepage.</p>
                        </div>
                        <div className="bg-muted p-3 rounded">
                          <p className="font-semibold mb-1">Partnership Timeline:</p>
                          <p className="text-muted-foreground text-xs">Application review typically takes 2-4 weeks. Full partnership setup including training and content upload can take 2-6 months depending on collection size.</p>
                        </div>
                      </div>
                    </CollapsibleContent>
                  </Collapsible>
                  
                  <Button className="w-full" variant="outline" data-testid="button-integrate-google-arts">
                    <Globe className="w-4 h-4 mr-2" />
                    Learn About Partnership
                  </Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>

        {/* Tutorial Modal */}
        <TutorialModal
          open={showTutorial}
          onClose={() => setShowTutorial(false)}
          title="Step 4: Export & Integrate Tutorial"
          scribeId={undefined} // TODO: Add Scribe ID after creating tutorial
        />

        {/* Video Export Dialog */}
        {projectId && (
          <VideoExportDialog
            projectId={projectId}
            open={showVideoDialog}
            onOpenChange={setShowVideoDialog}
          />
        )}
      </div>
    </BrandedLayout>
  );
}
