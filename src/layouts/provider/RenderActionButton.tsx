import React, { FC } from "react";
import "@/styles/MemberGetStarted.css";
import { documentToReactComponents } from "@contentful/rich-text-react-renderer";
import Link from "next/link";
import {
  ActionFields,
  RenderActionButtonProps,
} from "@/types/renderActionButton.types";
import { getLinkTarget } from "@/utils/commonHelper";
import { UITexts } from "@/utils/constants";
import "@/styles/RenderActionButton.css";

const renderActionFields = (button: ActionFields) => {
  const referencedUrl = button?.link?.[0]?.fields?.url || button?.url || "#";

  const isInternal = button?.link?.[0]?.fields?.isInternal;
  const target = getLinkTarget(isInternal);
  const rel = isInternal ? undefined : UITexts.noopenerNoreferrer;

  return (
    <Link
      key={button.slug}
      href={referencedUrl}
      className={`app-btn app-btn--primary button-text btn-size text-center py-3 rounded-5 w-50`}
      target={target}
      rel={rel}
    >
      {button.title}
    </Link>
  );
};

const RenderActionButton: FC<RenderActionButtonProps> = ({ data }) => {
  return (
    <div className="container-xxl my-4">
      <div className=" px-md-3">
        <div className="col-12 mb-3  returning-section">
          <div className="card p-4 w-100 bg-secondary border border-none returning-provider-card">
            <div className="row align-items-center ">
              <div className="col-md-8 d-flex flex-column justify-content-center">
                {data?.title && (
                  <p className="customh4 render-title text-primary mb-2">
                    {data.title}
                  </p>
                )}
                {data?.description && (
                  <div className="text-muted text-body rich-text-reset">
                    {documentToReactComponents(data.description)}
                  </div>
                )}
              </div>

              <div className="col-md-4 d-flex align-items-center justify-content-md-end justify-content-center">
                {data?.actions?.map((actionWrapper) =>
                  renderActionFields(actionWrapper.fields),
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
export default RenderActionButton;
