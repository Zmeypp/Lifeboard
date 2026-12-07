"use client";
import { useState } from "react";
import {
    occurs,
    repeatLabel,
    validInterval,
    type CalendarEvent,
} from "@/lib/calendarRecurrence";
export type { CalendarEvent } from "@/lib/calendarRecurrence";
const iso = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export default function CalendarPage({
    events,
    onChange,
}: {
    events: CalendarEvent[];
    onChange: (events: CalendarEvent[]) => void;
}) {
    const [month, setMonth] = useState(
        () => new Date(new Date().getFullYear(), new Date().getMonth(), 1),
    );
    const [selected, setSelected] = useState(() => iso(new Date()));
    const [title, setTitle] = useState("");
    const [time, setTime] = useState("");
    const [repeat, setRepeat] = useState<CalendarEvent["repeat"]>("none");
    const [interval, setInterval] = useState("1");
    const [until, setUntil] = useState("");
    const count = new Date(
            month.getFullYear(),
            month.getMonth() + 1,
            0,
        ).getDate(),
        offset = (month.getDay() + 6) % 7;
    return (
        <>
            <div className="lb-page-heading lb-section-hero mb-4">
                <div>
                    <p className="lb-eyebrow">ORGANISATION</p>
                    <h1>Calendrier</h1>
                    <p>Le planning de la maison, à ton rythme.</p>
                </div>
            </div>
            <div className="grid gap-4 xl:grid-cols-2">
                <section className="lb-panel">
                    <div className="flex items-center justify-between mb-4">
                        <button
                            className="lb-secondary"
                            onClick={() =>
                                setMonth(
                                    new Date(
                                        month.getFullYear(),
                                        month.getMonth() - 1,
                                        1,
                                    ),
                                )
                            }
                        >
                            ‹
                        </button>
                        <h2 className="capitalize font-bold">
                            {month.toLocaleDateString("fr-FR", {
                                month: "long",
                                year: "numeric",
                            })}
                        </h2>
                        <button
                            className="lb-secondary"
                            onClick={() =>
                                setMonth(
                                    new Date(
                                        month.getFullYear(),
                                        month.getMonth() + 1,
                                        1,
                                    ),
                                )
                            }
                        >
                            ›
                        </button>
                    </div>
                    <div className="grid grid-cols-7 gap-1">
                        {["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"].map(
                            (d) => (
                                <span
                                    key={d}
                                    className="text-center text-xs text-slate-400"
                                >
                                    {d}
                                </span>
                            ),
                        )}
                        {Array.from({ length: offset }, (_, i) => (
                            <span key={i} />
                        ))}
                        {Array.from({ length: count }, (_, i) => {
                            const date = iso(
                                new Date(
                                    month.getFullYear(),
                                    month.getMonth(),
                                    i + 1,
                                ),
                            );
                            return (
                                <button
                                    key={date}
                                    className={`rounded-xl p-2 min-h-12 ${selected === date ? "bg-teal-500 text-black" : "bg-white/5"}`}
                                    onClick={() => setSelected(date)}
                                >
                                    {i + 1}
                                    {events.some((e) => occurs(e, date)) && (
                                        <span className="block text-xs">●</span>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </section>
                <section className="lb-panel space-y-3">
                    <h2 className="font-bold">
                        {new Date(selected + "T12:00:00").toLocaleDateString(
                            "fr-FR",
                            { dateStyle: "full" },
                        )}
                    </h2>
                    {events
                        .filter((e) => occurs(e, selected))
                        .sort((a, b) => a.time.localeCompare(b.time))
                        .map((e) => (
                            <div
                                className="lb-row flex justify-between"
                                key={e.id}
                            >
                                <span>
                                    {e.time} {e.title}
                                    {e.repeat !== "none" && (
                                        <small className="block text-teal-300">
                                            ↻ {repeatLabel(e)}
                                        </small>
                                    )}
                                </span>
                                <button
                                    aria-label="Supprimer"
                                    onClick={() => {
                                        if (
                                            confirm(
                                                "Supprimer cet événement et ses répétitions ?",
                                            )
                                        )
                                            onChange(
                                                events.filter(
                                                    (x) => x.id !== e.id,
                                                ),
                                            );
                                    }}
                                >
                                    ×
                                </button>
                            </div>
                        ))}
                    <form
                        className="space-y-3"
                        onSubmit={(e) => {
                            e.preventDefault();
                            if (
                                !title.trim() ||
                                (repeat !== "none" &&
                                    (!validInterval(Number(interval)) ||
                                        (until && until < selected)))
                            )
                                return;
                            onChange([
                                ...events,
                                {
                                    id: crypto.randomUUID(),
                                    title: title.trim(),
                                    date: selected,
                                    time,
                                    repeat,
                                    interval:
                                        repeat === "none"
                                            ? 1
                                            : Number(interval),
                                    until:
                                        repeat !== "none" && until
                                            ? until
                                            : undefined,
                                },
                            ]);
                            setTitle("");
                            setTime("");
                            setInterval("1");
                            setUntil("");
                            setRepeat("none");
                        }}
                    >
                        <input
                            className="lb-input w-full"
                            required
                            maxLength={150}
                            placeholder="Nouvel événement"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                        />
                        <input
                            className="lb-input"
                            type="time"
                            value={time}
                            onChange={(e) => setTime(e.target.value)}
                        />
                        <select
                            className="lb-input"
                            value={repeat}
                            onChange={(e) =>
                                setRepeat(
                                    e.target.value as CalendarEvent["repeat"],
                                )
                            }
                        >
                            <option value="none">Une fois</option>
                            <option value="daily">Jour(s)</option>
                            <option value="weekly">Semaine(s)</option>
                            <option value="monthly">Mois</option>
                            <option value="yearly">Année(s)</option>
                        </select>
                        {repeat !== "none" && (
                            <div className="space-y-2">
                                <label className="block">
                                    Répéter tous les{" "}
                                    <input
                                        className="lb-input w-24"
                                        type="number"
                                        min="1"
                                        max="999"
                                        step="1"
                                        required
                                        value={interval}
                                        onChange={(e) =>
                                            setInterval(e.target.value)
                                        }
                                    />{" "}
                                    {repeat === "daily"
                                        ? "jour(s)"
                                        : repeat === "weekly"
                                          ? "semaine(s)"
                                          : repeat === "monthly"
                                            ? "mois"
                                            : "an(s)"}
                                </label>
                                <label className="block">
                                    Fin facultative{" "}
                                    <input
                                        className="lb-input"
                                        type="date"
                                        min={selected}
                                        value={until}
                                        onChange={(e) =>
                                            setUntil(e.target.value)
                                        }
                                    />
                                </label>
                                <p className="text-sm text-slate-400">
                                    {repeatLabel({
                                        repeat,
                                        interval: Number(interval),
                                        until,
                                    })}
                                    . Pour les mois courts, le dernier jour est
                                    utilisé.
                                </p>
                            </div>
                        )}
                        <button className="lb-primary w-full">
                            Ajouter l’événement
                        </button>
                    </form>
                </section>
            </div>
        </>
    );
}
