import { useState, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import BrandedLayout from "@/components/BrandedLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useBranding } from "@/contexts/BrandingContext";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Plus, Calendar, Palette, FileText, Settings, Search, Filter, Eye, Edit, Trash2, Users, Globe, LayoutGrid, List, Mic, BarChart3 } from "lucide-react";
import { format } from "date-fns";

interface Project {
  id: string;
  projectType: string;
  name: string;
  authorName?: string; // Step 1: Author's Name from wizard
  description?: string;
  startDate?: string;
  endDate?: string;
  colorTheme?: string; // Step 2: Color Theme from wizard
  targetAudience: string;
  language: string;
  chunkingStrategy: string;
  retrievalCount: number;
  voicePersonality: string;
  status: string;
  questionGenerationStatus?: string; // 'pending' | 'generating' | 'completed' | 'failed'
  questionGenerationError?: string;
  owner?: string;
  documentCount: number;
  crawledPageCount: number;
  createdAt?: string;
}

export default function ProjectsDashboard() {
  const { data: projects, isLoading } = useQuery<Project[]>({
    queryKey: ["/api/projects"],
  });
  const { branding } = useBranding();
  const { toast } = useToast();

  // State management
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [viewMode, setViewMode] = useState<"card" | "table">("card");
  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; project: Project | null }>({
    open: false,
    project: null,
  });

  // Delete project mutation
  const deleteMutation = useMutation({
    mutationFn: async (projectId: string) => {
      const response = await apiRequest("DELETE", `/api/projects/${projectId}`);
      if (!response.ok) throw new Error("Failed to delete project");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
      toast({
        title: "Project Deleted",
        description: "The project has been successfully deleted",
      });
      setDeleteDialog({ open: false, project: null });
    },
    onError: () => {
      toast({
        title: "Delete Failed",
        description: "Failed to delete project. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Filtered and searched projects
  const filteredProjects = useMemo(() => {
    if (!projects) return [];
    
    return projects.filter((project) => {
      // Search filter
      const matchesSearch = 
        project.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        project.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        project.owner?.toLowerCase().includes(searchQuery.toLowerCase());
      
      // Type filter
      const matchesType = typeFilter === "all" || project.projectType === typeFilter;
      
      return matchesSearch && matchesType;
    });
  }, [projects, searchQuery, typeFilter]);

  const getProjectTypeColor = (type: string) => {
    const colors: Record<string, string> = {
      museum: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
      exhibition: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
      collection: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
      theme: "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200",
      other: "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200",
    };
    return colors[type] || colors.other;
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      draft: "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200",
      published: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
      archived: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
    };
    return colors[status] || colors.draft;
  };

  const getQuestionStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      pending: "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200",
      generating: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 animate-pulse",
      completed: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
      failed: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
    };
    return colors[status] || colors.pending;
  };

  const getQuestionStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      pending: "Questions: Pending",
      generating: "Questions: Generating...",
      completed: "Questions: Ready",
      failed: "Questions: Failed",
    };
    return labels[status] || "Questions: Unknown";
  };

  return (
    <BrandedLayout>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Projects</h1>
            <p className="text-muted-foreground">
              Manage your museum exhibitions, collections, and artist projects
            </p>
          </div>
          <div className="flex items-center gap-3">
            {/* View Toggle */}
            <div className="flex items-center border rounded-md">
              <Button
                variant={viewMode === "card" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("card")}
                className="rounded-r-none"
                style={viewMode === "card" ? { backgroundColor: branding.buttonColor } : {}}
                data-testid="button-view-card"
              >
                <LayoutGrid className="w-4 h-4" />
              </Button>
              <Button
                variant={viewMode === "table" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("table")}
                className="rounded-l-none"
                style={viewMode === "table" ? { backgroundColor: branding.buttonColor } : {}}
                data-testid="button-view-table"
              >
                <List className="w-4 h-4" />
              </Button>
            </div>
            <Link href="/staff/projects/create">
              <Button 
                variant="default"
                className="flex items-center gap-2 border-2"
                style={{ backgroundColor: branding.buttonColor }}
                data-testid="button-create-project"
              >
                <Plus className="w-4 h-4" />
                Create Project
              </Button>
            </Link>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="mb-6 space-y-4">
          <div className="flex flex-col md:flex-row gap-4">
            {/* Search */}
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <Input
                placeholder="Search projects by name, description, or owner..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
                data-testid="input-search-projects"
              />
            </div>

            {/* Type Filter */}
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-full md:w-[180px]" data-testid="select-type-filter">
                <SelectValue placeholder="Filter by type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="artist">Artist</SelectItem>
                <SelectItem value="exhibition">Exhibition</SelectItem>
                <SelectItem value="collection">Collection</SelectItem>
                <SelectItem value="theme">Theme</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Results count */}
          {!isLoading && projects && (
            <div className="text-sm text-muted-foreground">
              Showing {filteredProjects.length} of {projects.length} projects
            </div>
          )}
        </div>

        {/* Projects Display - Card or Table View */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <Card key={i} data-testid={`skeleton-project-${i}`}>
                <CardHeader>
                  <Skeleton className="h-6 w-3/4 mb-2" />
                  <Skeleton className="h-4 w-1/2" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-20 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : filteredProjects.length > 0 ? (
          viewMode === "card" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProjects.map((project) => (
              <Card 
                key={project.id} 
                className="hover:shadow-lg transition-shadow"
                style={{ backgroundColor: branding.cardColor }}
                data-testid={`card-project-${project.id}`}
              >
                <CardHeader>
                  <div className="flex items-start justify-between mb-2 gap-2">
                    <div className="flex gap-2 flex-wrap">
                      <Badge 
                        className={getProjectTypeColor(project.projectType)}
                        data-testid={`badge-type-${project.id}`}
                      >
                        {project.projectType ? project.projectType.charAt(0).toUpperCase() + project.projectType.slice(1) : 'Unknown'}
                      </Badge>
                      <Badge 
                        className={getStatusColor(project.status)}
                        data-testid={`badge-status-${project.id}`}
                      >
                        {project.status ? project.status.charAt(0).toUpperCase() + project.status.slice(1) : 'Draft'}
                      </Badge>
                      {project.questionGenerationStatus && project.questionGenerationStatus !== 'completed' && (
                        <Badge 
                          className={getQuestionStatusColor(project.questionGenerationStatus)}
                          data-testid={`badge-questions-${project.id}`}
                        >
                          {getQuestionStatusLabel(project.questionGenerationStatus)}
                        </Badge>
                      )}
                    </div>
                  </div>
                  <CardTitle className="text-xl" data-testid={`text-name-${project.id}`}>
                    {project.name}
                  </CardTitle>
                  {project.description && (
                    <CardDescription 
                      className="line-clamp-2"
                      data-testid={`text-description-${project.id}`}
                    >
                      {project.description}
                    </CardDescription>
                  )}
                </CardHeader>
                <CardContent className="space-y-3">
                  {/* Owner */}
                  {project.owner && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Users className="w-4 h-4" />
                      <span data-testid={`text-owner-${project.id}`}>Owner: {project.owner}</span>
                    </div>
                  )}

                  {/* Target Audience */}
                  {project.targetAudience && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Users className="w-4 h-4" />
                      <span data-testid={`text-audience-${project.id}`}>
                        Audience: {project.targetAudience.charAt(0).toUpperCase() + project.targetAudience.slice(1)}
                      </span>
                    </div>
                  )}

                  {/* Language */}
                  {project.language && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Globe className="w-4 h-4" />
                      <span data-testid={`text-language-${project.id}`}>
                        {project.language.charAt(0).toUpperCase() + project.language.slice(1)}
                      </span>
                    </div>
                  )}

                  {/* Timeline: Start Date - Launch Date */}
                  {(project.startDate || project.endDate) && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Calendar className="w-4 h-4" />
                      <span data-testid={`text-timeline-${project.id}`}>
                        {project.startDate && format(new Date(project.startDate), "MMM d, yyyy")}
                        {project.startDate && project.endDate && " - "}
                        {project.endDate && format(new Date(project.endDate), "MMM d, yyyy")}
                      </span>
                    </div>
                  )}

                  {/* Quick Actions - Icons resized to w-3 h-3 */}
                  <TooltipProvider>
                    <div className="pt-4 border-t flex gap-2">
                      <Link href={`/staff/projects/${project.id}/content`} className="flex-1">
                        <Button 
                          variant="outline"
                          className="w-full" 
                          data-testid={`button-view-${project.id}`}
                        >
                          <Eye className="w-3 h-3 mr-2" />
                          View
                        </Button>
                      </Link>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Link href={`/staff/projects/${project.id}/analytics`}>
                            <Button 
                              variant="outline"
                              size="icon"
                              className="h-9 w-9 shrink-0"
                              data-testid={`button-analytics-${project.id}`}
                            >
                              <BarChart3 className="w-3 h-3" />
                            </Button>
                          </Link>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>View analytics and insights</p>
                        </TooltipContent>
                      </Tooltip>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Link href={`/staff/voice-profiles?projectId=${project.id}`}>
                            <Button 
                              variant="outline"
                              size="icon"
                              className="h-9 w-9 shrink-0"
                              data-testid={`button-voice-${project.id}`}
                            >
                              <Mic className="w-3 h-3" />
                            </Button>
                          </Link>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Manage voice profiles</p>
                        </TooltipContent>
                      </Tooltip>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button 
                            variant="outline"
                            size="icon"
                            className="h-9 w-9 shrink-0"
                            onClick={() => {/* TODO: Edit functionality */}}
                            data-testid={`button-edit-${project.id}`}
                          >
                            <Edit className="w-3 h-3" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Edit project settings</p>
                        </TooltipContent>
                      </Tooltip>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button 
                            variant="outline"
                            size="icon"
                            className="h-9 w-9 shrink-0"
                            onClick={() => setDeleteDialog({ open: true, project })}
                            data-testid={`button-delete-${project.id}`}
                          >
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Delete project</p>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  </TooltipProvider>
                </CardContent>
              </Card>
            ))}
          </div>
          ) : (
            /* Table View */
            <Card style={{ backgroundColor: branding.cardColor }}>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Title</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Owner</TableHead>
                      <TableHead>Audience</TableHead>
                      <TableHead>Language</TableHead>
                      <TableHead>Timeline</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredProjects.map((project) => (
                      <TableRow key={project.id} data-testid={`row-project-${project.id}`}>
                        <TableCell>
                          <div className="min-w-[200px]">
                            <div className="font-medium" data-testid={`text-name-${project.id}`}>{project.name}</div>
                            {project.description && (
                              <div className="text-sm text-muted-foreground line-clamp-1" data-testid={`text-description-${project.id}`}>
                                {project.description}
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge className={getProjectTypeColor(project.projectType)} data-testid={`badge-type-${project.id}`}>
                            {project.projectType ? project.projectType.charAt(0).toUpperCase() + project.projectType.slice(1) : 'Unknown'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge className={getStatusColor(project.status)} data-testid={`badge-status-${project.id}`}>
                            {project.status ? project.status.charAt(0).toUpperCase() + project.status.slice(1) : 'Draft'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {project.owner && (
                            <span className="text-sm" data-testid={`text-owner-${project.id}`}>{project.owner}</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {project.targetAudience && (
                            <span className="text-sm capitalize" data-testid={`text-audience-${project.id}`}>
                              {project.targetAudience.charAt(0).toUpperCase() + project.targetAudience.slice(1)}
                            </span>
                          )}
                        </TableCell>
                        <TableCell>
                          {project.language && (
                            <span className="text-sm capitalize" data-testid={`text-language-${project.id}`}>
                              {project.language.charAt(0).toUpperCase() + project.language.slice(1)}
                            </span>
                          )}
                        </TableCell>
                        <TableCell>
                          {(project.startDate || project.endDate) && (
                            <div className="text-sm whitespace-nowrap" data-testid={`text-timeline-${project.id}`}>
                              {project.startDate && format(new Date(project.startDate), "MMM d, yyyy")}
                              {project.startDate && project.endDate && " - "}
                              {project.endDate && format(new Date(project.endDate), "MMM d, yyyy")}
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <TooltipProvider>
                            <div className="flex justify-end gap-2 whitespace-nowrap">
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Link href={`/staff/projects/${project.id}/content`}>
                                    <Button variant="outline" size="sm" data-testid={`button-view-${project.id}`}>
                                      <Eye className="w-4 h-4" />
                                    </Button>
                                  </Link>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p>View project content</p>
                                </TooltipContent>
                              </Tooltip>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Link href={`/staff/projects/${project.id}/analytics`}>
                                    <Button variant="outline" size="sm" data-testid={`button-analytics-${project.id}`}>
                                      <BarChart3 className="w-4 h-4" />
                                    </Button>
                                  </Link>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p>View analytics and insights</p>
                                </TooltipContent>
                              </Tooltip>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Link href={`/staff/voice-profiles?projectId=${project.id}`}>
                                    <Button variant="outline" size="sm" data-testid={`button-voice-${project.id}`}>
                                      <Mic className="w-4 h-4" />
                                    </Button>
                                  </Link>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p>Manage voice profiles</p>
                                </TooltipContent>
                              </Tooltip>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button variant="outline" size="sm" onClick={() => {/* TODO: Edit */}} data-testid={`button-edit-${project.id}`}>
                                    <Edit className="w-4 h-4" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p>Edit project settings</p>
                                </TooltipContent>
                              </Tooltip>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button variant="outline" size="sm" onClick={() => setDeleteDialog({ open: true, project })} data-testid={`button-delete-${project.id}`}>
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p>Delete project</p>
                                </TooltipContent>
                              </Tooltip>
                            </div>
                          </TooltipProvider>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </Card>
          )
        ) : (
          <Card className="text-center py-12" style={{ backgroundColor: branding.cardColor }} data-testid="card-empty-state">
            <CardContent>
              <div className="flex flex-col items-center gap-4">
                <div className="rounded-full bg-muted p-4">
                  <FileText className="w-8 h-8 text-muted-foreground" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold mb-1">
                    {projects && projects.length > 0 ? "No projects match your filters" : "No projects yet"}
                  </h3>
                  <p className="text-muted-foreground mb-4">
                    {projects && projects.length > 0 
                      ? "Try adjusting your search or filter criteria" 
                      : "Get started by creating your first project"}
                  </p>
                  {(!projects || projects.length === 0) && (
                    <Link href="/staff/create-project">
                      <Button 
                        style={{ backgroundColor: branding.buttonColor }}
                        data-testid="button-create-first-project"
                      >
                        <Plus className="w-4 h-4 mr-2" />
                        Create Your First Project
                      </Button>
                    </Link>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Delete Confirmation Dialog */}
        <Dialog open={deleteDialog.open} onOpenChange={(open) => !deleteMutation.isPending && setDeleteDialog({ open, project: null })}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Delete Project?</DialogTitle>
              <DialogDescription>
                Are you sure you want to delete "{deleteDialog.project?.name}"? This action cannot be undone and will permanently delete all associated content, documents, and data.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setDeleteDialog({ open: false, project: null })}
                disabled={deleteMutation.isPending}
                data-testid="button-cancel-delete"
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={() => deleteDialog.project && deleteMutation.mutate(deleteDialog.project.id)}
                disabled={deleteMutation.isPending}
                data-testid="button-confirm-delete"
              >
                {deleteMutation.isPending ? "Deleting..." : "Delete Project"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </BrandedLayout>
  );
}
