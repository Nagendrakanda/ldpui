"use client";

import React from "react";
import { useRouter } from "next/navigation";
import "../../styles/CommonButton.css";
import { CommonButtonProps } from "@/types/types";
import { isExternalLink, openInNewTabLink } from "@/utils/commonHelper";

const CommonButton: React.FC<CommonButtonProps> = ({
  title,
  link,
  onClick,
  variant = "",
  size = "md",
  width,
  fontSize,
  padding,
  className = "",
  disabled = false,
  ariaLabel,
  openInNewTab,
}) => {
  const router = useRouter();

  const handleClick = () => {
    if (disabled) return;

    if (onClick) return onClick();

    if (link) {
      //checking incoming url is http or https | fall back if forgot to put true or false
      const isExternal = isExternalLink(link);

      if (openInNewTab === true) {
        openInNewTabLink(link);
        return;
      }

      if (openInNewTab === false) {
        if (isExternal) {
          globalThis.location.href = link;
        } else {
          router.push(link);
        }
        return;
      }

      //fall back for forgot true or false
      if (isExternal) {
        openInNewTabLink(link);
      } else {
        router.push(link);
      }
    }
  };

  return (
    //for button
    <button
      type="button"
      onClick={handleClick}
      disabled={disabled}
      aria-label={ariaLabel || title}
      className={`btn btn-${variant} btn-${size} ${className} ${variant === "link" ? "custom-link" : ""}`}
      data-width={width}
      data-font-size={fontSize}
      data-padding={padding}
    >
      {title}
    </button>
  );
};

export default CommonButton;
