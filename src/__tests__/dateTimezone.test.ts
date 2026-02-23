import { getDateInTimezone } from "../utils/dateTimezone";

describe("getDateInTimezone", () => {
    it("returns YYYY-MM-DD format for fixed date", () => {
        const fixedDate = new Date("2025-03-15T12:00:00Z");
        const result = getDateInTimezone("UTC", fixedDate);
        expect(result).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(result).toBe("2025-03-15");
    });

    it("returns YYYY-MM-DD format for Europe/Moscow", () => {
        const fixedDate = new Date("2025-03-15T21:00:00Z");
        const result = getDateInTimezone("Europe/Moscow", fixedDate);
        expect(result).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });
});
