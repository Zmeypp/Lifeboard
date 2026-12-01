import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { networkInterfaces } from "node:os";
import { readFile, access } from "node:fs/promises";
import { constants } from "node:fs";

export const NETWORK_EDITOR = "/usr/bin/nm-connection-editor";

export type NetworkStatus = {
    interface: string | null;
    type: "wifi" | "ethernet" | "other" | "none";
    name: string | null;
    signal: number | null;
    address: string | null;
    gateway: string | null;
    dns: string[];
    hasDefaultRoute: boolean | null;
    connectivity:
        "online" | "dns-error" | "github-error" | "offline" | "unknown";
    resolved: boolean | null;
    githubReachable: boolean | null;
    editorAvailable: boolean;
    checkedAt: string;
};

const exec = promisify(execFile);
async function command(program: string, args: string[], timeout = 2500) {
    try {
        const { stdout } = await exec(program, args, {
            timeout,
            maxBuffer: 128 * 1024,
            env: { ...process.env, LC_ALL: "C" },
        });
        return stdout.trim();
    } catch {
        return null;
    }
}

// nmcli -t --escape yes escapes both colons and backslashes.
export function splitNmcli(line: string): string[] {
    const fields = [""];
    let escaped = false;
    for (const char of line) {
        if (escaped) {
            fields[fields.length - 1] += char;
            escaped = false;
        } else if (char === "\\") escaped = true;
        else if (char === ":") fields.push("");
        else fields[fields.length - 1] += char;
    }
    if (escaped) fields[fields.length - 1] += "\\";
    return fields;
}

type Route = { dev?: string; gateway?: string; metric?: number };
function routes(value: string | null): Route[] {
    try {
        const result = JSON.parse(value ?? "[]");
        return Array.isArray(result) ? result : [];
    } catch {
        return [];
    }
}

export async function nativeEditorAvailable() {
    if (
        process.platform !== "linux" ||
        !(process.env.DISPLAY || process.env.WAYLAND_DISPLAY)
    )
        return false;
    try {
        await access(NETWORK_EDITOR, constants.X_OK);
        return true;
    } catch {
        return false;
    }
}

