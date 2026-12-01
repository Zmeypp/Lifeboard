export type WeatherLocation = {
    id: string;
    name: string;
    latitude: number;
    longitude: number;
    country: string;
    countryCode?: string;
    region?: string;
    department?: string;
    district?: string;
    postcode?: string;
};

export const defaultLocation: WeatherLocation = {
    id: "legacy-lille",
    name: "Lille",
    latitude: 50.6292,
    longitude: 3.0573,
    country: "France",
    countryCode: "FR",
    region: "Hauts-de-France",
    department: "Nord",
};

export function locationSubtitle(location: WeatherLocation) {
    return [
        ...new Set(
            [
                location.postcode,
                location.district,
                location.department,
                location.region,
                location.country,
            ].filter((s): s is string => Boolean(s) && s !== location.name),
        ),
    ].join(" · ");
}

export function isLocation(value: unknown): value is WeatherLocation {
    if (!value || typeof value !== "object") return false;
    const l = value as WeatherLocation;
    return (
        typeof l.id === "string" &&
        typeof l.name === "string" &&
        Boolean(l.name.trim()) &&
        typeof l.country === "string" &&
        Number.isFinite(l.latitude) &&
        Math.abs(l.latitude) <= 90 &&
        Number.isFinite(l.longitude) &&
        Math.abs(l.longitude) <= 180
    );
}
