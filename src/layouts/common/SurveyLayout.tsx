"use client";

import { useState, useEffect, useMemo } from "react";
import type {
  SectionFields,
  FormDataRecord,
  Form,
  SubSection,
  SurveyLayoutProps,
} from "@/types/survey.types";
import { Stepper } from "@/components/common/Stepper";
import ADAInputLayout from "./ADAInputLayout";
import ADARadioLayout from "./ADARadioLayout";
import RenderButton from "@/components/common/RenderButton";
import { UITexts } from "@/utils/constants";

const addFormsToInitialData = (
  forms: Form[] | undefined,
  target: FormDataRecord,
): void => {
  if (!forms) return;

  forms.forEach((form) => {
    target[form.fields.slug] = "";
  });
};

const collectSectionFormData = (
  sectionFields: SectionFields,
  target: FormDataRecord,
): void => {
  addFormsToInitialData(sectionFields.forms, target);

  sectionFields.sections?.forEach((nestedSection: SubSection) => {
    addFormsToInitialData(nestedSection.fields?.forms, target);
  });
};

const collectRequiredFields = (
  sectionFields: SectionFields,
  target: Set<string>,
): void => {
  sectionFields.forms?.forEach((form) => {
    if (form.fields.required) {
      target.add(form.fields.slug);
    }
  });

  sectionFields.sections?.forEach((nestedSection: SubSection) => {
    nestedSection.fields?.forms?.forEach((form) => {
      if (form.fields.required) {
        target.add(form.fields.slug);
      }
    });
  });
};
const isStepValid = (
  stepFields: SectionFields,
  formData: FormDataRecord,
  errors: Record<string, string>,
): boolean => {
  const requiredFields = new Set<string>();
  collectRequiredFields(stepFields, requiredFields);

  // Check for empty required fields
  for (const fieldKey of requiredFields) {
    const value = formData[fieldKey];

    if (
      value === undefined ||
      (typeof value === "string" && value.trim() === "") ||
      (Array.isArray(value) && value.length === 0) ||
      (typeof value === "boolean" && value === false)
    ) {
      return false;
    }
  }

  // Check if there are any validation errors
  for (const fieldKey of requiredFields) {
    if (errors[fieldKey]) {
      return false;
    }
  }

  return true;
};

const areAllStepsValid = (
  steps: SectionFields[],
  formData: FormDataRecord,
  errors: Record<string, string>,
): boolean => {
  return steps.every((step) => isStepValid(step, formData, errors));
};

export default function SurveyLayout({ data }: Readonly<SurveyLayoutProps>) {
  const sections = useMemo(() => data?.sections ?? [], [data?.sections]);
  const steps: SectionFields[] = sections.map((section) => section.fields);

  const [activeStep, setActiveStep] = useState(0);
  const [formData, setFormData] = useState<FormDataRecord>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  const initialFormData = useMemo(() => {
    const initial: FormDataRecord = {};

    sections.forEach((section) => {
      collectSectionFormData(section.fields, initial);
    });

    return initial;
  }, [sections]);

  useEffect(() => {
    setFormData(initialFormData);
  }, [initialFormData]);

  const handleChange = (
    fieldKey: string,
    value: FormDataRecord[string],
  ): void => {
    setFormData((prev) => ({
      ...prev,
      [fieldKey]: value,
    }));
  };

  const handleNext = (): void => {
    setActiveStep((prev) => Math.min(prev + 1, steps.length - 1));
  };

  const handleBack = (): void => {
    setActiveStep((prev) => Math.max(prev - 1, 0));
  };

  const handleSubmit = (): void => {
    alert(UITexts.surveySubmittedSuccessfully);
    setFormData(initialFormData);
    setActiveStep(0);
  };

  const currentStep = steps[activeStep];

  if (!currentStep) {
    return <div className="alert alert-danger">{UITexts.noStepsAvailable}</div>;
  }

  const backButton = data?.actions?.find((action) =>
    action.fields.slug.includes("back"),
  );
  const continueButton = data?.actions?.find((action) =>
    action.fields.slug.includes("continue"),
  );
  const submitButton = data?.actions?.find((action) =>
    action.fields.slug.includes("submit"),
  );

  const isCurrentStepValid = isStepValid(currentStep, formData, errors);
  const isAllStepsValid = areAllStepsValid(steps, formData, errors);

  return (
    <div className="container-xxl">
      <div className="px-md-3 px-1 mb-5 pb-3">
        {steps.length > 1 && (
          <Stepper
            steps={steps}
            currentStep={activeStep}
            onStepChange={setActiveStep}
          />
        )}

        <div className="form-container px-4 mb-4">
          {currentStep.layout === UITexts.sectionLayout25 && (
            <ADAInputLayout
              currentStep={currentStep}
              formData={formData}
              handleChange={handleChange}
              errors={errors}
              setErrors={setErrors}
              renderButton={
                <RenderButton
                  activeStep={activeStep}
                  stepsLength={steps.length}
                  continueButton={continueButton}
                  backButton={backButton}
                  submitButton={submitButton}
                  handleNext={handleNext}
                  handleBack={handleBack}
                  handleSubmit={handleSubmit}
                  isCurrentStepValid={isCurrentStepValid}
                  isAllStepsValid={isAllStepsValid}
                />
              }
            />
          )}

          {currentStep.layout === UITexts.sectionLayout28 && (
            <ADARadioLayout
              currentStep={currentStep}
              formData={formData}
              handleChange={handleChange}
              renderButton={
                <RenderButton
                  activeStep={activeStep}
                  stepsLength={steps.length}
                  continueButton={continueButton}
                  backButton={backButton}
                  submitButton={submitButton}
                  handleNext={handleNext}
                  handleBack={handleBack}
                  handleSubmit={handleSubmit}
                  isCurrentStepValid={isCurrentStepValid}
                  isAllStepsValid={isAllStepsValid}
                />
              }
            />
          )}
          {/* tried to add in constants, but not working  */}
          {!["section-layout-25", UITexts.sectionLayout28].includes(
            currentStep.layout || "",
          ) && (
            <div className="alert alert-warning">
              {UITexts.unknownLayout}: {currentStep.layout}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
