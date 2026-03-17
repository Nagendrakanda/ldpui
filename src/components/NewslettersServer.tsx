import NewsSectionLayout from "@/layouts/common/NewsSectionLayout";
import { getNewsLetters } from "@/services/getNews";
import { NewsSectionLayoutProps } from "@/types/newsSectionLayout.types";
import { getLocaleFromCookies } from "@/lib/locale";
import { logApiError } from "@/services/formSubmit.service";

const NewslettersServer = async (props: NewsSectionLayoutProps) => {
  let locale: string | undefined;
  let newsEntries: NewsSectionLayoutProps["newsEntries"] = [];

  try {
    locale = await getLocaleFromCookies();

    const entries = await getNewsLetters(locale);
    newsEntries = entries.map((entry) => ({
      ...entry,
      fields: {
        ...entry.fields,
        slug: String(
          typeof entry.fields.slug === "string"
            ? entry.fields.slug
            : entry.sys.id,
        ),
      },
    }));
  } catch (error) {
    void logApiError(error, "NewslettersServer", { locale });
  }

  return <NewsSectionLayout {...props} newsEntries={newsEntries} />;
};

export default NewslettersServer;
