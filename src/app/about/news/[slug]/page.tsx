export const dynamic = "force-dynamic";
import NavbarServer from "@/components/navbar/NavbarServer";
import SubNavbarServer from "@/components/sub-navbar/SubNavbarServer";
import FooterServer from "@/components/footer/FooterServer";
import PageNotFound from "@/components/common/PageNotFound";
import Breadcrumbs from "@/components/breadcrumbs/Breadcrumbs";
import "@/styles/NewsSectionLayout.css";
import { getLocaleFromCookies } from "@/lib/locale";
import { getNewsBySlug, getNewsLetters } from "@/services/getNews";
import { getPage } from "@/services/getPage";
import { getBreadcrumbs } from "@/services/getBreadcrumbs";
import { convertContentfulToBreadcrumbs } from "@/utils/breadcrumbs/breadcrumbCMSHelper";
import {
  documentToReactComponents,
  type Options,
} from "@contentful/rich-text-react-renderer";
import { BLOCKS } from "@contentful/rich-text-types";
import { formatDate, getSafeImageSrc } from "@/utils/commonHelper";
import {
  LAYOUT_NAMES,
  METADATA,
  SIZE,
  UITexts,
  contentfulConstants,
} from "@/utils/constants";
import type {
  NewsLetter,
  NewsSectionLayoutProps,
  Action,
} from "@/types/newsSectionLayout.types";
import type { PageData, SectionData } from "@/types/pageInterface";
import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { logApiError } from "@/services/formSubmit.service";

const normalizeSlug = (value?: string) => {
  if (!value) return "";
  const cleaned = decodeURIComponent(String(value)).trim();
  return cleaned.replaceAll(/(^\/+|\/+$)/g, "").toLowerCase();
};

