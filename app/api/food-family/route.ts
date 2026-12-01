import { NextRequest, NextResponse } from "next/server";
import { getFoodFamily } from "@/lib/foodCatalog";
export const dynamic = "force-dynamic";
export async function GET(req: NextRequest) {
    const family = (req.nextUrl.searchParams.get("family") ?? "").trim();
    if (!family || family.length > 100)
        return NextResponse.json(
            { error: "Famille invalide." },
            { status: 400 },
        );
    return NextResponse.json(
        await getFoodFamily(
            family,
            req.nextUrl.searchParams.get("quick") === "1",
        ),
        {
            headers: { "Cache-Control": "no-store" },
        },
    );
}
