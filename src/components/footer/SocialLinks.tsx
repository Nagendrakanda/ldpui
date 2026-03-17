"use client";

import Link from "next/link";
import { SocialLinksProps, SocialLinkItem } from "@/types/footerInterface";
import Image from "next/image";
import { getLinkTargetProps, getSafeImageSrc } from "@/utils/commonHelper";
import { SIZE, UITexts } from "@/utils/constants";
import "@/styles/FooterClient.css";
import { useIsMobile } from "@/utils/useIsMobile";

const SocialLinks: React.FC<SocialLinksProps> = ({ socialLinks = [] }) => {
  const isMobile = useIsMobile();
  return (
    <div className="gap-2 gap-md-0 mt-2 social-icons">
      {socialLinks.map((social: SocialLinkItem, idx: number) => {
        const { target = "", rel = "" } = getLinkTargetProps(
          social?.isInternal,
        );

        if (!social?.href) {
          return null;
        }

        return (
          <Link
            key={`${social?.title}-${idx}`}
            href={social?.href}
            className="btn d-flex align-items-center justify-content-center back-to-top-btn icon-wrappper"
            target={target}
            rel={rel}
            aria-label={social?.toolTip || social?.label}
            data-bs-toggle={UITexts.tooltip}
            data-bs-placement={UITexts.bottom}
            data-bs-title={social?.toolTip || social?.label}
            title={social?.toolTip}
          >
            <Image
              src={getSafeImageSrc(social?.icon?.url)}
              alt={social?.title || UITexts.icon}
              className="img-fluid social-icon"
              width={isMobile ? SIZE.thirtySix : SIZE.fortyFour}
              height={isMobile ? SIZE.thirtySix : SIZE.fortyFour}
            />
          </Link>
        );
      })}
    </div>
  );
};
export default SocialLinks;
