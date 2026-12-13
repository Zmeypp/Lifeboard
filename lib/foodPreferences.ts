import { validMealSchedule, type MealSchedule } from "./mealSchedule";

export type Exclusion = {
    name: string;
    mode: "total" | "fresh" | "except" | "limit" | "avoid" | "family";
    exceptions: string[];
    maximum: number;
    familyRules?: FamilyRules;
};
export type FoodRule = "allow" | "deny";
export const foodGroups = [
    {
        id: "raw",
        label: "Produits bruts / frais",
        description:
            "Produit brut, découpes fraîches ou surgelées non préparées.",
    },
    {
        id: "deli",
        label: "Charcuteries",
        description:
            "Charcuteries, salaisons, jambons, saucisses et viandes fumées.",
    },
    {
        id: "breaded",
        label: "Produits panés",
        description: "Nuggets, tenders, cordons-bleus et produits panés.",
    },
    {
        id: "prepared",
        label: "Plats préparés",
        description:
            "Plats composés et recettes prêtes, y compris gyozas, nems, raviolis et pizzas.",
    },
    {
        id: "sauce",
        label: "Bouillons et sauces",
        description: "Bouillons, fonds, extraits, sauces et condiments.",
    },
    {
        id: "processed",
        label: "Autres produits transformés",
        description:
            "Conserves, produits cuits ou transformés non classés précédemment.",
    },
    {
        id: "other",
        label: "Autres produits du catalogue",
        description:
            "Autres produits identifiés de la famille ; ne présume pas que tout produit inconnu appartient à cette catégorie.",
    },
] as const;
export type FoodGroupId = (typeof foodGroups)[number]["id"];
export type FamilyRules = {
    base: FoodRule;
    groups: Partial<Record<FoodGroupId, FoodRule>>;
    products: { name: string; rule: FoodRule }[];
};
export function legacyFamilyRules(e: Exclusion): FamilyRules {
    return e.mode === "family" && e.familyRules
        ? e.familyRules
        : {
              base: "deny",
              groups: {},
              products:
                  e.mode !== "total"
                      ? e.exceptions.map((name) => ({ name, rule: "allow" }))
                      : [],
          };
}
export function effectiveFoodRule(
    rules: FamilyRules,
    group: FoodGroupId,
    name: string,
): FoodRule {
    const fold = (s: string) =>
        s
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .replace(/œ/g, "oe")
            .trim();
    return (
        rules.products.find((p) => fold(p.name) === fold(name))?.rule ??
        rules.groups[group] ??
        rules.base
    );
}
function validFamilyRules(r: unknown): r is FamilyRules {
    if (!r || typeof r !== "object") return false;
    const v = r as FamilyRules;
    return (
        ["allow", "deny"].includes(v.base) &&
        !!v.groups &&
        typeof v.groups === "object" &&
        !Array.isArray(v.groups) &&
        Object.entries(v.groups).every(
            ([k, x]) =>
                foodGroups.some((g) => g.id === k) &&
                ["allow", "deny"].includes(x),
        ) &&
        Array.isArray(v.products) &&
        v.products.length <= 500 &&
        v.products.every(
            (p) =>
                p &&
                typeof p.name === "string" &&
                p.name.trim().length > 0 &&
                p.name.length <= 200 &&
                ["allow", "deny"].includes(p.rule),
        )
    );
}
export type FoodPreferences = {
    budget: number;
    count: number;
    portions: number;
    maxMinutes: number;
    difficulty: "easy" | "medium" | "hard";
    meatRequired: boolean;
    exclusions: Exclusion[];
    equipment: string[];
    favorites: string[];
    wishes: string[];
};
export type TemporaryException = { family: string; product: string };
export type RecipeSlot = {
    portions: number;
    wish: string;
    temporaryExceptions?: TemporaryException[];
    schedule?: MealSchedule;
};
export const equipmentOptions = [
    "Plaques de cuisson",
    "Poêle",
    "Casserole",
    "Four",
    "Micro-ondes",
    "Air fryer",
    "Friteuse",
    "Grill / plancha",
    "Autocuiseur / Cookeo",
    "Robot cuiseur",
    "Mixeur",
    "Blender",
    "Cuiseur à riz",
    "Appareil à croque-monsieur",
    "Crêpière",
    "Bouilloire",
    "Grille-pain",
];
export const ingredientSuggestions = [
    "Poulet",
    "Dinde",
    "Bœuf",
    "Porc",
    "Agneau",
    "Canard",
    "Poisson",
    "Fruits de mer",
    "Champignons",
    "Œufs",
    "Lait",
    "Crème fraîche",
    "Fromage",
    "Camembert",
    "Jambon",
    "Lardons",
    "Saucisses",
    "Pâtes",
    "Riz",
    "Pommes de terre",
    "Tomates",
    "Courgettes",
    "Oignons",
    "Ail",
    "Poivrons",
    "Carottes",
    "Lentilles",
    "Haricots",
    "Pois chiches",
    "Brocoli",
    "Chou-fleur",
    "Épinards",
    "Aubergines",
    "Maïs",
    "Olives",
    "Moutarde",
    "Soja",
    "Gluten",
    "Arachides",
    "Noix",
];
export const wishSuggestions = [
    "Crêpes salées",
    "Galettes bretonnes",
    "Pâtes carbonara",
    "Pâtes au camembert",
    "Croque-monsieur",
    "Wraps",
    "Burgers maison",
    "Tacos",
    "Raclette",
    "Gratin de pâtes",
    "Riz sauté",
    "Quiche lorraine",
    "Pizza maison",
    "Omelette",
    "Chili con carne",
    "Curry",
    "Poulet au curry",
    "Hachis parmentier",
    "Lasagnes",
    "Saucisses lentilles",
    "Gnocchis",
    "Salade composée",
    "Sandwich chaud",
    "Quesadillas",
    "Risotto",
    "Tartiflette",
    "Pommes de terre sautées",
    "Soupe",
    "Pâtes bolognaise",
    "Fajitas",
    "Boulettes sauce tomate",
];
export const defaultFoodPreferences: FoodPreferences = {
    budget: 35,
    count: 7,
    portions: 2,
    maxMinutes: 20,
    difficulty: "easy",
    meatRequired: true,
    exclusions: [
        { name: "Champignons", mode: "total", exceptions: [], maximum: 0 },
        { name: "Poisson", mode: "total", exceptions: [], maximum: 0 },
    ],
    equipment: [],
    favorites: [],
    wishes: [],
};
const int = (n: unknown, min: number, max: number) =>
    typeof n === "number" && Number.isInteger(n) && n >= min && n <= max;
