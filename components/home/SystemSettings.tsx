"use client";

import { useEffect, useRef, useState } from "react";
import type { AppSettings } from "@/data/settings";
import OsUpdates from "./OsUpdates";

type UpdateStatus = {
    updateAvailable: boolean;
    behindCount?: number;
    branch?: string;
};
type Progress = {
    status: "idle" | "running" | "rebooting" | "error";
    progress: number;
    message: string;
    error: string | null;
};
const KEY = "lifeboard-reboot-in-progress";

export default function SystemSettings({
    settings,
    onChange,
}: {
    settings: AppSettings;
    onChange: (value: AppSettings) => void;
}) {
    const [status, setStatus] = useState<UpdateStatus | null>(null);
    const [checking, setChecking] = useState(false);
    const [error, setError] = useState("");
    const [confirm, setConfirm] = useState(false);
    const [updating, setUpdating] = useState(false);
    const [progress, setProgress] = useState<Progress | null>(null);
    const justStarted = useRef(false);
    const [completed, setCompleted] = useState(false);
    const [osBusy, setOsBusy] = useState(false);
    const [operationLock, setOperationLock] = useState<{
        busy: boolean;
        kind: string | null;
    } | null>(null);
    const blocked = osBusy || operationLock === null || operationLock.busy;

    useEffect(() => {
        let active = true;
        async function poll() {
            try {
                const res = await fetch("/api/system/operation-lock", {
                    cache: "no-store",
                });
                if (!res.ok) throw Error();
                const data = await res.json();
                if (active) setOperationLock(data);
            } catch {
                if (active) setOperationLock(null);
            }
        }
        void poll();
        const timer = setInterval(poll, 1000);
        return () => {
            active = false;
            clearInterval(timer);
        };
    }, []);

    async function check() {
        setChecking(true);
        setError("");
        try {
            const response = await fetch("/api/system/update-status", {
                cache: "no-store",
            });
            const data = await response.json();
            if (!response.ok)
                throw new Error(data.message || "Vérification impossible");
            setStatus(data);
        } catch (e) {
            setError(String(e));
        } finally {
            setChecking(false);
        }
    }

    useEffect(() => {
        void check();
        let cancelled = false;
        async function restore() {
            try {
                const res = await fetch("/api/system/reboot-status", {
                    cache: "no-store",
                });
                if (!res.ok) return;
                const next: Progress = await res.json();
                if (cancelled) return;
                if (next.status === "running" || next.status === "rebooting") {
                    setProgress(next);
                    setUpdating(true);
                    setConfirm(true);
                } else {
                    const wasUpdating = localStorage.getItem(KEY) === "true";
                    localStorage.removeItem(KEY);
                    if (wasUpdating && next.status === "idle")
                        setCompleted(true);
                    if (next.status === "error")
                        setError(next.error || next.message);
                }
            } catch {}
        }
        void restore();
        return () => {
            cancelled = true;
        };
    }, []);

    useEffect(() => {
        if (!updating) return;
        let cancelled = false;
        let observedRun = false;
        const startedAt = Date.now();
        async function poll() {
            try {
                const res = await fetch("/api/system/reboot-status", {
                    cache: "no-store",
                });
                if (!res.ok) throw new Error("Serveur indisponible");
                const next: Progress = await res.json();
                if (cancelled) return;
                if (next.status === "idle") {
                    if (
                        !justStarted.current ||
                        observedRun ||
                        Date.now() - startedAt > 10000
                    ) {
                        localStorage.removeItem(KEY);
                        setUpdating(false);
                        setConfirm(false);
                        setCompleted(observedRun);
                        justStarted.current = false;
                        void check();
                    }
                    return;
                }
                observedRun = true;
                setProgress(next);
                if (next.status === "error") {
                    localStorage.removeItem(KEY);
                    setUpdating(false);
                    setError(next.error || next.message);
                }
            } catch {
                if (!cancelled)
                    setProgress((current) => ({
                        status: current?.status ?? "running",
                        progress: current?.progress ?? 1,
                        message:
                            "Connexion interrompue, attente du retour de LifeBoard…",
                        error: null,
                    }));
            }
        }
        void poll();
        const timer = setInterval(poll, 1000);
        return () => {
            cancelled = true;
            clearInterval(timer);
        };
    }, [updating]);

    async function install() {
        if (blocked) return;
        setError("");
        setCompleted(false);
        justStarted.current = true;
        setUpdating(true);
        localStorage.setItem(KEY, "true");
        setProgress({
            status: "running",
            progress: 1,
            message: "Préparation…",
            error: null,
        });
        try {
            const res = await fetch("/api/system/reboot", { method: "POST" });
            const data = await res.json();
            if (!res.ok)
                throw new Error(
                    data.message || "Impossible de lancer la mise à jour",
                );
        } catch (e) {
            localStorage.removeItem(KEY);
            justStarted.current = false;
            setUpdating(false);
            setError(String(e));
        }
    }

    return (
        <div className="grid gap-5 lg:grid-cols-2">
            <section className="lb-panel space-y-4">
                <h2 className="text-xl font-bold">Préférences</h2>
                <label className="block text-sm text-slate-400">
                    Prénom
                    <input
                        className="input mt-2"
                        value={settings.firstName}
                        onChange={(e) =>
                            onChange({ ...settings, firstName: e.target.value })
                        }
                    />
                </label>
                <label className="block text-sm text-slate-400">
                    Ville
                    <input
                        className="input mt-2"
                        value={settings.weatherCity}
                        onChange={(e) =>
                            onChange({
                                ...settings,
                                weatherCity: e.target.value,
                            })
                        }
                    />
                </label>
                <div className="grid grid-cols-2 gap-3">
                    {(["weatherLatitude", "weatherLongitude"] as const).map(
                        (field, i) => (
                            <label
                                key={field}
                                className="text-sm text-slate-400"
                            >
                                {i ? "Longitude" : "Latitude"}
                                <input
                                    key={field + settings[field]}
                                    type="number"
                                    step="any"
                                    className="input mt-2"
                                    defaultValue={settings[field]}
                                    onBlur={(e) => {
                                        const n = Number(e.target.value);
                                        if (
                                            e.target.value &&
                                            Number.isFinite(n) &&
                                            Math.abs(n) <= (i ? 180 : 90)
                                        )
                                            onChange({
                                                ...settings,
                                                [field]: n,
                                            });
                                        else
                                            e.target.value = String(
                                                settings[field],
                                            );
                                    }}
                                />
                            </label>
                        ),
                    )}
                </div>
            </section>
            <section className="lb-panel space-y-4">
                <div className="text-xs font-semibold tracking-widest text-teal-300 uppercase">
                    Raspberry Pi · Système
                </div>
                <h2 className="text-xl font-bold">Mises à jour LifeBoard</h2>
                <p className="text-slate-400">
                    Récupération GitHub, compilation et redémarrage automatique
                    du Raspberry Pi.
                </p>
                <div className="rounded-xl bg-white/5 p-4" role="status">
                    {checking
                        ? "Vérification…"
                        : status?.updateAvailable
                          ? `${status.behindCount ?? "De nouvelles"} modification(s) disponible(s)`
                          : status
                            ? "LifeBoard est à jour"
                            : "Statut indisponible"}
                    {status?.branch && (
                        <span className="block text-sm text-slate-400">
                            Branche : {status.branch}
                        </span>
                    )}
                </div>
                {error && (
                    <p role="alert" className="text-rose-300 break-words">
                        {error}
                    </p>
                )}
                {completed && (
                    <p role="status" className="text-emerald-300">
                        Redémarrage terminé. LifeBoard est de nouveau
                        disponible.
                    </p>
                )}
                {!updating && blocked && (
                    <div
                        className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-sm text-amber-200"
                        role="status"
                    >
                        {osBusy || operationLock?.kind === "os"
                            ? "Mise à jour de l’OS en cours. Le redémarrage LifeBoard est bloqué jusqu’à la fin de l’installation."
                            : operationLock === null
                              ? "Vérification de la disponibilité du système…"
                              : "Une opération système est en cours. Le redémarrage est bloqué."}
                    </div>
                )}
                <div className="flex flex-wrap gap-3">
                    <button
                        className="lb-secondary"
                        disabled={checking || updating}
                        onClick={() => void check()}
                    >
                        Vérifier
                    </button>
                    <button
                        className="lb-primary"
                        disabled={updating || blocked}
                        onClick={() => setConfirm(true)}
                    >
                        Mettre à jour et redémarrer
                    </button>
                </div>
            </section>
            <OsUpdates onBusyChange={setOsBusy} blocked={updating || blocked} />
            {confirm && (
                <div className="fixed inset-0 z-50 grid place-items-center bg-black/75 p-5 backdrop-blur-sm">
                    <section
                        role="dialog"
                        aria-modal="true"
                        aria-label="Mise à jour système"
                        className="lb-panel w-full max-w-lg space-y-5"
                    >
                        <h2 className="text-2xl font-bold">
                            {updating
                                ? "Mise à jour en cours"
                                : "Mettre à jour LifeBoard ?"}
                        </h2>
                        <p className="text-slate-300">
                            {updating
                                ? (progress?.message ?? "Préparation…")
                                : "Le Raspberry Pi va compiler la nouvelle version, puis redémarrer. Ne coupe pas son alimentation."}
                        </p>
                        {updating && (
                            <>
                                <div
                                    className="lb-update-track"
                                    role="progressbar"
                                    aria-valuenow={progress?.progress ?? 0}
                                    aria-valuemin={0}
                                    aria-valuemax={100}
                                >
                                    <div
                                        className="lb-update-fill"
                                        style={{
                                            width: `${Math.max(0, Math.min(100, progress?.progress ?? 0))}%`,
                                        }}
                                    />
                                </div>
                                <div className="flex justify-between text-sm text-slate-400">
                                    <span>Avancement estimé par étape</span>
                                    <strong className="text-teal-300">
                                        {progress?.progress ?? 0} %
                                    </strong>
                                </div>
                                <div className="lb-update-indeterminate" />
                                <p className="text-xs text-slate-400">
                                    L’étape en cours peut prendre plusieurs
                                    minutes.
                                </p>
                            </>
                        )}
                        {error && <p className="text-rose-300">{error}</p>}
                        {!updating && (
                            <div className="flex gap-3">
                                <button
                                    className="lb-secondary"
                                    onClick={() => setConfirm(false)}
                                >
                                    Fermer
                                </button>
                                <button
                                    className="lb-primary"
                                    disabled={blocked}
                                    onClick={() => void install()}
                                >
                                    Confirmer
                                </button>
                            </div>
                        )}
                    </section>
                </div>
            )}
        </div>
    );
}
