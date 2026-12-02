"use client";
import { useState } from "react";
import QRCode from "react-qr-code";
import { Smartphone, X } from "lucide-react";
import { useI18n } from "@/components/i18n/LanguageProvider";
import { resolveMobileDownloadUrl } from "./MobileInstall";
import { companionKioskKey } from "@/lib/mobileCompanion";

export default function MobilePairing() {
    const { tr } = useI18n();
    const [qr, setQr] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    async function open(rotate = false) {
        setLoading(true);
        setError("");
        setQr("");
        try {
            const baseUrl = new URL(
                await resolveMobileDownloadUrl(
                    window.location,
                    AbortSignal.timeout(8000),
                ),
            ).origin;
            const res = await fetch("/api/mobile/companion", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "X-LifeBoard-Kiosk-Key": companionKioskKey(),
                },
                body: JSON.stringify({ action: rotate ? "rotate" : "pair" }),
                signal: AbortSignal.timeout(8000),
            });
            if (!res.ok) throw Error();
            const { token } = await res.json();
            setQr(
                JSON.stringify({
                    type: "lifeboard-pair",
                    version: 2,
                    baseUrl,
                    token,
                }),
            );
        } catch {
            setError(
                tr(
                    "Connexion mobile indisponible. Utilise l’écran local du Raspberry Pi.",
                ),
            );
        } finally {
            setLoading(false);
        }
    }
    return (
        <section className="lb-panel space-y-3">
            <h2 className="flex items-center gap-2 text-xl font-bold">
                <Smartphone size={22} /> {tr("Synchronisation mobile")}
            </h2>
            <p className="text-sm text-slate-400">
                {tr(
                    "Connecte ton téléphone sur ton réseau domestique pour synchroniser tes courses, recettes, envies et tâches.",
                )}
            </p>
            <button
                className="lb-primary w-full"
                disabled={loading}
                onClick={() => void open()}
            >
                {tr("Connecter un téléphone")}
            </button>
            {error && (
                <p role="alert" className="text-rose-300">
                    {error}
                </p>
            )}
            {qr && (
                <div className="lb-overlay">
                    <section
                        className="lb-panel w-full max-w-md space-y-4"
                        role="dialog"
                        aria-modal="true"
                    >
                        <div className="flex items-center justify-between">
                            <h2 className="font-bold text-xl">
                                {tr("Connecter un téléphone")}
                            </h2>
                            <button
                                className="lb-icon"
                                onClick={() => setQr("")}
                                aria-label={tr("Fermer")}
                            >
                                <X />
                            </button>
                        </div>
                        <div className="bg-white p-3 rounded-xl w-fit mx-auto">
                            <QRCode value={qr} size={210} />
                        </div>
                        <p className="text-sm text-slate-300">
                            {tr(
                                "Dans LifeboardMobile, ouvre les paramètres puis scanne ce QR code. Ne le partage pas hors de ton foyer.",
                            )}
                        </p>
                        <button
                            className="lb-secondary w-full"
                            onClick={() => {
                                if (
                                    window.confirm(
                                        tr(
                                            "Déconnecter tous les téléphones déjà associés ?",
                                        ),
                                    )
                                )
                                    void open(true);
                            }}
                        >
                            {tr("Renouveler la clé de connexion")}
                        </button>
                    </section>
                </div>
            )}
        </section>
    );
}
