import { FormSectionFields } from "@/types/dynamicForm.types";
import { FooterAction, FooterData } from "@/types/footerInterface";
import {
  ButtonVariant,
  DesktopBackgroundDynamicStyles,
  FooterEntry,
  IconTheme,
} from "@/types/types";
import { BUTTON_VARIANTS, UITexts } from "./constants";

export type DeviceType = "Desktop" | "Mobile" | "Tablet";
export type SourceChannel = "Web" | "Mobile Application";

export function getColSize(width: string = ""): string {
  switch (width.toLowerCase()) {
    case BUTTON_VARIANTS.fullWidth:
      return "col-12";
    case BUTTON_VARIANTS.halfWidth:
      return "col-lg-6";
    case BUTTON_VARIANTS.thirdWidth:
      return "col-lg-4";
    default:
      return "col-12";
  }
}

export function getTodayDate(): string {
  const today = new Date();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  const year = today.getFullYear();

  return `${month}/${day}/${year}`;
}

export const getDeviceType = (): DeviceType => {
  if (typeof globalThis === "undefined") return "Desktop";
  const nav = typeof navigator === "undefined" ? undefined : navigator;
  if (!nav) return "Desktop";

  const ua = (nav.userAgent || "").toLowerCase();

  const isTablet =
    /\b(ipad|tablet)\b/.test(ua) || (/android/.test(ua) && !/mobile/.test(ua));
  const isMobile =
    !/ipad/.test(ua) &&
    /(iphone|ipod|android.*mobile|blackberry|iemobile|opera mini|mobile)/.test(
      ua,
    );

  if (isTablet) return "Tablet";
  if (isMobile) return "Mobile";
  return "Desktop";
};

export const getSourceChannel = (deviceType?: DeviceType): SourceChannel => {
  const type = deviceType ?? getDeviceType();
  return type === "Mobile" ? "Mobile Application" : "Web";
};

export function toSnakeCase(label: string) {
  let value = label
    .trim()
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, "_");

  while (value.startsWith("_")) value = value.slice(1);
  while (value.endsWith("_")) value = value.slice(0, -1);

  return value;
}

export const isFormValid = (
  formSection: FormSectionFields,
  formData: Record<string, string>,
  formErrors: Record<string, string>,
) => {
  const requiredFields =
    formSection?.forms?.filter((f) => f?.fields?.required) ?? [];

  for (const field of requiredFields) {
    const key = toSnakeCase(
      field?.fields?.label ?? field?.fields?.safeLabel ?? field?.sys?.id ?? "",
    );
    const value = formData[key]?.trim();
    const error = formErrors[key];

    if (!value || error) return false;
  }

  return true;
};

export const getPageSlug = (contentfulSlug: string | string[]): string => {
  if (Array.isArray(contentfulSlug)) {
    const first = contentfulSlug[0];
    const last = contentfulSlug.at(-1);

    if (contentfulSlug.includes(UITexts.secureDocs)) {
      if (contentfulSlug.length === 2 && last === UITexts.secureDocs) {
        return `${first}-${UITexts.secureDocs}`;
      }

      if (contentfulSlug.length > 2) {
        return `${UITexts.secureDocs}-${last}`;
      }
    }

    return contentfulSlug.length === 1 || first === last
      ? first
      : `${first}-${last}`;
  }

  return contentfulSlug;
};

export const formatDate = (date?: string | Date): string => {
  if (!date) return "";

  const parsedDate = typeof date === "string" ? new Date(date) : date;

  if (Number.isNaN(parsedDate.getTime())) return "";

  return parsedDate.toLocaleDateString("en-US", {
    month: "2-digit",
    day: "2-digit",
    year: "numeric",
  });
};
export const today = new Date().toISOString().split("T")[0];

export const getSafeImageSrc = (url?: string): string => {
  if (!url) return "";

  return url.startsWith("//") ? `https:${url}` : url;
};

export const getLinkTargetProps = (isInternal?: boolean) => {
  if (isInternal) {
    return {
      target: "_self",
      rel: undefined,
    };
  }

  return {
    target: "_blank",
    rel: "noopener noreferrer",
  };
};

export const openInNewTabLink = (link?: string) => {
  if (!link) return;
  window.open(link, "_blank", "noopener,noreferrer");
};

export const getLinkTarget = (isInternal?: boolean): "_self" | "_blank" => {
  return isInternal ? "_self" : "_blank";
};

export const getLinkTargetExternal = (
  isExternal?: boolean,
): "_self" | "_blank" => {
  return isExternal ? "_blank" : "_self";
};

