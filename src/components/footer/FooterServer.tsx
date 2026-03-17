import { getLocaleFromCookies } from "@/lib/locale";
import FooterClient from "./FooterClient";
import { FooterData } from "@/types/footerInterface";
import { getFooter } from "@/services/getFooter";

const FooterServer = async () => {
	const locale = await getLocaleFromCookies();

	const footerDataRaw = await getFooter(locale);

	if (!footerDataRaw) {
		return null;
	}

	const footerData = footerDataRaw as unknown as FooterData;

	if (!footerData?.fields) {
		return null;
	}

	const data = { footerData };

	return <FooterClient data={data.footerData} />;
};

export default FooterServer;
