import "@/styles/Stepper.css";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCheck } from "@fortawesome/free-solid-svg-icons";
import { StepperComponentProps } from "@/types/survey.types";

export function Stepper({
  steps,
  currentStep,
  onStepChange,
}: Readonly<StepperComponentProps>) {
  const handleStepClick = (index: number) => {
    if (index <= currentStep && onStepChange) {
      onStepChange(index);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent, index: number) => {
    if ((event.key === "Enter" || event.key === " ") && index <= currentStep) {
      event.preventDefault();
      handleStepClick(index);
    }
  };

  return (
    <nav className="stepper-container" aria-label="Progress steps">
      <ol className="stepper-wrapper">
        {steps.map((step, index) => {
          const isCompleted = index < currentStep;
          const isActive = index === currentStep;
          const isClickable = index <= currentStep;
          const stepTitle = step.title || `Step ${index + 1}`;

          return (
            <li key={`${stepTitle}-${index}`} className="stepper-item">
              <button
                type="button"
                className={`stepper-step-wrapper ${
                  isClickable ? "cursor-pointer" : "cursor-default"
                }`}
                onClick={() => handleStepClick(index)}
                onKeyDown={(e) => handleKeyDown(e, index)}
                tabIndex={isClickable ? 0 : -1}
                aria-current={isActive ? "step" : undefined}
                aria-label={`Step ${index + 1}: ${stepTitle}${
                  isCompleted ? " - Completed" : ""
                }${isActive ? " - Current step" : ""}`}
                aria-disabled={!isClickable}
              >
                <div className="stepper-step">
                  <div
                    className={`stepper-circle ${
                      isCompleted ? "completed" : ""
                    } ${isActive ? "active" : ""}`}
                    aria-hidden="true"
                  >
                    {isCompleted ? (
                      <FontAwesomeIcon icon={faCheck} size="lg" />
                    ) : (
                      <span>{index + 1}</span>
                    )}
                  </div>
                  {index < steps.length - 1 && (
                    <div
                      className={`stepper-line ${
                        isCompleted ? "completed" : ""
                      }`}
                      aria-hidden="true"
                    ></div>
                  )}
                </div>
                <div className="stepper-label">
                  <p className="stepper-label-text text-primary">{stepTitle}</p>
                </div>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