// Breakpoint values are based on Bootstrap 5 defaults:
// Added here for consistency with Bootstrap’s responsive grid system.
export const BREAKPOINTS = {
  xs: 0,
  sm: 576,
  md: 768,
  ml: 992,
  lg: 1025,
  xl: 1200,
  xxl: 1400,
} as const;

export const BackgroundClassMap: Record<string, string> = {
  white: "bg-white",
  "light-sky-blue": "bg-secondary",
  "foundation-blue": "bg-primary",
};

export const getHeaderTextClass = (color?: string): string => {
  switch (color) {
    case "foundation-blue":
      return "text-primary";
    case "white":
      return "text-white";
    default:
      return "text-body";
  }
};

export const getIconSize = (
  iconTheme: IconTheme | undefined,
  isMobile: boolean,
) => {
  return {
    width: isMobile ? iconTheme?.mobileWidth : iconTheme?.width,
    height: isMobile ? iconTheme?.mobileHeight : iconTheme?.height,
  };
};

export function mapFooterEntry(entry: FooterEntry): FooterData {
  return {
    fields: {
      footerImg: entry.fields.footerImg,
      footerSectionLinks: entry.fields.footerSectionLinks,
      footerBottomLinks: entry.fields.footerBottomLinks,
      footerSmLink: entry.fields.footerSmLink,
      footerCpSection: entry.fields.footerCpSection,
      actions: entry.fields.actions as FooterAction,
    },
  };
}

export const scrollToTop = () => {
  document.documentElement.scrollTo({ top: 0, behavior: "smooth" });
  document.body.scrollTo({ top: 0, behavior: "smooth" });
};

export const isExternalLink = (link?: string): boolean => {
  if (!link) return false;
  return /^https?:\/\//i.test(link);
};

export const allowedVariants: ButtonVariant[] = [
  "primary",
  "secondary",
  "success",
  "outline",
  "danger",
  "outline-primary",
  "outline-secondary",
  "link",
];

export const getBgImage = (image?: string) =>
  image ? `url(${image})` : "none";

export const isInternalUrl = (url?: string): boolean => {
  if (!url) return false;
  if (url.startsWith("/")) return true;

  if (typeof globalThis === "undefined" || globalThis.location === undefined)
    return false;

  try {
    const parsed = new URL(url, globalThis.location.origin);
    return parsed.origin === globalThis.location.origin;
  } catch {
    return false;
  }
};

export const getPaginationRange = (
  current: number,
  total: number,
): (number | string)[] => {
  const delta = 1; // pages around current
  const range: (number | string)[] = [];
  if (total <= 5) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  range.push(1);
  if (current > delta + 2) {
    range.push("...");
  }
  for (
    let i = Math.max(2, current - delta);
    i <= Math.min(total - 1, current + delta);
    i++
  ) {
    range.push(i);
  }
  if (current < total - (delta + 1)) {
    range.push("...");
  }
  range.push(total);
  return range;
};

export const isPdfUrl = (url?: string | null): boolean => {
  if (!url) return false;
  return url.toLowerCase().endsWith(".pdf");
};

export const generateFieldKey = (label: string): string => {
  return label
    .toLowerCase()
    .trim()
    .replaceAll(/[^a-z0-9]/g, "-");
};

export const getDisplayValue = (
  value: string,
  placeholder?: string,
  disabled?: boolean,
  dependentOnValue?: string,
  filterFn?: (option: string, parentValue: string) => boolean,
) => {
  if (value) {
    if (dependentOnValue && filterFn) {
      const separatorIndex = value.lastIndexOf("-");
      if (separatorIndex < 0) return value.trim();
      return value.slice(0, separatorIndex).trim();
    }
    return value;
  }
  return disabled ? "" : placeholder || "Select an option";
};

export function getDesktopBackgroundStyle(
  isMobile: boolean,
  imageUrl: string,
  imagePosition: string,
  dynamicStyles: DesktopBackgroundDynamicStyles | undefined,
): React.CSSProperties | undefined {
  if (isMobile || !imageUrl) return undefined;

  const baseStyle: React.CSSProperties = {
    backgroundPosition: imagePosition,
    backgroundSize: "contain",
    backgroundRepeat: "no-repeat",
    backgroundAttachment: "scroll",
    minHeight: dynamicStyles?.imageDesktopHeight || "auto",
  };

  if (!dynamicStyles?.gradient) {
    return {
      ...baseStyle,
      backgroundImage: `url('${getSafeImageSrc(imageUrl)}')`,
    };
  }

  return {
    ...baseStyle,
    backgroundImage: `${dynamicStyles.gradient}, url('${getSafeImageSrc(imageUrl)}')`,
  };
}

export function getFirstEntry<T>(
  value: T | T[] | null | undefined,
): T | undefined {
  if (!value) return undefined;
  return Array.isArray(value) ? value[0] : value;
}
