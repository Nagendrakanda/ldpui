import React from "react";
import { documentToReactComponents } from "@contentful/rich-text-react-renderer";
import Link from "next/link";
import "@/styles/DownloadApp.css";
import { DownloadAppProps } from "@/types/types";
import Image from "next/image";
import { getSafeImageSrc, getLinkTargetProps } from "@/utils/commonHelper";
import { SIZE, UITexts } from "@/utils/constants";

const DownloadLayout: React.FC<DownloadAppProps> = ({ data }) => {
  if (!data) return null;

  const desktopImage = getSafeImageSrc(
    data.primaryImage?.[0]?.fields?.file?.url,
  );
  const mobileImage = getSafeImageSrc(
    data?.secondaryImage?.[0]?.fields?.file?.url,
  );

  return (
    <section
      className="container-xxl download-app-17-section py-3 mb-5"
      aria-labelledby={UITexts.downloadAppHeading}
    >
      <div className="px-md-3">
        <div className="download-app-bg rounded-4 overflow-hidden">
          <div
            className="download-bg-image-wrapper d-none d-lg-flex align-items-center"
            style={{ backgroundImage: `url(${desktopImage})` }}
          >
            {/* Gradient overlay */}
            <div className="download-bg-image-gradient"></div>

            {/* Overlay content */}
            <div className="container-xxl">
              <div className="row justify-content-end">
                <div className="col-md-6 download-app-content z-2">
                  <p className=" customh2 fw-semibold mb-3 mt-2 text-primary ">
                    {data?.title}
                  </p>
                  <div className="download-app-17-title bottom-spacing">
                    {data?.subTitle &&
                      documentToReactComponents(data?.subTitle)}
                  </div>
                  <div className="d-flex gap-3">
                    {data.subImages?.map((img, index) => {
                      const imageSrc = getSafeImageSrc(img?.fields?.file?.url);
                      const link =
                        data.actions?.[index]?.fields?.link?.[0]?.fields?.url ??
                        "";

                      if (!imageSrc) return null;
                      return (
                        <Link
                          key={img.fields.file.url}
                          href={link}
                          {...getLinkTargetProps(false)}
                        >
                          <Image
                            src={imageSrc}
                            alt={
                              index === 0
                                ? UITexts.downloadAppStore
                                : UITexts.downloadGooglePlayStore
                            }
                            width={SIZE.oneHundredAndFourty}
                            height={SIZE.sixty}
                          />
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* MOBILE CONTENT (TEXT + BUTTONS + IMAGE) */}
          <div className="d-block d-lg-none text-start bg-none">
            <p className="customh2 mb-3 mb-md-4 min-text text-primary mt-2">
              {data.title}
            </p>
            <div className="download-app-17-title mb-4">
              {data?.subTitle && documentToReactComponents(data.subTitle)}
            </div>

            {/* MOBILE BUTTONS*/}
            <div className="d-flex gap-3 justify-content-start mb-4 download-app-buttons">
              {data.subImages?.map((img, index) => {
                const imageSrc = getSafeImageSrc(img?.fields?.file?.url);
                const link =
                  data.actions?.[index]?.fields?.link?.[0]?.fields?.url ?? "#";

                if (!imageSrc) return null;

                return (
                  <Link
                    key={img.fields.file.url}
                    href={link}
                    {...getLinkTargetProps(false)}
                    className="download-app-btn"
                    aria-label={`${
                      index === 0
                        ? UITexts.downloadAppStore
                        : UITexts.downloadGooglePlayStore
                    }`}
                  >
                    <Image
                      src={imageSrc}
                      alt={
                        index === 0
                          ? UITexts.downloadAppStore
                          : UITexts.downloadGooglePlayStore
                      }
                      width={SIZE.oneHundredAndFourty}
                      height={SIZE.fifty}
                      className="img-fluid"
                    />
                  </Link>
                );
              })}
            </div>

            {/* MOBILE IMAGE */}
            {mobileImage && (
              <div className="mobile-image-member-container rounded-4 overflow-hidden">
                <Image
                  src={mobileImage}
                  alt={UITexts.mobileApp}
                  fill
                  sizes="100vw"
                  className="object-fit-cover"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default DownloadLayout;
