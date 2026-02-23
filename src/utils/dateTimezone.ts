/** Returns current date in YYYY-MM-DD format for the given timezone. */
export function getDateInTimezone(timezone: string, date: Date = new Date()): string {
    const formatter = new Intl.DateTimeFormat("en-CA", {
        timeZone: timezone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    });

    return formatter.format(date);
}