const normalizeNewsEntries = (
  entries: NewsSectionLayoutProps["newsEntries"] = [],
) =>
  entries.map((entry) => ({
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

const getNewsSectionData = (sections?: SectionData[]) => {
  if (!sections) return {};
  const section = sections.find(
    (s) => s.fields?.layout === LAYOUT_NAMES.NEWSLETTER_SERVER,
  );
  return (section?.fields ?? {}) as NewsSectionLayoutProps["data"];
};

type NormalizedNews = NewsLetter & { sys?: { id?: string } };

const richTextOptions: Options = {
  renderNode: {
    [BLOCKS.HEADING_2]: (_node, children) => <p className="customh2">{children}</p>,
    [BLOCKS.HEADING_3]: (_node, children) => <p className="customh3">{children}</p>,
    [BLOCKS.HEADING_4]: (_node, children) => <p className="customh4">{children}</p>,
    [BLOCKS.HEADING_5]: (_node, children) => <p className="customh5">{children}</p>,
    [BLOCKS.HEADING_6]: (_node, children) => <p className="customh6">{children}</p>,
    [BLOCKS.EMBEDDED_ASSET]: (node) => {
      const file = node?.data?.target?.fields?.file;
      const title = node?.data?.target?.fields?.title;
      const url = file?.url;
      const width = file?.details?.image?.width;
      const height = file?.details?.image?.height;
      if (!url) return null;
      return (
        <Image
          src={getSafeImageSrc(url)}
          alt={title || UITexts.image}
          width={width || SIZE.fourHundred}
          height={height || SIZE.twoHundred}
          className="img-fluid my-3"
        />
      );
    },
  },
};

const renderRichText = (
  value: Parameters<typeof documentToReactComponents>[0],
) => documentToReactComponents(value, richTextOptions);

export default async function CompanyNewsDetailPage({
  params,
  searchParams,
}: Readonly<{
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ page?: string }>;
}>) {
  const { slug: rawSlug } = await params;
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const pageParam = resolvedSearchParams?.page;
  const locale = await getLocaleFromCookies();
  const pageData = (await getPage(
    contentfulConstants.newsPageSlug,
    locale,
  )) as PageData | null;
  if (!pageData) return <PageNotFound />;

  const bannerImage = pageData.fields?.bannerImage || null;
  const bannerLogo = pageData.fields?.bannerLogo || null;
  const bannerTitle = pageData.fields?.bannerTitle || "";
  const bannerOverlayColor = pageData.fields?.bannerOverlayColor || "";
  const newsSectionData = getNewsSectionData(pageData.fields?.sections);

  const rawNewsEntries = await getNewsLetters(locale);
  const newsEntries = normalizeNewsEntries(rawNewsEntries);

  const targetSlug = normalizeSlug(rawSlug);
  const selectedEntry = await getNewsBySlug(targetSlug, locale);
  if (!selectedEntry) return <PageNotFound />;

  const selectedNews: NormalizedNews = {
    fields: {
      title: selectedEntry.fields?.title,
      date: selectedEntry.fields?.date,
      slug: selectedEntry.fields?.slug ?? selectedEntry.sys?.id ?? "",
      category: selectedEntry.fields?.category,
      content: selectedEntry.fields?.content,
    },
    sys: { id: selectedEntry.sys?.id },
  };

  const allNews: NormalizedNews[] = (newsEntries || [])
    .map((entry) => {
      const { title, date, category, content, slug } = entry.fields;
      if (typeof title !== "string" || typeof date !== "string") return null;
      return {
        fields: { title, date, slug, category, content },
        sys: { id: entry.sys?.id },
      };
    })
    .filter(Boolean) as NormalizedNews[];

  const actions = newsSectionData?.actions ?? [];
  const backToNewsAction = actions.find(
    (a: Action) => a.fields?.slug === "back-to-news",
  )?.fields;
  const readMoreAction = actions.find(
    (a: Action) => a.fields?.slug === "read-more-1",
  )?.fields;

  const selectedCategory = selectedNews.fields?.category;
  const sameCategory = selectedCategory
    ? allNews.filter(
        (n) =>
          n.fields.slug !== selectedNews.fields.slug &&
          n.fields?.category === selectedCategory,
      )
    : [];
  const fallback = allNews.filter(
    (n) => n.fields.slug !== selectedNews.fields.slug,
  );

  const uniqueBySlug = new Map<string, NormalizedNews>();
  [...sameCategory, ...fallback].forEach((news) => {
    if (!uniqueBySlug.has(news.fields.slug)) {
      uniqueBySlug.set(news.fields.slug, news);
    }
  });
  const relatedNews = Array.from(uniqueBySlug.values()).slice(0, 3);

  const breadcrumbEntry = await getBreadcrumbs(locale);
  const breadcrumbsData = convertContentfulToBreadcrumbs(breadcrumbEntry);
  const currentPath = `/about/news/${selectedNews.fields.slug}`;
  const crumbsWithTitle = [
    ...breadcrumbsData,
    { label: selectedNews.fields.title ?? "", path: currentPath },
  ];

  return (
    <>
      <NavbarServer />
      <SubNavbarServer
        bannerImage={bannerImage}
        bannerLogo={bannerLogo}
        bannerTitle={bannerTitle}
        bannerOverlayColor={bannerOverlayColor}
        showBreadcrumbs={false}
      />
      <Breadcrumbs breadcrumbsData={crumbsWithTitle} />
      <main>
        <div className="container-xxl news-box">
          <div className="px-md-3">
            <h1 className="news-page-heading text-primary fw-semibold mb-2 lh-sm">
              {selectedNews.fields?.title}
            </h1>

            {selectedNews.fields.content && (
              <div className="text-body news-content">
                {renderRichText(selectedNews.fields?.content)}
              </div>
            )}
            {backToNewsAction && (
              <Link
                href={"/about/news" + (pageParam ? "?page=" + pageParam : "")}
                className="app-btn--outline rounded-5 px-5 py-3 bottom-styles"
              >
                {backToNewsAction.title}
              </Link>
            )}

            {newsSectionData?.primaryContent && (
              <div className="text-primary fw-semibold primary-content-heading">
                {renderRichText(newsSectionData.primaryContent)}
              </div>
            )}

            <div className="row g-4">
              {relatedNews.map((news) => (
                <div
                  key={news.sys?.id ?? news.fields.slug}
                  className="col-12 col-lg-4"
                >
                  <Link
                    href={`/about/news/${news.fields.slug}`}
                    className="card p-3 rounded-4 shadow-sm h-100 clickable-card text-start w-100 text-decoration-none"
                  >
                    <div className="mb-1 date-title">
                      {formatDate(news.fields?.date)}
                    </div>

                    <p className="customh6 related-news-title text-primary mb-4 mt-2">
                      {news.fields?.title}
                    </p>
                    {readMoreAction && (
                      <span
                        className="related-news-title text-primary fw-semibold border-0 bg-transparent text-start p-0 d-flex align-items-center gap-1 text-decoration-underline"
                        aria-hidden="true"
                      >
                        {readMoreAction.title}
                        {readMoreAction.icons?.[0]?.fields?.icon?.fields?.file
                          ?.url && (
                          <Image
                            src={getSafeImageSrc(
                              readMoreAction.icons?.[0]?.fields?.icon?.fields
                                ?.file?.url,
                            )}
                            alt={UITexts.image}
                            width={SIZE.twelve}
                            height={SIZE.twelve}
                            className="mt-1"
                          />
                        )}
                      </span>
                    )}
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </div>
        <FooterServer />
      </main>
    </>
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const locale = await getLocaleFromCookies();
  try {
    const pageData = (await getPage(
      contentfulConstants.newsPageSlug,
      locale,
    )) as PageData | null;
    const article = await getNewsBySlug(normalizeSlug(slug), locale);
    const baseTitle = pageData?.fields?.metaTitle || METADATA.defaultTitle;
    const title = article?.fields?.title
      ? `${article.fields.title} | ${baseTitle}`
      : baseTitle;

    return {
      title,
      description:
        pageData?.fields?.metaDescription || METADATA.defaultDescription,
      keywords: pageData?.fields?.metaKeywords || METADATA.defaultKeywords,
    };
  } catch (error) {
    void logApiError(error, "generateMetadata", { error });
    return {
      title: METADATA.errorTitle,
      description: METADATA.errorDescription,
      icons: METADATA.errorIcon,
    };
  }
}
