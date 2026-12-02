import { randomBytes, timingSafeEqual } from "node:crypto";
import { readFileSync, writeFileSync, renameSync, mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import {
    validCompanionOperation,
    type CompanionOperation,
    type CompanionSnapshot,
} from "@/lib/mobileCompanion";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const dir = join(homedir(), ".lifeboard-companion");
const file = join(dir, "state.json");
type State = {
    token: string;
    kioskKey?: string;
    snapshot: CompanionSnapshot | null;
    pending: CompanionOperation[];
    applied: string[];
};
function read(): State {
    try {
        return JSON.parse(readFileSync(file, "utf8"));
    } catch (e) {
        if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
        return {
            token: randomBytes(32).toString("hex"),
            snapshot: null,
            pending: [],
            applied: [],
        };
    }
}
function save(s: State) {
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    const temp = `${file}.tmp`;
    writeFileSync(temp, JSON.stringify(s), { mode: 0o600 });
    renameSync(temp, file);
}
const response = (data: unknown, status = 200) =>
    Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
function local(req: Request) {
    const host = req.headers.get("host") ?? "";
    return (
        /^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(host) &&
        req.headers.get("origin") === `http://${host}` &&
        req.headers.get("sec-fetch-site") === "same-origin"
    );
}
function authorized(req: Request, s: State) {
    const value = req.headers.get("authorization") ?? "";
    const expected = `Bearer ${s.token}`;
    const actual = Buffer.from(value),
        wanted = Buffer.from(expected);
    return actual.length === wanted.length && timingSafeEqual(actual, wanted);
}
function authorizeKiosk(req: Request, s: State) {
    if (!local(req)) return false;
    const key = req.headers.get("x-lifeboard-kiosk-key") ?? "";
    if (!/^[a-f0-9]{64}$/.test(key)) return false;
    if (!s.kioskKey) {
        s.kioskKey = key;
        return true;
    }
    return timingSafeEqual(Buffer.from(key), Buffer.from(s.kioskKey));
}
export function GET(req: Request) {
    try {
        const s = read();
        if (!authorized(req, s))
            return response({ error: "Unauthorized" }, 401);
        return response({ snapshot: s.snapshot, pending: s.pending });
    } catch {
        return response({ error: "Unavailable" }, 503);
    }
}
export async function POST(req: Request) {
    try {
        const raw = await req.text();
        if (raw.length > 2_000_000)
            return response({ error: "Payload too large" }, 413);
        const body = JSON.parse(raw);
        const s = read();
        if (body.action === "pair" || body.action === "rotate") {
            if (!authorizeKiosk(req, s))
                return response({ error: "Local screen required" }, 403);
            if (body.action === "rotate")
                s.token = randomBytes(32).toString("hex");
            save(s);
            return response({ token: s.token });
        }
        if (body.action === "publish") {
            const first = !s.kioskKey;
            if (!authorizeKiosk(req, s))
                return response({ error: "Local screen required" }, 403);
            const snap = body.snapshot;
            if (
                !snap ||
                !Array.isArray(snap.shopping) ||
                !Array.isArray(snap.tasks) ||
                !Array.isArray(snap.meals) ||
                !Array.isArray(snap.wishes) ||
                !Array.isArray(body.ack)
            )
                return response({ error: "Invalid snapshot" }, 400);
            const ids = new Set(
                body.ack.filter((x: unknown) => typeof x === "string"),
            );
            const acknowledged = s.pending.filter((x) => ids.has(x.id));
            s.applied = [...s.applied, ...acknowledged.map((x) => x.id)].slice(
                -10000,
            );
            s.pending = s.pending.filter((x) => !ids.has(x.id));
            const changed =
                !s.snapshot ||
                JSON.stringify({ ...snap, updatedAt: s.snapshot.updatedAt }) !==
                    JSON.stringify(s.snapshot);
            if (changed) s.snapshot = { ...snap, updatedAt: Date.now() };
            if (changed || acknowledged.length || first) save(s);
            return response({ pending: s.pending });
        }
        if (!authorized(req, s))
            return response({ error: "Unauthorized" }, 401);
        if (
            body.action !== "operations" ||
            !Array.isArray(body.operations) ||
            body.operations.length > 200 ||
            !body.operations.every(validCompanionOperation)
        )
            return response({ error: "Invalid operations" }, 400);
        const existing = new Set([...s.applied, ...s.pending.map((x) => x.id)]);
        const fresh: CompanionOperation[] = body.operations.filter(
            (op: CompanionOperation) => {
                if (existing.has(op.id)) return false;
                existing.add(op.id);
                return true;
            },
        );
        if (s.pending.length + fresh.length > 5000)
            return response({ error: "Queue full" }, 503);
        s.pending.push(...fresh);
        save(s);
        return response({
            accepted: body.operations.map((x: CompanionOperation) => x.id),
            snapshot: s.snapshot,
            pending: s.pending,
        });
    } catch {
        return response({ error: "Invalid request or unavailable" }, 400);
    }
}
