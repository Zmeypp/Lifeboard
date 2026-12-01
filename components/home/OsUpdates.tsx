"use client";

import { useI18n } from "@/components/i18n/LanguageProvider";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X, FileText, ArrowDown } from "lucide-react";
import useTouchScroll from "@/hooks/useTouchScroll";
import { localSystem } from "@/lib/localSystemClient";
type Packages = {
    packages: string[];
    os: string;
    adminAvailable: boolean;
    rebootRecommended: boolean;
};
type Job = {
    state: "idle" | "running" | "success" | "error";
    kind: string;
    message: string;
    log: string;
    progress?: {
        phase:
            "authorization" | "preparing" | "download" | "install" | "complete";
        downloadPercent: number | null;
        installPercent: number | null;
        detail: string;
    };
};
export default function OsUpdates({
    onBusyChange,
    blocked = false,
}: {
    onBusyChange: (busy: boolean) => void;
    blocked?: boolean;
}) {
    const { tr, locale } = useI18n();
    const [data, setData] = useState<Packages | null>(null);
    const [job, setJob] = useState<Job | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [journal, setJournal] = useState(false);
    async function check() {
        setBusy(true);
        setError("");
        try {
            setData(await localSystem<Packages>("/os"));
        } catch (e) {
            setError(String(e));
        } finally {
            setBusy(false);
        }
    }
    useEffect(() => {
        let alive = true;
        async function poll() {
            try {
                const j = await localSystem<Job>("/job");
                if (alive) setJob(j);
            } catch {}
        }
        void check();
        void poll();
        const timer = setInterval(poll, 1500);
        return () => {
            alive = false;
            clearInterval(timer);
        };
    }, []);
    useEffect(() => {
        if (job?.state === "success") void check();
    }, [job?.state]);
    useEffect(() => {
        onBusyChange(job?.state === "running");
    }, [job?.state, onBusyChange]);
    async function action(kind: "refresh" | "install") {
        if (
            kind === "install" &&
            !window.confirm(
                tr("Installer les mises à jour de Raspberry Pi OS ? Garde le Raspberry Pi alimenté."),
            )
        )
            return;
        setError("");
        setBusy(true);
        onBusyChange(true);
        try {
            await localSystem(`/os/${kind}`, {});
            setJob({
                state: "running",
                kind,
                message: tr("Autorisation système requise…"),
                log: "",
            });
        } catch (e) {
            setError(String(e));
            onBusyChange(false);
        } finally {
            setBusy(false);
        }
    }
    const running = job?.state === "running";
    return (
        <section className="lb-panel space-y-4">
            <p className="lb-eyebrow">RASPBERRY PI OS</p>
            <h2 className="text-xl font-bold">{tr("Mises à jour du système")}</h2>
            <p className="text-slate-400">
                {tr("Paquets du système, indépendamment de LifeBoard. Une autorisation administrateur du système peut être demandée à l’écran.")}
            </p>
            <div className="rounded-xl bg-white/5 p-4">
                {data ? (
                    <>
                        <p className="font-bold">{data.os}</p>
                        <p>
                            {tr("{count} paquet(s) à mettre à jour",{count:data.packages.length})}
                            (liste locale)
                        </p>
                        {data.packages.length > 0 && (
                            <details className="mt-2 text-sm text-slate-300">
                                <summary>{tr("Voir les paquets")}</summary>
                                <p className="mt-2 break-words">
                                    {data.packages.join(", ")}
                                </p>
                            </details>
                        )}
                        {data.rebootRecommended && (
                            <p className="text-amber-300">
                                {tr("Redémarrage recommandé.")}
                            </p>
                        )}
                    </>
                ) : busy ? (
                    tr("Vérification…")
                ) : (
                    tr("Statut indisponible")
                )}
            </div>
            {job && job.state !== "idle" && (
                <div className="rounded-xl bg-white/5 p-4">
                    <p role="status">{job.message}</p>
                    {job.progress &&
                    (job.progress.downloadPercent !== null ||
                        job.progress.installPercent !== null) ? (
                        <div className="mt-3 space-y-3">
                            {job.progress.downloadPercent !== null && (
                                <PhaseProgress
                                    label={tr("Téléchargement")}
                                    value={job.progress.downloadPercent}
                                />
                            )}
                            {job.progress.installPercent !== null && (
                                <PhaseProgress
                                    label={tr("Installation et configuration")}
                                    value={job.progress.installPercent}
                                />
                            )}
                            {running && job.progress.detail && (
                                <p className="text-sm text-slate-400 break-words">
                                    {job.progress.detail}
                                </p>
                            )}
                            {running && job.progress.installPercent === 100 && (
                                <p className="text-sm text-amber-300">
                                    {tr("Finalisation en cours : attends la confirmation avant de redémarrer.")}
                                </p>
                            )}
                        </div>
                    ) : (
                        running && (
                            <>
                                <div className="lb-update-indeterminate mt-3" />
                                <p className="mt-2 text-xs text-slate-400">
                                    {tr("En attente des premières informations de progression fournies par APT.")}
                                </p>
                            </>
                        )
                    )}
                    {job.log && (
                        <button
                            className="lb-secondary mt-3 flex items-center gap-2"
                            onClick={() => setJournal(true)}
                        >
                            <FileText size={18} /> {tr("Journal de l’opération")}
                        </button>
                    )}
                </div>
            )}
            {error && <p className="text-rose-300">{error}</p>}
            {data && !data.adminAvailable && (
                <p className="text-amber-300">
                    {tr("L’autorisation graphique polkit (pkexec) n’est pas disponible.")}
                </p>
            )}
            <div className="flex flex-wrap gap-2">
                <button
                    className="lb-secondary"
                    disabled={busy || running}
                    onClick={() => void check()}
                >
                    {tr("Vérifier")}
                </button>
                <button
                    className="lb-secondary"
                    disabled={
                        busy || running || blocked || !data?.adminAvailable
                    }
                    onClick={() => void action("refresh")}
                >
                    {tr("Actualiser la liste")}
                </button>
                <button
                    className="lb-primary"
                    disabled={
                        busy ||
                        running ||
                        blocked ||
                        !data?.adminAvailable ||
                        !data.packages.length
                    }
                    onClick={() => void action("install")}
                >
                    {tr("Installer les mises à jour")}
                </button>
            </div>
            {journal &&
                job &&
                createPortal(
                    <Journal
                        log={job.log}
                        running={running}
                        close={() => setJournal(false)}
                    />,
                    document.body,
                )}
        </section>
    );
}

