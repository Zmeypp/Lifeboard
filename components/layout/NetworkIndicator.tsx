"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
    Wifi,
    WifiOff,
    Cable,
    Globe,
    RefreshCw,
    Settings2,
    X,
    CircleCheck,
    CircleAlert,
    LoaderCircle,
} from "lucide-react";
import type { NetworkStatus } from "@/lib/networkStatus";
import useTouchScroll from "@/hooks/useTouchScroll";
import NetworkControls from "./NetworkControls";

const summary = {
    online: {
        label: "Internet OK",
        detail: "Le Raspberry Pi peut joindre GitHub.",
        tone: "text-emerald-300",
        dot: "bg-emerald-400",
    },
    "dns-error": {
        label: "DNS indisponible",
        detail: "Le Raspberry Pi ne parvient pas à résoudre github.com. Les mises à jour sont momentanément bloquées.",
        tone: "text-amber-300",
        dot: "bg-amber-400",
    },
    "github-error": {
        label: "GitHub inaccessible",
        detail: "La résolution DNS fonctionne, mais GitHub ne répond pas correctement en HTTPS.",
        tone: "text-amber-300",
        dot: "bg-amber-400",
    },
    offline: {
        label: "Déconnecté",
        detail: "Aucune connexion réseau active n’a été détectée.",
        tone: "text-rose-300",
        dot: "bg-rose-400",
    },
    unknown: {
        label: "Non vérifié",
        detail: "L’accès Internet n’a pas pu être confirmé.",
        tone: "text-slate-400",
        dot: "bg-slate-500",
    },
};

