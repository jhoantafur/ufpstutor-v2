export interface TimeRange {
	start: string; // HH:MM or HH:MM:SS
	end: string; // HH:MM or HH:MM:SS
}

function pad(n: number) {
	return n.toString().padStart(2, "0");
}

export function normalizeTime(value: string): string {
	// Accept HH:MM or HH:MM:SS
	const parts = value
		.trim()
		.split(":")
		.map((p) => p.trim());
	if (parts.length < 2 || parts.length > 3)
		throw new Error("Formato de hora inválido");
	const [hStr, mStr, sStr] = [
		parts[0],
		parts[1],
		parts[2] ?? "00",
	];
	const h = Number(hStr);
	const m = Number(mStr);
	const s = Number(sStr);
	if (
		[h, m, s].some(isNaN) ||
		h < 0 ||
		h > 23 ||
		m < 0 ||
		m > 59 ||
		s < 0 ||
		s > 59
	) {
		throw new Error("Hora fuera de rango");
	}
	return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

export function compareTime(a: string, b: string): number {
	return a.localeCompare(b); // works for normalized HH:MM:SS
}

export function isRangeValid(range: TimeRange): boolean {
	try {
		const start = normalizeTime(range.start);
		const end = normalizeTime(range.end);
		return compareTime(start, end) < 0; // start < end
	} catch {
		return false;
	}
}

export function detectOverlap(
	ranges: TimeRange[]
): boolean {
	// Returns true if ANY overlap detected
	// Normalize & sort by start
	const norm = ranges
		.map((r) => ({
			start: normalizeTime(r.start),
			end: normalizeTime(r.end),
		}))
		.sort((a, b) => compareTime(a.start, b.start));
	for (let i = 1; i < norm.length; i++) {
		const prev = norm[i - 1];
		const cur = norm[i];
		if (compareTime(cur.start, prev.end) < 0) return true; // overlap
	}
	return false;
}

export function willCauseOverlap(
	existing: TimeRange[],
	candidate: TimeRange,
	excludeIndex?: number
): boolean {
	const combined: TimeRange[] = [];
	existing.forEach((r, idx) => {
		if (excludeIndex !== undefined && idx === excludeIndex)
			return;
		combined.push(r);
	});
	combined.push(candidate);
	return detectOverlap(combined);
}

export const DAYS = [
	"lunes",
	"martes",
	"miercoles",
	"jueves",
	"viernes",
	"sabado",
	"domingo",
] as const;
export type DayName = (typeof DAYS)[number];
export function normalizeDay(d: string): DayName {
	const n = d
		.toLowerCase()
		.normalize("NFD")
		.replace(/[^a-z]/g, "");
	const found = DAYS.find((day) => day === n);
	if (!found) throw new Error("Día inválido");
	return found;
}
