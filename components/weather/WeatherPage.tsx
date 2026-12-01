"use client";

import { useI18n } from "@/components/i18n/LanguageProvider";

import { useState } from "react";
import {
    Droplets,
    Wind,
    Thermometer,
    Sunrise,
    Sunset,
    MapPin,
    RefreshCw,
    CalendarDays,
    Clock,
} from "lucide-react";
import type { HourForecast, WeatherData } from "@/lib/weather";
import { getWeatherIcon, weatherLabel } from "./weatherIcons";

const hour = (time: string) => time?.split("T")[1]?.slice(0, 5) ?? "—";
const dateLabel = (date: string, long = false, locale = "fr-FR") =>
    new Date(`${date}T12:00:00`).toLocaleDateString(locale, {
        weekday: long ? "long" : "short",
        day: "numeric",
        month: long ? "long" : undefined,
    });
const degrees = (value: number) =>
    Number.isFinite(value) ? `${Math.round(value)}°` : "—";
const percentage = (value: number) =>
    Number.isFinite(value) ? `${Math.round(value)} %` : "—";

function TemperatureTrend({ hours }: { hours: HourForecast[] }) {
    const { tr } = useI18n();
    const valid = hours.filter((h) => Number.isFinite(h.temperature));
    if (valid.length < 2) return null;
    const min = Math.min(...valid.map((h) => h.temperature));
    const max = Math.max(...valid.map((h) => h.temperature));
    const points = valid.map((h, i) => [
        12 + (i / (valid.length - 1)) * 776,
        75 - ((h.temperature - min) / Math.max(max - min, 1)) * 56,
    ]);
    const line = points.map((p) => p.join(",")).join(" ");
    return (
        <div
            className="lb-weather-trend"
            aria-label={tr("Températures de {min} à {max}", {min:degrees(min),max:degrees(max)})}
        >
            <div className="mb-1 flex justify-between text-xs text-slate-400">
                <span>{tr("Évolution de la température")}</span>
                <span>
                    {degrees(min)} / {degrees(max)}
                </span>
            </div>
            <svg
                viewBox="0 0 800 90"
                preserveAspectRatio="none"
                className="h-20 w-full"
                role="img"
                aria-label={tr("Courbe des températures horaires")}
            >
                <defs>
                    <linearGradient
                        id="temperature-fill"
                        x1="0"
                        x2="0"
                        y1="0"
                        y2="1"
                    >
                        <stop
                            offset="0%"
                            stopColor="#7dd3fc"
                            stopOpacity=".38"
                        />
                        <stop
                            offset="100%"
                            stopColor="#7dd3fc"
                            stopOpacity="0"
                        />
                    </linearGradient>
                </defs>
                <polygon
                    points={`12,90 ${line} 788,90`}
                    fill="url(#temperature-fill)"
                />
                <polyline
                    points={line}
                    fill="none"
                    stroke="#7dd3fc"
                    strokeWidth="3"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                />
            </svg>
            <div className="flex justify-between text-xs text-slate-400">
                {["00h", "06h", "12h", "18h", "23h"].map((h) => (
                    <span key={h}>{h}</span>
                ))}
            </div>
        </div>
    );
}

