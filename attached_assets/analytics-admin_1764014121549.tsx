import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { 
  Activity, DollarSign, AlertCircle, CheckCircle, Lock, LogOut,
  TrendingDown, TrendingUp, Clock, Zap
} from "lucide-react";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";

export default function AnalyticsAdmin() {
  const [password, setPassword] = useState("");
  const [period, setPeriod] = useState("30d");
  const { toast } = useToast();

  // Check auth status
  const { data: authStatus, refetch: refetchAuth } = useQuery({
    queryKey: ['/api/auth/analytics-admin/status'],
    queryFn: async () => {
      const res = await fetch('/api/auth/analytics-admin/status');
      return res.json();
    },
  });

  // Login mutation
  const loginMutation = useMutation({
    mutationFn: async (password: string) => {
      const res = await fetch('/api/auth/analytics-admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) throw new Error('Invalid password');
      return res.json();
    },
    onSuccess: () => {
      refetchAuth();
      toast({ title: "Success", description: "Logged in to Analytics Admin" });
    },
    onError: () => {
      toast({ title: "Error", description: "Invalid password", variant: "destructive" });
    },
  });

  // Logout mutation
  const logoutMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/auth/analytics-admin/logout', {
        method: 'POST',
      });
      return res.json();
    },
    onSuccess: () => {
      refetchAuth();
      toast({ title: "Logged out", description: "Logged out from Analytics Admin" });
    },
  });

  // System performance data
  const { data: performanceData, isLoading: performanceLoading } = useQuery({
    queryKey: ['/api/analytics/system-performance', period],
    queryFn: async () => {
      const res = await fetch(`/api/analytics/system-performance?period=${period}`);
      if (!res.ok) throw new Error('Failed to fetch performance analytics');
      return res.json();
    },
    enabled: !!authStatus?.authenticated,
  });

  // API costs data
  const { data: costsData, isLoading: costsLoading } = useQuery({
    queryKey: ['/api/analytics/api-costs', period],
    queryFn: async () => {
      const res = await fetch(`/api/analytics/api-costs?period=${period}`);
      if (!res.ok) throw new Error('Failed to fetch costs analytics');
      return res.json();
    },
    enabled: !!authStatus?.authenticated,
  });

  // Error logs data
  const { data: errorsData, isLoading: errorsLoading } = useQuery({
    queryKey: ['/api/analytics/error-logs', period],
    queryFn: async () => {
      const res = await fetch(`/api/analytics/error-logs?period=${period}`);
      if (!res.ok) throw new Error('Failed to fetch error logs');
      return res.json();
    },
    enabled: !!authStatus?.authenticated,
  });

  // Resolve error mutation
  const resolveErrorMutation = useMutation({
    mutationFn: async (errorId: string) => {
      const res = await fetch(`/api/analytics/error-logs/${errorId}/resolve`, {
        method: 'PATCH',
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/analytics/error-logs'] });
      toast({ title: "Success", description: "Error marked as resolved" });
    },
  });

  // Show login form if not authenticated
  if (!authStatus?.authenticated) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="w-[400px]">
          <CardHeader>
            <div className="flex items-center gap-2 mb-2">
              <Lock className="h-5 w-5 text-destructive" />
              <CardTitle>Analytics Admin Access</CardTitle>
            </div>
            <CardDescription>
              This section contains sensitive backend performance and cost data. Please enter the analytics admin password.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                loginMutation.mutate(password);
              }}
              className="space-y-4"
            >
              <div>
                <Label htmlFor="password">Analytics Admin Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter analytics password"
                  data-testid="input-analytics-password"
                />
              </div>
              <Button type="submit" className="w-full" disabled={loginMutation.isPending} data-testid="button-login-analytics">
                {loginMutation.isPending ? "Logging in..." : "Login"}
              </Button>
              <div className="text-center">
                <Link href="/analytics" className="text-sm text-muted-foreground hover:underline" data-testid="link-public-analytics">
                  ← Back to Public Analytics
                </Link>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Authenticated view
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Lock className="h-6 w-6 text-destructive" />
              <h1 className="text-3xl font-bold" data-testid="heading-analytics-admin">Analytics Admin Dashboard</h1>
            </div>
            <p className="text-muted-foreground">Backend performance, API costs, and error tracking</p>
          </div>
          <div className="flex gap-2">
            <Link href="/analytics" className="text-sm text-muted-foreground hover:underline self-center mr-4" data-testid="link-public-analytics-2">
              View Public Analytics
            </Link>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => logoutMutation.mutate()} 
              disabled={logoutMutation.isPending}
              data-testid="button-logout-analytics"
            >
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>

        <div className="flex gap-4 items-center">
          <label className="text-sm font-medium">Time Period:</label>
          <Select value={period} onValueChange={setPeriod}>
            <SelectTrigger className="w-[180px]" data-testid="select-period-admin">
              <SelectValue placeholder="Select period" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7d">Last 7 days</SelectItem>
              <SelectItem value="30d">Last 30 days</SelectItem>
              <SelectItem value="90d">Last 90 days</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Tabs defaultValue="performance" className="space-y-4">
          <TabsList>
            <TabsTrigger value="performance" data-testid="tab-performance">
              <Activity className="h-4 w-4 mr-2" />
              System Performance
            </TabsTrigger>
            <TabsTrigger value="costs" data-testid="tab-costs">
              <DollarSign className="h-4 w-4 mr-2" />
              API Costs
            </TabsTrigger>
            <TabsTrigger value="errors" data-testid="tab-errors">
              <AlertCircle className="h-4 w-4 mr-2" />
              Error Logs
            </TabsTrigger>
          </TabsList>

          <TabsContent value="performance" className="space-y-4">
            {performanceLoading ? (
              <div className="text-center py-8" data-testid="loading-performance">Loading performance data...</div>
            ) : performanceData ? (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Avg Response Time</CardTitle>
                      <Clock className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold" data-testid="perf-avg-response-time">{performanceData.performance.avgResponseTime}ms</div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">P95 Response Time</CardTitle>
                      <Zap className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold" data-testid="perf-p95-response-time">{performanceData.performance.p95ResponseTime}ms</div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Error Rate</CardTitle>
                      <AlertCircle className="h-4 w-4 text-destructive" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold" data-testid="perf-error-rate">{performanceData.performance.errorRate}%</div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Total Queries</CardTitle>
                      <Activity className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold" data-testid="perf-total-queries">{performanceData.performance.totalQueries}</div>
                    </CardContent>
                  </Card>
                </div>

                <Card>
                  <CardHeader>
                    <CardTitle>Response Time Distribution</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-3 gap-4">
                      <div className="p-4 bg-green-50 dark:bg-green-950 rounded-lg">
                        <div className="text-sm text-muted-foreground">Fast (&lt; 1s)</div>
                        <div className="text-2xl font-bold mt-1" data-testid="perf-fast-queries">
                          {performanceData.responseTimes.distribution.fast}
                        </div>
                      </div>
                      <div className="p-4 bg-yellow-50 dark:bg-yellow-950 rounded-lg">
                        <div className="text-sm text-muted-foreground">Medium (1-3s)</div>
                        <div className="text-2xl font-bold mt-1" data-testid="perf-medium-queries">
                          {performanceData.responseTimes.distribution.medium}
                        </div>
                      </div>
                      <div className="p-4 bg-red-50 dark:bg-red-950 rounded-lg">
                        <div className="text-sm text-muted-foreground">Slow (&gt; 3s)</div>
                        <div className="text-2xl font-bold mt-1" data-testid="perf-slow-queries">
                          {performanceData.responseTimes.distribution.slow}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Performance Percentiles</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <div className="text-sm text-muted-foreground">P50 (Median)</div>
                        <div className="text-xl font-bold" data-testid="perf-p50">{performanceData.performance.p50ResponseTime}ms</div>
                      </div>
                      <div>
                        <div className="text-sm text-muted-foreground">P95</div>
                        <div className="text-xl font-bold" data-testid="perf-p95">{performanceData.performance.p95ResponseTime}ms</div>
                      </div>
                      <div>
                        <div className="text-sm text-muted-foreground">P99</div>
                        <div className="text-xl font-bold" data-testid="perf-p99">{performanceData.performance.p99ResponseTime}ms</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </>
            ) : (
              <div className="text-center py-8 text-muted-foreground">No data available</div>
            )}
          </TabsContent>

          <TabsContent value="costs" className="space-y-4">
            {costsLoading ? (
              <div className="text-center py-8" data-testid="loading-costs">Loading costs data...</div>
            ) : costsData ? (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Total Cost</CardTitle>
                      <DollarSign className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold" data-testid="cost-total">${costsData.summary.totalCostIncludingVoice}</div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Cost per Query</CardTitle>
                      <TrendingDown className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold" data-testid="cost-per-query">${costsData.summary.costPerQuery}</div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Monthly Estimate</CardTitle>
                      <TrendingUp className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold" data-testid="cost-monthly">${costsData.projections.monthlyEstimate}</div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Voice Queries</CardTitle>
                      <Activity className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold" data-testid="cost-voice-queries">{costsData.summary.voiceQueries}</div>
                    </CardContent>
                  </Card>
                </div>

                <Card>
                  <CardHeader>
                    <CardTitle>Cost Breakdown</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between p-3 border rounded-lg">
                        <span className="font-medium">Embedding Costs</span>
                        <span className="text-lg font-bold" data-testid="cost-embeddings">${costsData.breakdown.embeddingCost}</span>
                      </div>
                      <div className="flex items-center justify-between p-3 border rounded-lg">
                        <span className="font-medium">GPT Input Costs</span>
                        <span className="text-lg font-bold" data-testid="cost-gpt-input">${costsData.breakdown.gptInputCost}</span>
                      </div>
                      <div className="flex items-center justify-between p-3 border rounded-lg">
                        <span className="font-medium">GPT Output Costs</span>
                        <span className="text-lg font-bold" data-testid="cost-gpt-output">${costsData.breakdown.gptOutputCost}</span>
                      </div>
                      <div className="flex items-center justify-between p-3 border rounded-lg">
                        <span className="font-medium">Voice (ElevenLabs) Costs</span>
                        <span className="text-lg font-bold" data-testid="cost-voice">${costsData.breakdown.voiceCost}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Projections</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-4 bg-muted rounded-lg">
                        <div className="text-sm text-muted-foreground">Monthly Estimate</div>
                        <div className="text-2xl font-bold mt-1" data-testid="proj-monthly">
                          ${costsData.projections.monthlyEstimate}
                        </div>
                      </div>
                      <div className="p-4 bg-muted rounded-lg">
                        <div className="text-sm text-muted-foreground">Yearly Estimate</div>
                        <div className="text-2xl font-bold mt-1" data-testid="proj-yearly">
                          ${costsData.projections.yearlyEstimate}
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

          <TabsContent value="errors" className="space-y-4">
            {errorsLoading ? (
              <div className="text-center py-8" data-testid="loading-errors">Loading error logs...</div>
            ) : errorsData ? (
              <>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Total Errors</CardTitle>
                      <AlertCircle className="h-4 w-4 text-destructive" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold" data-testid="error-total">{errorsData.summary.totalErrors}</div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Unresolved</CardTitle>
                      <AlertCircle className="h-4 w-4 text-destructive" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold text-destructive" data-testid="error-unresolved">{errorsData.summary.unresolvedErrors}</div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Resolved</CardTitle>
                      <CheckCircle className="h-4 w-4 text-green-500" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold text-green-600" data-testid="error-resolved">{errorsData.summary.resolvedErrors}</div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Resolution Rate</CardTitle>
                      <TrendingUp className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold" data-testid="error-resolution-rate">{errorsData.summary.resolutionRate}%</div>
                    </CardContent>
                  </Card>
                </div>

                <Card>
                  <CardHeader>
                    <CardTitle>Errors by Type</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2" data-testid="errors-by-type">
                      {Object.entries(errorsData.errorsByType || {}).map(([type, count]) => (
                        <div key={type} className="flex items-center justify-between p-2 border rounded">
                          <span className="font-medium">{type}</span>
                          <Badge variant="destructive">{count as number}</Badge>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Recent Errors</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3" data-testid="recent-errors">
                      {errorsData.recentErrors.map((error: any) => (
                        <div key={error.id} className="p-4 border rounded-lg space-y-2">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Badge variant={error.resolved ? "default" : "destructive"}>
                                {error.errorType}
                              </Badge>
                              <span className="text-xs text-muted-foreground">
                                {new Date(error.timestamp).toLocaleString()}
                              </span>
                            </div>
                            {!error.resolved && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => resolveErrorMutation.mutate(error.id)}
                                disabled={resolveErrorMutation.isPending}
                                data-testid={`button-resolve-${error.id}`}
                              >
                                Mark Resolved
                              </Button>
                            )}
                          </div>
                          <div className="text-sm font-medium">{error.errorMessage}</div>
                          {error.query && (
                            <div className="text-xs text-muted-foreground">
                              Query: {error.query}
                            </div>
                          )}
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
        </Tabs>
      </div>
    </div>
  );
}
