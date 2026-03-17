"use client";
import { useState, useEffect, SyntheticEvent } from "react";
import Image from "next/image";
import "@/styles/MemberGetStarted.css";
import { documentToReactComponents } from "@contentful/rich-text-react-renderer";
import InputField from "@/components/InputField";
import { ActionButton, RenderActionButtonProps } from "@/types/providerTools";
import { getSafeImageSrc } from "@/utils/commonHelper";
import {
  clientSecret,
  ENDPOINTS,
  errorTexts,
  ROUTES,
  SIZE,
  UITexts,
} from "@/utils/constants";
import { Block, Inline, INLINES } from "@contentful/rich-text-types";
import { usePathname, useRouter } from "next/navigation";
import { decryptPayload, encryptPayload } from "@/utils/encryptionHelper";
import { SecureDocumentLookupResponse } from "@/types/secureDoc.types";

const renderActionButtonFunction = (
  button: ActionButton,
  disabled: boolean,
  isSubmitting: boolean,
) => {
  return (
    <button
      key={button.slug}
      className={`app-btn app-btn--primary rounded-pill rounded-md-5 px-5 px-md-5 py-3 secure-doc-btn ${
        disabled || isSubmitting ? "disabled" : ""
      }`}
      aria-disabled={disabled || isSubmitting}
      type="submit"
      disabled={disabled || isSubmitting}
    >
      {isSubmitting ? (
        <output
          className="spinner-border spinner-border-sm me-2"
          aria-hidden="true"
        />
      ) : (
        <span className="secure-doc-btn-content">{button.title}</span>
      )}
    </button>
  );
};

const options = {
  renderText: (text: string) => {
    const counts = new Map<string, number>();
    return text
      .split("\n")
      .reduce((children: React.ReactNode[], segment, index) => {
        const currentCount = counts.get(segment) ?? 0;
        counts.set(segment, currentCount + 1);
        const key = `${segment}-${currentCount}`;
        return [...children, index > 0 && <br key={`br-${key}`} />, segment];
      }, []);
  },
  renderNode: {
    // hyperlink for rich text
    [INLINES.HYPERLINK]: (node: Block | Inline, children: React.ReactNode) => {
      const url = node.data.uri;

      return (
        <a
          href={url}
          target="_blank"
          rel={UITexts.noopenerNoreferrer}
          className="richtext-link min-text"
        >
          {children}
        </a>
      );
    },

    // inline entry for icon
    [INLINES.EMBEDDED_ENTRY]: (node: Block | Inline) => {
      const fields = node.data.target.fields;
      const imageUrl = fields?.icon?.fields?.file?.url;

      if (!imageUrl) return null;

      return (
        <span className="align-items-center ms-2 access-icon">
          <Image
            src={getSafeImageSrc(imageUrl)}
            alt={fields?.icon?.fields?.title || ""}
            width={SIZE.twentyFour}
            height={SIZE.twentyFour}
          />
        </span>
      );
    },
  },
};

export default function SecureDoc(data: Readonly<RenderActionButtonProps>) {
  const router = useRouter();
  const pathname = usePathname();
  const s = data.data;
  const primaryImageFields = s.primaryImage?.[0]?.fields;
  const primaryImageUrl = primaryImageFields?.file?.url;

  const hasImage = Boolean(primaryImageUrl);

  const [formValue, setFormValue] = useState("");
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const getResolvedParentRoute = (route: string): string => {
    const normalizedRoute = route.startsWith(`${ROUTES.securedDocumentsBase}`)
      ? route.replace(
          `${ROUTES.securedDocumentsBase}`,
          `${ROUTES.secureDocumentsBase}`,
        )
      : route;

    if (!normalizedRoute.startsWith(`${ROUTES.secureDocumentsBase}`)) {
      return route;
    }

    const persona = pathname.split("/").find(Boolean);

    return persona ? `/${persona}${normalizedRoute}` : normalizedRoute;
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    }, 100);

    return () => clearTimeout(timer);
  }, []);

  const handleSubmit = async (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!formValue || !!formError || isSubmitting) return;

    setIsSubmitting(true);
    setSubmitError("");

    try {
      if (!clientSecret?.trim()) {
        throw new Error(errorTexts.secureDocsClientError);
      }

      const encryptedRequestPayload = await encryptPayload(
        { password: formValue },
        clientSecret,
      );
      const apiResponse = await fetch(ENDPOINTS.secureDocs, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ payload: encryptedRequestPayload }),
      });

      if (apiResponse.status === 400) {
        setSubmitError(UITexts.invalidPassword);
        return;
      }

      if (!apiResponse.ok) {
        throw new Error(
          `Secure document request failed with status ${apiResponse.status}`,
        );
      }

      const encryptedResponse = (await apiResponse.json()) as {
        response?: string;
      };

      if (!encryptedResponse?.response) {
        throw new Error(errorTexts.secureDocResponseError);
      }

      const response =
        await decryptPayload<SecureDocumentLookupResponse | null>(
          encryptedResponse.response,
          clientSecret,
        );

      if (!response?.parentRoute) {
        setSubmitError(UITexts.incorrectPassoword);
        return;
      }

      const { parentRoute } = response;
      const resolvedParentRoute = getResolvedParentRoute(parentRoute);
      router.push(resolvedParentRoute);
    } catch (error) {
      console.error(error);
      setSubmitError(UITexts.somethingWentWrong);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="container-xxl">
      <div className="row align-items-start find-dentist-section px-md-3 px-1  bottom-styles">
        <div
          className={`${hasImage ? "col-md-6 p-60 py-1" : "secure-doc-section"}  `}
        >
          {s.title && (
            <h1 className="text-primary page-heading pt-0">{s.title}</h1>
          )}

          {s.description && (
            <div className="text-body mt-4 bottom-spacing description-text">
              {documentToReactComponents(s.description, options)}
            </div>
          )}
          {submitError && (
            <div className="alert alert-danger" role="alert">
              {submitError}
            </div>
          )}

          <form className="mt-0 w-100 bottom-spacing" onSubmit={handleSubmit}>
            {s.forms && (
              <div className="mt-0 w-100 bottom-spacing">
                <InputField
                  field={s.forms?.[0]?.fields || undefined}
                  value={formValue}
                  onChange={(val, error) => {
                    setFormValue(val);
                    setFormError(error);
                    setSubmitError("");
                  }}
                />
              </div>
            )}

            <div className="text-center text-md-start">
              {s.actions?.map((actionWrapper) =>
                renderActionButtonFunction(
                  actionWrapper.fields,
                  !formValue || !!formError,
                  isSubmitting,
                ),
              )}
            </div>
          </form>
        </div>
        {s.primaryImage?.[0]?.fields?.file?.url && (
          <div className="col-md-6 d-flex justify-content-start justify-content-md-end secure-image">
            <Image
              src={getSafeImageSrc(primaryImageUrl)}
              alt={s.title ?? UITexts.image}
              width={SIZE.fourHundredFifty}
              height={SIZE.fourHundredFifty}
              className="img-fluid rounded-4 secure-doc-image"
            />
          </div>
        )}
      </div>
    </div>
  );
}
