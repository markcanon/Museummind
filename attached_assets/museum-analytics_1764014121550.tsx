import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Building2, 
  TrendingUp, 
  DollarSign, 
  AlertCircle, 
  Clock,
  ChevronDown,
  ChevronRight,
  BarChart3,
  Search,
  ArrowUpDown,
} from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

interface ProjectMetrics {
  id: string;
  name: string;
  projectType: string;
  status: string;
  totalQueries: number;
  avgResponseTime: number;
  errorCount: number;
  cost: number;
}

interface MuseumAnalytics {
  museumId: string;
  museumName: string;
  totalProjects: number;
  totalQueries: number;
  totalCost: number;
  avgResponseTime: number;
  errorCount: number;
  errorRate: number;
  projects: ProjectMetrics[];
}

export default function MuseumAnalyticsPage() {
  const [period, setPeriod] = useState<"7d" | "30d" | "90d">("30d");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"queries" | "cost" | "projects" | "errors">("queries");
  const [expandedMuseums, setExpandedMuseums] = useState<Set<string>>(new Set());

  // Calculate date range based on period
  const { start, end } = useMemo(() => {
    const end = new Date();
    const start = new Date();
    switch (period) {
      case "7d":
        start.setDate(start.getDate() - 7);
        break;
      case "30d":
        start.setDate(start.getDate() - 30);
        break;
      case "90d":
        start.setDate(start.getDate() - 90);
        break;
    }
    return { start, end };
  }, [period]);

  // Fetch museum analytics
  const { data: museums, isLoading } = useQuery<MuseumAnalytics[]>({
    queryKey: [`/api/analytics/museums?startDate=${start.toISOString()}&endDate=${end.toISOString()}`],
  });

  // Filter and sort museums
  const filteredMuseums = useMemo(() => {
    if (!museums) return [];
    
    let filtered = museums.filter(museum => 
      museum.museumName.toLowerCase().includes(searchQuery.toLowerCase())
    );

    // Sort
    filtered.sort((a, b) => {
      switch (sortBy) {
        case "queries":
          return b.totalQueries - a.totalQueries;
        case "cost":
          return b.totalCost - a.totalCost;
        case "projects":
          return b.totalProjects - a.totalProjects;
        case "errors":
          return b.errorRate - a.errorRate;
        default:
          return 0;
      }
    });

    return filtered;
  }, [museums, searchQuery, sortBy]);

  // Calculate totals
  const totals = useMemo(() => {
    if (!museums) return { totalMuseums: 0, totalProjects: 0, totalQueries: 0, totalCost: 0 };
    
    return museums.reduce((acc, museum) => ({
      totalMuseums: acc.totalMuseums + 1,
      totalProjects: acc.totalProjects + museum.totalProjects,
      totalQueries: acc.totalQueries + museum.totalQueries,
      totalCost: acc.totalCost + museum.totalCost,
    }), { totalMuseums: 0, totalProjects: 0, totalQueries: 0, totalCost: 0 });
  }, [museums]);

  const toggleMuseum = (museumId: string) => {
    const newExpanded = new Set(expandedMuseums);
    if (newExpanded.has(museumId)) {
      newExpanded.delete(museumId);
    } else {
      newExpanded.add(museumId);
    }
    setExpandedMuseums(newExpanded);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4">
        <div>
          <h2 className="text-3xl font-bold" data-testid="heading-museum-analytics">
            Museum Analytics
          </h2>
          <p className="text-muted-foreground">
            Compare performance across all museums and their projects
          </p>
        </div>

        {/* Controls */}
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
          <div className="flex gap-3 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-[300px]">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search museums..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
                data-testid="input-search-museums"
              />
            </div>
          </div>

          <div className="flex gap-3">
            <Select value={sortBy} onValueChange={(val) => setSortBy(val as typeof sortBy)}>
              <SelectTrigger className="w-[160px]" data-testid="select-sort">
                <ArrowUpDown className="h-4 w-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="queries">Sort by Queries</SelectItem>
                <SelectItem value="cost">Sort by Cost</SelectItem>
                <SelectItem value="projects">Sort by Projects</SelectItem>
                <SelectItem value="errors">Sort by Errors</SelectItem>
              </SelectContent>
            </Select>

            <Select value={period} onValueChange={(val) => setPeriod(val as typeof period)}>
              <SelectTrigger className="w-[140px]" data-testid="select-period">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7d">Last 7 days</SelectItem>
                <SelectItem value="30d">Last 30 days</SelectItem>
                <SelectItem value="90d">Last 90 days</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Museums</CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-total-museums">{totals.totalMuseums}</div>
            <p className="text-xs text-muted-foreground">{totals.totalProjects} projects total</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Queries</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-total-queries">
              {totals.totalQueries.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">Across all museums</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total API Costs</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-total-cost">
              ${totals.totalCost.toFixed(2)}
            </div>
            <p className="text-xs text-muted-foreground">All services combined</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Cost/Museum</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-avg-cost">
              ${totals.totalMuseums > 0 ? (totals.totalCost / totals.totalMuseums).toFixed(2) : '0.00'}
            </div>
            <p className="text-xs text-muted-foreground">Per museum in period</p>
          </CardContent>
        </Card>
      </div>

      {/* Museums Table */}
      <Card>
        <CardHeader>
          <CardTitle>Museums Performance</CardTitle>
          <CardDescription>
            {filteredMuseums.length} museum{filteredMuseums.length !== 1 ? 's' : ''} • Click to expand and view projects
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-12" data-testid="loading-museums">
              <p className="text-muted-foreground">Loading museum analytics...</p>
            </div>
          ) : filteredMuseums.length === 0 ? (
            <div className="text-center py-12">
              <Building2 className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground">No museums found</p>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredMuseums.map((museum) => (
                <Collapsible
                  key={museum.museumId}
                  open={expandedMuseums.has(museum.museumId)}
                  onOpenChange={() => toggleMuseum(museum.museumId)}
                >
                  <Card className="border-2 hover:border-primary/50 transition-colors">
                    <CollapsibleTrigger asChild>
                      <div 
                        className="cursor-pointer p-4"
                        data-testid={`museum-row-${museum.museumId}`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3 flex-1">
                            {expandedMuseums.has(museum.museumId) ? (
                              <ChevronDown className="h-5 w-5 text-muted-foreground" />
                            ) : (
                              <ChevronRight className="h-5 w-5 text-muted-foreground" />
                            )}
                            <Building2 className="h-5 w-5" />
                            <div className="flex-1">
                              <h3 className="font-semibold text-lg" data-testid={`text-museum-name-${museum.museumId}`}>
                                {museum.museumName}
                              </h3>
                              <p className="text-sm text-muted-foreground">
                                {museum.totalProjects} project{museum.totalProjects !== 1 ? 's' : ''}
                              </p>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                            <div>
                              <p className="text-sm text-muted-foreground">Queries</p>
                              <p className="font-bold" data-testid={`text-museum-queries-${museum.museumId}`}>
                                {museum.totalQueries.toLocaleString()}
                              </p>
                            </div>
                            <div>
                              <p className="text-sm text-muted-foreground">Avg Response</p>
                              <p className="font-bold">
                                {museum.avgResponseTime > 0 ? `${museum.avgResponseTime.toFixed(0)}ms` : '-'}
                              </p>
                            </div>
                            <div>
                              <p className="text-sm text-muted-foreground">Cost</p>
                              <p className="font-bold" data-testid={`text-museum-cost-${museum.museumId}`}>
                                ${museum.totalCost.toFixed(2)}
                              </p>
                            </div>
                            <div>
                              <p className="text-sm text-muted-foreground">Error Rate</p>
                              <Badge variant={museum.errorRate > 5 ? "destructive" : "secondary"}>
                                {museum.errorRate.toFixed(1)}%
                              </Badge>
                            </div>
                          </div>
                        </div>
                      </div>
                    </CollapsibleTrigger>

                    <CollapsibleContent>
                      <div className="border-t px-4 pb-4 pt-2">
                        <p className="text-sm font-medium mb-3 text-muted-foreground">
                          Projects ({museum.projects.length})
                        </p>
                        {museum.projects.length === 0 ? (
                          <p className="text-sm text-muted-foreground text-center py-4">
                            No projects found for this museum
                          </p>
                        ) : (
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead>Project Name</TableHead>
                                <TableHead>Type</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">Queries</TableHead>
                                <TableHead className="text-right">Response</TableHead>
                                <TableHead className="text-right">Errors</TableHead>
                                <TableHead className="text-right">Cost</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {museum.projects.map((project) => (
                                <TableRow 
                                  key={project.id}
                                  data-testid={`project-row-${project.id}`}
                                >
                                  <TableCell className="font-medium">{project.name}</TableCell>
                                  <TableCell>
                                    <Badge variant="outline">
                                      {project.projectType || 'Unknown'}
                                    </Badge>
                                  </TableCell>
                                  <TableCell>
                                    <Badge>
                                      {project.status || 'draft'}
                                    </Badge>
                                  </TableCell>
                                  <TableCell className="text-right">{project.totalQueries.toLocaleString()}</TableCell>
                                  <TableCell className="text-right">
                                    {project.avgResponseTime > 0 ? `${project.avgResponseTime.toFixed(0)}ms` : '-'}
                                  </TableCell>
                                  <TableCell className="text-right">{project.errorCount}</TableCell>
                                  <TableCell className="text-right">${project.cost.toFixed(2)}</TableCell>
                                  <TableCell className="text-right">
                                    <Button 
                                      variant="ghost" 
                                      size="sm"
                                      asChild
                                      data-testid={`button-view-analytics-${project.id}`}
                                    >
                                      <Link href={`/staff/projects/${project.id}/analytics`}>
                                        <BarChart3 className="h-4 w-4 mr-2" />
                                        Analytics
                                      </Link>
                                    </Button>
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        )}
                      </div>
                    </CollapsibleContent>
                  </Card>
                </Collapsible>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
