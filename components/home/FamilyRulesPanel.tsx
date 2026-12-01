"use client";

import { useI18n } from "@/components/i18n/LanguageProvider";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
    Check,
    X,
    RotateCcw,
    ChevronDown,
    ChevronRight,
    Search,
    SlidersHorizontal,
} from "lucide-react";
import {
    type Exclusion,
    type FamilyRules,
    type FoodRule,
    type FoodGroupId,
    foodGroups,
    legacyFamilyRules,
    effectiveFoodRule,
} from "@/lib/foodPreferences";
type Group = {
    id: FoodGroupId;
    label: string;
    description: string;
    items: { name: string; aliases: string[] }[];
};
const fold = (s: string) =>
    s
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/œ/g, "oe")
        .trim();
function RuleButtons({
    value,
    onChange,
    label,
}: {
    value: FoodRule | "inherit";
    onChange: (r: FoodRule | "inherit") => void;
    label: string;
}) {
    const { tr } = useI18n();
    return (
        <div
            className="lb-family-rules"
            role="group"
            aria-label={`${tr("Règle")} ${label}`}
        >
            {(
                [
                    { id: "inherit", title: tr("Hériter"), Icon: RotateCcw },
                    { id: "allow", title: tr("Autoriser"), Icon: Check },
                    { id: "deny", title: tr("Exclure"), Icon: X },
                ] as const
            ).map(({ id, title, Icon }) => (
                <button
                    type="button"
                    title={title}
                    aria-label={`${title} ${label}`}
                    aria-pressed={value === id}
                    key={id}
                    onClick={() => onChange(id)}
                    className={`lb-family-rule ${value === id ? "selected " + id : ""}`}
                >
                    <Icon size={19} />
                </button>
            ))}
        </div>
    );
}
function Status({ rule }: { rule: FoodRule | "mixed" }) {
    const { tr } = useI18n();
    return (
        <span className={`lb-family-status ${rule}`}>
            {rule === "allow"
                ? tr("Autorisé")
                : rule === "deny"
                  ? tr("Exclu")
                  : tr("Mixte")}
        </span>
    );
}
export default function FamilyRulesPanel({
    exclusions,
    onChange,
    addControl,
    addProduct,
}: {
    exclusions: Exclusion[];
    onChange: (e: Exclusion[]) => void;
    addControl: ReactNode;
    addProduct: (
        family: string,
        existing: string[],
        onAdd: (name: string) => void,
    ) => ReactNode;
}) {
    const { tr, locale } = useI18n();
    const [selected, setSelected] = useState(exclusions[0]?.name ?? "");
    const previousFamilies = useRef(exclusions.map((e) => e.name));
    useEffect(() => {
        const added = exclusions.find(
            (e) => !previousFamilies.current.includes(e.name),
        );
        previousFamilies.current = exclusions.map((e) => e.name);
        if (added) setSelected(added.name);
    }, [exclusions]);
    const [groups, setGroups] = useState<Group[]>([]);
    const [loading, setLoading] = useState(false);
    const [catalog, setCatalog] = useState("");
    const [query, setQuery] = useState("");
    const [opened, setOpened] = useState<string[]>([]);
    const [limits, setLimits] = useState<Partial<Record<FoodGroupId, number>>>(
        {},
    );
    const [showPrompt, setShowPrompt] = useState(false);
    const current =
        exclusions.find((e) => e.name === selected) ?? exclusions[0];
    const family = current?.name ?? "";
    const rules: FamilyRules = current
        ? legacyFamilyRules(current)
        : { base: "deny" as const, groups: {}, products: [] };
    const legacy = Boolean(
        current && ["fresh", "limit", "avoid"].includes(current.mode),
    );
    useEffect(() => {
        if (!family) return;
        let active = true;
        const c = new AbortController();
        setGroups([]);
        setLoading(true);
        setCatalog("");
        setQuery("");
        setOpened([]);
        setLimits({});
        fetch(`/api/food-family?family=${encodeURIComponent(family)}`, {
            cache: "no-store",
            signal: c.signal,
        })
            .then((r) => {
                if (!r.ok) throw Error();
                return r.json();
            })
            .then((data) => {
                if (active) {
                    setGroups(data.groups ?? []);
                    setCatalog(data.catalog ?? "fallback");
                }
            })
            .catch(() => {
                if (active) setCatalog("fallback");
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
            c.abort();
        };
    }, [family]);
    const visibleGroups = useMemo(() => {
        const result: Group[] = foodGroups.map((g) => ({
            ...g,
            items: groups.find((x) => x.id === g.id)?.items ?? [],
        }));
        const known = new Set(
            result.flatMap((g) => g.items.map((p) => fold(p.name))),
        );
        const extra = rules.products
            .filter((p) => !known.has(fold(p.name)))
            .map((p) => ({ name: p.name, aliases: [] }));
        if (extra.length)
            result.find((g) => g.id === "other")!.items = [
                ...result.find((g) => g.id === "other")!.items,
                ...extra,
            ];
        return result.filter((g) => g.items.length || rules.groups[g.id]);
    }, [groups, rules.products, rules.groups]);
    function patch(p: Partial<Exclusion>) {
        if (current)
            onChange(
                exclusions.map((e) =>
                    e.name === current.name ? { ...e, ...p } : e,
                ),
            );
    }
    function apply(next: FamilyRules) {
        patch({ mode: "family", familyRules: next });
    }
    function groupRule(id: FoodGroupId, rule: FoodRule | "inherit") {
        const next = { ...rules.groups };
        if (rule === "inherit") delete next[id];
        else next[id] = rule;
        apply({ ...rules, groups: next });
    }
    function productRule(name: string, rule: FoodRule | "inherit") {
        const next = rules.products.filter((p) => fold(p.name) !== fold(name));
        if (rule !== "inherit") next.push({ name, rule });
        apply({ ...rules, products: next });
    }
    const summary = visibleGroups.flatMap((g) =>
        g.items.map((p) => effectiveFoodRule(rules, g.id, p.name)),
    );
    const allowed = summary.filter((v) => v === "allow").length;
    const groupAllows = Object.entries(rules.groups)
        .filter(([, r]) => r === "allow")
        .map(([id]) => foodGroups.find((g) => g.id === id)?.label ?? id);
    const groupDenies = Object.entries(rules.groups)
        .filter(([, r]) => r === "deny")
        .map(([id]) => foodGroups.find((g) => g.id === id)?.label ?? id);
    const productAllows = rules.products
        .filter((p) => p.rule === "allow")
        .map((p) => p.name);
    const productDenies = rules.products
        .filter((p) => p.rule === "deny")
        .map((p) => p.name);
    return (
        <section className="lb-panel lg:col-span-2 space-y-4">
            <div>
                <p className="lb-eyebrow">{tr("ALIMENTATION")}</p>
                <h2 className="text-2xl font-bold">
                    Exclusions &amp; exceptions
                </h2>
                <p className="text-sm text-slate-400">
                    {tr("Une règle pour toute une famille, avec des exceptions par sous-famille ou produit.")}
                </p>
            </div>
            <div className="lb-family-layout">
                <aside className="lb-family-column space-y-2">
                    <h3 className="font-bold">{tr("Mes familles")}</h3>
                    {exclusions.map((e) => (
                        <button
                            key={e.name}
                            onClick={() => setSelected(e.name)}
                            className={`lb-family-choice ${e.name === family ? "active" : ""}`}
                        >
                            <div className="min-w-0 flex-1 text-left">
                                <strong className="block">{e.name}</strong>
                                <span className="text-xs text-slate-400">
                                    {e.mode === "family" &&
                                    e.familyRules?.base === "allow"
                                        ? tr("Autorisé par défaut")
                                        : e.mode === "fresh"
                                          ? tr("Produit brut exclu")
                                          : e.mode === "avoid"
                                            ? tr("À éviter")
                                            : e.mode === "limit"
                                              ? tr("Limité")
                                              : tr("Exclu par défaut")}
                                </span>
                            </div>
                            <ChevronRight size={17} />
                        </button>
                    ))}
                    {addControl}
                </aside>
                {current ? (
                    <>
                        <div className="lb-family-editor space-y-3">
                            <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-900/50 p-3">
                                <div>
                                    <h3 className="text-xl font-bold">
                                        {current.name}
                                    </h3>
                                    <p className="text-xs text-slate-400">
                                        {loading
                                            ? tr("Chargement du catalogue…")
                                            : tr("{groups} sous-famille(s) · {products} produits à explorer", {groups:visibleGroups.length,products:summary.length})}
                                    </p>
                                </div>
                                <button
                                    className="lb-icon"
                                    aria-label={`${tr("Retirer")} ${current.name}`}
                                    onClick={() =>
                                        onChange(
                                            exclusions.filter(
                                                (e) => e.name !== current.name,
                                            ),
                                        )
                                    }
                                >
                                    <X />
                                </button>
                            </div>
                            <p className="text-sm text-slate-400">
                                {tr("Règle générale")}
                            </p>
                            <div className="grid grid-cols-2 gap-2">
                                <button
                                    className={`lb-family-base ${!legacy && rules.base === "deny" ? "active" : ""}`}
                                    onClick={() =>
                                        apply({ ...rules, base: "deny" })
                                    }
                                >
                                    <strong>{tr("× Exclure par défaut")}</strong>
                                    <span>{tr("Autoriser les exceptions")}</span>
                                </button>
                                <button
                                    className={`lb-family-base ${!legacy && rules.base === "allow" ? "active" : ""}`}
                                    onClick={() =>
                                        apply({ ...rules, base: "allow" })
                                    }
                                >
                                    <strong>{tr("✓ Autoriser par défaut")}</strong>
                                    <span>{tr("Exclure les exceptions")}</span>
                                </button>
                            </div>
                            <details className="text-sm rounded-xl border border-white/10 p-2">
                                <summary className="cursor-pointer text-slate-300">
                                    {tr("Autres modes (préférences souples)")}
                                </summary>
                                <div className="mt-2 space-y-2">
                                    <select
                                        aria-label={tr("Mode d’exclusion")}
                                        className="lb-select w-full"
                                        value={legacy ? current.mode : "family"}
                                        onChange={(e) => {
                                            const mode = e.target
                                                .value as Exclusion["mode"];
                                            if (mode === "family") apply(rules);
                                            else patch({ mode });
                                        }}
                                    >
                                        <option value="family">
                                            {tr("Règles par famille")}
                                        </option>
                                        <option value="fresh">
                                            {tr("Éviter le produit brut")}
                                        </option>
                                        <option value="limit">{tr("Limiter")}</option>
                                        <option value="avoid">
                                            {tr("Éviter si possible")}
                                        </option>
                                    </select>
                                    {current.mode === "limit" && (
                                        <label>
                                            {tr("Maximum de recettes")}{" "}
                                            <input
                                                className="input"
                                                type="number"
                                                min="0"
                                                max="14"
                                                value={current.maximum}
                                                onChange={(e) => {
                                                    const n = Number(
                                                        e.target.value,
                                                    );
                                                    if (
                                                        Number.isInteger(n) &&
                                                        n >= 0 &&
                                                        n <= 14
                                                    )
                                                        patch({ maximum: n });
                                                }}
                                            />
                                        </label>
                                    )}
                                    {legacy && (
                                        <>
                                            {addProduct(
                                                family,
                                                current.exceptions,
                                                (name) =>
                                                    patch({
                                                        exceptions: [
                                                            ...current.exceptions,
                                                            name,
                                                        ],
                                                    }),
                                            )}
                                            <div className="flex flex-wrap gap-2">
                                                {current.exceptions.map(
                                                    (name) => (
                                                        <button
                                                            key={name}
                                                            className="lb-secondary"
                                                            onClick={() =>
                                                                patch({
                                                                    exceptions:
                                                                        current.exceptions.filter(
                                                                            (
                                                                                v,
                                                                            ) =>
                                                                                v !==
                                                                                name,
                                                                        ),
                                                                })
                                                            }
                                                        >
                                                            {name} ×
                                                        </button>
                                                    ),
                                                )}
                                            </div>
                                        </>
                                    )}
                                </div>
                            </details>
                            {legacy ? (
                                <p className="rounded-xl bg-amber-500/10 p-3 text-sm text-amber-200">
                                    {tr("Ton ancien mode est conservé. Choisis une règle générale ci-dessus pour passer à la gestion détaillée des sous-familles.")}
                                </p>
                            ) : (
                                <>
                                    <div className="rounded-xl border border-sky-400/20 bg-sky-500/10 p-3 text-sm text-sky-100">
                                        {rules.base === "deny"
                                            ? tr("Tout produit de la famille {family} est exclu par défaut, même s’il n’est pas encore recensé.", {family})
                                            : tr("Tout produit de la famille {family} est autorisé par défaut, sauf exclusion explicite.", {family})}{" "}
                                        {tr("Les règles individuelles sont prioritaires.")}
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Search
                                            size={20}
                                            className="text-slate-400"
                                        />
                                        <input
                                            className="input"
                                            aria-label={tr("Rechercher dans la famille")}
                                            placeholder={tr("Ex. gyozas, jambon…")}
                                            value={query}
                                            onChange={(e) =>
                                                setQuery(e.target.value)
                                            }
                                        />
                                        {query && (
                                            <button
                                                className="lb-icon"
                                                aria-label={tr("Effacer la recherche")}
                                                onClick={() => setQuery("")}
                                            >
                                                <X size={17} />
                                            </button>
                                        )}
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <h3 className="font-bold">
                                            Sous-familles &amp; produits
                                        </h3>
                                        <button
                                            className="lb-link"
                                            onClick={() =>
                                                setOpened(
                                                    opened.length ===
                                                        visibleGroups.length
                                                        ? []
                                                        : visibleGroups.map(
                                                              (g) => g.id,
                                                          ),
                                                )
                                            }
                                        >
                                            {opened.length ===
                                            visibleGroups.length
                                                ? tr("Tout replier")
                                                : tr("Tout déplier")}
                                        </button>
                                    </div>
                                    <div className="flex flex-wrap gap-3 text-xs text-slate-400">
                                        <span>{tr("↺ Hériter")}</span>
                                        <span className="text-emerald-300">
                                            {tr("✓ Autoriser")}
                                        </span>
                                        <span className="text-rose-300">
                                            {tr("× Exclure")}
                                        </span>
                                    </div>
                                    {visibleGroups.map((g) => {
                                        const hits = g.items.filter(
                                            (p) =>
                                                !query ||
                                                fold(g.label).includes(
                                                    fold(query),
                                                ) ||
                                                [p.name, ...p.aliases].some(
                                                    (s) =>
                                                        fold(s).includes(
                                                            fold(query),
                                                        ),
                                                ),
                                        );
                                        if (query && !hits.length) return null;
                                        const isOpen =
                                            opened.includes(g.id) || !!query;
                                        const n = g.items.filter(
                                            (p) =>
                                                effectiveFoodRule(
                                                    rules,
                                                    g.id,
                                                    p.name,
                                                ) === "allow",
                                        ).length;
                                        const effective =
                                            n === 0
                                                ? "deny"
                                                : n === g.items.length
                                                  ? "allow"
                                                  : "mixed";
                                        const limit = limits[g.id] ?? 12;
                                        return (
                                            <article
                                                key={g.id}
                                                className="lb-family-group"
                                            >
                                                <div className="lb-family-group-head">
                                                    <button
                                                        className="lb-family-group-toggle"
                                                        aria-expanded={isOpen}
                                                        onClick={() =>
                                                            setOpened((v) =>
                                                                v.includes(g.id)
                                                                    ? v.filter(
                                                                          (x) =>
                                                                              x !==
                                                                              g.id,
                                                                      )
                                                                    : [
                                                                          ...v,
                                                                          g.id,
                                                                      ],
                                                            )
                                                        }
                                                    >
                                                        {isOpen ? (
                                                            <ChevronDown
                                                                size={18}
                                                            />
                                                        ) : (
                                                            <ChevronRight
                                                                size={18}
                                                            />
                                                        )}
                                                        <div>
                                                            <strong>
                                                                {tr(g.label)}
                                                            </strong>
                                                            <span className="block text-xs text-slate-400">
                                                                {g.items.length}{" "}
                                                                produits · {n}{" "}
                                                                autorisé(s)
                                                            </span>
                                                        </div>
                                                    </button>
                                                    <Status rule={effective} />
                                                    <RuleButtons
                                                        label={tr(g.label)}
                                                        value={
                                                            rules.groups[
                                                                g.id
                                                            ] ?? "inherit"
                                                        }
                                                        onChange={(r) =>
                                                            groupRule(g.id, r)
                                                        }
                                                    />
                                                </div>
                                                {isOpen && (
                                                    <div className="px-3 pb-2">
                                                        <p className="text-xs text-slate-400 mb-2">
                                                            {tr(g.description)}
                                                        </p>
                                                        {hits
                                                            .slice(0, limit)
                                                            .map((p) => {
                                                                const override =
                                                                    rules.products.find(
                                                                        (x) =>
                                                                            fold(
                                                                                x.name,
                                                                            ) ===
                                                                            fold(
                                                                                p.name,
                                                                            ),
                                                                    );
                                                                const effective =
                                                                    effectiveFoodRule(
                                                                        rules,
                                                                        g.id,
                                                                        p.name,
                                                                    );
                                                                return (
                                                                    <div
                                                                        className="lb-family-item"
                                                                        key={
                                                                            p.name
                                                                        }
                                                                    >
                                                                        <div className="flex-1 min-w-0">
                                                                            <p className="font-medium text-sm break-words">
                                                                                {
                                                                                    p.name
                                                                                }
                                                                            </p>
                                                                            <p className="text-xs text-slate-500">
                                                                                {override
                                                                                    ? tr("Règle individuelle")
                                                                                    : rules
                                                                                            .groups[
                                                                                            g
                                                                                                .id
                                                                                        ]
                                                                                      ? tr("Hérité de la sous-famille")
                                                                                      : tr("Hérité de la règle générale")}
                                                                            </p>
                                                                        </div>
                                                                        <Status
                                                                            rule={
                                                                                effective
                                                                            }
                                                                        />
                                                                        <RuleButtons
                                                                            label={
                                                                                p.name
                                                                            }
                                                                            value={
                                                                                override?.rule ??
                                                                                "inherit"
                                                                            }
                                                                            onChange={(
                                                                                r,
                                                                            ) =>
                                                                                productRule(
                                                                                    p.name,
                                                                                    r,
                                                                                )
                                                                            }
                                                                        />
                                                                    </div>
                                                                );
                                                            })}
                                                        {hits.length >
                                                            limit && (
                                                            <button
                                                                className="lb-secondary w-full mt-2"
                                                                onClick={() =>
                                                                    setLimits(
                                                                        (
                                                                            v,
                                                                        ) => ({
                                                                            ...v,
                                                                            [g.id]:
                                                                                limit +
                                                                                30,
                                                                        }),
                                                                    )
                                                                }
                                                            >
                                                                {tr("Afficher")}{" "}
                                                                {Math.min(
                                                                    30,
                                                                    hits.length -
                                                                        limit,
                                                                )}{" "}
                                                                autres produits
                                                            </button>
                                                        )}
                                                    </div>
                                                )}
                                            </article>
                                        );
                                    })}
                                    {loading && (
                                        <p className="text-sm text-slate-400">
                                            {tr("Recherche des sous-familles…")}
                                        </p>
                                    )}
                                    {!loading && !summary.length && (
                                        <p className="text-sm text-slate-400">
                                            {tr("Aucun produit recensé ; la règle générale reste applicable.")}
                                        </p>
                                    )}
                                    {addProduct(
                                        family,
                                        rules.products.map((p) => p.name),
                                        (name) =>
                                            productRule(
                                                name,
                                                rules.base === "deny"
                                                    ? "allow"
                                                    : "deny",
                                            ),
                                    )}
                                    <p className="text-xs text-slate-500">
                                        {tr("Classification indicative issue du catalogue.")}{" "}
                                        {catalog === "complete"
                                            ? tr("Open Food Facts · copie locale")
                                            : catalog === "partial"
                                              ? tr("Catalogue partiel")
                                              : catalog === "fallback"
                                                ? tr("Suggestions de secours")
                                                : tr("Chargement…")}
                                    </p>
                                </>
                            )}
                        </div>
                        <details className="lb-family-column lb-family-summary space-y-3">
                            <summary className="font-bold cursor-pointer">
                                {tr("Résumé des règles")} · {family}
                            </summary>
                            <h3 className="text-xl font-bold">{family}</h3>
                            {!legacy ? (
                                <>
                                    <div className="lb-family-metric">
                                        <span>{tr("Produits autorisés")}</span>
                                        <b className="text-emerald-300">
                                            {allowed}
                                        </b>
                                    </div>
                                    <div className="lb-family-metric">
                                        <span>{tr("Produits exclus")}</span>
                                        <b className="text-rose-300">
                                            {summary.length - allowed}
                                        </b>
                                    </div>
                                    <h4 className="font-bold text-sm">
                                        {tr("✓ Autorisations")}
                                    </h4>
                                    <div className="flex flex-wrap gap-1">
                                        {[
                                            ...groupAllows.map(
                                                (s) => `${tr(s)} (${tr("famille")})`,
                                            ),
                                            ...productAllows,
                                        ].map((s) => (
                                            <span
                                                key={s}
                                                className="lb-family-chip allow"
                                            >
                                                {s}
                                            </span>
                                        ))}
                                        {!groupAllows.length &&
                                            !productAllows.length && (
                                                <span className="text-xs text-slate-400">
                                                    {tr("Aucune règle spécifique")}
                                                </span>
                                            )}
                                    </div>
                                    <h4 className="font-bold text-sm">
                                        {tr("× Exclusions spécifiques")}
                                    </h4>
                                    <div className="flex flex-wrap gap-1">
                                        {[
                                            ...groupDenies.map(
                                                (s) => `${tr(s)} (${tr("famille")})`,
                                            ),
                                            ...productDenies,
                                        ].map((s) => (
                                            <span
                                                key={s}
                                                className="lb-family-chip deny"
                                            >
                                                {s}
                                            </span>
                                        ))}
                                        {!groupDenies.length &&
                                            !productDenies.length && (
                                                <span className="text-xs text-slate-400">
                                                    {tr("Aucune règle spécifique")}
                                                </span>
                                            )}
                                    </div>
                                </>
                            ) : (
                                <p className="text-sm text-slate-400">
                                    {tr("Mode existant conservé")} : {current.mode}.
                                </p>
                            )}
                            <button
                                className="lb-primary w-full"
                                onClick={() => setShowPrompt((v) => !v)}
                            >
                                <SlidersHorizontal size={17} />{" "}
                                {showPrompt
                                    ? tr("Masquer")
                                    : tr("Aperçu des règles IA")}
                            </button>
                            {showPrompt && (
                                <pre className="whitespace-pre-wrap break-words rounded-xl bg-slate-950/60 p-3 text-xs text-slate-300">
                                    {exclusions
                                        .map((e) => {
                                            if (
                                                e.mode === "family" &&
                                                e.familyRules
                                            ) {
                                                const r = e.familyRules;
                                                return `${e.name} : ${tr(r.base === "deny" ? "exclure" : "autoriser")} ${tr("par défaut")}.\n${Object.entries(
                                                    r.groups,
                                                )
                                                    .map(
                                                        ([id, v]) =>
                                                            `• ${foodGroups.find((g) => g.id === id)?.label ?? id} : ${tr(v === "allow" ? "autoriser" : "exclure")}`,
                                                    )
                                                    .join(
                                                        "\n",
                                                    )}\n${r.products.map((p) => `• ${p.name} : ${tr(p.rule === "allow" ? "autoriser" : "exclure")}`).join("\n")}`;
                                            }
                                            return `${e.name} : ${e.mode === "total" ? tr("exclusion totale") : e.mode === "except" ? tr("exclure sauf") + " " + e.exceptions.join(", ") : e.mode}`;
                                        })
                                        .join("\n\n")}
                                </pre>
                            )}
                        </details>
                    </>
                ) : (
                    <div className="lb-family-editor">
                        <p className="text-slate-400">
                            {tr("Ajoute une famille pour commencer.")}
                        </p>
                    </div>
                )}
            </div>
        </section>
    );
}
