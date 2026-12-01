export type Exclusion = {
    name: string;
    mode: "total" | "fresh" | "except" | "limit" | "avoid";
    exceptions: string[];
    maximum: number;
};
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
export type RecipeSlot = { portions: number; wish: string };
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
                ["total", "fresh", "except", "limit", "avoid"].includes(
                    e.mode,
                ) &&
                Array.isArray(e.exceptions) &&
                e.exceptions.length <= 50 &&
                e.exceptions.every(
                    (s) =>
                        typeof s === "string" &&
                        s.trim().length > 0 &&
                        s.length <= 200,
                ) &&
                int(e.maximum, 0, 14),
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
        slots.length === p.count &&
        slots.every(
            (s) =>
                s &&
                int(s.portions, 1, 12) &&
                typeof s.wish === "string" &&
                s.wish.length <= 100 &&
                (!s.wish || p.wishes.includes(s.wish)),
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
