import Image from "next/image";
import { SIZE, UITexts } from "@/utils/constants";
import { getLinkTarget, getSafeImageSrc } from "@/utils/commonHelper";
import { CommonFormCardProps } from "@/types/CommonPdfCard";
import "@/styles/NewsLetter.css";
import Link from "next/link";

const CommonFormCard: React.FC<CommonFormCardProps> = ({
  url,
  title,
  leftIcon,
  rightIcon,
}) => {
  return (
    <li className="text-decoration-none d-block">
      <Link
        href={url ?? "#"}
        target={getLinkTarget()}
        className="pdf-cards rounded-3 d-flex align-items-center mb-2 form-bgcolor lang-pdf justify-content-between justify-content-md-start"
      >
        <div className="d-flex align-items-center">
          {leftIcon && (
            <Image
              src={getSafeImageSrc(leftIcon)}
              width={SIZE.thirtySix}
              height={SIZE.thirtySix}
              alt={title ?? UITexts.icon}
              className="me-3"
            />
          )}
          <span className="text-primary newsletter-title link-element">
            {title}
          </span>
        </div>

        {rightIcon && (
          <Image
            src={getSafeImageSrc(rightIcon)}
            width={SIZE.twentyTwo}
            height={SIZE.twentyTwo}
            alt={title ?? UITexts.icon}
            className="ms-1"
          />
        )}
      </Link>
    </li>
  );
};

export default CommonFormCard;
