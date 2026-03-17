"use client";

import { useEffect } from "react";
import Image from "next/image";

import type { ProviderResult } from "@/types/memberTransfer.types";
import { MEMBER_TRANSFER_TEXTS, SIZE } from "@/utils/constants";

type ProviderDetailsModalProps = {
	isOpen: boolean;
	provider: ProviderResult | null;
	onClose: () => void;
	acceptingIconUrl?: string;
	notAcceptingIconUrl?: string;
};

function formatPhone(value?: string | null, ext?: string | null): string {
	if (!value) return MEMBER_TRANSFER_TEXTS.notAvailable;

	const digits = value.replaceAll(/\D/g, "");
	const formatted =
		digits.length === 10 ? `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6, 10)}` : value;

	return ext ? `${formatted} ${MEMBER_TRANSFER_TEXTS.extension} ${ext}` : formatted;
}

function formatBoolean(value?: boolean | null): string {
	if (value === true) return MEMBER_TRANSFER_TEXTS.yes;
	if (value === false) return MEMBER_TRANSFER_TEXTS.no;
	return MEMBER_TRANSFER_TEXTS.notAvailable;
}

function formatList(values?: string[] | string | null): string {
	if (Array.isArray(values)) {
		return values.length > 0 ? values.join(", ") : MEMBER_TRANSFER_TEXTS.notAvailable;
	}

	if (typeof values === "string") {
		return values.trim() || MEMBER_TRANSFER_TEXTS.notAvailable;
	}

	return MEMBER_TRANSFER_TEXTS.notAvailable;
}

function formatDayLabel(day: string): string {
	return `${day.slice(0, 3).charAt(0).toUpperCase()}${day.slice(1, 3)}`;
}

function formatAgeRange(min?: number, max?: number): string {
	if (typeof min !== "number" || typeof max !== "number") return MEMBER_TRANSFER_TEXTS.notAvailable;
	if (max >= 999) return min <= 0 ? MEMBER_TRANSFER_TEXTS.allAges : `${min}+`;
	return `${min} - ${max}`;
}

function renderDetailLine(label: string, value: string) {
	return (
		<div className="transfer-details-text">
			<span className="transfer-details-inline-label">{label}:</span> {value}
		</div>
	);
}

function getSpecializedCare(provider: ProviderResult["rawProvider"]): string[] {
	const details: string[] = [];
	if (provider?.treatPregnant) details.push(MEMBER_TRANSFER_TEXTS.treatsPregnantMembers);
	if (provider?.treat0To3Years) details.push(MEMBER_TRANSFER_TEXTS.treatsAgesZeroToThree);
	if (provider?.specialNeedsBoolean) details.push(MEMBER_TRANSFER_TEXTS.supportsSpecialNeedsCare);
	if (provider?.specialNeeds?.length) details.push(...provider.specialNeeds);
	return details;
}

