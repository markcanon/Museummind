import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CheckCircle, ArrowLeft, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { useBranding } from "@/contexts/BrandingContext";

interface WorkflowStepData {
  step: number;
  label: string;
  path: string;
  description: string;
}

const WORKFLOW_STEPS: WorkflowStepData[] = [
  { step: 1, label: "Create Project", path: "create", description: "Set up project details" },
  { step: 2, label: "Assemble Assets", path: "assemble", description: "Upload content & generate Q&A" },
  { step: 3, label: "Produce Content", path: "produce", description: "Build templates & configure" },
  { step: 4, label: "Publish", path: "publish", description: "Export & distribute" }
];

interface ProjectWorkflowHeaderProps {
  currentStep: number;
  projectId: string;
  projectName?: string;
  showBackButton?: boolean;
  showNextButton?: boolean;
  nextButtonLabel?: string;
  backButtonLabel?: string;
  onBack?: () => void;
  onNext?: () => void;
}

export default function ProjectWorkflowHeader({ 
  currentStep,
  projectId,
  projectName,
  showBackButton = true,
  showNextButton = true,
  nextButtonLabel,
  backButtonLabel,
  onBack,
  onNext,
}: ProjectWorkflowHeaderProps) {
  const [, navigate] = useLocation();
  const { branding } = useBranding();

  const currentStepData = WORKFLOW_STEPS.find(s => s.step === currentStep);
  const prevStep = WORKFLOW_STEPS.find(s => s.step === currentStep - 1);
  const nextStep = WORKFLOW_STEPS.find(s => s.step === currentStep + 1);

  const getStepPath = (step: WorkflowStepData) => {
    if (step.step === 1) {
      return `/projects/create`;
    }
    return `/projects/${projectId}/${step.path}`;
  };

  const handleBack = () => {
    if (onBack) {
      onBack();
      return;
    }
    if (prevStep) {
      navigate(getStepPath(prevStep));
    } else {
      navigate("/");
    }
  };

  const handleNext = () => {
    if (onNext) {
      onNext();
      return;
    }
    if (nextStep) {
      navigate(getStepPath(nextStep));
    }
  };

  const handleStepClick = (step: WorkflowStepData) => {
    if (step.step < currentStep) {
      navigate(getStepPath(step));
    }
  };

  return (
    <Card className="mb-6">
      <div className="p-4">
        {projectName && (
          <div className="mb-4 pb-3 border-b">
            <h2 className="text-lg font-semibold text-foreground" data-testid="text-project-name">
              {projectName}
            </h2>
            <p className="text-sm text-muted-foreground">
              Step {currentStep} of 4: {currentStepData?.label}
            </p>
          </div>
        )}

        <div className="flex items-center justify-between gap-2">
          {WORKFLOW_STEPS.map((step, index) => {
            const isCompleted = step.step < currentStep;
            const isCurrent = step.step === currentStep;
            const isAccessible = step.step <= currentStep;
            const isLast = index === WORKFLOW_STEPS.length - 1;

            return (
              <div key={step.step} className="flex items-center flex-1">
                <button
                  onClick={() => handleStepClick(step)}
                  disabled={!isAccessible || isCurrent}
                  data-testid={`workflow-step-${step.step}`}
                  className={cn(
                    "flex flex-col items-center gap-2 p-3 rounded-lg transition-colors flex-1",
                    isAccessible && !isCurrent && "hover-elevate active-elevate-2 cursor-pointer",
                    isCurrent && "bg-primary/10 border border-primary/20",
                    !isAccessible && "opacity-50 cursor-not-allowed"
                  )}
                >
                  <div className="flex items-center gap-2">
                    <div
                      className={cn(
                        "w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold",
                        isCompleted && "bg-green-500 text-white",
                        isCurrent && !isCompleted && "bg-primary text-primary-foreground",
                        !isCurrent && !isCompleted && "bg-muted text-muted-foreground"
                      )}
                      data-testid={`step-indicator-${step.step}`}
                    >
                      {isCompleted ? (
                        <CheckCircle className="w-5 h-5" />
                      ) : (
                        step.step
                      )}
                    </div>
                    <div className="text-left">
                      <div
                        className={cn(
                          "font-medium text-sm",
                          isCurrent && "text-primary",
                          !isCurrent && "text-foreground"
                        )}
                      >
                        {step.label}
                      </div>
                      <div className="text-xs text-muted-foreground hidden lg:block">
                        {step.description}
                      </div>
                    </div>
                  </div>
                </button>

                {!isLast && (
                  <div
                    className={cn(
                      "h-0.5 w-8 mx-1 flex-shrink-0",
                      isCompleted ? "bg-green-500" : "bg-muted"
                    )}
                    aria-hidden="true"
                  />
                )}
              </div>
            );
          })}
        </div>

        {(showBackButton || showNextButton) && (
          <div className="flex justify-between mt-4 pt-3 border-t">
            {showBackButton && prevStep ? (
              <Button
                variant="outline"
                onClick={handleBack}
                data-testid="button-workflow-back"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                {backButtonLabel || `Back to ${prevStep.label}`}
              </Button>
            ) : showBackButton ? (
              <Button
                variant="outline"
                onClick={() => navigate("/")}
                data-testid="button-workflow-back"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                {backButtonLabel || "Back to Dashboard"}
              </Button>
            ) : (
              <div />
            )}

            {showNextButton && nextStep && (
              <Button
                onClick={handleNext}
                style={{ backgroundColor: branding.buttonColor }}
                data-testid="button-workflow-next"
              >
                {nextButtonLabel || `Next: ${nextStep.label}`}
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}
