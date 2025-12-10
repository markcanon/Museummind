import { useState, useEffect, useRef } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import BrandedLayout from "@/components/BrandedLayout";
import WizardProgressBar from "@/components/WizardProgressBar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { 
  FileText,
  Upload,
  Globe,
  MessageSquare,
  Loader2,
  Plus,
  Trash2,
  ArrowRight,
  ArrowLeft,
  PlayCircle
} from "lucide-react";
import type { Project, Document, WebCrawl } from "@shared/schema";

const POSITIVE_FRICTION_BLUE = "#4a90a4";

export default function ProjectUploadInterview() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const [activeTab, setActiveTab] = useState("interview");
  const [isUploading, setIsUploading] = useState(false);
  const [urlInput, setUrlInput] = useState("");
  const [currentAnswer, setCurrentAnswer] = useState("");
  const [inputMode, setInputMode] = useState<"text" | "voice">("text");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const parsedId = id !== undefined ? parseInt(id, 10) : undefined;
  const isValidId = parsedId !== undefined && !isNaN(parsedId) && parsedId > 0;
  const projectId = isValidId ? parsedId : null;

  const { data: project, isLoading, isError } = useQuery<Project>({
    queryKey: ['/api/projects', projectId],
    queryFn: async () => {
      const res = await fetch(`/api/projects/${projectId}`, { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to fetch project');
      return res.json();
    },
    enabled: isValidId,
    retry: false,
  });

  const { data: documents } = useQuery<Document[]>({
    queryKey: ['/api/projects', projectId, 'documents'],
    queryFn: async () => {
      const res = await fetch(`/api/projects/${projectId}/documents`, { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to fetch documents');
      return res.json();
    },
    enabled: isValidId && !!project,
  });

  const { data: webCrawls } = useQuery<WebCrawl[]>({
    queryKey: ['/api/projects', projectId, 'web-crawls'],
    queryFn: async () => {
      const res = await fetch(`/api/projects/${projectId}/web-crawls`, { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to fetch web crawls');
      return res.json();
    },
    enabled: isValidId && !!project,
  });

  const addWebCrawlMutation = useMutation({
    mutationFn: async (url: string) => {
      return apiRequest('POST', `/api/projects/${projectId}/web-crawls`, { url });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/projects', projectId, 'web-crawls'] });
      toast({ title: "URL added", description: "Web page has been queued for crawling" });
      setUrlInput("");
    },
    onError: (error: any) => {
      toast({ title: "Failed to add URL", description: error.message, variant: "destructive" });
    }
  });

  const flushWebCrawlsMutation = useMutation({
    mutationFn: async () => {
      return apiRequest('DELETE', `/api/projects/${projectId}/web-crawls`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/projects', projectId, 'web-crawls'] });
      toast({ title: "Crawled pages cleared", description: "All crawled pages have been removed" });
    },
    onError: (error: any) => {
      toast({ title: "Failed to clear pages", description: error.message, variant: "destructive" });
    }
  });

  // Update page title with project name
  useEffect(() => {
    if (project?.name) {
      document.title = `Upload & Interview - ${project.name} - MuseumMind V2`;
    } else {
      document.title = "Upload & Interview - MuseumMind V2";
    }
  }, [project?.name]);

  // Redirect if invalid ID
  useEffect(() => {
    if (id !== undefined && !isValidId) {
      navigate("/dashboard");
    }
  }, [id, isValidId, navigate]);

  // Redirect on error
  useEffect(() => {
    if (isError) {
      navigate("/dashboard");
    }
  }, [isError, navigate]);

  const handleAddUrl = () => {
    if (!urlInput.trim()) {
      toast({ title: "URL required", description: "Please enter a URL", variant: "destructive" });
      return;
    }
    try {
      new URL(urlInput);
    } catch {
      toast({ title: "Invalid URL", description: "Please enter a valid URL", variant: "destructive" });
      return;
    }
    addWebCrawlMutation.mutate(urlInput);
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    
    setIsUploading(true);
    
    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const formData = new FormData();
        formData.append('file', file);
        
        const response = await fetch(`/api/projects/${projectId}/documents`, {
          method: 'POST',
          body: formData,
          credentials: 'include'
        });
        
        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.message || 'Upload failed');
        }
      }
      
      toast({
        title: "Upload complete",
        description: `${files.length} file(s) uploaded successfully`
      });
      
      queryClient.invalidateQueries({ queryKey: ['/api/projects', projectId, 'documents'] });
    } catch (error: any) {
      toast({
        title: "Upload failed",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  if (id === undefined || isLoading) {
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

  // Sample interview questions for demo
  const interviewQuestions = [
    "How did William Eggleston's use of color in photography redefine the medium in the 1970s?"
  ];
  const currentQuestionIndex = 0;
  const totalQuestions = 5;

  return (
    <BrandedLayout>
      <div 
        className="min-h-screen -mx-6 -my-6 px-6 py-8"
        style={{ backgroundColor: POSITIVE_FRICTION_BLUE }}
      >
        <div className="max-w-5xl mx-auto">
          {/* Header with title and navigation */}
          <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
            <h1 className="text-2xl font-bold text-white" data-testid="heading-upload-interview">
              Upload & Interview - {project.name}
            </h1>
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                className="bg-white/10 border-white/30 text-white hover:bg-white/20"
                onClick={() => navigate("/dashboard")}
                data-testid="button-back-projects"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Projects
              </Button>
              <Button
                className="text-white"
                style={{ backgroundColor: POSITIVE_FRICTION_BLUE, border: '1px solid white' }}
                onClick={() => navigate(`/projects/${projectId}/programming`)}
                data-testid="button-next"
              >
                Next: Content Programming
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </div>

          {/* Progress bar */}
          <WizardProgressBar currentStep={2} className="mb-6" />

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

          {/* Tab navigation */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <TabsList className="grid w-full grid-cols-3 bg-gray-100 p-1 h-auto">
              <TabsTrigger 
                value="interview" 
                className="flex items-center gap-2 py-3 data-[state=active]:bg-white data-[state=active]:shadow-sm"
                data-testid="tab-interview"
              >
                <MessageSquare className="h-4 w-4" />
                <span>Interview</span>
              </TabsTrigger>
              <TabsTrigger 
                value="documents" 
                className="flex items-center gap-2 py-3 data-[state=active]:bg-white data-[state=active]:shadow-sm"
                data-testid="tab-documents"
              >
                <FileText className="h-4 w-4" />
                <span>Document Library</span>
              </TabsTrigger>
              <TabsTrigger 
                value="web" 
                className="flex items-center gap-2 py-3 data-[state=active]:bg-white data-[state=active]:shadow-sm"
                data-testid="tab-web"
              >
                <Globe className="h-4 w-4" />
                <span>URL Crawling</span>
              </TabsTrigger>
            </TabsList>

            {/* Interview Tab */}
            <TabsContent value="interview" className="space-y-6">
              <Card className="bg-gray-100 border-0">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
                    <div>
                      <h2 className="text-xl font-bold text-gray-900">Project Interview</h2>
                      <p className="text-gray-600 text-sm">
                        Progress: {currentQuestionIndex} / {totalQuestions} questions answered
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      className="bg-white"
                      data-testid="button-add-question"
                    >
                      <MessageSquare className="w-4 h-4 mr-2" />
                      Add Question
                    </Button>
                  </div>

                  {/* Question Card */}
                  <Card className="bg-white border-0 shadow-sm">
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between gap-4 mb-4">
                        <h3 className="text-lg font-medium text-gray-900">
                          {interviewQuestions[currentQuestionIndex]}
                        </h3>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-red-500 hover:text-red-600 hover:bg-red-50 flex-shrink-0"
                          data-testid="button-delete-question"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>

                      <div className="space-y-4">
                        <div>
                          <label className="text-sm font-medium text-gray-700 block mb-2">
                            Your Answer:
                          </label>
                          <Textarea
                            placeholder="Type your answer here or use voice input..."
                            value={currentAnswer}
                            onChange={(e) => setCurrentAnswer(e.target.value)}
                            className="min-h-[120px] bg-gray-50 border-gray-200"
                            data-testid="textarea-answer"
                          />
                        </div>

                        {/* Text/Voice Toggle */}
                        <div className="flex items-center gap-2">
                          <Button
                            variant={inputMode === "text" ? "default" : "outline"}
                            size="sm"
                            onClick={() => setInputMode("text")}
                            className={inputMode === "text" ? "text-white" : ""}
                            style={inputMode === "text" ? { backgroundColor: POSITIVE_FRICTION_BLUE } : {}}
                            data-testid="button-mode-text"
                          >
                            T Text
                          </Button>
                          <Button
                            variant={inputMode === "voice" ? "default" : "outline"}
                            size="sm"
                            onClick={() => setInputMode("voice")}
                            className={inputMode === "voice" ? "text-white" : ""}
                            style={inputMode === "voice" ? { backgroundColor: POSITIVE_FRICTION_BLUE } : {}}
                            data-testid="button-mode-voice"
                          >
                            <span className="mr-1">🎤</span> Voice
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Next Question Button */}
                  <div className="flex justify-end mt-6">
                    <Button
                      className="text-white"
                      style={{ backgroundColor: POSITIVE_FRICTION_BLUE }}
                      data-testid="button-next-question"
                    >
                      Next Question
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Document Library Tab */}
            <TabsContent value="documents" className="space-y-6">
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.doc,.docx,.txt"
                onChange={handleFileSelect}
                className="hidden"
                data-testid="input-file"
              />
              
              {/* Upload Section */}
              <Card className="bg-gray-100 border-0">
                <CardContent className="p-6">
                  <h2 className="text-xl font-bold text-gray-900 mb-1">Upload Documents</h2>
                  <p className="text-gray-600 text-sm mb-4">
                    Upload PDF, DOCX, or TXT files. Questions will be generated automatically.
                  </p>
                  
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700 block">
                      Select File
                    </label>
                    <div className="flex items-center gap-3">
                      <div className="flex-1 bg-white border border-gray-300 rounded-md px-3 py-2 text-gray-500">
                        {isUploading ? "Uploading..." : "Choose File  No file chosen"}
                      </div>
                      <Button
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isUploading}
                        className="text-white"
                        style={{ backgroundColor: POSITIVE_FRICTION_BLUE }}
                        data-testid="button-upload"
                      >
                        {isUploading ? (
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        ) : (
                          <Upload className="w-4 h-4 mr-2" />
                        )}
                        Upload
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Document Library */}
              <Card className="bg-gray-100 border-0">
                <CardContent className="p-6">
                  <h2 className="text-xl font-bold text-gray-900 mb-1">Document Library</h2>
                  <p className="text-gray-600 text-sm mb-4">
                    {documents?.length || 0} documents uploaded
                  </p>
                  
                  {(!documents || documents.length === 0) ? (
                    <div className="text-center py-8 text-gray-500">
                      No documents uploaded yet
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {documents.map((doc) => (
                        <div
                          key={doc.id}
                          className="flex items-center justify-between p-4 bg-white rounded-lg gap-2"
                          data-testid={`document-${doc.id}`}
                        >
                          <div className="flex items-center gap-3 flex-1">
                            <FileText className="h-5 w-5 text-gray-500 flex-shrink-0" />
                            <div className="flex-1 min-w-0">
                              <div className="font-medium truncate">{doc.fileName}</div>
                              <div className="text-sm text-gray-500">
                                {(doc.fileSize / 1024).toFixed(1)} KB
                              </div>
                            </div>
                          </div>
                          <span className="text-sm text-gray-500">{doc.status}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* URL Crawling Tab */}
            <TabsContent value="web" className="space-y-6">
              {/* Crawl Section */}
              <Card className="bg-gray-100 border-0">
                <CardContent className="p-6">
                  <h2 className="text-xl font-bold text-gray-900 mb-1">Crawl Web Pages</h2>
                  <p className="text-gray-600 text-sm mb-4">
                    Enter a URL to crawl and extract content. Questions will be generated automatically.
                  </p>
                  
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700 block">
                      Website URL
                    </label>
                    <div className="flex items-center gap-3">
                      <Input
                        type="url"
                        placeholder="https://example.com/page"
                        value={urlInput}
                        onChange={(e) => setUrlInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleAddUrl()}
                        className="flex-1 bg-white"
                        data-testid="input-url"
                      />
                      <Button
                        onClick={handleAddUrl}
                        disabled={addWebCrawlMutation.isPending}
                        className="text-white"
                        style={{ backgroundColor: POSITIVE_FRICTION_BLUE }}
                        data-testid="button-crawl"
                      >
                        {addWebCrawlMutation.isPending ? (
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        ) : (
                          <Globe className="w-4 h-4 mr-2" />
                        )}
                        Crawl Page
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Crawled Pages */}
              <Card className="bg-gray-100 border-0">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
                    <div>
                      <h2 className="text-xl font-bold text-gray-900">Crawled Pages</h2>
                      <p className="text-gray-600 text-sm">
                        {webCrawls?.length || 0} pages crawled
                      </p>
                    </div>
                    {webCrawls && webCrawls.length > 0 && (
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => flushWebCrawlsMutation.mutate()}
                        disabled={flushWebCrawlsMutation.isPending}
                        data-testid="button-flush-all"
                      >
                        Flush All
                      </Button>
                    )}
                  </div>
                  
                  {(!webCrawls || webCrawls.length === 0) ? (
                    <div className="text-center py-8 text-gray-500">
                      No pages crawled yet
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="border-b border-gray-300">
                            <th className="text-left py-3 px-4 font-medium text-gray-700">Page Title</th>
                            <th className="text-left py-3 px-4 font-medium text-gray-700">URL</th>
                            <th className="text-left py-3 px-4 font-medium text-gray-700">Crawled</th>
                          </tr>
                        </thead>
                        <tbody>
                          {webCrawls.map((crawl) => (
                            <tr 
                              key={crawl.id} 
                              className="border-b border-gray-200"
                              data-testid={`crawl-row-${crawl.id}`}
                            >
                              <td className="py-3 px-4">{crawl.url.split('/').pop() || 'Page'}</td>
                              <td className="py-3 px-4 text-blue-600 truncate max-w-xs">{crawl.url}</td>
                              <td className="py-3 px-4 text-gray-500">
                                {crawl.createdAt ? new Date(crawl.createdAt).toLocaleDateString() : '-'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </BrandedLayout>
  );
}
