import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// Read the runtime file directly: plans can be created after Next.js starts.
export async function GET() {
    try {
        const content = await readFile(path.join(process.cwd(), "public", "data", "lifeboard_meal_plan.json"), "utf8");
        return NextResponse.json(JSON.parse(content), { headers: { "Cache-Control": "no-store" } });
    } catch (error) {
        const missing = (error as NodeJS.ErrnoException).code === "ENOENT";
        return NextResponse.json({ error: missing ? "Aucune sélection disponible" : "Sélection illisible" }, { status: missing ? 404 : 500 });
    }
}
