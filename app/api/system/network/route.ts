import { NextRequest, NextResponse } from "next/server";
import { getNetworkStatus } from "@/lib/networkStatus";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
    try {
        return NextResponse.json(
            await getNetworkStatus(
                request.nextUrl.searchParams.get("refresh") === "1",
            ),
            { headers: { "Cache-Control": "no-store" } },
        );
    } catch {
        return NextResponse.json(
            { error: "État réseau indisponible" },
            { status: 503, headers: { "Cache-Control": "no-store" } },
        );
    }
}
