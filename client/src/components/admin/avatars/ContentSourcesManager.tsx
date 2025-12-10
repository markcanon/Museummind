import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Loader2, Plus, Trash2, Layers, CheckCircle } from "lucide-react";

interface ContentSourcesManagerProps {
  avatarId: number | undefined;
}

export default function ContentSourcesManager({ avatarId }: ContentSourcesManagerProps) {
  const { toast } = useToast();
  
  const { data: avatarProjects, isLoading: avatarProjectsLoading, refetch } = useQuery<Array<{
    id: number;
    avatarId: number;
    projectId: number;
    createdAt: string;
    project?: {
      id: number;
      name: string;
      projectType: string;
    };
  }>>({
    queryKey: ['/api/avatars', avatarId, 'projects'],
    enabled: !!avatarId,
  });

  const { data: allProjects, isLoading: projectsLoading } = useQuery<Array<{
    id: number;
    name: string;
    projectType: string;
    status: string;
  }>>({
    queryKey: ['/api/projects'],
  });

  const addProjectMutation = useMutation({
    mutationFn: async (projectId: number) => {
      return apiRequest('POST', `/api/avatars/${avatarId}/projects`, { projectId });
    },
    onSuccess: () => {
      refetch();
      queryClient.invalidateQueries({ queryKey: ['/api/avatars', avatarId, 'projects'] });
      toast({ title: "Project added to avatar" });
    },
    onError: (error: any) => {
      toast({ title: "Failed to add project", description: error.message, variant: "destructive" });
    }
  });

  const removeProjectMutation = useMutation({
    mutationFn: async (projectId: number) => {
      return apiRequest('DELETE', `/api/avatars/${avatarId}/projects/${projectId}`);
    },
    onSuccess: () => {
      refetch();
      queryClient.invalidateQueries({ queryKey: ['/api/avatars', avatarId, 'projects'] });
      toast({ title: "Project removed from avatar" });
    },
    onError: (error: any) => {
      toast({ title: "Failed to remove project", description: error.message, variant: "destructive" });
    }
  });

  if (!avatarId) {
    return <div className="text-center py-8 text-muted-foreground">No avatar selected</div>;
  }

  const assignedProjectIds = avatarProjects?.map(ap => ap.projectId) || [];
  const availableProjects = allProjects?.filter(p => !assignedProjectIds.includes(p.id)) || [];

  return (
    <div className="space-y-6">
      <div>
        <h4 className="text-sm font-medium mb-3">Assigned Projects ({avatarProjects?.length || 0})</h4>
        {avatarProjectsLoading ? (
          <div className="flex items-center justify-center py-4">
            <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
          </div>
        ) : avatarProjects && avatarProjects.length > 0 ? (
          <div className="space-y-2">
            {avatarProjects.map((ap) => (
              <div key={ap.id} className="flex items-center justify-between p-3 border rounded-lg" data-testid={`assigned-project-${ap.projectId}`}>
                <div>
                  <p className="font-medium">{ap.project?.name || `Project ${ap.projectId}`}</p>
                  <p className="text-xs text-muted-foreground">
                    {ap.project?.projectType || "Unknown type"}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-destructive"
                  onClick={() => removeProjectMutation.mutate(ap.projectId)}
                  disabled={removeProjectMutation.isPending}
                  data-testid={`button-remove-project-${ap.projectId}`}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-4 text-muted-foreground border rounded-lg">
            <Layers className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No projects assigned yet</p>
          </div>
        )}
      </div>

      <div>
        <h4 className="text-sm font-medium mb-3">Available Projects ({availableProjects.length})</h4>
        {projectsLoading ? (
          <div className="flex items-center justify-center py-4">
            <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
          </div>
        ) : availableProjects.length > 0 ? (
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {availableProjects.map((project) => (
              <div key={project.id} className="flex items-center justify-between p-3 border rounded-lg" data-testid={`available-project-${project.id}`}>
                <div>
                  <p className="font-medium">{project.name}</p>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs">{project.projectType}</Badge>
                    <Badge variant={project.status === "active" ? "default" : "secondary"} className="text-xs">
                      {project.status}
                    </Badge>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => addProjectMutation.mutate(project.id)}
                  disabled={addProjectMutation.isPending}
                  data-testid={`button-add-project-${project.id}`}
                >
                  <Plus className="w-4 h-4 mr-1" />
                  Add
                </Button>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-4 text-muted-foreground border rounded-lg">
            <CheckCircle className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">All projects are already assigned</p>
          </div>
        )}
      </div>
    </div>
  );
}
