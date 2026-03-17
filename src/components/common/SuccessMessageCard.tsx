"use client";

import { forwardRef } from "react";
import Image from "next/image";
import { documentToReactComponents } from "@contentful/rich-text-react-renderer";
import { getSafeImageSrc } from "@/utils/commonHelper";
import { SIZE, UITexts } from "@/utils/constants";
import type { Document } from "@contentful/rich-text-types";
import "../../styles/Survey.css";

type SuccessMessageCardProps = {
  title?: string;
  subTitle?: Document;
  iconUrl?: string;
  iconTitle?: string | null;
  onClose: () => void;
};

const SuccessMessageCard = forwardRef<HTMLDivElement, SuccessMessageCardProps>(
  ({ title, subTitle, iconUrl, iconTitle, onClose }, ref) => {
    if (!title && !subTitle) return null;

    return (
      <div
        ref={ref}
        className="bg-success-card shadow-sm p-4 border border-1 rounded mb-4"
        role="alert"
        aria-live="polite"
        aria-atomic="true"
      >
        <div className="d-flex justify-content-between align-items-center mb-1">
          {iconUrl && (
            <Image
              height={SIZE.fourtyTwo}
              width={SIZE.fourtyTwo}
              src={getSafeImageSrc(iconUrl)}
              alt={iconTitle ?? UITexts.successIcon}
            />
          )}
          <button
            type="button"
            className="btn-close"
            onClick={onClose}
            aria-label={UITexts.closeMessage}
          />
        </div>

        <div>
          {title && <h2 className="fw-bold mb-3 text-success">{title}</h2>}
          <div className="success-card-text">
            {subTitle ? documentToReactComponents(subTitle) : null}
          </div>
        </div>
      </div>
    );
  },
);

SuccessMessageCard.displayName = "SuccessMessageCard";

export default SuccessMessageCard;
