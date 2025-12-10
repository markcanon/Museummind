import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { useBranding } from "@/contexts/BrandingContext";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { 
  Users, 
  Shield,
  CreditCard,
  FileText,
  Bell,
  ChevronLeft,
  Plus,
  Mail,
  Calendar,
  Eye,
  EyeOff,
  TrendingUp,
  Receipt,
  Activity,
  Database
} from "lucide-react";

type AccountSection = "overview" | "users" | "security" | "notifications" | "billing";

export default function AccountTab() {
  const { branding } = useBranding();
  const { toast } = useToast();
  const [accountSection, setAccountSection] = useState<AccountSection>("overview");
  const [showPassword, setShowPassword] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const { data: statsData } = useQuery<{
    totalProjects: number;
    activeProjects: number;
    totalQuestions: number;
    totalQueries: number;
  }>({
    queryKey: ['/api/dashboard/stats'],
  });

  const { data: usageData } = useQuery<{
    events: Array<any>;
    summary: {
      aiQueries: number;
      documentPages: number;
      videoMinutes: number;
      storageBytes: number;
    };
  }>({
    queryKey: ['/api/billing/usage'],
  });

  const { data: subscriptionData, isLoading: subscriptionLoading } = useQuery<{
    plan: string;
    status: string;
    currentPeriodEnd: string;
  }>({
    queryKey: ['/api/billing/subscription'],
  });

  const { data: invoicesData, isLoading: invoicesLoading } = useQuery<Array<{
    id: number;
    invoiceDate: string;
    amount: number;
    status: string;
    description: string;
  }>>({
    queryKey: ['/api/billing/invoices'],
  });

  const { data: usersData, isLoading: usersLoading } = useQuery<Array<{
    id: number;
    email: string;
    firstName: string | null;
    lastName: string | null;
    role: string;
    isActive: boolean;
    lastLoginAt: string | null;
    createdAt: string;
  }>>({
    queryKey: ['/api/users'],
  });

  const { data: invitationsData } = useQuery<Array<{
    id: number;
    email: string;
    role: string;
    status: string;
    expiresAt: string;
    createdAt: string;
  }>>({
    queryKey: ['/api/users/invitations'],
  });

  const { data: notificationPrefs, isLoading: prefsLoading } = useQuery<{
    projectUpdates: boolean;
    questionGeneration: boolean;
    visitorActivity: boolean;
    billingAlerts: boolean;
    marketing: boolean;
  }>({
    queryKey: ['/api/notifications/preferences'],
  });

  const users = usersData || [];
  const pendingInvites = invitationsData?.filter(i => i.status === 'pending') || [];

  const inviteMutation = useMutation({
    mutationFn: async (data: { email: string; role: string }) => {
      return apiRequest('/api/users/invite', { method: 'POST', body: JSON.stringify(data) });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/users/invitations'] });
      toast({ title: "Success", description: "Invitation sent successfully" });
      setInviteEmail("");
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to send invitation", variant: "destructive" });
    }
  });

  const changePasswordMutation = useMutation({
    mutationFn: async (data: { currentPassword: string; newPassword: string }) => {
      return apiRequest('/api/auth/change-password', { method: 'POST', body: JSON.stringify(data) });
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Password changed successfully" });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to change password", variant: "destructive" });
    }
  });

  const logoutAllMutation = useMutation({
    mutationFn: async () => {
      return apiRequest('/api/auth/logout-all', { method: 'POST' });
    },
    onSuccess: () => {
      toast({ title: "Success", description: "All other sessions have been logged out" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to logout sessions", variant: "destructive" });
    }
  });

  const updateNotificationsMutation = useMutation({
    mutationFn: async (data: Partial<{
      projectUpdates: boolean;
      questionGeneration: boolean;
      visitorActivity: boolean;
      billingAlerts: boolean;
      marketing: boolean;
    }>) => {
      return apiRequest('/api/notifications/preferences', { method: 'PATCH', body: JSON.stringify(data) });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/notifications/preferences'] });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to update preferences", variant: "destructive" });
    }
  });

  const handleInviteUser = () => {
    if (!inviteEmail) {
      toast({ title: "Error", description: "Please enter an email address", variant: "destructive" });
      return;
    }
    inviteMutation.mutate({ email: inviteEmail, role: "CURATOR" });
  };

  const handleChangePassword = () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      toast({ title: "Error", description: "Please fill in all password fields", variant: "destructive" });
      return;
    }
    if (newPassword !== confirmPassword) {
      toast({ title: "Error", description: "New passwords do not match", variant: "destructive" });
      return;
    }
    if (newPassword.length < 8) {
      toast({ title: "Error", description: "Password must be at least 8 characters", variant: "destructive" });
      return;
    }
    changePasswordMutation.mutate({ currentPassword, newPassword });
  };

  const handleNotificationChange = (key: string, value: boolean) => {
    updateNotificationsMutation.mutate({ [key]: value });
  };

  if (accountSection === "overview") {
    return (
      <div className="space-y-6">
        <Card style={{ backgroundColor: branding.cardColor }}>
          <CardHeader>
            <CardTitle>Account Management</CardTitle>
            <CardDescription>
              Manage your museum's users, security settings, and notification preferences
            </CardDescription>
          </CardHeader>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <Card 
            className="cursor-pointer hover-elevate"
            style={{ backgroundColor: branding.cardColor }}
            onClick={() => setAccountSection("users")}
            data-testid="card-users"
          >
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Users className="w-5 h-5" />
                Users
              </CardTitle>
              <CardDescription>Manage team members</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{users.length}</div>
              <div className="text-xs text-muted-foreground">Team members</div>
            </CardContent>
          </Card>

          <Card 
            className="cursor-pointer hover-elevate"
            style={{ backgroundColor: branding.cardColor }}
            onClick={() => setAccountSection("security")}
            data-testid="card-security"
          >
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Shield className="w-5 h-5" />
                Security
              </CardTitle>
              <CardDescription>Access & permissions</CardDescription>
            </CardHeader>
            <CardContent>
              <Badge variant="outline" className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                Secure
              </Badge>
            </CardContent>
          </Card>

          <Card 
            className="cursor-pointer hover-elevate"
            style={{ backgroundColor: branding.cardColor }}
            onClick={() => setAccountSection("notifications")}
            data-testid="card-notifications"
          >
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Bell className="w-5 h-5" />
                Notifications
              </CardTitle>
              <CardDescription>Alert preferences</CardDescription>
            </CardHeader>
            <CardContent>
              <Badge variant="outline">3 active</Badge>
            </CardContent>
          </Card>

          <Card 
            className="cursor-pointer hover-elevate"
            style={{ backgroundColor: branding.cardColor }}
            onClick={() => setAccountSection("billing")}
            data-testid="card-billing"
          >
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <CreditCard className="w-5 h-5" />
                Billing
              </CardTitle>
              <CardDescription>Subscription & payments</CardDescription>
            </CardHeader>
            <CardContent>
              <Badge variant="outline" className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                {subscriptionData?.status || "Active"}
              </Badge>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (accountSection === "users") {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4 mb-4">
          <Button variant="ghost" size="sm" onClick={() => setAccountSection("overview")} data-testid="button-back">
            <ChevronLeft className="w-4 h-4 mr-1" />
            Back
          </Button>
          <h2 className="text-xl font-semibold">Team Members</h2>
        </div>

        <Card style={{ backgroundColor: branding.cardColor }} className="mb-6">
          <CardHeader>
            <CardTitle className="text-lg">Invite New Member</CardTitle>
            <CardDescription>Send an invitation to add a new team member</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-3">
              <div className="flex-1">
                <Input
                  type="email"
                  placeholder="colleague@museum.org"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  data-testid="input-invite-email"
                />
              </div>
              <Button onClick={handleInviteUser} data-testid="button-invite">
                <Plus className="w-4 h-4 mr-2" />
                Invite
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card style={{ backgroundColor: branding.cardColor }}>
          <CardHeader>
            <CardTitle className="text-lg">Current Members</CardTitle>
          </CardHeader>
          <CardContent>
            {usersLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center justify-between py-3 border-b animate-pulse">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-muted" />
                      <div>
                        <div className="h-4 w-24 bg-muted rounded mb-1" />
                        <div className="h-3 w-32 bg-muted rounded" />
                      </div>
                    </div>
                    <div className="h-5 w-16 bg-muted rounded" />
                  </div>
                ))}
              </div>
            ) : users.length > 0 ? (
              <div className="space-y-4">
                {users.map((user) => (
                  <div key={user.id} className="flex items-center justify-between py-3 border-b last:border-0" data-testid={`user-row-${user.id}`}>
                    <div className="flex items-center gap-3">
                      <Avatar>
                        <AvatarFallback>
                          {(user.firstName?.[0] || '') + (user.lastName?.[0] || user.email[0].toUpperCase())}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="font-medium">
                          {user.firstName && user.lastName 
                            ? `${user.firstName} ${user.lastName}` 
                            : user.email.split('@')[0]}
                        </div>
                        <div className="text-sm text-muted-foreground flex items-center gap-1">
                          <Mail className="w-3 h-3" />
                          {user.email}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <Badge variant={user.isActive ? "default" : "secondary"}>
                        {user.role}
                      </Badge>
                      <span className="text-sm text-muted-foreground">
                        {user.lastLoginAt 
                          ? new Date(user.lastLoginAt).toLocaleDateString() 
                          : 'Never'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-6 text-muted-foreground">
                <Users className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No team members yet</p>
              </div>
            )}
            
            {pendingInvites.length > 0 && (
              <>
                <Separator className="my-4" />
                <div className="space-y-2">
                  <h4 className="text-sm font-medium text-muted-foreground">Pending Invitations</h4>
                  {pendingInvites.map((invite) => (
                    <div key={invite.id} className="flex items-center justify-between py-2">
                      <div className="flex items-center gap-2">
                        <Mail className="w-4 h-4 text-muted-foreground" />
                        <span className="text-sm">{invite.email}</span>
                      </div>
                      <Badge variant="secondary">Pending</Badge>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  if (accountSection === "security") {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4 mb-4">
          <Button variant="ghost" size="sm" onClick={() => setAccountSection("overview")} data-testid="button-back">
            <ChevronLeft className="w-4 h-4 mr-1" />
            Back
          </Button>
          <h2 className="text-xl font-semibold">Security Settings</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card style={{ backgroundColor: branding.cardColor }}>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Shield className="w-5 h-5" />
                Password
              </CardTitle>
              <CardDescription>Update your account password</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Current Password</Label>
                <div className="relative">
                  <Input 
                    type={showPassword ? "text" : "password"} 
                    placeholder="Enter current password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    data-testid="input-current-password"
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </Button>
                </div>
              </div>
              <div className="space-y-2">
                <Label>New Password</Label>
                <Input 
                  type={showPassword ? "text" : "password"} 
                  placeholder="Enter new password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  data-testid="input-new-password"
                />
              </div>
              <div className="space-y-2">
                <Label>Confirm New Password</Label>
                <Input 
                  type={showPassword ? "text" : "password"} 
                  placeholder="Confirm new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  data-testid="input-confirm-password"
                />
              </div>
              <Button 
                className="w-full" 
                onClick={handleChangePassword}
                disabled={changePasswordMutation.isPending}
                data-testid="button-update-password"
              >
                {changePasswordMutation.isPending ? "Updating..." : "Update Password"}
              </Button>
            </CardContent>
          </Card>

          <Card style={{ backgroundColor: branding.cardColor }}>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Activity className="w-5 h-5" />
                Session Info
              </CardTitle>
              <CardDescription>Your current session details</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between py-2 border-b">
                <span className="text-muted-foreground">Last Login</span>
                <span className="font-medium">Today at 10:30 AM</span>
              </div>
              <div className="flex justify-between py-2 border-b">
                <span className="text-muted-foreground">IP Address</span>
                <span className="font-medium">192.168.1.xxx</span>
              </div>
              <div className="flex justify-between py-2 border-b">
                <span className="text-muted-foreground">Browser</span>
                <span className="font-medium">Chrome (Desktop)</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-muted-foreground">Two-Factor Auth</span>
                <Badge variant="secondary">Not Enabled</Badge>
              </div>
              <Separator />
              <Button 
                variant="outline" 
                className="w-full" 
                onClick={() => logoutAllMutation.mutate()}
                disabled={logoutAllMutation.isPending}
                data-testid="button-logout-sessions"
              >
                {logoutAllMutation.isPending ? "Logging out..." : "Log Out All Other Sessions"}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (accountSection === "notifications") {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4 mb-4">
          <Button variant="ghost" size="sm" onClick={() => setAccountSection("overview")} data-testid="button-back">
            <ChevronLeft className="w-4 h-4 mr-1" />
            Back
          </Button>
          <h2 className="text-xl font-semibold">Notification Preferences</h2>
        </div>

        <Card style={{ backgroundColor: branding.cardColor }}>
          <CardHeader>
            <CardTitle className="text-lg">Email Notifications</CardTitle>
            <CardDescription>Choose which emails you'd like to receive</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {prefsLoading ? (
              <div className="space-y-6 animate-pulse">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="flex items-center justify-between">
                    <div>
                      <div className="h-4 w-32 bg-muted rounded mb-1" />
                      <div className="h-3 w-48 bg-muted rounded" />
                    </div>
                    <div className="h-6 w-10 bg-muted rounded-full" />
                  </div>
                ))}
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-base">Project Updates</Label>
                    <p className="text-sm text-muted-foreground">
                      Get notified when projects are created, updated, or published
                    </p>
                  </div>
                  <Switch 
                    checked={notificationPrefs?.projectUpdates ?? true}
                    onCheckedChange={(checked) => handleNotificationChange('projectUpdates', checked)}
                    data-testid="switch-project-updates" 
                  />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-base">Question Generation</Label>
                    <p className="text-sm text-muted-foreground">
                      Receive alerts when AI generates new questions for review
                    </p>
                  </div>
                  <Switch 
                    checked={notificationPrefs?.questionGeneration ?? true}
                    onCheckedChange={(checked) => handleNotificationChange('questionGeneration', checked)}
                    data-testid="switch-question-generation" 
                  />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-base">Visitor Activity</Label>
                    <p className="text-sm text-muted-foreground">
                      Weekly summary of visitor queries and engagement
                    </p>
                  </div>
                  <Switch 
                    checked={notificationPrefs?.visitorActivity ?? true}
                    onCheckedChange={(checked) => handleNotificationChange('visitorActivity', checked)}
                    data-testid="switch-visitor-activity" 
                  />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-base">Billing Alerts</Label>
                    <p className="text-sm text-muted-foreground">
                      Usage warnings and invoice notifications
                    </p>
                  </div>
                  <Switch 
                    checked={notificationPrefs?.billingAlerts ?? false}
                    onCheckedChange={(checked) => handleNotificationChange('billingAlerts', checked)}
                    data-testid="switch-billing-alerts" 
                  />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-base">Marketing & Updates</Label>
                    <p className="text-sm text-muted-foreground">
                      Product updates, tips, and feature announcements
                    </p>
                  </div>
                  <Switch 
                    checked={notificationPrefs?.marketing ?? false}
                    onCheckedChange={(checked) => handleNotificationChange('marketing', checked)}
                    data-testid="switch-marketing" 
                  />
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  if (accountSection === "billing") {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4 mb-4">
          <Button variant="ghost" size="sm" onClick={() => setAccountSection("overview")} data-testid="button-back">
            <ChevronLeft className="w-4 h-4 mr-1" />
            Back
          </Button>
          <h2 className="text-xl font-semibold">Billing & Subscription</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card style={{ backgroundColor: branding.cardColor }} data-testid="stat-ai-queries">
            <CardHeader className="pb-2">
              <CardDescription>AI Queries This Month</CardDescription>
              <CardTitle className="text-2xl">{usageData?.summary?.aiQueries ?? statsData?.totalQueries ?? 0}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-xs text-muted-foreground flex items-center gap-1">
                <TrendingUp className="w-3 h-3" />
                Usage metered
              </div>
            </CardContent>
          </Card>

          <Card style={{ backgroundColor: branding.cardColor }} data-testid="stat-documents">
            <CardHeader className="pb-2">
              <CardDescription>Document Pages</CardDescription>
              <CardTitle className="text-2xl">{usageData?.summary?.documentPages ?? 0}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-xs text-muted-foreground flex items-center gap-1">
                <FileText className="w-3 h-3" />
                Processed pages
              </div>
            </CardContent>
          </Card>

          <Card style={{ backgroundColor: branding.cardColor }} data-testid="stat-video">
            <CardHeader className="pb-2">
              <CardDescription>Video Minutes</CardDescription>
              <CardTitle className="text-2xl">{usageData?.summary?.videoMinutes ?? 0}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-xs text-muted-foreground flex items-center gap-1">
                <Activity className="w-3 h-3" />
                Generated content
              </div>
            </CardContent>
          </Card>

          <Card style={{ backgroundColor: branding.cardColor }} data-testid="stat-storage">
            <CardHeader className="pb-2">
              <CardDescription>Storage Used</CardDescription>
              <CardTitle className="text-2xl">
                {usageData?.summary?.storageBytes ? `${(usageData.summary.storageBytes / (1024 * 1024)).toFixed(1)} MB` : '0 MB'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-xs text-muted-foreground flex items-center gap-1">
                <Database className="w-3 h-3" />
                File storage
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card style={{ backgroundColor: branding.cardColor }}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="w-5 h-5" />
                Subscription
              </CardTitle>
              <CardDescription>Manage your subscription plan</CardDescription>
            </CardHeader>
            <CardContent>
              {subscriptionLoading ? (
                <div className="space-y-4 animate-pulse">
                  <div className="flex items-center justify-between py-2 border-b">
                    <div className="h-4 w-12 bg-muted rounded" />
                    <div className="h-4 w-20 bg-muted rounded" />
                  </div>
                  <div className="flex items-center justify-between py-2 border-b">
                    <div className="h-4 w-12 bg-muted rounded" />
                    <div className="h-5 w-16 bg-muted rounded" />
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <div className="h-4 w-20 bg-muted rounded" />
                    <div className="h-4 w-24 bg-muted rounded" />
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between py-2 border-b">
                    <span className="text-sm text-muted-foreground">Plan</span>
                    <span className="font-medium">{subscriptionData?.plan || "Professional"}</span>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b">
                    <span className="text-sm text-muted-foreground">Status</span>
                    <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                      {subscriptionData?.status || "Active"}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span className="text-sm text-muted-foreground">Next billing</span>
                    <span className="font-medium flex items-center gap-1">
                      <Calendar className="w-4 h-4" />
                      {subscriptionData?.currentPeriodEnd 
                        ? new Date(subscriptionData.currentPeriodEnd).toLocaleDateString() 
                        : "Not set"}
                    </span>
                  </div>
                  <Separator />
                  <Button variant="outline" className="w-full" data-testid="button-manage-subscription">
                    Manage Subscription
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          <Card style={{ backgroundColor: branding.cardColor }}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Receipt className="w-5 h-5" />
                Recent Invoices
              </CardTitle>
              <CardDescription>Your billing history</CardDescription>
            </CardHeader>
            <CardContent>
              {invoicesLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="flex items-center justify-between py-2 border-b animate-pulse">
                      <div>
                        <div className="h-4 w-24 bg-muted rounded" />
                        <div className="h-3 w-20 bg-muted rounded mt-1" />
                      </div>
                      <div className="h-4 w-12 bg-muted rounded" />
                    </div>
                  ))}
                </div>
              ) : invoicesData && invoicesData.length > 0 ? (
                <div className="space-y-3">
                  {invoicesData.slice(0, 5).map((invoice, index) => (
                    <div key={invoice.id} className={`flex items-center justify-between py-2 ${index < invoicesData.slice(0, 5).length - 1 ? 'border-b' : ''}`}>
                      <div>
                        <div className="font-medium text-sm">
                          {new Date(invoice.invoiceDate).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                        </div>
                        <div className="text-xs text-muted-foreground">{invoice.description || 'Subscription'}</div>
                      </div>
                      <span className="text-sm font-medium">${(invoice.amount / 100).toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6 text-muted-foreground">
                  <Receipt className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No invoices yet</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return null;
}
