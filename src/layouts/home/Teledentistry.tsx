"use client";

import Image from "next/image";
import Link from "next/link";
import { documentToReactComponents } from "@contentful/rich-text-react-renderer";
import "@/styles/Teledentistry.css";
import "@/styles/NewsSectionLayout.css";
import { TeledentistryProps } from "@/types/teledentistry.types";
import { SIZE } from "@/utils/constants";
import { getLinkTarget, getSafeImageSrc } from "@/utils/commonHelper";

export default function TeledentistrySection({ data }: Readonly<TeledentistryProps>) {
	if (!data) return null;

	const { title, description, cards, actions } = data;

	const button = actions?.[0]?.fields;
	const buttonLink = button?.link?.[0]?.fields;

	const cardFields = cards?.map((c) => c.fields) || [];

	return (
		<section className="teledentistry-section text-white">
			<div className="container-xxl">
				<div className="px-md-3 px-1">
					{title && <h2 className="teledentistry-title text-white mb-4 text-h2">{title}</h2>}

					{description && (
						<div className="teledentistry-description mb-5 mx-auto">
							{documentToReactComponents(description)}
						</div>
					)}

					{/* Cards */}
					<div className="row justify-content-center teledentistry-card-section">
						{cardFields.map((card, index) => {
							const icon = card?.icons?.[0]?.fields?.icon?.fields?.file?.url;

							return (
								<div
									key={`${card?.title}-${index}`}
									className="col-12  col-md-12 col-lg-4 d-flex align-items-stretch card-space  "
								>
									<div className="teledentistry-card mx-1">
										{icon && (
											<Image
												src={getSafeImageSrc(icon)}
												alt={card?.title || ""}
												width={SIZE.sixtyFour}
												height={SIZE.sixtyFour}
											/>
										)}

										<div className="teledentistry-card-text ">
											{card?.title && <p className="customh5 teledentistry-card-title">{card?.title}</p>}

											{card?.content && (
												<div className="teledentistry-card-description text-body text-center">
													{documentToReactComponents(card?.content)}
												</div>
											)}
										</div>
									</div>
								</div>
							);
						})}
					</div>

					{/* Button */}
					{buttonLink?.url && (
						<div className="text-center ">
							<Link
								href={buttonLink?.url}
								target={getLinkTarget(buttonLink?.isInternal)}
								className="teledentistry-btn app-btn"
							>
								{button?.title}
							</Link>
						</div>
					)}
				</div>
			</div>
		</section>
	);
}
