import { NextRequest, NextResponse } from "next/server";
import { type WeatherLocation, isLocation } from "@/lib/weatherLocation";

export const dynamic = "force-dynamic";
type PhotonFeature = {
    properties?: {
        name?: string;
        country?: string;
        countrycode?: string;
        state?: string;
        county?: string;
        district?: string;
        postcode?: string;
        city?: string;
        osm_id?: number;
        osm_type?: string;
    };
    geometry?: { coordinates?: number[] };
};
type MeteoResult = {
    id: number;
    name: string;
    latitude: number;
    longitude: number;
    country?: string;
    country_code?: string;
    admin1?: string;
    admin2?: string;
    admin3?: string;
    postcodes?: string[];
};

export async function GET(request: NextRequest) {
    const query = (request.nextUrl.searchParams.get("q") ?? "").trim();
    if (query.length < 2 || query.length > 100)
        return NextResponse.json({ results: [] });
    try {
        const params = new URLSearchParams({
            q: query,
            lang: "fr",
            limit: "30",
            lat: "46.6",
            lon: "2.5",
            zoom: "5",
            location_bias_scale: "0.1",
        });
        params.append("layer", "city");
        params.append("layer", "locality");
        params.append("layer", "district");
        const res = await fetch(`https://photon.komoot.io/api/?${params}`, {
            next: { revalidate: 3600 },
            signal: AbortSignal.timeout(7000),
        });
        if (!res.ok) throw Error("Photon indisponible");
        const data = await res.json();
        const locations: WeatherLocation[] = (
            Array.isArray(data.features) ? data.features : []
        )
            .map((f: PhotonFeature) => {
                const p = f.properties ?? {};
                const [longitude, latitude] = f.geometry?.coordinates ?? [];
                return {
                    id: `osm-${p.osm_type}-${p.osm_id}`,
                    name: p.name,
                    latitude,
                    longitude,
                    country: p.country ?? "",
                    countryCode: p.countrycode,
                    region: p.state,
                    department: p.county,
                    district:
                        p.district ?? (p.city !== p.name ? p.city : undefined),
                    postcode: p.postcode,
                };
            })
            .filter(isLocation);
        if (!locations.length) throw Error("Aucun résultat Photon");
        return NextResponse.json({
            results: unique(locations),
            provider: "photon",
        });
    } catch {
        // Open-Meteo is a second worldwide gazetteer, including small villages.
        try {
            const params = new URLSearchParams({
                name: query,
                count: "50",
                language: "fr",
                format: "json",
            });
            const res = await fetch(
                `https://geocoding-api.open-meteo.com/v1/search?${params}`,
                {
                    next: { revalidate: 3600 },
                    signal: AbortSignal.timeout(7000),
                },
            );
            if (!res.ok) throw Error();
            const data = await res.json();
            const results: WeatherLocation[] = (
                Array.isArray(data.results) ? data.results : []
            )
                .map((p: MeteoResult) => ({
                    id: `geo-${p.id}`,
                    name: p.name,
                    latitude: p.latitude,
                    longitude: p.longitude,
                    country: p.country ?? "",
                    countryCode: p.country_code,
                    region: p.admin1,
                    department: p.admin2,
                    district: p.admin3,
                    postcode: p.postcodes?.[0],
                }))
                .filter(isLocation);
            return NextResponse.json({
                results: unique(results),
                provider: "open-meteo",
            });
        } catch {
            return NextResponse.json(
                { error: "Recherche de villes momentanément indisponible." },
                { status: 503 },
            );
        }
    }
}
function unique(locations: WeatherLocation[]) {
    const ids = new Set<string>();
    return locations.filter((l) => {
        if (ids.has(l.id)) return false;
        ids.add(l.id);
        return true;
    });
}
