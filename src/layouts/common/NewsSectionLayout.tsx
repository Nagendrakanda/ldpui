"use client";

import { FC, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import "@/styles/BackgroundImageCard.css";
import "@/styles/MemberGetStarted.css";
import "@/styles/DropdownForm.css";
import { documentToReactComponents, type Options } from "@contentful/rich-text-react-renderer";
import { BLOCKS } from "@contentful/rich-text-types";
import Image from "next/image";
import { SIZE, UITexts } from "@/utils/constants";
import { formatDate, getSafeImageSrc } from "@/utils/commonHelper";
import { NewsSectionLayoutProps, NewsLetter, RichTextNode } from "@/types/newsSectionLayout.types";
import "@/styles/NewsSectionLayout.css";

const PAGE_SIZE = SIZE.twelve;

const richTextOptions: Options = {
	renderNode: {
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
					width={width || SIZE.twoHundred}
					height={height || SIZE.oneHundredAndFourty}
					className="img-fluid my-3"
				/>
			);
		},
	},
};

const renderRichText = (value: Parameters<typeof documentToReactComponents>[0]) =>
	documentToReactComponents(value, richTextOptions);

const normalizeSlug = (value?: string) => {
	if (!value) return "";
	const cleaned = decodeURIComponent(String(value)).trim();
	return cleaned.replaceAll(/(^\/+|\/+$)/g, "").toLowerCase();
};

const extractRichText = (node?: RichTextNode | null): string => {
	if (!node) return "";
	if (node.nodeType === "text") return node.value ?? "";
	if (Array.isArray(node.content)) return node.content.map(extractRichText).join(" ");
	return "";
};

const normalizeString = (value?: string) => (value ?? "").toLowerCase().replaceAll(/\s+/g, " ").trim();

const fuzzyMatch = (needle: string, haystack: string) => {
	if (!needle) return true;
	let i = 0;
	let j = 0;
	while (i < needle.length && j < haystack.length) {
		if (needle[i] === haystack[j]) i += 1;
		j += 1;
	}
	return i === needle.length;
};

const useDebouncedValue = (value: string, delayMs: number) => {
	const [debounced, setDebounced] = useState(value);
	useEffect(() => {
		const id = globalThis.setTimeout(() => setDebounced(value), delayMs);
		return () => globalThis.clearTimeout(id);
	}, [value, delayMs]);
	return debounced;
};

const useNewsSearch = (news: NewsLetter[], query: string, enableFuzzy = false) => {
	const normalizedQuery = normalizeString(query);
	const matcher = enableFuzzy
		? (text: string) => fuzzyMatch(normalizedQuery, text)
		: (text: string) => text.includes(normalizedQuery);

	return useMemo(() => {
		if (!normalizedQuery) return news;

		return news.filter((item) => {
			const title = normalizeString(item.fields?.title ?? "");
			const rawDate = normalizeString(item.fields?.date ?? "");
			const formattedDate = normalizeString(formatDate(item.fields?.date));
			const description = normalizeString(extractRichText(item.fields?.content as RichTextNode));
			const combined = `${title} ${description} ${formattedDate} ${rawDate}`;
			return matcher(combined);
		});
	}, [news, normalizedQuery, enableFuzzy]);
};