export default function NetworkIndicator() {
    const [status, setStatus] = useState<NetworkStatus | null>(null);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);
    const [open, setOpen] = useState(false);
    const [local, setLocal] = useState(false);
    const [opening, setOpening] = useState(false);
    const [message, setMessage] = useState("");
    const [launchFailed, setLaunchFailed] = useState(false);
    const alive = useRef(false);
    const active = useRef(false);
    const controller = useRef<AbortController | null>(null);
    const scroll = useTouchScroll();

    async function refresh(force = false) {
        if (active.current) return;
        active.current = true;
        setLoading(true);
        const abort = new AbortController();
        controller.current = abort;
        const timeout = setTimeout(() => abort.abort(), 15000);
        try {
            const response = await fetch(
                `/api/system/network${force ? "?refresh=1" : ""}`,
                { cache: "no-store", signal: abort.signal },
            );
            if (!response.ok) throw Error("Réseau indisponible");
            const next: NetworkStatus = await response.json();
            if (alive.current && !abort.signal.aborted) {
                setStatus(next);
                setFailed(false);
            }
        } catch {
            if (alive.current && !abort.signal.aborted) setFailed(true);
            else if (alive.current && controller.current === abort)
                setFailed(true);
        } finally {
            clearTimeout(timeout);
            if (controller.current === abort) {
                active.current = false;
                if (alive.current) setLoading(false);
            }
        }
    }

    useEffect(() => {
        alive.current = true;
        setLocal(
            ["localhost", "127.0.0.1", "[::1]"].includes(
                window.location.hostname,
            ),
        );
        void refresh();
        const timer = setInterval(() => void refresh(), 25000);
        const onFocus = () => void refresh(true);
        window.addEventListener("focus", onFocus);
        window.addEventListener("online", onFocus);
        return () => {
            alive.current = false;
            clearInterval(timer);
            window.removeEventListener("focus", onFocus);
            window.removeEventListener("online", onFocus);
            controller.current?.abort();
            controller.current = null;
            active.current = false;
        };
    }, []);

    useEffect(() => {
        if (!open) return;
        const close = (event: KeyboardEvent) => {
            if (event.key === "Escape") setOpen(false);
        };
        window.addEventListener("keydown", close);
        return () => window.removeEventListener("keydown", close);
    }, [open]);

    async function launchSettings() {
        if (opening) return;
        setOpening(true);
        setMessage("");
        setLaunchFailed(false);
        try {
            const response = await fetch("/api/system/network/settings", {
                method: "POST",
            });
            const data = await response.json();
            if (!response.ok)
                throw Error(data.message || "Impossible d’ouvrir les réglages");
            setMessage(
                "Les réglages réseau sont ouverts sur le Raspberry Pi. Si la fenêtre est derrière LifeBoard, utilise Alt + Tab pour l’afficher.",
            );
        } catch (error) {
            setLaunchFailed(true);
            setMessage(
                error instanceof Error
                    ? error.message
                    : "Impossible d’ouvrir les réglages.",
            );
        } finally {
            setOpening(false);
        }
    }

    const state =
        summary[failed ? "unknown" : (status?.connectivity ?? "unknown")];
    const label = failed
        ? "État inconnu"
        : !status && loading
          ? "Vérification…"
          : state.label;
    const Icon =
        status?.type === "wifi"
            ? Wifi
            : status?.type === "ethernet"
              ? Cable
              : status?.type === "none"
                ? WifiOff
                : Globe;
    const typeLabel =
        status?.type === "wifi"
            ? "Wi-Fi"
            : status?.type === "ethernet"
              ? "Ethernet"
              : status?.type === "other"
                ? "Réseau"
                : "Non connecté";
    return (
        <>
            <button
                type="button"
                className={`lb-network-button ${state.tone}`}
                aria-label={`Connexion Internet : ${label}`}
                onClick={() => {
                    setOpen(true);
                    void refresh(true);
                }}
            >
                <div className="relative">
                    <Icon size={24} />
                    <span className={`lb-network-dot ${state.dot}`} />
                </div>
                <div className="lb-network-caption">
                    <strong>{label}</strong>
                    <span>
                        {status
                            ? `${typeLabel}${status.signal !== null ? ` · ${status.signal}%` : ""}`
                            : "Raspberry Pi"}
                    </span>
                </div>
            </button>
            {open &&
                createPortal(
                    <div
                        className="lb-overlay lb-network-overlay"
                        onClick={(e) => {
                            if (e.target === e.currentTarget) setOpen(false);
                        }}
                    >
                        <section
                            role="dialog"
                            aria-modal="true"
                            aria-label="Connexion réseau"
                            className="lb-panel lb-network-modal text-slate-100"
                        >
                            <div className="mb-4 flex shrink-0 items-center justify-between gap-3">
                                <div>
                                    <p className="lb-eyebrow">RASPBERRY PI</p>
                                    <h2 className="text-2xl font-bold">
                                        Connexion réseau
                                    </h2>
                                </div>
                                <button
                                    className="lb-icon"
                                    aria-label="Fermer la connexion réseau"
                                    onClick={() => setOpen(false)}
                                >
                                    <X />
                                </button>
                            </div>
                            <div
                                className="lb-scroll min-h-0 flex-1 overflow-y-auto space-y-4"
                                data-lb-scroll
                                {...scroll}
                            >
                                <div className="lb-network-summary">
                                    <div
                                        className={`flex items-center gap-3 ${state.tone}`}
                                    >
                                        <Icon size={35} />
                                        <div>
                                            <h3 className="text-xl font-bold">
                                                {label}
                                            </h3>
                                            <div className="text-sm text-slate-300">
                                                {status?.name || typeLabel}
                                            </div>
                                        </div>
                                    </div>
                                    <p className="mt-3 text-sm text-slate-300">
                                        {failed
                                            ? "Impossible de récupérer l’état réseau du Raspberry Pi."
                                            : !status && loading
                                              ? "Vérification en cours…"
                                              : state.detail}
                                    </p>
                                </div>
                                <div className="lb-network-details">
                                    <Detail
                                        label="Connexion"
                                        value={status ? typeLabel : "—"}
                                    />
                                    <Detail
                                        label="Signal Wi-Fi"
                                        value={
                                            status?.signal != null
                                                ? `${status.signal} %`
                                                : "—"
                                        }
                                    />
                                    <Detail
                                        label="Interface"
                                        value={status?.interface ?? "—"}
                                    />
                                    <Detail
                                        label="Adresse IP"
                                        value={status?.address ?? "—"}
                                    />
                                    <Detail
                                        label="Passerelle"
                                        value={status?.gateway ?? "—"}
                                    />
                                    <Detail
                                        label="DNS"
                                        value={
                                            status?.dns.length
                                                ? status.dns.join(" · ")
                                                : "—"
                                        }
                                    />
                                </div>
                                <div className="rounded-xl bg-slate-950/30 p-4">
                                    <h3 className="mb-2 font-bold">
                                        Diagnostic des mises à jour
                                    </h3>
                                    <CheckRow
                                        label="Résolution de github.com"
                                        result={status?.resolved ?? null}
                                    />
                                    <CheckRow
                                        label="Accès HTTPS à GitHub"
                                        result={status?.githubReachable ?? null}
                                    />
                                    {status?.hasDefaultRoute === false && (
                                        <p className="mt-2 text-sm text-amber-300">
                                            Aucune route par défaut détectée.
                                        </p>
                                    )}
                                </div>
                                {local && (
                                    <NetworkControls
                                        onRefresh={() => void refresh(true)}
                                    />
                                )}
                                {local && status?.editorAvailable && (
                                    <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                                        <h3 className="flex items-center gap-2 font-bold">
                                            <Settings2 size={19} />{" "}
                                            Configuration réseau
                                        </h3>
                                        <p className="mt-2 text-sm text-slate-400">
                                            Ouvre l’éditeur natif du Raspberry
                                            Pi pour gérer les profils Wi-Fi,
                                            Ethernet, l’adresse IP et les DNS.
                                            Les paramètres et mots de passe
                                            restent gérés par le système.
                                        </p>
                                        <button
                                            className="lb-primary mt-3 flex items-center gap-2"
                                            disabled={
                                                !local ||
                                                !status?.editorAvailable ||
                                                opening
                                            }
                                            onClick={() =>
                                                void launchSettings()
                                            }
                                        >
                                            {opening ? (
                                                <LoaderCircle
                                                    className="animate-spin"
                                                    size={18}
                                                />
                                            ) : (
                                                <Settings2 size={18} />
                                            )}{" "}
                                            Ouvrir les réglages réseau
                                        </button>
                                        {!local && (
                                            <p className="mt-2 text-xs text-slate-400">
                                                Disponible depuis l’écran local
                                                du Raspberry Pi.
                                            </p>
                                        )}
                                        {local &&
                                            status &&
                                            !status.editorAvailable && (
                                                <p className="mt-2 text-xs text-amber-300">
                                                    L’éditeur natif n’est pas
                                                    détecté dans cette session.
                                                    Utilise les réglages réseau
                                                    du bureau Raspberry Pi.
                                                </p>
                                            )}
                                        {message && (
                                            <p
                                                className={`mt-2 text-sm ${launchFailed ? "text-rose-300" : "text-emerald-300"}`}
                                                role="status"
                                            >
                                                {message}
                                            </p>
                                        )}
                                    </div>
                                )}
                                {!local && (
                                    <p className="text-sm text-slate-400">
                                        Les réglages réseau sont disponibles sur
                                        l’écran local du Raspberry Pi.
                                    </p>
                                )}
                            </div>
                            <div className="mt-4 flex shrink-0 items-center justify-between gap-3">
                                <span className="text-xs text-slate-400">
                                    {status
                                        ? `Vérifié à ${new Date(status.checkedAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}`
                                        : "En attente du diagnostic"}
                                </span>
                                <button
                                    className="lb-secondary flex items-center gap-2"
                                    onClick={() => void refresh(true)}
                                    disabled={loading}
                                >
                                    <RefreshCw
                                        className={
                                            loading ? "animate-spin" : ""
                                        }
                                        size={17}
                                    />{" "}
                                    {loading ? "Vérification…" : "Actualiser"}
                                </button>
                            </div>
                        </section>
                    </div>,
                    document.body,
                )}
        </>
    );
}
function Detail({ label, value }: { label: string; value: string }) {
    return (
        <div className="min-w-0 rounded-xl bg-slate-950/30 p-3">
            <div className="text-xs text-slate-400">{label}</div>
            <div className="mt-1 break-words font-semibold">{value}</div>
        </div>
    );
}
function CheckRow({
    label,
    result,
}: {
    label: string;
    result: boolean | null;
}) {
    return (
        <div className="flex items-center justify-between gap-3 py-2 text-sm">
            <span>{label}</span>
            <span
                className={`flex items-center gap-1 ${result === true ? "text-emerald-300" : result === false ? "text-rose-300" : "text-slate-400"}`}
            >
                {result === true ? (
                    <CircleCheck size={17} />
                ) : result === false ? (
                    <CircleAlert size={17} />
                ) : null}
                {result === true
                    ? "OK"
                    : result === false
                      ? "Échec"
                      : "Non testé"}
            </span>
        </div>
    );
}
