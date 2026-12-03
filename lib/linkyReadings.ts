export type Reading = { date: string; kwh: number };

const object = (v: unknown): v is Record<string, unknown> =>
    typeof v === "object" && v !== null && !Array.isArray(v);

// Enedis Mesure synchrone V2: global daily active energy, not indexes or power.
export function decodeLinkyReadings(
    raw: unknown,
    expectedPrm: string,
    start: string,
    end: string,
): Reading[] {
    if (
        !object(raw) ||
        raw.idPrm !== expectedPrm ||
        raw.pas !== "P1D" ||
        raw.typeValeur !== "GLOBALE" ||
        raw.modeCalcul !== "DIFF.INDEX" ||
        !Array.isArray(raw.grandeur)
    )
        return [];

    const readings = new Map<string, number>();
    for (const series of raw.grandeur) {
        if (
            !object(series) ||
            series.grandeurMetier !== "CONS" ||
            series.grandeurPhysique !== "EA"
        )
            continue;
        const unit =
            typeof series.unite === "string" ? series.unite.toLowerCase() : "";
        if (!["wh", "kwh"].includes(unit) || !Array.isArray(series.points))
            return [];
        for (const point of series.points) {
            if (
                !object(point) ||
                typeof point.d !== "string" ||
                !/^\d{4}-\d{2}-\d{2}$/.test(point.d)
            )
                return [];
            const date = point.d;
            if (date < start || date >= end) continue;
            if (
                typeof point.v !== "number" &&
                !(
                    typeof point.v === "string" &&
                    /^\d+(?:\.\d+)?$/.test(point.v)
                )
            )
                return [];
            const value = Number(point.v);
            if (!Number.isFinite(value) || value < 0) return [];
            const kwh = unit === "wh" ? value / 1000 : value;
            if (readings.has(date) && readings.get(date) !== kwh) return [];
            readings.set(date, kwh);
        }
    }
    return [...readings]
        .map(([date, kwh]) => ({ date, kwh }))
        .sort((a, b) => a.date.localeCompare(b.date));
}
