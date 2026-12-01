"use client";

import { useI18n } from "@/components/i18n/LanguageProvider";
import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import {
    Plus,
    X,
    Check,
    Heart,
    ChefHat,
    SlidersHorizontal,
    Search,
    ShieldCheck,
    ArrowRight,
    Sparkles,
} from "lucide-react";
import {
    type FoodPreferences as Prefs,
    type Exclusion,
    type RecipeSlot,
    equipmentOptions,
    ingredientSuggestions,
    wishSuggestions,
    defaultSlots,
} from "@/lib/foodPreferences";
import useTouchScroll from "@/hooks/useTouchScroll";
import FamilyRulesPanel from "./FamilyRulesPanel";
import WishExceptions, { type WishCatalog } from "./WishExceptions";

function SearchAdd({
    label,
    options = [],
    existing,
    onAdd,
    kind = "ingredient",
    family = "",
}: {
    label: string;
    options?: string[];
    existing: string[];
    onAdd: (s: string) => void;
    kind?: "ingredient" | "dish" | "exception";
    family?: string;
}) {
    const { tr } = useI18n();
    const [q, setQ] = useState("");
    const [open, setOpen] = useState(false);
    const [height, setHeight] = useState<number | null>(null);
    const [remote, setRemote] = useState<string[]>([]);
    const [loading, setLoading] = useState(false);
    const [catalog, setCatalog] = useState<
        "complete" | "partial" | "fallback" | null
    >(null);
    const input = useRef<HTMLInputElement>(null);
    const scroll = useTouchScroll();
    useEffect(() => {
        if (!open) return;
        const v = window.visualViewport;
        const resize = () => setHeight(v?.height ?? window.innerHeight);
        resize();
        input.current?.focus({ preventScroll: true });
        v?.addEventListener("resize", resize);
        window.addEventListener("resize", resize);
        return () => {
            v?.removeEventListener("resize", resize);
            window.removeEventListener("resize", resize);
        };
    }, [open]);
    useEffect(() => {
        if (!open) return;
        let cancelled = false;
        const controller = new AbortController();
        setRemote([]);
        setLoading(true);
        const timer = setTimeout(async () => {
            try {
                const params = new URLSearchParams({
                    kind,
                    q: q.trim(),
                    family,
                });
                const res = await fetch(`/api/food-catalog?${params}`, {
                    cache: "no-store",
                    signal: controller.signal,
                });
                if (!res.ok) throw Error();
                const data = await res.json();
                if (!cancelled) {
                    setRemote(Array.isArray(data.results) ? data.results : []);
                    setCatalog(data.catalog ?? "fallback");
                }
            } catch {
                if (!cancelled && !controller.signal.aborted)
                    setCatalog("fallback");
            } finally {
                if (!cancelled) setLoading(false);
            }
        }, 250);
        return () => {
            cancelled = true;
            clearTimeout(timer);
            controller.abort();
        };
    }, [open, q, kind, family]);
    const fold = (s: string) =>
        s
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .replace(/œ/g, "oe")
            .trim();
    const normalized = fold(q);
    const local = options
        .filter((s) => fold(s).includes(normalized))
        .slice(0, 8);
    const found = [
        ...new Map(
            [...remote, ...local]
                .filter((s) => !existing.some((x) => fold(x) === fold(s)))
                .map((s) => [fold(s), s]),
        ).values(),
    ].slice(0, 40);
    function add(s: string) {
        if (!s.trim() || existing.some((x) => fold(x) === fold(s))) return;
        onAdd(s.trim());
        setQ("");
        setOpen(false);
    }
    return (
        <div className="space-y-2">
            <button
                type="button"
                className="lb-secondary flex w-full items-center gap-2 text-left"
                onClick={() => setOpen(true)}
            >
                <Search size={18} />
                {label}
            </button>
            {open &&
                createPortal(
                    <div className="lb-city-overlay">
                        <section
                            className="lb-panel lb-city-dialog text-slate-100"
                            style={
                                height
                                    ? { maxHeight: Math.max(160, height - 24) }
                                    : undefined
                            }
                            role="dialog"
                            aria-modal="true"
                            aria-label={label}
                        >
                            <div className="flex items-center justify-between gap-2">
                                <h3 className="font-bold">{label}</h3>
                                <button
                                    className="lb-icon"
                                    aria-label={tr("Fermer la recherche")}
                                    onClick={() => setOpen(false)}
                                >
                                    <X size={20} />
                                </button>
                            </div>
                            <div className="flex gap-2 shrink-0">
                                <input
                                    ref={input}
                                    className="input"
                                    aria-label={label}
                                    placeholder={label}
                                    maxLength={100}
                                    value={q}
                                    onChange={(e) => setQ(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter") {
                                            e.preventDefault();
                                            add(q);
                                        }
                                    }}
                                />
                                <button
                                    className="lb-primary shrink-0"
                                    aria-label={`${tr("Ajouter")} ${label}`}
                                    disabled={!q.trim()}
                                    onClick={() => add(q)}
                                >
                                    <Plus size={20} />
                                </button>
                            </div>
                            <div
                                className="lb-city-results lb-scroll"
                                data-lb-scroll
                                {...scroll}
                            >
                                {found.map((s) => (
                                    <button
                                        className="lb-city-option justify-between text-sm"
                                        key={s}
                                        onClick={() => add(s)}
                                    >
                                        {s}{" "}
                                        <Plus size={16} className="inline" />
                                    </button>
                                ))}
                                {!found.length && (
                                    <p className="p-3 text-sm text-slate-400">
                                        {loading
                                            ? tr("Chargement du catalogue alimentaire…")
                                            : tr("Aucune suggestion. Tu peux ajouter ton propre terme avec le bouton +.")}
                                    </p>
                                )}
                            </div>
                            <p className="lb-city-credit text-[10px] text-slate-400">
                                {loading
                                    ? tr("Recherche dans le catalogue…")
                                    : catalog === "complete"
                                      ? tr("Catalogue Open Food Facts en cache local")
                                      : catalog === "partial"
                                        ? tr("Catalogue partiel disponible")
                                        : catalog === "fallback"
                                          ? tr("Suggestions de secours · catalogue indisponible")
                                          : tr("Suggestions alimentaires")}{" "}
                                ·{" "}
                                <a
                                    href="https://world.openfoodfacts.org"
                                    target="_blank"
                                    rel="noreferrer"
                                    className="underline"
                                >
                                    Open Food Facts
                                </a>{" "}
                                (ODbL)
                            </p>
                        </section>
                    </div>,
                    document.body,
                )}
        </div>
    );
}
const modes: {
    value: Exclusion["mode"];
    label: string;
    description: string;
}[] = [
    {
        value: "total",
        label: tr("Exclusion totale"),
        description: "Toutes les formes et dérivés de cet aliment.",
    },
    {
        value: "fresh",
        label: tr("Éviter le produit brut"),
        description:
            "Toutes les découpes et préparations à base de produit brut ; dérivés et charcuteries autorisés sauf mention contraire.",
    },
    {
        value: "limit",
        label: tr("Limiter"),
        description: "Nombre maximal de recettes contenant cet aliment.",
    },
    {
        value: "except",
        label: tr("Exclure sauf exceptions"),
        description:
            "Toute la famille est exclue, sauf les produits explicitement autorisés.",
    },
    {
        value: "avoid",
        label: tr("Éviter si possible"),
        description: "Préférence souple, pas une interdiction.",
    },
];
export default function FoodPreferences({
    value,
    onChange,
    onGenerate,
}: {
    value: Prefs;
    onChange: (p: Prefs) => void;
    onGenerate: () => void;
}) {
    const { tr } = useI18n();
    const set = (patch: Partial<Prefs>) => onChange({ ...value, ...patch });
    const [tab, setTab] = useState<
        "wishes" | "rules" | "generation" | "equipment"
    >("wishes");
    const sections = [
        {
            id: "wishes",
            label: tr("Mes envies"),
            detail: tr("{count} en attente", {count:value.wishes.length}),
            icon: Heart,
        },
        {
            id: "rules",
            label: tr("Exclusions"),
            detail: tr("{count} familles", {count:value.exclusions.length}),
            icon: ShieldCheck,
        },
        {
            id: "generation",
            label: tr("Recettes"),
            detail: tr("{count} plats · {budget} €", {count:value.count,budget:value.budget}),
            icon: SlidersHorizontal,
        },
        {
            id: "equipment",
            label: tr("Ma cuisine"),
            detail: tr("{count} équipements", {count:value.equipment.length}),
            icon: ChefHat,
        },
    ] as const;
    useEffect(() => {
        void fetch("/api/food-catalog?kind=ingredient&q=", {
            cache: "no-store",
        }).catch(() => {});
    }, []);
    function update(i: number, patch: Partial<Exclusion>) {
        set({
            exclusions: value.exclusions.map((e, j) =>
                i === j ? { ...e, ...patch } : e,
            ),
        });
    }
    return (
        <>
            <div className="lb-page-heading lb-food-hero mb-4">
                <div>
                    <p className="lb-eyebrow">
                        {tr("À TABLE · TON ASSISTANT CUISINE")}
                    </p>
                    <h1>{tr("À ton goût.")}</h1>
                    <p>
                        {tr("Tes envies, tes règles, ta cuisine. LifeBoard s’adapte à toi.")}
                    </p>
                </div>
                <button
                    className="lb-primary flex items-center gap-2"
                    onClick={onGenerate}
                >
                    <Sparkles size={18} /> {tr("Aller à la cuisine")}{" "}
                    <ArrowRight size={17} />
                </button>
            </div>
            <nav className="lb-food-tabs" aria-label={tr("Préférences alimentaires")}>
                {sections.map((s) => (
                    <button
                        key={s.id}
                        aria-pressed={tab === s.id}
                        className={`lb-food-tab ${tab === s.id ? "active" : ""}`}
                        onClick={() => setTab(s.id)}
                    >
                        <span className="lb-food-tab-icon">
                            <s.icon size={22} />
                        </span>
                        <span className="min-w-0 text-left">
                            <strong>{s.label}</strong>
                            <small>{s.detail}</small>
                        </span>
                    </button>
                ))}
            </nav>
            <div className="lb-food-section" key={tab}>
                {tab === "generation" && (
                    <section className="lb-panel space-y-3">
                        <h2 className="flex items-center gap-2 text-xl font-bold">
                            <SlidersHorizontal size={22} /> {tr("Paramètres de génération")}
                        </h2>
                        <div className="grid grid-cols-2 gap-3">
                            {(
                                [
                                    {
                                        key: "budget",
                                        label: tr("Budget total (€)"),
                                        min: 1,
                                        max: 1000,
                                    },
                                    {
                                        key: "count",
                                        label: tr("Nombre de recettes"),
                                        min: 1,
                                        max: 14,
                                    },
                                    {
                                        key: "portions",
                                        label: tr("Portions par défaut"),
                                        min: 1,
                                        max: 12,
                                    },
                                    {
                                        key: "maxMinutes",
                                        label: tr("Temps maximal (min)"),
                                        min: 5,
                                        max: 240,
                                    },
                                ] as const
                            ).map((f) => (
                                <label
                                    key={f.key}
                                    className="text-sm text-slate-400"
                                >
                                    {f.label}
                                    <input
                                        className="input mt-1"
                                        type="number"
                                        min={f.min}
                                        max={f.max}
                                        value={value[f.key]}
                                        onChange={(e) => {
                                            const n = Number(e.target.value);
                                            if (
                                                Number.isInteger(n) &&
                                                n >= f.min &&
                                                n <= f.max
                                            )
                                                set({ [f.key]: n });
                                        }}
                                    />
                                </label>
                            ))}
                        </div>
                        <label className="text-sm text-slate-400 block">
                            {tr("Difficulté")}
                            <select
                                className="lb-select mt-1 w-full"
                                value={value.difficulty}
                                onChange={(e) =>
                                    set({
                                        difficulty: e.target
                                            .value as Prefs["difficulty"],
                                    })
                                }
                            >
                                <option value="easy">{tr("Facile")}</option>
                                <option value="medium">{tr("Intermédiaire")}</option>
                                <option value="hard">{tr("Avancée")}</option>
                            </select>
                        </label>
                        <label className="flex gap-2 items-center">
                            <input
                                type="checkbox"
                                checked={value.meatRequired}
                                onChange={(e) =>
                                    set({ meatRequired: e.target.checked })
                                }
                            />{" "}
                            {tr("Viande obligatoire dans chaque plat")}
                        </label>
                        <p className="text-xs text-slate-400">
                            {tr("Les portions peuvent être ajustées individuellement avant chaque génération. Les recettes restent sans jour imposé.")}
                        </p>
                    </section>
                )}
                {tab === "wishes" && (
                    <section className="lb-panel lb-wishes-panel space-y-4">
                        <h2 className="flex items-center gap-2 text-xl font-bold">
                            <Heart size={22} className="text-rose-300" /> {tr("Mes envies")}
                        </h2>
                        <p className="text-sm text-slate-400">
                            {tr("Pour ta prochaine sélection, par exemple des crêpes salées. Tu pourras choisir à quelle recette et combien de portions.")}
                        </p>
                        <SearchAdd
                            label={tr("Une envie de plat…")}
                            kind="dish"
                            options={wishSuggestions}
                            existing={value.wishes}
                            onAdd={(s) => set({ wishes: [...value.wishes, s] })}
                        />
                        <div className="flex flex-wrap gap-2">
                            {value.wishes.map((s) => (
                                <button
                                    className="lb-secondary flex items-center gap-2"
                                    key={s}
                                    onClick={() =>
                                        set({
                                            wishes: value.wishes.filter(
                                                (x) => x !== s,
                                            ),
                                        })
                                    }
                                >
                                    {s}
                                    <X size={15} />
                                </button>
                            ))}
                        </div>
                        {!value.wishes.length && (
                            <div className="lb-wishes-empty">
                                <Heart size={30} />
                                <div>
                                    <strong>
                                        {tr("Qu’est-ce qui te ferait plaisir ?")}
                                    </strong>
                                    <p>
                                        {tr("Ajoute une envie : elle sera disponible à la prochaine génération.")}
                                    </p>
                                </div>
                            </div>
                        )}
                        <p className="text-xs text-slate-400">
                            {tr("Les envies utilisées sont retirées après une génération réussie. Les autres restent en attente.")}
                        </p>
                    </section>
                )}
                {tab === "rules" && (
                    <FamilyRulesPanel
                        exclusions={value.exclusions}
                        onChange={(exclusions) => set({ exclusions })}
                        addControl={
                            <SearchAdd
                                label={tr("Ajouter une famille")}
                                options={ingredientSuggestions}
                                existing={value.exclusions.map((e) => e.name)}
                                onAdd={(name) =>
                                    set({
                                        exclusions: [
                                            ...value.exclusions,
                                            {
                                                name,
                                                mode: "family",
                                                exceptions: [],
                                                maximum: 1,
                                                familyRules: {
                                                    base: "deny",
                                                    groups: {},
                                                    products: [],
                                                },
                                            },
                                        ],
                                    })
                                }
                            />
                        }
                        addProduct={(family, existing, onAdd) => (
                            <SearchAdd
                                label={tr("Ajouter un produit pour {family}", {family})}
                                kind="exception"
                                family={family}
                                existing={existing}
                                onAdd={onAdd}
                            />
                        )}
                    />
                )}
                {tab === "equipment" && (
                    <section className="lb-panel space-y-3">
                        <h2 className="flex items-center gap-2 text-xl font-bold">
                            <ChefHat size={22} /> {tr("Équipements disponibles")}
                        </h2>
                        <p className="text-sm text-slate-400">
                            {tr("Coche uniquement ce que tu possèdes. Si rien n’est sélectionné, aucune restriction d’équipement n’est ajoutée.")}
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                            {equipmentOptions.map((e) => (
                                <button
                                    key={e}
                                    aria-pressed={value.equipment.includes(e)}
                                    className={`lb-secondary flex items-center gap-2 text-left ${value.equipment.includes(e) ? "!border-teal-400 !bg-teal-500/15" : ""}`}
                                    onClick={() =>
                                        set({
                                            equipment: value.equipment.includes(
                                                e,
                                            )
                                                ? value.equipment.filter(
                                                      (x) => x !== e,
                                                  )
                                                : [...value.equipment, e],
                                        })
                                    }
                                >
                                    <span className="shrink-0 w-5 h-5 rounded border border-slate-400 grid place-items-center">
                                        {value.equipment.includes(e) && (
                                            <Check
                                                size={16}
                                                className="text-teal-300"
                                            />
                                        )}
                                    </span>
                                    <span className="text-sm">{tr(e)}</span>
                                </button>
                            ))}
                        </div>
                        <h3 className="font-bold mt-4">{tr("Aliments préférés")}</h3>
                        <SearchAdd
                            label={tr("Un aliment préféré…")}
                            options={ingredientSuggestions}
                            existing={value.favorites}
                            onAdd={(s) =>
                                set({ favorites: [...value.favorites, s] })
                            }
                        />
                        <div className="flex flex-wrap gap-2">
                            {value.favorites.map((s) => (
                                <button
                                    key={s}
                                    className="lb-secondary flex gap-2 items-center"
                                    onClick={() =>
                                        set({
                                            favorites: value.favorites.filter(
                                                (x) => x !== s,
                                            ),
                                        })
                                    }
                                >
                                    {s}
                                    <X size={15} />
                                </button>
                            ))}
                        </div>
                    </section>
                )}
            </div>
        </>
    );
}

