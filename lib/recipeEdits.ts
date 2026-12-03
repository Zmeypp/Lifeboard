import type { MealDay, MealPlan, ShoppingItem } from "@/types/mealPlan";

export const recipeKey = (plan: MealPlan, meal: MealDay) =>
    `${plan.generated_at}:${meal.date}`;
export function scaleRecipe(day: MealDay, portions: number): MealDay {
    if (
        !Number.isInteger(portions) ||
        portions < 1 ||
        portions > 24 ||
        day.meal.portions < 1
    )
        throw Error("Portions invalides");
    const ratio = portions / day.meal.portions;
    return {
        ...day,
        meal: {
            ...day.meal,
            portions,
            estimated_cost:
                Math.round(day.meal.estimated_cost * ratio * 100) / 100,
        },
        ingredients: day.ingredients.map((i) => ({
            ...i,
            quantity: Math.round(i.quantity * ratio * 1000) / 1000,
        })),
    };
}
const normalized = (name: string) =>
    name
        .trim()
        .toLocaleLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
export function applyRecipeEdits(
    plan: MealPlan,
    edits: Record<string, MealDay>,
): MealPlan {
    const days = plan.days.map((d) => edits[recipeKey(plan, d)] ?? d);
    if (days.every((d, i) => d === plan.days[i])) return plan;
    const shopping_list: Record<string, ShoppingItem[]> = {};
    for (const day of days)
        for (const i of day.ingredients) {
            if (i.from_pantry) continue;
            const same = (j: ShoppingItem) =>
                normalized(i.name) === normalized(j.name) &&
                normalized(i.unit) === normalized(j.unit);
            const category =
                Object.keys(plan.shopping_list).find((k) =>
                    plan.shopping_list[k].some(same),
                ) ?? "grocery";
            const original = plan.shopping_list[category]?.find(same);
            const list = (shopping_list[category] ??= []);
            const existing = list.find(same);
            const cost =
                original && original.quantity > 0
                    ? (original.estimated_cost * i.quantity) / original.quantity
                    : 0;
            if (existing) {
                existing.quantity =
                    Math.round((existing.quantity + i.quantity) * 1000) / 1000;
                existing.estimated_cost += cost;
            } else
                list.push({
                    name: i.name,
                    unit: i.unit,
                    quantity: i.quantity,
                    estimated_cost: cost,
                });
        }
    return {
        ...plan,
        days,
        shopping_list,
        budget: {
            ...plan.budget,
            estimated:
                Math.round(
                    days.reduce((n, d) => n + d.meal.estimated_cost, 0) * 100,
                ) / 100,
        },
    };
}