async function getStatus(): Promise<NetworkStatus> {
    const [devices, ipv4, ipv6, resolv, editorAvailable] = await Promise.all([
        command("nmcli", [
            "-t",
            "--escape",
            "yes",
            "-f",
            "DEVICE,TYPE,STATE,CONNECTION",
            "device",
            "status",
        ]),
        command("ip", ["-j", "-4", "route", "show", "default"]),
        command("ip", ["-j", "-6", "route", "show", "default"]),
        readFile("/etc/resolv.conf", "utf8").catch(() => ""),
        nativeEditorAvailable(),
    ]);
    const route = [
        ...routes(ipv4).sort((a, b) => (a.metric ?? 0) - (b.metric ?? 0)),
        ...routes(ipv6).sort((a, b) => (a.metric ?? 0) - (b.metric ?? 0)),
    ].find((r) => r.dev);
    const deviceRows = (devices ?? "").split("\n").map(splitNmcli);
    let interfaces: ReturnType<typeof networkInterfaces> = {};
    let interfacesReadable = true;
    try {
        interfaces = networkInterfaces();
    } catch {
        interfacesReadable = false;
    }
    const routeReadable = ipv4 !== null || ipv6 !== null;
    const active = deviceRows.filter(
        (d) => d[2] === "connected" && ["wifi", "ethernet"].includes(d[1]),
    );
    const iface =
        route?.dev ??
        active[0]?.[0] ??
        Object.keys(interfaces).find((name) =>
            interfaces[name]?.some(
                (entry) =>
                    !entry.internal && !entry.address.startsWith("fe80:"),
            ),
        ) ??
        null;
    const row = deviceRows.find((d) => d[0] === iface);
    const type: NetworkStatus["type"] = !iface
        ? "none"
        : row?.[1] === "wifi" || /^(wlan|wlp|wlx)/.test(iface)
          ? "wifi"
          : row?.[1] === "ethernet" || /^(eth|en)/.test(iface)
            ? "ethernet"
            : "other";
    const addresses = iface ? (interfaces[iface] ?? []) : [];
    const address =
        addresses.find((a) => !a.internal && a.family === "IPv4")?.address ??
        addresses.find(
            (a) =>
                !a.internal &&
                a.family === "IPv6" &&
                !a.address.startsWith("fe80:"),
        )?.address ??
        null;
    let name = row?.[3] && row[3] !== "--" ? row[3] : null;
    let signal: number | null = null;
    const [wifi, deviceDns, resolvedOutput] = await Promise.all([
        type === "wifi" && iface
            ? command("nmcli", [
                  "-t",
                  "--escape",
                  "yes",
                  "-f",
                  "IN-USE,SSID,SIGNAL",
                  "device",
                  "wifi",
                  "list",
                  "ifname",
                  iface,
                  "--rescan",
                  "no",
              ])
            : Promise.resolve(null),
        iface
            ? command("nmcli", [
                  "-t",
                  "--escape",
                  "yes",
                  "-f",
                  "IP4.DNS,IP6.DNS",
                  "device",
                  "show",
                  iface,
              ])
            : Promise.resolve(null),
        route || address
            ? command("getent", ["ahosts", "github.com"], 4000)
            : Promise.resolve(null),
    ]);
    const connectedWifi = wifi
        ?.split("\n")
        .map(splitNmcli)
        .find((r) => r[0] === "*");
    if (connectedWifi) {
        if (connectedWifi[1]) name = connectedWifi[1];
        const strength = Number(connectedWifi[2]);
        if (connectedWifi[2] && Number.isFinite(strength))
            signal = Math.min(100, Math.max(0, strength));
    }
    const managedDns = (deviceDns ?? "")
        .split("\n")
        .map(splitNmcli)
        .filter((row) => /^IP[46]\.DNS/.test(row[0]) && row[1])
        .map((row) => row[1]);
    const dns = [
        ...new Set(
            managedDns.length
                ? managedDns
                : resolv
                      .split("\n")
                      .map((line) => line.match(/^\s*nameserver\s+(\S+)/)?.[1])
                      .filter((v): v is string => Boolean(v)),
        ),
    ];
    const resolved = route || address ? Boolean(resolvedOutput) : null;
    let githubReachable: boolean | null = null;
    if (resolved) {
        try {
            const response = await fetch("https://github.com/", {
                method: "HEAD",
                cache: "no-store",
                redirect: "manual",
                signal: AbortSignal.timeout(4500),
            });
            githubReachable = response.status >= 200 && response.status < 400;
        } catch {
            githubReachable = false;
        }
    }
    const connectivity: NetworkStatus["connectivity"] = githubReachable
        ? "online"
        : !route && !address
          ? interfacesReadable || devices !== null || routeReadable
              ? "offline"
              : "unknown"
          : resolved === false
            ? "dns-error"
            : githubReachable === false
              ? "github-error"
              : "unknown";
    return {
        interface: iface,
        type,
        name,
        signal,
        address,
        gateway: route?.gateway ?? null,
        dns,
        hasDefaultRoute: routeReadable ? Boolean(route) : null,
        connectivity,
        resolved,
        githubReachable,
        editorAvailable,
        checkedAt: new Date().toISOString(),
    };
}

let cached: NetworkStatus | null = null;
let pending: Promise<NetworkStatus> | null = null;
export function getNetworkStatus(refresh = false): Promise<NetworkStatus> {
    if (pending) return pending;
    const age = cached ? Date.now() - Date.parse(cached.checkedAt) : Infinity;
    if (cached && age < (refresh ? 3000 : 20000))
        return Promise.resolve(cached);
    pending = getStatus()
        .then((result) => {
            cached = result;
            return result;
        })
        .finally(() => {
            pending = null;
        });
    return pending;
}
