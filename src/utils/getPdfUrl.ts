export function getPdfUrl(fileName?: string): string {
	if (!fileName) return "";
	return `/resources/documents/${fileName}`;
}
