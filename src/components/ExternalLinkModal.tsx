"use client";
 
import { useCallback, useEffect, useRef } from "react";
import { ExternalLinkModalProps } from "../types/types";
import { UITexts } from "@/utils/constants";
 
const ExternalLinkModal = ({ onCancel, onContinue }: ExternalLinkModalProps) => {
	const cancelBtnRef = useRef<HTMLButtonElement>(null);
	useEffect(() => {
		const originalBodyOverflow = document.body.style.overflow;
		const originalHtmlOverflow = document.documentElement.style.overflow;

		document.documentElement.style.overflow = "hidden";
		document.body.style.overflow = "hidden";

		cancelBtnRef.current?.focus();

		return () => {
			document.documentElement.style.overflow = originalHtmlOverflow;
			document.body.style.overflow = originalBodyOverflow;
		};
	}, []);

	const handleCancel = useCallback(() => {
		onCancel();
	}, [onCancel]);

	const handleContinue = useCallback(() => {
		onContinue();
	}, [onContinue]);

	const handleBackdropKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
		if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
			e.preventDefault();
			handleCancel();
		}
	};

	useEffect(() => {
		const handleKeyDown = (e: KeyboardEvent) => {
			if (e.key === "Escape") {
				e.preventDefault();
				handleCancel();
			}
		};
		document.addEventListener("keydown", handleKeyDown);
		return () => {
			document.removeEventListener("keydown", handleKeyDown);
		};
	}, [handleCancel]);

	const dialogContent = (
		<dialog
			className="external-modal"
			aria-labelledby="external-link-title"
			aria-describedby="external-link-desc"
			open
		>
			<button
				type="button"
				className="btn-close external-modal-close"
				aria-label={UITexts.close}
				onClick={handleCancel}
			/>

			<p id="external-link-title" className="customh4 external-modal-title mb-2">
				{UITexts.modelTitle}
			</p>

			<p id="external-link-desc" className="external-modal-desc mb-4">
				{UITexts.modelDescription}
			</p>

			<div className="external-modal-actions d-flex gap-3">
				<button
					type="button"
					className="btn external-modal-btn external-modal-btn-primary"
					onClick={handleContinue}
				>
					{UITexts.continue}
				</button>
				<button
					ref={cancelBtnRef}
					type="button"
					className="btn external-modal-btn external-modal-btn-outline"
					onClick={handleCancel}
				>
					{UITexts.cancel}
				</button>
			</div>
		</dialog>
	);

	return (
		<div className="external-modal-backdrop" aria-hidden="false">
			<button
				type="button"
				className="external-modal-backdrop-button"
				aria-label={UITexts.close}
				onClick={handleCancel}
				onKeyDown={handleBackdropKeyDown}
			/>
			{dialogContent}
		</div>
	);
};
 
export default ExternalLinkModal;
 