const NewsSectionLayout: FC<NewsSectionLayoutProps> = ({ data, newsEntries }) => {
	const router = useRouter();
	const searchParams = useSearchParams();
	const [currentPage, setCurrentPage] = useState(1);
	const [search, setSearch] = useState("");
	const debouncedSearch = useDebouncedValue(search, 250);
	const enableFuzzySearch = false;

	const allNews = useMemo(() => {
		return (newsEntries || [])
			.map((entry) => {
				const { title, date, category, content, slug } = entry.fields;
				const id = entry.sys?.id;

				if (typeof title !== "string" || typeof date !== "string") return null;

				return {
					fields: {
						title,
						date,
						slug,
						category,
						content,
					},
					sys: {
						id,
					},
				};
			})
			.filter(Boolean) as NewsLetter[];
	}, [newsEntries]);

	const sortedNews = useMemo(() => {
		return [...allNews].sort((a, b) => {
			const dateA = a.fields.date ? new Date(a.fields.date).getTime() : 0;
			const dateB = b.fields.date ? new Date(b.fields.date).getTime() : 0;
			return dateB - dateA;
		});
	}, [allNews]);

	const filteredNews = useNewsSearch(sortedNews, debouncedSearch, enableFuzzySearch);

	useEffect(() => {
		setCurrentPage(1);
	}, [debouncedSearch]);

	useEffect(() => {
		const pageParam = searchParams.get("page");
		const parsed = pageParam ? Number(pageParam) : Number.NaN;
		if (!Number.isNaN(parsed) && parsed > 0 && parsed !== currentPage) {
			setCurrentPage(parsed);
			return;
		}
		if (!pageParam && currentPage !== 1) {
			setCurrentPage(1);
		}
	}, [searchParams, currentPage]);

	//pagination
	const totalPages = Math.ceil(filteredNews.length / PAGE_SIZE);
	const visibleNews = filteredNews.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

	//no result found in search
	const noResults = search.trim().length > 0 && filteredNews.length === 0;
	const placeholder = data?.forms?.[0]?.fields?.placeholder || "";

	return (
		<div className="container-xxl news-box">
			<div className="px-md-3">
				{/* TITLE */}
				{data?.title && <h1 className="text-primary news-page-heading mb-3">{data.title}</h1>}
				{data?.subTitle && <div className="text-body top-content">{renderRichText(data.subTitle)}</div>}

				{/* SEARCH */}
				{(data?.forms?.length ?? 0) > 0 && (
					<div className="top-content mt-4">
						<input
							type="text"
							title={placeholder}
							placeholder={placeholder}
							className="form-control news-search"
							value={search}
							onChange={(e) => {
								const value = e.target.value.replace(/^\s+/, "");
								setSearch(value);
							}}
						/>
					</div>
				)}
				{/* NEWS CARDS / EMPTY STATE */}
				{noResults ? (
					<div className="d-flex flex-column align-items-center text-center py-5">
						{data?.cards?.[0]?.fields?.image?.[0]?.fields?.file?.url && (
							<Image
								src={getSafeImageSrc(data.cards[0].fields.image[0].fields.file.url)}
								alt={data.cards[0].fields.image[0].fields.description || UITexts.image}
								width={SIZE.twoHundred}
								height={SIZE.oneHundredAndFourty}
							/>
						)}

            {data?.cards?.[0]?.fields?.title && (
              <p className="customh4 text-primary fw-semibold mb-2">
                {data.cards[0].fields.title}
              </p>
            )}

            {data?.cards?.[0]?.fields?.subTitle && (
              <div className="text-secondary">
                {renderRichText(data.cards[0].fields.subTitle)}
              </div>
            )}
          </div>
        ) : (
          <div>
            <div className="d-flex flex-column gap-30">
              {visibleNews.map((news, idx) => (
                <button
                  key={`news-${news.fields.slug}-${idx}`}
                  type="button"
                  className="bg-white news-card border border-1 rounded-4 shadow-sm text-start w-100"
                  onClick={() => {
                    const slug = normalizeSlug(news.fields.slug);
                    if (slug) {
                      const pageParam =
                        currentPage > 1 ? `?page=${currentPage}` : "";
                      router.push(`/about/news/${slug}${pageParam}`);
                    }
                  }}
                >
                  <p className="customh6 news-title text-primary fw-semibold mb-3">
                    {news.fields?.title}
                  </p>

									{news.fields?.content && (
										<p className="text-body text-secondary small line-clamp-2 news-card-excerpt mb-2">
											{extractRichText(news.fields.content as RichTextNode)}
										</p>
									)}
								</button>
							))}
						</div>
					</div>
				)}

				{/* PAGINATION */}
				<div className="d-flex mt-4">
					<ul className="pagination gap-2 mb-0 flex-wrap">
						{Array.from({ length: totalPages }, (_, i) => (
							<li key={i} className="page-item">
								<button
									type="button"
									onClick={() => {
										const nextPage = i + 1;
										const pageParam = nextPage > 1 ? `?page=${nextPage}` : "";
										router.push(`/about/news${pageParam}`);
									}}
									className={`page-link d-flex align-items-center justify-content-center 
          rounded-3 fw-semibold shadow-none
          ${currentPage === i + 1 ? "custom-page-active text-primary" : "text-secondary"}
          `}
								>
									{i + 1}
								</button>
							</li>
						))}
					</ul>
				</div>
			</div>
		</div>
	);
};

export default NewsSectionLayout;
