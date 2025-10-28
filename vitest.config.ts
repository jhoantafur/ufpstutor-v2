import { defineConfig } from "vitest/config";

export default defineConfig({
	test: {
		globals: true,
		environment: "node",
		include: ["src/**/*.{test,spec}.ts"],
	},
	resolve: {
		alias: {
			// Avoid importing CSS/postcss processing during pure TS tests
			"\\.(css|scss|sass)$": "node:fs",
		},
	},
});
