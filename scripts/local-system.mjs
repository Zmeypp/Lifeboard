// This service must remain bound to loopback. Unlike the dashboard's LAN API,
// its administrative actions are available only to the local kiosk browser.
import http from "node:http";
import { spawn } from "node:child_process";
import { isIP } from "node:net";
import { access, readFile, writeFile, unlink } from "node:fs/promises";
import { constants } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { parseAptStatus, updateAptProgress } from "./apt-progress.mjs";

const port = 3101;
const origins = new Set(["http://localhost:3000", "http://127.0.0.1:3000"]);
const nmcli = "/usr/bin/nmcli";
const apt = "/usr/bin/apt-get";
const pkexec = "/usr/bin/pkexec";
const uuidPattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
let job = { state: "idle", kind: null, message: "", log: "" };
let networkBusy = false;
const bootId = (
    await readFile("/proc/sys/kernel/random/boot_id", "utf8").catch(
        () => "unknown",
    )
).trim();
const systemLock = join(homedir(), `lifeboard-system-${bootId}.lock`);
async function acquireLock(kind) {
    try {
        await writeFile(
            systemLock,
            JSON.stringify({ pid: process.pid, kind }),
            {
                flag: "wx",
                mode: 0o600,
            },
        );
    } catch {
        throw new Error(
            "Une opération LifeBoard ou système est déjà en cours.",
        );
    }
}
async function releaseLock() {
    await unlink(systemLock).catch(() => {});
}

async function exists(path) {
    try {
        await access(path, constants.X_OK);
        return true;
    } catch {
        return false;
    }
}

async function wifiRadioStatus() {
    const raw = await run(nmcli, ["-t", "-f", "WIFI-HW,WIFI", "radio"]);
    const [hardware, radio] = raw.trim().split(":");
    if (
        !["enabled", "disabled"].includes(hardware) ||
        !["enabled", "disabled"].includes(radio)
    ) {
        throw new Error("État du Wi-Fi indisponible.");
    }
    return {
        enabled: radio === "enabled",
        hardwareEnabled: hardware === "enabled",
    };
}

