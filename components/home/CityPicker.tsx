"use client";

import { useI18n } from "@/components/i18n/LanguageProvider";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MapPin, Search, X, Check, ChevronRight, Globe2 } from "lucide-react";
import { locationSubtitle, type WeatherLocation } from "@/lib/weatherLocation";
import useTouchScroll from "@/hooks/useTouchScroll";

export default function CityPicker({
    location,
    onChange,
}: {
    location: WeatherLocation | null;
    onChange: (location: WeatherLocation | null) => void;
}) {
    const { tr } = useI18n();
    const [query, setQuery] = useState("");
    const [open, setOpen] = useState(false);
    const [results, setResults] = useState<WeatherLocation[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [active, setActive] = useState(-1);
    const [attempt, setAttempt] = useState(0);
    const [height, setHeight] = useState<number | null>(null);
    const input = useRef<HTMLInputElement>(null);
    const scroll = useTouchScroll();
    const listId = useId();
    const term = query.trim();
    useEffect(() => {
        setActive(-1);
        setResults([]);
        setError("");
        if (term.length < 2) {
            setLoading(false);
            return;
        }
        let cancelled = false;
        const controller = new AbortController();
        setLoading(true);
        const timer = setTimeout(async () => {
            try {
                const res = await fetch(
                    `/api/locations?q=${encodeURIComponent(term)}`,
                    { signal: controller.signal },
                );
                const data = await res.json();
                if (!res.ok)
                    throw Error(data.error || tr("Recherche indisponible"));
                if (!cancelled) setResults(data.results ?? []);
            } catch (e) {
                if (!cancelled && !controller.signal.aborted)
                    setError(
                        e instanceof Error
                            ? e.message
                            : tr("Recherche indisponible"),
                    );
            } finally {
                if (!cancelled) setLoading(false);
            }
        }, 300);
        return () => {
            cancelled = true;
            clearTimeout(timer);
            controller.abort();
        };
    }, [term, attempt]);
    useEffect(() => {
        if (!open) return;
        const viewport = window.visualViewport;
        const resize = () => setHeight(viewport?.height ?? window.innerHeight);
        resize();
        input.current?.focus({ preventScroll: true });
        viewport?.addEventListener("resize", resize);
        window.addEventListener("resize", resize);
        return () => {
            viewport?.removeEventListener("resize", resize);
            window.removeEventListener("resize", resize);
        };
    }, [open]);
    function select(city: WeatherLocation) {
        onChange(city);
        setOpen(false);
        setQuery("");
        input.current?.blur();
    }
    function remove() {
        onChange(null);
        setQuery("");
        setOpen(true);
    }
    function resultList() {
        return (
            <>
                <div
                    className="lb-city-results lb-scroll"
                    data-lb-scroll
                    {...scroll}
                    role="listbox"
                    id={listId}
                    aria-label={tr("Suggestions de villes")}
                >
                    {term.length < 2 ? (
                        <p className="p-3 text-sm text-slate-400">
                            {tr("Tape au moins deux lettres, par exemple « Li ».")}
                        </p>
                    ) : loading ? (
                        <p className="p-3 text-sm text-slate-300" role="status">
                            {tr("Recherche des villes…")}
                        </p>
                    ) : error ? (
                        <div
                            className="p-3 text-sm text-amber-200"
                            role="status"
                        >
                            {error}
                            <button
                                className="lb-secondary ml-2"
                                onClick={() => setAttempt((a) => a + 1)}
                            >
                                {tr("Réessayer")}
                            </button>
                        </div>
                    ) : !results.length ? (
                        <p className="p-3 text-sm text-slate-400">
                            {tr("Aucune ville trouvée. Essaie un nom plus précis ou ajoute le pays.")}
                        </p>
                    ) : (
                        results.map((city, i) => (
                            <button
                                type="button"
                                role="option"
                                aria-selected={active === i}
                                id={`${listId}-${i}`}
                                key={city.id}
                                className={`lb-city-option ${active === i ? "is-active" : ""}`}
                                onClick={() => select(city)}
                            >
                                <MapPin
                                    size={19}
                                    className="shrink-0 text-teal-300"
                                />
                                <div className="min-w-0 flex-1 text-left">
                                    <p className="font-bold">
                                        {city.name}{" "}
                                        {city.countryCode && (
                                            <span className="ml-1 rounded bg-white/10 px-1.5 py-0.5 text-xs font-medium text-slate-300">
                                                {city.countryCode}
                                            </span>
                                        )}
                                    </p>
                                    <p className="text-xs text-slate-400 break-words">
                                        {locationSubtitle(city) || tr("Localité")}
                                    </p>
                                </div>
                                <ChevronRight
                                    size={17}
                                    className="shrink-0 text-slate-400"
                                />
                            </button>
                        ))
                    )}
                </div>
                {results.length > 0 && !loading && (
                    <p className="pt-1 text-xs text-slate-400">
                        {results.length} résultat(s) · Affine avec le nom du
                        pays ou de la région.
                    </p>
                )}
            </>
        );
    }
    function searchField() {
        return (
            <div className="lb-city-input">
                <Search size={20} className="shrink-0 text-slate-400" />
                <input
                    ref={input}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onFocus={() => setOpen(true)}
                    placeholder={tr("Rechercher une ville ou un village…")}
                    autoComplete="off"
                    role="combobox"
                    aria-label={tr("Rechercher une ville ou un village")}
                    aria-expanded="true"
                    aria-controls={listId}
                    aria-autocomplete="list"
                    aria-activedescendant={
                        active >= 0 ? `${listId}-${active}` : undefined
                    }
                    onKeyDown={(e) => {
                        if (e.key === "ArrowDown") {
                            e.preventDefault();
                            setActive((i) =>
                                Math.min(i + 1, results.length - 1),
                            );
                        } else if (e.key === "ArrowUp") {
                            e.preventDefault();
                            setActive((i) => Math.max(0, i - 1));
                        } else if (
                            e.key === "Enter" &&
                            active >= 0 &&
                            results[active]
                        ) {
                            e.preventDefault();
                            select(results[active]);
                        }
                    }}
                />
                {query && (
                    <button
                        type="button"
                        className="lb-icon"
                        onClick={() => {
                            setQuery("");
                            input.current?.focus();
                        }}
                        aria-label={tr("Effacer la recherche")}
                    >
                        <X size={18} />
                    </button>
                )}
            </div>
        );
    }
    return (
        <div className="space-y-2">
            <label className="block text-sm text-slate-400">
                {tr("Ville pour la météo")}
            </label>
            {location ? (
                <div className="lb-city-card">
                    <div className="lb-city-icon">
                        <MapPin size={25} />
                    </div>
                    <div className="min-w-0 flex-1">
                        <p className="font-bold text-white">{location.name}</p>
                        <p className="text-xs text-slate-300">
                            {locationSubtitle(location) ||
                                tr("Localisation enregistrée")}
                        </p>
                        <p className="mt-1 flex items-center gap-1 text-xs text-teal-300">
                            <Check size={13} /> {tr("Ville sélectionnée")}
                        </p>
                    </div>
                    <button
                        className="lb-icon"
                        aria-label={tr("Retirer la ville")}
                        onClick={remove}
                    >
                        <X size={22} />
                    </button>
                </div>
            ) : (
                <>
                    {!open && (
                        <>
                            <button
                                className="lb-secondary flex w-full items-center gap-3 text-left"
                                onClick={() => setOpen(true)}
                            >
                                <Search size={20} />
                                <span className="flex-1">
                                    {query || tr("Choisir une ville ou un village")}
                                </span>
                                <ChevronRight size={18} />
                            </button>
                            {query && resultList()}
                        </>
                    )}
                </>
            )}
            <p className="text-xs text-slate-400">
                {tr("Les coordonnées sont récupérées automatiquement. Recherche mondiale.")}
            </p>
            {open &&
                !location &&
                createPortal(
                    <div className="lb-city-overlay">
                        <section
                            className="lb-panel lb-city-dialog text-slate-100"
                            style={
                                height
                                    ? { maxHeight: Math.max(160, height - 24) }
                                    : undefined
                            }
                            role="dialog"
                            aria-modal="true"
                            aria-label={tr("Choisir une ville")}
                        >
                            <div className="flex shrink-0 items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                    <Globe2
                                        size={20}
                                        className="text-teal-300"
                                    />
                                    <h2 className="font-bold">
                                        {tr("Choisir une ville")}
                                    </h2>
                                </div>
                                <button
                                    className="lb-icon"
                                    aria-label={tr("Fermer la recherche")}
                                    onClick={() => setOpen(false)}
                                >
                                    <X size={20} />
                                </button>
                            </div>
                            {searchField()}
                            {resultList()}
                            <p className="lb-city-credit text-[10px] text-slate-500">
                                {tr("Données géographiques : OpenStreetMap / Photon, Open-Meteo.")}
                            </p>
                        </section>
                    </div>,
                    document.body,
                )}
        </div>
    );
}
