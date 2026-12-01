import { readFile, mkdir, writeFile, rename } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { ingredientSuggestions, wishSuggestions } from "./foodPreferences";

export type CatalogKind = "ingredient" | "dish" | "exception";
type Source = "ingredients" | "categories";
export type CatalogEntry = {
    id: string;
    label: string;
    aliases: string[];
    parents: string[];
};
type Snapshot = { downloadedAt: number; entries: CatalogEntry[] };
type RawEntry = {
    name?: Record<string, string>;
    synonyms?: Record<string, string[]>;
    parents?: string[];
};
const directory = join(homedir(), ".cache", "lifeboard-food-catalog");
const TTL = 30 * 24 * 60 * 60 * 1000;
const states: Record<
    Source,
    {
        snapshot?: Snapshot;
        disk?: Promise<void>;
        pending?: Promise<Snapshot | undefined>;
        retryAt?: number;
    }
> = { ingredients: {}, categories: {} };

export function normalizeFood(text: string) {
    return text
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/œ/g, "oe")
        .replace(/[^a-z0-9]+/g, " ")
        .trim();
}
function familyWords(text: string) {
    return normalizeFood(text)
        .split(" ")
        .map((word) => (word.length > 3 ? word.replace(/s$/, "") : word))
        .join(" ");
}

export function compactTaxonomy(raw: Record<string, RawEntry>): CatalogEntry[] {
    return Object.entries(raw).map(([id, e]) => ({
        id,
        label: e.name?.fr?.trim() ?? "",
        aliases: [
            ...new Set(
                (e.synonyms?.fr ?? [])
                    .filter((s) => typeof s === "string" && s.trim())
                    .map((s) => s.trim()),
            ),
        ],
        parents: Array.isArray(e.parents) ? e.parents : [],
    }));
}

async function loadSource(source: Source): Promise<Snapshot | undefined> {
    const state = states[source];
    const file = join(directory, `${source}-v1.json`);
    if (!state.disk)
        state.disk = (async () => {
            try {
                const data: Snapshot = JSON.parse(await readFile(file, "utf8"));
                if (Array.isArray(data.entries) && data.entries.length > 100)
                    state.snapshot = data;
            } catch {}
        })();
    await state.disk;
    if (state.snapshot && Date.now() - state.snapshot.downloadedAt < TTL)
        return state.snapshot;
    if (state.pending) return state.snapshot ?? state.pending;
    if ((state.retryAt ?? 0) > Date.now()) return state.snapshot;
    state.pending = (async () => {
        try {
            const res = await fetch(
                `https://static.openfoodfacts.org/data/taxonomies/${source}.full.json`,
                {
                    cache: "no-store",
                    signal: AbortSignal.timeout(35000),
                    headers: {
                        "User-Agent":
                            "LifeBoard/1.0 (https://github.com/Zmeypp/Lifeboard)",
                    },
                },
            );
            if (!res.ok) throw Error("Taxonomie indisponible");
            const raw = await res.json();
            const entries = compactTaxonomy(raw);
            if (entries.length < 100) throw Error("Taxonomie incomplète");
            const snapshot = { downloadedAt: Date.now(), entries };
            state.snapshot = snapshot;
            try {
                await mkdir(directory, { recursive: true });
                const temp = `${file}.${process.pid}.tmp`;
                await writeFile(temp, JSON.stringify(snapshot), "utf8");
                await rename(temp, file);
            } catch {
                /* Memory cache still works. */
            }
            return snapshot;
        } catch {
            state.retryAt = Date.now() + 5 * 60000;
            return state.snapshot;
        }
    })().finally(() => {
        state.pending = undefined;
    });
    // A cached copy remains instantly usable even when its refresh fails or
    // the Raspberry Pi is offline. Only the initial download is awaited.
    return state.snapshot ?? state.pending;
}

