import { useState } from "react";
import { useLocation } from "wouter";
import BrandedLayout from "@/components/BrandedLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useBranding } from "@/contexts/BrandingContext";
import { Loader2, Upload, Palette, ArrowLeft, ArrowRight } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useMutation } from "@tanstack/react-query";

interface ProjectData {
  name: string;
  description: string;
  projectType: string;
  owner: string;
  language: string;
  startDate: string;
  endDate: string;
  artistName?: string;
  artistNames?: string;
  schoolName?: string;
  themeName?: string;
}

interface BrandingData {
  logoUrl: string | null;
  logoPlacement: string;
  slideBackgroundColor: string;
  infoPanelBackgroundColor: string;
  accentColor: string;
  buttonColor: string;
  textColor: string;
}

export default function ProjectWizard() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const { branding } = useBranding();
  
  const [currentStep, setCurrentStep] = useState<1 | 2>(1);
  const [projectData, setProjectData] = useState<Partial<ProjectData>>({
    projectType: "exhibition-artist",
    language: "english",
    name: "",
    description: "",
    owner: "",
    startDate: "",
    endDate: "",
    artistName: "",
    artistNames: "",
    schoolName: "",
    themeName: "",
  });
  const [brandingData, setBrandingData] = useState<BrandingData>({
    logoUrl: null,
    logoPlacement: "top-left",
    slideBackgroundColor: "",
    infoPanelBackgroundColor: "",
    accentColor: "",
    buttonColor: "",
    textColor: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [uploading, setUploading] = useState(false);

  const createProjectMutation = useMutation({
    mutationFn: async (data: Partial<ProjectData>) => {
      const res = await apiRequest("POST", "/api/projects", data);
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Failed to create project");
      }
      return await res.json();
    },
    onSuccess: async (data) => {
      const projectId = data.id;
      
      // Only save branding if user has customized at least one setting
      const hasCustomBranding = 
        brandingData.logoUrl !== null ||
        brandingData.logoPlacement !== "top-left" ||
        brandingData.slideBackgroundColor !== "" ||
        brandingData.infoPanelBackgroundColor !== "" ||
        brandingData.accentColor !== "" ||
        brandingData.buttonColor !== "" ||
        brandingData.textColor !== "";
      
      if (hasCustomBranding) {
        try {
          const brandingRes = await apiRequest("POST", `/api/projects/${projectId}/branding`, brandingData);
          if (!brandingRes.ok) {
            console.error("Failed to save branding settings");
          }
        } catch (error) {
          console.error("Error saving branding:", error);
        }
      }
      
      queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
      toast({
        title: "Project Created",
        description: hasCustomBranding 
          ? "Your project and branding have been set up successfully!"
          : "Your project has been created successfully!",
      });
      navigate("/projects");
    },
    onError: (error: Error) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to create project",
      });
    },
  });

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!projectData.name?.trim()) {
      newErrors.name = "Project title is required";
    }
    if (!projectData.projectType) {
      newErrors.projectType = "Project type is required";
    }
    if (!projectData.language) {
      newErrors.language = "Language is required";
    }

    // Dynamic field validation based on project type
    const projectType = projectData.projectType;
    if (projectType === 'exhibition-artist' || projectType === 'collection-artist') {
      if (!projectData.artistName?.trim()) {
        newErrors.artistName = "Artist name is required";
      }
    }
    if (projectType === 'exhibition-multiartist' || projectType === 'collection-multiartist') {
      if (!projectData.artistNames?.trim()) {
        newErrors.artistNames = "Artist names are required";
      } else {
        const artists = projectData.artistNames.split(',').map(a => a.trim()).filter(a => a);
        if (artists.length < 2) {
          newErrors.artistNames = "Please enter at least two artist names separated by commas";
        }
      }
    }
    if (projectType === 'exhibition-theme' || projectType === 'collection-theme') {
      if (!projectData.themeName?.trim()) {
        newErrors.themeName = "Theme name is required";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (field: keyof ProjectData, value: any) => {
    setProjectData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const handleBrandingChange = (field: keyof BrandingData, value: any) => {
    setBrandingData(prev => ({ ...prev, [field]: value }));
  };

  const handleNext = () => {
    if (validate()) {
      setCurrentStep(2);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleBack = () => {
    setCurrentStep(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async () => {
    // Validate Step 1 data again (in case user clicked Back and changed things)
    if (validate()) {
      createProjectMutation.mutate(projectData);
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid File",
        description: "Please upload an image file (PNG, JPG, etc.)",
        variant: "destructive",
      });
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('logo', file);

      const response = await fetch(`/api/branding/upload-logo`, {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });

      if (!response.ok) throw new Error('Upload failed');

      const data = await response.json();
      handleBrandingChange('logoUrl', data.logoUrl);
      
      toast({
        title: "Logo Uploaded",
        description: "Your slideshow logo has been uploaded successfully",
      });
    } catch (error) {
      toast({
        title: "Upload Failed",
        description: "Failed to upload logo. Please try again.",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  return (
    <BrandedLayout>
      <div className="max-w-5xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Create New Project</h1>
          <p className="text-muted-foreground">
            Set up a new museum exhibition, collection, or artist project
          </p>
        </div>

        <Card style={{ backgroundColor: branding.cardColor }}>
          <CardHeader>
            <CardTitle>
              {currentStep === 1 ? "Step 1 of 2: Project Basics" : "Step 2 of 2: Branding & Audience"}
            </CardTitle>
            <CardDescription>
              {currentStep === 1 
                ? "Enter the essential information about your project"
                : "Customize the slideshow appearance for this project"
              }
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Step 1: Project Basics */}
            {currentStep === 1 && (
              <>
                {/* Project Type */}
                <div className="grid grid-cols-12 gap-4">
                  <div className={projectData.projectType && (projectData.projectType.includes('artist') || projectData.projectType.includes('multiartist') || projectData.projectType.includes('theme')) ? "col-span-6" : "col-span-12"}>
                    <Label htmlFor="project-type">Project Type *</Label>
                    <Select
                      value={projectData.projectType}
                      onValueChange={(value) => handleInputChange("projectType", value)}
                    >
                      <SelectTrigger id="project-type" data-testid="select-project-type">
                        <SelectValue placeholder="Select project type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="exhibition-artist">Exhibition - Artist</SelectItem>
                        <SelectItem value="exhibition-multiartist">Exhibition - Multi Artist and/or School</SelectItem>
                        <SelectItem value="exhibition-theme">Exhibition - Theme</SelectItem>
                        <SelectItem value="collection-artist">Collection - Artist</SelectItem>
                        <SelectItem value="collection-multiartist">Collection - Multi Artist and/or School</SelectItem>
                        <SelectItem value="collection-theme">Collection - Theme</SelectItem>
                        <SelectItem value="conservation">Conservation</SelectItem>
                      </SelectContent>
                    </Select>
                    {errors.projectType && (
                      <p className="text-sm text-destructive mt-1">{errors.projectType}</p>
                    )}
                  </div>

                  {/* Dynamic fields based on project type */}
                  {projectData.projectType === 'exhibition-artist' && (
                    <div className="col-span-6">
                      <Label htmlFor="artist-name">Artist Name *</Label>
                      <Input
                        id="artist-name"
                        data-testid="input-artist-name"
                        placeholder="e.g., William Eggleston"
                        value={projectData.artistName || ""}
                        onChange={(e) => handleInputChange("artistName", e.target.value)}
                      />
                      {errors.artistName && (
                        <p className="text-sm text-destructive mt-1">{errors.artistName}</p>
                      )}
                    </div>
                  )}

                  {projectData.projectType === 'collection-artist' && (
                    <div className="col-span-6">
                      <Label htmlFor="artist-name">Artist Name *</Label>
                      <Input
                        id="artist-name"
                        data-testid="input-artist-name"
                        placeholder="e.g., William Eggleston"
                        value={projectData.artistName || ""}
                        onChange={(e) => handleInputChange("artistName", e.target.value)}
                      />
                      {errors.artistName && (
                        <p className="text-sm text-destructive mt-1">{errors.artistName}</p>
                      )}
                    </div>
                  )}

                  {(projectData.projectType === 'exhibition-multiartist' || projectData.projectType === 'collection-multiartist') && (
                    <>
                      <div className="col-span-6">
                        <Label htmlFor="artist-names">Artist Names *</Label>
                        <Input
                          id="artist-names"
                          data-testid="input-artist-names"
                          placeholder="e.g., Artist 1, Artist 2, Artist 3"
                          value={projectData.artistNames || ""}
                          onChange={(e) => handleInputChange("artistNames", e.target.value)}
                        />
                        <p className="text-xs text-muted-foreground mt-1">Separate multiple artists with commas</p>
                        {errors.artistNames && (
                          <p className="text-sm text-destructive mt-1">{errors.artistNames}</p>
                        )}
                      </div>
                    </>
                  )}

                  {(projectData.projectType === 'exhibition-theme' || projectData.projectType === 'collection-theme') && (
                    <div className="col-span-6">
                      <Label htmlFor="theme-name">Theme Name *</Label>
                      <Input
                        id="theme-name"
                        data-testid="input-theme-name"
                        placeholder="e.g., American Modernism"
                        value={projectData.themeName || ""}
                        onChange={(e) => handleInputChange("themeName", e.target.value)}
                      />
                      {errors.themeName && (
                        <p className="text-sm text-destructive mt-1">{errors.themeName}</p>
                      )}
                    </div>
                  )}
                </div>

                {/* School Name for Multi Artist */}
                {(projectData.projectType === 'exhibition-multiartist' || projectData.projectType === 'collection-multiartist') && (
                  <div>
                    <Label htmlFor="school-name">School Name (optional)</Label>
                    <Input
                      id="school-name"
                      data-testid="input-school-name"
                      placeholder="e.g., Hudson River School"
                      value={projectData.schoolName || ""}
                      onChange={(e) => handleInputChange("schoolName", e.target.value)}
                    />
                  </div>
                )}

                {/* Title */}
                <div>
                  <Label htmlFor="project-name">Title *</Label>
                  <Input
                    id="project-name"
                    data-testid="input-project-name"
                    placeholder="e.g., Vincent van Gogh: Life and Works"
                    value={projectData.name || ""}
                    onChange={(e) => handleInputChange("name", e.target.value)}
                  />
                  {errors.name && (
                    <p className="text-sm text-destructive mt-1">{errors.name}</p>
                  )}
                </div>

                {/* Description */}
                <div>
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    data-testid="input-description"
                    placeholder="Briefly describe this project..."
                    value={projectData.description || ""}
                    onChange={(e) => handleInputChange("description", e.target.value)}
                    rows={3}
                  />
                </div>

                {/* Owner */}
                <div>
                  <Label htmlFor="owner">Owner</Label>
                  <Input
                    id="owner"
                    data-testid="input-owner"
                    placeholder="e.g., Dr. Jane Smith"
                    value={projectData.owner || ""}
                    onChange={(e) => handleInputChange("owner", e.target.value)}
                  />
                </div>

                {/* Language */}
                <div>
                  <Label htmlFor="language">Language *</Label>
                  <Select
                    value={projectData.language}
                    onValueChange={(value) => handleInputChange("language", value)}
                  >
                    <SelectTrigger id="language" data-testid="select-language">
                      <SelectValue placeholder="Select language" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="english">English</SelectItem>
                      <SelectItem value="spanish">Spanish</SelectItem>
                      <SelectItem value="french">French</SelectItem>
                      <SelectItem value="german">German</SelectItem>
                      <SelectItem value="italian">Italian</SelectItem>
                      <SelectItem value="chinese">Chinese</SelectItem>
                      <SelectItem value="japanese">Japanese</SelectItem>
                    </SelectContent>
                  </Select>
                  {errors.language && (
                    <p className="text-sm text-destructive mt-1">{errors.language}</p>
                  )}
                </div>

                {/* Actions */}
                <div className="flex gap-3 pt-4">
                  <Button
                    variant="outline"
                    onClick={() => navigate("/projects")}
                    className="flex-1"
                    data-testid="button-cancel"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleNext}
                    className="flex-1"
                    style={{ backgroundColor: branding.buttonColor }}
                    data-testid="button-next-step"
                  >
                    Create Project
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              </>
            )}

            {/* Step 2: Branding & Audience */}
            {currentStep === 2 && (
              <>
                <div className="grid md:grid-cols-2 gap-6">
                  {/* Settings Form */}
                  <div className="space-y-4">
                    {/* Logo Upload */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                          <Upload className="w-4 h-4" />
                          Slideshow Logo
                        </CardTitle>
                        <CardDescription>
                          Upload a logo for this slideshow (optional)
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleLogoUpload}
                            className="hidden"
                            id="slideshow-logo-upload"
                            disabled={uploading}
                            data-testid="input-slideshow-logo-upload"
                          />
                          <Button
                            onClick={() => document.getElementById('slideshow-logo-upload')?.click()}
                            variant="outline"
                            disabled={uploading}
                            className="w-full"
                            data-testid="button-upload-slideshow-logo"
                          >
                            {uploading ? (
                              <>
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                Uploading...
                              </>
                            ) : (
                              <>
                                <Upload className="w-4 h-4 mr-2" />
                                Choose Logo
                              </>
                            )}
                          </Button>
                        </div>
                        {brandingData.logoUrl && (
                          <div className="text-sm text-muted-foreground">
                            Current logo: {brandingData.logoUrl.split('/').pop()}
                          </div>
                        )}
                        
                        <div>
                          <Label htmlFor="logo-placement">Logo Placement</Label>
                          <Select
                            value={brandingData.logoPlacement}
                            onValueChange={(value) => handleBrandingChange("logoPlacement", value)}
                          >
                            <SelectTrigger id="logo-placement" data-testid="select-logo-placement">
                              <SelectValue placeholder="Select placement" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="top-left">Top Left</SelectItem>
                              <SelectItem value="top-center">Top Center</SelectItem>
                              <SelectItem value="top-right">Top Right</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Color Settings */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                          <Palette className="w-4 h-4" />
                          Slide Background Color
                        </CardTitle>
                        <CardDescription>
                          Background color behind the slide image
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="flex gap-2">
                          <input
                            type="color"
                            value={brandingData.slideBackgroundColor}
                            onChange={(e) => handleBrandingChange("slideBackgroundColor", e.target.value)}
                            className="w-16 h-10 rounded border cursor-pointer"
                            data-testid="input-slide-bg-color-picker"
                          />
                          <Input
                            value={brandingData.slideBackgroundColor}
                            onChange={(e) => handleBrandingChange("slideBackgroundColor", e.target.value)}
                            placeholder="#f8f9fa"
                            className="flex-1"
                            data-testid="input-slide-bg-color-hex"
                          />
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                          <Palette className="w-4 h-4" />
                          Info Panel Background
                        </CardTitle>
                        <CardDescription>
                          Background color for description/answer panel
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="flex gap-2">
                          <input
                            type="color"
                            value={brandingData.infoPanelBackgroundColor}
                            onChange={(e) => handleBrandingChange("infoPanelBackgroundColor", e.target.value)}
                            className="w-16 h-10 rounded border cursor-pointer"
                            data-testid="input-info-bg-color-picker"
                          />
                          <Input
                            value={brandingData.infoPanelBackgroundColor}
                            onChange={(e) => handleBrandingChange("infoPanelBackgroundColor", e.target.value)}
                            placeholder="#ffffff"
                            className="flex-1"
                            data-testid="input-info-bg-color-hex"
                          />
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                          <Palette className="w-4 h-4" />
                          Accent Color
                        </CardTitle>
                        <CardDescription>
                          Color for borders, highlights, and accents
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="flex gap-2">
                          <input
                            type="color"
                            value={brandingData.accentColor}
                            onChange={(e) => handleBrandingChange("accentColor", e.target.value)}
                            className="w-16 h-10 rounded border cursor-pointer"
                            data-testid="input-accent-color-picker"
                          />
                          <Input
                            value={brandingData.accentColor}
                            onChange={(e) => handleBrandingChange("accentColor", e.target.value)}
                            placeholder="#000000"
                            className="flex-1"
                            data-testid="input-accent-color-hex"
                          />
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                          <Palette className="w-4 h-4" />
                          Button Color
                        </CardTitle>
                        <CardDescription>
                          Color for interactive buttons (zoom, navigation)
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="flex gap-2">
                          <input
                            type="color"
                            value={brandingData.buttonColor}
                            onChange={(e) => handleBrandingChange("buttonColor", e.target.value)}
                            className="w-16 h-10 rounded border cursor-pointer"
                            data-testid="input-button-color-picker"
                          />
                          <Input
                            value={brandingData.buttonColor}
                            onChange={(e) => handleBrandingChange("buttonColor", e.target.value)}
                            placeholder="#000000"
                            className="flex-1"
                            data-testid="input-button-color-hex"
                          />
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                          <Palette className="w-4 h-4" />
                          Text Color
                        </CardTitle>
                        <CardDescription>
                          Color for descriptions and answers
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="flex gap-2">
                          <input
                            type="color"
                            value={brandingData.textColor}
                            onChange={(e) => handleBrandingChange("textColor", e.target.value)}
                            className="w-16 h-10 rounded border cursor-pointer"
                            data-testid="input-text-color-picker"
                          />
                          <Input
                            value={brandingData.textColor}
                            onChange={(e) => handleBrandingChange("textColor", e.target.value)}
                            placeholder="#000000"
                            className="flex-1"
                            data-testid="input-text-color-hex"
                          />
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Preview */}
                  <div>
                    <Card>
                      <CardHeader>
                        <CardTitle>Preview</CardTitle>
                        <CardDescription>
                          See how your slideshow will look
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div
                          className="rounded-lg p-6 min-h-[500px] flex flex-col gap-4"
                          style={{ backgroundColor: brandingData.slideBackgroundColor }}
                          data-testid="preview-slideshow-background"
                        >
                          {/* Logo Preview */}
                          {brandingData.logoUrl && (
                            <div
                              className={`flex ${
                                brandingData.logoPlacement === 'top-center'
                                  ? 'justify-center'
                                  : brandingData.logoPlacement === 'top-right'
                                  ? 'justify-end'
                                  : 'justify-start'
                              }`}
                              data-testid="preview-logo-container"
                            >
                              <img
                                src={brandingData.logoUrl}
                                alt="Slideshow Logo"
                                className="max-h-16 max-w-full object-contain"
                                data-testid="preview-slideshow-logo"
                              />
                            </div>
                          )}

                          {/* Slide Image Placeholder */}
                          <div className="flex-1 bg-gray-200 rounded flex items-center justify-center text-gray-500">
                            Slide Image
                          </div>

                          {/* Info Panel Preview */}
                          <div
                            className="rounded-lg shadow-md p-4"
                            style={{
                              backgroundColor: brandingData.infoPanelBackgroundColor,
                              borderColor: brandingData.accentColor,
                              borderWidth: '2px',
                              borderStyle: 'solid',
                            }}
                            data-testid="preview-info-panel"
                          >
                            <p style={{ color: brandingData.textColor }} className="text-sm mb-3" data-testid="preview-text-color">
                              This is how your descriptions and answers will appear in the slideshow.
                            </p>
                            <Button
                              size="sm"
                              style={{ backgroundColor: brandingData.buttonColor }}
                              className="text-white"
                              data-testid="preview-button-color"
                            >
                              Sample Button
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-3 pt-4">
                  <Button
                    variant="outline"
                    onClick={handleBack}
                    className="flex-1"
                    data-testid="button-back"
                  >
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Back
                  </Button>
                  <Button
                    onClick={handleSubmit}
                    disabled={createProjectMutation.isPending}
                    className="flex-1"
                    style={{ backgroundColor: branding.buttonColor }}
                    data-testid="button-create-project"
                  >
                    {createProjectMutation.isPending ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Creating...
                      </>
                    ) : (
                      "Create Project"
                    )}
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </BrandedLayout>
  );
}
