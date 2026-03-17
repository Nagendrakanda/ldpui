import LatestNewsClient from "@/layouts/home/LatestNews";
import { getNewsLetters } from "@/services/getNews";
import { LatestNewsProps } from "@/types/bannerInterface";
import { getLocaleFromCookies } from "@/lib/locale";

export default async function LatestNewsServer({
  data,
}: Readonly<LatestNewsProps>) {
  const locale = await getLocaleFromCookies();
  const newsLetters = await getNewsLetters(locale);

  return <LatestNewsClient data={data} newsLetters={newsLetters} />;
}
