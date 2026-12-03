"use client";
import { useEffect, useState } from "react";
import QRCode from "react-qr-code";
type Transfer = {
    type: string;
    version: number;
    id: string;
    key: string;
    expires: number;
};
type Energy = {
    configured: boolean;
    prm: string;
    price: number;
    subscription: number;
    budget: number;
    readings: { date: string; kwh: number }[];
    lastSync: number;
};
const format = (n: number) =>
    n.toLocaleString("fr-FR", { maximumFractionDigits: 2 });
export default function EnergyPage() {
    const [data, setData] = useState<Energy | null>(null),
        [prm, setPrm] = useState(""),
        [token, setToken] = useState(""),
        [price, setPrice] = useState(""),
        [subscription, setSubscription] = useState(""),
        [budget, setBudget] = useState(""),
        [error, setError] = useState(""),
        [busy, setBusy] = useState(false);
    const [transfer, setTransfer] = useState<Transfer | null>(null);
    const [transferNote, setTransferNote] = useState("");
    async function transferAction(action: string, id?: string) {
        const r = await fetch("/api/energy", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action, id }),
        });
        if (!r.ok) throw Error("Transfert indisponible");
        return r.json();
    }
    useEffect(() => {
        if (!transfer) return;
        let cancelled = false;
        const timer = setInterval(async () => {
            try {
                const result = await transferAction(
                    "transfer.status",
                    transfer.id,
                );
                if (cancelled) return;
                if (result.completed) {
                    setTransfer(null);
                    setTransferNote("Configuration reçue depuis le téléphone.");
                    await call("read");
                } else if (result.expired) {
                    setTransfer(null);
                    setTransferNote("QR code expiré. Génère-en un nouveau.");
                }
            } catch {}
        }, 1800);
        return () => {
            cancelled = true;
            clearInterval(timer);
            void transferAction("transfer.cancel", transfer.id).catch(() => {});
        };
    }, [transfer]);
    async function call(action: string, extra: Record<string, unknown> = {}) {
        setBusy(true);
        setError("");
        try {
            const r = await fetch("/api/energy", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action, ...extra }),
            });
            const d = await r.json();
            if (!r.ok) throw Error(d.error);
            setData(d);
            if (action === "read") {
                setPrice(String(d.price));
                setSubscription(String(d.subscription));
                setBudget(String(d.budget));
            }
            if (action === "save") {
                setPrm("");
                setToken("");
            }
        } catch (e) {
            setError(e instanceof Error ? e.message : "Erreur");
        } finally {
            setBusy(false);
        }
    }
    useEffect(() => {
        void call("read");
    }, []);
    useEffect(() => {
        if (data?.configured && Date.now() - data.lastSync > 6 * 3600000)
            void call("refresh");
    }, [data?.configured, data?.lastSync]);
    const recent = data?.readings.slice(-30) ?? [],
        month = new Intl.DateTimeFormat("en-CA", {
            timeZone: "Europe/Paris",
            year: "numeric",
            month: "2-digit",
        })
            .format(new Date())
            .slice(0, 7);
    const total =
        data?.readings
            .filter((r) => r.date.startsWith(month))
            .reduce((n, r) => n + r.kwh, 0) ?? 0;
    const cost = total * (data?.price ?? 0) + (data?.subscription ?? 0),
        max = Math.max(1, ...recent.map((r) => r.kwh));
    return (
        <>
            <div className="lb-page-heading lb-section-hero mb-4">
                <div>
                    <p className="lb-eyebrow">LINKY / ÉNERGIE</p>
                    <h1>Électricité</h1>
                    <p>Comprendre et maîtriser ta consommation quotidienne.</p>
                </div>
                <button
                    className="lb-primary"
                    disabled={busy || !data?.configured}
                    onClick={() => void call("refresh")}
                >
                    {busy ? "Chargement…" : "Actualiser"}
                </button>
            </div>
            {error && (
                <p role="alert" className="lb-panel text-rose-300 mb-4">
                    {error}
                </p>
            )}
            <div className="grid gap-3 md:grid-cols-3 mb-4">
                {[
                    [
                        "Dernier relevé",
                        recent.length
                            ? format(recent.at(-1)!.kwh) + " kWh"
                            : "—",
                    ],
                    ["Ce mois-ci", format(total) + " kWh"],
                    [
                        "Estimation du mois",
                        data?.price
                            ? format(cost) + " €"
                            : "Tarif non renseigné",
                    ],
                ].map(([label, value]) => (
                    <div className="lb-panel" key={label}>
                        <p className="text-slate-400">{label}</p>
                        <p className="text-3xl font-bold mt-2">{value}</p>
                    </div>
                ))}
            </div>
            <section className="lb-panel mb-4">
                <h2 className="font-bold mb-3">30 derniers relevés</h2>
                {recent.length ? (
                    <div className="flex items-end gap-1 h-48">
                        {recent.map((r) => (
                            <div
                                className="flex flex-col justify-end flex-1 min-w-0 h-full"
                                key={r.date}
                                title={`${r.date} : ${format(r.kwh)} kWh`}
                            >
                                <div
                                    className="bg-teal-400 rounded-t"
                                    style={{
                                        height: `${Math.max(1, (r.kwh / max) * 85)}%`,
                                    }}
                                />
                                <span className="text-[9px] text-slate-400 text-center">
                                    {r.date.slice(8)}
                                </span>
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="text-slate-400">
                        Aucune donnée synchronisée.
                    </p>
                )}
                {data?.budget ? (
                    <>
                        <p className="mt-4">
                            Budget mensuel : {format(cost)} € /{" "}
                            {format(data.budget)} €
                        </p>
                        <progress
                            className="w-full accent-teal-400"
                            value={cost}
                            max={data.budget}
                        />
                    </>
                ) : null}
                <p className="text-xs text-slate-400 mt-3">
                    Coûts estimatifs (tarif unique, abonnement mensuel inclus).
                    Les données Enedis ne sont pas en temps réel.
                </p>
            </section>
            <details className="lb-panel" open={!data?.configured}>
                <summary className="font-bold cursor-pointer">
                    Configurer le compteur et les tarifs
                </summary>
                <p className="my-3 text-slate-400">
                    Autorise le partage auprès de{" "}
                    <a
                        className="text-teal-300 underline"
                        href="https://conso.boris.sh/"
                        target="_blank"
                        rel="noreferrer"
                    >
                        Conso API
                    </a>
                    , puis saisis ton PRM (14 chiffres) et ton jeton personnel
                    ici. Ils restent sur ton Raspberry.
                </p>
                <div className="rounded-2xl bg-white/5 p-4 mb-4">
                    <h3 className="font-bold mb-2">
                        Configurer depuis LifeBoard Mobile
                    </h3>
                    <p className="text-sm text-slate-400 mb-3">
                        Enregistre ton compteur sur ton téléphone, puis scanne
                        ce QR code depuis sa page Électricité. Le transfert est
                        chiffré et le code expire après cinq minutes.
                    </p>
                    {!transfer ? (
                        <button
                            className="lb-primary"
                            type="button"
                            onClick={() =>
                                void transferAction("transfer.create")
                                    .then(setTransfer)
                                    .catch(() =>
                                        setTransferNote(
                                            "Transfert indisponible.",
                                        ),
                                    )
                            }
                        >
                            Afficher le QR code de transfert
                        </button>
                    ) : (
                        <div className="flex flex-col items-center gap-3">
                            <div className="bg-white rounded-xl p-3">
                                <QRCode
                                    value={JSON.stringify(transfer)}
                                    size={210}
                                />
                            </div>
                            <button
                                className="lb-secondary"
                                type="button"
                                onClick={() => setTransfer(null)}
                            >
                                Annuler
                            </button>
                        </div>
                    )}
                    {transferNote && (
                        <p className="text-teal-300 mt-2" role="status">
                            {transferNote}
                        </p>
                    )}
                </div>
                <form
                    className="grid gap-3"
                    onSubmit={(e) => {
                        e.preventDefault();
                        void call("save", {
                            prm,
                            token,
                            price: Number(price),
                            subscription: Number(subscription),
                            budget: Number(budget),
                        });
                    }}
                >
                    <label>
                        PRM{" "}
                        <input
                            className="lb-input w-full"
                            inputMode="numeric"
                            placeholder={data?.prm || "14 chiffres"}
                            value={prm}
                            onChange={(e) => setPrm(e.target.value)}
                        />
                    </label>
                    <label>
                        Jeton Conso API{" "}
                        <input
                            className="lb-input w-full"
                            type="password"
                            placeholder={
                                data?.configured
                                    ? "Jeton enregistré"
                                    : "Jeton personnel"
                            }
                            value={token}
                            onChange={(e) => setToken(e.target.value)}
                        />
                    </label>
                    <div className="grid md:grid-cols-3 gap-3">
                        {[
                            ["Prix TTC du kWh (€)", price, setPrice],
                            [
                                "Abonnement mensuel (€)",
                                subscription,
                                setSubscription,
                            ],
                            ["Budget mensuel (€)", budget, setBudget],
                        ].map(([label, value, set]) => (
                            <label key={String(label)}>
                                {String(label)}
                                <input
                                    className="lb-input w-full"
                                    type="number"
                                    step="0.001"
                                    min="0"
                                    value={String(value)}
                                    onChange={(e) =>
                                        (set as (s: string) => void)(
                                            e.target.value,
                                        )
                                    }
                                />
                            </label>
                        ))}
                    </div>
                    <button className="lb-primary" disabled={busy}>
                        Enregistrer
                    </button>
                </form>
            </details>
        </>
    );
}
