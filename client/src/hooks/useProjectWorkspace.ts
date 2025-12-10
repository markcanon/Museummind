import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams } from "wouter";
import { useMemo, useCallback } from "react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { Project, ContentModule, GeneratedQuestion } from "@shared/schema";

interface UseProjectWorkspaceOptions {
  includeModules?: boolean;
  includeQuestions?: boolean;
  includeEmbedToken?: boolean;
}

interface EmbedTokenResponse {
  token: string;
}

export function useProjectWorkspace(options: UseProjectWorkspaceOptions = {}) {
  const params = useParams<{ id: string }>();
  const projectId = params.id;
  const isValidId = Boolean(projectId && !isNaN(Number(projectId)));

  const projectQuery = useQuery<Project>({
    queryKey: ['/api/projects', projectId],
    queryFn: async () => {
      const res = await fetch(`/api/projects/${projectId}`, { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to fetch project');
      return res.json();
    },
    enabled: isValidId,
    retry: false,
    staleTime: 30000,
  });

  const modulesQuery = useQuery<ContentModule[]>({
    queryKey: ['/api/projects', projectId, 'content-modules'],
    queryFn: async () => {
      const res = await fetch(`/api/projects/${projectId}/content-modules`, { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to fetch modules');
      return res.json();
    },
    enabled: isValidId && !!projectQuery.data && (options.includeModules ?? false),
    staleTime: 30000,
  });

  const questionsQuery = useQuery<GeneratedQuestion[]>({
    queryKey: ['/api/projects', projectId, 'questions'],
    queryFn: async () => {
      const res = await fetch(`/api/projects/${projectId}/questions`, { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to fetch questions');
      return res.json();
    },
    enabled: isValidId && !!projectQuery.data && (options.includeQuestions ?? false),
    staleTime: 30000,
  });

  const embedTokenQuery = useQuery<EmbedTokenResponse>({
    queryKey: ['/api/projects', projectId, 'embed-token'],
    queryFn: async () => {
      const res = await fetch(`/api/projects/${projectId}/embed-token`, {
        method: 'POST',
        credentials: 'include',
      });
      if (!res.ok) throw new Error('Failed to get embed token');
      return res.json();
    },
    enabled: isValidId && !!projectQuery.data && (options.includeEmbedToken ?? false),
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });

  const updateProjectMutation = useMutation({
    mutationFn: async (data: Partial<Project>) => {
      return apiRequest('PATCH', `/api/projects/${projectId}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/projects', projectId] });
    },
  });

  const invalidateProject = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['/api/projects', projectId] });
  }, [projectId]);

  const invalidateModules = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['/api/projects', projectId, 'content-modules'] });
  }, [projectId]);

  const invalidateQuestions = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['/api/projects', projectId, 'questions'] });
  }, [projectId]);

  const invalidateEmbedToken = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['/api/projects', projectId, 'embed-token'] });
  }, [projectId]);

  const invalidateAll = useCallback(() => {
    invalidateProject();
    invalidateModules();
    invalidateQuestions();
    invalidateEmbedToken();
  }, [invalidateProject, invalidateModules, invalidateQuestions, invalidateEmbedToken]);

  const approvedQuestions = useMemo(() => {
    return questionsQuery.data?.filter(q => q.isApproved) || [];
  }, [questionsQuery.data]);

  const pendingQuestions = useMemo(() => {
    return questionsQuery.data?.filter(q => !q.isApproved && q.status !== 'failed') || [];
  }, [questionsQuery.data]);

  const isLoading = projectQuery.isLoading;
  const isError = projectQuery.isError;
  const project = projectQuery.data;

  return {
    projectId,
    isValidId,
    project,
    isLoading,
    isError,

    modules: modulesQuery.data,
    modulesLoading: modulesQuery.isLoading,

    questions: questionsQuery.data,
    questionsLoading: questionsQuery.isLoading,
    approvedQuestions,
    pendingQuestions,

    embedToken: embedTokenQuery.data?.token,
    embedTokenLoading: embedTokenQuery.isLoading,
    embedTokenError: embedTokenQuery.isError,

    updateProject: updateProjectMutation.mutate,
    updateProjectAsync: updateProjectMutation.mutateAsync,
    isUpdating: updateProjectMutation.isPending,

    invalidateProject,
    invalidateModules,
    invalidateQuestions,
    invalidateEmbedToken,
    invalidateAll,

    refetchProject: projectQuery.refetch,
    refetchModules: modulesQuery.refetch,
    refetchQuestions: questionsQuery.refetch,
    refetchEmbedToken: embedTokenQuery.refetch,
  };
}
