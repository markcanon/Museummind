import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Users, 
  MessageSquare, 
  FileText, 
  TrendingUp, 
  Target, 
  Image, 
  Download, 
  DollarSign,
  Clock,
  ThumbsUp,
  Smartphone,
  Monitor,
  Tablet,
  Server,
  AlertCircle,
  Activity
} from "lucide-react";
import type { ProjectAnalytics, QuestionPopularity, GalleryAnalytics } from "@shared/schema";

interface ProjectAnalyticsProps {
  projectId: string;
}

export default function ProjectAnalyticsPage({ projectId }: ProjectAnalyticsProps) {
  const [period, setPeriod] = useState<"7d" | "30d" | "90d">("30d");

  // Check if current user is admin for system analytics access
  const { data: authStatus } = useQuery<{ authenticated: boolean; isAdmin?: boolean }>({
    queryKey: ["/api/auth/status"],
  });
  const isAdmin = authStatus?.isAdmin === true;

  // Calculate date range based on period (memoized to prevent infinite refetching)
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

  // Fetch project analytics
  const { data: analytics, isLoading: analyticsLoading } = useQuery<ProjectAnalytics[]>({
    queryKey: [`/api/projects/${projectId}/analytics?startDate=${start.toISOString()}&endDate=${end.toISOString()}`],
  });

  // Fetch question popularity
  const { data: questions, isLoading: questionsLoading } = useQuery<QuestionPopularity[]>({
    queryKey: [`/api/projects/${projectId}/analytics/questions?limit=20`],
  });

  // Fetch gallery analytics
  const { data: galleryData, isLoading: galleryLoading } = useQuery<GalleryAnalytics[]>({
    queryKey: [`/api/projects/${projectId}/analytics/gallery`],
  });

  // Fetch system-wide analytics (admin-only sensitive data)
  const { data: systemMetrics, isLoading: systemMetricsLoading } = useQuery<any[]>({
    queryKey: [`/api/analytics/system?startDate=${start.toISOString()}&endDate=${end.toISOString()}`],
    enabled: isAdmin, // Only fetch if user is admin
  });

  const { data: apiCosts, isLoading: apiCostsLoading } = useQuery<any[]>({
    queryKey: [`/api/analytics/api-costs?startDate=${start.toISOString()}&endDate=${end.toISOString()}`],
    enabled: isAdmin, // Only fetch if user is admin
  });

  const { data: errorLogs, isLoading: errorLogsLoading } = useQuery<any[]>({
    queryKey: [`/api/analytics/errors?limit=50`],
    enabled: isAdmin, // Only fetch if user is admin
  });

  // Aggregate analytics data with proper weighted averages
  const aggregated = analytics?.reduce((acc, curr) => {
    const totalQueries = acc.totalQueries + curr.totalQueries;
    const uniqueVisitors = acc.uniqueVisitors + curr.uniqueVisitors;
    
    // Weight confidence, response time, and success rate by query count
    const weightedConfidence = acc._confidenceSum + ((curr.avgConfidence || 0) * curr.totalQueries);
    const weightedResponseTime = acc._responseTimeSum + ((curr.avgResponseTime || 0) * curr.totalQueries);
    const weightedSuccessRate = acc._successRateSum + ((curr.successRate || 0) * curr.totalQueries);
    
    // Weight session duration by visitor count
    const weightedSessionDuration = acc._sessionDurationSum + ((curr.avgSessionDuration || 0) * curr.uniqueVisitors);
    
    return {
      totalQueries,
      uniqueVisitors,
      avgConfidence: totalQueries > 0 ? weightedConfidence / totalQueries : 0,
      avgResponseTime: totalQueries > 0 ? weightedResponseTime / totalQueries : 0,
      successRate: totalQueries > 0 ? weightedSuccessRate / totalQueries : 0,
      failedQueries: acc.failedQueries + curr.failedQueries,
      voiceQueryCount: acc.voiceQueryCount + curr.voiceQueryCount,
      textQueryCount: acc.textQueryCount + curr.textQueryCount,
      mobileCount: acc.mobileCount + curr.mobileCount,
      desktopCount: acc.desktopCount + curr.desktopCount,
      tabletCount: acc.tabletCount + curr.tabletCount,
      avgSessionDuration: uniqueVisitors > 0 ? weightedSessionDuration / uniqueVisitors : 0,
      // Internal accumulators (prefixed with _ to distinguish from final values)
      _confidenceSum: weightedConfidence,
      _responseTimeSum: weightedResponseTime,
      _successRateSum: weightedSuccessRate,
      _sessionDurationSum: weightedSessionDuration,
    };
  }, {
    totalQueries: 0,
    uniqueVisitors: 0,
    avgConfidence: 0,
    avgResponseTime: 0,
    successRate: 0,
    failedQueries: 0,
    voiceQueryCount: 0,
    textQueryCount: 0,
    mobileCount: 0,
    desktopCount: 0,
    tabletCount: 0,
    avgSessionDuration: 0,
    _confidenceSum: 0,
    _responseTimeSum: 0,
    _successRateSum: 0,
    _sessionDurationSum: 0,
  });

  const isLoading = analyticsLoading || questionsLoading || galleryLoading;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold" data-testid="heading-project-analytics">
            Project Analytics
          </h2>
          <p className="text-muted-foreground">
            Track visitor engagement, content performance, and user insights for this project
          </p>
        </div>
        <Select value={period} onValueChange={(val) => setPeriod(val as typeof period)}>
          <SelectTrigger className="w-[180px]" data-testid="select-period">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="7d">Last 7 days</SelectItem>
            <SelectItem value="30d">Last 30 days</SelectItem>
            <SelectItem value="90d">Last 90 days</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="text-center py-12" data-testid="loading-analytics">
          <p className="text-muted-foreground">Loading analytics data...</p>
        </div>
      ) : (
        <Tabs defaultValue={isAdmin ? "engagement" : "engagement"} className="space-y-6">
          <TabsList className={`grid w-full grid-cols-3 ${isAdmin ? 'lg:grid-cols-7' : 'lg:grid-cols-6'} lg:w-auto`}>
            <TabsTrigger value="engagement" data-testid="tab-engagement">
              <Users className="h-4 w-4 mr-2" />
              Engagement
            </TabsTrigger>
            <TabsTrigger value="questions" data-testid="tab-questions">
              <MessageSquare className="h-4 w-4 mr-2" />
              Questions
            </TabsTrigger>
            <TabsTrigger value="content" data-testid="tab-content">
              <FileText className="h-4 w-4 mr-2" />
              Content
            </TabsTrigger>
            <TabsTrigger value="insights" data-testid="tab-insights">
              <Target className="h-4 w-4 mr-2" />
              Insights
            </TabsTrigger>
            <TabsTrigger value="exports" data-testid="tab-exports">
              <Download className="h-4 w-4 mr-2" />
              Exports
            </TabsTrigger>
            <TabsTrigger value="roi" data-testid="tab-roi">
              <DollarSign className="h-4 w-4 mr-2" />
              ROI
            </TabsTrigger>
            {isAdmin && (
              <TabsTrigger value="system" data-testid="tab-system">
                <Server className="h-4 w-4 mr-2" />
                System
              </TabsTrigger>
            )}
          </TabsList>

          {/* 1. Visitor Engagement Tab */}
          <TabsContent value="engagement" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Queries</CardTitle>
                  <MessageSquare className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold" data-testid="metric-total-queries">
                    {aggregated.totalQueries.toLocaleString()}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Voice: {aggregated.voiceQueryCount} | Text: {aggregated.textQueryCount}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Unique Visitors</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold" data-testid="metric-unique-visitors">
                    {aggregated.uniqueVisitors.toLocaleString()}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {aggregated.uniqueVisitors > 0 
                      ? `${(aggregated.totalQueries / aggregated.uniqueVisitors).toFixed(1)} queries/visitor` 
                      : 'No visitors yet'}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Avg Session</CardTitle>
                  <Clock className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold" data-testid="metric-avg-session">
                    {Math.round(aggregated.avgSessionDuration / 60)}m
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {aggregated.avgSessionDuration} seconds average
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Success Rate</CardTitle>
                  <ThumbsUp className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold" data-testid="metric-success-rate">
                    {(aggregated.successRate * 100).toFixed(1)}%
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {aggregated.failedQueries} failed queries
                  </p>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Device Breakdown</CardTitle>
                <CardDescription>Visitor device types</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="flex items-center space-x-4">
                    <Smartphone className="h-8 w-8 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">Mobile</p>
                      <p className="text-2xl font-bold" data-testid="metric-mobile">
                        {aggregated.mobileCount}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-4">
                    <Monitor className="h-8 w-8 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">Desktop</p>
                      <p className="text-2xl font-bold" data-testid="metric-desktop">
                        {aggregated.desktopCount}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-4">
                    <Tablet className="h-8 w-8 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">Tablet</p>
                      <p className="text-2xl font-bold" data-testid="metric-tablet">
                        {aggregated.tabletCount}
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* 2. Popular Questions Tab */}
          <TabsContent value="questions" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Most Asked Questions</CardTitle>
                <CardDescription>
                  Top questions from visitors ({questions?.length || 0} unique questions)
                </CardDescription>
              </CardHeader>
              <CardContent>
                {!questions || questions.length === 0 ? (
                  <p className="text-center py-8 text-muted-foreground" data-testid="no-questions">
                    No questions asked yet
                  </p>
                ) : (
                  <div className="space-y-4">
                    {questions.map((q, idx) => (
                      <div
                        key={q.id}
                        className="border-b last:border-0 pb-4 last:pb-0"
                        data-testid={`question-${idx}`}
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            <p className="font-medium">{q.question}</p>
                            {q.category && (
                              <p className="text-xs text-muted-foreground mt-1">
                                Category: {q.category}
                              </p>
                            )}
                          </div>
                          <div className="text-right">
                            <p className="text-lg font-bold">{q.timesAsked}</p>
                            <p className="text-xs text-muted-foreground">times asked</p>
                          </div>
                        </div>
                        {q.avgConfidence && (
                          <div className="mt-2">
                            <div className="flex items-center gap-2">
                              <div className="flex-1 bg-muted rounded-full h-2">
                                <div
                                  className="bg-primary h-2 rounded-full"
                                  style={{ width: `${q.avgConfidence * 100}%` }}
                                />
                              </div>
                              <span className="text-xs text-muted-foreground">
                                {(q.avgConfidence * 100).toFixed(0)}% confidence
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* 3 & 4. Content Performance & Response Quality */}
          <TabsContent value="content" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle>Response Quality</CardTitle>
                  <CardDescription>Average AI response metrics</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium">Confidence Score</span>
                      <span className="text-sm text-muted-foreground">
                        {(aggregated.avgConfidence * 100).toFixed(1)}%
                      </span>
                    </div>
                    <div className="bg-muted rounded-full h-2">
                      <div
                        className="bg-primary h-2 rounded-full"
                        style={{ width: `${aggregated.avgConfidence * 100}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">Avg Response Time</span>
                      <span className="text-2xl font-bold" data-testid="metric-response-time">
                        {Math.round(aggregated.avgResponseTime)}ms
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Gallery Analytics</CardTitle>
                  <CardDescription>Content module engagement</CardDescription>
                </CardHeader>
                <CardContent>
                  {!galleryData || galleryData.length === 0 ? (
                    <p className="text-center py-8 text-muted-foreground" data-testid="no-gallery">
                      No gallery data available
                    </p>
                  ) : (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">Total Views</span>
                        <span className="text-2xl font-bold" data-testid="metric-gallery-views">
                          {galleryData.reduce((sum, g) => sum + g.totalViews, 0)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">Unique Viewers</span>
                        <span className="text-xl font-bold">
                          {galleryData.reduce((sum, g) => sum + g.uniqueViewers, 0)}
                        </span>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* 5. Audience Insights */}
          <TabsContent value="insights" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Audience Insights</CardTitle>
                <CardDescription>Visitor behavior and preferences</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <h4 className="font-medium mb-3">Query Type Preference</h4>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Voice Queries</span>
                      <div className="flex items-center gap-2">
                        <div className="w-32 bg-muted rounded-full h-2">
                          <div
                            className="bg-primary h-2 rounded-full"
                            style={{
                              width: `${
                                aggregated.totalQueries > 0
                                  ? (aggregated.voiceQueryCount / aggregated.totalQueries) * 100
                                  : 0
                              }%`,
                            }}
                          />
                        </div>
                        <span className="text-sm font-medium w-12 text-right">
                          {aggregated.voiceQueryCount}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Text Queries</span>
                      <div className="flex items-center gap-2">
                        <div className="w-32 bg-muted rounded-full h-2">
                          <div
                            className="bg-primary h-2 rounded-full"
                            style={{
                              width: `${
                                aggregated.totalQueries > 0
                                  ? (aggregated.textQueryCount / aggregated.totalQueries) * 100
                                  : 0
                              }%`,
                            }}
                          />
                        </div>
                        <span className="text-sm font-medium w-12 text-right">
                          {aggregated.textQueryCount}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="font-medium mb-3">Top Question Categories</h4>
                  {questions && questions.length > 0 ? (
                    <div className="space-y-2">
                      {Array.from(new Set(questions.map(q => q.category).filter(Boolean)))
                        .slice(0, 5)
                        .map((category) => {
                          const count = questions.filter(q => q.category === category).length;
                          return (
                            <div key={category} className="flex items-center justify-between">
                              <span className="text-sm capitalize">{category}</span>
                              <span className="text-sm font-medium">{count} questions</span>
                            </div>
                          );
                        })}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No category data available</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* 7. Export Stats */}
          <TabsContent value="exports" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Export Statistics</CardTitle>
                <CardDescription>Content export and download metrics</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="text-center py-8">
                    <Download className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground" data-testid="exports-placeholder">
                      Export tracking will be available once export features are used
                    </p>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t">
                    <div className="text-center">
                      <p className="text-sm text-muted-foreground">HTML Exports</p>
                      <p className="text-2xl font-bold">0</p>
                    </div>
                    <div className="text-center">
                      <p className="text-sm text-muted-foreground">Video Exports</p>
                      <p className="text-2xl font-bold">0</p>
                    </div>
                    <div className="text-center">
                      <p className="text-sm text-muted-foreground">PWA Installs</p>
                      <p className="text-2xl font-bold">0</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* 8. ROI Metrics */}
          <TabsContent value="roi" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle>Engagement ROI</CardTitle>
                  <CardDescription>Return on investment metrics</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Cost Per Query</span>
                    <span className="text-xl font-bold" data-testid="metric-cost-per-query">
                      $0.00
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Avg. Engagement Value</span>
                    <span className="text-xl font-bold">
                      {aggregated.avgSessionDuration > 0 
                        ? `${Math.round(aggregated.avgSessionDuration / 60)}m/visitor`
                        : 'N/A'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Visitor Satisfaction</span>
                    <span className="text-xl font-bold">
                      {(aggregated.successRate * 100).toFixed(0)}%
                    </span>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Impact Metrics</CardTitle>
                  <CardDescription>Visitor engagement impact</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Total Interactions</span>
                    <span className="text-xl font-bold" data-testid="metric-total-interactions">
                      {aggregated.totalQueries.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Repeat Visitors</span>
                    <span className="text-xl font-bold">
                      {aggregated.uniqueVisitors > 0 
                        ? `${((aggregated.totalQueries / aggregated.uniqueVisitors - 1) * 100).toFixed(0)}%`
                        : '0%'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Voice Adoption</span>
                    <span className="text-xl font-bold">
                      {aggregated.totalQueries > 0
                        ? `${((aggregated.voiceQueryCount / aggregated.totalQueries) * 100).toFixed(0)}%`
                        : '0%'}
                    </span>
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Projected Value</CardTitle>
                <CardDescription>Estimated impact on museum engagement</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                    <span className="text-sm font-medium">Enhanced Visitor Experience</span>
                    <span className="text-sm text-muted-foreground">
                      {aggregated.uniqueVisitors} visitors served
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                    <span className="text-sm font-medium">Information Accessibility</span>
                    <span className="text-sm text-muted-foreground">
                      {aggregated.successRate > 0.8 ? 'Excellent' : aggregated.successRate > 0.6 ? 'Good' : 'Needs Improvement'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                    <span className="text-sm font-medium">Average Engagement Time</span>
                    <span className="text-sm text-muted-foreground">
                      {Math.round(aggregated.avgSessionDuration / 60)} minutes per visitor
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* 9. System Analytics (Admin Only - Sensitive Data) */}
          <TabsContent value="system" className="space-y-4">
            <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-900/50 rounded-lg p-4 mb-6">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-yellow-600 dark:text-yellow-500" />
                <p className="text-sm font-medium text-yellow-800 dark:text-yellow-200">
                  Admin Only - Sensitive System Analytics
                </p>
              </div>
              <p className="text-xs text-yellow-700 dark:text-yellow-300 mt-1">
                Platform-wide performance metrics, API costs, and error tracking across all museums.
              </p>
            </div>

            {/* System Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Queries</CardTitle>
                  <Activity className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold" data-testid="system-metric-total-queries">
                    {systemMetrics?.reduce((sum, m) => sum + (m.totalQueries || 0), 0).toLocaleString() || '0'}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Platform-wide
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Avg Response Time</CardTitle>
                  <Clock className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold" data-testid="system-metric-response-time">
                    {systemMetrics && systemMetrics.length > 0
                      ? `${Math.round(systemMetrics.reduce((sum, m) => sum + (m.avgQueryResponseTime || 0), 0) / systemMetrics.length)}ms`
                      : 'N/A'}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    System average
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Error Rate</CardTitle>
                  <AlertCircle className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold" data-testid="system-metric-error-rate">
                    {systemMetrics && systemMetrics.length > 0
                      ? `${(systemMetrics.reduce((sum, m) => sum + (m.errorRate || 0), 0) / systemMetrics.length).toFixed(1)}%`
                      : 'N/A'}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Failed queries
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total API Cost</CardTitle>
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold" data-testid="system-metric-api-cost">
                    ${apiCosts?.reduce((sum, c) => sum + (c.cost || 0), 0).toFixed(2) || '0.00'}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Selected period
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* API Usage Breakdown */}
            <Card>
              <CardHeader>
                <CardTitle>API Usage & Costs</CardTitle>
                <CardDescription>Breakdown by service provider</CardDescription>
              </CardHeader>
              <CardContent>
                {!apiCosts || apiCosts.length === 0 ? (
                  <div className="text-center py-8">
                    <Server className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground" data-testid="no-api-costs">
                      No API usage data available for this period
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {(Object.entries(
                      apiCosts.reduce((acc, item) => {
                        const service = item.service || 'unknown';
                        if (!acc[service]) {
                          acc[service] = { requests: 0, cost: 0, tokens: 0 };
                        }
                        acc[service].requests += item.requestCount || 0;
                        acc[service].cost += item.cost || 0;
                        acc[service].tokens += item.tokenCount || 0;
                        return acc;
                      }, {} as Record<string, { requests: number; cost: number; tokens: number }>)
                    ) as [string, { requests: number; cost: number; tokens: number }][]).map(([service, data]) => (
                      <div key={service} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                        <div>
                          <p className="font-medium capitalize">{service}</p>
                          <p className="text-xs text-muted-foreground">
                            {data.requests.toLocaleString()} requests
                            {data.tokens > 0 && ` • ${data.tokens.toLocaleString()} tokens`}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-lg font-bold">${data.cost.toFixed(2)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Error Logs */}
            <Card>
              <CardHeader>
                <CardTitle>Recent Error Logs</CardTitle>
                <CardDescription>Latest system errors and issues</CardDescription>
              </CardHeader>
              <CardContent>
                {!errorLogs || errorLogs.length === 0 ? (
                  <div className="text-center py-8">
                    <ThumbsUp className="h-12 w-12 mx-auto mb-4 text-green-500" />
                    <p className="text-sm text-muted-foreground" data-testid="no-errors">
                      No errors recorded - system running smoothly!
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {errorLogs.map((error) => (
                      <div 
                        key={error.id} 
                        className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/50 rounded-lg"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <p className="font-medium text-sm text-red-900 dark:text-red-100">
                              {error.errorType}
                            </p>
                            <p className="text-xs text-red-700 dark:text-red-300 mt-1">
                              {error.errorMessage}
                            </p>
                            {error.query && (
                              <p className="text-xs text-muted-foreground mt-1">
                                Query: {error.query}
                              </p>
                            )}
                          </div>
                          <div className="text-xs text-muted-foreground ml-4 text-right">
                            {new Date(error.timestamp).toLocaleString()}
                            {error.resolved && (
                              <span className="block text-green-600 dark:text-green-400 mt-1">
                                ✓ Resolved
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