async function setWifiRadio(body) {
    if (typeof body?.enabled !== "boolean")
        throw new Error("État Wi-Fi invalide.");
    await run(nmcli, ["radio", "wifi", body.enabled ? "on" : "off"]);
    return wifiRadioStatus();
}
function run(file, args, { input, timeout = 30000, onOutput } = {}) {
    return new Promise((resolve, reject) => {
        const child = spawn(file, args, {
            shell: false,
            stdio: ["pipe", "pipe", "pipe"],
            env: { ...process.env, LC_ALL: "C" },
        });
        let output = "",
            error = "",
            timer;
        if (timeout) timer = setTimeout(() => child.kill("SIGTERM"), timeout);
        child.stdout.on("data", (d) => {
            const s = d.toString();
            output = (output + s).slice(-200000);
            onOutput?.(s, "stdout");
        });
        child.stderr.on("data", (d) => {
            const s = d.toString();
            error = (error + s).slice(-12000);
            onOutput?.(s, "stderr");
        });
        child.stdin.on("error", () => {});
        child.on("error", (e) => {
            clearTimeout(timer);
            reject(e);
        });
        child.on("close", (code) => {
            clearTimeout(timer);
            if (code === 0) resolve(output.trim());
            else
                reject(
                    new Error(error.trim() || `Commande interrompue (${code})`),
                );
        });
        child.stdin.end(input ?? "");
    });
}
function split(line) {
    const fields = [""];
    let escaped = false;
    for (const c of line) {
        if (escaped) {
            fields[fields.length - 1] += c;
            escaped = false;
        } else if (c === "\\") escaped = true;
        else if (c === ":") fields.push("");
        else fields[fields.length - 1] += c;
    }
    return fields;
}
function cleanText(s, max = 128) {
    return (
        typeof s === "string" &&
        s.length > 0 &&
        s.length <= max &&
        !/[\x00-\x1f\x7f]/.test(s)
    );
}
async function wifi() {
    const [raw, saved] = await Promise.all([
        run(
            nmcli,
            [
                "-t",
                "--escape",
                "yes",
                "-f",
                "IN-USE,SSID,SIGNAL,SECURITY",
                "device",
                "wifi",
                "list",
                "--rescan",
                "auto",
            ],
            { timeout: 20000 },
        ),
        savedWifiProfiles(),
    ]);
    const result = new Map();
    for (const line of raw.split("\n")) {
        const [active, ssid, signal, security] = split(line);
        if (!ssid) continue;
        const item = {
            ssid,
            signal: Number(signal) || 0,
            secure: Boolean(security && security !== "--"),
            active: active === "*",
            saved: saved.some((profile) => profile.ssid === ssid),
        };
        const old = result.get(ssid);
        if (!old || item.active || (!old.active && item.signal > old.signal))
            result.set(ssid, item);
    }
    return [...result.values()].sort(
        (a, b) => Number(b.active) - Number(a.active) || b.signal - a.signal,
    );
}
// Match the actual SSID, not the user-editable connection profile name.
// NetworkManager retains the credentials; never request --show-secrets.
async function savedWifiProfiles() {
    const raw = await run(nmcli, [
        "-t",
        "--escape",
        "yes",
        "-f",
        "UUID,TYPE",
        "connection",
        "show",
    ]);
    const ids = raw
        .split("\n")
        .map(split)
        .filter(
            ([uuid, type]) =>
                uuidPattern.test(uuid) &&
                ["802-11-wireless", "wifi"].includes(type),
        )
        .map(([uuid]) => uuid);
    const profiles = await Promise.all(
        ids.map(async (uuid) => {
            try {
                const value = await run(nmcli, [
                    "-t",
                    "--escape",
                    "yes",
                    "-f",
                    "802-11-wireless.ssid",
                    "connection",
                    "show",
                    "uuid",
                    uuid,
                ]);
                const [field, ssid] = split(value);
                return field === "802-11-wireless.ssid" && ssid
                    ? { uuid, ssid }
                    : null;
            } catch {
                return null;
            }
        }),
    );
    return profiles.filter(Boolean);
}
async function profiles() {
    const raw = await run(nmcli, [
        "-t",
        "--escape",
        "yes",
        "-f",
        "NAME,UUID,TYPE,DEVICE",
        "connection",
        "show",
        "--active",
    ]);
    const active = raw
        .split("\n")
        .map(split)
        .filter(
            (r) =>
                uuidPattern.test(r[1] ?? "") &&
                [
                    "802-11-wireless",
                    "802-3-ethernet",
                    "wifi",
                    "ethernet",
                ].includes(r[2]),
        );
    return Promise.all(
        active.map(async ([name, uuid, type, device]) => {
            const raw = await run(nmcli, [
                "-t",
                "--escape",
                "yes",
                "-f",
                "ipv4.method,ipv4.addresses,ipv4.gateway,ipv4.dns,ipv4.ignore-auto-dns",
                "connection",
                "show",
                "uuid",
                uuid,
            ]);
            const config = Object.fromEntries(raw.split("\n").map(split));
            return {
                name,
                uuid,
                type,
                device,
                method: config["ipv4.method"] ?? "auto",
                address: config["ipv4.addresses"] ?? "",
                gateway: config["ipv4.gateway"] ?? "",
                dns: config["ipv4.dns"] ?? "",
                ignoreAutoDns: config["ipv4.ignore-auto-dns"] === "yes",
            };
        }),
    );
}
async function connect(body) {
    if (!cleanText(body.ssid, 128) || body.ssid.startsWith("-"))
        throw new Error("SSID invalide.");
    if (body.useSaved === true) {
        const saved = (await savedWifiProfiles()).filter(
            (profile) => profile.ssid === body.ssid,
        );
        if (!saved.length)
            throw new Error(
                "Ce réseau n’est plus enregistré. Sélectionne-le de nouveau.",
            );
        for (const profile of saved) {
            try {
                await run(
                    nmcli,
                    ["--wait", "40", "connection", "up", "uuid", profile.uuid],
                    { timeout: 45000 },
                );
                return;
            } catch {
                /* try another matching saved profile if one exists */
            }
        }
        throw new Error(
            "Connexion enregistrée impossible. Vérifie que le réseau est disponible ou saisis le mot de passe s’il a changé.",
        );
    }
    if (
        typeof body.password !== "string" ||
        body.password.length > 128 ||
        /[\x00-\x1f\x7f]/.test(body.password)
    )
        throw new Error("SSID ou mot de passe invalide.");
    // Let NetworkManager request credentials through stdin. Never put a password
    // into the command line, log it, or send it back to the browser.
    try {
        await run(
            nmcli,
            ["--ask", "--wait", "45", "device", "wifi", "connect", body.ssid],
            { input: body.password + "\n", timeout: 55000 },
        );
    } catch {
        throw new Error(
            "Connexion Wi-Fi impossible. Vérifie le mot de passe et la disponibilité du réseau.",
        );
    }
}
async function configure(body) {
    if (
        !uuidPattern.test(body.uuid ?? "") ||
        !["auto", "manual"].includes(body.method)
    )
        throw new Error("Profil réseau invalide.");
    const current = (await profiles()).find((p) => p.uuid === body.uuid);
    if (!current) throw new Error("Le profil doit être actif.");
    const dns =
        typeof body.dns === "string"
            ? body.dns.split(/[ ,;]+/).filter(Boolean)
            : [];
    if (dns.length > 4 || dns.some((d) => isIP(d) !== 4))
        throw new Error("Adresses DNS IPv4 invalides.");
    let address = "",
        gateway = "";
    if (body.method === "manual") {
        if (
            typeof body.address !== "string" ||
            typeof body.gateway !== "string"
        )
            throw new Error("Adresse et passerelle nécessaires.");
        const parts = body.address.split("/");
        const prefix = Number(parts[1]);
        if (
            parts.length !== 2 ||
            isIP(parts[0]) !== 4 ||
            !/^\d+$/.test(parts[1]) ||
            prefix < 1 ||
            prefix > 32 ||
            isIP(body.gateway) !== 4
        )
            throw new Error("Adresse IPv4/CIDR ou passerelle invalide.");
        address = body.address;
        gateway = body.gateway;
    }
    await run(nmcli, [
        "connection",
        "modify",
        "uuid",
        body.uuid,
        "ipv4.method",
        body.method,
        "ipv4.addresses",
        address,
        "ipv4.gateway",
        gateway,
        "ipv4.dns",
        dns.join(","),
        "ipv4.ignore-auto-dns",
        dns.length ? "yes" : "no",
    ]);
    try {
        await run(
            nmcli,
            ["--wait", "30", "connection", "up", "uuid", body.uuid],
            { timeout: 40000 },
        );
    } catch {
        // Restore the previous connection profile if activation fails, so a bad
        // static address or gateway does not strand a previously working link.
        const previous = (value) => (value === "--" ? "" : value);
        try {
            await run(nmcli, [
                "connection",
                "modify",
                "uuid",
                body.uuid,
                "ipv4.method",
                current.method,
                "ipv4.addresses",
                previous(current.address),
                "ipv4.gateway",
                previous(current.gateway),
                "ipv4.dns",
                previous(current.dns),
                "ipv4.ignore-auto-dns",
                current.ignoreAutoDns ? "yes" : "no",
            ]);
            await run(
                nmcli,
                ["--wait", "30", "connection", "up", "uuid", body.uuid],
                { timeout: 40000 },
            );
        } catch {
            throw new Error(
                "La reconnexion a échoué et le profil précédent n’a pas pu être réactivé.",
            );
        }
        throw new Error(
            "La reconnexion a échoué. Le profil précédent a été rétabli.",
        );
    }
}
async function packageList() {
    const output = await run(apt, ["-s", "upgrade"], { timeout: 30000 });
    const packages = output
        .split("\n")
        .filter((l) => l.startsWith("Inst "))
        .map((l) => l.split(/\s+/)[1])
        .filter(Boolean);
    const os = await readFile("/etc/os-release", "utf8").catch(() => "");
    return {
        packages: [...new Set(packages)],
        os: os.match(/^PRETTY_NAME="?([^"\n]+)"?$/m)?.[1] ?? "Linux",
        adminAvailable: await exists(pkexec),
        rebootRecommended: await access("/var/run/reboot-required")
            .then(() => true)
            .catch(() => false),
    };
}
async function startJob(kind) {
    if (job.state === "running")
        throw new Error("Une opération système est déjà en cours.");
    if (!(await exists(pkexec)))
        throw new Error(
            "Autorisation système indisponible : pkexec n’est pas installé.",
        );
    await acquireLock("os");
    job = {
        state: "running",
        kind,
        message: "Autorisation système puis mise à jour…",
        log: "",
        progress: {
            phase: "authorization",
            downloadPercent: null,
            installPercent: null,
            detail: "",
        },
    };
    const args =
        kind === "refresh"
            ? [apt, "-o", "APT::Status-Fd=2", "update"]
            : [
                  apt,
                  "-o",
                  "APT::Status-Fd=2",
                  "-y",
                  "-o",
                  "Dpkg::Options::=--force-confold",
                  "upgrade",
              ];
    let statusBuffer = "";
    function appendLog(s) {
        job = { ...job, log: (job.log + s).slice(-100000) };
    }
    function consumeStatus(s, flush = false) {
        statusBuffer += s;
        const parts = statusBuffer.split(/[\r\n]+/);
        statusBuffer = flush ? "" : (parts.pop() ?? "");
        if (flush && parts.at(-1) === "") parts.pop();
        for (const line of parts) {
            if (!line) continue;
            const status = parseAptStatus(line);
            if (status) {
                const progress = updateAptProgress(job.progress, status);
                job = {
                    ...job,
                    progress,
                    message:
                        progress.phase === "install"
                            ? "Installation des paquets…"
                            : "Téléchargement des paquets…",
                };
            } else appendLog(line + "\n");
        }
    }
    // No unattended elevation, no sudoers edits, and no shell interpolation.
    void run(pkexec, args, {
        timeout: 0,
        onOutput: (s, stream) => {
            if (stream === "stderr") consumeStatus(s);
            else {
                appendLog(s);
                if (
                    job.progress.phase === "authorization" &&
                    /Reading package lists|Building dependency tree|Get:|Preparing to unpack/.test(
                        s,
                    )
                )
                    job = {
                        ...job,
                        message: "Préparation des paquets…",
                        progress: { ...job.progress, phase: "preparing" },
                    };
            }
        },
    })
        .then(() => {
            consumeStatus("", true);
            job = {
                ...job,
                state: "success",
                progress: {
                    ...job.progress,
                    phase: "complete",
                    ...(kind === "install"
                        ? { installPercent: 100 }
                        : { downloadPercent: 100 }),
                },
                message:
                    kind === "refresh"
                        ? "Liste des paquets actualisée."
                        : "Mises à jour installées. Un redémarrage est recommandé.",
            };
        })
        .catch(() => {
            consumeStatus("", true);
            job = {
                ...job,
                state: "error",
                message:
                    "Opération refusée ou interrompue. Vérifie les détails et les autorisations du système.",
            };
        })
        .finally(releaseLock);
}
async function jsonBody(req) {
    let data = "";
    for await (const chunk of req) {
        data += chunk;
        if (data.length > 16000) throw new Error("Requête trop volumineuse.");
    }
    return JSON.parse(data || "{}");
}
const server = http.createServer(async (req, res) => {
    const origin = req.headers.origin;
    function send(code, value) {
        res.writeHead(code, {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "no-store",
            ...(origins.has(origin)
                ? { "Access-Control-Allow-Origin": origin, Vary: "Origin" }
                : {}),
        });
        res.end(JSON.stringify(value));
    }
    // Reject non-kiosk browser requests, including DNS-rebinding hostnames.
    if (req.headers.host !== `127.0.0.1:${port}` || !origins.has(origin)) {
        send(403, { error: "Réservé au navigateur local LifeBoard." });
        return;
    }
    if (req.method === "OPTIONS") {
        res.writeHead(204, {
            "Access-Control-Allow-Origin": origin,
            "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
            "Access-Control-Allow-Headers": "Content-Type",
            Vary: "Origin",
        });
        res.end();
        return;
    }
    try {
        const path = req.url;
        if (req.method === "GET") {
            if (path === "/health") {
                send(200, {
                    networkAvailable: await exists(nmcli),
                    aptAvailable: await exists(apt),
                    adminAvailable: await exists(pkexec),
                });
                return;
            }
            if (path === "/wifi") {
                send(200, { networks: await wifi() });
                return;
            }
            if (path === "/wifi/radio") {
                send(200, await wifiRadioStatus());
                return;
            }
            if (path === "/profiles") {
                send(200, { profiles: await profiles() });
                return;
            }
            if (path === "/os") {
                send(200, await packageList());
                return;
            }
            if (path === "/job") {
                send(200, job);
                return;
            }
        }
        if (
            req.method === "POST" &&
            req.headers["content-type"]?.startsWith("application/json")
        ) {
            const body = await jsonBody(req);
            if (
                path === "/wifi/connect" ||
                path === "/network/configure" ||
                path === "/wifi/radio"
            ) {
                if (networkBusy || job.state === "running")
                    throw new Error(
                        "Une autre opération système est en cours.",
                    );
                networkBusy = true;
                let ownsLock = false;
                let result = { ok: true };
                try {
                    await acquireLock("network");
                    ownsLock = true;
                    if (path === "/wifi/radio")
                        result = await setWifiRadio(body);
                    else if (path === "/wifi/connect") await connect(body);
                    else await configure(body);
                } finally {
                    if (ownsLock) await releaseLock();
                    networkBusy = false;
                }
                send(200, result);
                return;
            }
            if (path === "/os/refresh" || path === "/os/install") {
                if (networkBusy)
                    throw new Error("Une modification réseau est en cours.");
                await startJob(path === "/os/refresh" ? "refresh" : "install");
                send(202, { ok: true });
                return;
            }
        }
        send(404, { error: "Action indisponible." });
    } catch (error) {
        send(400, {
            error:
                error instanceof Error
                    ? error.message
                    : "Opération impossible.",
        });
    }
});
server.on("error", (error) => {
    console.error("LifeBoard : service local indisponible", error.message);
    process.exitCode = 1;
});
server.listen(port, "127.0.0.1", () =>
    console.log("LifeBoard : réglages locaux disponibles."),
);
