import { validDate,validRepeat,validInterval,type CalendarEvent,type Repeat } from "./calendarRecurrence";
export type CompanionShopping = {
    id: string;
    name: string;
    done: boolean;
    quantity?: number;
    unit?: string;
    category?: string;
    cost?: number;
};
export type CompanionTask = {
    id: string;
    name: string;
    interval: number;
    lastDone?: number;
    category: string;
};
export type CompanionMeal = {
    id: string;
    title: string;
    description: string;
    minutes: number;
    portions: number;
    cooked: boolean;
    image: string;
    ingredients: { name: string; quantity: number; unit: string }[];
    steps: string[];
};
export type CompanionSnapshot = {
    events?: CalendarEvent[];
    history?: (CompanionMeal & {rating:number;favorite:boolean;saved:string})[];
    shopping: CompanionShopping[];
    tasks: CompanionTask[];
    meals: CompanionMeal[];
    wishes: string[];
    updatedAt: number;
};
export type CompanionOperation = { id: string } & (
    | { kind: "shopping.set"; itemId: string; done: boolean }
    | { kind: "shopping.add"; itemId: string; name: string }
    | { kind: "task.set"; itemId: string; lastDone: number | null }
    | { kind: "wish.add"; name: string }
    | { kind: "wish.remove"; name: string }
    | { kind: "meal.set"; itemId: string; cooked: boolean }
    | { kind: "recipe.rate"; itemId: string; rating: number }
    | { kind: "recipe.favorite"; itemId: string; favorite: boolean }
    | { kind: "event.add"; itemId:string; title:string; date:string; time:string; repeat:Repeat; interval?:number; until?:string }
    | { kind: "event.delete"; itemId:string }
);

// Persist a separate kiosk key so a LAN client cannot use a mobile token to publish or pair.
export function companionKioskKey(): string {
    const key = "lifeboard_companion_kiosk_key";
    const existing = localStorage.getItem(key);
    if (existing && /^[a-f0-9]{64}$/.test(existing)) return existing;
    const bytes = crypto.getRandomValues(new Uint8Array(32));
    const value = Array.from(bytes, (b) =>
        b.toString(16).padStart(2, "0"),
    ).join("");
    localStorage.setItem(key, value);
    return value;
}

const short = (v: unknown, max = 180): v is string =>
    typeof v === "string" && v.trim().length > 0 && v.length <= max;
export function validCompanionOperation(v: unknown): v is CompanionOperation {
    if (!v || typeof v !== "object") return false;
    const op = v as Record<string, unknown>;
    if (!short(op.id, 100)) return false;
    switch (op.kind) {
        case "shopping.set":
            return short(op.itemId, 500) && typeof op.done === "boolean";
        case "shopping.add":
            return short(op.itemId, 100) && short(op.name);
        case "task.set":
            return (
                short(op.itemId, 100) &&
                (op.lastDone === null ||
                    (typeof op.lastDone === "number" &&
                        Number.isFinite(op.lastDone) &&
                        op.lastDone >= 0 &&
                        op.lastDone <= Date.now() + 300000))
            );
        case "wish.add":
        case "wish.remove":
            return short(op.name, 100);
        case "meal.set":
            return short(op.itemId, 500) && typeof op.cooked === "boolean";
        case "recipe.rate":
            return short(op.itemId,500)&&typeof op.rating==="number"&&Number.isInteger(op.rating)&&op.rating>=0&&op.rating<=5;
        case "recipe.favorite":
            return short(op.itemId,500)&&typeof op.favorite==="boolean";
        case "event.add":
            return short(op.itemId,100)&&short(op.title,150)&&validDate(op.date)&&typeof op.time==="string"&&/^(?:(?:[01]\d|2[0-3]):[0-5]\d)?$/.test(op.time)&&validRepeat(op.repeat)&&(op.interval===undefined||validInterval(op.interval))&&(op.until===undefined||(validDate(op.until)&&op.until>=op.date));
        case "event.delete":
            return short(op.itemId,100);
        default:
            return false;
    }
}
