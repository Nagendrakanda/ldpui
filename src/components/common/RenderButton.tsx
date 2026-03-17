import "../../styles/Survey.css";
import { RenderButtonProps } from "@/types/renderActionButton.types";
import { UITexts } from "@/utils/constants";

export default function RenderButton({
  activeStep,
  stepsLength,
  continueButton,
  backButton,
  submitButton,
  handleNext,
  handleBack,
  handleSubmit,
  isCurrentStepValid,
  isAllStepsValid,
}: Readonly<RenderButtonProps>) {
  return (
    <>
      {activeStep === 0 && (
        <div className="d-flex justify-content-start my-4">
          {continueButton && (
            <button
              type="button"
              disabled={!isCurrentStepValid}
              className={`submit-btn px-4 rounded-pill ada-btn ${
                isCurrentStepValid ? "" : "disabled opacity-50"
              }`}
              onClick={handleNext}
            >
              {continueButton.fields.title || UITexts.continue}
            </button>
          )}
        </div>
      )}
      {activeStep > 0 && activeStep < stepsLength - 1 && (
        <div className="d-flex justify-content-between gap-2 my-4">
          {continueButton && (
            <button
              disabled={!isCurrentStepValid}
              type="button"
              className={`submit-btn px-4 rounded-pill ada-btn `}
              onClick={handleNext}
            >
              {continueButton.fields.title ?? UITexts.continue}
            </button>
          )}
          {backButton && (
            <button
              type="button"
              className="btn btn-outlined text-primary border-2 rounded-pill ada-btn"
              onClick={handleBack}
            >
              {backButton.fields.title ?? UITexts.back}
            </button>
          )}
        </div>
      )}
      {activeStep === stepsLength - 1 && (
        <div className="d-flex justify-content-between gap-2 my-4">
          {submitButton && (
            <button
              disabled={!isAllStepsValid}
              type="button"
              className={`submit-btn rounded-pill px-4 ada-btn ${
                isAllStepsValid ? "" : "disabled opacity-50"
              }`}
              onClick={handleSubmit}
            >
              {submitButton.fields.title ?? UITexts.submit}
            </button>
          )}
          {backButton && (
            <button
              type="button"
              className="btn btn-outlined text-primary border-2 rounded-pill ada-btn"
              onClick={handleBack}
            >
              {backButton.fields.title ?? UITexts.back}
            </button>
          )}
        </div>
      )}
    </>
  );
}
