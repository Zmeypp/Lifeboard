"use client";
import { useI18n } from "@/components/i18n/LanguageProvider";
import { useEffect, useRef, useState } from "react";
import { Wifi as WifiIcon, WifiOff, LoaderCircle } from "lucide-react";
import { localSystem } from "@/lib/localSystemClient";
type Wifi = {
    ssid: string;
    signal: number;
    secure: boolean;
    active: boolean;
    saved?: boolean;
};
type Radio = { enabled: boolean; hardwareEnabled: boolean };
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
    const { tr } = useI18n();
    const [networks, setNetworks] = useState<Wifi[]>([]);
    const [profiles, setProfiles] = useState<Profile[]>([]);
    const [selected, setSelected] = useState<Wifi | null>(null);
    const [password, setPassword] = useState("");
    const [savedFailed, setSavedFailed] = useState(false);
    const [profile, setProfile] = useState<Profile | null>(null);
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState("");
    const [radio, setRadio] = useState<Radio | null>(null);
    const [radioError, setRadioError] = useState("");
    const [radioBusy, setRadioBusy] = useState(false);
    const changingRadio = useRef(false);
    const radioVersion = useRef(0);
    useEffect(() => {
        let alive = true;
        async function refresh() {
            if (changingRadio.current) return;
            const version = radioVersion.current;
            try {
                const next = await localSystem<Radio>("/wifi/radio");
                if (
                    alive &&
                    !changingRadio.current &&
                    version === radioVersion.current
                ) {
                    setRadio(next);
                    setRadioError("");
                }
            } catch (e) {
                if (
                    alive &&
                    !changingRadio.current &&
                    version === radioVersion.current
                )
                    setRadioError(e instanceof Error ? e.message : String(e));
            }
        }
        void refresh();
        const timer = setInterval(refresh, 5000);
        return () => {
            alive = false;
            clearInterval(timer);
        };
    }, []);
    async function toggleRadio() {
        if (!radio || busy || changingRadio.current) return;
        changingRadio.current = true;
        radioVersion.current++;
        setRadioBusy(true);
        setRadioError("");
        setMessage("");
        try {
            const next = await localSystem<Radio>("/wifi/radio", {
                enabled: !radio.enabled,
            });
            setRadio(next);
            setNetworks([]);
            setProfiles([]);
            setSelected(null);
            setSavedFailed(false);
            setProfile(null);
            setPassword("");
            setMessage(
                next.enabled
                    ? tr("Wi-Fi activé. Reconnexion automatique au réseau enregistré si disponible.")
                    : tr("Wi-Fi désactivé. LifeBoard reste accessible sur localhost."),
            );
            onRefresh();
        } catch (e) {
            setRadioError(e instanceof Error ? e.message : String(e));
        } finally {
            changingRadio.current = false;
            setRadioBusy(false);
        }
    }
    async function scan() {
        if (changingRadio.current) return;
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
    async function connect(network: Wifi, useSaved = false) {
        if (changingRadio.current || busy) return;
        setBusy(true);
        setMessage(tr("Connexion en cours…"));
        try {
            await localSystem("/wifi/connect", {
                ssid: network.ssid,
                ...(useSaved ? { useSaved: true } : { password }),
            });
            setSelected(null);
            setSavedFailed(false);
            onRefresh();
            await scan();
            setMessage(tr("Connexion Wi-Fi établie."));
        } catch (e) {
            setMessage(String(e));
            if (useSaved) setSavedFailed(true);
        } finally {
            setPassword("");
            setBusy(false);
        }
    }
    async function save() {
        if (
            !profile ||
            changingRadio.current ||
            !window.confirm(
                tr("Appliquer les réglages ? La connexion peut être interrompue quelques instants."),
            )
        )
            return;
        setBusy(true);
        setMessage("");
        try {
            await localSystem("/network/configure", profile);
            setMessage(tr("Configuration appliquée."));
            onRefresh();
        } catch (e) {
            setMessage(String(e));
        } finally {
            setBusy(false);
        }
    }
    return (
        <div className="space-y-3 rounded-xl border border-white/10 bg-white/5 p-4">
            <h3 className="font-bold">{tr("Configurer le réseau dans LifeBoard")}</h3>
            <p className="text-sm text-slate-400">
                {tr("Wi-Fi, DHCP, IPv4 statique et DNS. Les paramètres sont appliqués par NetworkManager.")}
            </p>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-slate-950/30 p-3">
                <div className="flex items-center gap-3">
                    <span
                        className={
                            radio?.enabled ? "text-teal-300" : "text-slate-400"
                        }
                    >
                        {radio?.enabled ? (
                            <WifiIcon size={25} />
                        ) : (
                            <WifiOff size={25} />
                        )}
                    </span>
                    <div>
                        <h4 className="font-bold">Wi-Fi</h4>
                        <p className="text-xs text-slate-400">
                            {radioError
                                ? tr("État à vérifier")
                                : radio
                                  ? radio.enabled
                                      ? tr("Activé")
                                      : tr("Désactivé")
                                  : tr("Vérification…")}
                        </p>
                    </div>
                </div>
                <button
                    className={radio?.enabled ? "lb-secondary" : "lb-primary"}
                    disabled={
                        !radio ||
                        busy ||
                        radioBusy ||
                        (!radio.enabled && !radio.hardwareEnabled)
                    }
                    onClick={() => void toggleRadio()}
                >
                    {radioBusy ? (
                        <span className="flex items-center gap-2">
                            <LoaderCircle className="animate-spin" size={17} />{" "}
                            {tr("Patiente…")}
                        </span>
                    ) : radio?.enabled ? (
                        tr("Arrêter le Wi-Fi")
                    ) : (
                        tr("Activer le Wi-Fi")
                    )}
                </button>
                {radio && !radio.hardwareEnabled && (
                    <p className="w-full text-xs text-amber-300">
                        {tr("Le Wi-Fi est bloqué ou indisponible au niveau du matériel.")}
                    </p>
                )}
                {radioError && (
                    <p className="w-full text-sm text-rose-300" role="alert">
                        {radioError}
                    </p>
                )}
            </div>
            <button
                className="lb-primary"
                disabled={busy || radioBusy}
                onClick={() => void scan()}
            >
                {busy
                    ? tr("Veuillez patienter…")
                    : tr("Afficher les réseaux et profils")}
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
                    disabled={busy || radioBusy}
                    onClick={() => {
                        if (n.active) {
                            setSelected(null);
                            setMessage(tr("Ce réseau est déjà connecté."));
                            return;
                        }
                        setSelected(n);
                        setPassword("");
                        setSavedFailed(false);
                        if (n.saved) void connect(n, true);
                    }}
                >
                    <span>
                        {n.ssid}{" "}
                        {n.active
                            ? tr("· Connecté")
                            : n.saved
                              ? tr("· Enregistré")
                              : ""}
                    </span>
                    <span>
                        {n.secure ? "🔒 " : ""}
                        {n.signal}%
                    </span>
                </button>
            ))}
            {selected && (!selected.saved || savedFailed) && (
                <div className="space-y-2">
                    <p className="font-bold">Connexion à {selected.ssid}</p>
                    {selected.secure && (
                        <input
                            className="input"
                            type="password"
                            autoComplete="off"
                            placeholder={tr("Mot de passe Wi-Fi")}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                        />
                    )}
                    <button
                        className="lb-primary"
                        disabled={busy || radioBusy}
                        onClick={() => void connect(selected)}
                    >
                        {tr("Se connecter")}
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
                    {tr("Modifier")} {p.name}
                </button>
            ))}
            {profile && (
                <div className="space-y-2">
                    <label className="block text-sm">
                        {tr("Mode IPv4")}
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
                            <option value="auto">{tr("Automatique (DHCP)")}</option>
                            <option value="manual">{tr("Statique")}</option>
                        </select>
                    </label>
                    {profile.method === "manual" && (
                        <>
                            <input
                                aria-label={tr("Adresse IPv4")}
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
                                aria-label={tr("Passerelle")}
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
                        disabled={busy || radioBusy}
                        onClick={() => void save()}
                    >
                        {tr("Appliquer les réglages")}
                    </button>
                </div>
            )}
        </div>
    );
}
