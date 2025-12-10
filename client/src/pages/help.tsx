import { useEffect } from "react";
import BrandedLayout from "@/components/BrandedLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { useBranding } from "@/contexts/BrandingContext";
import { 
  BookOpen, 
  MessageCircle, 
  FileText,
  Image,
  Globe,
  HelpCircle,
  Palette,
  Mic,
  User,
  Video,
  LayoutGrid,
  CheckCircle,
  Sparkles,
  Upload,
  Play,
  Share2,
  Wrench
} from "lucide-react";

export default function HelpPage() {
  const { branding } = useBranding();

  useEffect(() => {
    document.title = "Help & Support - MuseumMind V2";
  }, []);

  return (
    <BrandedLayout>
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Help & Documentation</h1>
          <p className="text-muted-foreground">
            Learn how to create interactive AI-powered content experiences with MuseumMind
          </p>
        </div>

        {/* Quick Start Overview */}
        <Card className="mb-8" data-testid="card-quick-start">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="w-5 h-5" />
              Quick Start: The 4-Stage Workflow
            </CardTitle>
            <CardDescription>
              MuseumMind uses a simple 4-stage process to create interactive content
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="flex flex-col items-center text-center p-4 rounded-lg bg-muted/50">
                <div 
                  className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold mb-3"
                  style={{ backgroundColor: branding.buttonColor }}
                >
                  1
                </div>
                <h4 className="font-medium mb-1">Create Project</h4>
                <p className="text-xs text-muted-foreground">
                  Define your project type and details
                </p>
              </div>
              
              <div className="flex flex-col items-center text-center p-4 rounded-lg bg-muted/50">
                <div 
                  className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold mb-3"
                  style={{ backgroundColor: branding.buttonColor }}
                >
                  2
                </div>
                <h4 className="font-medium mb-1">Assemble Assets</h4>
                <p className="text-xs text-muted-foreground">
                  Upload content and generate Q&A
                </p>
              </div>
              
              <div className="flex flex-col items-center text-center p-4 rounded-lg bg-muted/50">
                <div 
                  className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold mb-3"
                  style={{ backgroundColor: branding.buttonColor }}
                >
                  3
                </div>
                <h4 className="font-medium mb-1">Produce Content</h4>
                <p className="text-xs text-muted-foreground">
                  Configure branding and create videos
                </p>
              </div>
              
              <div className="flex flex-col items-center text-center p-4 rounded-lg bg-muted/50">
                <div 
                  className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold mb-3"
                  style={{ backgroundColor: branding.buttonColor }}
                >
                  4
                </div>
                <h4 className="font-medium mb-1">Publish</h4>
                <p className="text-xs text-muted-foreground">
                  Share and distribute your content
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Stage 2: Assemble Assets */}
        <Card className="mb-6" data-testid="card-assemble-assets">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Badge variant="outline">Stage 2</Badge>
              <CardTitle>Assemble Assets</CardTitle>
            </div>
            <CardDescription>
              Gather and organize all the content that will power your AI experience
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Accordion type="single" collapsible className="w-full">
              <AccordionItem value="interview">
                <AccordionTrigger data-testid="accordion-interview">
                  <div className="flex items-center gap-2">
                    <MessageCircle className="w-4 h-4" />
                    Interview Tab
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-3 text-sm text-muted-foreground">
                    <p>
                      The Interview tab provides guided questions to help describe your project. 
                      Your answers help the AI understand your exhibition or collection.
                    </p>
                    <div className="bg-muted/50 p-3 rounded-lg">
                      <h5 className="font-medium text-foreground mb-2">How to use:</h5>
                      <ul className="list-disc list-inside space-y-1">
                        <li>Answer each question thoughtfully - more detail produces better AI responses</li>
                        <li>Your answers are used to inform the AI about your specific content</li>
                      </ul>
                    </div>
                  </div>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="content-upload">
                <AccordionTrigger data-testid="accordion-content-upload">
                  <div className="flex items-center gap-2">
                    <Upload className="w-4 h-4" />
                    Content Upload Tab
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-3 text-sm text-muted-foreground">
                    <p>
                      Upload content that contains information about your exhibition or collection.
                    </p>
                    <div className="bg-muted/50 p-3 rounded-lg">
                      <h5 className="font-medium text-foreground mb-2">How to upload:</h5>
                      <ul className="list-disc list-inside space-y-1">
                        <li>Click the Upload button to select files from your computer</li>
                        <li>Uploaded content appears in your library</li>
                      </ul>
                    </div>
                  </div>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="images">
                <AccordionTrigger data-testid="accordion-images">
                  <div className="flex items-center gap-2">
                    <Image className="w-4 h-4" />
                    Images Tab
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-3 text-sm text-muted-foreground">
                    <p>
                      Upload images for your project. Images can be used in slideshows 
                      and presentations once those features are available.
                    </p>
                    <div className="bg-muted/50 p-3 rounded-lg">
                      <h5 className="font-medium text-foreground mb-2">Current features:</h5>
                      <ul className="list-disc list-inside space-y-1">
                        <li>Upload images (JPG, PNG, GIF, WebP formats)</li>
                        <li>View your image library in a grid layout</li>
                        <li>Delete images you no longer need</li>
                      </ul>
                    </div>
                  </div>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="crawled-content">
                <AccordionTrigger data-testid="accordion-crawled-content">
                  <div className="flex items-center gap-2">
                    <Globe className="w-4 h-4" />
                    Crawled Content Tab
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-3 text-sm text-muted-foreground">
                    <p>
                      Import content from web pages relevant to your project. The system crawls 
                      the page, extracts text, and adds it to your knowledge base.
                    </p>
                    <div className="bg-muted/50 p-3 rounded-lg">
                      <h5 className="font-medium text-foreground mb-2">How to use:</h5>
                      <ul className="list-disc list-inside space-y-1">
                        <li>Enter a URL and click "Crawl Page"</li>
                        <li>The page content is extracted and added to your project</li>
                        <li>View all crawled pages in the list below</li>
                        <li>Use "Flush All" to remove all crawled content if needed</li>
                      </ul>
                    </div>
                  </div>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="questions">
                <AccordionTrigger data-testid="accordion-questions">
                  <div className="flex items-center gap-2">
                    <HelpCircle className="w-4 h-4" />
                    Questions Tab
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-3 text-sm text-muted-foreground">
                    <p>
                      Generate and manage Q&A pairs for your interactive content. 
                      The AI generates questions based on your uploaded content and interview answers.
                    </p>
                    
                    <div className="bg-muted/50 p-3 rounded-lg">
                      <h5 className="font-medium text-foreground mb-2">Question Generation:</h5>
                      <p className="mb-2">When you generate questions, the system aims to create questions across three audience tiers and then generates answers for each. The number of questions depends on your uploaded content.</p>
                    </div>

                    <div className="bg-muted/50 p-3 rounded-lg">
                      <h5 className="font-medium text-foreground mb-2">Audience Tiers:</h5>
                      <ul className="list-disc list-inside space-y-1">
                        <li><strong>Casual Visitor:</strong> Simple, accessible explanations</li>
                        <li><strong>Informed Viewer:</strong> More detailed context and connections</li>
                        <li><strong>Scholar:</strong> In-depth academic and technical information</li>
                      </ul>
                    </div>

                    <div className="bg-muted/50 p-3 rounded-lg">
                      <h5 className="font-medium text-foreground mb-2">Managing Questions:</h5>
                      <ul className="list-disc list-inside space-y-1">
                        <li><strong>Add Question:</strong> Create your own questions manually</li>
                        <li><strong>Approve/Unapprove:</strong> Toggle approval status for each question</li>
                        <li><strong>Delete:</strong> Remove questions you don't want to use</li>
                      </ul>
                    </div>

                    <div className="flex items-center gap-2 p-3 bg-primary/10 rounded-lg">
                      <CheckCircle className="w-4 h-4 text-primary" />
                      <p className="text-foreground text-sm">
                        <strong>Important:</strong> Questions must be approved before you can generate videos for them
                      </p>
                    </div>
                  </div>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </CardContent>
        </Card>

        {/* Stage 3: Produce Content */}
        <Card className="mb-6" data-testid="card-produce-content">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Badge variant="outline">Stage 3</Badge>
              <CardTitle>Produce Content</CardTitle>
            </div>
            <CardDescription>
              Configure your branding, select voices and avatars, and prepare video content
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Accordion type="single" collapsible className="w-full">
              <AccordionItem value="branding">
                <AccordionTrigger data-testid="accordion-branding">
                  <div className="flex items-center gap-2">
                    <Palette className="w-4 h-4" />
                    Branding Tab
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-3 text-sm text-muted-foreground">
                    <p>
                      Customize the visual appearance of your published content to match your 
                      museum's brand identity.
                    </p>
                    <div className="bg-muted/50 p-3 rounded-lg">
                      <h5 className="font-medium text-foreground mb-2">Project Branding:</h5>
                      <ul className="list-disc list-inside space-y-1">
                        <li><strong>Logo URL:</strong> Your museum's logo</li>
                        <li><strong>Hero Image:</strong> Featured image for presentations</li>
                        <li><strong>Primary Color:</strong> Main brand color</li>
                        <li><strong>Accent Color:</strong> Secondary highlight color</li>
                        <li><strong>Color Theme:</strong> Light or dark mode preference</li>
                      </ul>
                    </div>
                    <div className="bg-muted/50 p-3 rounded-lg">
                      <h5 className="font-medium text-foreground mb-2">Layout Colors:</h5>
                      <p>Additional color pickers let you customize background, surface, text, and border colors for templates. A live preview shows how your choices will look.</p>
                    </div>
                  </div>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="voice">
                <AccordionTrigger data-testid="accordion-voice">
                  <div className="flex items-center gap-2">
                    <Mic className="w-4 h-4" />
                    Voice Tab
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-3 text-sm text-muted-foreground">
                    <p>
                      Configure voice settings for your project. Voice profiles are managed in the Admin section.
                    </p>
                    <div className="bg-muted/50 p-3 rounded-lg">
                      <h5 className="font-medium text-foreground mb-2">Voice Settings:</h5>
                      <ul className="list-disc list-inside space-y-1">
                        <li><strong>Voice Enabled:</strong> Toggle voice responses on/off</li>
                        <li><strong>Audio Responses:</strong> Enable spoken answers</li>
                        <li><strong>Voice Personality:</strong> Select the tone and style</li>
                      </ul>
                    </div>
                    <div className="bg-muted/50 p-3 rounded-lg">
                      <h5 className="font-medium text-foreground mb-2">Voice Profiles:</h5>
                      <p>View available cloned voice profiles. Voice creation and cloning is done in Admin &gt; System using ElevenLabs.</p>
                    </div>
                  </div>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="avatar">
                <AccordionTrigger data-testid="accordion-avatar">
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4" />
                    Avatar Tab
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-3 text-sm text-muted-foreground">
                    <p>
                      View available AI avatars for your video content. Avatars are digital 
                      presenters powered by HeyGen.
                    </p>
                    <div className="bg-muted/50 p-3 rounded-lg">
                      <h5 className="font-medium text-foreground mb-2">Available Avatars:</h5>
                      <p>Browse avatars that have been set up in Admin &gt; System. Avatar creation and management is done there.</p>
                    </div>
                  </div>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="videos">
                <AccordionTrigger data-testid="accordion-videos">
                  <div className="flex items-center gap-2">
                    <Video className="w-4 h-4" />
                    Videos Tab
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-3 text-sm text-muted-foreground">
                    <p>
                      Select approved questions to generate avatar videos. Each video features 
                      an avatar speaking the answer to a question.
                    </p>
                    <div className="bg-muted/50 p-3 rounded-lg">
                      <h5 className="font-medium text-foreground mb-2">How it works:</h5>
                      <ol className="list-decimal list-inside space-y-1">
                        <li>Approve questions with answers in the Assemble step first</li>
                        <li>Select which approved questions you want videos for</li>
                        <li>Click "Generate Videos" to start creation</li>
                      </ol>
                    </div>
                    <div className="flex items-center gap-2 p-3 bg-primary/10 rounded-lg">
                      <CheckCircle className="w-4 h-4 text-primary" />
                      <p className="text-foreground text-sm">
                        <strong>Requirement:</strong> Only approved questions with answers appear here
                      </p>
                    </div>
                  </div>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="templates">
                <AccordionTrigger data-testid="accordion-templates">
                  <div className="flex items-center gap-2">
                    <LayoutGrid className="w-4 h-4" />
                    Templates Tab
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-3 text-sm text-muted-foreground">
                    <p>
                      Templates let you create different output formats for your content.
                    </p>
                    <div className="bg-muted/50 p-3 rounded-lg">
                      <h5 className="font-medium text-foreground mb-2 flex items-center gap-2">
                        <Wrench className="w-4 h-4" />
                        Coming Soon:
                      </h5>
                      <ul className="space-y-2">
                        <li>
                          <strong>Slideshows:</strong> Interactive presentations with Q&A and images
                        </li>
                        <li>
                          <strong>MP4 Movies:</strong> Downloadable video exports
                        </li>
                        <li>
                          <strong>PWA Apps:</strong> Offline-capable museum kiosk experiences
                        </li>
                        <li>
                          <strong>Collections:</strong> Grouped content sets by theme
                        </li>
                      </ul>
                    </div>
                  </div>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </CardContent>
        </Card>

        {/* Stage 4: Publish */}
        <Card className="mb-6" data-testid="card-publish">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Badge variant="outline">Stage 4</Badge>
              <CardTitle>Publish & Share</CardTitle>
            </div>
            <CardDescription>
              Distribute your content and make it accessible to visitors
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Accordion type="single" collapsible className="w-full">
              <AccordionItem value="publishing">
                <AccordionTrigger data-testid="accordion-publishing">
                  <div className="flex items-center gap-2">
                    <Share2 className="w-4 h-4" />
                    Publishing Options
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-3 text-sm text-muted-foreground">
                    <p>
                      The Publish step allows you to share your interactive content with visitors.
                    </p>
                    <div className="bg-muted/50 p-3 rounded-lg">
                      <h5 className="font-medium text-foreground mb-2">Embed System:</h5>
                      <p>MuseumMind uses secure, time-limited embed tokens to share content. 
                         This allows you to embed interactive experiences on external websites 
                         while maintaining control over access.</p>
                    </div>
                  </div>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </CardContent>
        </Card>

        {/* FAQ Section */}
        <Card className="mb-6" data-testid="card-faq">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="w-5 h-5" />
              Frequently Asked Questions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Accordion type="single" collapsible className="w-full">
              <AccordionItem value="faq-1">
                <AccordionTrigger data-testid="faq-question-generation">
                  How long does question generation take?
                </AccordionTrigger>
                <AccordionContent>
                  <p className="text-sm text-muted-foreground">
                    Question generation typically takes 2-5 minutes depending on the amount of content 
                    you've uploaded. You'll see a progress indicator while generation is in progress.
                  </p>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="faq-2">
                <AccordionTrigger data-testid="faq-approve-questions">
                  Why do I need to approve questions?
                </AccordionTrigger>
                <AccordionContent>
                  <p className="text-sm text-muted-foreground">
                    The approval system gives you control over which Q&A pairs are used in your 
                    published content. You can review AI-generated questions, delete ones 
                    that aren't suitable, and only approve the best ones for video generation. 
                    This ensures quality control before creating avatar videos.
                  </p>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="faq-3">
                <AccordionTrigger data-testid="faq-audience-tiers">
                  What are the audience tiers?
                </AccordionTrigger>
                <AccordionContent>
                  <div className="text-sm text-muted-foreground space-y-2">
                    <p>MuseumMind generates content for three audience levels:</p>
                    <ul className="list-disc list-inside space-y-1">
                      <li><strong>Casual Visitor:</strong> First-time visitors, families, tourists - simple, engaging explanations</li>
                      <li><strong>Informed Viewer:</strong> Art enthusiasts, repeat visitors - more context and connections</li>
                      <li><strong>Scholar:</strong> Researchers, students, experts - detailed academic information</li>
                    </ul>
                    <p>This ensures your content is accessible to everyone while providing depth for those who want it.</p>
                  </div>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="faq-4">
                <AccordionTrigger data-testid="faq-add-question">
                  Can I add my own questions?
                </AccordionTrigger>
                <AccordionContent>
                  <p className="text-sm text-muted-foreground">
                    Yes! Click the "Add Question" button in the Questions tab. Enter your question 
                    and select an audience tier.
                  </p>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="faq-5">
                <AccordionTrigger data-testid="faq-content-types">
                  What content should I upload?
                </AccordionTrigger>
                <AccordionContent>
                  <div className="text-sm text-muted-foreground space-y-2">
                    <p>Upload any content that helps describe your exhibition or collection:</p>
                    <ul className="list-disc list-inside space-y-1">
                      <li>Exhibition catalogs and brochures</li>
                      <li>Curator notes and research materials</li>
                      <li>Artist biographies and statements</li>
                      <li>Historical context documents</li>
                      <li>Educational materials</li>
                    </ul>
                    <p>The more relevant content you provide, the better the AI-generated questions and answers will be.</p>
                  </div>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="faq-6">
                <AccordionTrigger data-testid="faq-voice-avatar">
                  Where do I create voices and avatars?
                </AccordionTrigger>
                <AccordionContent>
                  <p className="text-sm text-muted-foreground">
                    Voice profiles and avatars are created and managed in the Admin section 
                    under the System tab. Voice cloning uses ElevenLabs (requires API key), 
                    and avatar creation uses HeyGen.
                  </p>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </CardContent>
        </Card>

        {/* Need More Help */}
        <Card data-testid="card-contact">
          <CardHeader>
            <CardTitle>Need More Help?</CardTitle>
            <CardDescription>
              Contact our support team for personalized assistance
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-4">
              <div className="flex items-center gap-2 text-sm">
                <MessageCircle className="w-4 h-4" />
                <span>support@museummind.com</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </BrandedLayout>
  );
}