export function GenerationSetup({
    preferences,
    onClose,
    onConfirm,
}: {
    preferences: Prefs;
    onClose: () => void;
    onConfirm: (slots: RecipeSlot[]) => void;
}) {
    const { tr } = useI18n();
    const [slots, setSlots] = useState(() => defaultSlots(preferences));
    const [catalog, setCatalog] = useState<WishCatalog>({});
    const [loadingCatalog, setLoadingCatalog] = useState(false);
    const hasWish = slots.some((s) => s.wish);
    useEffect(() => {
        if (!hasWish || !preferences.exclusions.length) return;
        const controller = new AbortController();
        setLoadingCatalog(true);
        Promise.all(
            preferences.exclusions.map(async (e) => {
                try {
                    const r = await fetch(
                        `/api/food-family?quick=1&family=${encodeURIComponent(e.name)}`,
                        { signal: controller.signal },
                    );
                    if (!r.ok) return [e.name, []] as const;
                    const data = await r.json();
                    return [e.name, data.groups ?? []] as const;
                } catch {
                    return [e.name, []] as const;
                }
            }),
        ).then((entries) => {
            if (!controller.signal.aborted) {
                setCatalog(Object.fromEntries(entries));
                setLoadingCatalog(false);
            }
        });
        return () => controller.abort();
    }, [hasWish, preferences.exclusions]);
    const scroll = useTouchScroll();
    function edit(i: number, patch: Partial<RecipeSlot>) {
        setSlots((s) =>
            s.map((v, j) =>
                i === j
                    ? {
                          ...v,
                          ...patch,
                          ...(patch.wish !== undefined && patch.wish !== v.wish
                              ? { temporaryExceptions: [] }
                              : {}),
                      }
                    : v,
            ),
        );
    }
    return (
        <div className="lb-overlay">
            <section
                className="lb-panel flex flex-col max-h-[92dvh] w-full max-w-3xl overflow-hidden"
                role="dialog"
                aria-modal="true"
                aria-label={tr("Configurer la sélection")}
            >
                <div className="flex justify-between gap-3 mb-3">
                    <div>
                        <h2 className="text-2xl font-bold">
                            {tr("Configurer ta sélection")}
                        </h2>
                        <p className="text-slate-400 text-sm">
                            {tr("{count} recettes libres · budget {budget} € · sans jour attribué", {count:preferences.count,budget:preferences.budget})}
                        </p>
                    </div>
                    <button
                        className="lb-icon"
                        aria-label={tr("Fermer")}
                        onClick={onClose}
                    >
                        <X />
                    </button>
                </div>
                <div
                    className="lb-scroll min-h-0 flex-1 overflow-y-auto space-y-2"
                    data-lb-scroll
                    {...scroll}
                >
                    <p className="text-sm text-teal-300">
                        {tr("Choisis les portions de chaque recette. Pour un invité, mets 4 portions sur le plat souhaité et associe éventuellement une envie.")}
                    </p>
                    {slots.map((s, i) => (
                        <div className="lb-recipe-setup rounded-xl p-3" key={i}>
                            <div className="flex flex-wrap items-center gap-3">
                                <strong className="min-w-24">
                                    {tr("Recette")} {i + 1}
                                </strong>
                                <label className="flex items-center gap-2 text-sm">
                                    {tr("Portions")}
                                    <select
                                        aria-label={`${tr("Portions")} · ${tr("Recette")} ${i + 1}`}
                                        className="lb-select"
                                        value={s.portions}
                                        onChange={(e) =>
                                            edit(i, {
                                                portions: Number(
                                                    e.target.value,
                                                ),
                                            })
                                        }
                                    >
                                        {Array.from(
                                            { length: 12 },
                                            (_, n) => n + 1,
                                        ).map((n) => (
                                            <option key={n}>{n}</option>
                                        ))}
                                    </select>
                                </label>
                                <select
                                    aria-label={`${tr("Envie")} · ${tr("Recette")} ${i + 1}`}
                                    className="lb-select flex-1 min-w-40"
                                    value={s.wish}
                                    onChange={(e) =>
                                        edit(i, { wish: e.target.value })
                                    }
                                >
                                    <option value="">{tr("Idée libre de l’IA")}</option>
                                    {preferences.wishes.map((w) => (
                                        <option
                                            key={w}
                                            value={w}
                                            disabled={slots.some(
                                                (v, j) =>
                                                    j !== i && v.wish === w,
                                            )}
                                        >
                                            {w}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            {s.wish && (
                                <WishExceptions
                                    wish={s.wish}
                                    exclusions={preferences.exclusions}
                                    catalog={catalog}
                                    loading={loadingCatalog}
                                    value={s.temporaryExceptions ?? []}
                                    onChange={(temporaryExceptions) =>
                                        edit(i, { temporaryExceptions })
                                    }
                                />
                            )}
                        </div>
                    ))}
                    {preferences.wishes.length >
                        slots.filter((s) => s.wish).length && (
                        <p className="text-xs text-amber-300">
                            {tr("Les envies non associées ne seront pas demandées dans cette sélection.")}
                        </p>
                    )}
                </div>
                <div className="flex gap-3 mt-4">
                    <button className="lb-secondary flex-1" onClick={onClose}>
                        {tr("Annuler")}
                    </button>
                    <button
                        className="lb-primary flex-1"
                        disabled={hasWish && loadingCatalog}
                        onClick={() => onConfirm(slots)}
                    >
                        {hasWish && loadingCatalog
                            ? tr("Vérification des envies…")
                            : tr("Générer {count} recettes", {count:slots.length})}
                    </button>
                </div>
            </section>
        </div>
    );
}
