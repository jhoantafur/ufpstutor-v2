import { parseISO, format as formatDate } from "date-fns";

// Build a canonical UTC ISO string (seconds precision) from local date (yyyy-MM-dd) and time (HH:mm or HH:mm:ss)
export function buildUtcIso(
	date: string,
	time: string
): string {
	if (!date || !time) return "";
	const normalizedTime =
		time.length === 5 ? `${time}:00` : time; // add seconds if missing
	// Treat provided date/time as local and convert to UTC ISO
	const local = new Date(`${date}T${normalizedTime}`);
	return new Date(
		Date.UTC(
			local.getFullYear(),
			local.getMonth(),
			local.getDate(),
			local.getHours(),
			local.getMinutes(),
			local.getSeconds()
		)
	).toISOString();
}

export function formatUtc(
	iso: string,
	pattern = "yyyy-MM-dd HH:mm"
) {
	if (!iso) return "";
	try {
		return formatDate(parseISO(iso), pattern);
	} catch {
		return iso;
	}
}

export function extractTime(iso: string): string {
	if (!iso) return "";
	try {
		const d = parseISO(iso);
		const hh = String(d.getUTCHours()).padStart(2, "0");
		const mm = String(d.getUTCMinutes()).padStart(2, "0");
		const ss = String(d.getUTCSeconds()).padStart(2, "0");
		return `${hh}:${mm}:${ss}`;
	} catch {
		return "";
	}
}
