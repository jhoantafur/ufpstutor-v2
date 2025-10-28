const isTest =
	!!process.env.VITEST || process.env.NODE_ENV === "test";

// Use object form so PostCSS resolves plugin by name; empty during vitest to avoid loading Tailwind.
export default {
	plugins: isTest ? [] : { "@tailwindcss/postcss": {} },
};
