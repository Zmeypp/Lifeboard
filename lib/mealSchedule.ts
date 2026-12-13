export type MealSchedule = {
    day: number;
    service: "lunch" | "dinner";
    mode: "cook" | "reheat";
    nextLunch: number;
};

export const mealWeekdays = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];

export function validMealSchedule(value: unknown): value is MealSchedule {
    if (!value || typeof value !== "object") return false;
    const schedule = value as MealSchedule;
    return Number.isInteger(schedule.day) && schedule.day >= 0 && schedule.day <= 6 &&
        (schedule.service === "lunch" || schedule.service === "dinner") &&
        (schedule.mode === "cook" || schedule.mode === "reheat") &&
        Number.isInteger(schedule.nextLunch) && schedule.nextLunch >= 0 &&
        schedule.nextLunch <= 6 && (schedule.service === "dinner" || schedule.nextLunch === 0);
}
