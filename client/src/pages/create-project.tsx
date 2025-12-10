import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLocation } from "wouter";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { ArrowLeft, ArrowRight } from "lucide-react";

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
  themeName: z.string().optional(),
  name: z.string().min(1, "Title is required").max(200, "Maximum 200 characters"),
  description: z.string().max(1000, "Maximum 1000 characters").optional(),
  owner: z.string().max(100).optional(),
  language: z.string()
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
  { value: "exhibition-multi-artist", label: "Exhibition - Multiple Artists" },
  { value: "exhibition-theme", label: "Exhibition - Thematic" },
  { value: "collection-artist", label: "Collection - Artist" },
  { value: "collection-multi-artist", label: "Collection - Multiple Artists" },
  { value: "collection-theme", label: "Collection - Thematic" },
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

export default function CreateProject() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [step, setStep] = useState(1);

  const form = useForm<ProjectForm>({
    resolver: zodResolver(projectSchema),
    defaultValues: {
      name: "",
      description: "",
      language: "English",
      owner: ""
    }
  });

  const watchedType = form.watch("type");

  const createMutation = useMutation({
    mutationFn: async (data: ProjectForm) => {
      const response = await apiRequest("POST", "/api/projects", data);
      return response.json();
    },
    onSuccess: (project) => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
      toast({
        title: "Project created successfully",
        description: `${project.name} is ready for content upload`
      });
      setLocation(`/projects/${project.id}/content`);
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to create project",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  const onSubmit = async (data: ProjectForm) => {
    const validationResult = projectSchema.safeParse(data);
    
    if (!validationResult.success) {
      const errors = validationResult.error.errors;
      toast({
        title: "Validation failed",
        description: errors[0]?.message || "Please check all required fields",
        variant: "destructive"
      });
      
      if (errors.some(e => e.path.includes("type") || e.path.includes("artistName") || e.path.includes("artistNames") || e.path.includes("themeName") || e.path.includes("name"))) {
        setStep(1);
      }
      return;
    }
    
    createMutation.mutate(data);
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

  const renderConditionalFields = () => {
    if (!watchedType) return null;

    if (watchedType === "exhibition-artist" || watchedType === "collection-artist") {
      return (
        <div className="grid grid-cols-2 gap-6">
          <div className="space-y-2">
            <Label htmlFor="artistName">
              Artist Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="artistName"
              placeholder="e.g., William Eggleston"
              data-testid="input-artist-name"
              {...form.register("artistName")}
            />
            {form.formState.errors.artistName && (
              <p className="text-sm text-destructive">
                {form.formState.errors.artistName.message}
              </p>
            )}
          </div>
        </div>
      );
    }

    if (watchedType === "exhibition-multi-artist" || watchedType === "collection-multi-artist") {
      return (
        <div className="space-y-2">
          <Label htmlFor="artistNames">
            Artist Names <span className="text-destructive">*</span>
          </Label>
          <Input
            id="artistNames"
            placeholder="Separate multiple artists with commas"
            data-testid="input-artist-names"
            {...form.register("artistNames")}
          />
          {form.formState.errors.artistNames && (
            <p className="text-sm text-destructive">
              {form.formState.errors.artistNames.message}
            </p>
          )}
        </div>
      );
    }

    if (watchedType === "exhibition-theme" || watchedType === "collection-theme") {
      return (
        <div className="space-y-2">
          <Label htmlFor="themeName">
            Theme Name <span className="text-destructive">*</span>
          </Label>
          <Input
            id="themeName"
            placeholder="e.g., Abstract Expressionism"
            data-testid="input-theme-name"
            {...form.register("themeName")}
          />
          {form.formState.errors.themeName && (
            <p className="text-sm text-destructive">
              {form.formState.errors.themeName.message}
            </p>
          )}
        </div>
      );
    }

    return null;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="max-w-4xl mx-auto px-6 py-4">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setLocation("/dashboard")}
              data-testid="button-back"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-2xl font-semibold">Create New Project</h1>
              <p className="text-sm text-muted-foreground mt-1">
                Set up a new museum exhibition, collection, or artist project
              </p>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-6 py-8">
        <Card>
          <CardHeader>
            <CardTitle>
              Step {step} of 2: {step === 1 ? "Project Basics" : "Language & Confirmation"}
            </CardTitle>
            <CardDescription>
              {step === 1 
                ? "Enter the essential information about your project" 
                : "Choose the language and review your project details"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {step === 1 && (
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
                  {renderConditionalFields()}

                  {/* Title */}
                  <div className="space-y-2">
                    <Label htmlFor="name">
                      Title <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="name"
                      placeholder="e.g., Vincent van Gogh: Life and Works"
                      data-testid="input-title"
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
                      rows={4}
                      data-testid="input-description"
                      {...form.register("description")}
                    />
                    {form.formState.errors.description && (
                      <p className="text-sm text-destructive">
                        {form.formState.errors.description.message}
                      </p>
                    )}
                  </div>

                  {/* Owner */}
                  <div className="space-y-2">
                    <Label htmlFor="owner">Owner</Label>
                    <Input
                      id="owner"
                      placeholder="e.g., Dr. Jane Smith"
                      data-testid="input-owner"
                      {...form.register("owner")}
                    />
                    {form.formState.errors.owner && (
                      <p className="text-sm text-destructive">
                        {form.formState.errors.owner.message}
                      </p>
                    )}
                  </div>

                  {/* Navigation */}
                  <div className="flex justify-end">
                    <Button
                      type="button"
                      onClick={() => {
                        if (canProceedToStep2()) {
                          setStep(2);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        } else {
                          toast({
                            title: "Required fields missing",
                            description: "Please fill in all required fields before proceeding",
                            variant: "destructive"
                          });
                        }
                      }}
                      data-testid="button-next"
                    >
                      Continue
                      <ArrowRight className="h-4 w-4 ml-2" />
                    </Button>
                  </div>
                </>
              )}

              {step === 2 && (
                <>
                  {/* Language */}
                  <div className="space-y-2">
                    <Label htmlFor="language">
                      Language <span className="text-destructive">*</span>
                    </Label>
                    <Select
                      value={form.watch("language")}
                      onValueChange={(value) => form.setValue("language", value)}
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
                  </div>

                  {/* Review Section */}
                  <div className="space-y-4 p-4 bg-muted/50 rounded-lg">
                    <h3 className="font-medium">Review Your Project</h3>
                    <div className="grid gap-3 text-sm">
                      <div>
                        <span className="text-muted-foreground">Type:</span>
                        <p className="font-medium">
                          {projectTypes.find(t => t.value === form.watch("type"))?.label}
                        </p>
                      </div>
                      {form.watch("artistName") && (
                        <div>
                          <span className="text-muted-foreground">Artist:</span>
                          <p className="font-medium">{form.watch("artistName")}</p>
                        </div>
                      )}
                      {form.watch("artistNames") && (
                        <div>
                          <span className="text-muted-foreground">Artists:</span>
                          <p className="font-medium">{form.watch("artistNames")}</p>
                        </div>
                      )}
                      {form.watch("themeName") && (
                        <div>
                          <span className="text-muted-foreground">Theme:</span>
                          <p className="font-medium">{form.watch("themeName")}</p>
                        </div>
                      )}
                      <div>
                        <span className="text-muted-foreground">Title:</span>
                        <p className="font-medium">{form.watch("name")}</p>
                      </div>
                      {form.watch("description") && (
                        <div>
                          <span className="text-muted-foreground">Description:</span>
                          <p className="font-medium">{form.watch("description")}</p>
                        </div>
                      )}
                      {form.watch("owner") && (
                        <div>
                          <span className="text-muted-foreground">Owner:</span>
                          <p className="font-medium">{form.watch("owner")}</p>
                        </div>
                      )}
                      <div>
                        <span className="text-muted-foreground">Language:</span>
                        <p className="font-medium">{form.watch("language")}</p>
                      </div>
                    </div>
                  </div>

                  {/* Navigation */}
                  <div className="flex justify-between">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setStep(1)}
                      data-testid="button-previous"
                    >
                      <ArrowLeft className="h-4 w-4 mr-2" />
                      Back
                    </Button>
                    <Button
                      type="submit"
                      disabled={createMutation.isPending}
                      data-testid="button-create"
                    >
                      {createMutation.isPending ? "Creating..." : "Create Project"}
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
