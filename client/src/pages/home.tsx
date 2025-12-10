import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Loader2 } from "lucide-react";

interface Project {
  id: number;
  name: string;
  type: string;
}

export default function Home() {
  const [, navigate] = useLocation();

  const { data: projects, isLoading, isError } = useQuery<Project[]>({
    queryKey: ["/api/projects"],
  });

  useEffect(() => {
    // If auth error (401), redirect to login
    if (isError) {
      navigate("/login");
      return;
    }
    
    if (!isLoading && projects !== undefined) {
      if (projects.length === 0) {
        navigate("/projects/create");
      } else {
        navigate("/dashboard");
      }
    }
  }, [isLoading, isError, projects, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
    </div>
  );
}
