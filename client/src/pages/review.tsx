import { useState, useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import BrandedLayout from "@/components/BrandedLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useBranding } from "@/contexts/BrandingContext";
import { MessageSquare, ThumbsUp, ThumbsDown, CheckCircle, Clock, Search, FileText } from "lucide-react";
import type { Project, GeneratedQuestion } from "@shared/schema";

export default function ReviewPage() {
  const { branding } = useBranding();
  const [selectedProjectId, setSelectedProjectId] = useState<string>("all");
  const [selectedQuestionId, setSelectedQuestionId] = useState<string>("");
  
  useEffect(() => {
    document.title = "Review - MuseumMind V2";
  }, []);
  
  const { data: projects, isLoading: projectsLoading } = useQuery<Project[]>({
    queryKey: ["/api/projects"],
  });

  // Fetch all questions across all projects or for selected project
  const { data: questions, isLoading: questionsLoading } = useQuery<GeneratedQuestion[]>({
    queryKey: ["/api/questions", selectedProjectId],
    queryFn: async () => {
      const url = selectedProjectId === "all" 
        ? "/api/questions" 
        : `/api/projects/${selectedProjectId}/questions`;
      const response = await fetch(url);
      if (!response.ok) return [];
      return response.json();
    },
  });

  // Get the selected question details
  const selectedQuestion = useMemo(() => {
    if (!selectedQuestionId || !questions) return null;
    return questions.find(q => String(q.id) === selectedQuestionId);
  }, [selectedQuestionId, questions]);

  // Stats calculations
  const stats = useMemo(() => {
    if (!questions) return { total: 0, pending: 0, approved: 0, rejected: 0 };
    return {
      total: questions.length,
      pending: questions.filter(q => q.status === 'pending' || q.status === 'answered').length,
      approved: questions.filter(q => q.isApproved === true).length,
      rejected: questions.filter(q => q.isApproved === false && q.status !== 'pending').length,
    };
  }, [questions]);

  // Reset question selection when project changes
  useEffect(() => {
    setSelectedQuestionId("");
  }, [selectedProjectId]);

  return (
    <BrandedLayout>
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Review</h1>
          <p className="text-muted-foreground">
            Review generated questions and answers from your projects
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <Card style={{ backgroundColor: branding.cardColor }}>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-900">
                  <MessageSquare className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold" data-testid="text-total-questions">{stats.total}</p>
                  <p className="text-sm text-muted-foreground">Total Questions</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card style={{ backgroundColor: branding.cardColor }}>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-amber-100 dark:bg-amber-900">
                  <Clock className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold" data-testid="text-pending-questions">{stats.pending}</p>
                  <p className="text-sm text-muted-foreground">Pending Review</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card style={{ backgroundColor: branding.cardColor }}>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-green-100 dark:bg-green-900">
                  <ThumbsUp className="w-5 h-5 text-green-600 dark:text-green-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold" data-testid="text-approved-questions">{stats.approved}</p>
                  <p className="text-sm text-muted-foreground">Approved</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card style={{ backgroundColor: branding.cardColor }}>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-red-100 dark:bg-red-900">
                  <ThumbsDown className="w-5 h-5 text-red-600 dark:text-red-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold" data-testid="text-rejected-questions">{stats.rejected}</p>
                  <p className="text-sm text-muted-foreground">Rejected</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Review Card */}
        <Card style={{ backgroundColor: branding.cardColor }}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Search className="w-5 h-5" />
              Review Generated Answers
            </CardTitle>
            <CardDescription>
              Select a project and question to review its generated answer
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Project Selector */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Select Project</label>
              <Select value={selectedProjectId} onValueChange={setSelectedProjectId}>
                <SelectTrigger className="w-full" data-testid="select-project">
                  <SelectValue placeholder="Choose a project..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Projects</SelectItem>
                  {projects?.map((project) => (
                    <SelectItem key={project.id} value={String(project.id)}>
                      {project.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Question Selector */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Select Question</label>
              {questionsLoading ? (
                <Skeleton className="h-10 w-full" />
              ) : questions && questions.length > 0 ? (
                <Select value={selectedQuestionId} onValueChange={setSelectedQuestionId}>
                  <SelectTrigger className="w-full" data-testid="select-question">
                    <SelectValue placeholder="Choose a question to review..." />
                  </SelectTrigger>
                  <SelectContent>
                    <ScrollArea className="max-h-[300px]">
                      {questions.map((question) => (
                        <SelectItem key={question.id} value={String(question.id)}>
                          <div className="flex items-center gap-2">
                            <span className="truncate max-w-[400px]">{question.question}</span>
                            {question.isApproved === true && (
                              <CheckCircle className="w-3 h-3 text-green-500 shrink-0" />
                            )}
                          </div>
                        </SelectItem>
                      ))}
                    </ScrollArea>
                  </SelectContent>
                </Select>
              ) : (
                <div className="text-sm text-muted-foreground p-3 bg-muted/50 rounded-md">
                  No questions available. Generate questions in your project's Content Programming step.
                </div>
              )}
            </div>

            {/* Answer Display */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Answer</label>
              {selectedQuestion ? (
                <div className="space-y-4">
                  {/* Question Display */}
                  <div className="p-4 bg-muted/50 rounded-lg border">
                    <div className="flex items-start gap-3">
                      <MessageSquare className="w-5 h-5 text-muted-foreground mt-0.5 shrink-0" />
                      <div className="flex-1">
                        <p className="font-medium text-foreground" data-testid="text-selected-question">
                          {selectedQuestion.question}
                        </p>
                        <div className="flex items-center gap-2 mt-2">
                          <Badge variant="outline" className="text-xs">
                            {selectedQuestion.targetAudience || 'General'}
                          </Badge>
                          {selectedQuestion.isApproved === true && (
                            <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 text-xs">
                              Approved
                            </Badge>
                          )}
                          {selectedQuestion.isApproved === false && selectedQuestion.status !== 'pending' && (
                            <Badge className="bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200 text-xs">
                              Rejected
                            </Badge>
                          )}
                          {(selectedQuestion.status === 'pending' || selectedQuestion.status === 'answered') && selectedQuestion.isApproved === null && (
                            <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200 text-xs">
                              Pending Review
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Answer Text Box */}
                  <div 
                    className="p-4 bg-white dark:bg-gray-900 rounded-lg border min-h-[200px]"
                    data-testid="text-answer-display"
                  >
                    {selectedQuestion.answer ? (
                      <div className="prose prose-sm dark:prose-invert max-w-none">
                        <p className="whitespace-pre-wrap text-foreground leading-relaxed">
                          {selectedQuestion.answer}
                        </p>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center h-full py-8 text-center">
                        <FileText className="w-8 h-8 text-muted-foreground mb-2" />
                        <p className="text-muted-foreground">
                          No answer has been generated yet for this question.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div 
                  className="p-8 bg-muted/30 rounded-lg border border-dashed min-h-[200px] flex flex-col items-center justify-center text-center"
                  data-testid="empty-answer-state"
                >
                  <Search className="w-12 h-12 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium text-foreground mb-2">
                    Select a Question to Review
                  </h3>
                  <p className="text-muted-foreground max-w-sm">
                    Choose a question from the dropdown above to view its generated answer.
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </BrandedLayout>
  );
}
