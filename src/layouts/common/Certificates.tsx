import Image from "next/image";
import { CertificatesProps } from "@/types/bannerInterface";
import { documentToReactComponents } from "@contentful/rich-text-react-renderer";
import { getSafeImageSrc } from "@/utils/commonHelper";
import { SIZE, ThemedKeyNames, UITexts } from "@/utils/constants";
import "@/styles/HomePage.css";

const Certificates = ({ data }: CertificatesProps) => {
	if (!data) return null;

	const title = data?.title;
	const images = data?.primaryImage || [];

	const cards = data?.cards?.map((card) => card.fields);
	const dynamicStyles = data?.theme?.[0]?.fields?.dynamicStyles || {};

	return (
		<section className="container-xxl news-section" aria-labelledby={UITexts.certificatesHeading}>
			<div className="mx-md-3 mx-1 position-relative mt-2 mb-4">
				<h2
					className={`text-center  text-md-center certicates-title ${
						dynamicStyles?.headerText === ThemedKeyNames.foundationBlue
							? "text-primary"
							: "text-heading-primary"
					} `}
					id={UITexts.certificatesHeading}
				>
					{title}
				</h2>

				<div className="row justify-content-between mx-auto g-3 w-md-75">
					{images.length > 0 &&
						images?.map((imageEntry, entryIndex) => {
							const url = imageEntry?.fields?.file?.url;

							return (
								<div
									key={`${title} certificate - ${entryIndex}`}
									className="col-6 col-md-3 d-flex justify-content-evenly justify-content-center"
								>
									<div className="certificate-img border px-3 py-3 px-md-4 py-md-3 rounded-3 d-flex align-items-center justify-content-center w-90">
										<Image
											src={getSafeImageSrc(url)}
											alt={`${title} certificate - ${entryIndex}`}
											width={SIZE.oneHundredAndTwenty}
											height={SIZE.oneHundredAndTwenty}
											className="img-fluid object-fit-contain"
										/>
									</div>
								</div>
							);
						})}
					{cards && (
						<div className="row g-1 flex-lg-row flex-column align-items-center justify-content-center mt-3">
							{cards.length > 0 &&
								cards?.map((card, index: number) => (
									<div
										key={`${card?.title}-${index}`}
										className="col-12 col-md-4 d-flex justify-content-center"
									>
										<div className="text-center">
											{card?.title && (
												<p className="customh4 text-primary mb-2 fw-semibold card-title">
													{card?.title}
												</p>
											)}
											{card?.subTitle && (
												<div className="text-body fs-6 fs-md-5">
													{documentToReactComponents(card?.subTitle)}
												</div>
											)}
										</div>
									</div>
								))}
						</div>
					)}
				</div>
			</div>
		</section>
	);
};

export default Certificates;
