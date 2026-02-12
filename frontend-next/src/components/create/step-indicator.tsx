import type { StepId } from '@/types';

const steps: { id: StepId; label: string }[] = [
  { id: 'upload', label: 'Upload' },
  { id: 'customize', label: 'Customize' },
  { id: 'generate', label: 'Generate' },
  { id: 'fulfill', label: 'Send' },
];

function StepIndicator({ currentStep }: { currentStep: StepId }) {
  const currentIndex = steps.findIndex((s) => s.id === currentStep);

  return (
    <nav className="mb-8">
      <ol className="flex items-center justify-center gap-2 sm:gap-4">
        {steps.map((step, i) => {
          const isActive = step.id === currentStep;
          const isComplete = i < currentIndex;

          return (
            <li key={step.id} className="flex items-center gap-2 sm:gap-4">
              <div className="flex items-center gap-2">
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-primary text-primary-foreground'
                      : isComplete
                        ? 'bg-primary/20 text-primary'
                        : 'bg-muted text-muted-foreground'
                  }`}
                >
                  {isComplete ? (
                    <svg
                      className="h-4 w-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2.5}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M4.5 12.75l6 6 9-13.5"
                      />
                    </svg>
                  ) : (
                    i + 1
                  )}
                </div>
                <span
                  className={`hidden text-sm font-medium sm:inline ${
                    isActive
                      ? 'text-foreground'
                      : isComplete
                        ? 'text-primary'
                        : 'text-muted-foreground'
                  }`}
                >
                  {step.label}
                </span>
              </div>
              {i < steps.length - 1 && (
                <div
                  className={`h-px w-6 sm:w-12 ${
                    i < currentIndex ? 'bg-primary/40' : 'bg-border'
                  }`}
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export { StepIndicator };
