"use client";
import { useEffect, useState } from "react";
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
};
export default function OsUpdates() {
    const [data, setData] = useState<Packages | null>(null);
    const [job, setJob] = useState<Job | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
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
    async function action(kind: "refresh" | "install") {
        if (
            kind === "install" &&
            !window.confirm(
                "Installer les mises à jour de Raspberry Pi OS ? Garde le Raspberry Pi alimenté.",
            )
        )
            return;
        setError("");
        setBusy(true);
        try {
            await localSystem(`/os/${kind}`, {});
            setJob({
                state: "running",
                kind,
                message: "Autorisation système requise…",
                log: "",
            });
        } catch (e) {
            setError(String(e));
        } finally {
            setBusy(false);
        }
    }
    const running = job?.state === "running";
    return (
        <section className="lb-panel space-y-4">
            <p className="lb-eyebrow">RASPBERRY PI OS</p>
            <h2 className="text-xl font-bold">Mises à jour du système</h2>
            <p className="text-slate-400">
                Paquets du système, indépendamment de LifeBoard. Une
                autorisation administrateur du système peut être demandée à
                l’écran.
            </p>
            <div className="rounded-xl bg-white/5 p-4">
                {data ? (
                    <>
                        <p className="font-bold">{data.os}</p>
                        <p>
                            {data.packages.length} paquet(s) à mettre à jour
                            (liste locale)
                        </p>
                        {data.packages.length > 0 && (
                            <details className="mt-2 text-sm text-slate-300">
                                <summary>Voir les paquets</summary>
                                <p className="mt-2 break-words">
                                    {data.packages.join(", ")}
                                </p>
                            </details>
                        )}
                        {data.rebootRecommended && (
                            <p className="text-amber-300">
                                Redémarrage recommandé.
                            </p>
                        )}
                    </>
                ) : busy ? (
                    "Vérification…"
                ) : (
                    "Statut indisponible"
                )}
            </div>
            {job && job.state !== "idle" && (
                <div className="rounded-xl bg-white/5 p-4">
                    <p role="status">{job.message}</p>
                    {running && (
                        <div className="lb-update-indeterminate mt-3" />
                    )}
                    {job.log && (
                        <details className="mt-2">
                            <summary>Journal de l’opération</summary>
                            <pre
                                className="max-h-48 overflow-auto whitespace-pre-wrap break-words text-xs"
                                data-no-drag
                            >
                                {job.log}
                            </pre>
                        </details>
                    )}
                </div>
            )}
            {error && <p className="text-rose-300">{error}</p>}
            {data && !data.adminAvailable && (
                <p className="text-amber-300">
                    L’autorisation graphique polkit (pkexec) n’est pas
                    disponible.
                </p>
            )}
            <div className="flex flex-wrap gap-2">
                <button
                    className="lb-secondary"
                    disabled={busy || running}
                    onClick={() => void check()}
                >
                    Vérifier
                </button>
                <button
                    className="lb-secondary"
                    disabled={busy || running || !data?.adminAvailable}
                    onClick={() => void action("refresh")}
                >
                    Actualiser la liste
                </button>
                <button
                    className="lb-primary"
                    disabled={
                        busy ||
                        running ||
                        !data?.adminAvailable ||
                        !data.packages.length
                    }
                    onClick={() => void action("install")}
                >
                    Installer les mises à jour
                </button>
            </div>
        </section>
    );
}
