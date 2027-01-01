import { describe, expect, it } from "vitest";
import { excelDate } from "@/lib/files/readFile";
import { readDay } from "@/lib/gains";
import { readDate } from "@/lib/tdsCheck";

describe("a date with a time in an Excel file", () => {
  it("an afternoon is the same day, not the next one", () => { expect(excelDate(46357.75)).toBe("2026-12-01 18:00"); expect(excelDate(46357.4)).toBe("2026-12-01 09:36"); expect(excelDate(46357)).toBe("2026-12-01"); expect(excelDate(0.5)).toBe("12:00"); });
  it("and the day is read from it everywhere a day is asked for", () => { expect(readDay("2026-12-01 18:00")).toBe("2026-12-01"); expect(readDate("2026-12-01 18:00")).toBe("2026-12-01"); });
});
