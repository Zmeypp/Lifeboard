import { NextRequest, NextResponse } from "next/server";
import { getWeather } from "@/lib/weather";

export async function GET(request: NextRequest) {
    const { searchParams } = new URL(request.url);

    const latitude = Number(searchParams.get("latitude") ?? 50.6292);
    const longitude = Number(searchParams.get("longitude") ?? 3.0573);
    if (
        !Number.isFinite(latitude) ||
        !Number.isFinite(longitude) ||
        Math.abs(latitude) > 90 ||
        Math.abs(longitude) > 180
    ) {
        return NextResponse.json(
            { error: "Coordonnées invalides" },
            { status: 400 },
        );
    }
    try {
        return NextResponse.json(await getWeather(latitude, longitude));
    } catch (error) {
        console.error("Météo indisponible", error);
        return NextResponse.json(
            { error: "Prévisions météo momentanément indisponibles" },
            { status: 502 },
        );
    }
}
