"use client";

import { useI18n } from "@/components/i18n/LanguageProvider";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Download, Smartphone, X } from "lucide-react";
import QRCode from "react-qr-code";
import useTouchScroll from "@/hooks/useTouchScroll";

const apkPath = "/mobile/LifeBoard-Mobile.apk";

export async function resolveMobileDownloadUrl(
    location: Pick<Location, "origin" | "hostname">,
    signal?: AbortSignal,
) {
    let origin = location.origin;
    if (["localhost", "127.0.0.1", "::1", "[::1]"].includes(location.hostname)) {
        const response = await fetch("/api/mobile/pairing", {
            cache: "no-store",
            signal,
        });
        const data = await response.json();
        if (!response.ok || data.success !== true || !data.baseUrl) {
            throw new Error(
                data.message || "Impossible de trouver l’adresse réseau de LifeBoard.",
            );
        }
        origin = data.baseUrl;
    }
    return new URL(apkPath, origin).href;
}

export default function MobileInstall() {
    const { tr } = useI18n();
    const [open, setOpen] = useState(false);
    const [url, setUrl] = useState("");
    const [error, setError] = useState("");
    const [attempt, setAttempt] = useState(0);
    const scroll = useTouchScroll();

    useEffect(() => {
        if (!open) return;
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 10000);
        let active = true;
        setUrl("");
        setError("");
        resolveMobileDownloadUrl(window.location, controller.signal)
            .then((address) => {
                if (active) setUrl(address);
            })
            .catch((e) => {
                if (active) setError(
                    e instanceof Error && e.name !== "AbortError"
                        ? e.message
                        : tr("Adresse réseau indisponible. Vérifie la connexion du Raspberry Pi."),
                );
            })
            .finally(() => clearTimeout(timeout));
        const escape = (event: KeyboardEvent) => {
            if (event.key === "Escape") setOpen(false);
        };
        window.addEventListener("keydown", escape);
        return () => {
            active = false;
            clearTimeout(timeout);
            controller.abort();
            window.removeEventListener("keydown", escape);
        };
    }, [open, attempt]);

    return (
        <section className="lb-panel space-y-4">
            <div className="flex items-start gap-3">
                <span className="lb-food-tab-icon" aria-hidden>
                    <Smartphone size={22} />
                </span>
                <div>
                    <p className="lb-eyebrow">{tr("APPLICATION ANDROID")}</p>
                    <h2 className="text-xl font-bold">LifeBoard Mobile</h2>
                </div>
            </div>
            <p className="text-sm text-slate-400">
                {tr("Installe l’application sur un nouveau téléphone ou télécharge l’APK fourni avec cette version de LifeBoard pour la mettre à jour.")}
            </p>
            <button type="button" className="lb-primary flex w-full items-center justify-center gap-2" onClick={() => {setUrl("");setError("");setOpen(true);}}>
                <Download size={20}/> {tr("Installer ou mettre à jour")}
            </button>
            {open && createPortal(
                <div className="lb-overlay" onClick={(event) => {
                    if (event.target === event.currentTarget) setOpen(false);
                }}>
                    <section
                        className="lb-panel lb-scroll w-full max-w-lg max-h-[92dvh] overflow-y-auto space-y-4"
                        data-lb-scroll {...scroll} role="dialog" aria-modal="true" aria-label={tr("Télécharger LifeBoard Mobile")}
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <p className="lb-eyebrow">LIFEBOARD MOBILE</p>
                                <h2 className="text-2xl font-bold">{tr("Télécharger l’application")}</h2>
                            </div>
                            <button type="button" className="lb-icon" onClick={() => setOpen(false)} aria-label={tr("Fermer")}>
                                <X size={24}/>
                            </button>
                        </div>
                        {url ? <>
                            <div className="mx-auto w-fit rounded-2xl bg-white p-3">
                                <QRCode value={url} size={180} level="M" style={{width: "min(180px, 55vw)", height: "auto"}} />
                            </div>
                            <p className="text-sm text-slate-300 text-center">{tr("Scanne le QR code avec ton téléphone Android connecté au même réseau Wi-Fi. Le téléchargement de l’APK se lance depuis son navigateur.")}</p>
                            <div className="rounded-xl bg-white/5 p-3 text-xs break-all text-slate-300">{url}</div>
                            <a className="lb-secondary flex items-center justify-center gap-2" href={url} download="LifeBoard-Mobile.apk">
                                <Download size={18}/> {tr("Télécharger l’APK directement")}
                            </a>
                            <p className="text-xs text-slate-400">{tr("Pour une mise à jour, installe l’APK par-dessus l’application existante.")}</p>
                        </> : error ? <>
                            <p className="text-sm text-rose-300" role="alert">{error}</p>
                            <button className="lb-secondary w-full" onClick={() => setAttempt((n) => n + 1)}>{tr("Réessayer")}</button>
                        </> : <p className="text-sm text-slate-400" role="status">{tr("Préparation du lien de téléchargement…")}</p>}
                    </section>
                </div>, document.body)}
        </section>
    );
}
