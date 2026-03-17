import SubNavbarClient from "@/components/sub-navbar/SubNavbarClient";
import BreadcrumbsServer from "@/components/breadcrumbs/BreadcrumbsServer";
import { getSubNavConfig } from "@/utils/subNavConfig";
import Banner from "@/components/Banner";
import { BannerImage } from "@/types/pageInterface";

export default async function SubNavbar({
  bannerImage,
  bannerLogo,
  bannerTitle,
  bannerOverlayColor,
  showBreadcrumbs = true,
}: Readonly<{
  bannerImage?: BannerImage | null;
  bannerLogo?: BannerImage | null;
  bannerTitle?: string;
  bannerOverlayColor?: string;
  showBreadcrumbs?: boolean;
}>) {
  const subNavConfig = await getSubNavConfig();
  return (
    <>
      <SubNavbarClient subNavConfig={subNavConfig} />
      {bannerImage && (
        <Banner
          bannerImage={bannerImage}
          bannerLogo={bannerLogo}
          bannerTitle={bannerTitle}
          bannerOverlayColor={bannerOverlayColor}
        />
      )}
      {showBreadcrumbs && <BreadcrumbsServer />}
    </>
  );
}
