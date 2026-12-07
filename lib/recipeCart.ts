import type { MealDay, MealPlan } from "@/types/mealPlan";
export type RecipeDraft = {
    portions: number;
    requests: string[];
    original: MealDay;
};
export type RevisionReceipt = {
    id: string;
    date: string;
    items: {
        title: string;
        newTitle: string;
        from: number;
        to: number;
        requests: string[];
    }[];
};
type CartState = {
    drafts: Record<string, RecipeDraft>;
    edits: Record<string, MealDay>;
    cooked: string[];
    bought: string[];
    selected: string | null;
    revisionReceipts: RevisionReceipt[];
};
const mealId = (plan: MealPlan, meal: MealDay) =>
    `${plan.generated_at}:${meal.date}:${meal.meal.title}`;
export function commitRecipeCart<T extends CartState>(
    state: T,
    plan: MealPlan,
    pending: [string, RecipeDraft][],
    replacements: Record<string, MealDay>,
    receipt: RevisionReceipt,
): T {
    if (
        !pending.length ||
        pending.some(
            ([id, draft]) =>
                !replacements[id] ||
                state.cooked.includes(mealId(plan, draft.original)) ||
                JSON.stringify(state.drafts[id]) !== JSON.stringify(draft),
        )
    )
        return state;
    const remaining = { ...state.drafts };
    let selected = state.selected;
    for (const [id, draft] of pending) {
        delete remaining[id];
        if (selected === mealId(plan, draft.original))
            selected = mealId(plan, replacements[id]);
    }
    return {
        ...state,
        edits: { ...state.edits, ...replacements },
        drafts: remaining,
        selected,
        bought: state.bought.filter(
            (id) => !id.startsWith(plan.generated_at + ":"),
        ),
        revisionReceipts: [receipt, ...state.revisionReceipts].slice(0, 100),
    };
}
