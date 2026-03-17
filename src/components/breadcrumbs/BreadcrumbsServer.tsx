import Breadcrumbs from "@/components/breadcrumbs/Breadcrumbs";
import { getBreadcrumbs } from "@/services/getBreadcrumbs";
import { convertContentfulToBreadcrumbs } from "@/utils/breadcrumbs/breadcrumbCMSHelper";
import { getLocaleFromCookies } from "@/lib/locale";

const BreadcrumbsServer = async () => {
  const locale = await getLocaleFromCookies();

  const entry = await getBreadcrumbs(locale);
  const breadcrumbsData = convertContentfulToBreadcrumbs(entry);

  return <Breadcrumbs breadcrumbsData={breadcrumbsData} />;
};

export default BreadcrumbsServer;
