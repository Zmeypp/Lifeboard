import { readFileSync, writeFileSync, mkdirSync, renameSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { randomBytes, createDecipheriv } from "node:crypto";
import { decodeLinkyReadings, type Reading } from "@/lib/linkyReadings";
import { validCycleDay, parisDate } from "@/lib/energyCycle";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Config = {
    prm: string;
    token: string;
    price: number;
    subscription: number;
    budget: number;
    cycleDay: number;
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
    cycleDay: 1,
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
        cycleDay: c.cycleDay,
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
let busy = false;
let transfer: {
    id: string;
    key: Buffer;
    expires: number;
    attempts: number;
    completed: boolean;
} | null = null;
function configured(
    c: Config,
    body: Record<string, unknown>,
    allowExisting = false,
): Config | null {
    const prm =
        typeof body.prm === "string" && body.prm
            ? body.prm
            : allowExisting
              ? c.prm
              : "";
    const token =
        typeof body.token === "string" && body.token
            ? body.token
            : allowExisting
              ? c.token
              : "";
    const cycleDay = body.cycleDay ?? c.cycleDay;
    if (
        !validCycleDay(cycleDay) ||
        !/^\d{14}$/.test(prm) ||
        !token ||
        token.length > 4096 ||
        /[^\x21-\x7e]/.test(token) ||
        ![body.price, body.subscription, body.budget].every(
            (n) =>
                typeof n === "number" &&
                Number.isFinite(n) &&
                n >= 0 &&
                n <= 10000,
        )
    )
        return null;
    return {
        ...c,
        prm,
        token,
        price: body.price as number,
        subscription: body.subscription as number,
        budget: body.budget as number,
        cycleDay,
        ...(prm !== c.prm
            ? { readings: [], lastSync: 0 }
            : token !== c.token || cycleDay !== c.cycleDay
              ? { lastSync: 0 }
              : {}),
    };
}
export async function POST(req: Request) {
    try {
        const raw = await req.text();
        if (raw.length > 20000)
            return json({ error: "Requête trop grande." }, 413);
        const body = JSON.parse(raw);
        if (body.action === "transfer.import") {
            const t = transfer;
            if (
                !t ||
                t.completed ||
                t.expires < Date.now() ||
                t.attempts >= 5 ||
                body.id !== t.id
            )
                return json({ error: "QR code expiré ou déjà utilisé." }, 403);
            if (busy)
                return json(
                    { error: "Synchronisation en cours. Réessaie." },
                    409,
                );
            if (
                typeof body.nonce !== "string" ||
                !/^[a-f0-9]{24}$/.test(body.nonce) ||
                typeof body.sealed !== "string" ||
                !/^(?:[a-f0-9]{2}){17,9000}$/.test(body.sealed)
            )
                return json({ error: "Transfert invalide." }, 400);
            t.attempts++;
            try {
                const bytes = Buffer.from(body.sealed, "hex");
                const decipher = createDecipheriv(
                    "aes-256-gcm",
                    t.key,
                    Buffer.from(body.nonce, "hex"),
                );
                decipher.setAAD(Buffer.from("lifeboard-energy-v1:" + t.id));
                decipher.setAuthTag(bytes.subarray(-16));
                const plain = Buffer.concat([
                    decipher.update(bytes.subarray(0, -16)),
                    decipher.final(),
                ]);
                const c = configured(
                    read(),
                    JSON.parse(plain.toString("utf8")),
                );
                if (!c) return json({ error: "Configuration invalide." }, 400);
                save(c);
                t.key.fill(0);
                t.completed = true;
                return json({ ok: true });
            } catch {
                return json({ error: "Transfert non authentifié." }, 403);
            }
        }
        if (!local(req))
            return json(
                {
                    error: "Configuration disponible uniquement sur l’écran LifeBoard.",
                },
                403,
            );
        if (body.action === "transfer.create") {
            if (transfer) transfer.key.fill(0);
            transfer = {
                id: randomBytes(16).toString("hex"),
                key: randomBytes(32),
                expires: Date.now() + 5 * 60000,
                attempts: 0,
                completed: false,
            };
            return json({
                type: "lifeboard-energy-transfer",
                version: 1,
                id: transfer.id,
                key: transfer.key.toString("hex"),
                expires: transfer.expires,
            });
        }
        if (body.action === "transfer.status") {
            return json({
                completed:
                    !!transfer && transfer.id === body.id && transfer.completed,
                expired:
                    !transfer ||
                    transfer.id !== body.id ||
                    transfer.expires < Date.now() ||
                    transfer.attempts >= 5,
            });
        }
        if (body.action === "transfer.cancel") {
            if (transfer && transfer.id === body.id) {
                transfer.key.fill(0);
                transfer = null;
            }
            return json({ ok: true });
        }
        let c = read();
        if (body.action === "read") return json(publicData(c));
        if (body.action === "save") {
            if (busy) return json({ error: "Synchronisation en cours." }, 409);
            const next = configured(c, body, true);
            if (!next)
                return json({ error: "PRM, jeton ou tarifs invalides." }, 400);
            c = next;
            save(c);
            return json(publicData(c));
        }
        if (body.action !== "refresh" || !c.token || !c.prm)
            return json({ error: "Configure d’abord ton compteur." }, 400);
        if (busy) return json({ error: "Synchronisation en cours." }, 409);
        if (Date.now() - c.lastSync < 6 * 3600000) return json(publicData(c));
        busy = true;
        try {
            const date = parisDate();
            const start = new Date(date + "T12:00:00Z");
            start.setUTCDate(start.getUTCDate() - 32);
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
            const readings = decodeLinkyReadings(
                await r.json(),
                c.prm,
                start.toISOString().slice(0, 10),
                date,
            );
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
