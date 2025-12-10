import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Upload, Palette, ArrowRight, ArrowLeft } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { brandingSchema } from "@shared/schema";

const projectSchema = z.object({
  type: z.enum([
    "exhibition-artist",
    "exhibition-multi-artist",
    "exhibition-theme",
    "collection-artist",
    "collection-multi-artist",
    "collection-theme",
    "conservation",
    "educational"
  ], { required_error: "Please select a project type" }),
  artistName: z.string().optional(),
  artistNames: z.string().optional(),
  schoolName: z.string().optional(),
  themeName: z.string().optional(),
  name: z.string().min(1, "Title is required").max(200, "Maximum 200 characters"),
  description: z.string().max(1000, "Maximum 1000 characters").optional(),
  owner: z.string().max(100).optional(),
  language: z.enum(["English", "Spanish", "French", "German", "Italian", "Portuguese", "Dutch", "Chinese", "Japanese"]),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
}).superRefine((data, ctx) => {
  if (data.type === "exhibition-artist" || data.type === "collection-artist") {
    if (!data.artistName || data.artistName.trim() === "") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Artist name is required for this project type",
        path: ["artistName"]
      });
    }
  }
  
  if (data.type === "exhibition-multi-artist" || data.type === "collection-multi-artist") {
    if (!data.artistNames || data.artistNames.trim() === "") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "At least two artist names are required",
        path: ["artistNames"]
      });
    } else {
      const names = data.artistNames.split(",").map(n => n.trim()).filter(n => n.length > 0);
      if (names.length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Please enter at least two artist names separated by commas",
          path: ["artistNames"]
        });
      }
    }
  }
  
  if (data.type === "exhibition-theme" || data.type === "collection-theme") {
    if (!data.themeName || data.themeName.trim() === "") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Theme name is required for this project type",
        path: ["themeName"]
      });
    }
  }
});

type ProjectForm = z.infer<typeof projectSchema>;

interface BrandingData {
  logoUrl: string;
  logoPlacement: string;
  slideBackgroundColor: string;
  infoPanelBackgroundColor: string;
  accentColor: string;
  buttonColor: string;
  textColor: string;
}

const projectTypes = [
  { value: "exhibition-artist", label: "Exhibition - Artist" },
  { value: "exhibition-multi-artist", label: "Exhibition - Multi Artist and/or School" },
  { value: "exhibition-theme", label: "Exhibition - Theme" },
  { value: "collection-artist", label: "Collection - Artist" },
  { value: "collection-multi-artist", label: "Collection - Multi Artist and/or School" },
  { value: "collection-theme", label: "Collection - Theme" },
  { value: "conservation", label: "Conservation" },
  { value: "educational", label: "Educational" }
];

const languages = [
  { value: "English", label: "English" },
  { value: "Spanish", label: "Spanish" },
  { value: "French", label: "French" },
  { value: "German", label: "German" },
  { value: "Italian", label: "Italian" },
  { value: "Portuguese", label: "Portuguese" },
  { value: "Dutch", label: "Dutch" },
  { value: "Chinese", label: "Chinese" },
  { value: "Japanese", label: "Japanese" }
];

