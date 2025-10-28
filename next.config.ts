import type { NextConfig } from "next";


const backendUrl =
	process.env.API_INTERNAL_BASE_URL ||
	process.env.NEXT_PUBLIC_API_BASE_URL;

const nextConfig: NextConfig = {
	async rewrites() {
		if (!backendUrl) return [];
		return [
			{
				source: "/api/:path*",
				destination: `${backendUrl.replace(
					/\/$/,
					""
				)}/:path*`,
			},
		];
	},
};

export default nextConfig;
