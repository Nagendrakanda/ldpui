import { getHeader } from "@/services/getHeader";
// cookies are accessed via getLocaleFromCookies helper
import NavbarClient from "./NavbarClient";
import { getSubNavConfig } from "@/utils/subNavConfig";
import { NavbarData, MobileNavConfig } from "@/types/navbar.types";
	import { getLocaleFromCookies } from "@/lib/locale";

const NavbarServer = async () => {
	const locale = await getLocaleFromCookies();

	const desktopNavDataRaw = await getHeader(locale);
	const MobileNavDataRaw = await getSubNavConfig(locale);

	const desktopNavData = desktopNavDataRaw as unknown as NavbarData;
	const MobileNavData = MobileNavDataRaw as unknown as MobileNavConfig;

	if (!desktopNavData.fields) {
		return null;
	}

	if (!MobileNavData) {
		return null;
	}

	const data = { desktopNavData, MobileNavData };

	return (
		<header>
			<NavbarClient navData={data} locale={locale} />
		</header>
	);
};

export default NavbarServer;
