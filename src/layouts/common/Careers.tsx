import { CareersProps } from "@/types/careers.types";
import { SIZE, UITexts } from "@/utils/constants";

export default function Careers({
  data,
}: Readonly<{
  data: CareersProps["data"];
}>) {
  const iframeUrl = data?.actions[0]?.fields?.url;

  return (
    <div className="container-xxl">
      <div className="px-md-3 px-1 mt-4">
        <iframe
          src={iframeUrl || ""}
          title={UITexts.careersIframe}
          width={SIZE.hundredPercent}
          height={SIZE.thirteenHundred}
          allowFullScreen
          loading="lazy"
        />
      </div>
    </div>
  );
}
