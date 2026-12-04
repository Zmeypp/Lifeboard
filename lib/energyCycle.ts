const DAY = 86400000;
const iso = (d: Date) => d.toISOString().slice(0, 10);
const stamp = (d: string) => Date.parse(d + "T00:00:00Z");
export const validCycleDay = (day: unknown): day is number =>
    typeof day === "number" && Number.isInteger(day) && day >= 1 && day <= 31;
export function parisDate(now = new Date()): string {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Europe/Paris",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).formatToParts(now);
    const part = (type: string) => parts.find((p) => p.type === type)?.value;
    return `${part("year")}-${part("month")}-${part("day")}`;
}
export function billingCycle(today: string, day: number) {
    const date = new Date(stamp(today));
    const y = date.getUTCFullYear(),
        m = date.getUTCMonth();
    const target = validCycleDay(day) ? day : 1;
    // Keep the requested day when possible; use the last day in shorter months.
    const boundary = (offset: number) =>
        iso(
            new Date(
                Date.UTC(
                    y,
                    m + offset,
                    Math.min(
                        target,
                        new Date(Date.UTC(y, m + offset + 1, 0)).getUTCDate(),
                    ),
                ),
            ),
        );
    const offset = today < boundary(0) ? -1 : 0;
    const start = boundary(offset),
        end = boundary(offset + 1);
    return {
        start,
        end,
        lastDay: iso(new Date(stamp(end) - DAY)),
        days: (stamp(end) - stamp(start)) / DAY,
        remaining: (stamp(end) - stamp(today)) / DAY,
        elapsed: (stamp(today) - stamp(start)) / DAY,
    };
}
export function energyCycleStats(
    today: string,
    day: number,
    readings: { date: string; kwh: number }[],
    price: number,
    subscription: number,
    budget: number,
) {
    const cycle = billingCycle(today, day);
    const values = new Map(
        readings
            .filter(
                (r) =>
                    r.date >= cycle.start &&
                    r.date < today &&
                    Number.isFinite(r.kwh) &&
                    r.kwh >= 0,
            )
            .map((r) => [r.date, r.kwh]),
    );
    const observed = values.size,
        kwh = [...values.values()].reduce((a, b) => a + b, 0);
    const cost = kwh * price + subscription;
    const projectedKwh = observed ? (kwh / observed) * cycle.days : null;
    const projectedCost =
        projectedKwh === null || price <= 0
            ? null
            : projectedKwh * price + subscription;
    return {
        ...cycle,
        observed,
        kwh,
        cost,
        projectedKwh,
        projectedCost,
        budgetPercent: price > 0 && budget > 0 ? (cost / budget) * 100 : null,
    };
}
