/** Parses a coefficient string to a number. Handles formats: "1.5", "1,5", "-2", "abc" → null, "" → null. */
export function parseCoefficient(value: string): number | null {
    const normalized = value.trim().replace(",", ".");
    const firstNumberMatch = normalized.match(/-?\d+(\.\d+)?/);
    if (!firstNumberMatch) {
        return null;
    }

    const parsed = Number(firstNumberMatch[0]);
    if (Number.isNaN(parsed)) {
        return null;
    }

    return parsed;
}
