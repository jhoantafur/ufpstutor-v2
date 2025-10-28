import { describe, it, expect } from "vitest";

import {
	normalizeTime,
	detectOverlap,
	willCauseOverlap,
	normalizeDay,
} from "./availability-utils";

describe("availability-utils", () => {
	it("normalizes time with seconds", () => {
		expect(normalizeTime("8:5:2")).toBe("08:05:02");
	});
	it("normalizes time without seconds", () => {
		expect(normalizeTime("9:30")).toBe("09:30:00");
	});
	it("detects no overlap", () => {
		expect(
			detectOverlap([
				{ start: "08:00", end: "09:00" },
				{ start: "09:00", end: "10:00" },
			])
		).toBe(false);
	});
	it("detects overlap", () => {
		expect(
			detectOverlap([
				{ start: "08:00", end: "09:30" },
				{ start: "09:00", end: "10:00" },
			])
		).toBe(true);
	});
	it("willCauseOverlap true", () => {
		const existing = [{ start: "08:00", end: "09:00" }];
		const candidate = { start: "08:30", end: "09:30" };
		expect(willCauseOverlap(existing, candidate)).toBe(
			true
		);
	});
	it("willCauseOverlap false", () => {
		const existing = [{ start: "08:00", end: "09:00" }];
		const candidate = { start: "09:00", end: "10:00" };
		expect(willCauseOverlap(existing, candidate)).toBe(
			false
		);
	});
	it("normalizes day", () => {
		expect(normalizeDay("Lunes")).toBe("lunes");
	});
});
