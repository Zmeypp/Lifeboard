import {
    defaultLocation,
    isLocation,
    type WeatherLocation,
} from "@/lib/weatherLocation";

export type AppSettings = {
    firstName: string;
    weatherCity: string;
    weatherLatitude: number;
    weatherLongitude: number;
    weatherLocation?: WeatherLocation | null;
    salaryDay: number;
    budgetResetDay: number;
    livretASafetyAmount: number;
    theme: "dark";
};

export const initialSettings: AppSettings = {
    firstName: "Lucas",
    weatherCity: "Lille",
    weatherLatitude: 50.6292,
    weatherLongitude: 3.0573,
    weatherLocation: defaultLocation,
    salaryDay: 27,
    budgetResetDay: 28,
    livretASafetyAmount: 8000,
    theme: "dark",
};

export function restoreSettings(saved: Partial<AppSettings>): AppSettings {
    const result = { ...initialSettings, ...saved };
    if (saved.weatherLocation === null) return withLocation(result, null);
    if (isLocation(saved.weatherLocation))
        return withLocation(result, saved.weatherLocation);
    if (typeof saved.weatherCity === "string" && !saved.weatherCity.trim())
        return withLocation(result, null);
    if (
        typeof result.weatherCity === "string" &&
        result.weatherCity.toLowerCase() === "lille" &&
        Math.abs(result.weatherLatitude - defaultLocation.latitude) < 0.05 &&
        Math.abs(result.weatherLongitude - defaultLocation.longitude) < 0.05
    )
        return withLocation(result, defaultLocation);
    if (
        typeof result.weatherCity === "string" &&
        result.weatherCity.trim() &&
        Number.isFinite(result.weatherLatitude) &&
        Math.abs(result.weatherLatitude) <= 90 &&
        Number.isFinite(result.weatherLongitude) &&
        Math.abs(result.weatherLongitude) <= 180
    )
        return withLocation(result, {
            id: "legacy-location",
            name: result.weatherCity,
            latitude: result.weatherLatitude,
            longitude: result.weatherLongitude,
            country: "",
        });
    return withLocation(result, null);
}

export function withLocation(
    settings: AppSettings,
    location: WeatherLocation | null,
): AppSettings {
    return {
        ...settings,
        weatherLocation: location,
        weatherCity: location?.name ?? "",
        weatherLatitude: location?.latitude ?? 0,
        weatherLongitude: location?.longitude ?? 0,
    };
}