export default function WeatherPage({
    weather,
    city,
    error,
    retry,
    onChooseLocation,
}: {
    weather: WeatherData | null;
    city: string;
    error: boolean;
    retry: () => void;
    onChooseLocation?: () => void;
}) {
    const { tr, locale } = useI18n();
    const [selectedDate, setSelectedDate] = useState<string | null>(null);
    if (!city)
        return (
            <>
                <div className="lb-page-heading mb-5">
                    <div>
                        <p className="lb-eyebrow">{tr("PRÉVISIONS LOCALES")}</p>
                        <h1>{tr("Météo")}</h1>
                    </div>
                </div>
                <div className="lb-panel lb-empty">
                    <MapPin size={54} className="text-teal-300" />
                    <h2 className="text-xl font-bold">
                        {tr("Renseigne ta ville ou ton village")}
                    </h2>
                    <p>
                        {tr("Choisis une localisation pour retrouver les prévisions locales.")}
                    </p>
                    <button className="lb-primary" onClick={onChooseLocation}>
                        {tr("Choisir ma ville")}
                    </button>
                </div>
            </>
        );
    if (!weather)
        return (
            <>
                <div className="lb-page-heading">
                    <div>
                        <p className="lb-eyebrow">{tr("PRÉVISIONS LOCALES")}</p>
                        <h1>{tr("Météo")}</h1>
                        <p>{city}</p>
                    </div>
                </div>
                <div className="lb-panel lb-empty">
                    {getWeatherIcon(2, 52)}
                    <h2 className="text-xl font-bold">
                        {error
                            ? tr("Météo momentanément indisponible")
                            : tr("Chargement des prévisions…")}
                    </h2>
                    <p>
                        {error
                            ? tr("Une nouvelle tentative sera effectuée automatiquement.")
                            : tr("Récupération des prévisions de la semaine.")}
                    </p>
                    {error && (
                        <button className="lb-primary" onClick={retry}>
                            {tr("Réessayer")}
                        </button>
                    )}
                </div>
            </>
        );
    const today = weather.daily[0]?.date;
    const day =
        weather.daily.find((d) => d.date === selectedDate) ?? weather.daily[0];
    const hours = weather.forecastHourly.filter((h) =>
        h.time.startsWith(day?.date ?? ""),
    );
    const currentHour = weather.currentTime?.slice(0, 13);
    const temperatureMin = Math.min(...weather.daily.map((d) => d.min));
    const temperatureMax = Math.max(...weather.daily.map((d) => d.max));
    const range = Math.max(temperatureMax - temperatureMin, 1);
    return (
        <div className="lb-weather-page">
            <div className="lb-page-heading">
                <div>
                    <p className="lb-eyebrow">{tr("PRÉVISIONS LOCALES")}</p>
                    <h1>{tr("Météo")}</h1>
                    <p className="flex items-center gap-1">
                        <MapPin size={15} />
                        {city} · 7 prochains jours
                    </p>
                </div>
                <button
                    className="lb-secondary flex items-center gap-2"
                    onClick={retry}
                >
                    <RefreshCw size={17} /> {tr("Actualiser")}
                </button>
            </div>
            <div
                className={`lb-weather-hero ${weather.isDay ? "" : "lb-weather-night"}`}
            >
                <div className="relative z-10 flex min-w-0 items-center gap-5">
                    <div className="lb-weather-symbol">
                        {getWeatherIcon(weather.weatherCode, 76, weather.isDay)}
                    </div>
                    <div>
                        <div className="text-sm font-bold uppercase tracking-widest text-sky-200">
                            {tr("En ce moment")}
                        </div>
                        <div className="my-1 text-6xl font-bold tracking-tight">
                            {degrees(weather.temperature)}
                        </div>
                        <p className="text-lg font-medium">
                            {tr(weatherLabel(weather.weatherCode))}
                        </p>
                        <p className="text-sm text-sky-100/70">
                            {day && today
                                ? `${tr("Aujourd’hui")} · ${dateLabel(today, true, locale)}`
                                : city}
                        </p>
                    </div>
                </div>
                <div className="relative z-10 grid grid-cols-3 gap-3">
                    <WeatherMetric
                        icon={<Thermometer size={19} />}
                        label={tr("Ressenti")}
                        value={degrees(weather.apparentTemperature)}
                    />
                    <WeatherMetric
                        icon={<Droplets size={19} />}
                        label={tr("Humidité")}
                        value={percentage(weather.humidity)}
                    />
                    <WeatherMetric
                        icon={<Wind size={19} />}
                        label={tr("Vent")}
                        value={`${Math.round(weather.windSpeed)} km/h`}
                    />
                </div>
            </div>
            {error && (
                <div className="rounded-xl bg-amber-500/10 p-3 text-sm text-amber-200">
                    {tr("Les dernières prévisions sont affichées. Actualisation momentanément indisponible.")}
                </div>
            )}
            <section className="lb-panel">
                <div className="mb-4 flex items-center gap-3">
                    <CalendarDays className="text-sky-300" />
                    <div>
                        <h2 className="text-xl font-bold">
                            {tr("Les 7 prochains jours")}
                        </h2>
                        <p className="text-sm text-slate-400">
                            {tr("Sélectionne un jour pour son détail heure par heure.")}
                        </p>
                    </div>
                </div>
                <div className="lb-week-grid">
                    {weather.daily.map((d, i) => (
                        <button
                            key={d.date}
                            className={`lb-day-card ${day?.date === d.date ? "is-selected" : ""}`}
                            onClick={() => setSelectedDate(d.date)}
                            aria-pressed={day?.date === d.date}
                        >
                            <div className="font-bold capitalize">
                                {i === 0 ? tr("Aujourd’hui") : dateLabel(d.date, false, locale)}
                            </div>
                            <div className="my-2 flex justify-center">
                                {getWeatherIcon(d.weatherCode, 35)}
                            </div>
                            <span className="text-xs text-slate-300">
                                {tr(weatherLabel(d.weatherCode))}
                            </span>
                            <div className="mt-2 flex justify-center gap-2">
                                <span className="text-slate-400">
                                    {degrees(d.min)}
                                </span>
                                <strong>{degrees(d.max)}</strong>
                            </div>
                            <div className="relative mt-2 h-1.5 w-full rounded-full bg-slate-800">
                                <div
                                    className="absolute h-full rounded-full bg-gradient-to-r from-sky-400 to-amber-300"
                                    style={{
                                        left: `${((d.min - temperatureMin) / range) * 100}%`,
                                        width: `${Math.max(((d.max - d.min) / range) * 100, 3)}%`,
                                    }}
                                />
                            </div>
                            <div className="mt-2 flex items-center justify-center gap-1 text-xs text-sky-200">
                                <Droplets size={13} />
                                {percentage(d.precipitationProbability)}
                            </div>
                        </button>
                    ))}
                </div>
            </section>
            <section className="lb-panel">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <Clock className="text-sky-300" />
                        <div>
                            <h2 className="text-xl font-bold capitalize">
                                {day?.date === today
                                    ? tr("Aujourd’hui")
                                    : day
                                      ? dateLabel(day.date, true, locale)
                                      : tr("Prévisions")}{" "}
                                · heure par heure
                            </h2>
                            <p className="text-sm text-slate-400">
                                {tr("Température, conditions, risque de pluie et vent")}
                            </p>
                        </div>
                    </div>
                    {day && (
                        <div className="flex gap-4 text-sm text-slate-300">
                            <span className="flex items-center gap-1">
                                <Sunrise className="text-amber-300" size={19} />
                                {hour(day.sunrise)}
                            </span>
                            <span className="flex items-center gap-1">
                                <Sunset className="text-orange-300" size={19} />
                                {hour(day.sunset)}
                            </span>
                        </div>
                    )}
                </div>
                <TemperatureTrend hours={hours} />
                <div className="lb-hours-grid mt-4">
                    {hours.map((h, i) => (
                        <div
                            key={`${h.time}-${i}`}
                            className={`lb-hour-card ${h.time.slice(0, 13) === currentHour ? "is-current" : ""}`}
                        >
                            <div className="flex items-center justify-between gap-1 text-sm font-bold">
                                <span>{hour(h.time)}</span>
                                {h.time.slice(0, 13) === currentHour && (
                                    <span className="text-[9px] uppercase text-teal-300">
                                        {tr("Maintenant")}
                                    </span>
                                )}
                            </div>
                            <div className="my-2 flex items-center gap-2">
                                {getWeatherIcon(h.weatherCode, 30, h.isDay)}
                                <span className="text-2xl font-bold">
                                    {degrees(h.temperature)}
                                </span>
                            </div>
                            <div className="text-xs text-slate-300">
                                {tr(weatherLabel(h.weatherCode))}
                            </div>
                            <div className="mt-2 flex flex-wrap gap-2 text-xs text-slate-400">
                                <span className="flex items-center gap-1 text-sky-300">
                                    <Droplets size={13} />
                                    {percentage(h.precipitationProbability)}
                                </span>
                                <span className="flex items-center gap-1">
                                    <Wind size={13} />
                                    {Math.round(h.windSpeed)} km/h
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            </section>
            <p className="pb-2 text-center text-xs text-slate-500">
                {tr("Source : Open-Meteo · Heure locale · Prévisions actualisées automatiquement")}
            </p>
        </div>
    );
}

function WeatherMetric({
    icon,
    label,
    value,
}: {
    icon: React.ReactNode;
    label: string;
    value: string;
}) {
    
    return (
        <div className="lb-weather-metric">
            <div className="mb-2 text-sky-200">{icon}</div>
            <div className="text-xs text-sky-100/70">{label}</div>
            <div className="mt-1 whitespace-nowrap text-lg font-bold">
                {value}
            </div>
        </div>
    );
}
