import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BarChart3, TrendingUp, Users, FileText, Clock, Star, DollarSign } from "lucide-react";
import { Link } from "wouter";
import BrandedLayout from "@/components/BrandedLayout";

export default function Analytics() {
  const [period, setPeriod] = useState("30d");

  // Visitor engagement data
  const { data: engagementData, isLoading: engagementLoading } = useQuery({
    queryKey: ['/api/analytics/visitor-engagement', period],
    queryFn: async () => {
      const res = await fetch(`/api/analytics/visitor-engagement?period=${period}`);
      if (!res.ok) throw new Error('Failed to fetch engagement analytics');
      return res.json();
    },
  });

  // Content performance data
  const { data: contentData, isLoading: contentLoading } = useQuery({
    queryKey: ['/api/analytics/content-performance'],
    queryFn: async () => {
      const res = await fetch('/api/analytics/content-performance');
      if (!res.ok) throw new Error('Failed to fetch content analytics');
      return res.json();
    },
  });

  // ROI data
  const { data: roiData, isLoading: roiLoading } = useQuery({
    queryKey: ['/api/analytics/roi', period],
    queryFn: async () => {
      const res = await fetch(`/api/analytics/roi?period=${period}`);
      if (!res.ok) throw new Error('Failed to fetch ROI analytics');
      return res.json();
    },
  });

  return (
    <BrandedLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold" data-testid="heading-analytics">Analytics Dashboard</h1>
            <p className="text-muted-foreground">Track visitor engagement, content performance, and ROI metrics</p>
          </div>
          <Link href="/admin" className="text-sm text-muted-foreground hover:underline" data-testid="link-admin">
            Back to Admin
          </Link>
        </div>

        <div className="flex gap-4 items-center">
          <label className="text-sm font-medium">Time Period:</label>
          <Select value={period} onValueChange={setPeriod}>
            <SelectTrigger className="w-[180px]" data-testid="select-period">
              <SelectValue placeholder="Select period" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7d">Last 7 days</SelectItem>
              <SelectItem value="30d">Last 30 days</SelectItem>
              <SelectItem value="90d">Last 90 days</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Tabs defaultValue="engagement" className="space-y-4">
          <TabsList>
            <TabsTrigger value="engagement" data-testid="tab-engagement">
              <Users className="h-4 w-4 mr-2" />
              Visitor Engagement
            </TabsTrigger>
            <TabsTrigger value="content" data-testid="tab-content">
              <FileText className="h-4 w-4 mr-2" />
              Content Performance
            </TabsTrigger>
            <TabsTrigger value="roi" data-testid="tab-roi">
              <TrendingUp className="h-4 w-4 mr-2" />
              ROI Metrics
            </TabsTrigger>
          </TabsList>

          <TabsContent value="engagement" className="space-y-4">
            {engagementLoading ? (
              <div className="text-center py-8" data-testid="loading-engagement">Loading engagement data...</div>
            ) : engagementData ? (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Total Queries</CardTitle>
                      <BarChart3 className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold" data-testid="metric-total-queries">{engagementData.totalQueries}</div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Visitor Sessions</CardTitle>
                      <Users className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold" data-testid="metric-total-sessions">{engagementData.totalSessions}</div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Avg Response Time</CardTitle>
                      <Clock className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold" data-testid="metric-avg-response-time">{engagementData.avgResponseTime}ms</div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">User Rating</CardTitle>
                      <Star className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold" data-testid="metric-avg-rating">{engagementData.avgUserRating || 'N/A'}</div>
                    </CardContent>
                  </Card>
                </div>

                <Card>
                  <CardHeader>
                    <CardTitle>Query Volume by Day</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2" data-testid="query-volume-by-day">
                      {Object.entries(engagementData.queryVolumeByDay || {}).map(([date, count]) => (
                        <div key={date} className="flex items-center justify-between">
                          <span className="text-sm text-muted-foreground">{date}</span>
                          <span className="font-medium">{count as number} queries</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Peak Usage Hours</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-6 gap-2" data-testid="peak-usage-hours">
                      {Object.entries(engagementData.queryByHour || {}).map(([hour, count]) => (
                        <div key={hour} className="text-center">
                          <div className="text-xs text-muted-foreground">{hour}:00</div>
                          <div className="font-medium">{count as number}</div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </>
            ) : (
              <div className="text-center py-8 text-muted-foreground">No data available</div>
            )}
          </TabsContent>

          <TabsContent value="content" className="space-y-4">
            {contentLoading ? (
              <div className="text-center py-8" data-testid="loading-content">Loading content data...</div>
            ) : contentData ? (
              <>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Card>
                    <CardHeader>
                      <CardTitle>Total Documents</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-3xl font-bold" data-testid="metric-total-documents">{contentData.summary.totalDocuments}</div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Coverage Rate</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-3xl font-bold" data-testid="metric-coverage-rate">{contentData.summary.coverageRate}%</div>
                      <p className="text-xs text-muted-foreground mt-1">
                        {contentData.summary.documentsWithRetrievals} of {contentData.summary.totalDocuments} documents used
                      </p>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Underutilized Content</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-3xl font-bold" data-testid="metric-underutilized">{contentData.summary.underutilizedCount}</div>
                      <p className="text-xs text-muted-foreground mt-1">Documents needing attention</p>
                    </CardContent>
                  </Card>
                </div>

                <Card>
                  <CardHeader>
                    <CardTitle>Top Performing Documents</CardTitle>
                    <CardDescription>Most frequently retrieved content</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3" data-testid="top-documents">
                      {contentData.documentPerformance.slice(0, 10).map((doc: any) => (
                        <div key={doc.id} className="flex items-center justify-between p-3 border rounded-lg">
                          <div className="flex-1">
                            <div className="font-medium truncate">{doc.filename}</div>
                            <div className="text-xs text-muted-foreground">
                              {doc.totalRetrievals} retrievals | {doc.uniqueQueries} unique queries
                            </div>
                          </div>
                          <div className="text-right text-sm">
                            <div className="font-medium">{doc.chunkCount} chunks</div>
                            <div className="text-xs text-muted-foreground">
                              {doc.lastRetrieved ? new Date(doc.lastRetrieved).toLocaleDateString() : 'Never'}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {contentData.underutilized.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle>Underutilized Content</CardTitle>
                      <CardDescription>Documents that could use more promotion or review</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2" data-testid="underutilized-content">
                        {contentData.underutilized.map((doc: any) => (
                          <div key={doc.id} className="flex items-center justify-between p-2 border rounded">
                            <span className="text-sm truncate">{doc.filename}</span>
                            <span className="text-xs text-muted-foreground">{doc.totalRetrievals} retrievals</span>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </>
            ) : (
              <div className="text-center py-8 text-muted-foreground">No data available</div>
            )}
          </TabsContent>

          <TabsContent value="roi" className="space-y-4">
            {roiLoading ? (
              <div className="text-center py-8" data-testid="loading-roi">Loading ROI data...</div>
            ) : roiData ? (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Total Queries</CardTitle>
                      <BarChart3 className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold" data-testid="roi-total-queries">{roiData.metrics.totalQueries}</div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Staff Time Saved</CardTitle>
                      <Clock className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold" data-testid="roi-time-saved">{roiData.insights.staffTimeSaved}</div>
                      <p className="text-xs text-muted-foreground mt-1">
                        {roiData.metrics.timeSavedMinutes} minutes
                      </p>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Engagement Score</CardTitle>
                      <TrendingUp className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold" data-testid="roi-engagement-score">{roiData.metrics.engagementScore}/100</div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">User Satisfaction</CardTitle>
                      <Star className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold" data-testid="roi-satisfaction">{roiData.metrics.userSatisfaction}/5.0</div>
                    </CardContent>
                  </Card>
                </div>

                <Card>
                  <CardHeader>
                    <CardTitle>Impact Summary</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="p-4 bg-muted rounded-lg">
                        <div className="text-sm text-muted-foreground">Queries Handled Automatically</div>
                        <div className="text-2xl font-bold mt-1" data-testid="roi-queries-handled">
                          {roiData.insights.estimatedQueriesHandled}
                        </div>
                      </div>
                      <div className="p-4 bg-muted rounded-lg">
                        <div className="text-sm text-muted-foreground">Automation Rate</div>
                        <div className="text-2xl font-bold mt-1" data-testid="roi-automation-rate">
                          {roiData.insights.automationRate}%
                        </div>
                      </div>
                      <div className="p-4 bg-muted rounded-lg">
                        <div className="text-sm text-muted-foreground">Avg Response Time</div>
                        <div className="text-2xl font-bold mt-1" data-testid="roi-response-time">
                          {roiData.metrics.avgResponseTime}s
                        </div>
                      </div>
                      <div className="p-4 bg-muted rounded-lg">
                        <div className="text-sm text-muted-foreground">Avg Queries per Visitor</div>
                        <div className="text-2xl font-bold mt-1" data-testid="roi-queries-per-visitor">
                          {roiData.metrics.avgQueriesPerVisitor}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </>
            ) : (
              <div className="text-center py-8 text-muted-foreground">No data available</div>
            )}
          </TabsContent>
        </Tabs>

        <div className="mt-8 p-4 bg-muted rounded-lg">
          <p className="text-sm text-muted-foreground text-center">
            Looking for detailed backend performance and cost analytics? <Link href="/analytics-admin" className="text-primary hover:underline" data-testid="link-analytics-admin">Access Analytics Admin</Link>
          </p>
        </div>
      </div>
    </BrandedLayout>
  );
}
