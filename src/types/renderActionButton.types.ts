/* eslint-disable @typescript-eslint/no-explicit-any */
import { Document } from "@contentful/rich-text-types";

export interface LinkEntry {
  fields: {
    url: string;
    isInternal: boolean;
  };
}

export interface ActionFields {
  title: string;
  slug: string;
  url?: string;
  link?: LinkEntry[];
}

export interface Action {
  fields: ActionFields;
}

export interface RenderActionButtonProps {
  data: {
    title?: string;
    description?: Document;
    actions?: Action[];
  };
}

export interface ButtonConfig {
  fields: {
    title: string;
    // Add other button-specific fields if needed
  };
}

export interface RenderButtonProps {
  activeStep: number;
  stepsLength: number;
  continueButton: any;
  backButton: any;
  submitButton: any;
  handleNext: () => void;
  handleBack: () => void;
  handleSubmit: () => void;
  isCurrentStepValid: boolean;
  isAllStepsValid: boolean;
}
