"use client";

import { useEffect, useState } from "react";
import type { WeatherData } from "@/lib/weather";

export default function useWeatherForecast(
    latitude: number,
    longitude: number,
) {
    const [weather, setWeather] = useState<WeatherData | null>(null);
    const [error, setError] = useState(false);
    const [refresh, setRefresh] = useState(0);
    useEffect(() => {
        let cancelled = false;
        let active = false;
        let controller: AbortController | undefined;
        let timer: ReturnType<typeof setTimeout>;
        setWeather(null);
        setError(false);
        async function load() {
            if (cancelled || active) return;
            active = true;
            controller = new AbortController();
            const timeout = setTimeout(() => controller?.abort(), 12000);
            let delay = 600000;
            try {
                const params = new URLSearchParams({
                    latitude: String(latitude),
                    longitude: String(longitude),
                });
                const response = await fetch(`/api/weather?${params}`, {
                    cache: "no-store",
                    signal: controller.signal,
                });
                if (!response.ok) throw new Error("Météo indisponible");
                const value: WeatherData = await response.json();
                if (!cancelled) {
                    setWeather(value);
                    setError(false);
                }
            } catch {
                if (!cancelled) setError(true);
                delay = 15000;
            } finally {
                clearTimeout(timeout);
                active = false;
                if (!cancelled) timer = setTimeout(load, delay);
            }
        }
        void load();
        const online = () => {
            clearTimeout(timer);
            void load();
        };
        window.addEventListener("online", online);
        return () => {
            cancelled = true;
            clearTimeout(timer);
            controller?.abort();
            window.removeEventListener("online", online);
        };
    }, [latitude, longitude, refresh]);
    return { weather, error, retry: () => setRefresh((v) => v + 1) };
}
