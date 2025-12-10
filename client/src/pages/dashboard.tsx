import { useState, useMemo, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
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
import { Plus, Calendar, FileText, Search, Eye, Edit, Trash2, Users, Globe, LayoutGrid, List, BarChart3, Loader2 } from "lucide-react";
import { format } from "date-fns";
import type { Project } from "@shared/schema";

export default function ProjectsDashboard() {
  const [, setLocation] = useLocation();
  const { data: projects, isLoading } = useQuery<Project[]>({
    queryKey: ["/api/projects"],
  });
  const { branding } = useBranding();
  const { toast } = useToast();

  useEffect(() => {
    document.title = "Projects - MuseumMind V2";
  }, []);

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
    mutationFn: async (projectId: number) => {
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
        project.description?.toLowerCase().includes(searchQuery.toLowerCase());
      
      // Type filter
      const matchesType = typeFilter === "all" || project.type === typeFilter;
      
      return matchesSearch && matchesType;
    });
  }, [projects, searchQuery, typeFilter]);

  const getProjectTypeColor = (type: string | null) => {
    const colors: Record<string, string> = {
      museum: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
      exhibition: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
      collection: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
      conservation: "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200",
      educational: "bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-200",
      other: "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200",
    };
    return colors[type || ""] || colors.other;
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      draft: "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200",
      content_upload: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
      programming: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
      ready: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
      published: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
      archived: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
    };
    return colors[status] || colors.draft;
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
            <Link href="/projects/create">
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
                placeholder="Search projects by name or description..."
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
                <SelectItem value="exhibition">Exhibition</SelectItem>
                <SelectItem value="collection">Collection</SelectItem>
                <SelectItem value="conservation">Conservation</SelectItem>
                <SelectItem value="educational">Educational</SelectItem>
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
                        className={getProjectTypeColor(project.type)}
                        data-testid={`badge-type-${project.id}`}
                      >
                        {project.type ? project.type.charAt(0).toUpperCase() + project.type.slice(1) : 'Unknown'}
                      </Badge>
                      <Badge 
                        className={getStatusColor(project.status)}
                        data-testid={`badge-status-${project.id}`}
                      >
                        {project.status ? project.status.charAt(0).toUpperCase() + project.status.slice(1).replace(/_/g, ' ') : 'Draft'}
                      </Badge>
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
                  {/* Document Count */}
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <FileText className="w-4 h-4" />
                    <span data-testid={`text-docs-${project.id}`}>
                      {project.documentCount || 0} documents
                    </span>
                  </div>

                  {/* Question Count */}
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <BarChart3 className="w-4 h-4" />
                    <span data-testid={`text-questions-${project.id}`}>
                      {project.questionCount || 0} questions
                    </span>
                  </div>

                  {/* Timeline */}
                  {project.createdAt && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Calendar className="w-4 h-4" />
                      <span data-testid={`text-created-${project.id}`}>
                        Created {format(new Date(project.createdAt), "MMM d, yyyy")}
                      </span>
                    </div>
                  )}

                  {/* Quick Actions - Icons resized to w-3 h-3 */}
                  <TooltipProvider>
                    <div className="pt-4 border-t flex gap-2">
                      <Link href={`/projects/${project.id}/assemble`} className="flex-1">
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
                          <Button 
                            variant="outline"
                            size="icon"
                            className="h-9 w-9 shrink-0"
                            onClick={() => setLocation(`/projects/${project.id}/assemble`)}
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
                      <TableHead>Documents</TableHead>
                      <TableHead>Questions</TableHead>
                      <TableHead>Created</TableHead>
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
                          <Badge className={getProjectTypeColor(project.type)} data-testid={`badge-type-${project.id}`}>
                            {project.type ? project.type.charAt(0).toUpperCase() + project.type.slice(1) : 'Unknown'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge className={getStatusColor(project.status)} data-testid={`badge-status-${project.id}`}>
                            {project.status ? project.status.charAt(0).toUpperCase() + project.status.slice(1).replace(/_/g, ' ') : 'Draft'}
                          </Badge>
                        </TableCell>
                        <TableCell>{project.documentCount || 0}</TableCell>
                        <TableCell>{project.questionCount || 0}</TableCell>
                        <TableCell>
                          {project.createdAt && format(new Date(project.createdAt), "MMM d, yyyy")}
                        </TableCell>
                        <TableCell className="text-right">
                          <TooltipProvider>
                            <div className="flex justify-end gap-2 whitespace-nowrap">
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Link href={`/projects/${project.id}/assemble`}>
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
                                  <Button 
                                    variant="outline" 
                                    size="sm" 
                                    onClick={() => setDeleteDialog({ open: true, project })}
                                    data-testid={`button-delete-${project.id}`}
                                  >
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
          <Card className="border-dashed" style={{ backgroundColor: branding.cardColor }}>
            <CardContent className="flex flex-col items-center justify-center py-16">
              <div className="h-20 w-20 rounded-full bg-muted flex items-center justify-center mb-4">
                <FileText className="h-10 w-10 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-medium mb-2">No projects yet</h3>
              <p className="text-muted-foreground mb-6 text-center max-w-sm">
                Create your first interactive museum project to get started with AI-powered content
              </p>
              <Link href="/projects/create">
                <Button 
                  className="border-2"
                  style={{ backgroundColor: branding.buttonColor }}
                  data-testid="button-create-first-project"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Create Your First Project
                </Button>
              </Link>
            </CardContent>
          </Card>
        )}

        {/* Delete Confirmation Dialog */}
        <Dialog open={deleteDialog.open} onOpenChange={(open) => setDeleteDialog({ open, project: open ? deleteDialog.project : null })}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Delete Project</DialogTitle>
              <DialogDescription>
                Are you sure you want to delete "{deleteDialog.project?.name}"? This action cannot be undone and will remove all associated content, documents, and questions.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button 
                variant="outline" 
                onClick={() => setDeleteDialog({ open: false, project: null })}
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
                {deleteMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Deleting...
                  </>
                ) : (
                  "Delete Project"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </BrandedLayout>
  );
}
