import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  CreditCard, 
  Zap, 
  HardDrive, 
  Video, 
  FileText, 
  Download, 
  ExternalLink,
  CheckCircle,
  AlertCircle,
  Clock,
  TrendingUp,
  ArrowLeft
} from "lucide-react";
import { useLocation } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

interface PlanTier {
  name: string;
  priceId: string;
  monthlyPrice: number | null;
  monthlyQueryLimit: number;
  storageGbLimit: number;
  videoMinutesLimit: number;
}

interface SubscriptionResponse {
  subscription: {
    id: number;
    museumId: number;
    stripeCustomerId: string;
    stripeSubscriptionId: string | null;
    status: string;
    planTier: string;
    currentPeriodStart: string | null;
    currentPeriodEnd: string | null;
    cancelAtPeriodEnd: boolean;
    monthlyQueryLimit: number;
    storageGbLimit: number;
    videoMinutesLimit: number;
  } | null;
  usage?: {
    aiQueries: number;
    storageGb: number;
    videoMinutes: number;
    videoCount: number;
  };
  limits?: PlanTier;
  hasStripe: boolean;
  availablePlans: Record<string, PlanTier>;
}

interface BillingInvoice {
  id: number;
  stripeInvoiceId: string;
  status: string;
  amountDue: number;
  amountPaid: number;
  currency: string;
  periodStart: string;
  periodEnd: string;
  invoicePdfUrl: string | null;
  hostedInvoiceUrl: string | null;
  createdAt: string;
}

function formatCurrency(cents: number, currency: string = "usd"): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(cents / 100);
}

function getStatusBadgeVariant(status: string): "default" | "secondary" | "destructive" | "outline" {
  switch (status) {
    case "active":
    case "paid":
      return "default";
    case "trialing":
      return "secondary";
    case "past_due":
    case "unpaid":
      return "destructive";
    default:
      return "outline";
  }
}

function getStatusIcon(status: string) {
  switch (status) {
    case "active":
    case "paid":
      return <CheckCircle className="h-4 w-4" />;
    case "trialing":
      return <Clock className="h-4 w-4" />;
    case "past_due":
    case "unpaid":
      return <AlertCircle className="h-4 w-4" />;
    default:
      return null;
  }
}

