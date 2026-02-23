import { parseCoefficient } from "../utils/coefficient";

describe("parseCoefficient", () => {
    it("returns null for empty string", () => {
        expect(parseCoefficient("")).toBeNull();
    });

    it('parses "1.5" to 1.5', () => {
        expect(parseCoefficient("1.5")).toBe(1.5);
    });

    it('parses "1,5" to 1.5', () => {
        expect(parseCoefficient("1,5")).toBe(1.5);
    });

    it('returns null for "abc"', () => {
        expect(parseCoefficient("abc")).toBeNull();
    });

    it('parses "-2" to -2', () => {
        expect(parseCoefficient("-2")).toBe(-2);
    });
});
