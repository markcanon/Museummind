import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation, useParams } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  Upload,
  FileText,
  Loader2,
  Trash2,
  Download,
  Globe,
  MessageSquare,
  CheckCircle,
  XCircle,
  AlertCircle,
  Mic,
  Edit,
  MicOff,
  RefreshCw,
  Volume2,
  PlayCircle,
  Type,
  SkipForward,
  User,
  Bot,
  Sparkles,
  ArrowRight,
} from "lucide-react";
import BrandedLayout from "@/components/BrandedLayout";
import { useBranding } from "@/contexts/BrandingContext";
import { TutorialModal } from "@/components/TutorialModal";
import { Switch } from "@/components/ui/switch";
import ProjectWorkflowHeader from "@/components/ProjectWorkflowHeader";
import type { Document, CrawledPage, GeneratedQuestion } from "@shared/schema";

// Conversational interview types
interface ConversationMessage {
  role: "interviewer" | "curator";
  content: string;
  timestamp: string;
  isFollowUp?: boolean;
}

export default function ProjectContent() {
  const { projectId } = useParams();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const { branding } = useBranding();
  
  // Ref for polling interval cleanup
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);
  
  // Track if generation was auto-triggered (don't show toast for auto)
  const isAutoGenerationRef = useRef(false);
  
  // Cleanup polling on unmount
  useEffect(() => {
    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
      }
    };
  }, []);
  
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [crawlUrl, setCrawlUrl] = useState("");
  const [questionCount, setQuestionCount] = useState(5);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [editingQuestion, setEditingQuestion] = useState<GeneratedQuestion | null>(null);
  const [editText, setEditText] = useState("");
  const [selectedQuestions, setSelectedQuestions] = useState<Set<string>>(new Set());
  const [answeringQuestion, setAnsweringQuestion] = useState<string | null>(null);
  const [answerMode, setAnswerMode] = useState<'text' | 'voice' | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [transcription, setTranscription] = useState<Record<string, string>>({});
  const [interimTranscript, setInterimTranscript] = useState<Record<string, string>>({});
  const [generatingQuestionId, setGeneratingQuestionId] = useState<string | null>(null);
  
  // Batch question generation state
  const [currentBatch, setCurrentBatch] = useState<Array<{id: string; question: string}>>([]);
  const [batchAnswers, setBatchAnswers] = useState<Record<number, string>>({});
  const [currentTier, setCurrentTier] = useState<'informed_viewer' | 'scholar'>('informed_viewer');
  const [batchAnswerMode, setBatchAnswerMode] = useState<Record<number, 'text' | 'voice'>>({});
  const [hasLoadedInitialBatch, setHasLoadedInitialBatch] = useState(false);
  const [batchVoiceRecording, setBatchVoiceRecording] = useState<Record<number, boolean>>({});
  const recognitionRef = useRef<any>(null);
  const [waitingForInitialQuestions, setWaitingForInitialQuestions] = useState(true);
  const [progressValue, setProgressValue] = useState(0);
  const [showTutorial, setShowTutorial] = useState(false);
  
  // Sequential interview state
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [questionAnswerMode, setQuestionAnswerMode] = useState<'text' | 'voice'>('text');
  
  // Conversational AI interview state
  const [conversationalSessionId, setConversationalSessionId] = useState<string | null>(null);
  const [currentAIQuestion, setCurrentAIQuestion] = useState<string | null>(null);
  const [currentAIQuestionId, setCurrentAIQuestionId] = useState<string | null>(null);
  const [isFollowUpQuestion, setIsFollowUpQuestion] = useState(false);
  const [currentResponse, setCurrentResponse] = useState("");
  
  // Add question dialog state
  const [isAddQuestionOpen, setIsAddQuestionOpen] = useState(false);
  const [newQuestionText, setNewQuestionText] = useState("");

  // Fetch project details
  const { data: project } = useQuery<any>({
    queryKey: ["/api/projects", projectId],
  });

  // Fetch documents for this project (project-scoped)
  const { data: documents = [], isLoading: documentsLoading } = useQuery<Document[]>({
    queryKey: ["/api/documents", projectId],
    queryFn: async () => {
      const res = await fetch(`/api/documents?projectId=${projectId}`);
      if (!res.ok) throw new Error('Failed to fetch documents');
      return res.json();
    },
  });

  // Fetch crawled pages
  const { data: crawledPages = [], isLoading: pagesLoading } = useQuery<CrawledPage[]>({
    queryKey: ["/api/crawled-pages"],
  });

  // Fetch generated questions for this project (with polling to catch async auto-generation)
  const { data: generatedQuestions = [], isLoading: questionsLoading } = useQuery<GeneratedQuestion[]>({
    queryKey: ["/api/generated-questions", projectId],
    queryFn: async () => {
      const res = await fetch(`/api/generated-questions?projectId=${projectId}`);
      if (!res.ok) throw new Error('Failed to fetch questions');
      return res.json();
    },
    refetchInterval: 3000, // Poll every 3 seconds to catch background generation
  });

  // Fetch conversation history for AI-powered interview
  const conversationQuery = useQuery<{
    history: ConversationMessage[];
    responses: any[];
    progress: { baseCompleted: number; followUpsGenerated: number; total: number };
  }>({
    queryKey: ["/api/interview-sessions", conversationalSessionId, "conversation"],
    enabled: !!conversationalSessionId,
    refetchInterval: 5000,
  });

  const conversation = conversationQuery.data?.history || [];
  const aiProgress = conversationQuery.data?.progress || { 
    baseCompleted: 0, 
    followUpsGenerated: 0, 
    total: generatedQuestions.length 
  };

  // Auto-load first batch of unanswered questions into currentBatch
  useEffect(() => {
    if (!hasLoadedInitialBatch && generatedQuestions.length > 0) {
      // Find questions that don't have authored answers yet
      const unansweredQuestions = generatedQuestions
        .filter(q => !(q as any).authoredAnswer || (q as any).authoredAnswer.trim() === '')
        .slice(0, 5); // Take up to 5 unanswered questions
      
      if (unansweredQuestions.length > 0) {
        setCurrentBatch(unansweredQuestions.map(q => ({ id: q.id, question: q.question })));
        setHasLoadedInitialBatch(true);
        setWaitingForInitialQuestions(false); // Questions have arrived
      }
    }
  }, [generatedQuestions, hasLoadedInitialBatch]);
  
  // Auto-trigger question generation for projects with 0 questions
  useEffect(() => {
    if (!questionsLoading && generatedQuestions.length === 0 && !generateBatchMutation.isPending) {
      console.log('[Interview] No questions found, auto-triggering generation...');
      isAutoGenerationRef.current = true; // Mark as auto-triggered
      generateBatchMutation.mutate('informed_viewer');
    }
  }, [questionsLoading, generatedQuestions.length]);
  
  // Animate progress bar while waiting for initial questions
  useEffect(() => {
    if (waitingForInitialQuestions && generatedQuestions.length === 0) {
      const interval = setInterval(() => {
        setProgressValue(prev => {
          // Cycle between 20-80% to show activity
          if (prev >= 80) return 20;
          return prev + 5;
        });
      }, 300);
      
      return () => clearInterval(interval);
    } else {
      // Questions arrived, stop waiting
      setWaitingForInitialQuestions(false);
      setProgressValue(100);
    }
  }, [waitingForInitialQuestions, generatedQuestions.length]);

  // Auto-start conversational interview session when questions exist
  useEffect(() => {
    if (generatedQuestions.length > 0 && !conversationalSessionId) {
      const startSession = async () => {
        try {
          const res = await apiRequest("POST", "/api/interview-sessions", {
            projectId,
            staffName: "Curator",
            questionCount: generatedQuestions.length,
            interviewType: 'staff',
          });
          const session = await res.json();
          setConversationalSessionId(session.id);
        } catch (error) {
          console.error('Failed to auto-start interview session:', error);
        }
      };
      startSession();
    }
  }, [generatedQuestions.length, conversationalSessionId, projectId]);

  // Voice recording for interview
  useEffect(() => {
    if (typeof window !== 'undefined' && 'webkitSpeechRecognition' in window) {
      const SpeechRecognition = (window as any).webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onresult = (event: any) => {
        let finalTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcriptPart = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += transcriptPart + ' ';
          }
        }
        if (finalTranscript) {
          setCurrentResponse(prev => prev + finalTranscript);
        }
      };

      recognitionRef.current.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        setIsRecording(false);
      };

      recognitionRef.current.onend = () => {
        setIsRecording(false);
      };
    }
    
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  // Upload document mutation
  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("document", file);
      formData.append("originalName", file.name);
      formData.append("projectId", projectId || "");
      
      const res = await apiRequest("POST", "/api/documents/upload", formData);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/documents", projectId] });
      setSelectedFile(null);
      toast({
        title: "Document uploaded",
        description: "Your document is being processed and questions will be generated automatically.",
      });
    },
    onError: (error: Error) => {
      toast({
        variant: "destructive",
        title: "Upload failed",
        description: error.message,
      });
    },
  });

  // Delete document mutation
  const deleteDocMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/documents/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/documents", projectId] });
      toast({ title: "Document deleted" });
    },
  });

  // Crawl URL mutation
  const crawlMutation = useMutation({
    mutationFn: async (url: string) => {
      const res = await apiRequest("POST", "/api/crawl", { url, projectId });
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/crawled-pages"] });
      setCrawlUrl("");
      toast({
        title: "Page crawled",
        description: "Questions will be generated automatically.",
      });
    },
    onError: (error: Error) => {
      toast({
        variant: "destructive",
        title: "Crawl failed",
        description: error.message,
      });
    },
  });

  // Generate questions from document
  const generateDocQuestionsMutation = useMutation({
    mutationFn: async (documentId: string) => {
      const res = await apiRequest("POST", `/api/documents/${documentId}/generate-questions`, {
        count: questionCount,
      });
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/generated-questions", projectId] });
      toast({ title: "Questions generated successfully" });
    },
    onError: (error: Error) => {
      toast({
        variant: "destructive",
        title: "Generation failed",
        description: error.message,
      });
    },
  });

  // Generate questions from crawled page
  const generatePageQuestionsMutation = useMutation({
    mutationFn: async (pageId: string) => {
      const res = await apiRequest("POST", `/api/crawled-pages/${pageId}/generate-questions`, {
        count: questionCount,
      });
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/generated-questions", projectId] });
      toast({ title: "Questions generated successfully" });
    },
  });

  // Process all documents and URLs together (generates 80 questions total for entire project)
  const processAllContentMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/projects/${projectId}/generate-questions`, {});
      return await res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/documents", projectId] });
      queryClient.invalidateQueries({ queryKey: ["/api/crawled-pages"] });
      queryClient.invalidateQueries({ queryKey: ["/api/generated-questions", projectId] });
      toast({
        title: "Questions generated",
        description: `Generated ${data.count} questions across all content (${data.sources} sources)`,
      });
    },
  });

  // Flush all documents for this project
  const flushDocumentsMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/documents/flush-all", { projectId });
      return await res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/documents", projectId] });
      queryClient.invalidateQueries({ queryKey: ["/api/generated-questions", projectId] });
      toast({
        title: "Documents flushed",
        description: `Deleted ${data.deleted} documents`,
      });
    },
  });


  // Flush all crawled pages
  const flushPagesMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/crawler/flush-all", {});
      return await res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/crawled-pages"] });
      queryClient.invalidateQueries({ queryKey: ["/api/generated-questions", projectId] });
      toast({
        title: "Pages flushed",
        description: `Deleted ${data.deleted} pages`,
      });
    },
  });

  // Update question (save answer)
  const updateQuestionMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: any }) => {
      const res = await apiRequest("PATCH", `/api/generated-questions/${id}`, updates);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/generated-questions", projectId] });
      toast({ title: "Answer saved successfully" });
    },
  });
  
  // Generate batch of 5 questions
  const generateBatchMutation = useMutation({
    mutationFn: async (tier: 'informed_viewer' | 'scholar') => {
      const res = await apiRequest("POST", `/api/projects/${projectId}/generate-question-batch`, { tier });
      return await res.json();
    },
    onSuccess: (data) => {
      setCurrentBatch(data.questions || []);
      setBatchAnswers({});
      // Only show toast if manually triggered (not auto-generated)
      if (!isAutoGenerationRef.current) {
        toast({ 
          title: "Questions generated", 
          description: `Generated ${data.count} questions for ${data.tier === 'informed_viewer' ? 'informed viewers' : 'scholars'}` 
        });
      }
      // Reset auto-generation flag
      isAutoGenerationRef.current = false;
    },
    onError: (error: Error) => {
      toast({
        variant: "destructive",
        title: "Generation failed",
        description: error.message,
      });
      // Reset auto-generation flag
      isAutoGenerationRef.current = false;
    },
  });
  
  // Submit batch answers
  const submitBatchMutation = useMutation({
    mutationFn: async (answers: Array<{question: string; answer: string}>) => {
      const res = await apiRequest("POST", `/api/projects/${projectId}/submit-batch-answers`, { answers });
      return await res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/generated-questions", projectId] });
      setCurrentBatch([]);
      setBatchAnswers({});
      toast({ 
        title: "Answers saved!", 
        description: `Saved ${data.savedCount} questions successfully` 
      });
    },
    onError: (error: Error) => {
      toast({
        variant: "destructive",
        title: "Save failed",
        description: error.message,
      });
    },
  });

  // Delete question
  const deleteQuestionMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/generated-questions/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/generated-questions", projectId] });
      toast({ title: "Question deleted" });
    },
  });

  // Create custom question
  const createQuestionMutation = useMutation({
    mutationFn: async (questionText: string) => {
      const res = await apiRequest("POST", "/api/generated-questions", {
        projectId,
        question: questionText,
        tier: "informed_viewer",
        generatedAnswer: "",
        authoredAnswer: "",
      });
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/generated-questions", projectId] });
      setNewQuestionText("");
      setIsAddQuestionOpen(false);
      toast({ title: "Question added successfully" });
    },
    onError: (error: Error) => {
      toast({
        variant: "destructive",
        title: "Failed to add question",
        description: error.message,
      });
    },
  });

  // Delete all questions (temporary for testing)
  const deleteAllQuestionsMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("DELETE", `/api/generated-questions/flush-all`);
      return await res.json();
    },
    onSuccess: () => {
      setCurrentBatch([]);
      setBatchAnswers({});
      queryClient.invalidateQueries({ queryKey: ["/api/generated-questions", projectId] });
      queryClient.refetchQueries({ queryKey: ["/api/generated-questions", projectId] });
      toast({ 
        title: "All questions deleted", 
        description: "Successfully cleared all interview questions" 
      });
    },
    onError: (error: Error) => {
      toast({
        variant: "destructive",
        title: "Delete failed",
        description: error.message,
      });
    },
  });

  // Generate answer for a question
  const generateAnswerMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("POST", `/api/generated-questions/${id}/generate-answer`, {});
      return await res.json();
    },
    onMutate: (id: string) => {
      setGeneratingQuestionId(id);
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/generated-questions", projectId] });
      const wordCount = data.wordCount || 0;
      const isValid = wordCount >= 150 && wordCount <= 180;
      toast({ 
        title: "Answer generated successfully",
        description: `Word count: ${wordCount} ${isValid ? '✓' : '⚠️ (target: 150-180)'}`
      });
    },
    onError: (error: any) => {
      toast({ 
        title: "Failed to generate answer",
        description: error.message || "Please try again",
        variant: "destructive"
      });
    },
    onSettled: () => {
      setGeneratingQuestionId(null);
    },
  });

  // Process to RAG database
  const processToRagMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/generated-questions/process-to-rag", {});
      return await res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/generated-questions", projectId] });
      toast({
        title: "Saved to RAG database",
        description: `Processed ${data.processed} questions`,
      });
    },
  });

  // AI Conversational Interview Mutations
  const nextQuestionMutation = useMutation({
    mutationFn: async () => {
      if (!conversationalSessionId) throw new Error('No session');
      const res = await apiRequest("POST", `/api/interview-sessions/${conversationalSessionId}/next-question`, {
        questions: generatedQuestions.map(q => ({ id: q.id, question: q.question })),
      });
      return await res.json();
    },
    onSuccess: (data) => {
      if (data.completed) {
        toast({ title: "Interview completed!", description: "All questions have been answered." });
      } else {
        setCurrentAIQuestion(data.question);
        setCurrentAIQuestionId(data.questionId);
        setIsFollowUpQuestion(data.isFollowUp || false);
      }
    },
  });

  const submitResponseMutation = useMutation({
    mutationFn: async (responseData: { response: string; responseMethod: string }) => {
      if (!conversationalSessionId) throw new Error('No session');
      const res = await apiRequest("POST", `/api/interview-sessions/${conversationalSessionId}/submit-response`, {
        questionId: currentAIQuestionId,
        question: currentAIQuestion,
        response: responseData.response,
        responseMethod: responseData.responseMethod,
        isFollowUp: isFollowUpQuestion,
        questions: generatedQuestions.map(q => ({ id: q.id, question: q.question })),
      });
      return await res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/interview-sessions", conversationalSessionId, "conversation"] });
      queryClient.invalidateQueries({ queryKey: ["/api/generated-questions", projectId] });
      setCurrentResponse("");
      
      if (data.followUpQuestion) {
        setCurrentAIQuestion(data.followUpQuestion);
        setIsFollowUpQuestion(true);
        toast({
          title: "Follow-up question",
          description: "The AI interviewer wants to explore this further.",
        });
      } else {
        setIsFollowUpQuestion(false);
        nextQuestionMutation.mutate();
      }
    },
  });

  const skipQuestionMutation = useMutation({
    mutationFn: async () => {
      if (!conversationalSessionId) throw new Error('No session');
      const res = await apiRequest("POST", `/api/interview-sessions/${conversationalSessionId}/skip-question`, {
        questions: generatedQuestions.map(q => ({ id: q.id, question: q.question })),
      });
      return await res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/interview-sessions", conversationalSessionId, "conversation"] });
      if (data.completed) {
        toast({ title: "Interview completed!" });
      } else {
        setIsFollowUpQuestion(false);
        nextQuestionMutation.mutate();
      }
    },
  });

  // Initialize AI conversation when session is ready
  useEffect(() => {
    if (conversationalSessionId && !currentAIQuestion) {
      nextQuestionMutation.mutate();
    }
  }, [conversationalSessionId]);

  // Regenerate questions for project
  const regenerateQuestionsMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/projects/${projectId}/regenerate-questions`, {});
      return await res.json();
    },
    onSuccess: () => {
      toast({
        title: "Question regeneration started",
        description: "200 questions are being generated. The page will automatically refresh when complete (2-3 minutes).",
      });
      
      // Clear any existing polling interval
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
      }
      
      // Poll for completion with timeout (max 5 minutes)
      let pollCount = 0;
      const maxPolls = 60; // 60 polls * 5 seconds = 5 minutes max
      
      pollIntervalRef.current = setInterval(async () => {
        pollCount++;
        
        // Timeout after max polls
        if (pollCount >= maxPolls) {
          if (pollIntervalRef.current) {
            clearInterval(pollIntervalRef.current);
            pollIntervalRef.current = null;
          }
          toast({
            variant: "destructive",
            title: "Generation timeout",
            description: "Question generation is taking longer than expected. Please refresh the page to check status.",
          });
          return;
        }
        
        try {
          const projectRes = await fetch(`/api/projects/${projectId}`, {
            headers: { 'Content-Type': 'application/json' }
          });
          
          if (!projectRes.ok) {
            throw new Error(`Status check failed: ${projectRes.status}`);
          }
          
          const projectData = await projectRes.json();
          
          if (projectData.questionGenerationStatus === 'completed') {
            if (pollIntervalRef.current) {
              clearInterval(pollIntervalRef.current);
              pollIntervalRef.current = null;
            }
            queryClient.invalidateQueries({ queryKey: ["/api/generated-questions", projectId] });
            queryClient.invalidateQueries({ queryKey: ["/api/projects", projectId] });
            toast({
              title: "Questions generated successfully!",
              description: "Your questions are now ready to review.",
            });
          } else if (projectData.questionGenerationStatus === 'failed') {
            if (pollIntervalRef.current) {
              clearInterval(pollIntervalRef.current);
              pollIntervalRef.current = null;
            }
            toast({
              variant: "destructive",
              title: "Question generation failed",
              description: projectData.questionGenerationError || "Unknown error occurred",
            });
          }
        } catch (error) {
          console.error('Polling error:', error);
          // Don't stop polling on fetch errors, just log them
        }
      }, 5000); // Poll every 5 seconds
    },
    onError: (error: Error) => {
      toast({
        variant: "destructive",
        title: "Failed to start regeneration",
        description: error.message,
      });
    },
  });

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const handleUpload = () => {
    if (selectedFile) {
      uploadMutation.mutate(selectedFile);
    }
  };

  const handleCrawl = () => {
    if (crawlUrl.trim()) {
      crawlMutation.mutate(crawlUrl);
    }
  };

  // Clean up voice input similar to Whisper Flow
  const cleanupVoiceTranscript = (text: string): string => {
    if (!text) return text;
    
    // Remove common filler words
    const fillerWords = /\b(um|uh|like|you know|sort of|kind of|basically|actually|literally|so|well|i mean)\b/gi;
    let cleaned = text.replace(fillerWords, '');
    
    // Remove extra spaces
    cleaned = cleaned.replace(/\s+/g, ' ').trim();
    
    // Remove duplicate consecutive words
    cleaned = cleaned.replace(/\b(\w+)\s+\1\b/gi, '$1');
    
    // Capitalize first letter
    if (cleaned.length > 0) {
      cleaned = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
    }
    
    // Add period at end if missing punctuation
    if (cleaned.length > 0 && !/[.!?]$/.test(cleaned)) {
      cleaned += '.';
    }
    
    return cleaned;
  };

  const handleStartVoiceInput = (questionId: string) => {
    setAnsweringQuestion(questionId);
    setAnswerMode('voice');
    setIsRecording(true);

    // Check for browser speech recognition support
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      toast({
        variant: "destructive",
        title: "Speech recognition not supported",
        description: "Please use a modern browser like Chrome or Edge"
      });
      setIsRecording(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onresult = (event: any) => {
      let interimText = '';
      let finalText = '';
      
      // Only process NEW results (from resultIndex onwards) to avoid duplication
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalText += transcript + ' ';
        } else {
          interimText += transcript;
        }
      }
      
      // Update final transcription (only append newly finalized words)
      if (finalText) {
        setTranscription(prev => ({
          ...prev,
          [questionId]: (prev[questionId] || '') + finalText
        }));
      }
      
      // Update interim (replace with current in-progress words)
      setInterimTranscript(prev => ({
        ...prev,
        [questionId]: interimText
      }));
    };

    recognition.onerror = (event: any) => {
      toast({
        variant: "destructive",
        title: "Speech recognition error",
        description: event.error
      });
      setIsRecording(false);
    };

    recognition.onend = () => {
      setIsRecording(false);
    };

    recognition.start();

    // Store recognition instance for stopping later
    (window as any).currentRecognition = recognition;
  };

  const handleStopVoiceInput = () => {
    const recognition = (window as any).currentRecognition;
    if (recognition) {
      recognition.stop();
    }
    setIsRecording(false);
    
    // Apply cleanup to transcription before finalizing
    setTranscription(prev => {
      const cleaned: Record<string, string> = {};
      for (const [id, text] of Object.entries(prev)) {
        cleaned[id] = cleanupVoiceTranscript(text);
      }
      return cleaned;
    });
    
    // Clear interim when stopping
    setInterimTranscript({});
  };

  const handleStartTextInput = (questionId: string) => {
    setAnsweringQuestion(questionId);
    setAnswerMode('text');
  };

  const handleToggleQuestionSelection = (questionId: string) => {
    const newSelection = new Set(selectedQuestions);
    if (newSelection.has(questionId)) {
      newSelection.delete(questionId);
    } else {
      newSelection.add(questionId);
    }
    setSelectedQuestions(newSelection);
  };

  const handleDeleteSelectedQuestions = () => {
    if (selectedQuestions.size === 0) {
      toast({
        title: "No questions selected",
        description: "Please select questions to delete"
      });
      return;
    }

    if (confirm(`Are you sure you want to delete ${selectedQuestions.size} selected question(s)?`)) {
      selectedQuestions.forEach(id => {
        deleteQuestionMutation.mutate(id);
      });
      setSelectedQuestions(new Set());
    }
  };

  return (
    <BrandedLayout>
      <div className="max-w-7xl mx-auto">
        <ProjectWorkflowHeader
          currentStep={2}
          projectId={projectId!}
          projectName={project?.name}
          showBackButton={false}
          showNextButton={true}
          nextButtonLabel="Next: Content Programming"
        />

        {/* Tutorial Button */}
        <div className="flex justify-end mb-4">
          <Button 
            variant="default" 
            size="sm" 
            className="border-2 border-white"
            style={{ backgroundColor: branding.buttonColor }}
            onClick={() => setShowTutorial(true)}
            data-testid="button-tutorial"
          >
            <PlayCircle className="w-4 h-4 mr-2" />
            Tutorial
          </Button>
        </div>

        {/* Three-Tab Interface */}
        <Tabs defaultValue="interview" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="interview" data-testid="tab-interview">
              <MessageSquare className="w-4 h-4 mr-2" />
              Interview
            </TabsTrigger>
            <TabsTrigger value="documents" data-testid="tab-documents">
              <FileText className="w-4 h-4 mr-2" />
              Document Library
            </TabsTrigger>
            <TabsTrigger value="crawl" data-testid="tab-crawl">
              <Globe className="w-4 h-4 mr-2" />
              URL Crawling
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: Document Library */}
          <TabsContent value="documents" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Upload Documents</CardTitle>
                <CardDescription>
                  Upload PDF, DOCX, or TXT files. Questions will be generated automatically.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-end gap-4">
                  <div className="flex-1">
                    <Label htmlFor="file-upload">Select File</Label>
                    <Input
                      id="file-upload"
                      type="file"
                      accept=".pdf,.docx,.txt"
                      onChange={handleFileSelect}
                      data-testid="input-file-upload"
                    />
                    {selectedFile && (
                      <p className="text-sm text-muted-foreground mt-1">
                        Selected: {selectedFile.name} ({(selectedFile.size / 1024).toFixed(1)} KB)
                      </p>
                    )}
                  </div>
                  <Button
                    variant="default"
                    className="border-2 border-white"
                    style={{ backgroundColor: branding.buttonColor }}
                    onClick={handleUpload}
                    disabled={!selectedFile || uploadMutation.isPending}
                    data-testid="button-upload-document"
                  >
                    {uploadMutation.isPending ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Uploading...
                      </>
                    ) : (
                      <>
                        <Upload className="w-4 h-4 mr-2" />
                        Upload
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Document Library Table */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Document Library</CardTitle>
                    <CardDescription>
                      {documents.length} document{documents.length !== 1 ? "s" : ""} uploaded
                    </CardDescription>
                  </div>
                  {documents.length > 0 && (
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => {
                        if (confirm("Are you sure you want to delete all documents? This cannot be undone.")) {
                          flushDocumentsMutation.mutate();
                        }
                      }}
                      disabled={flushDocumentsMutation.isPending}
                      data-testid="button-flush-documents"
                    >
                      {flushDocumentsMutation.isPending ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Flushing...
                        </>
                      ) : (
                        "Flush All"
                      )}
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {documentsLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 animate-spin" />
                  </div>
                ) : documents.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    No documents uploaded yet
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>File Name</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Uploaded</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {documents.map((doc) => (
                        <TableRow key={doc.id} data-testid={`row-document-${doc.id}`}>
                          <TableCell className="font-medium" data-testid={`text-doc-name-${doc.id}`}>
                            {doc.originalName}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{doc.fileType.toUpperCase()}</Badge>
                          </TableCell>
                          <TableCell>
                            {doc.processed ? (
                              <Badge variant="default" className="bg-green-500">
                                <CheckCircle className="w-3 h-3 mr-1" />
                                Processed
                              </Badge>
                            ) : (
                              <Badge variant="secondary">
                                <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                                Processing
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            {new Date(doc.uploadedAt).toLocaleDateString()}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 2: URL Crawling */}
          <TabsContent value="crawl" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Crawl Web Pages</CardTitle>
                <CardDescription>
                  Enter a URL to crawl and extract content. Questions will be generated automatically.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-end gap-4">
                  <div className="flex-1">
                    <Label htmlFor="crawl-url">Website URL</Label>
                    <Input
                      id="crawl-url"
                      type="url"
                      placeholder="https://example.com/page"
                      value={crawlUrl}
                      onChange={(e) => setCrawlUrl(e.target.value)}
                      data-testid="input-crawl-url"
                    />
                  </div>
                  <Button
                    onClick={handleCrawl}
                    disabled={!crawlUrl.trim() || crawlMutation.isPending}
                    className="border-2 border-white"
                    style={{ backgroundColor: branding.buttonColor }}
                    data-testid="button-crawl-url"
                  >
                    {crawlMutation.isPending ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Crawling...
                      </>
                    ) : (
                      <>
                        <Globe className="w-4 h-4 mr-2" />
                        Crawl Page
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Crawled Pages Table */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Crawled Pages</CardTitle>
                    <CardDescription>
                      {crawledPages.length} page{crawledPages.length !== 1 ? "s" : ""} crawled
                    </CardDescription>
                  </div>
                  {crawledPages.length > 0 && (
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => {
                        if (confirm("Are you sure you want to delete all crawled pages? This cannot be undone.")) {
                          flushPagesMutation.mutate();
                        }
                      }}
                      disabled={flushPagesMutation.isPending}
                      data-testid="button-flush-pages"
                    >
                      {flushPagesMutation.isPending ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Flushing...
                        </>
                      ) : (
                        "Flush All"
                      )}
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {pagesLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 animate-spin" />
                  </div>
                ) : crawledPages.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    No pages crawled yet
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Page Title</TableHead>
                        <TableHead>URL</TableHead>
                        <TableHead>Crawled</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {crawledPages.map((page) => (
                        <TableRow key={page.id} data-testid={`row-page-${page.id}`}>
                          <TableCell className="font-medium" data-testid={`text-page-title-${page.id}`}>
                            {page.title || "Untitled"}
                          </TableCell>
                          <TableCell className="max-w-xs truncate" title={page.url}>
                            {page.url}
                          </TableCell>
                          <TableCell>
                            {new Date(page.crawledAt).toLocaleDateString()}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 3: Interview */}
          <TabsContent value="interview" className="space-y-6">
            {generatedQuestions.length === 0 ? (
              <Card>
                <CardContent className="pt-6">
                  <div className="text-center py-8 text-muted-foreground">
                    <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4" />
                    <p className="text-lg font-semibold mb-2">Generating initial questions...</p>
                    <p className="text-sm">Please wait while we prepare your interview questions based on your project.</p>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>Project Interview</CardTitle>
                      <CardDescription>
                        Progress: {aiProgress.baseCompleted} / {aiProgress.total} questions answered
                      </CardDescription>
                    </div>
                    <Button
                      variant="outline"
                      onClick={() => setIsAddQuestionOpen(true)}
                      data-testid="button-add-question"
                    >
                      <MessageSquare className="w-4 h-4 mr-2" />
                      Add Question
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-6">
                  {currentAIQuestion ? (
                    <div className="space-y-4">
                      {/* Current Question Block */}
                      <div className="border rounded-lg p-6 bg-muted/30">
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex-1">
                            <h3 className="text-lg font-semibold mb-2">
                              {currentAIQuestion}
                            </h3>
                            {isFollowUpQuestion && (
                              <p className="text-sm text-muted-foreground">
                                The AI interviewer generated this follow-up to explore your answer in more depth.
                              </p>
                            )}
                          </div>
                          {currentAIQuestionId && !isFollowUpQuestion && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => {
                                if (window.confirm('Delete this question?')) {
                                  deleteQuestionMutation.mutate(currentAIQuestionId);
                                  skipQuestionMutation.mutate();
                                }
                              }}
                              data-testid={`button-delete-question-${currentAIQuestionId}`}
                            >
                              <Trash2 className="w-4 h-4 text-destructive" />
                            </Button>
                          )}
                        </div>

                        {/* Answer Input */}
                        <div className="space-y-3">
                          <Label>Your Answer:</Label>
                          <Textarea
                            value={currentResponse}
                            onChange={(e) => setCurrentResponse(e.target.value)}
                            placeholder="Type your answer here or use voice input..."
                            rows={6}
                            data-testid={`textarea-answer-${currentAIQuestionId || 'ai'}`}
                          />

                          {/* Text/Voice Toggle */}
                          <div className="flex items-center justify-between pt-2">
                            <div className="flex items-center gap-2">
                              <Button
                                variant={questionAnswerMode === 'text' ? 'default' : 'outline'}
                                size="sm"
                                onClick={() => {
                                  setQuestionAnswerMode('text');
                                  if (isRecording && recognitionRef.current) {
                                    recognitionRef.current.stop();
                                    setIsRecording(false);
                                  }
                                }}
                                data-testid="button-text-mode"
                              >
                                <Type className="w-4 h-4 mr-2" />
                                Text
                              </Button>
                              <Button
                                variant={questionAnswerMode === 'voice' ? 'default' : 'outline'}
                                size="sm"
                                onClick={() => {
                                  setQuestionAnswerMode('voice');
                                  if (recognitionRef.current) {
                                    if (!isRecording) {
                                      recognitionRef.current.start();
                                      setIsRecording(true);
                                      toast({ title: "Voice recording started" });
                                    } else {
                                      recognitionRef.current.stop();
                                      setIsRecording(false);
                                      toast({ title: "Voice recording stopped" });
                                    }
                                  } else {
                                    toast({
                                      variant: "destructive",
                                      title: "Voice not supported",
                                      description: "Your browser doesn't support voice input",
                                    });
                                  }
                                }}
                                data-testid="button-voice-mode"
                              >
                                {isRecording ? (
                                  <MicOff className="w-4 h-4 mr-2 animate-pulse" />
                                ) : (
                                  <Mic className="w-4 h-4 mr-2" />
                                )}
                                Voice {isRecording && '(Recording...)'}
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex items-center justify-end pt-4">
                        <Button
                          className="border-2 border-white"
                          style={{ backgroundColor: branding.buttonColor }}
                          onClick={() => {
                            if (currentResponse.trim()) {
                              submitResponseMutation.mutate({
                                response: currentResponse,
                                responseMethod: questionAnswerMode,
                              });
                            } else {
                              toast({
                                variant: "destructive",
                                title: "Answer required",
                                description: "Please provide an answer before continuing",
                              });
                            }
                          }}
                          disabled={!currentResponse.trim() || submitResponseMutation.isPending}
                          data-testid="button-next-question"
                        >
                          {submitResponseMutation.isPending ? (
                            <>
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              Processing...
                            </>
                          ) : (
                            <>
                              Next Question
                              <ArrowRight className="w-4 h-4 ml-2" />
                            </>
                          )}
                        </Button>
                      </div>

                      {/* Conversation History */}
                      {conversation.length > 0 && (
                        <div className="mt-6">
                          <h4 className="text-sm font-semibold mb-3">Conversation History</h4>
                          <div className="space-y-2 max-h-64 overflow-y-auto border rounded-lg p-4 bg-muted/10">
                            {conversation.map((msg, idx) => (
                              <div
                                key={idx}
                                className={`flex gap-2 ${
                                  msg.role === 'interviewer' ? 'justify-start' : 'justify-end'
                                }`}
                              >
                                <div
                                  className={`rounded-lg p-3 max-w-[80%] ${
                                    msg.role === 'interviewer'
                                      ? 'bg-muted text-foreground'
                                      : 'bg-primary text-primary-foreground'
                                  }`}
                                >
                                  <div className="flex items-center gap-2 mb-1">
                                    {msg.role === 'interviewer' ? (
                                      <Bot className="w-3 h-3" />
                                    ) : (
                                      <User className="w-3 h-3" />
                                    )}
                                    <span className="text-xs font-semibold">
                                      {msg.role === 'interviewer' ? 'AI Interviewer' : 'You'}
                                    </span>
                                    {msg.isFollowUp && (
                                      <Badge variant="outline" className="text-xs">
                                        <Sparkles className="w-2 h-2 mr-1" />
                                        Follow-up
                                      </Badge>
                                    )}
                                  </div>
                                  <p className="text-sm">{msg.content}</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4" />
                      <p className="text-muted-foreground">Loading next question...</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>

        {/* Edit Answer Dialog */}
        <Dialog open={editingQuestion !== null} onOpenChange={(open) => !open && setEditingQuestion(null)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Edit Answer</DialogTitle>
              <DialogDescription>
                Modify the answer to this question (Target: 150-180 words for optimal video generation)
              </DialogDescription>
            </DialogHeader>
            {editingQuestion && (() => {
              const wordCount = editText.trim().split(/\s+/).filter(w => w.length > 0).length;
              const isValidWordCount = wordCount >= 150 && wordCount <= 180;
              const isTooShort = wordCount > 0 && wordCount < 150;
              const isTooLong = wordCount > 180;
              
              return (
                <div className="space-y-4">
                  <div>
                    <Label className="font-medium">Question:</Label>
                    <p className="text-sm text-muted-foreground mt-1">{editingQuestion.question}</p>
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <Label htmlFor="edit-answer">Answer:</Label>
                      <Badge variant={isValidWordCount ? 'default' : isTooShort ? 'secondary' : 'destructive'}>
                        {wordCount} words {isValidWordCount ? '✓' : isTooShort ? `(need ${150 - wordCount} more)` : `(${wordCount - 180} over limit)`}
                      </Badge>
                    </div>
                    <Textarea
                      id="edit-answer"
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      rows={8}
                      data-testid="input-edit-answer"
                      className={!isValidWordCount && wordCount > 0 ? 'border-yellow-500' : ''}
                    />
                    {isTooLong && (
                      <p className="text-xs text-destructive mt-1">
                        ⚠️ Answer exceeds 180 words. Videos over 60 seconds cost 2× more to generate.
                      </p>
                    )}
                    {isTooShort && wordCount > 0 && (
                      <p className="text-xs text-muted-foreground mt-1">
                        💡 Aim for 150-180 words for optimal 60-second video generation.
                      </p>
                    )}
                  </div>
                </div>
              );
            })()}
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setEditingQuestion(null)}
                data-testid="button-cancel-edit"
              >
                Cancel
              </Button>
              <Button
                className="border-2 border-white"
                style={{ backgroundColor: branding.buttonColor }}
                onClick={() => {
                  if (editingQuestion && editText.trim()) {
                    updateQuestionMutation.mutate({
                      id: editingQuestion.id,
                      updates: { answer: editText }
                    });
                    setEditingQuestion(null);
                  }
                }}
                disabled={updateQuestionMutation.isPending}
                data-testid="button-save-edit"
              >
                {updateQuestionMutation.isPending ? "Saving..." : "Save Changes"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Add Question Dialog */}
        <Dialog open={isAddQuestionOpen} onOpenChange={setIsAddQuestionOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Custom Question</DialogTitle>
              <DialogDescription>
                Create a custom question for the interview
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="new-question">Question Text</Label>
                <Textarea
                  id="new-question"
                  value={newQuestionText}
                  onChange={(e) => setNewQuestionText(e.target.value)}
                  placeholder="Enter your question..."
                  rows={4}
                  data-testid="input-new-question"
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setIsAddQuestionOpen(false);
                  setNewQuestionText("");
                }}
                data-testid="button-cancel-add-question"
              >
                Cancel
              </Button>
              <Button
                className="border-2 border-white"
                style={{ backgroundColor: branding.buttonColor }}
                onClick={() => {
                  if (newQuestionText.trim()) {
                    createQuestionMutation.mutate(newQuestionText.trim());
                  } else {
                    toast({
                      variant: "destructive",
                      title: "Question required",
                      description: "Please enter a question",
                    });
                  }
                }}
                disabled={createQuestionMutation.isPending || !newQuestionText.trim()}
                data-testid="button-submit-new-question"
              >
                {createQuestionMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Adding...
                  </>
                ) : (
                  "Add Question"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Tutorial Modal */}
        <TutorialModal
          open={showTutorial}
          onClose={() => setShowTutorial(false)}
          title="Step 2: Upload & Interview Tutorial"
          scribeId={undefined} // TODO: Add Scribe ID after creating tutorial
        />
      </div>
    </BrandedLayout>
  );
}