export default function Billing() {
  const [, navigate] = useLocation();
  const { toast } = useToast();

  const { data, isLoading, error } = useQuery<SubscriptionResponse>({
    queryKey: ["/api/billing/subscription"],
  });

  const { data: invoices, isLoading: invoicesLoading } = useQuery<BillingInvoice[]>({
    queryKey: ["/api/billing/invoices"],
  });

  const checkoutMutation = useMutation({
    mutationFn: async (planTier: string) => {
      const response = await apiRequest("POST", "/api/billing/checkout", {
        planTier,
      });
      return response;
    },
    onSuccess: (data) => {
      if (data.url) {
        window.location.href = data.url;
      }
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to start checkout",
        variant: "destructive",
      });
    },
  });

  const portalMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/billing/portal", {});
      return response;
    },
    onSuccess: (data) => {
      if (data.url) {
        window.location.href = data.url;
      }
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to open billing portal",
        variant: "destructive",
      });
    },
  });

  const cancelMutation = useMutation({
    mutationFn: async (immediately: boolean = false) => {
      const response = await apiRequest("POST", "/api/billing/cancel", { immediately });
      return response;
    },
    onSuccess: () => {
      toast({
        title: "Subscription canceled",
        description: "Your subscription will be canceled at the end of the billing period.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/billing/subscription"] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to cancel subscription",
        variant: "destructive",
      });
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background p-6">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-muted rounded w-48" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-32 bg-muted rounded-lg" />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const subscription = data?.subscription;
  const usage = data?.usage || { aiQueries: 0, storageGb: 0, videoMinutes: 0, videoCount: 0 };
  const limits = data?.limits;
  const plans = data?.availablePlans || {};

  const queryUsagePercent = limits?.monthlyQueryLimit && limits.monthlyQueryLimit > 0
    ? Math.min((usage.aiQueries / limits.monthlyQueryLimit) * 100, 100)
    : 0;
  const storageUsagePercent = limits?.storageGbLimit && limits.storageGbLimit > 0
    ? Math.min((usage.storageGb / limits.storageGbLimit) * 100, 100)
    : 0;
  const videoUsagePercent = limits?.videoMinutesLimit && limits.videoMinutesLimit > 0
    ? Math.min((usage.videoMinutes / limits.videoMinutesLimit) * 100, 100)
    : 0;

  return (
    <div className="min-h-screen bg-background">
      <div className="border-b bg-card">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate("/dashboard")}
              data-testid="button-back-dashboard"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-2xl font-semibold" data-testid="text-billing-title">Billing & Usage</h1>
              <p className="text-sm text-muted-foreground">
                Manage your subscription and monitor usage
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8 space-y-8">
        {!data?.hasStripe && (
          <Card className="border-amber-200 bg-amber-50 dark:bg-amber-950/20 dark:border-amber-800">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <AlertCircle className="h-5 w-5 text-amber-600" />
                <div>
                  <p className="font-medium text-amber-800 dark:text-amber-200">Billing Not Configured</p>
                  <p className="text-sm text-amber-700 dark:text-amber-300">
                    Stripe integration is not set up. Contact your administrator to enable billing features.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList data-testid="tabs-billing">
            <TabsTrigger value="overview" data-testid="tab-overview">Overview</TabsTrigger>
            <TabsTrigger value="usage" data-testid="tab-usage">Usage</TabsTrigger>
            <TabsTrigger value="invoices" data-testid="tab-invoices">Invoices</TabsTrigger>
            <TabsTrigger value="plans" data-testid="tab-plans">Plans</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            {subscription ? (
              <Card data-testid="card-subscription">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <CreditCard className="h-5 w-5" />
                        Current Subscription
                      </CardTitle>
                      <CardDescription>
                        {subscription.currentPeriodEnd && (
                          <>Billing period ends {format(new Date(subscription.currentPeriodEnd), "MMM d, yyyy")}</>
                        )}
                      </CardDescription>
                    </div>
                    <Badge variant={getStatusBadgeVariant(subscription.status)} className="flex items-center gap-1">
                      {getStatusIcon(subscription.status)}
                      {subscription.status.charAt(0).toUpperCase() + subscription.status.slice(1)}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-2xl font-bold" data-testid="text-plan-name">
                        {plans[subscription.planTier]?.name || subscription.planTier} Plan
                      </p>
                      {plans[subscription.planTier]?.monthlyPrice && (
                        <p className="text-muted-foreground">
                          {formatCurrency(plans[subscription.planTier].monthlyPrice!)}/month
                        </p>
                      )}
                    </div>
                    {subscription.cancelAtPeriodEnd && (
                      <Badge variant="outline" className="text-amber-600 border-amber-600">
                        Cancels at period end
                      </Badge>
                    )}
                  </div>

                  <Separator />

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="flex items-center gap-2">
                          <Zap className="h-4 w-4 text-blue-500" />
                          AI Queries
                        </span>
                        <span className="text-muted-foreground">
                          {usage.aiQueries.toLocaleString()} / {subscription.monthlyQueryLimit === -1 ? "Unlimited" : subscription.monthlyQueryLimit.toLocaleString()}
                        </span>
                      </div>
                      <Progress value={queryUsagePercent} className="h-2" data-testid="progress-queries" />
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="flex items-center gap-2">
                          <HardDrive className="h-4 w-4 text-green-500" />
                          Storage
                        </span>
                        <span className="text-muted-foreground">
                          {usage.storageGb.toFixed(1)} GB / {subscription.storageGbLimit === -1 ? "Unlimited" : `${subscription.storageGbLimit} GB`}
                        </span>
                      </div>
                      <Progress value={storageUsagePercent} className="h-2" data-testid="progress-storage" />
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="flex items-center gap-2">
                          <Video className="h-4 w-4 text-purple-500" />
                          Video Generation ({usage.videoCount} videos)
                        </span>
                        <span className="text-muted-foreground">
                          {usage.videoMinutes} min / {subscription.videoMinutesLimit === -1 ? "Unlimited" : `${subscription.videoMinutesLimit} min`}
                        </span>
                      </div>
                      <Progress value={videoUsagePercent} className="h-2" data-testid="progress-video" />
                    </div>
                  </div>
                </CardContent>
                <CardFooter className="flex gap-3 justify-end">
                  {data?.hasStripe && (
                    <>
                      <Button
                        variant="outline"
                        onClick={() => portalMutation.mutate()}
                        disabled={portalMutation.isPending}
                        data-testid="button-manage-billing"
                      >
                        <ExternalLink className="h-4 w-4 mr-2" />
                        Manage Billing
                      </Button>
                      {!subscription.cancelAtPeriodEnd && (
                        <Button
                          variant="outline"
                          className="text-red-600 hover:text-red-700"
                          onClick={() => cancelMutation.mutate(false)}
                          disabled={cancelMutation.isPending}
                          data-testid="button-cancel-subscription"
                        >
                          Cancel Subscription
                        </Button>
                      )}
                    </>
                  )}
                </CardFooter>
              </Card>
            ) : (
              <Card data-testid="card-no-subscription">
                <CardHeader>
                  <CardTitle>No Active Subscription</CardTitle>
                  <CardDescription>
                    Choose a plan to get started with MuseumMind
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">
                    You don't have an active subscription yet. Browse our plans below to find the right fit for your museum.
                  </p>
                </CardContent>
                <CardFooter>
                  <Button onClick={() => {
                    const plansTab = document.querySelector('[data-testid="tab-plans"]') as HTMLElement;
                    plansTab?.click();
                  }} data-testid="button-view-plans">
                    View Plans
                  </Button>
                </CardFooter>
              </Card>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    AI Queries This Period
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold" data-testid="stat-queries">
                    {usage.aiQueries.toLocaleString()}
                  </div>
                  <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                    <TrendingUp className="h-3 w-3" />
                    Questions answered by AI
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Storage Used
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold" data-testid="stat-storage">
                    {usage.storageGb.toFixed(1)} <span className="text-lg font-normal">GB</span>
                  </div>
                  <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                    <HardDrive className="h-3 w-3" />
                    Documents and media files
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Video Generation
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold" data-testid="stat-video-count">
                    {usage.videoCount} <span className="text-lg font-normal">videos</span>
                  </div>
                  <div className="text-lg font-semibold text-muted-foreground mt-1" data-testid="stat-video-minutes">
                    {usage.videoMinutes} <span className="text-sm font-normal">min total</span>
                  </div>
                  <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                    <Video className="h-3 w-3" />
                    Avatar videos generated
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Invoices
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold" data-testid="stat-invoices">
                    {invoices?.length || 0}
                  </div>
                  <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                    <FileText className="h-3 w-3" />
                    Total billing records
                  </p>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="usage" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Usage Details</CardTitle>
                <CardDescription>
                  Detailed breakdown of your resource consumption
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-8">
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-900/30">
                      <Zap className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <h3 className="font-medium">AI Queries</h3>
                        <span className="text-sm text-muted-foreground">
                          {usage.aiQueries.toLocaleString()} / {limits?.monthlyQueryLimit === -1 ? "Unlimited" : limits?.monthlyQueryLimit?.toLocaleString() || "1,000"}
                        </span>
                      </div>
                      <Progress value={queryUsagePercent} className="h-3" />
                      <p className="text-xs text-muted-foreground mt-2">
                        Each AI-generated response counts as one query. Includes both visitor questions and curator tools.
                      </p>
                    </div>
                  </div>

                  <Separator />

                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-green-100 dark:bg-green-900/30">
                      <HardDrive className="h-5 w-5 text-green-600 dark:text-green-400" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <h3 className="font-medium">Document Storage</h3>
                        <span className="text-sm text-muted-foreground">
                          {usage.storageGb.toFixed(2)} GB / {limits?.storageGbLimit === -1 ? "Unlimited" : `${limits?.storageGbLimit || 10} GB`}
                        </span>
                      </div>
                      <Progress value={storageUsagePercent} className="h-3" />
                      <p className="text-xs text-muted-foreground mt-2">
                        Includes uploaded documents, images, and processed content.
                      </p>
                    </div>
                  </div>

                  <Separator />

                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-purple-100 dark:bg-purple-900/30">
                      <Video className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <h3 className="font-medium">Video Generation</h3>
                        <div className="flex items-center gap-3">
                          <span className="text-sm text-muted-foreground" data-testid="usage-video-count">
                            {usage.videoCount} videos
                          </span>
                          <span className="text-sm text-muted-foreground" data-testid="usage-video-minutes">
                            {usage.videoMinutes} min / {limits?.videoMinutesLimit === -1 ? "Unlimited" : `${limits?.videoMinutesLimit || 60} min`}
                          </span>
                        </div>
                      </div>
                      <Progress value={videoUsagePercent} className="h-3" />
                      <p className="text-xs text-muted-foreground mt-2">
                        HeyGen avatar video generation. {usage.videoCount} videos created, using {usage.videoMinutes} minutes total.
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="invoices" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Invoice History</CardTitle>
                <CardDescription>
                  View and download your billing records
                </CardDescription>
              </CardHeader>
              <CardContent>
                {invoicesLoading ? (
                  <div className="space-y-4">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="h-16 bg-muted rounded animate-pulse" />
                    ))}
                  </div>
                ) : invoices && invoices.length > 0 ? (
                  <div className="space-y-4">
                    {invoices.map((invoice) => (
                      <div
                        key={invoice.id}
                        className="flex items-center justify-between p-4 border rounded-lg hover-elevate"
                        data-testid={`invoice-row-${invoice.id}`}
                      >
                        <div className="flex items-center gap-4">
                          <div className="p-2 rounded-lg bg-muted">
                            <FileText className="h-5 w-5" />
                          </div>
                          <div>
                            <p className="font-medium">
                              {format(new Date(invoice.periodStart), "MMM d")} - {format(new Date(invoice.periodEnd), "MMM d, yyyy")}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              Invoice #{invoice.stripeInvoiceId.slice(-8)}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="text-right">
                            <p className="font-medium">{formatCurrency(invoice.amountDue, invoice.currency)}</p>
                            <Badge variant={getStatusBadgeVariant(invoice.status)} className="mt-1">
                              {invoice.status}
                            </Badge>
                          </div>
                          {invoice.invoicePdfUrl && (
                            <Button
                              variant="ghost"
                              size="icon"
                              asChild
                              data-testid={`button-download-invoice-${invoice.id}`}
                            >
                              <a href={invoice.invoicePdfUrl} target="_blank" rel="noopener noreferrer">
                                <Download className="h-4 w-4" />
                              </a>
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 text-muted-foreground">
                    <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No invoices yet</p>
                    <p className="text-sm">Invoices will appear here after your first billing cycle.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="plans" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {Object.entries(plans).map(([tier, plan]) => (
                <Card
                  key={tier}
                  className={`relative ${subscription?.planTier === tier ? "border-primary" : ""}`}
                  data-testid={`card-plan-${tier}`}
                >
                  {subscription?.planTier === tier && (
                    <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                      <Badge>Current Plan</Badge>
                    </div>
                  )}
                  <CardHeader>
                    <CardTitle>{plan.name}</CardTitle>
                    <CardDescription>
                      {plan.monthlyPrice
                        ? formatCurrency(plan.monthlyPrice) + "/month"
                        : "Custom pricing"}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <ul className="space-y-3">
                      <li className="flex items-center gap-2 text-sm">
                        <Zap className="h-4 w-4 text-blue-500" />
                        {plan.monthlyQueryLimit === -1 ? "Unlimited" : plan.monthlyQueryLimit.toLocaleString()} AI queries/month
                      </li>
                      <li className="flex items-center gap-2 text-sm">
                        <HardDrive className="h-4 w-4 text-green-500" />
                        {plan.storageGbLimit === -1 ? "Unlimited" : `${plan.storageGbLimit} GB`} storage
                      </li>
                      <li className="flex items-center gap-2 text-sm">
                        <Video className="h-4 w-4 text-purple-500" />
                        {plan.videoMinutesLimit === -1 ? "Unlimited" : `${plan.videoMinutesLimit} min`} video generation
                      </li>
                    </ul>
                  </CardContent>
                  <CardFooter>
                    {subscription?.planTier === tier ? (
                      <Button disabled className="w-full" variant="outline">
                        Current Plan
                      </Button>
                    ) : tier === "enterprise" ? (
                      <Button variant="outline" className="w-full" data-testid={`button-contact-${tier}`}>
                        Contact Sales
                      </Button>
                    ) : (
                      <Button
                        className="w-full"
                        onClick={() => checkoutMutation.mutate(tier)}
                        disabled={checkoutMutation.isPending || !data?.hasStripe}
                        data-testid={`button-subscribe-${tier}`}
                      >
                        {checkoutMutation.isPending ? "Loading..." : subscription ? "Upgrade" : "Subscribe"}
                      </Button>
                    )}
                  </CardFooter>
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
