import { useState, useEffect } from "react";
import BrandedLayout from "@/components/BrandedLayout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import AnalyticsTab from "@/components/admin/AnalyticsTab";
import AccountTab from "@/components/admin/AccountTab";
import SystemTab from "@/components/admin/SystemTab";
import { 
  BarChart3, 
  Users, 
  Settings
} from "lucide-react";

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState("analytics");

  useEffect(() => {
    document.title = "Admin Dashboard - MuseumMind V2";
  }, []);

  return (
    <BrandedLayout>
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-foreground mb-2">Admin Dashboard</h1>
          <p className="text-muted-foreground">
            Manage your museum's analytics, account settings, and system configuration
          </p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid grid-cols-3 w-full max-w-lg">
            <TabsTrigger value="analytics" data-testid="tab-analytics">
              <BarChart3 className="w-4 h-4 mr-2" />
              Analytics
            </TabsTrigger>
            <TabsTrigger value="account" data-testid="tab-account">
              <Users className="w-4 h-4 mr-2" />
              Account
            </TabsTrigger>
            <TabsTrigger value="system" data-testid="tab-system">
              <Settings className="w-4 h-4 mr-2" />
              System
            </TabsTrigger>
          </TabsList>

          <TabsContent value="analytics" className="space-y-6">
            <AnalyticsTab />
          </TabsContent>

          <TabsContent value="account" className="space-y-6">
            <AccountTab />
          </TabsContent>

          <TabsContent value="system" className="space-y-6">
            <SystemTab />
          </TabsContent>
        </Tabs>
      </div>
    </BrandedLayout>
  );
}
