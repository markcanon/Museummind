import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { BrandingProvider } from "@/contexts/BrandingContext";
import Login from "@/pages/login";
import Home from "@/pages/home";
import Dashboard from "@/pages/dashboard";
import AdminPage from "@/pages/admin";
import HelpPage from "@/pages/help";
import ProjectCreate from "@/pages/project-create";
import ProjectAssemble from "@/pages/project-assemble";
import ProjectProduce from "@/pages/project-produce";
import ProjectPublish from "@/pages/project-publish";
import SlideshowPreview from "@/pages/slideshow-preview";
import SlideshowEmbed from "@/pages/slideshow-embed";
import MobileApp from "@/pages/mobile-app";
import Collection from "@/pages/collection";
import VoiceProfiles from "@/pages/voice-profiles";
import Billing from "@/pages/billing";
import NotFound from "@/pages/not-found";

function ProjectRedirect({ params }: { params: { id: string } }) {
  return <Redirect to={`/projects/${params.id}/assemble`} />;
}

function Router() {
  return (
    <Switch>
      {/* Authentication */}
      <Route path="/login" component={Login} />
      
      {/* Home - Smart landing that redirects based on project existence */}
      <Route path="/" component={Home} />
      
      {/* Dashboard / Projects */}
      <Route path="/dashboard" component={Dashboard} />
      
      {/* Admin Dashboard */}
      <Route path="/admin" component={AdminPage} />
      
      {/* Help & Support */}
      <Route path="/help" component={HelpPage} />
      
      {/* Project Creation */}
      <Route path="/projects/create" component={ProjectCreate} />
      <Route path="/projects/new" component={ProjectCreate} />
      
      {/* V2 Workflow: 4 Stages */}
      {/* Stage 2: Assemble Assets */}
      <Route path="/projects/:id/assemble" component={ProjectAssemble} />
      
      {/* Stage 3: Produce Content */}
      <Route path="/projects/:id/produce" component={ProjectProduce} />
      
      {/* Stage 4: Publish */}
      <Route path="/projects/:id/publish" component={ProjectPublish} />
      
      {/* Preview */}
      <Route path="/projects/:id/preview" component={SlideshowPreview} />
      
      {/* Alias routes for staff prefix */}
      <Route path="/staff/projects/:id/preview" component={SlideshowPreview} />
      
      {/* Public Embed Routes (no auth required) */}
      <Route path="/embed/slideshow/:projectId/:token" component={SlideshowEmbed} />
      
      {/* Public Mobile App (no auth required) */}
      <Route path="/mobile-app/:token" component={MobileApp} />
      
      {/* Public Collection (no auth required) */}
      <Route path="/collection/:token" component={Collection} />
      
      {/* Voice Profiles */}
      <Route path="/voice-profiles" component={VoiceProfiles} />
      
      {/* Billing & Usage */}
      <Route path="/billing" component={Billing} />
      
      {/* Project base route - redirect to upload */}
      <Route path="/projects/:id">{(params) => <ProjectRedirect params={params} />}</Route>
      
      {/* Fallback to 404 */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrandingProvider>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </BrandingProvider>
    </QueryClientProvider>
  );
}

export default App;
