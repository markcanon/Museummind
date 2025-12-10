import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { useBranding } from "@/contexts/BrandingContext";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { 
  Settings, 
  Palette, 
  Database,
  ChevronLeft,
  CheckCircle,
  AlertCircle,
  AlertTriangle,
  Image,
  RefreshCw,
  Zap,
  Upload,
  Loader2
} from "lucide-react";

type SystemSection = "overview" | "branding" | "dataQuality" | "configuration";

export default function SystemTab() {
  const { branding } = useBranding();
  const { toast } = useToast();

  const [systemSection, setSystemSection] = useState<SystemSection>("overview");
  const [brandColor, setBrandColor] = useState("#4a90a4");
  const [secondaryColor, setSecondaryColor] = useState("#ffffff");
  const [buttonColor, setButtonColor] = useState("#4a90a4");
  const [headerColor, setHeaderColor] = useState("#1a1a1a");
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);

  const { data: museumData, isLoading: museumLoading } = useQuery<{
    id: number;
    name: string;
    subdomain: string;
    brandColor: string | null;
    secondaryColor: string | null;
    buttonColor: string | null;
    headerColor: string | null;
    fontFamily: string | null;
    logo: string | null;
    contactEmail: string | null;
    enabledFeatures: Record<string, boolean> | null;
    quotas: Record<string, number> | null;
  }>({
    queryKey: ['/api/museum'],
  });

  const { data: dataQuality, isLoading: dataQualityLoading } = useQuery<{
    documentsProcessing: number;
    documentsFailed: number;
    documentsReady: number;
    questionsTotal: number;
    questionsPendingAnswer: number;
    questionsEmbedded: number;
    questionsFailed: number;
    orphanedModules: number;
    healthScore: number;
  }>({
    queryKey: ['/api/system/data-quality'],
    enabled: systemSection === "dataQuality" || systemSection === "overview",
  });

  const { data: integrationsStatus, isLoading: integrationsLoading } = useQuery<Record<string, {
    connected: boolean;
    name: string;
    description: string;
  }>>({
    queryKey: ['/api/system/integrations-status'],
    enabled: systemSection === "configuration" || systemSection === "overview",
  });

  useEffect(() => {
    if (museumData) {
      if (museumData.brandColor) setBrandColor(museumData.brandColor);
      if (museumData.secondaryColor) setSecondaryColor(museumData.secondaryColor);
      if (museumData.buttonColor) setButtonColor(museumData.buttonColor);
      if (museumData.headerColor) setHeaderColor(museumData.headerColor);
      if (museumData.logo) setLogoPreview(museumData.logo);
    }
  }, [museumData]);

  const updateBrandingMutation = useMutation({
    mutationFn: async (data: { brandColor?: string; secondaryColor?: string; buttonColor?: string; headerColor?: string }) => {
      return apiRequest('PATCH', '/api/museum/branding', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/museum'] });
      toast({ title: "Success", description: "Branding updated successfully" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to update branding", variant: "destructive" });
    }
  });

  const uploadLogoMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('logo', file);
      const response = await fetch('/api/museum/logo', {
        method: 'POST',
        body: formData,
        credentials: 'include'
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to upload logo");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/museum'] });
      setLogoFile(null);
      toast({ title: "Success", description: "Logo uploaded successfully" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to upload logo", variant: "destructive" });
    }
  });

  const handleLogoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setLogoFile(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setLogoPreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card 
          className={`cursor-pointer hover-elevate ${systemSection === "branding" ? "ring-2 ring-primary" : ""}`}
          style={{ backgroundColor: branding.cardColor }}
          onClick={() => setSystemSection("branding")}
          data-testid="card-branding"
        >
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Palette className="w-5 h-5" />
              Branding
            </CardTitle>
            <CardDescription>Wizard interface theming</CardDescription>
          </CardHeader>
        </Card>

        <Card 
          className={`cursor-pointer hover-elevate ${systemSection === "dataQuality" ? "ring-2 ring-primary" : ""}`}
          style={{ backgroundColor: branding.cardColor }}
          onClick={() => setSystemSection("dataQuality")}
          data-testid="card-database"
        >
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Database className="w-5 h-5" />
              Data Quality
              {dataQuality && dataQuality.healthScore < 70 && (
                <AlertTriangle className="w-4 h-4 text-yellow-500 ml-auto" />
              )}
            </CardTitle>
            <CardDescription>
              {dataQuality ? `${dataQuality.healthScore}% healthy` : "Content health checks"}
            </CardDescription>
          </CardHeader>
        </Card>

        <Card 
          className={`cursor-pointer hover-elevate ${systemSection === "configuration" ? "ring-2 ring-primary" : ""}`}
          style={{ backgroundColor: branding.cardColor }}
          onClick={() => setSystemSection("configuration")}
          data-testid="card-config"
        >
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Settings className="w-5 h-5" />
              Configuration
            </CardTitle>
            <CardDescription>System settings & integrations</CardDescription>
          </CardHeader>
        </Card>
      </div>

      {systemSection === "overview" && (
        <Card style={{ backgroundColor: branding.cardColor }}>
          <CardHeader>
            <CardTitle>System Overview</CardTitle>
            <CardDescription>
              Configure Positive Friction branding, monitor content health, and manage integrations
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center mb-4">
                <Settings className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-medium mb-2">Select a Section</h3>
              <p className="text-muted-foreground max-w-sm">
                Click one of the cards above to configure branding, view data quality metrics, or manage system integrations.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {systemSection === "branding" && (
        <Card style={{ backgroundColor: branding.cardColor }}>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setSystemSection("overview")}
                  data-testid="button-back-branding"
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                Branding Settings
              </CardTitle>
              <CardDescription className="ml-10">
                Customize the wizard interface appearance for your museum
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-3">
              <Label className="text-sm font-medium">Museum Logo</Label>
              <div className="flex items-center gap-4">
                <div className="h-20 w-20 rounded-md border flex items-center justify-center bg-muted overflow-hidden">
                  {logoPreview ? (
                    <img src={logoPreview} alt="Logo" className="h-full w-full object-contain" />
                  ) : (
                    <Image className="h-8 w-8 text-muted-foreground" />
                  )}
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="logo-upload" className="cursor-pointer">
                    <div className="flex items-center gap-2 text-sm text-primary hover:underline">
                      <Upload className="w-4 h-4" />
                      {logoPreview ? "Change Logo" : "Upload Logo"}
                    </div>
                  </Label>
                  <input
                    id="logo-upload"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleLogoSelect}
                    data-testid="input-logo-upload"
                  />
                  {logoFile && (
                    <Button
                      size="sm"
                      onClick={() => uploadLogoMutation.mutate(logoFile)}
                      disabled={uploadLogoMutation.isPending}
                      data-testid="button-save-logo"
                    >
                      {uploadLogoMutation.isPending ? (
                        <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Uploading...</>
                      ) : (
                        "Save Logo"
                      )}
                    </Button>
                  )}
                  <span className="text-xs text-muted-foreground">
                    Recommended: 200x200px PNG or SVG
                  </span>
                </div>
              </div>
            </div>

            <Separator />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <Label className="text-sm font-medium">Primary Brand Color</Label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={brandColor}
                    onChange={(e) => setBrandColor(e.target.value)}
                    className="h-10 w-14 rounded-md border cursor-pointer"
                    data-testid="input-brand-color"
                  />
                  <Input
                    value={brandColor}
                    onChange={(e) => setBrandColor(e.target.value)}
                    className="w-28 font-mono text-sm"
                    data-testid="input-brand-color-hex"
                  />
                  <span className="text-xs text-muted-foreground">Wizard header & accents</span>
                </div>
              </div>

              <div className="space-y-3">
                <Label className="text-sm font-medium">Button Color</Label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={buttonColor}
                    onChange={(e) => setButtonColor(e.target.value)}
                    className="h-10 w-14 rounded-md border cursor-pointer"
                    data-testid="input-button-color"
                  />
                  <Input
                    value={buttonColor}
                    onChange={(e) => setButtonColor(e.target.value)}
                    className="w-28 font-mono text-sm"
                    data-testid="input-button-color-hex"
                  />
                  <span className="text-xs text-muted-foreground">Primary buttons</span>
                </div>
              </div>

              <div className="space-y-3">
                <Label className="text-sm font-medium">Secondary Color</Label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={secondaryColor}
                    onChange={(e) => setSecondaryColor(e.target.value)}
                    className="h-10 w-14 rounded-md border cursor-pointer"
                    data-testid="input-secondary-color"
                  />
                  <Input
                    value={secondaryColor}
                    onChange={(e) => setSecondaryColor(e.target.value)}
                    className="w-28 font-mono text-sm"
                    data-testid="input-secondary-color-hex"
                  />
                  <span className="text-xs text-muted-foreground">Backgrounds</span>
                </div>
              </div>

              <div className="space-y-3">
                <Label className="text-sm font-medium">Header Color</Label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={headerColor}
                    onChange={(e) => setHeaderColor(e.target.value)}
                    className="h-10 w-14 rounded-md border cursor-pointer"
                    data-testid="input-header-color"
                  />
                  <Input
                    value={headerColor}
                    onChange={(e) => setHeaderColor(e.target.value)}
                    className="w-28 font-mono text-sm"
                    data-testid="input-header-color-hex"
                  />
                  <span className="text-xs text-muted-foreground">Wizard header bar</span>
                </div>
              </div>
            </div>

            <Separator />

            <div className="space-y-3">
              <Label className="text-sm font-medium">Preview</Label>
              <div 
                className="border rounded-lg overflow-hidden"
                style={{ backgroundColor: secondaryColor }}
              >
                <div 
                  className="h-12 flex items-center px-4 gap-3"
                  style={{ backgroundColor: brandColor }}
                >
                  {logoPreview && (
                    <img src={logoPreview} alt="Logo" className="h-8 w-8 object-contain" />
                  )}
                  <span className="font-medium text-white">{museumData?.name || "Museum Name"}</span>
                </div>
                <div className="p-4 flex items-center gap-4">
                  <button
                    className="px-4 py-2 rounded-md text-sm font-medium text-white"
                    style={{ backgroundColor: buttonColor }}
                  >
                    Primary Button
                  </button>
                  <button
                    className="px-4 py-2 rounded-md text-sm font-medium border"
                    style={{ borderColor: buttonColor, color: buttonColor }}
                  >
                    Secondary Button
                  </button>
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <Button
                onClick={() => updateBrandingMutation.mutate({
                  brandColor,
                  secondaryColor,
                  buttonColor,
                  headerColor
                })}
                disabled={updateBrandingMutation.isPending}
                style={{ backgroundColor: branding.buttonColor }}
                data-testid="button-save-branding"
              >
                {updateBrandingMutation.isPending ? (
                  <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Saving...</>
                ) : (
                  "Save Branding"
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {systemSection === "dataQuality" && (
        <Card style={{ backgroundColor: branding.cardColor }}>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setSystemSection("overview")}
                  data-testid="button-back-quality"
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                Data Quality Dashboard
              </CardTitle>
              <CardDescription className="ml-10">
                Monitor content health and identify issues across your projects
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => queryClient.invalidateQueries({ queryKey: ['/api/system/data-quality'] })}
              data-testid="button-refresh-quality"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </Button>
          </CardHeader>
          <CardContent className="space-y-6">
            {dataQualityLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
              </div>
            ) : dataQuality ? (
              <>
                <div className="p-4 rounded-lg border">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">Overall Health Score</span>
                    <span className="text-2xl font-bold" style={{ 
                      color: dataQuality.healthScore >= 80 ? '#22c55e' : 
                             dataQuality.healthScore >= 50 ? '#eab308' : '#ef4444'
                    }}>
                      {dataQuality.healthScore}%
                    </span>
                  </div>
                  <Progress 
                    value={dataQuality.healthScore} 
                    className="h-2"
                  />
                  <p className="text-xs text-muted-foreground mt-2">
                    Based on processed documents and embedded questions
                  </p>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="p-4 rounded-lg border space-y-1">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-green-500" />
                      <span className="text-sm text-muted-foreground">Documents Ready</span>
                    </div>
                    <p className="text-2xl font-bold">{dataQuality.documentsReady}</p>
                  </div>

                  <div className="p-4 rounded-lg border space-y-1">
                    <div className="flex items-center gap-2">
                      <Loader2 className="w-4 h-4 text-blue-500" />
                      <span className="text-sm text-muted-foreground">Processing</span>
                    </div>
                    <p className="text-2xl font-bold">{dataQuality.documentsProcessing}</p>
                  </div>

                  <div className="p-4 rounded-lg border space-y-1">
                    <div className="flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-red-500" />
                      <span className="text-sm text-muted-foreground">Failed</span>
                    </div>
                    <p className="text-2xl font-bold">{dataQuality.documentsFailed}</p>
                  </div>

                  <div className="p-4 rounded-lg border space-y-1">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-green-500" />
                      <span className="text-sm text-muted-foreground">Q&A Embedded</span>
                    </div>
                    <p className="text-2xl font-bold">{dataQuality.questionsEmbedded}</p>
                  </div>
                </div>

                <div className="p-4 rounded-lg border">
                  <h4 className="text-sm font-medium mb-3">Questions Overview</h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <p className="text-xs text-muted-foreground">Total Generated</p>
                      <p className="text-lg font-semibold">{dataQuality.questionsTotal}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Pending Answer</p>
                      <p className="text-lg font-semibold text-yellow-600">{dataQuality.questionsPendingAnswer}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Embedded</p>
                      <p className="text-lg font-semibold text-green-600">{dataQuality.questionsEmbedded}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Failed</p>
                      <p className="text-lg font-semibold text-red-600">{dataQuality.questionsFailed}</p>
                    </div>
                  </div>
                </div>

                {(dataQuality.documentsFailed > 0 || dataQuality.questionsPendingAnswer > 0) && (
                  <div className="p-4 rounded-lg border border-yellow-200 bg-yellow-50 dark:bg-yellow-900/20 dark:border-yellow-800">
                    <h4 className="text-sm font-medium mb-2 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-yellow-600" />
                      Recommendations
                    </h4>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      {dataQuality.documentsFailed > 0 && (
                        <li>Re-upload {dataQuality.documentsFailed} failed document(s)</li>
                      )}
                      {dataQuality.questionsPendingAnswer > 0 && (
                        <li>Review {dataQuality.questionsPendingAnswer} question(s) pending answers</li>
                      )}
                    </ul>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                No data quality metrics available
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {systemSection === "configuration" && (
        <Card style={{ backgroundColor: branding.cardColor }}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSystemSection("overview")}
                data-testid="button-back-config"
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              System Configuration
            </CardTitle>
            <CardDescription className="ml-10">
              Manage integrations and platform settings
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="p-4 rounded-lg border space-y-3">
              <h4 className="text-sm font-medium">Museum Information</h4>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">Name</p>
                  <p className="font-medium">{museumData?.name || "—"}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Subdomain</p>
                  <p className="font-medium">{museumData?.subdomain || "—"}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Contact Email</p>
                  <p className="font-medium">{museumData?.contactEmail || "—"}</p>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="text-sm font-medium">Integrations Status</h4>
              {integrationsLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                </div>
              ) : integrationsStatus ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {Object.entries(integrationsStatus).map(([key, integration]) => (
                    <div
                      key={key}
                      className="flex items-center justify-between p-3 rounded-lg border"
                    >
                      <div className="flex items-center gap-3">
                        <div className={`h-8 w-8 rounded-full flex items-center justify-center ${
                          integration.connected ? 'bg-green-100 dark:bg-green-900' : 'bg-gray-100 dark:bg-gray-800'
                        }`}>
                          <Zap className={`w-4 h-4 ${
                            integration.connected ? 'text-green-600' : 'text-gray-400'
                          }`} />
                        </div>
                        <div>
                          <p className="text-sm font-medium">{integration.name}</p>
                          <p className="text-xs text-muted-foreground">{integration.description}</p>
                        </div>
                      </div>
                      <Badge variant={integration.connected ? "default" : "secondary"}>
                        {integration.connected ? "Connected" : "Not Configured"}
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6 text-muted-foreground">
                  Unable to load integrations status
                </div>
              )}
            </div>

            {museumData?.quotas && (
              <div className="space-y-3">
                <h4 className="text-sm font-medium">Resource Quotas</h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {Object.entries(museumData.quotas).map(([key, value]) => (
                    <div key={key} className="p-3 rounded-lg border text-center">
                      <p className="text-xs text-muted-foreground capitalize">{key.replace(/_/g, ' ')}</p>
                      <p className="text-lg font-semibold">{value}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
