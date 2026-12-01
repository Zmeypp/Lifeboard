"use client";

import { useI18n } from "@/components/i18n/LanguageProvider";

import { useEffect, useState } from "react";
import { AlertTriangle, Check, Plus, X } from "lucide-react";
import {
    effectiveFoodRule,
    legacyFamilyRules,
    type Exclusion,
    type FoodGroupId,
    type TemporaryException,
} from "@/lib/foodPreferences";

type Group = { id: FoodGroupId; items: { name: string; aliases: string[] }[] };
export type WishCatalog = Record<string, Group[]>;
const fold = (s: string) =>
    s
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/œ/g, "oe")
        .replace(/[^a-z0-9]+/g, " ")
        .trim()
        .split(" ")
        .map((w) => (w.length > 3 ? w.replace(/s$/, "") : w))
        .join(" ");
const contains = (wish: string, word: string) =>
    !!fold(word) && ` ${fold(wish)} `.includes(` ${fold(word)} `);
const same = (a: TemporaryException, b: TemporaryException) =>
    a.family === b.family && fold(a.product) === fold(b.product);

export function detectWishConflicts(
    wish: string,
    exclusions: Exclusion[],
    catalog: WishCatalog,
): TemporaryException[] {
    const found: TemporaryException[] = [];
    for (const e of exclusions) {
        if (e.mode === "avoid" || e.mode === "limit") continue;
        const rules = legacyFamilyRules(e);
        const candidates = (catalog[e.name] ?? []).flatMap((g) =>
            g.items.map((p) => ({ ...p, group: g.id })),
        );
        for (const p of rules.products) {
            if (!candidates.some((c) => fold(c.name) === fold(p.name)))
                candidates.push({ name: p.name, aliases: [], group: "other" });
        }
        const matched = candidates.filter((p) =>
            [p.name, ...p.aliases].some((n) => contains(wish, n)),
        );
        if (!matched.length && contains(wish, e.name))
            matched.push({ name: e.name, aliases: [], group: "raw" });
        for (const p of matched) {
            const denied =
                e.mode === "fresh"
                    ? p.group === "raw" &&
                      !e.exceptions.some((n) => fold(n) === fold(p.name))
                    : effectiveFoodRule(rules, p.group, p.name) === "deny";
            if (
                denied &&
                !found.some((x) => same(x, { family: e.name, product: p.name }))
            )
                found.push({ family: e.name, product: p.name });
        }
    }
    return found;
}

export default function WishExceptions({
    wish,
    exclusions,
    catalog,
    loading,
    value,
    onChange,
}: {
    wish: string;
    exclusions: Exclusion[];
    catalog: WishCatalog;
    loading: boolean;
    value: TemporaryException[];
    onChange: (v: TemporaryException[]) => void;
}) {
    const { tr } = useI18n();
    const [manual, setManual] = useState(false);
    const [family, setFamily] = useState(exclusions[0]?.name ?? "");
    const [product, setProduct] = useState("");
    const suggestions = detectWishConflicts(wish, exclusions, catalog).filter(
        (x) => !value.some((y) => same(x, y)),
    );
    useEffect(() => {
        setManual(false);
        setProduct("");
    }, [wish]);
    const add = (x: TemporaryException) => {
        if (!value.some((y) => same(x, y)) && value.length < 20)
            onChange([...value, x]);
    };
    if (!wish || !exclusions.length) return null;
    return (
        <div className="lb-wish-exceptions">
            {suggestions.length > 0 && (
                <div className="lb-wish-conflict">
                    <div className="flex items-center gap-2 font-semibold">
                        <AlertTriangle size={17} /> {tr("Envie potentiellement incompatible")}
                    </div>
                    <p className="text-xs mt-1">
                        {tr("Autoriser exceptionnellement ces aliments pour ce plat ? Sans confirmation, tes exclusions restent actives.")}
                    </p>
                    <div className="flex flex-wrap gap-2 mt-2">
                        {suggestions.map((x) => (
                            <button
                                key={`${x.family}:${x.product}`}
                                className="lb-secondary lb-exception-confirm"
                                onClick={() => add(x)}
                            >
                                <Plus size={16} /> {tr("Autoriser")} {x.product}{" "}
                                <span className="text-xs opacity-70">
                                    ({x.family})
                                </span>
                            </button>
                        ))}
                    </div>
                </div>
            )}
            {value.length > 0 && (
                <div className="flex flex-wrap gap-2">
                    {value.map((x) => (
                        <button
                            key={`${x.family}:${x.product}`}
                            className="lb-exception-chip"
                            onClick={() =>
                                onChange(value.filter((y) => !same(x, y)))
                            }
                            aria-label={tr("Retirer l’autorisation temporaire {product}", {product:x.product})}
                        >
                            <Check size={16} /> {x.product} · {x.family}
                            <X size={15} />
                        </button>
                    ))}
                </div>
            )}
            <button className="lb-link" onClick={() => setManual((v) => !v)}>
                {manual ? tr("Fermer") : tr("+ Autorisation ponctuelle manuelle")}
            </button>
            {loading && (
                <p className="text-xs text-slate-400">
                    {tr("Recherche des conflits dans le catalogue…")}
                </p>
            )}
            {manual && (
                <div className="lb-exception-form">
                    <label className="text-xs text-slate-400">
                        {tr("Famille à déroger")}
                        <select
                            className="lb-select w-full mt-1"
                            value={family}
                            onChange={(e) => setFamily(e.target.value)}
                        >
                            {exclusions.map((e) => (
                                <option key={e.name}>{e.name}</option>
                            ))}
                        </select>
                    </label>
                    <label className="text-xs text-slate-400">
                        {tr("Aliment précis à autoriser")}
                        <input
                            className="input mt-1"
                            value={product}
                            maxLength={100}
                            onChange={(e) => setProduct(e.target.value)}
                            placeholder={tr("Ex. saumon")}
                        />
                    </label>
                    <button
                        className="lb-primary"
                        disabled={!product.trim() || !family}
                        onClick={() => {
                            add({ family, product: product.trim() });
                            setProduct("");
                            setManual(false);
                        }}
                    >
                        {tr("Autoriser pour ce plat")}
                    </button>
                </div>
            )}
            {value.length > 0 && (
                <p className="text-xs text-emerald-300">
                    {tr("Valable uniquement pour cette recette et cette génération.")}
                </p>
            )}
        </div>
    );
}
