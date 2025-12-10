import { useState, useEffect } from "react";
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
  CheckCircle,
  XCircle,
  Edit,
  Trash2,
  Loader2,
  MessageSquare,
  Mic,
  Save,
  Sparkles,
  AlertCircle,
} from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import BrandedLayout from "@/components/BrandedLayout";
import { useBranding } from "@/contexts/BrandingContext";
import InterviewInterface from "@/components/InterviewInterface";
import ConversationalInterviewUI from "@/components/ConversationalInterviewUI";
import { Switch } from "@/components/ui/switch";

interface GeneratedQuestion {
  id: string;
  question: string;
  answer?: string;
  source: string;
  status: string;
  expertiseLevel?: string;
  isProcessed?: boolean;
  documentId?: string;
  crawledPageId?: string;
}

export default function ProjectQuestions() {
  const { projectId } = useParams();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [editingQuestion, setEditingQuestion] = useState<GeneratedQuestion | null>(null);
  const [editedText, setEditedText] = useState("");
  const [editedAnswer, setEditedAnswer] = useState("");
  
  // Answer generation progress state
  const [isPolling, setIsPolling] = useState(false);
  
  // Conversational mode state
  const [useConversationalMode, setUseConversationalMode] = useState(false);
  const [conversationalSessionId, setConversationalSessionId] = useState<string | null>(null);
  const [staffName, setStaffName] = useState("");

  // Fetch project details
  const { data: project } = useQuery<any>({
    queryKey: ["/api/projects", projectId],
  });

  // Fetch generated questions for this project
  const { data: questions = [], isLoading } = useQuery<GeneratedQuestion[]>({
    queryKey: ["/api/generated-questions", projectId],
    queryFn: async () => {
      const res = await fetch(`/api/generated-questions?projectId=${projectId}`);
      if (!res.ok) throw new Error('Failed to fetch questions');
      return res.json();
    },
  });

  // Generate RAG answer for a question
  const generateAnswerMutation = useMutation({
    mutationFn: async (questionId: string) => {
      const question = questions.find(q => q.id === questionId);
      if (!question) throw new Error("Question not found");
      
      const res = await apiRequest("POST", "/api/search", {
        query: question.question,
        sessionId: "admin-preview",
      });
      return await res.json();
    },
    onSuccess: (data, questionId) => {
      // Update the question with the generated answer
      const question = questions.find(q => q.id === questionId);
      if (question) {
        updateQuestionMutation.mutate({
          questionId,
          data: { answer: data.answer },
        });
      }
    },
  });

  // Update question
  const updateQuestionMutation = useMutation({
    mutationFn: async ({ questionId, data }: { questionId: string; data: any }) => {
      const res = await apiRequest("PATCH", `/api/generated-questions/${questionId}`, data);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/generated-questions", projectId] });
      toast({ title: "Question updated" });
      setEditingQuestion(null);
    },
  });

  // Delete question
  const deleteQuestionMutation = useMutation({
    mutationFn: async (questionId: string) => {
      await apiRequest("DELETE", `/api/generated-questions/${questionId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/generated-questions", projectId] });
      toast({ title: "Question deleted" });
    },
  });

  // Trigger answer generation
  const triggerAnswerGenerationMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/projects/${projectId}/generate-answers`, {});
      return await res.json();
    },
    onSuccess: (data) => {
      if (data.status === 'generating') {
        setIsPolling(true);
        toast({ 
          title: "Answer generation started",
          description: `Generating answers for ${data.total} questions...`
        });
      } else if (data.message) {
        toast({ title: data.message });
      }
    },
    onError: (error: any) => {
      const errorMsg = error.message || "Failed to start answer generation";
      toast({
        variant: "destructive",
        title: "Generation failed",
        description: errorMsg
      });
    }
  });

  // Poll answer generation progress
  const { data: answerProgress } = useQuery({
    queryKey: ['/api/projects', projectId, 'answer-generation-progress'],
    queryFn: async () => {
      const res = await fetch(`/api/projects/${projectId}/answer-generation-progress`, {
        credentials: 'include'
      });
      if (!res.ok) throw new Error('Failed to fetch progress');
      return await res.json();
    },
    enabled: isPolling || (project?.answerGenerationStatus === 'generating'),
    refetchInterval: isPolling ? 3000 : false,
  });

  // Handle answer generation status changes
  useEffect(() => {
    if (answerProgress) {
      if (answerProgress.status === 'completed') {
        if (isPolling) {
          setIsPolling(false);
          queryClient.invalidateQueries({ queryKey: ["/api/generated-questions", projectId] });
          toast({
            title: "Answer generation complete!",
            description: `Successfully generated ${answerProgress.progress} answers.`
          });
        }
      } else if (answerProgress.status === 'failed') {
        if (isPolling) {
          setIsPolling(false);
          toast({
            variant: "destructive",
            title: "Answer generation failed",
            description: answerProgress.error || "An error occurred during generation"
          });
        }
      }
    }
  }, [answerProgress?.status, isPolling, answerProgress?.progress, answerProgress?.error, toast]);

  // Process question (mark as ready for RAG)
  const processQuestionMutation = useMutation({
    mutationFn: async (questionId: string) => {
      const res = await apiRequest("POST", `/api/generated-questions/${questionId}/process`);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/generated-questions", projectId] });
      toast({ title: "Question processed and ready for use" });
    },
  });

  const handleEdit = (question: GeneratedQuestion) => {
    setEditingQuestion(question);
    setEditedText(question.question);
    setEditedAnswer(question.answer || "");
  };

  const handleSaveEdit = () => {
    if (editingQuestion) {
      updateQuestionMutation.mutate({
        questionId: editingQuestion.id,
        data: {
          question: editedText,
          answer: editedAnswer,
        },
      });
    }
  };

  const getStatusBadge = (question: GeneratedQuestion) => {
    if (question.isProcessed) {
      return (
        <Badge variant="default" className="bg-green-500">
          <CheckCircle className="w-3 h-3 mr-1" />
          Processed
        </Badge>
      );
    }
    if (question.answer) {
      return (
        <Badge variant="secondary">
          <CheckCircle className="w-3 h-3 mr-1" />
          Answered
        </Badge>
      );
    }
    return (
      <Badge variant="outline">
        <XCircle className="w-3 h-3 mr-1" />
        Pending
      </Badge>
    );
  };

  return (
    <BrandedLayout>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <Button
            variant="ghost"
            onClick={() => navigate(`/staff/projects/${projectId}/content`)}
            className="mb-4"
            data-testid="button-back-to-content"
          >
            ← Back to Content
          </Button>
          <h1 className="text-3xl font-bold mb-2" data-testid="text-project-name">
            {project?.projectName || "Loading..."}
          </h1>
          <p className="text-muted-foreground">
            Page 3: Q&A Management - Review, edit, and manage generated questions
          </p>
        </div>

        {/* Two-Tab Interface */}
        <Tabs defaultValue="review" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="review" data-testid="tab-review">
              <MessageSquare className="w-4 h-4 mr-2" />
              Q&A Review
            </TabsTrigger>
            <TabsTrigger value="interview" data-testid="tab-interview">
              <Mic className="w-4 h-4 mr-2" />
              Staff Interview
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: Q&A Review */}
          <TabsContent value="review" className="space-y-6">
            {/* Stats Cards */}
            <div className="grid grid-cols-4 gap-4">
              <Card>
                <CardContent className="pt-6">
                  <div className="text-2xl font-bold">{questions.length}</div>
                  <div className="text-sm text-muted-foreground">Total Questions</div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <div className="text-2xl font-bold">
                    {questions.filter(q => q.answer).length}
                  </div>
                  <div className="text-sm text-muted-foreground">With Answers</div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <div className="text-2xl font-bold">
                    {questions.filter(q => q.isProcessed).length}
                  </div>
                  <div className="text-sm text-muted-foreground">Processed</div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <div className="text-2xl font-bold">
                    {questions.filter(q => !q.answer).length}
                  </div>
                  <div className="text-sm text-muted-foreground">Pending</div>
                </CardContent>
              </Card>
            </div>

            {/* Questions Table */}
            <Card>
              <CardHeader>
                <CardTitle>Generated Questions</CardTitle>
                <CardDescription>
                  Review, edit, and process questions before making them available to visitors
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 animate-spin" />
                  </div>
                ) : questions.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    No questions generated yet. Upload documents or crawl pages to get started.
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Question</TableHead>
                        <TableHead>Answer Preview</TableHead>
                        <TableHead>Source</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {questions.map((question) => (
                        <TableRow key={question.id} data-testid={`row-question-${question.id}`}>
                          <TableCell className="font-medium max-w-xs">
                            {question.question}
                          </TableCell>
                          <TableCell className="max-w-sm">
                            {question.answer ? (
                              <span className="text-sm text-muted-foreground line-clamp-2">
                                {question.answer.substring(0, 100)}...
                              </span>
                            ) : (
                              <span className="text-sm italic text-muted-foreground">
                                No answer yet
                              </span>
                            )}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{question.source}</Badge>
                          </TableCell>
                          <TableCell>{getStatusBadge(question)}</TableCell>
                          <TableCell className="text-right space-x-2">
                            {!question.answer && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => generateAnswerMutation.mutate(question.id)}
                                disabled={generateAnswerMutation.isPending}
                                data-testid={`button-generate-answer-${question.id}`}
                              >
                                Generate Answer
                              </Button>
                            )}
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleEdit(question)}
                              data-testid={`button-edit-${question.id}`}
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            {!question.isProcessed && question.answer && (
                              <Button
                                variant="default"
                                size="sm"
                                onClick={() => processQuestionMutation.mutate(question.id)}
                                disabled={processQuestionMutation.isPending}
                                data-testid={`button-process-${question.id}`}
                              >
                                Process
                              </Button>
                            )}
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => deleteQuestionMutation.mutate(question.id)}
                              data-testid={`button-delete-${question.id}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 2: Staff Interview */}
          <TabsContent value="interview" className="space-y-6">
            {/* Answer Generation Progress Card */}
            <Card data-testid="card-answer-generation">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5" />
                  AI Answer Generation
                </CardTitle>
                <CardDescription>
                  Automatically generate answers for questions using AI
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Show status if generating or failed */}
                {answerProgress && answerProgress.status === 'generating' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium">Generating answers...</span>
                      <span className="text-muted-foreground">
                        {answerProgress.progress} / {answerProgress.total} ({answerProgress.percentage}%)
                      </span>
                    </div>
                    <Progress value={answerProgress.percentage} className="h-2" />
                    <p className="text-xs text-muted-foreground">
                      This may take a few minutes. You can continue working while generation runs in the background.
                    </p>
                  </div>
                )}

                {answerProgress && answerProgress.status === 'failed' && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Generation Failed</AlertTitle>
                    <AlertDescription>
                      {answerProgress.error || "An error occurred during answer generation. Please try again."}
                    </AlertDescription>
                  </Alert>
                )}

                {answerProgress && answerProgress.status === 'completed' && !isPolling && (
                  <Alert className="border-green-500 bg-green-50 dark:bg-green-950">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    <AlertTitle className="text-green-900 dark:text-green-100">Generation Complete</AlertTitle>
                    <AlertDescription className="text-green-800 dark:text-green-200">
                      Successfully generated {answerProgress.progress} answers.
                    </AlertDescription>
                  </Alert>
                )}

                {/* Trigger Button */}
                {(!answerProgress || answerProgress.status !== 'generating') && (
                  <div className="flex items-center gap-4">
                    <Button
                      onClick={() => triggerAnswerGenerationMutation.mutate()}
                      disabled={triggerAnswerGenerationMutation.isPending || isPolling}
                      className="flex-1"
                      data-testid="button-generate-answers"
                    >
                      {triggerAnswerGenerationMutation.isPending ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Starting...
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4 mr-2" />
                          Generate Answers for Questions
                        </>
                      )}
                    </Button>
                    {answerProgress && answerProgress.total > 0 && (
                      <div className="text-sm text-muted-foreground">
                        {answerProgress.total} questions need answers
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Interview Interface */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Interview Mode</CardTitle>
                    <CardDescription>
                      Choose between traditional or AI-powered conversational interview
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-medium">Conversational AI</span>
                    <Switch
                      checked={useConversationalMode}
                      onCheckedChange={setUseConversationalMode}
                      data-testid="switch-conversational-mode"
                    />
                  </div>
                </div>
              </CardHeader>
            </Card>

            {useConversationalMode ? (
              conversationalSessionId ? (
                <ConversationalInterviewUI
                  projectId={projectId || ""}
                  sessionId={conversationalSessionId}
                  questions={questions.filter(q => q.answer).map(q => ({ id: q.id, question: q.question }))}
                  staffName={staffName}
                />
              ) : (
                <Card>
                  <CardHeader>
                    <CardTitle>Start Conversational Interview</CardTitle>
                    <CardDescription>
                      Begin an AI-powered interview with dynamic follow-up questions
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <Label htmlFor="staff-name-conv">Staff Member Name</Label>
                      <Input
                        id="staff-name-conv"
                        placeholder="e.g., Dr. Jane Smith, Curator"
                        value={staffName}
                        onChange={(e) => setStaffName(e.target.value)}
                        data-testid="input-staff-name-conv"
                      />
                    </div>
                    <Button
                      onClick={async () => {
                        if (!staffName.trim()) {
                          toast({
                            variant: "destructive",
                            title: "Name required",
                            description: "Please enter the staff member's name",
                          });
                          return;
                        }
                        try {
                          const res = await apiRequest("POST", "/api/interview-sessions", {
                            projectId,
                            staffName,
                            questionCount: questions.filter(q => q.answer).length,
                            interviewType: 'staff',
                          });
                          const session = await res.json();
                          setConversationalSessionId(session.id);
                          toast({ title: "Interview session started" });
                        } catch (error) {
                          toast({
                            variant: "destructive",
                            title: "Error",
                            description: "Failed to create interview session",
                          });
                        }
                      }}
                      className="w-full"
                      data-testid="button-start-conv-session"
                    >
                      Start Conversational Interview
                    </Button>
                  </CardContent>
                </Card>
              )
            ) : (
              <InterviewInterface
                projectId={projectId || ""}
                questions={questions.filter(q => q.answer).map(q => ({ id: q.id, question: q.question }))}
              />
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Edit Dialog */}
      <Dialog open={!!editingQuestion} onOpenChange={() => setEditingQuestion(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Question & Answer</DialogTitle>
            <DialogDescription>
              Make changes to the question or answer before processing
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="edit-question">Question</Label>
              <Textarea
                id="edit-question"
                value={editedText}
                onChange={(e) => setEditedText(e.target.value)}
                rows={3}
                data-testid="input-edit-question"
              />
            </div>
            <div>
              <Label htmlFor="edit-answer">Answer</Label>
              <Textarea
                id="edit-answer"
                value={editedAnswer}
                onChange={(e) => setEditedAnswer(e.target.value)}
                rows={6}
                placeholder="Enter or edit the answer..."
                data-testid="input-edit-answer"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setEditingQuestion(null)}
              data-testid="button-cancel-edit"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSaveEdit}
              disabled={updateQuestionMutation.isPending}
              data-testid="button-save-edit"
            >
              {updateQuestionMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Save Changes
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </BrandedLayout>
  );
}
