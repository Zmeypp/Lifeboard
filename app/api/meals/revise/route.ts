import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { join } from "node:path";
import { normalizePreferences } from "@/lib/foodPreferences";
import type { MealDay } from "@/types/mealPlan";
const run = promisify(execFile);
let busy = false;
const str = (v: unknown, max = 2000): v is string =>
    typeof v === "string" && v.trim().length > 0 && v.length <= max;
const number = (v: unknown, max = 100000): v is number =>
    typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= max;
function valid(d: MealDay): boolean {
    return (
        !!d &&
        str(d.date, 30) &&
        str(d.weekday, 50) &&
        !!d.meal &&
        str(d.meal.title, 200) &&
        str(d.meal.description) &&
        number(d.meal.total_time, 600) &&
        number(d.meal.prep_time, 600) &&
        number(d.meal.cook_time, 600) &&
        number(d.meal.estimated_cost, 10000) &&
        Number.isInteger(d.meal.portions) &&
        d.meal.portions >= 1 &&
        d.meal.portions <= 24 &&
        Array.isArray(d.ingredients) &&
        d.ingredients.length > 0 &&
        d.ingredients.length <= 100 &&
        d.ingredients.every(
            (i) =>
                str(i.name, 200) &&
                number(i.quantity) &&
                typeof i.unit === "string" &&
                i.unit.length <= 30 &&
                typeof i.from_pantry === "boolean",
        ) &&
        Array.isArray(d.recipe) &&
        d.recipe.length > 0 &&
        d.recipe.length <= 100 &&
        d.recipe.every((s) => number(s.step, 100) && str(s.text))
    );
}
export async function POST(req: Request) {
    const host = req.headers.get("host") ?? "";
    if (
        !/^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(host) ||
        req.headers.get("origin") !== `http://${host}` ||
        req.headers.get("sec-fetch-site") !== "same-origin"
    )
        return Response.json({ error: "Écran local requis." }, { status: 403 });
    if (busy)
        return Response.json(
            { error: "Une modification est déjà en cours." },
            { status: 409 },
        );
    try {
        const b = await req.json();
        if (busy)
            return Response.json({ error: "Une modification est déjà en cours." }, { status: 409 });
        if (b.imageOnly === true) {
            if (!valid(b.recipe) || !/^\d{4}-\d{2}-\d{2}$/.test(b.recipe.date))
                return Response.json({ error: "Recette invalide." }, { status: 400 });
            busy = true;
            try {
                const { date, meal, ingredients } = b.recipe as MealDay;
                await run("python3", [join(process.cwd(), "scripts", "generate_images.py")], {
                    timeout: 90000,
                    env: {
                        ...process.env,
                        LIFEBOARD_SINGLE_MEAL_IMAGE: JSON.stringify({
                            date,
                            meal: { title: meal.title, description: meal.description },
                            ingredients: ingredients.map(({ name }) => ({ name })),
                        }),
                    },
                });
                return Response.json({ ok: true });
            } catch {
                return Response.json({ error: "Impossible de générer l’image de ce plat." }, { status: 502 });
            } finally {
                busy = false;
            }
        }
        const preferences = normalizePreferences(b.preferences);
        if (!preferences || !valid(b.recipe) || !str(b.request, 500))
            return Response.json(
                { error: "Demande invalide." },
                { status: 400 },
            );
        busy = true;
        try {
            const { stdout } = await run(
                "python3",
                [join(process.cwd(), "scripts", "gemini_api.py")],
                {
                    timeout: 120000,
                    maxBuffer: 500000,
                    env: {
                        ...process.env,
                        LIFEBOARD_MEAL_CONFIG: JSON.stringify({
                            preferences: { ...preferences, count: 1 },
                            slots: [
                                { portions: b.recipe.meal.portions, wish: "" },
                            ],
                            language: b.language,
                        }),
                        LIFEBOARD_RECIPE_REVISION: JSON.stringify({
                            recipe: b.recipe,
                            request: b.request,
                        }),
                    },
                },
            );
            const result = JSON.parse(stdout);
            if (result.error)
                return Response.json(
                    { error: String(result.error).slice(0, 500) },
                    { status: 422 },
                );
            if (
                !valid(result) ||
                result.date !== b.recipe.date ||
                result.meal.portions !== b.recipe.meal.portions ||
                result.meal.total_time > preferences.maxMinutes
            )
                return Response.json(
                    {
                        error: "La recette générée ne respecte pas le format ou les contraintes.",
                    },
                    { status: 422 },
                );
            if (b.recipe.schedule?.mode === "reheat") {
                const method = result.meal.reheat_method;
                const equipment = method === "microwave" ? "Micro-ondes" : method === "oven" ? "Four" : null;
                if (!equipment || (preferences.equipment.length && !preferences.equipment.includes(equipment)) ||
                    result.ingredients.length !== 1 || result.ingredients[0].from_pantry || result.recipe.length > 2) {
                    return Response.json({ error: "Le nouveau plat doit rester prêt à réchauffer." }, { status: 422 });
                }
            }
            return Response.json({
                recipe: {
                    ...result,
                    weekday: b.recipe.weekday,
                    meal: {
                        ...result.meal,
                        image_url: undefined,
                        image_prompt: "",
                    },
                },
            });
        } finally {
            busy = false;
        }
    } catch {
        return Response.json(
            { error: "La modification IA a échoué. Réessaie plus tard." },
            { status: 502 },
        );
    }
}