function PhaseProgress({ label, value }: { label: string; value: number }) {
    
    const pct = Math.min(100, Math.max(0, value));
    return (
        <div>
            <div className="mb-1 flex justify-between text-sm">
                <span>{label}</span>
                <strong className="text-teal-300">{pct.toFixed(1)} %</strong>
            </div>
            <div
                className="lb-update-track"
                role="progressbar"
                aria-label={label}
                aria-valuenow={pct}
                aria-valuemin={0}
                aria-valuemax={100}
            >
                <div className="lb-update-fill" style={{ width: `${pct}%` }} />
            </div>
        </div>
    );
}
function Journal({
    log,
    running,
    close,
}: {
    log: string;
    running: boolean;
    close: () => void;
}) {
    const { tr } = useI18n();
    const scroll = useTouchScroll();
    const ref = useRef<HTMLDivElement>(null);
    const following = useRef(true);
    const [follow, setFollow] = useState(true);
    useEffect(() => {
        if (following.current && ref.current)
            ref.current.scrollTop = ref.current.scrollHeight;
    }, [log]);
    function onScroll() {
        const el = ref.current;
        if (!el) return;
        const near = el.scrollHeight - el.scrollTop - el.clientHeight < 35;
        following.current = near;
        setFollow(near);
    }
    function bottom() {
        following.current = true;
        setFollow(true);
        if (ref.current) ref.current.scrollTop = ref.current.scrollHeight;
    }
    return (
        <div className="lb-overlay" style={{ zIndex: 80 }}>
            <section
                className="lb-panel lb-os-journal text-slate-100"
                role="dialog"
                aria-modal="true"
                aria-label={tr("Journal de l’opération")}
            >
                <div className="mb-3 flex shrink-0 items-center justify-between gap-3">
                    <div>
                        <p className="lb-eyebrow">RASPBERRY PI OS</p>
                        <h2 className="text-xl font-bold">
                            {tr("Journal de l’opération")}
                        </h2>
                        <p className="text-xs text-slate-400">
                            {running
                                ? tr("Installation en cours")
                                : tr("Opération terminée")}{" "}
                            · {follow ? tr("Suivi en direct") : tr("Défilement manuel")}
                        </p>
                    </div>
                    <button
                        className="lb-icon"
                        onClick={close}
                        aria-label={tr("Fermer le journal")}
                    >
                        <X />
                    </button>
                </div>
                <div
                    ref={ref}
                    className="lb-scroll lb-os-log"
                    data-lb-scroll
                    {...scroll}
                    onScroll={onScroll}
                >
                    <pre className="whitespace-pre-wrap break-words text-xs leading-relaxed">
                        {log}
                    </pre>
                </div>
                <div className="mt-3 flex justify-end">
                    <button
                        className="lb-secondary flex items-center gap-2"
                        onClick={bottom}
                    >
                        <ArrowDown size={18} /> {tr("Dernières lignes")}
                    </button>
                </div>
            </section>
        </div>
    );
}
