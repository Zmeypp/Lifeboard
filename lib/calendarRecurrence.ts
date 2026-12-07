export type Repeat = "none" | "daily" | "weekly" | "monthly" | "yearly";
export type CalendarEvent = {
    id: string;
    title: string;
    date: string;
    time: string;
    repeat: Repeat;
    interval?: number;
    until?: string;
};
const dayMs = 86400000;
const parse = (date: string) => new Date(date + "T00:00:00Z");
const iso = (date: Date) => date.toISOString().slice(0, 10);
export function validDate(date: unknown): date is string {
    if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date))
        return false;
    const d = parse(date);
    return Number.isFinite(d.getTime()) && iso(d) === date;
}
export const validRepeat = (v: unknown): v is Repeat =>
    typeof v === "string" &&
    ["none", "daily", "weekly", "monthly", "yearly"].includes(v);
export const validInterval = (v: unknown): v is number =>
    typeof v === "number" && Number.isInteger(v) && v >= 1 && v <= 999;
const intervalOf = (e: CalendarEvent) =>
    validInterval(e.interval) ? e.interval : 1;
function occurrence(e: CalendarEvent, n: number): string {
    const d = parse(e.date),
        interval = intervalOf(e);
    if (e.repeat === "none") return e.date;
    if (e.repeat === "daily" || e.repeat === "weekly")
        return iso(
            new Date(
                d.getTime() +
                    n * interval * (e.repeat === "weekly" ? 7 : 1) * dayMs,
            ),
        );
    const month =
        d.getUTCMonth() + n * interval * (e.repeat === "yearly" ? 12 : 1);
    const last = new Date(
        Date.UTC(d.getUTCFullYear(), month + 1, 0),
    ).getUTCDate();
    return iso(
        new Date(
            Date.UTC(d.getUTCFullYear(), month, Math.min(d.getUTCDate(), last)),
        ),
    );
}
export function nextOccurrences(
    e: CalendarEvent,
    from: string,
    limit = 1,
): string[] {
    if (
        !validDate(e.date) ||
        !validDate(from) ||
        !validRepeat(e.repeat) ||
        limit <= 0
    )
        return [];
    if (e.repeat === "none")
        return e.date >= from && (!e.until || e.date <= e.until)
            ? [e.date]
            : [];
    const a = parse(e.date),
        b = parse(from),
        interval = intervalOf(e);
    let n = 0;
    if (e.repeat === "daily" || e.repeat === "weekly")
        n = Math.max(
            0,
            Math.floor(
                (b.getTime() - a.getTime()) /
                    dayMs /
                    (interval * (e.repeat === "weekly" ? 7 : 1)),
            ),
        );
    else
        n = Math.max(
            0,
            Math.floor(
                ((b.getUTCFullYear() - a.getUTCFullYear()) * 12 +
                    b.getUTCMonth() -
                    a.getUTCMonth()) /
                    (interval * (e.repeat === "yearly" ? 12 : 1)),
            ),
        );
    const dates: string[] = [];
    while (dates.length < limit) {
        const date = occurrence(e, n++);
        if (!validDate(date) || (e.until && date > e.until)) break;
        if (date >= from) dates.push(date);
    }
    return dates;
}
export const occurs = (e: CalendarEvent, date: string) =>
    nextOccurrences(e, date, 1)[0] === date;
export function repeatLabel(
    e: Pick<CalendarEvent, "repeat" | "interval" | "until">,
) {
    if (e.repeat === "none") return "Une fois";
    const n = validInterval(e.interval) ? e.interval : 1;
    const unit = {
        daily: "jour",
        weekly: "semaine",
        monthly: "mois",
        yearly: "an",
    }[e.repeat];
    const text =
        n === 1
            ? `Chaque ${e.repeat === "yearly" ? "année" : unit}`
            : `${e.repeat === "weekly" ? "Toutes les" : "Tous les"} ${n} ${unit}${unit === "mois" ? "" : "s"}`;
    return text + (e.until ? ` · jusqu’au ${e.until}` : "");
}
