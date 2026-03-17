import type { NextConfig } from "next";

const nextConfig: NextConfig = {
	/* config options here */
	output: "standalone",
	poweredByHeader: false,
	sassOptions: {
		quietDeps: true,
		silenceDeprecations: ["import", "if-function", "global-builtin", "color-functions"],
	},
	images: {
		remotePatterns: [
			{
				protocol: "https",
				hostname: "images.ctfassets.net",
				pathname: "/**",
			},
			{
				protocol: "https",
				hostname: "downloads.ctfassets.net",
				pathname: "/**",
			},
		],
		unoptimized: true,
	},
	async headers() {
		return [
			{
				source: "/(.*)",
				headers: [
					{
						key: "Strict-Transport-Security",
						value: "max-age=31536000; includeSubDomains",
					},

					{
						key: "X-Content-Type-Options",
						value: "nosniff",
					},

					{
						key: "Referrer-Policy",
						value: "strict-origin-when-cross-origin",
					},

					{
						key: "Content-Security-Policy",
						value: [
							"default-src 'self'",
							"script-src 'self' 'unsafe-inline' https://maps.googleapis.com https://maps.gstatic.com",
							"style-src 'self' 'unsafe-inline' https://maps.googleapis.com",
							"img-src 'self' data: https://maps.googleapis.com https://maps.gstatic.com https:",
							"connect-src 'self' https://maps.googleapis.com https://maps.gstatic.com https:",
							"media-src 'self' https:",
							"font-src 'self' data:",
							"frame-src 'self' https://app.contentful.com https://*.contentful.com https:",
							"form-action 'self'",
							"frame-ancestors 'self' https://app.contentful.com https://*.contentful.com",
							"object-src 'none'",
							"base-uri 'self'",
							"upgrade-insecure-requests",
						].join("; "),
					},
				],
			},
		];
	},
};

export default nextConfig;
