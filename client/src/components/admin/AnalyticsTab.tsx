import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useBranding } from "@/contexts/BrandingContext";
import { useQuery } from "@tanstack/react-query";
import { Activity, FileText, BarChart3 } from "lucide-react";

export default function AnalyticsTab() {
  const { branding } = useBranding();

  const { data: statsData } = useQuery<{
    totalProjects: number;
    activeProjects: number;
    totalQuestions: number;
    totalQueries: number;
  }>({
    queryKey: ['/api/dashboard/stats'],
  });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card style={{ backgroundColor: branding.cardColor }} data-testid="stat-projects">
          <CardHeader className="pb-2">
            <CardDescription>Total Projects</CardDescription>
            <CardTitle className="text-2xl">{statsData?.totalProjects ?? 0}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xs text-muted-foreground">
              {statsData?.activeProjects ?? 0} active
            </div>
          </CardContent>
        </Card>

        <Card style={{ backgroundColor: branding.cardColor }} data-testid="stat-questions">
          <CardHeader className="pb-2">
            <CardDescription>Total Questions</CardDescription>
            <CardTitle className="text-2xl">{statsData?.totalQuestions ?? 0}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xs text-muted-foreground">
              Generated Q&A pairs
            </div>
          </CardContent>
        </Card>

        <Card style={{ backgroundColor: branding.cardColor }} data-testid="stat-queries">
          <CardHeader className="pb-2">
            <CardDescription>Visitor Queries</CardDescription>
            <CardTitle className="text-2xl">{statsData?.totalQueries ?? 0}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xs text-muted-foreground">
              All-time interactions
            </div>
          </CardContent>
        </Card>

        <Card style={{ backgroundColor: branding.cardColor }} data-testid="stat-engagement">
          <CardHeader className="pb-2">
            <CardDescription>Avg Questions/Project</CardDescription>
            <CardTitle className="text-2xl">
              {statsData?.totalProjects ? Math.round((statsData?.totalQuestions ?? 0) / statsData.totalProjects) : 0}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xs text-muted-foreground">
              Content depth
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card 
          className="cursor-pointer hover-elevate"
          style={{ backgroundColor: branding.cardColor }}
          data-testid="card-usage"
        >
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Activity className="w-5 h-5" />
              Usage Trends
            </CardTitle>
            <CardDescription>View platform usage over time</CardDescription>
          </CardHeader>
        </Card>

        <Card 
          className="cursor-pointer hover-elevate"
          style={{ backgroundColor: branding.cardColor }}
          data-testid="card-queries"
        >
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <FileText className="w-5 h-5" />
              Query Logs
            </CardTitle>
            <CardDescription>Review visitor queries</CardDescription>
          </CardHeader>
        </Card>

        <Card 
          className="cursor-pointer hover-elevate"
          style={{ backgroundColor: branding.cardColor }}
          data-testid="card-performance"
        >
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <BarChart3 className="w-5 h-5" />
              Performance
            </CardTitle>
            <CardDescription>System performance metrics</CardDescription>
          </CardHeader>
        </Card>
      </div>
    </div>
  );
}
