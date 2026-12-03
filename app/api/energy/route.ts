import { readFileSync, writeFileSync, mkdirSync, renameSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Reading = { date: string; kwh: number };
type Config = {
    prm: string;
    token: string;
    price: number;
    subscription: number;
    budget: number;
    readings: Reading[];
    lastSync: number;
};
const dir = join(homedir(), ".lifeboard-energy"),
    file = join(dir, "config.json");
const defaults: Config = {
    prm: "",
    token: "",
    price: 0,
    subscription: 0,
    budget: 0,
    readings: [],
    lastSync: 0,
};
const read = (): Config => {
    try {
        return { ...defaults, ...JSON.parse(readFileSync(file, "utf8")) };
    } catch (e) {
        if ((e as NodeJS.ErrnoException).code === "ENOENT") return defaults;
        throw e;
    }
};
function save(c: Config) {
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    writeFileSync(file + ".tmp", JSON.stringify(c), { mode: 0o600 });
    renameSync(file + ".tmp", file);
}
function publicData(c: Config) {
    return {
        configured: !!c.token && !!c.prm,
        prm: c.prm ? "••••" + c.prm.slice(-4) : "",
        price: c.price,
        subscription: c.subscription,
        budget: c.budget,
        readings: c.readings,
        lastSync: c.lastSync,
    };
}
const json = (data: unknown, status = 200) =>
    Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
function local(req: Request) {
    const host = req.headers.get("host") ?? "";
    return (
        /^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(host) &&
        req.headers.get("origin") === `http://${host}` &&
        req.headers.get("sec-fetch-site") === "same-origin"
    );
}
// Only readings carrying an explicit energy unit are accepted. Never guess Wh vs kWh.
function decode(raw: unknown): Reading[] {
    const readings = new Map<string, number>();
    let conflicting = false;
    function walk(v: unknown, unit?: string) {
        if (Array.isArray(v)) {
            v.forEach((x) => walk(x, unit));
            return;
        }
        if (!v || typeof v !== "object") return;
        const o = v as Record<string, unknown>;
        const u = String(
            o.unite ?? o.unit ?? o.uniteMesure ?? unit ?? "",
        ).toLowerCase();
        const date = String(
            o.date ?? o.dateMesure ?? o.horodate ?? o.dateDebut ?? "",
        ).slice(0, 10);
        const value = o.valeur ?? o.value ?? o.quantite;
        if (
            /^\d{4}-\d{2}-\d{2}$/.test(date) &&
            value !== undefined &&
            ["wh", "kwh", "whr", "kwh", "kwhr"].includes(u)
        ) {
            const n = Number(value);
            if (Number.isFinite(n) && n >= 0) {
                const kwh = n / (u === "wh" || u === "whr" ? 1000 : 1);
                if (readings.has(date) && readings.get(date) !== kwh)
                    conflicting = true;
                readings.set(date, kwh);
            }
        }
        for (const child of Object.values(o))
            if (typeof child === "object") walk(child, u);
    }
    walk(raw);
    return conflicting
        ? []
        : [...readings]
              .map(([date, kwh]) => ({ date, kwh }))
              .sort((a, b) => a.date.localeCompare(b.date));
}
let busy = false;
export async function POST(req: Request) {
    if (!local(req))
        return json(
            {
                error: "Configuration disponible uniquement sur l’écran LifeBoard.",
            },
            403,
        );
    try {
        const body = await req.json();
        let c = read();
        if (body.action === "read") return json(publicData(c));
        if (body.action === "save") {
            if (busy) return json({ error: "Synchronisation en cours." }, 409);
            const prm =
                    typeof body.prm === "string" && body.prm ? body.prm : c.prm,
                token =
                    typeof body.token === "string" && body.token
                        ? body.token
                        : c.token;
            if (
                !/^\d{14}$/.test(prm) ||
                !token ||
                token.length > 4096 ||
                /[\r\n]/.test(token) ||
                ![body.price, body.subscription, body.budget].every(
                    (n) =>
                        typeof n === "number" &&
                        Number.isFinite(n) &&
                        n >= 0 &&
                        n <= 10000,
                )
            )
                return json({ error: "PRM, jeton ou tarifs invalides." }, 400);
            c = {
                ...c,
                prm,
                token,
                price: body.price,
                subscription: body.subscription,
                budget: body.budget,
                ...(prm !== c.prm
                    ? { readings: [], lastSync: 0 }
                    : token !== c.token
                      ? { lastSync: 0 }
                      : {}),
            };
            save(c);
            return json(publicData(c));
        }
        if (body.action !== "refresh" || !c.token || !c.prm)
            return json({ error: "Configure d’abord ton compteur." }, 400);
        if (busy) return json({ error: "Synchronisation en cours." }, 409);
        if (Date.now() - c.lastSync < 6 * 3600000) return json(publicData(c));
        busy = true;
        try {
            const date = new Intl.DateTimeFormat("en-CA", {
                timeZone: "Europe/Paris",
                year: "numeric",
                month: "2-digit",
                day: "2-digit",
            }).format(new Date());
            const start = new Date(date + "T12:00:00Z");
            start.setUTCDate(start.getUTCDate() - 30);
            const url = new URL(
                "https://conso.boris.sh/api/consommation_quotidienne",
            );
            url.search = new URLSearchParams({
                pointId: c.prm,
                dateDebut: start.toISOString().slice(0, 10),
                dateFin: date,
            }).toString();
            const r = await fetch(url, {
                headers: {
                    Authorization: `Bearer ${c.token}`,
                    "User-Agent": "https://github.com/Zmeypp/Lifeboard",
                },
                signal: AbortSignal.timeout(20000),
                cache: "no-store",
            });
            if (!r.ok)
                return json(
                    {
                        error: `Conso API a répondu ${r.status}. Vérifie le consentement, le PRM et le jeton.`,
                    },
                    502,
                );
            const readings = decode(await r.json());
            if (!readings.length)
                return json(
                    {
                        error: "Aucune mesure exploitable reçue. Le format ou les unités de la réponse doivent être vérifiés.",
                    },
                    422,
                );
            c = {
                ...c,
                readings: [
                    ...new Map(
                        [...c.readings, ...readings].map((r) => [r.date, r]),
                    ).values(),
                ].sort((a, b) => a.date.localeCompare(b.date)),
                lastSync: Date.now(),
            };
            save(c);
            return json(publicData(c));
        } finally {
            busy = false;
        }
    } catch {
        return json(
            { error: "Impossible de lire ou synchroniser les données Linky." },
            500,
        );
    }
}
