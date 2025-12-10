import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { BrandingProvider } from "@/contexts/BrandingContext";
import AuthGuard from "@/components/AuthGuard";
import PublicLanding from "@/pages/public-landing";
import ProjectsDashboard from "@/pages/projects-dashboard";
import Search from "@/pages/search";
import Admin from "@/pages/admin";
import Analytics from "@/pages/analytics";
import AnalyticsAdmin from "@/pages/analytics-admin";
import Documentation from "@/pages/documentation";
import ProjectWizard from "@/pages/project-wizard";
import ProjectContent from "@/pages/project-content";
import ProjectProgramming from "@/pages/project-programming";
import ProjectBranding from "@/pages/project-branding";
import ProjectSlideshowConfig from "@/pages/project-slideshow-config";
import ProjectDistribute from "@/pages/project-distribute";
import ProjectAnalyticsPage from "@/pages/project-analytics";
import SlideshowPreview from "@/pages/slideshow-preview";
import VoiceProfiles from "@/pages/voice-profiles";
import MuseumAnalytics from "@/pages/museum-analytics";
import ProjectQuestions from "@/pages/project-questions";
import NotFound from "@/pages/not-found";
import PWASlideshow from "@/pages/pwa-slideshow";

function Router() {
  return (
    <Switch>
      {/* Public routes - no authentication required */}
      <Route path="/" component={PublicLanding} />
      <Route path="/app/:projectId" component={PWASlideshow} />
      
      {/* Protected routes - authentication required */}
      <Route path="/projects">
        <AuthGuard>
          <ProjectsDashboard />
        </AuthGuard>
      </Route>
      <Route path="/search">
        <AuthGuard>
          <Search />
        </AuthGuard>
      </Route>
      <Route path="/admin">
        <AuthGuard>
          <Admin />
        </AuthGuard>
      </Route>
      <Route path="/staff/projects">
        <AuthGuard>
          <ProjectsDashboard />
        </AuthGuard>
      </Route>
      <Route path="/staff/projects/create">
        <AuthGuard>
          <ProjectWizard />
        </AuthGuard>
      </Route>
      <Route path="/staff/projects/:projectId/content">
        <AuthGuard>
          <ProjectContent />
        </AuthGuard>
      </Route>
      <Route path="/staff/projects/:projectId/questions">
        <AuthGuard>
          <ProjectQuestions />
        </AuthGuard>
      </Route>
      <Route path="/staff/projects/:projectId/programming">
        <AuthGuard>
          <ProjectProgramming />
        </AuthGuard>
      </Route>
      <Route path="/staff/projects/:projectId/branding">
        <AuthGuard>
          <ProjectBranding />
        </AuthGuard>
      </Route>
      <Route path="/staff/projects/:projectId/configure/slideshow">
        <AuthGuard>
          <ProjectSlideshowConfig />
        </AuthGuard>
      </Route>
      <Route path="/staff/projects/:projectId/slideshow-preview">
        <AuthGuard>
          <SlideshowPreview />
        </AuthGuard>
      </Route>
      <Route path="/staff/projects/:projectId/distribute">
        <AuthGuard>
          <ProjectDistribute />
        </AuthGuard>
      </Route>
      <Route path="/staff/projects/:projectId/analytics">
        {(params) => (
          <AuthGuard>
            <ProjectAnalyticsPage projectId={params.projectId} />
          </AuthGuard>
        )}
      </Route>
      <Route path="/staff/voice-profiles">
        <AuthGuard>
          <VoiceProfiles />
        </AuthGuard>
      </Route>
      <Route path="/admin/museum-analytics">
        <AuthGuard>
          <MuseumAnalytics />
        </AuthGuard>
      </Route>
      <Route path="/analytics">
        <AuthGuard>
          <Analytics />
        </AuthGuard>
      </Route>
      <Route path="/analytics-admin">
        <AuthGuard>
          <AnalyticsAdmin />
        </AuthGuard>
      </Route>
      <Route path="/docs">
        <AuthGuard>
          <Documentation />
        </AuthGuard>
      </Route>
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