export default function ProjectWizard() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  
  const [currentStep, setCurrentStep] = useState<1 | 2>(1);
  const [brandingData, setBrandingData] = useState<BrandingData>({
    logoUrl: "",
    logoPlacement: "top-left",
    slideBackgroundColor: "",
    infoPanelBackgroundColor: "",
    accentColor: "",
    buttonColor: "",
    textColor: "",
  });
  const [uploading, setUploading] = useState(false);

  const form = useForm<ProjectForm>({
    resolver: zodResolver(projectSchema),
    defaultValues: {
      name: "",
      description: "",
      language: "English",
      owner: "",
      type: "exhibition-artist",
      startDate: "",
      endDate: "",
      artistName: "",
      artistNames: "",
      schoolName: "",
      themeName: "",
    }
  });

  const watchedType = form.watch("type");

  const createProjectMutation = useMutation({
    mutationFn: async (data: ProjectForm) => {
      const cleanData: any = {
        type: data.type,
        name: data.name,
        language: data.language,
        description: data.description || undefined,
        owner: data.owner || undefined,
        startDate: data.startDate ? new Date(data.startDate).toISOString() : undefined,
        endDate: data.endDate ? new Date(data.endDate).toISOString() : undefined,
        artistName: data.artistName || undefined,
        artistNames: data.artistNames 
          ? data.artistNames.split(",").map(n => n.trim()).filter(n => n.length > 0)
          : undefined,
        schoolName: data.schoolName || undefined,
        themeName: data.themeName || undefined,
      };
      
      const res = await apiRequest("POST", "/api/projects", cleanData);
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Failed to create project");
      }
      return await res.json();
    },
    onSuccess: async (data) => {
      const projectId = data.id;
      
      // Only save branding if user reached Step 2 AND set custom values
      const hasCustomBranding = currentStep === 2 && (
        brandingData.logoUrl !== "" ||
        brandingData.slideBackgroundColor !== "" ||
        brandingData.infoPanelBackgroundColor !== "" ||
        brandingData.accentColor !== "" ||
        brandingData.buttonColor !== "" ||
        brandingData.textColor !== ""
      );
      
      if (hasCustomBranding) {
        try {
          // Build clean payload with only non-empty values
          const brandingPayload: any = {};
          
          // Only include placement if there's a logo
          if (brandingData.logoUrl) {
            brandingPayload.logoUrl = brandingData.logoUrl;
            brandingPayload.logoPlacement = brandingData.logoPlacement;
          }
          
          if (brandingData.slideBackgroundColor) brandingPayload.slideBackgroundColor = brandingData.slideBackgroundColor;
          if (brandingData.infoPanelBackgroundColor) brandingPayload.infoPanelBackgroundColor = brandingData.infoPanelBackgroundColor;
          if (brandingData.accentColor) brandingPayload.accentColor = brandingData.accentColor;
          if (brandingData.buttonColor) brandingPayload.buttonColor = brandingData.buttonColor;
          if (brandingData.textColor) brandingPayload.textColor = brandingData.textColor;
          
          // Validate with shared schema before sending
          const validated = brandingSchema.parse(brandingPayload);
          
          await apiRequest("PATCH", `/api/projects/${projectId}/branding`, validated);
        } catch (error) {
          console.error("Error saving branding:", error);
          toast({
            title: "Branding Error",
            description: "Failed to save branding settings. Project was created successfully.",
            variant: "destructive",
          });
        }
      }
      
      queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
      toast({
        title: "Project Created",
        description: "Your project has been created successfully!",
      });
      navigate(`/projects/${projectId}/content`);
    },
    onError: (error: Error) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to create project",
      });
    },
  });

  const handleBrandingChange = (field: keyof BrandingData, value: string) => {
    setBrandingData(prev => ({ ...prev, [field]: value }));
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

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
        description: "Your logo has been uploaded successfully",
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

  const canProceedToStep2 = () => {
    const values = form.getValues();
    if (!values.type || !values.name) return false;
    
    if (values.type === "exhibition-artist" || values.type === "collection-artist") {
      return !!values.artistName;
    }
    if (values.type === "exhibition-multi-artist" || values.type === "collection-multi-artist") {
      return !!values.artistNames;
    }
    if (values.type === "exhibition-theme" || values.type === "collection-theme") {
      return !!values.themeName;
    }
    
    return true;
  };

  const handleNext = async () => {
    // Trigger validation on all Step 1 fields including conditional ones
    const fieldsToValidate = [
      "type", "name", "description", "owner", "language", "startDate", "endDate",
      "artistName", "artistNames", "schoolName", "themeName"
    ];
    
    const isValid = await form.trigger(fieldsToValidate as any);
    
    // Early return if validation fails
    if (!isValid) {
      toast({
        title: "Validation failed",
        description: "Please fix all errors before proceeding to Step 2",
        variant: "destructive"
      });
      return;
    }
    
    // Also check basic requirements
    if (!canProceedToStep2()) {
      toast({
        title: "Required fields missing",
        description: "Please fill in all required fields before proceeding",
        variant: "destructive"
      });
      return;
    }
    
    setCurrentStep(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBack = () => {
    setCurrentStep(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const onSubmit = (data: ProjectForm) => {
    createProjectMutation.mutate(data);
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-5xl mx-auto p-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Create New Project</h1>
          <p className="text-muted-foreground">
            Set up a new museum exhibition, collection, conservation, or educational project
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>
              {currentStep === 1 ? "Step 1 of 2: Project Basics" : "Step 2 of 2: Branding & Audience"}
            </CardTitle>
            <CardDescription>
              {currentStep === 1 
                ? "Enter the essential information about your project"
                : "Customize the visual appearance of this project (optional)"
              }
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {/* Step 1: Project Basics */}
              {currentStep === 1 && (
                <>
                  {/* Project Type */}
                  <div className="space-y-2">
                    <Label htmlFor="type">
                      Project Type <span className="text-destructive">*</span>
                    </Label>
                    <Select
                      value={form.watch("type")}
                      onValueChange={(value) => form.setValue("type", value as any)}
                    >
                      <SelectTrigger id="type" data-testid="select-project-type">
                        <SelectValue placeholder="Select project type" />
                      </SelectTrigger>
                      <SelectContent>
                        {projectTypes.map((type) => (
                          <SelectItem key={type.value} value={type.value}>
                            {type.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {form.formState.errors.type && (
                      <p className="text-sm text-destructive">
                        {form.formState.errors.type.message}
                      </p>
                    )}
                  </div>

                  {/* Conditional Fields */}
                  {(watchedType === "exhibition-artist" || watchedType === "collection-artist") && (
                    <div className="space-y-2">
                      <Label htmlFor="artistName">
                        Artist Name <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        id="artistName"
                        placeholder="e.g., Vincent van Gogh"
                        data-testid="input-artist-name"
                        {...form.register("artistName")}
                      />
                      {form.formState.errors.artistName && (
                        <p className="text-sm text-destructive">
                          {form.formState.errors.artistName.message}
                        </p>
                      )}
                    </div>
                  )}

                  {(watchedType === "exhibition-multi-artist" || watchedType === "collection-multi-artist") && (
                    <>
                      <div className="space-y-2">
                        <Label htmlFor="artistNames">
                          Artist Names <span className="text-destructive">*</span>
                        </Label>
                        <Input
                          id="artistNames"
                          placeholder="e.g., Artist 1, Artist 2, Artist 3"
                          data-testid="input-artist-names"
                          {...form.register("artistNames")}
                        />
                        <p className="text-xs text-muted-foreground">Separate multiple artists with commas</p>
                        {form.formState.errors.artistNames && (
                          <p className="text-sm text-destructive">
                            {form.formState.errors.artistNames.message}
                          </p>
                        )}
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="schoolName">School Name (optional)</Label>
                        <Input
                          id="schoolName"
                          placeholder="e.g., Hudson River School"
                          data-testid="input-school-name"
                          {...form.register("schoolName")}
                        />
                      </div>
                    </>
                  )}

                  {(watchedType === "exhibition-theme" || watchedType === "collection-theme") && (
                    <div className="space-y-2">
                      <Label htmlFor="themeName">
                        Theme Name <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        id="themeName"
                        placeholder="e.g., American Modernism"
                        data-testid="input-theme-name"
                        {...form.register("themeName")}
                      />
                      {form.formState.errors.themeName && (
                        <p className="text-sm text-destructive">
                          {form.formState.errors.themeName.message}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Title */}
                  <div className="space-y-2">
                    <Label htmlFor="name">
                      Title <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="name"
                      placeholder="e.g., Starry Night: The Life and Art of Vincent van Gogh"
                      data-testid="input-project-name"
                      {...form.register("name")}
                    />
                    {form.formState.errors.name && (
                      <p className="text-sm text-destructive">
                        {form.formState.errors.name.message}
                      </p>
                    )}
                  </div>

                  {/* Description */}
                  <div className="space-y-2">
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      placeholder="Briefly describe this project..."
                      data-testid="input-description"
                      {...form.register("description")}
                      rows={3}
                    />
                    {form.formState.errors.description && (
                      <p className="text-sm text-destructive">
                        {form.formState.errors.description.message}
                      </p>
                    )}
                  </div>

                  {/* Owner */}
                  <div className="space-y-2">
                    <Label htmlFor="owner">Project Owner</Label>
                    <Input
                      id="owner"
                      placeholder="e.g., Dr. Jane Smith, Lead Curator"
                      data-testid="input-owner"
                      {...form.register("owner")}
                    />
                    {form.formState.errors.owner && (
                      <p className="text-sm text-destructive">
                        {form.formState.errors.owner.message}
                      </p>
                    )}
                  </div>

                  {/* Language */}
                  <div className="space-y-2">
                    <Label htmlFor="language">
                      Language <span className="text-destructive">*</span>
                    </Label>
                    <Select
                      value={form.watch("language")}
                      onValueChange={(value) => form.setValue("language", value as any)}
                    >
                      <SelectTrigger id="language" data-testid="select-language">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {languages.map((lang) => (
                          <SelectItem key={lang.value} value={lang.value}>
                            {lang.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {form.formState.errors.language && (
                      <p className="text-sm text-destructive">
                        {form.formState.errors.language.message}
                      </p>
                    )}
                  </div>

                  {/* Dates */}
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="startDate">Start Date</Label>
                      <Input
                        id="startDate"
                        type="date"
                        data-testid="input-start-date"
                        {...form.register("startDate")}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="endDate">End Date</Label>
                      <Input
                        id="endDate"
                        type="date"
                        data-testid="input-end-date"
                        {...form.register("endDate")}
                      />
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-3 pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => navigate("/projects")}
                      className="flex-1"
                      data-testid="button-cancel"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      onClick={handleNext}
                      className="flex-1"
                      data-testid="button-next-step"
                    >
                      Next: Branding
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </div>
                </>
              )}

              {/* Step 2: Branding & Audience */}
              {currentStep === 2 && (
                <>
                  <div className="space-y-4">
                    {/* Logo Upload */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                          <Upload className="w-4 h-4" />
                          Project Logo
                        </CardTitle>
                        <CardDescription>
                          Upload a logo for this project (optional)
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleLogoUpload}
                            className="hidden"
                            id="project-logo-upload"
                            disabled={uploading}
                            data-testid="input-project-logo-upload"
                          />
                          <Button
                            type="button"
                            onClick={() => document.getElementById('project-logo-upload')?.click()}
                            variant="outline"
                            disabled={uploading}
                            className="w-full"
                            data-testid="button-upload-project-logo"
                          >
                            {uploading ? (
                              <>
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                Uploading...
                              </>
                            ) : (
                              <>
                                <Upload className="w-4 h-4 mr-2" />
                                {brandingData.logoUrl ? "Change Logo" : "Upload Logo"}
                              </>
                            )}
                          </Button>
                        </div>
                        {brandingData.logoUrl && (
                          <div className="flex items-center gap-2 p-3 bg-muted rounded-md">
                            <div className="flex-1">
                              <p className="text-sm font-medium">Logo uploaded</p>
                              <p className="text-xs text-muted-foreground">{brandingData.logoUrl.split('/').pop()}</p>
                            </div>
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

                    {/* Color Pickers */}
                    {[
                      { key: "slideBackgroundColor", label: "Slide Background Color", description: "Background color behind the slide image", placeholder: "#f8f9fa" },
                      { key: "infoPanelBackgroundColor", label: "Info Panel Background", description: "Background color for description/answer panel", placeholder: "#ffffff" },
                      { key: "accentColor", label: "Accent Color", description: "Color for borders, highlights, and accents", placeholder: "#000000" },
                      { key: "buttonColor", label: "Button Color", description: "Color for interactive buttons (zoom, navigation)", placeholder: "#000000" },
                      { key: "textColor", label: "Text Color", description: "Color for descriptions and answers", placeholder: "#1a202c" },
                    ].map(({ key, label, description, placeholder }) => (
                      <Card key={key}>
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2 text-base">
                            <Palette className="w-4 h-4" />
                            {label}
                          </CardTitle>
                          <CardDescription>{description}</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="flex gap-2">
                            <input
                              type="color"
                              value={brandingData[key as keyof BrandingData] || "#000000"}
                              onChange={(e) => handleBrandingChange(key as keyof BrandingData, e.target.value)}
                              className="w-16 h-10 rounded border cursor-pointer"
                              data-testid={`input-${key}-picker`}
                            />
                            <Input
                              value={brandingData[key as keyof BrandingData]}
                              onChange={(e) => handleBrandingChange(key as keyof BrandingData, e.target.value)}
                              placeholder={placeholder}
                              className="flex-1"
                              data-testid={`input-${key}-hex`}
                            />
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>

                  {/* Actions */}
                  <div className="flex gap-3 pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleBack}
                      className="flex-1"
                      data-testid="button-back"
                    >
                      <ArrowLeft className="w-4 h-4 mr-2" />
                      Back
                    </Button>
                    <Button
                      type="submit"
                      disabled={createProjectMutation.isPending}
                      className="flex-1"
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
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
