// Central API client. By default, in the browser we go through the Next.js
// rewrite proxy (/api/*) to avoid CORS. On the server we can hit the backend
// directly for performance. Absolute paths still respected.
const PUBLIC_BASE = process.env.NEXT_PUBLIC_API_BASE_URL;

if (!PUBLIC_BASE) {
	// eslint-disable-next-line no-console
	console.warn(
		"NEXT_PUBLIC_API_BASE_URL is not set. Calls may fail."
	);
}

export interface RequestOptions extends RequestInit {
	query?: Record<
		string,
		string | number | boolean | undefined | null
	>;
	parseJson?: boolean;
}

function buildQuery(query?: RequestOptions["query"]) {
	if (!query) return "";
	const params = new URLSearchParams();
	Object.entries(query).forEach(([k, v]) => {
		if (v === undefined || v === null) return;
		params.append(k, String(v));
	});
	const qs = params.toString();
	return qs ? `?${qs}` : "";
}

export function apiUrl(
	path: string,
	opts?: { useProxy?: boolean }
) {
	if (
		path.startsWith("http://") ||
		path.startsWith("https://")
	)
		return path; // absolute
	const cleaned = path.startsWith("/") ? path : `/${path}`;
	const isServer = typeof window === "undefined";
	const useProxy = opts?.useProxy ?? !isServer; // default: proxy in browser
	if (useProxy) {
		// Route through Next.js rewrite: /api/<original>
		return `/api${cleaned}`.replace(
			/\/api\/api\//,
			"/api/"
		);
	}
	const base = PUBLIC_BASE?.replace(/\/$/, "") || "";
	return `${base}${cleaned}`;
}

export async function apiFetch<T = any>(
	path: string,
	options: RequestOptions & { useProxy?: boolean } = {}
): Promise<T> {
	const {
		query,
		parseJson = true,
		headers,
		useProxy,
		...rest
	} = options;
	const url =
		apiUrl(path, { useProxy }) + buildQuery(query);
	const finalHeaders: HeadersInit = {
		"Content-Type": "application/json",
		...(headers || {}),
	};
	const res = await fetch(url, {
		...rest,
		headers: finalHeaders,
	});
	if (!res.ok) {
		const text = await res.text();
		throw new Error(
			`API ${res.status} ${res.statusText}: ${text}`
		);
	}
	// If caller doesn't want JSON, return raw text
	if (!parseJson) return (await res.text()) as unknown as T;

	// Gracefully handle empty/204 responses and non-JSON content
	if (res.status === 204) return undefined as unknown as T;
	const contentType = res.headers.get("content-type") || "";
	if (!contentType.includes("application/json")) {
		// Not JSON; return text to avoid JSON parse errors
		return (await res.text()) as unknown as T;
	}
	return res.json() as Promise<T>;
}

export function getApiErrorMessage(
	err: unknown,
	fallback = "Error en la solicitud"
) {
	if (err instanceof Error) {
		// Try to extract JSON detail if message contains serialized detail
		try {
			const match = err.message.match(/\{.*\}/);
			if (match) {
				const parsed = JSON.parse(match[0]);
				if (parsed?.detail) return parsed.detail;
			}
		} catch {}
		return err.message || fallback;
	}
	return fallback;
}
