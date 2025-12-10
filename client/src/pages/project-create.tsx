import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import BrandedLayout from "@/components/BrandedLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Loader2, ArrowRight } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import WizardProgressBar from "@/components/WizardProgressBar";

const POSITIVE_FRICTION_BLUE = "#4a90a4";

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

export default function ProjectCreate() {
  const [, navigate] = useLocation();
  const { toast } = useToast();

  useEffect(() => {
    document.title = "Create New Project - MuseumMind V2";
  }, []);

  const form = useForm<ProjectForm>({
    resolver: zodResolver(projectSchema),
    defaultValues: {
      name: "",
      description: "",
      language: "English",
      owner: "",
      type: "exhibition-artist",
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
      queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
      toast({
        title: "Project Created",
        description: "Your project has been created successfully!",
      });
      navigate(`/projects/${data.id}/upload`);
    },
    onError: (error: Error) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to create project",
      });
    },
  });

  const onSubmit = (data: ProjectForm) => {
    createProjectMutation.mutate(data);
  };

  const handleCancel = () => {
    navigate("/dashboard");
  };

  const needsArtistName = watchedType === "exhibition-artist" || watchedType === "collection-artist";
  const needsArtistNames = watchedType === "exhibition-multi-artist" || watchedType === "collection-multi-artist";
  const needsThemeName = watchedType === "exhibition-theme" || watchedType === "collection-theme";

  return (
    <BrandedLayout>
      <div 
        className="min-h-screen -mx-6 -my-6 px-6 py-8"
        style={{ backgroundColor: POSITIVE_FRICTION_BLUE }}
      >
        <div className="max-w-4xl mx-auto">
          {/* Thin 5-stage progress bar */}
          <WizardProgressBar currentStep={1} className="mb-8" />

          <div className="max-w-3xl mx-auto">
            <div className="mb-6">
              <h1 className="text-3xl font-bold text-white" data-testid="heading-create-project">
                Create New Project
              </h1>
              <p className="text-white/80 mt-1">
                Set up a new museum exhibition, collection, or artist project
              </p>
            </div>

            <Card className="bg-gray-200 border-0 shadow-lg">
            <CardContent className="p-8">
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="type" className="text-gray-900">
                      Project Type <span className="text-red-600">*</span>
                    </Label>
                    <Select
                      value={form.watch("type")}
                      onValueChange={(value) => form.setValue("type", value as any)}
                    >
                      <SelectTrigger 
                        id="type" 
                        className="bg-gray-100 border-gray-300"
                        data-testid="select-project-type"
                      >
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
                      <p className="text-sm text-red-600">
                        {form.formState.errors.type.message}
                      </p>
                    )}
                  </div>

                  {needsArtistName && (
                    <div className="space-y-2">
                      <Label htmlFor="artistName" className="text-gray-900">
                        Artist Name <span className="text-red-600">*</span>
                      </Label>
                      <Input
                        id="artistName"
                        placeholder="e.g., William Eggleston"
                        className="bg-gray-100 border-gray-300"
                        data-testid="input-artist-name"
                        {...form.register("artistName")}
                      />
                      {form.formState.errors.artistName && (
                        <p className="text-sm text-red-600">
                          {form.formState.errors.artistName.message}
                        </p>
                      )}
                    </div>
                  )}

                  {needsArtistNames && (
                    <div className="space-y-2">
                      <Label htmlFor="artistNames" className="text-gray-900">
                        Artist Names <span className="text-red-600">*</span>
                      </Label>
                      <Input
                        id="artistNames"
                        placeholder="e.g., Artist 1, Artist 2"
                        className="bg-gray-100 border-gray-300"
                        data-testid="input-artist-names"
                        {...form.register("artistNames")}
                      />
                      {form.formState.errors.artistNames && (
                        <p className="text-sm text-red-600">
                          {form.formState.errors.artistNames.message}
                        </p>
                      )}
                    </div>
                  )}

                  {needsThemeName && (
                    <div className="space-y-2">
                      <Label htmlFor="themeName" className="text-gray-900">
                        Theme Name <span className="text-red-600">*</span>
                      </Label>
                      <Input
                        id="themeName"
                        placeholder="e.g., American Modernism"
                        className="bg-gray-100 border-gray-300"
                        data-testid="input-theme-name"
                        {...form.register("themeName")}
                      />
                      {form.formState.errors.themeName && (
                        <p className="text-sm text-red-600">
                          {form.formState.errors.themeName.message}
                        </p>
                      )}
                    </div>
                  )}

                  {!needsArtistName && !needsArtistNames && !needsThemeName && (
                    <div />
                  )}
                </div>

                {needsArtistNames && (
                  <div className="space-y-2">
                    <Label htmlFor="schoolName" className="text-gray-900">
                      School Name (optional)
                    </Label>
                    <Input
                      id="schoolName"
                      placeholder="e.g., Hudson River School"
                      className="bg-gray-100 border-gray-300"
                      data-testid="input-school-name"
                      {...form.register("schoolName")}
                    />
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="name" className="text-gray-900">
                    Title <span className="text-red-600">*</span>
                  </Label>
                  <Input
                    id="name"
                    placeholder="e.g., Vincent van Gogh: Life and Works"
                    className="bg-gray-100 border-gray-300"
                    data-testid="input-project-name"
                    {...form.register("name")}
                  />
                  {form.formState.errors.name && (
                    <p className="text-sm text-red-600">
                      {form.formState.errors.name.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description" className="text-gray-900">
                    Description
                  </Label>
                  <Textarea
                    id="description"
                    placeholder="Briefly describe this project..."
                    className="bg-gray-100 border-gray-300 min-h-[100px]"
                    data-testid="input-description"
                    {...form.register("description")}
                  />
                  {form.formState.errors.description && (
                    <p className="text-sm text-red-600">
                      {form.formState.errors.description.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="owner" className="text-gray-900">
                    Owner
                  </Label>
                  <Input
                    id="owner"
                    placeholder="e.g., Dr. Jane Smith"
                    className="bg-gray-100 border-gray-300"
                    data-testid="input-owner"
                    {...form.register("owner")}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="language" className="text-gray-900">
                    Language <span className="text-red-600">*</span>
                  </Label>
                  <Select
                    value={form.watch("language")}
                    onValueChange={(value) => form.setValue("language", value as any)}
                  >
                    <SelectTrigger 
                      id="language" 
                      className="bg-gray-100 border-gray-300"
                      data-testid="select-language"
                    >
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
                </div>

                <div className="flex gap-4 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    className="flex-1 bg-white border-gray-300 text-gray-700 hover:bg-gray-100"
                    onClick={handleCancel}
                    data-testid="button-cancel"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    className="flex-1 text-white"
                    style={{ backgroundColor: POSITIVE_FRICTION_BLUE }}
                    disabled={createProjectMutation.isPending}
                    data-testid="button-create-project"
                  >
                    {createProjectMutation.isPending ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Creating...
                      </>
                    ) : (
                      <>
                        Create Project
                        <ArrowRight className="w-4 h-4 ml-2" />
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  </BrandedLayout>
  );
}
