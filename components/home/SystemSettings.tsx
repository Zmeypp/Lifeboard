"use client";

import { useI18n } from "@/components/i18n/LanguageProvider";

import { useCallback, useEffect, useRef, useState } from "react";
import { withLocation, type AppSettings } from "@/data/settings";
import CityPicker from "./CityPicker";
import OsUpdates from "./OsUpdates";
import MobileInstall from "./MobileInstall";
import MobilePairing from "./MobilePairing";
import { Power } from "lucide-react";

type UpdateStatus = {
    updateAvailable: boolean;
    behindCount?: number;
    branch?: string;
};
type ActionMode = "update" | "restart" | "shutdown";
type Progress = {
    status: "idle" | "running" | "rebooting" | "error";
    progress: number;
    message: string;
    error: string | null;
    mode?: ActionMode;
    updatedAt?: string;
};
const KEY = "lifeboard-reboot-in-progress";

export default function SystemSettings({
    settings,
    onChange,
}: {
    settings: AppSettings;
    onChange: (value: AppSettings) => void;
}) {
    const { tr, locale, language, setLanguage } = useI18n();
    const [status, setStatus] = useState<UpdateStatus | null>(null);
    const [checking, setChecking] = useState(false);
    const [checkError, setCheckError] = useState("");
    const [lastChecked, setLastChecked] = useState<Date | null>(null);
    const checkingRef = useRef(false);
    const [error, setError] = useState("");
    const [confirm, setConfirm] = useState(false);
    const [actionMode, setActionMode] = useState<ActionMode>("restart");
    const [localScreen, setLocalScreen] = useState(false);
    useEffect(() => {
        setLocalScreen(
            ["localhost", "127.0.0.1", "[::1]"].includes(
                window.location.hostname,
            ),
        );
    }, []);
    const [updating, setUpdating] = useState(false);
    const [progress, setProgress] = useState<Progress | null>(null);
    const justStarted = useRef(false);
    const requestedAt = useRef(0);
    const [completed, setCompleted] = useState(false);
    const [osBusy, setOsBusy] = useState(false);
    const [operationLock, setOperationLock] = useState<{
        busy: boolean;
        kind: string | null;
    } | null>(null);
    const blocked = osBusy || operationLock === null || operationLock.busy;
    const canCheck =
        operationLock !== null &&
        operationLock.kind !== "lifeboard" &&
        !updating;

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

    const check = useCallback(async () => {
        if (checkingRef.current) return;
        checkingRef.current = true;
        setChecking(true);
        try {
            const response = await fetch("/api/system/update-status", {
                cache: "no-store",
                signal: AbortSignal.timeout(40000),
            });
            const data = await response.json();
            if (!response.ok)
                throw new Error(data.message || tr("Vérification impossible"));
            setStatus(data);
            setCheckError("");
            setLastChecked(new Date());
        } catch (e) {
            setCheckError(String(e));
        } finally {
            checkingRef.current = false;
            setChecking(false);
        }
    }, [tr]);

    useEffect(() => {
        if (!canCheck) return;
        void check();
        const timer = setInterval(() => void check(), 15000);
        const onFocus = () => void check();
        window.addEventListener("focus", onFocus);
        window.addEventListener("online", onFocus);
        return () => {
            clearInterval(timer);
            window.removeEventListener("focus", onFocus);
            window.removeEventListener("online", onFocus);
        };
    }, [check, canCheck]);

    useEffect(() => {
        let cancelled = false;
        async function restore() {
            try {
                const res = await fetch("/api/system/reboot-status", {
                    cache: "no-store",
                });
                if (!res.ok) return;
                const next: Progress = await res.json();
                if (cancelled || justStarted.current) return;
                if (next.status === "running" || next.status === "rebooting") {
                    setActionMode(next.mode ?? "update");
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
                if (!res.ok) throw new Error(tr("Serveur indisponible"));
                const next: Progress = await res.json();
                if (cancelled) return;
                if (
                    justStarted.current &&
                    next.updatedAt &&
                    Date.parse(next.updatedAt) < requestedAt.current
                ) {
                    if (Date.now() - requestedAt.current > 10000) {
                        localStorage.removeItem(KEY);
                        justStarted.current = false;
                        setUpdating(false);
                        setError(tr("L’opération n’a pas démarré. Réessaie."));
                    }
                    return;
                }
                if (next.status === "idle") {
                    if (
                        !justStarted.current ||
                        observedRun ||
                        Date.now() - startedAt > 10000
                    ) {
                        localStorage.removeItem(KEY);
                        setUpdating(false);
                        setConfirm(false);
                        setCompleted(observedRun && actionMode !== "shutdown");
                        justStarted.current = false;
                        void check();
                    }
                    return;
                }
                observedRun = true;
                setProgress(next);
                if (next.mode) setActionMode(next.mode);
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
                            actionMode === "shutdown"
                                ? tr(
                                      "Arrêt demandé. Attends l’extinction complète du Raspberry Pi.",
                                  )
                                : tr(
                                      "Connexion interrompue, attente du retour de LifeBoard…",
                                  ),
                        error: null,
                        mode: actionMode,
                    }));
            }
        }
        void poll();
        const timer = setInterval(poll, 1000);
        return () => {
            cancelled = true;
            clearInterval(timer);
        };
    }, [updating, check, actionMode, tr]);

    async function install() {
        if (
            blocked ||
            (actionMode === "shutdown" && !localScreen) ||
            (actionMode === "update" && checkingRef.current)
        )
            return;
        setError("");
        setCompleted(false);
        justStarted.current = true;
        requestedAt.current = Date.now();
        setUpdating(true);
        if (actionMode === "shutdown") localStorage.removeItem(KEY);
        else localStorage.setItem(KEY, "true");
        setProgress({
            status: "running",
            progress: 1,
            message:
                actionMode === "shutdown"
                    ? tr("Préparation de l’arrêt…")
                    : actionMode === "restart"
                      ? tr("Préparation du redémarrage…")
                      : tr("Préparation de la mise à jour…"),
            error: null,
            mode: actionMode,
        });
        try {
            const res = await fetch("/api/system/reboot", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ mode: actionMode }),
            });
            const data = await res.json();
            if (!res.ok)
                throw new Error(
                    data.message || tr("Impossible de lancer la mise à jour"),
                );
        } catch (e) {
            localStorage.removeItem(KEY);
            justStarted.current = false;
            setUpdating(false);
            setError(String(e));
        }
    }

    const updateAvailable = status?.updateAvailable === true && !checkError;
    const nextMode = updateAvailable ? "update" : "restart";

    return (
        <div className="grid gap-5 lg:grid-cols-2">
            <section className="lb-panel space-y-4">
                <h2 className="text-xl font-bold">{tr("Préférences")}</h2>
                <label className="block text-sm text-slate-400">
                    {tr("Langue de l’interface")}
                    <select
                        className="lb-select mt-2 w-full"
                        value={language}
                        onChange={(event) => {
                            const value = event.target.value;
                            if (
                                value === "fr" ||
                                value === "en" ||
                                value === "pt-BR"
                            )
                                setLanguage(value);
                        }}
                    >
                        <option value="fr">🇫🇷 Français</option>
                        <option value="en">🇬🇧 English</option>
                        <option value="pt-BR">🇧🇷 Português (Brasil)</option>
                    </select>
                </label>
                <p className="text-xs text-slate-400">
                    {tr(
                        "Les nouvelles recettes seront générées dans la langue choisie. Les recettes déjà enregistrées ne sont pas modifiées.",
                    )}
                </p>
                <label className="block text-sm text-slate-400">
                    {tr("Prénom")}
                    <input
                        className="input mt-2"
                        value={settings.firstName}
                        onChange={(e) =>
                            onChange({ ...settings, firstName: e.target.value })
                        }
                    />
                </label>
                <CityPicker
                    location={settings.weatherLocation ?? null}
                    onChange={(location) =>
                        onChange(withLocation(settings, location))
                    }
                />
            </section>
            <section className="lb-panel space-y-4">
                <div className="text-xs font-semibold tracking-widest text-teal-300 uppercase">
                    {tr("Raspberry Pi · Système")}
                </div>
                <h2 className="text-xl font-bold">
                    {tr("Mises à jour LifeBoard")}
                </h2>
                <p className="text-slate-400">
                    {tr(
                        "Récupération GitHub, compilation et redémarrage automatique du Raspberry Pi.",
                    )}
                </p>
                <div
                    className={`rounded-xl p-4 ${updateAvailable ? "border border-teal-400/30 bg-teal-500/10" : "bg-white/5"}`}
                    role="status"
                >
                    <p
                        className={
                            updateAvailable ? "font-bold text-teal-300" : ""
                        }
                    >
                        {checkError
                            ? tr("Vérification GitHub indisponible")
                            : status?.updateAvailable
                              ? tr("{count} mise(s) à jour en attente", {
                                    count: status.behindCount ?? 1,
                                })
                              : status
                                ? tr("LifeBoard est à jour")
                                : checking
                                  ? tr("Vérification…")
                                  : tr("Statut indisponible")}
                    </p>
                    {status?.branch && (
                        <span className="block text-sm text-slate-400">
                            {tr("Branche")} : {status.branch}
                        </span>
                    )}
                    {checking && status && (
                        <span className="block text-xs text-slate-400">
                            {tr("Vérification en arrière-plan…")}
                        </span>
                    )}
                    {lastChecked && (
                        <span className="block text-xs text-slate-400">
                            {tr("Dernière vérification")} :{" "}
                            {lastChecked.toLocaleTimeString(locale, {
                                hour: "2-digit",
                                minute: "2-digit",
                                second: "2-digit",
                            })}{" "}
                            · automatique toutes les 15 s
                        </span>
                    )}
                    {checkError && (
                        <span className="block break-words text-xs text-amber-300">
                            {checkError} · Le redémarrage simple reste
                            disponible.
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
                        {tr(
                            "Redémarrage terminé. LifeBoard est de nouveau disponible.",
                        )}
                    </p>
                )}
                {!updating && blocked && (
                    <div
                        className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-sm text-amber-200"
                        role="status"
                    >
                        {osBusy || operationLock?.kind === "os"
                            ? tr(
                                  "Mise à jour de l’OS en cours. Le redémarrage LifeBoard est bloqué jusqu’à la fin de l’installation.",
                              )
                            : operationLock === null
                              ? tr(
                                    "Vérification de la disponibilité du système…",
                                )
                              : tr(
                                    "Une opération système est en cours. Le redémarrage est bloqué.",
                                )}
                    </div>
                )}
                <div className="flex flex-wrap gap-3">
                    <button
                        className="lb-secondary"
                        disabled={checking || !canCheck}
                        onClick={() => void check()}
                    >
                        {tr("Vérifier")}
                    </button>
                    <button
                        className="lb-primary"
                        disabled={
                            updating || blocked || (checking && updateAvailable)
                        }
                        onClick={() => {
                            setActionMode(nextMode);
                            setConfirm(true);
                        }}
                    >
                        {updateAvailable
                            ? tr("Mettre à jour et redémarrer")
                            : tr("Redémarrer")}
                    </button>
                    <button
                        className="lb-secondary flex items-center justify-center gap-2 !border-rose-400/40 !text-rose-300"
                        disabled={updating || blocked || !localScreen}
                        onClick={() => {
                            setActionMode("shutdown");
                            setError("");
                            setConfirm(true);
                        }}
                    >
                        <Power size={19} /> {tr("Éteindre")}
                    </button>
                </div>
                {!localScreen && (
                    <p className="text-xs text-slate-400">
                        {tr(
                            "L’arrêt est disponible depuis l’écran local du Raspberry Pi.",
                        )}
                    </p>
                )}
            </section>
            <MobileInstall />
            <MobilePairing />
            <OsUpdates onBusyChange={setOsBusy} blocked={updating || blocked} />
            {confirm && (
                <div className="fixed inset-0 z-50 grid place-items-center bg-black/75 p-5 backdrop-blur-sm">
                    <section
                        role="dialog"
                        aria-modal="true"
                        aria-label={tr("Mise à jour système")}
                        className="lb-panel w-full max-w-lg space-y-5"
                    >
                        <h2 className="text-2xl font-bold">
                            {updating
                                ? actionMode === "shutdown"
                                    ? tr("Arrêt en cours")
                                    : actionMode === "restart"
                                      ? tr("Redémarrage en cours")
                                      : tr("Mise à jour en cours")
                                : actionMode === "shutdown"
                                  ? tr("Éteindre le Raspberry Pi ?")
                                  : actionMode === "restart"
                                    ? tr("Redémarrer le Raspberry Pi ?")
                                    : tr("Mettre à jour LifeBoard ?")}
                        </h2>
                        <p className="text-slate-300">
                            {updating
                                ? tr(progress?.message ?? "Préparation…")
                                : actionMode === "shutdown"
                                  ? tr(
                                        "Le Raspberry Pi va s’éteindre proprement, sans redémarrage ni mise à jour. Attends l’arrêt complet avant de débrancher l’alimentation.",
                                    )
                                  : actionMode === "restart"
                                    ? tr(
                                          "Le Raspberry Pi va redémarrer sans téléchargement ni compilation. LifeBoard se relancera automatiquement en mode kiosque.",
                                      )
                                    : tr(
                                          "Le Raspberry Pi va compiler la nouvelle version, puis redémarrer. Ne coupe pas son alimentation.",
                                      )}
                        </p>
                        {updating && actionMode === "shutdown" && (
                            <>
                                <div className="lb-update-indeterminate" />
                                <p className="text-xs text-slate-400">
                                    {tr(
                                        "Pour rallumer le Raspberry Pi, utilise son bouton d’alimentation ou rebranche-le après son arrêt complet.",
                                    )}
                                </p>
                            </>
                        )}
                        {updating && actionMode === "restart" && (
                            <>
                                <div className="lb-update-indeterminate" />
                                <p className="text-xs text-slate-400">
                                    {tr(
                                        "LifeBoard reviendra automatiquement après le démarrage du Raspberry Pi.",
                                    )}
                                </p>
                            </>
                        )}
                        {updating && actionMode === "update" && (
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
                                    <span>
                                        {tr("Avancement estimé par étape")}
                                    </span>
                                    <strong className="text-teal-300">
                                        {progress?.progress ?? 0} %
                                    </strong>
                                </div>
                                <div className="lb-update-indeterminate" />
                                <p className="text-xs text-slate-400">
                                    {tr(
                                        "L’étape en cours peut prendre plusieurs minutes.",
                                    )}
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
                                    {tr("Fermer")}
                                </button>
                                <button
                                    className="lb-primary"
                                    disabled={
                                        blocked ||
                                        (actionMode === "shutdown" &&
                                            !localScreen) ||
                                        (actionMode === "update" && checking)
                                    }
                                    onClick={() => void install()}
                                >
                                    {actionMode === "shutdown"
                                        ? tr("Éteindre")
                                        : tr("Confirmer")}
                                </button>
                            </div>
                        )}
                    </section>
                </div>
            )}
        </div>
    );
}