const short = (s: unknown): s is string =>
    typeof s === "string" && s.trim().length > 0 && s.length <= 100;
const texts = (a: unknown): a is string[] =>
    Array.isArray(a) && a.length <= 50 && a.every(short);
export function validPreferences(p: unknown): p is FoodPreferences {
    if (!p || typeof p !== "object") return false;
    const v = p as FoodPreferences;
    return (
        int(v.budget, 1, 1000) &&
        int(v.count, 1, 14) &&
        int(v.portions, 1, 12) &&
        int(v.maxMinutes, 5, 240) &&
        ["easy", "medium", "hard"].includes(v.difficulty) &&
        typeof v.meatRequired === "boolean" &&
        texts(v.equipment) &&
        texts(v.favorites) &&
        texts(v.wishes) &&
        Array.isArray(v.exclusions) &&
        v.exclusions.length <= 50 &&
        v.exclusions.every(
            (e) =>
                e &&
                short(e.name) &&
                [
                    "total",
                    "fresh",
                    "except",
                    "limit",
                    "avoid",
                    "family",
                ].includes(e.mode) &&
                Array.isArray(e.exceptions) &&
                e.exceptions.length <= 50 &&
                e.exceptions.every(
                    (s) =>
                        typeof s === "string" &&
                        s.trim().length > 0 &&
                        s.length <= 200,
                ) &&
                int(e.maximum, 0, 14) &&
                (e.mode === "family"
                    ? validFamilyRules(e.familyRules)
                    : e.familyRules === undefined ||
                      validFamilyRules(e.familyRules)),
        )
    );
}
// Previous LifeBoard versions stored exceptions as one text field. Preserve
// existing preferences and migrate comma/semicolon-separated values in place.
export function normalizePreferences(input: unknown): FoodPreferences | null {
    if (!input || typeof input !== "object") return null;
    const raw = input as Record<string, unknown>;
    const candidate = {
        ...raw,
        exclusions: Array.isArray(raw.exclusions)
            ? raw.exclusions.map((e) =>
                  e && typeof e === "object" && typeof e.exceptions === "string"
                      ? {
                            ...e,
                            exceptions: [
                                ...new Set(
                                    e.exceptions
                                        .split(/[,;\n]+/)
                                        .map((s: string) => s.trim())
                                        .filter(Boolean),
                                ),
                            ],
                        }
                      : e,
              )
            : raw.exclusions,
    };
    return validPreferences(candidate) ? candidate : null;
}
export function validSlots(
    slots: unknown,
    p: FoodPreferences,
): slots is RecipeSlot[] {
    return (
        Array.isArray(slots) &&
        slots.length >= 1 && slots.length <= 14 &&
        (slots.some((s) => s?.schedule !== undefined)
            ? slots.every((s, i) => validMealSchedule(s?.schedule) &&
                s.schedule.nextLunch < s.portions &&
                slots.every((other, j) => i === j || !other?.schedule ||
                    (!(s.schedule.day === other.schedule.day && s.schedule.service === other.schedule.service) &&
                     !(s.schedule.nextLunch > 0 && other.schedule.day === s.schedule.day + 1 && other.schedule.service === "lunch"))))
            : slots.length === p.count) &&
        slots.every(
            (s) =>
                s &&
                int(s.portions, 1, 12) &&
                typeof s.wish === "string" &&
                s.wish.length <= 100 &&
                (!s.wish || p.wishes.includes(s.wish)) &&
                (s.temporaryExceptions === undefined ||
                    (Array.isArray(s.temporaryExceptions) &&
                        s.temporaryExceptions.length <= 20 &&
                        (!!s.wish || s.temporaryExceptions.length === 0) &&
                        s.temporaryExceptions.every(
                            (x: TemporaryException) =>
                                x &&
                                typeof x.family === "string" &&
                                p.exclusions.some((e) => e.name === x.family) &&
                                typeof x.product === "string" &&
                                x.product.trim().length > 0 &&
                                x.product.length <= 100,
                        ))),
        ) &&
        new Set(slots.filter((s) => s.wish).map((s) => s.wish)).size ===
            slots.filter((s) => s.wish).length
    );
}
export function defaultSlots(p: FoodPreferences): RecipeSlot[] {
    return Array.from({ length: p.count }, (_, i) => ({
        portions: p.portions,
        wish: p.wishes[i] ?? "",
    }));
}
