import { NextResponse, NextRequest } from "next/server";
import { isLanguage, type Language } from "@/lib/language";
import {
    defaultFoodPreferences,
    defaultSlots,
    normalizePreferences,
    validSlots,
} from "@/lib/foodPreferences";
import { spawn } from "child_process";
import path from "path";
import fs from "fs";
import { randomUUID } from "node:crypto";

let isRunning = false;

const statusFilePath = path.join(
    process.cwd(),
    "scripts",
    "generation_status.json",
);

function resetAbandonedGenerationStatus() {
    try {
        if (!fs.existsSync(statusFilePath)) {
            return;
        }

        const rawStatus = fs.readFileSync(statusFilePath, "utf-8");

        const status = JSON.parse(rawStatus);

        if (
            status.isGenerating === true ||
            status.status === "running" ||
            status.status === "waiting"
        ) {
            const resetStatus = {
                isGenerating: false,
                status: "error",
                mealPlan: status.mealPlan ?? 0,
                mealPlanMax: status.mealPlanMax ?? 1,
                images: status.images ?? 0,
                imagesMax: status.imagesMax ?? 7,
                error: "La génération précédente a été interrompue par l’arrêt de l’application.",
                waitReason: null,
                retryAt: null,
            };

            fs.writeFileSync(
                statusFilePath,
                JSON.stringify(resetStatus, null, 2),
                "utf-8",
            );
        }
    } catch (error) {
        console.error("[meal-generator-status-reset-error]", error);
    }
}

export async function POST(request: NextRequest) {
    let preferences = defaultFoodPreferences,
        slots = defaultSlots(preferences);
    let language: Language = "fr";
    try {
        const raw = await request.text();
        if (raw) {
            const body = JSON.parse(raw);
            const normalized = normalizePreferences(body.preferences);
            if (!normalized || !validSlots(body.slots, normalized))
                throw Error();
            preferences = { ...normalized, count: body.slots.length };
            slots = body.slots;
            if (body.language !== undefined && !isLanguage(body.language)) throw Error();
            if (isLanguage(body.language)) language = body.language;
        }
    } catch {
        return NextResponse.json(
            { ok: false, message: "Préférences ou portions invalides." },
            { status: 400 },
        );
    }
    if (isRunning) {
        return NextResponse.json(
            {
                ok: false,
                message: "Une génération est déjà en cours.",
            },
            {
                status: 409,
            },
        );
    }

    isRunning = true;
    const selectionId = randomUUID();

    const scriptPath = path.join(
        process.cwd(),
        "scripts",
        "generate_meal_plan.py",
    );

    try {
        const status = {
            isGenerating: true,
            status: "running",
            mealPlan: 0,
            mealPlanMax: 1,
            images: 0,
            imagesMax: slots.length,
            error: null,
        };
        fs.writeFileSync(
            `${statusFilePath}.start`,
            JSON.stringify(status),
            "utf8",
        );
        fs.renameSync(`${statusFilePath}.start`, statusFilePath);
        const processPython = spawn("python3", [scriptPath], {
            cwd: process.cwd(),
            shell: false,
            env: {
                ...process.env,
                LIFEBOARD_MEAL_CONFIG: JSON.stringify({
                    preferences,
                    slots,
                    selectionId,
                    language,
                }),
            },
            stdio: ["ignore", "pipe", "pipe"],
        });

        processPython.stdout.on("data", (data: Buffer) => {
            console.log(`[meal-generator] ${data.toString().trim()}`);
        });

        processPython.stderr.on("data", (data: Buffer) => {
            console.error(`[meal-generator-error] ${data.toString().trim()}`);
        });

        processPython.on("error", (error) => {
            console.error("[meal-generator-spawn-error]", error);
            try {
                fs.writeFileSync(
                    `${statusFilePath}.start`,
                    JSON.stringify({
                        ...status,
                        isGenerating: false,
                        status: "error",
                        error: "Impossible de démarrer la génération.",
                    }),
                    "utf8",
                );
                fs.renameSync(`${statusFilePath}.start`, statusFilePath);
            } catch {}

            isRunning = false;
        });

        processPython.on("close", (code, signal) => {
            isRunning = false;

            if (code === 0) {
                console.log(
                    "[meal-generator] Génération terminée avec succès.",
                );
            } else {
                console.error(
                    `[meal-generator] Arrêt en erreur. Code=${code}, signal=${signal}`,
                );
            }
        });

        return NextResponse.json(
            {
                ok: true,
                message: "Génération lancée.",
                selectionId,
            },
            {
                status: 202,
            },
        );
    } catch (error) {
        isRunning = false;

        console.error("[meal-generator-start-error]", error);

        return NextResponse.json(
            {
                ok: false,
                message: "Impossible de démarrer la génération.",
            },
            {
                status: 500,
            },
        );
    }
}
