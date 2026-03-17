import "../styles/Banner.css";
import { BannerProps } from "@/types/banner.types";
import {
  BANNER_HEX_COLOR_PATTERN,
  DEFAULT_BANNER_OVERLAY,
  LIGHT_GREEN_BANNER_OVERLAY,
  NONE_BANNER_OVERLAY,
  UITexts,
} from "@/utils/constants";
import { getSafeImageSrc } from "@/utils/commonHelper";
import Image from "next/image";

function extractHexColor(value?: string): string | null {
  if (!value) return null;
  const match = BANNER_HEX_COLOR_PATTERN.exec(value.trim());
  return match ? `#${match[1].toUpperCase()}` : null;
}

function hexToRgb(hexColor: string): [number, number, number] | null {
  const normalized = hexColor.replace("#", "");
  if (!/^[A-Fa-f0-9]{6}$/.test(normalized)) return null;

  return [
    Number.parseInt(normalized.slice(0, 2), 16),
    Number.parseInt(normalized.slice(2, 4), 16),
    Number.parseInt(normalized.slice(4, 6), 16),
  ];
}

function getOverlayConfig(bannerOverlayColor?: string): {
  gradient?: string;
  mobileBg: string;
} {
  const normalizedValue = bannerOverlayColor?.trim();

  if (!normalizedValue || normalizedValue === "Default") {
    return DEFAULT_BANNER_OVERLAY;
  }

  if (normalizedValue === "Light Green (#D2E6C1)") {
    return LIGHT_GREEN_BANNER_OVERLAY;
  }

  if (normalizedValue === "None") {
    return NONE_BANNER_OVERLAY;
  }

  const hexColor = extractHexColor(normalizedValue);
  if (!hexColor) {
    return DEFAULT_BANNER_OVERLAY;
  }

  const rgb = hexToRgb(hexColor);
  if (!rgb) {
    return DEFAULT_BANNER_OVERLAY;
  }

  const [r, g, b] = rgb;
  return {
    gradient: `linear-gradient(270deg,rgba(${r}, ${g}, ${b}, 0) 38.82%, rgba(${r}, ${g}, ${b}, 0.5) 43.86%, rgba(${r}, ${g}, ${b}, 0.9) 67.36%, rgba(${r}, ${g}, ${b}, 1) 100.13%)`,
    mobileBg: hexColor,
  };
}

const Banner = ({
  bannerImage,
  bannerLogo,
  bannerTitle,
  bannerOverlayColor,
}: BannerProps) => {
  if (!bannerImage?.fields?.file?.url) return null;

  const { url } = bannerImage.fields.file;
  const imageUrl = getSafeImageSrc(url);
  const title = bannerTitle?.trim() || bannerImage?.fields?.description || "";
  const logoUrl = getSafeImageSrc(bannerLogo?.fields?.file?.url);
  const hasLogo = Boolean(logoUrl);
  const altText = bannerImage?.fields?.title || title || UITexts.banner;
  const logoAltText =
    bannerLogo?.fields?.title ||
    bannerLogo?.fields?.description ||
    title ||
    UITexts.banner;
  const overlayConfig = getOverlayConfig(bannerOverlayColor);

  // Set --banner-image style for test compatibility
  const bannerStyle = {
    "--banner-image": `url('${imageUrl}')`,
  } as React.CSSProperties;

  return (
    <div className="px-0 banner-container">
      <div
        className="banner-wrapper d-none d-md-block position-relative"
        style={bannerStyle}
      >
        <Image
          src={imageUrl}
          alt={altText}
          fill
          priority
          className="object-fit-cover"
        />
        {overlayConfig.gradient && (
          <div
            className="banner-gradient"
            style={{ background: overlayConfig.gradient }}
          />
        )}
        <div className="banner-content container-xxl">
          <div className="row px-md-3 px-1">
            <div className="col-12 col-md-10 col-lg-12">
              {hasLogo ? (
                <Image
                  src={logoUrl}
                  alt={logoAltText}
                  width={320}
                  height={120}
                  className="banner-logo"
                />
              ) : (
                <h1 className="banner-title">{title}</h1>
              )}
            </div>
          </div>
        </div>
      </div>

      {(hasLogo || title) && (
        <div
          className="d-md-none banner-mobile-title-container"
          style={{ backgroundColor: overlayConfig.mobileBg }}
        >
          {hasLogo ? (
            <Image
              src={logoUrl}
              alt={logoAltText}
              width={220}
              height={88}
              className="banner-mobile-logo"
            />
          ) : (
            <h1 className="banner-mobile-title text-center px-3 px-md-0">
              {title}
            </h1>
          )}
        </div>
      )}
    </div>
  );
};

export default Banner;