export default function ProviderDetailsModal({
	isOpen,
	provider,
	onClose,
	acceptingIconUrl,
	notAcceptingIconUrl,
}: Readonly<ProviderDetailsModalProps>) {
	useEffect(() => {
		if (!isOpen) return;

		const handleKeyDown = (event: KeyboardEvent) => {
			if (event.key === "Escape") onClose();
		};

		document.addEventListener("keydown", handleKeyDown);
		return () => document.removeEventListener("keydown", handleKeyDown);
	}, [isOpen, onClose]);

	if (!isOpen || !provider) return null;

	const raw = provider.rawProvider;
	const officeHours = raw?.officeHours ? Object.entries(raw.officeHours) : [];
	const specializedCare = getSpecializedCare(raw);
	const statusIconUrl = provider.acceptingNewPatients ? acceptingIconUrl : notAcceptingIconUrl;

	return (
		<div className="transfer-details-backdrop">
			<button
				type="button"
				className="transfer-details-overlay"
				aria-label={MEMBER_TRANSFER_TEXTS.close}
				onClick={onClose}
			/>
			<div className="transfer-details-modal" aria-modal="true" aria-labelledby="transfer-details-title">
				<div className="transfer-details-header">
					<div className="transfer-details-label">{MEMBER_TRANSFER_TEXTS.moreDetails}</div>
						<button
							type="button"
							className="btn-close transfer-details-close"
							aria-label={MEMBER_TRANSFER_TEXTS.close}
							onClick={onClose}
						/>
					</div>

				<div className="transfer-details-scroll">
					<div className="transfer-details-top">
						<p id="transfer-details-title" className="customh3 transfer-details-name">
							{provider.name}
						</p>
							<div className="transfer-details-tags">
								{provider.distanceMiles && (
									<span className="transfer-tag">
										{provider.distanceMiles} {MEMBER_TRANSFER_TEXTS.miles}
									</span>
								)}
								<span className={`transfer-tag ${provider.acceptingNewPatients ? "ok" : "warn"}`}>
									{statusIconUrl && (
										<Image
											src={statusIconUrl}
											alt=""
											width={SIZE.sixteen}
											height={SIZE.sixteen}
											className="transfer-tag-icon"
										/>
									)}
									{provider.acceptingNewPatients
										? MEMBER_TRANSFER_TEXTS.acceptingNewPatients
										: MEMBER_TRANSFER_TEXTS.notAcceptingNewPatients}
								</span>
							</div>
						</div>

					<div className="transfer-details-grid transfer-details-summary">
						<div>
							<p className="customh4">{provider.officeName}</p>
							<div className="transfer-details-text">{provider.officeAddress1}</div>
							<div className="transfer-details-text">
								{provider.officeCity}
								{provider.officeCity ? ", " : ""}
								{provider.officeState} {provider.officeZip}
							</div>
							<div className="transfer-details-text">
								{formatPhone(provider.contactPhone, raw?.contactExt)}
							</div>
						</div>
							<div>
								<p className="customh4">{MEMBER_TRANSFER_TEXTS.emailAddress}</p>
								<div className="transfer-details-text text-wrap">
									{raw?.officeEmail || MEMBER_TRANSFER_TEXTS.notAvailable}
								</div>
								<div className="transfer-details-text">
									{raw?.officeWebsite ? (
										<a href={raw.officeWebsite} target="_blank" rel="noreferrer">
											{raw.officeWebsite}
										</a>
									) : (
										""
									)}
							</div>
						</div>
					</div>

					<div className="transfer-details-grid">
							<section className="transfer-details-section">
								<p className="customh4">{MEMBER_TRANSFER_TEXTS.officeHours}</p>
								{officeHours.length > 0 ? (
									officeHours.map(([day, hours]) => (
										<div key={day} className="transfer-details-text">
											<span className="transfer-details-inline-label">{formatDayLabel(day)}:</span>{" "}
											{hours?.start_time && hours?.end_time
												? `${hours.start_time} - ${hours.end_time}`
												: MEMBER_TRANSFER_TEXTS.closed}
										</div>
									))
								) : (
									<div className="transfer-details-text">{MEMBER_TRANSFER_TEXTS.notAvailable}</div>
								)}
							</section>

							<section className="transfer-details-section">
								<p className="customh4">{MEMBER_TRANSFER_TEXTS.officeInformation}</p>
								{renderDetailLine(MEMBER_TRANSFER_TEXTS.afterHours, raw?.extendedHours || MEMBER_TRANSFER_TEXTS.notAvailable)}
								{renderDetailLine(MEMBER_TRANSFER_TEXTS.county, raw?.officeCounty || MEMBER_TRANSFER_TEXTS.notAvailable)}
								{renderDetailLine(MEMBER_TRANSFER_TEXTS.teledentistry, formatBoolean(raw?.teledentistry))}
								{renderDetailLine(MEMBER_TRANSFER_TEXTS.platinumOffice, formatBoolean(raw?.platinumOffice))}
							</section>

							<section className="transfer-details-section">
								<p className="customh4">{MEMBER_TRANSFER_TEXTS.provider}</p>
								{renderDetailLine(MEMBER_TRANSFER_TEXTS.gender, raw?.gender || MEMBER_TRANSFER_TEXTS.notAvailable)}
								{renderDetailLine(MEMBER_TRANSFER_TEXTS.providerNumber, provider.providerNumber || MEMBER_TRANSFER_TEXTS.notAvailable)}
								{renderDetailLine(MEMBER_TRANSFER_TEXTS.license, raw?.licenseNumber || MEMBER_TRANSFER_TEXTS.notAvailable)}
								{renderDetailLine(MEMBER_TRANSFER_TEXTS.boardCertification, formatList(raw?.boardCertification))}
								{renderDetailLine(MEMBER_TRANSFER_TEXTS.specialties, formatList(raw?.providerSpecialties))}
								{renderDetailLine(MEMBER_TRANSFER_TEXTS.race, formatList(raw?.race))}
								{renderDetailLine(MEMBER_TRANSFER_TEXTS.ethnicity, formatList(raw?.ethnicity))}
							</section>

							<section className="transfer-details-section pb-20">
								<p className="customh4">{MEMBER_TRANSFER_TEXTS.accessibility}</p>
								{renderDetailLine(MEMBER_TRANSFER_TEXTS.wheelchairAccessible, formatBoolean(raw?.wheelchairAccess))}
								{renderDetailLine(MEMBER_TRANSFER_TEXTS.wheelchairAccessibleParking, formatBoolean(raw?.wheelchairAccessParking))}
								{renderDetailLine(MEMBER_TRANSFER_TEXTS.wheelchairAccessibleExteriorBuilding, formatBoolean(raw?.wheelchairAccessExterior))}
								{renderDetailLine(MEMBER_TRANSFER_TEXTS.wheelchairAccessibleInteriorBuilding, formatBoolean(raw?.wheelchairAccessInterior))}
								{renderDetailLine(MEMBER_TRANSFER_TEXTS.wheelchairAccessibleRestroom, formatBoolean(raw?.wheelchairAccessRestroom))}
								{renderDetailLine(MEMBER_TRANSFER_TEXTS.wheelchairAccessibleExamRoom, formatBoolean(raw?.wheelchairAccessExamRoom))}
								{renderDetailLine(MEMBER_TRANSFER_TEXTS.wheelchairAccessibleEquipment, formatBoolean(raw?.wheelchairAccessEquipment))}
								{renderDetailLine(MEMBER_TRANSFER_TEXTS.publicTransport, formatBoolean(raw?.publicTransportAccess))}
							</section>
						</div>

						<div className="transfer-details-grid">
							<section className="transfer-details-section transfer-details-section-full">
								<p className="customh4">{MEMBER_TRANSFER_TEXTS.specializedCare}</p>
								<div className="transfer-details-text">
									{specializedCare.length > 0 ? specializedCare.join("/ ") : MEMBER_TRANSFER_TEXTS.notAvailable}
								</div>
							</section>

							<section className="transfer-details-section transfer-details-section-full">
								<p className="customh4">{MEMBER_TRANSFER_TEXTS.otherDetail}</p>
								{renderDetailLine(MEMBER_TRANSFER_TEXTS.languagesSpokenByProvider, formatList(raw?.languages))}
								{renderDetailLine(MEMBER_TRANSFER_TEXTS.languagesSpokenByOffice, formatList(raw?.officeLanguages))}
								{renderDetailLine(MEMBER_TRANSFER_TEXTS.culturalCompetencyTraining, formatBoolean(raw?.culturalCompetency))}
								{renderDetailLine(MEMBER_TRANSFER_TEXTS.ageRange, formatAgeRange(raw?.memberAgeYearMin, raw?.memberAgeYearMax))}
							</section>
						</div>
				</div>
			</div>
		</div>
	);
}
