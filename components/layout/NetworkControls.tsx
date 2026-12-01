"use client";
import { useState } from "react";
import { localSystem } from "@/lib/localSystemClient";
type Wifi = { ssid: string; signal: number; secure: boolean; active: boolean };
type Profile = {
    name: string;
    uuid: string;
    method: string;
    address: string;
    gateway: string;
    dns: string;
    ignoreAutoDns: boolean;
};
export default function NetworkControls({
    onRefresh,
}: {
    onRefresh: () => void;
}) {
    const [networks, setNetworks] = useState<Wifi[]>([]);
    const [profiles, setProfiles] = useState<Profile[]>([]);
    const [selected, setSelected] = useState<Wifi | null>(null);
    const [password, setPassword] = useState("");
    const [profile, setProfile] = useState<Profile | null>(null);
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState("");
    async function scan() {
        setBusy(true);
        setMessage("");
        try {
            const results = await Promise.allSettled([
                localSystem<{ networks: Wifi[] }>("/wifi"),
                localSystem<{ profiles: Profile[] }>("/profiles"),
            ]);
            if (results[0].status === "fulfilled")
                setNetworks(results[0].value.networks);
            if (results[1].status === "fulfilled")
                setProfiles(results[1].value.profiles);
            if (results.every((r) => r.status === "rejected"))
                throw (results[0] as PromiseRejectedResult).reason;
        } catch (e) {
            setMessage(String(e));
        } finally {
            setBusy(false);
        }
    }
    async function connect() {
        if (!selected) return;
        setBusy(true);
        setMessage("Connexion en cours…");
        try {
            await localSystem("/wifi/connect", {
                ssid: selected.ssid,
                password,
            });
            setSelected(null);
            setMessage("Connexion Wi-Fi établie.");
            onRefresh();
            await scan();
        } catch (e) {
            setMessage(String(e));
        } finally {
            setPassword("");
            setBusy(false);
        }
    }
    async function save() {
        if (
            !profile ||
            !window.confirm(
                "Appliquer les réglages ? La connexion peut être interrompue quelques instants.",
            )
        )
            return;
        setBusy(true);
        setMessage("");
        try {
            await localSystem("/network/configure", profile);
            setMessage("Configuration appliquée.");
            onRefresh();
        } catch (e) {
            setMessage(String(e));
        } finally {
            setBusy(false);
        }
    }
    return (
        <div className="space-y-3 rounded-xl border border-white/10 bg-white/5 p-4">
            <h3 className="font-bold">Configurer le réseau dans LifeBoard</h3>
            <p className="text-sm text-slate-400">
                Wi-Fi, DHCP, IPv4 statique et DNS. Les paramètres sont appliqués
                par NetworkManager.
            </p>
            <button
                className="lb-primary"
                disabled={busy}
                onClick={() => void scan()}
            >
                {busy
                    ? "Veuillez patienter…"
                    : "Afficher les réseaux et profils"}
            </button>
            {message && (
                <p role="status" className="text-sm text-amber-200">
                    {message}
                </p>
            )}
            {networks.map((n) => (
                <button
                    key={n.ssid}
                    className="lb-secondary flex w-full justify-between gap-2 text-left"
                    disabled={busy}
                    onClick={() => {
                        setSelected(n);
                        setPassword("");
                    }}
                >
                    <span>
                        {n.ssid} {n.active ? "· Connecté" : ""}
                    </span>
                    <span>
                        {n.secure ? "🔒 " : ""}
                        {n.signal}%
                    </span>
                </button>
            ))}
            {selected && (
                <div className="space-y-2">
                    <p className="font-bold">Connexion à {selected.ssid}</p>
                    {selected.secure && (
                        <input
                            className="input"
                            type="password"
                            autoComplete="off"
                            placeholder="Mot de passe Wi-Fi"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                        />
                    )}
                    <button
                        className="lb-primary"
                        disabled={busy}
                        onClick={() => void connect()}
                    >
                        Se connecter
                    </button>
                </div>
            )}
            {profiles.map((p) => (
                <button
                    className="lb-secondary w-full text-left"
                    key={p.uuid}
                    onClick={() =>
                        setProfile({
                            ...p,
                            address: p.address === "--" ? "" : p.address,
                            gateway: p.gateway === "--" ? "" : p.gateway,
                            dns: p.dns === "--" ? "" : p.dns,
                        })
                    }
                >
                    Modifier {p.name}
                </button>
            ))}
            {profile && (
                <div className="space-y-2">
                    <label className="block text-sm">
                        Mode IPv4
                        <select
                            className="lb-select mt-1 w-full"
                            value={profile.method}
                            onChange={(e) =>
                                setProfile({
                                    ...profile,
                                    method: e.target.value,
                                })
                            }
                        >
                            <option value="auto">Automatique (DHCP)</option>
                            <option value="manual">Statique</option>
                        </select>
                    </label>
                    {profile.method === "manual" && (
                        <>
                            <input
                                aria-label="Adresse IPv4"
                                className="input"
                                placeholder="192.168.1.20/24"
                                value={profile.address}
                                onChange={(e) =>
                                    setProfile({
                                        ...profile,
                                        address: e.target.value,
                                    })
                                }
                            />
                            <input
                                aria-label="Passerelle"
                                className="input"
                                placeholder="192.168.1.1"
                                value={profile.gateway}
                                onChange={(e) =>
                                    setProfile({
                                        ...profile,
                                        gateway: e.target.value,
                                    })
                                }
                            />
                        </>
                    )}
                    <label className="block text-sm">
                        DNS IPv4 (vide = automatique)
                        <input
                            className="input mt-1"
                            value={profile.dns}
                            onChange={(e) =>
                                setProfile({ ...profile, dns: e.target.value })
                            }
                            placeholder="1.1.1.1, 8.8.8.8"
                        />
                    </label>
                    <button
                        className="lb-primary"
                        disabled={busy}
                        onClick={() => void save()}
                    >
                        Appliquer les réglages
                    </button>
                </div>
            )}
        </div>
    );
}
