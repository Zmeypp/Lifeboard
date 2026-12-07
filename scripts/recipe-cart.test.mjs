import test from "node:test";
import assert from "node:assert/strict";
import { commitRecipeCart } from "../lib/recipeCart.ts";
import {
    applyRecipeEdits,
    recipeKey,
    scaleRecipe,
} from "../lib/recipeEdits.ts";
const plan = {
    generated_at: "test",
    days: [
        {
            date: "2026-12-07",
            meal: { title: "Riz", portions: 2, estimated_cost: 2 },
            ingredients: [
                { name: "Riz", quantity: 100, unit: "g", from_pantry: false },
            ],
        },
        {
            date: "2026-12-08",
            meal: { title: "Pâtes", portions: 2, estimated_cost: 3 },
            ingredients: [
                { name: "Pâtes", quantity: 100, unit: "g", from_pantry: false },
            ],
        },
    ],
    budget: { max: 20, estimated: 5 },
    shopping_list: {
        grocery: [
            { name: "Riz", quantity: 100, unit: "g", estimated_cost: 2 },
            { name: "Pâtes", quantity: 100, unit: "g", estimated_cost: 3 },
        ],
    },
};
const [a, b] = plan.days,
    ka = recipeKey(plan, a),
    kb = recipeKey(plan, b);
const drafts = {
    [ka]: { original: a, portions: 4, requests: [] },
    [kb]: { original: b, portions: 3, requests: ["Ajouter une sauce"] },
};
const state = {
    drafts,
    edits: {},
    cooked: [],
    bought: ["test:grocery:0", "old:grocery:0"],
    selected: "test:2026-12-07:Riz",
    revisionReceipts: [],
};
const receipt = { id: "receipt", date: "2026-12-07", items: [] };
const replacementA = scaleRecipe(a, 4),
    replacementB = scaleRecipe(b, 3);
test("pending changes do not modify current recipes or shopping", () => {
    assert.equal(applyRecipeEdits(plan, state.edits), plan);
    assert.equal(plan.days[0].meal.portions, 2);
});
test("apply batch atomically, maintain history and recalculate shopping", () => {
    const updated = commitRecipeCart(
        state,
        plan,
        Object.entries(drafts),
        { [ka]: replacementA, [kb]: replacementB },
        receipt,
    );
    assert.deepEqual(updated.drafts, {});
    assert.equal(updated.revisionReceipts.length, 1);
    assert.deepEqual(updated.bought, ["old:grocery:0"]);
    const edited = applyRecipeEdits(plan, updated.edits);
    assert.equal(edited.days[0].meal.portions, 4);
    assert.equal(edited.days[1].meal.portions, 3);
    assert.equal(edited.shopping_list.grocery[0].quantity, 200);
    assert.equal(plan.days[0].meal.portions, 2);
});
test("failed, partial or stale batch never changes state", () => {
    assert.equal(
        commitRecipeCart(
            state,
            plan,
            Object.entries(drafts),
            { [ka]: replacementA },
            receipt,
        ),
        state,
    );
    const cooked = { ...state, cooked: ["test:2026-12-08:Pâtes"] };
    assert.equal(
        commitRecipeCart(
            cooked,
            plan,
            Object.entries(drafts),
            { [ka]: replacementA, [kb]: replacementB },
            receipt,
        ),
        cooked,
    );
});
