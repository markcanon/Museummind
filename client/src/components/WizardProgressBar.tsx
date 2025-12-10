import { cn } from "@/lib/utils";

const POSITIVE_FRICTION_BLUE = "#4a90a4";

interface WizardStep {
  step: number;
  label: string;
}

const WIZARD_STEPS: WizardStep[] = [
  { step: 1, label: "Create Project" },
  { step: 2, label: "Upload & Interview" },
  { step: 3, label: "Content Programming" },
  { step: 4, label: "Configure" },
  { step: 5, label: "Distribute" }
];

interface WizardProgressBarProps {
  currentStep: number;
  className?: string;
}

export default function WizardProgressBar({ currentStep, className }: WizardProgressBarProps) {
  return (
    <div className={cn("w-full px-4", className)} data-testid="wizard-progress-bar">
      {/* Numbered circles row */}
      <div className="flex items-center justify-between relative mb-2">
        {WIZARD_STEPS.map((step) => {
          const isCompleted = step.step < currentStep;
          const isCurrent = step.step === currentStep;
          const isActive = isCompleted || isCurrent;

          return (
            <div 
              key={step.step} 
              className="flex flex-col items-center z-10 flex-1"
              data-testid={`progress-step-${step.step}`}
            >
              {/* Circle */}
              <div
                className={cn(
                  "w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold border-2 transition-colors",
                  isActive 
                    ? "bg-white border-white text-gray-700" 
                    : "bg-transparent border-white/60 text-white/80"
                )}
              >
                {step.step}
              </div>
            </div>
          );
        })}
      </div>

      {/* Progress bar line below circles */}
      <div 
        className="relative w-full border-2 border-white rounded-sm overflow-hidden" 
        style={{ height: '8px' }}
      >
        {/* Background line - gray for incomplete steps */}
        <div 
          className="absolute top-0 left-0 right-0 bottom-0"
          style={{ 
            backgroundColor: '#c0c0c0' 
          }}
        />
        
        {/* Progress line for completed steps - blue */}
        <div 
          className="absolute top-0 left-0 bottom-0"
          style={{ 
            width: `${(currentStep / 5) * 100}%`,
            backgroundColor: POSITIVE_FRICTION_BLUE
          }}
        />
      </div>

      {/* Labels row below progress bar */}
      <div className="flex items-start justify-between mt-2">
        {WIZARD_STEPS.map((step) => {
          const isCompleted = step.step < currentStep;
          const isCurrent = step.step === currentStep;
          const isActive = isCompleted || isCurrent;

          return (
            <div 
              key={step.step} 
              className="flex flex-col items-center flex-1"
            >
              <span 
                className={cn(
                  "text-xs text-center font-medium",
                  isActive ? "text-gray-900" : "text-gray-700"
                )}
              >
                {step.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
