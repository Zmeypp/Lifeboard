import { NextRequest, NextResponse } from "next/server";
import { searchFood, type CatalogKind } from "@/lib/foodCatalog";
export const dynamic = "force-dynamic";
export async function GET(request: NextRequest) {
    const p = request.nextUrl.searchParams;
    const kind = p.get("kind") ?? "ingredient";
    const query = (p.get("q") ?? "").trim();
    const family = (p.get("family") ?? "").trim();
    if (
        !["ingredient", "dish", "exception"].includes(kind) ||
        query.length > 100 ||
        family.length > 100 ||
        (kind === "exception" && !family)
    )
        return NextResponse.json({ results: [] }, { status: 400 });
    return NextResponse.json(
        await searchFood(kind as CatalogKind, query, family),
        { headers: { "Cache-Control": "no-store" } },
    );
}