// Only supplement missing everyday terms; the source of the large catalog is
// the downloaded taxonomy, not this small fallback.
const exceptionAliases: Record<string, string[]> = {
    poulet: [
        "Jambon de poulet",
        "Saucisses de poulet",
        "Blanc de poulet fumé",
        "Aiguillettes de poulet",
        "Filets de poulet",
        "Cuisses de poulet",
        "Poulet rôti",
        "Nuggets de poulet",
        "Bouillon de poulet",
    ],
    dinde: [
        "Jambon de dinde",
        "Saucisses de dinde",
        "Escalopes de dinde",
        "Filets de dinde",
        "Blanc de dinde fumé",
    ],
    boeuf: [
        "Bœuf haché",
        "Steak de bœuf",
        "Bresaola",
        "Boulettes de bœuf",
        "Bouillon de bœuf",
    ],
    porc: [
        "Jambon de porc",
        "Lardons",
        "Bacon",
        "Saucisses de porc",
        "Côtes de porc",
    ],
    fromage: [
        "Camembert",
        "Emmental",
        "Mozzarella",
        "Comté",
        "Fromage râpé",
        "Fromage frais",
    ],
    poisson: [
        "Saumon",
        "Thon",
        "Cabillaud",
        "Sardines",
        "Truite",
        "Filets de poisson",
    ],
    champignon: [
        "Champignons de Paris",
        "Girolles",
        "Pleurotes",
        "Cèpes",
        "Morilles",
    ],
    semoule: [
        "Semoule de blé dur",
        "Semoule de blé",
        "Semoule de maïs",
        "Semoule fine",
    ],
};
function descendants(entries: CatalogEntry[], roots: Set<string>) {
    const children = new Map<string, string[]>();
    for (const e of entries)
        for (const p of e.parents) {
            const list = children.get(p) ?? [];
            list.push(e.id);
            children.set(p, list);
        }
    const result = new Set(roots);
    const queue = [...roots];
    for (let i = 0; i < queue.length; i++)
        for (const child of children.get(queue[i]) ?? []) {
            if (!result.has(child)) {
                result.add(child);
                queue.push(child);
            }
        }
    return result;
}
function matchesFamily(e: CatalogEntry, family: string) {
    return [e.label, ...e.aliases].some((s) => {
        const words = familyWords(s);
        return words === family || ` ${words} `.includes(` ${family} `);
    });
}
function familyEntries(entries: CatalogEntry[], family: string) {
    const term = familyWords(family);
    const roots = new Set(
        entries.filter((e) => matchesFamily(e, term)).map((e) => e.id),
    );
    const related = descendants(entries, roots);
    return entries.filter(
        (e) => related.has(e.id) && familyWords(e.label) !== term,
    );
}
function rank(label: string, aliases: string[], query: string) {
    if (!query) return 1;
    const values = [label, ...aliases].map(normalizeFood);
    let r = 0;
    for (const v of values) {
        if (v === query) r = Math.max(r, 120);
        else if (v.startsWith(query)) r = Math.max(r, 100);
        else if (v.split(" ").some((w) => w.startsWith(query)))
            r = Math.max(r, 80);
        else if (v.includes(query)) r = Math.max(r, 60);
        else if (query.split(" ").every((w) => v.includes(w)))
            r = Math.max(r, 40);
    }
    return r;
}
export function searchCatalog(
    ingredients: CatalogEntry[],
    categories: CatalogEntry[],
    kind: CatalogKind,
    query: string,
    family = "",
) {
    const normalized = normalizeFood(query);
    let entries: CatalogEntry[];
    let seeds: string[];
    if (kind === "dish") {
        const meals = descendants(
            categories,
            new Set([
                "en:meals",
                "en:crepes-and-pancakes",
                "en:pizzas",
                "en:soups",
                "en:sandwiches",
            ]),
        );
        entries = categories.filter((e) => meals.has(e.id));
        seeds = wishSuggestions;
    } else if (kind === "exception") {
        const f = familyWords(family);
        if (!f) return [];
        entries = [
            ...familyEntries(ingredients, family),
            ...familyEntries(categories, family),
        ];
        seeds = exceptionAliases[f] ?? [];
    } else {
        entries = [...ingredients, ...categories];
        seeds = [...ingredientSuggestions, "Semoule", "Semoule de blé dur"];
    }
    const ranked = new Map<string, { label: string; score: number }>();
    function add(label: string, aliases: string[], bonus: number) {
        if (!label || label.length > 100) return;
        const key = normalizeFood(label);
        if (!key) return;
        const r = rank(label, aliases, normalized);
        if (!r) return;
        const score = r + bonus;
        const previous = ranked.get(key);
        if (!previous || previous.score < score)
            ranked.set(key, {
                label: label.charAt(0).toUpperCase() + label.slice(1),
                score,
            });
    }
    for (const s of seeds) add(s, [], 25);
    for (const e of entries) add(e.label, e.aliases, 0);
    return [...ranked.values()]
        .sort(
            (a, b) =>
                b.score - a.score ||
                a.label.length - b.label.length ||
                a.label.localeCompare(b.label, "fr"),
        )
        .slice(0, 40)
        .map((x) => x.label);
}

export async function searchFood(
    kind: CatalogKind,
    query: string,
    family: string,
) {
    const [ingredients, categories] = await Promise.all([
        loadSource("ingredients"),
        loadSource("categories"),
    ]);
    return {
        results: searchCatalog(
            ingredients?.entries ?? [],
            categories?.entries ?? [],
            kind,
            query,
            family,
        ),
        catalog:
            ingredients && categories
                ? "complete"
                : ingredients || categories
                  ? "partial"
                  : "fallback",
        source: "Open Food Facts",
        counts: {
            ingredients: ingredients?.entries.length ?? 0,
            categories: categories?.entries.length ?? 0,
        },
    };
}
