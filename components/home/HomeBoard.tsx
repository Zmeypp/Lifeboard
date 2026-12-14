"use client";

import { useI18n } from "@/components/i18n/LanguageProvider";

import {
    useEffect,
    useMemo,
    useRef,
    useState,
    type FormEvent,
    type ReactNode,
} from "react";
import {
    companionKioskKey,
    type CompanionSnapshot,
    type CompanionOperation,
} from "@/lib/mobileCompanion";
import {
    Home,
    Utensils,
    ShoppingCart,
    ListChecks,
    Settings,
    Plus,
    Check,
    Trash2,
    Clock,
    ChefHat,
    PawPrint,
    Sparkles,
    ArrowRight,
    CloudSun,
    Droplets,
    Wind,
    X,
    RefreshCw,
    SlidersHorizontal,
} from "lucide-react";
import TopBar from "@/components/layout/TopBar";
import {
    initialSettings,
    restoreSettings,
    type AppSettings,
} from "@/data/settings";
import type { MealDay, MealPlan } from "@/types/mealPlan";
import { applyRecipeEdits, recipeKey, scaleRecipe } from "@/lib/recipeEdits";
import {commitRecipeCart,type RecipeDraft,type RevisionReceipt} from "@/lib/recipeCart";
import CalendarPage, { type CalendarEvent } from "./CalendarPage";
import EnergyPage from "./EnergyPage";
import SystemSettings from "./SystemSettings";
import QRCode from "react-qr-code";
import WeatherPage from "@/components/weather/WeatherPage";
import {
    getWeatherIcon,
    weatherLabel,
} from "@/components/weather/weatherIcons";
import useWeatherForecast from "@/hooks/useWeatherForecast";
import useTouchScroll from "@/hooks/useTouchScroll";
import FoodPreferencesPage, { GenerationSetup } from "./FoodPreferences";
import { mealWeekdays } from "@/lib/mealSchedule";
import {
    defaultFoodPreferences,
    normalizePreferences,
    type RecipeSlot,
} from "@/lib/foodPreferences";

type Page =
    "home" | "meals" | "shopping" | "house" | "weather" | "settings" | "food" | "calendar" | "energy";
type Task = {
    id: string;
    name: string;
    interval: number;
    lastDone?: number;
    category: string;
};
type Item = { id: string; name: string; done: boolean };
type HomeData = {
    tasks: Task[];
    shopping: Item[];
    cooked: string[];
    bought: string[];
    selected: string | null;
    edits: Record<string, MealDay>;
    drafts: Record<string,RecipeDraft>;
    revisionReceipts: RevisionReceipt[];
    history: Record<string, { recipe: MealDay; rating: number; favorite: boolean; saved: string }>;
    events: CalendarEvent[];
};
type Generation = {
    isGenerating: boolean;
    mealPlan: number;
    mealPlanMax: number;
    images: number;
    imagesMax: number;
    status?: string;
    error?: string;
    waitReason?: string;
};

const pages = [
    { id: "home", label: "Accueil", icon: Home },
    { id: "meals", label: "Cuisine", icon: Utensils },
    { id: "shopping", label: "Courses", icon: ShoppingCart },
    { id: "house", label: "Maison", icon: ListChecks },
    { id: "weather", label: "Météo", icon: CloudSun },
    { id: "calendar", label: "Calendrier", icon: Clock },
    { id: "energy", label: "Électricité", icon: RefreshCw },
    { id: "food", label: "Alimentation", icon: SlidersHorizontal },
    { id: "settings", label: "Paramètres", icon: Settings },
] as const;
const initial: HomeData = {
    tasks: [
        {
            id: "litter",
            name: "Nettoyer la litière",
            interval: 1,
            category: "Chats",
        },
        {
            id: "water",
            name: "Renouveler l’eau des chats",
            interval: 1,
            category: "Chats",
        },
        {
            id: "vacuum",
            name: "Passer l’aspirateur",
            interval: 3,
            category: "Appartement",
        },
        {
            id: "laundry",
            name: "Faire une lessive",
            interval: 7,
            category: "Appartement",
        },
        {
            id: "bath",
            name: "Nettoyer la salle de bain",
            interval: 7,
            category: "Appartement",
        },
        {
            id: "sheets",
            name: "Changer les draps",
            interval: 14,
            category: "Appartement",
        },
    ],
    shopping: [],
    cooked: [],
    bought: [],
    selected: null,
    edits: {},
    drafts:{},
    revisionReceipts:[],
    history: {},
    events: [],
};
const key = "lifeboard_home_v1";
const categoryNames: Record<string, string> = {
    vegetables: "Fruits et légumes",
    meat: "Viandes",
    dairy: "Produits frais",
    grocery: "Épicerie",
    frozen: "Surgelés",
    seasoning: "Assaisonnements",
};
const uid = () =>
    typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random()}`;
const mealId = (plan: MealPlan, meal: MealDay) =>
    `${plan.generated_at}:${meal.date}:${meal.meal.title}`;
const due = (task: Task, now: number) =>
    !task.lastDone ||
    (task.interval > 0 && now - task.lastDone >= task.interval * 86400000);
const dateLabel = (date: number, locale = "fr-FR") =>
    new Date(date).toLocaleDateString(locale, {
        day: "numeric",
        month: "short",
    });
function mealImage(plan: MealPlan, day: MealDay) {
    const slug = day.meal.title
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^\p{L}\p{N}\s_-]/gu, "")
        .replace(/\s+/g, "_")
        .slice(0, 80);
    return `/api/meal-images/${encodeURIComponent(`${day.date}_${slug}.jpg`)}?v=${encodeURIComponent(plan.generated_at)}`;
}
function Panel({
    title,
    subtitle,
    children,
    action,
}: {
    title: string;
    subtitle?: string;
    children: ReactNode;
    action?: ReactNode;
}) {
    return (
        <section className="lb-panel">
            <div className="mb-4 flex items-start justify-between gap-3">
                <div>
                    <h2 className="text-xl font-bold">{title}</h2>
                    {subtitle && (
                        <p className="mt-1 text-sm text-slate-400">
                            {subtitle}
                        </p>
                    )}
                </div>
                {action}
            </div>
            {children}
        </section>
    );
}
async function generateMealImage(recipe: MealDay) {
    const response = await fetch("/api/meals/revise", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageOnly: true, recipe }),
    });
    if (!response.ok) throw Error("Impossible de générer l’image de ce plat.");
}

function FoodImage({ plan, meal, canGenerate = false }: { plan: MealPlan; meal: MealDay; canGenerate?: boolean }) {
    const [missing, setMissing] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [version, setVersion] = useState(0);

    async function generate() {
        setLoading(true);
        setError("");
        try {
            await generateMealImage(meal);
            setVersion((value) => value + 1);
            setMissing(false);
        } catch {
            setError("Impossible de générer l’image.");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="relative h-36 overflow-hidden rounded-xl bg-gradient-to-br from-teal-900/50 to-orange-900/30">
            <div className="absolute inset-0 grid place-items-center text-orange-200/50">
                <ChefHat size={42} />
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {!missing && <img
                src={`${mealImage(plan, meal)}&retry=${version}`}
                alt=""
                draggable={false}
                className="absolute inset-0 h-full w-full object-cover"
                onError={() => setMissing(true)}
            />}
            {missing && canGenerate && (
                <div className="absolute inset-x-0 bottom-2 flex flex-col items-center gap-1">
                    <button className="lb-secondary" disabled={loading} onClick={generate}>
                        {loading ? "Création de l’image…" : "Générer l’image"}
                    </button>
                    {error && <span role="alert" className="text-sm text-white">{error}</span>}
                </div>
            )}
        </div>
    );
}

export default function HomeBoard() {
    const { tr, locale, language } = useI18n();
    const [page, setPage] = useState<Page>("home");
    const [settings, setSettings] = useState(initialSettings);
    const [food, setFood] = useState(defaultFoodPreferences);
    const [setupOpen, setSetupOpen] = useState(false);
    const [data, setData] = useState(initial);
    const [ready, setReady] = useState(false);
    const [basePlan, setPlan] = useState<MealPlan | null>(null);
    const plan = useMemo(() => basePlan ? applyRecipeEdits(basePlan, data.edits) : null, [basePlan, data.edits]);
    const [showHistory, setShowHistory] = useState(false);
    const [historyDetail, setHistoryDetail] = useState<string | null>(null);
    const [revision, setRevision] = useState("");
    const [revising, setRevising] = useState(false);
    const [revisionError, setRevisionError] = useState("");
    const [cartOpen,setCartOpen]=useState(false);
    const [cartProgress,setCartProgress]=useState("");
    const commitLock=useRef(false);
    const [generation, setGeneration] = useState<Generation | null>(null);
    const [requesting, setRequesting] = useState(false);
    const [generationError, setGenerationError] = useState("");
    const [detail, setDetail] = useState<MealDay | null>(null);
    const [showCooked, setShowCooked] = useState(false);
    const [showQr, setShowQr] = useState(false);
    const [now, setNow] = useState(0);
    const [taskName, setTaskName] = useState("");
    const [taskInterval, setTaskInterval] = useState(7);
    const [itemName, setItemName] = useState("");
    const companion = useRef<{
        snapshot: CompanionSnapshot;
        ack: string[];
    } | null>(null);
    const [companionAck, setCompanionAck] = useState<string[]>([]);
    const {
        weather,
        error: weatherError,
        retry: retryWeather,
    } = useWeatherForecast(
        settings.weatherLatitude,
        settings.weatherLongitude,
        ready && Boolean(settings.weatherLocation),
    );
    const contentScroll = useTouchScroll();
    const recipeScroll = useTouchScroll();
    const sidebarScroll = useTouchScroll();
    const qrScroll = useTouchScroll();
    const latest=useRef({data,plan,generation});
    latest.current={data,plan,generation};
    const drafts=Object.entries(data.drafts).filter(([id])=>plan&&id.startsWith(plan.generated_at+":"));
    const changeCount=drafts.reduce((n,[,d])=>n+Number(d.portions!==d.original.meal.portions)+d.requests.length,0);
    const detailDraft=plan&&detail?data.drafts[recipeKey(plan,detail)]:undefined;

    useEffect(() => {
        if (!ready || !plan) return;
        setData(d => {
            const history = {...d.history};
            let changed = false;
            for (const recipe of plan.days) {
                const id = recipeKey(plan, recipe);
                if (!history[id] || JSON.stringify(history[id].recipe) !== JSON.stringify(recipe)) {
                    history[id] = {...(history[id] ?? {rating:0,favorite:false,saved:plan.generated_at}), recipe};
                    changed = true;
                }
            }
            const edits=Object.fromEntries(Object.entries(d.edits).filter(([id])=>id.startsWith(plan.generated_at+":")));
            const drafts=Object.fromEntries(Object.entries(d.drafts).filter(([id])=>id.startsWith(plan.generated_at+":")));
            return changed||Object.keys(edits).length!==Object.keys(d.edits).length||Object.keys(drafts).length!==Object.keys(d.drafts).length ? {...d, history,edits,drafts} : d;
        });
    }, [ready, plan]);

    function updateDraft(id:string, update:(d:RecipeDraft)=>RecipeDraft, original?:MealDay){
        if(commitLock.current)return;
        setData(d=>{
            const old=d.drafts[id]??(original?{portions:original.meal.portions,requests:[],original}:null);
            if(!old)return d;
            const next=update(old), drafts={...d.drafts};
            if(next.portions===next.original.meal.portions&&!next.requests.length)delete drafts[id];else drafts[id]=next;
            return {...d,drafts};
        });
    }
    function queuePortions(portions:number){
        if(!plan||!detail||portions<1+(detail.schedule?.nextLunch??0)||portions>24)return;
        updateDraft(recipeKey(plan,detail),d=>({...d,portions}),detail);
    }
    function queueRevision(){
        if(!plan||!detail||!revision.trim()||commitLock.current)return;
        const request=revision.trim();
        if([...(detailDraft?.requests??[]),request].join("\n").length>500){setRevisionError("Les demandes de ce plat sont limitées à 500 caractères au total.");return;}
        updateDraft(recipeKey(plan,detail),d=>({...d,requests:[...d.requests,request]}),detail);
        setRevision("");setRevisionError("");
    }
    async function validateCart(){
        if(!plan||!drafts.length||commitLock.current||generation?.isGenerating)return;
        const snapshot=plan, pending=drafts;
        commitLock.current=true;setRevising(true);setRevisionError("");
        const replacements:Record<string,MealDay>={};
        try{
            for(let i=0;i<pending.length;i++){
                const [id,draft]=pending[i];
                setCartProgress(`Plat ${i+1}/${pending.length} : ${draft.original.meal.title}`);
                if(latest.current.data.cooked.includes(mealId(snapshot,draft.original)))throw Error("Un plat a déjà été cuisiné. Retire-le du récapitulatif.");
                let recipe=scaleRecipe(draft.original,draft.portions);
                if(draft.requests.length){
                    const r=await fetch("/api/meals/revise",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({recipe,request:draft.requests.join("\n"),preferences:food,language})});
                    const result=await r.json();if(!r.ok)throw Error(result.error||"Modification impossible");recipe={...result.recipe,schedule:draft.original.schedule};
                }
                replacements[id]=recipe;
            }
            function checkSelection() {
                const current=latest.current;
                if(current.plan?.generated_at!==snapshot.generated_at||current.generation?.isGenerating||pending.some(([id,d])=>current.data.cooked.includes(mealId(snapshot,d.original))||JSON.stringify(current.plan?.days.find(m=>recipeKey(snapshot,m)===id))!==JSON.stringify(d.original)))throw Error("La sélection a changé. Aucune modification appliquée.");
            }
            checkSelection();
            const estimated=snapshot.budget.estimated+pending.reduce((n,[id,d])=>n+replacements[id].meal.estimated_cost-d.original.meal.estimated_cost,0);
            if(estimated>snapshot.budget.max&&!window.confirm(`La sélection estimée atteint ${estimated.toFixed(2)} € (budget ${snapshot.budget.max} €). Valider quand même ?`))return;
            for (const [id, draft] of pending) {
                if (!draft.requests.length) continue;
                setCartProgress(`Création de l’image · ${replacements[id].meal.title}`);
                await generateMealImage(replacements[id]).catch(() => undefined);
            }
            checkSelection();
            const receipt:RevisionReceipt={id:uid(),date:new Date().toISOString(),items:pending.map(([id,d])=>({title:d.original.meal.title,newTitle:replacements[id].meal.title,from:d.original.meal.portions,to:replacements[id].meal.portions,requests:d.requests}))};
            setData(d=>commitRecipeCart(d,snapshot,pending,replacements,receipt));
            setDetail(null);setCartOpen(false);setRevision("");
        }catch(e){setRevisionError(e instanceof Error?e.message:"Modification impossible");}
        finally{commitLock.current=false;setRevising(false);setCartProgress("");}
    }

    useEffect(() => {
        try {
            const saved = localStorage.getItem(key);
            if (saved) setData({ ...initial, ...JSON.parse(saved) });
        } catch {
            /* retain defaults */
        }
        try {
            const saved = localStorage.getItem("lifeboard_settings");
            if (saved) setSettings(restoreSettings(JSON.parse(saved)));
        } catch {
            /* retain defaults */
        }
        try {
            const saved = JSON.parse(
                localStorage.getItem("lifeboard_food_preferences") || "null",
            );
            const migrated = normalizePreferences(saved);
            if (migrated) setFood(migrated);
        } catch {}
        setNow(Date.now());
        setReady(true);
        const timer = setInterval(() => setNow(Date.now()), 60000);
        return () => clearInterval(timer);
    }, []);
    useEffect(() => {
        if (ready) {
            try {localStorage.setItem(key, JSON.stringify(data));}
            catch {setGenerationError("Le stockage local est plein. Les dernières modifications n’ont pas pu être sauvegardées.");}
        }
    }, [data, ready]);
    useEffect(() => {
        if (ready)
            localStorage.setItem(
                "lifeboard_settings",
                JSON.stringify(settings),
            );
    }, [settings, ready]);
    useEffect(() => {
        if (ready)
            localStorage.setItem(
                "lifeboard_food_preferences",
                JSON.stringify(food),
            );
    }, [ready, food]);
    useEffect(() => {
        if (!ready || !plan?.selection_id || !plan.requested_wishes) return;
        if (
            localStorage.getItem("lifeboard_pending_wishes") !==
            plan.selection_id
        )
            return;
        localStorage.removeItem("lifeboard_pending_wishes");
        setFood((p) => ({
            ...p,
            wishes: p.wishes.filter((w) => !plan.requested_wishes?.includes(w)),
        }));
    }, [ready, plan]);
    useEffect(() => {
        let cancelled = false;
        let lastStatus = "";
        async function reload() {
            try {
                const response = await fetch("/api/meals/plan", {
                    cache: "no-store",
                });
                if (response.ok) {
                    const result = await response.json();
                    if (!cancelled && Array.isArray(result.days))
                        setPlan(result);
                }
            } catch {
                /* keep old recipes */
            }
        }
        async function poll() {
            try {
                const response = await fetch("/api/meals/status", {
                    cache: "no-store",
                });
                if (!response.ok) return;
                const result: Generation = await response.json();
                if (cancelled) return;
                setGeneration(result);
                const fingerprint = JSON.stringify(result);
                if (fingerprint !== lastStatus && !result.isGenerating)
                    await reload();
                lastStatus = fingerprint;
            } catch {
                /* retry */
            }
        }
        void reload();
        void poll();
        const timer = setInterval(poll, 1500);
        return () => {
            cancelled = true;
            clearInterval(timer);
        };
    }, []);

    const pendingTasks = data.tasks.filter((t) => due(t, now));
    const available =
        plan?.days.filter((m) => !data.cooked.includes(mealId(plan, m))) ?? [];
    const selected = plan?.days.find(
        (m) =>
            mealId(plan, m) === data.selected &&
            !data.cooked.includes(data.selected),
    );
    const generatedItems = plan
        ? Object.entries(plan.shopping_list).flatMap(([category, items]) =>
              items.map((item, index) => ({
                  ...item,
                  id: plan===basePlan ? `${plan.generated_at}:${category}:${index}` : `${plan.generated_at}:edited:${category}:${encodeURIComponent(item.name)}:${encodeURIComponent(item.unit)}:${item.quantity}`,
                  category,
              })),
          )
        : [];
    const remaining =
        generatedItems.filter((i) => !data.bought.includes(i.id)).length +
        data.shopping.filter((i) => !i.done).length;
    useEffect(() => {
        if (!ready) return;
        companion.current = {
            ack: companionAck,
            snapshot: {
                shopping: [
                    ...data.shopping,
                    ...generatedItems.map((i) => ({
                        id: i.id,
                        name: i.name,
                        done: data.bought.includes(i.id),
                        quantity: i.quantity,
                        unit: i.unit,
                        category: i.category,
                        cost: i.estimated_cost,
                    })),
                ],
                tasks: data.tasks,
                events: data.events,
                history: Object.entries(data.history).sort((a,b)=>Number(b[1].favorite)-Number(a[1].favorite)||b[1].saved.localeCompare(a[1].saved)).slice(0,200).map(([id,h])=>({id,title:h.recipe.meal.title,description:h.recipe.meal.description,minutes:h.recipe.meal.total_time,portions:h.recipe.meal.portions,cooked:data.cooked.includes(id+":"+h.recipe.meal.title),image:"",ingredients:h.recipe.ingredients,steps:h.recipe.recipe.map(s=>s.text),rating:h.rating,favorite:h.favorite,saved:h.saved})),
                wishes: food.wishes,
                updatedAt: Date.now(),
                meals:
                    plan?.days.map((m) => ({
                        id: mealId(plan, m),
                        title: m.meal.title,
                        description: m.meal.description,
                        minutes: m.meal.total_time,
                        portions: m.meal.portions,
                        cooked: data.cooked.includes(mealId(plan, m)),
                        image: mealImage(plan, m),
                        ingredients: m.ingredients.map((i) => ({
                            name: i.name,
                            quantity: i.quantity,
                            unit: i.unit,
                        })),
                        steps: m.recipe.map((s) => s.text),
                    })) ?? [],
            },
        };
    });
    useEffect(() => {
        if (
            !ready ||
            !["localhost", "127.0.0.1", "[::1]"].includes(
                window.location.hostname,
            )
        )
            return;
        let closed = false,
            busy = false;
        const sync = async () => {
            if (busy || !companion.current) return;
            busy = true;
            try {
                const sent = companion.current;
                const res = await fetch("/api/mobile/companion", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "X-LifeBoard-Kiosk-Key": companionKioskKey(),
                    },
                    body: JSON.stringify({ action: "publish", ...sent }),
                    signal: AbortSignal.timeout(8000),
                });
                if (!res.ok || closed) return;
                const result = (await res.json()) as {
                    pending: CompanionOperation[];
                };
                if (closed) return;
                const ops = result.pending.filter(
                    (o) => !sent.ack.includes(o.id),
                );
                setData((d) => {
                    let next = d;
                    for (const op of ops) {
                        if(op.kind==="recipe.rate"&&next.history[op.itemId])next={...next,history:{...next.history,[op.itemId]:{...next.history[op.itemId],rating:op.rating}}};
                        if(op.kind==="recipe.favorite"&&next.history[op.itemId])next={...next,history:{...next.history,[op.itemId]:{...next.history[op.itemId],favorite:op.favorite}}};
                        if(op.kind==="event.add"&&!next.events.some(e=>e.id===op.itemId))next={...next,events:[...next.events,{id:op.itemId,title:op.title,date:op.date,time:op.time,repeat:op.repeat,interval:op.interval,until:op.until}]};
                        if(op.kind==="event.delete")next={...next,events:next.events.filter(e=>e.id!==op.itemId)};
                        if (op.kind === "shopping.set")
                            next = {
                                ...next,
                                shopping: next.shopping.map((x) =>
                                    x.id === op.itemId
                                        ? { ...x, done: op.done }
                                        : x,
                                ),
                                bought: op.done
                                    ? [...new Set([...next.bought, op.itemId])]
                                    : next.bought.filter(
                                          (x) => x !== op.itemId,
                                      ),
                            };
                        if (
                            op.kind === "shopping.add" &&
                            !next.shopping.some((x) => x.id === op.itemId)
                        )
                            next = {
                                ...next,
                                shopping: [
                                    ...next.shopping,
                                    {
                                        id: op.itemId,
                                        name: op.name,
                                        done: false,
                                    },
                                ],
                            };
                        if (op.kind === "task.set")
                            next = {
                                ...next,
                                tasks: next.tasks.map((x) =>
                                    x.id === op.itemId
                                        ? {
                                              ...x,
                                              lastDone:
                                                  op.lastDone ?? undefined,
                                          }
                                        : x,
                                ),
                            };
                        if (op.kind === "meal.set")
                            next = {
                                ...next,
                                cooked: op.cooked
                                    ? [...new Set([...next.cooked, op.itemId])]
                                    : next.cooked.filter(
                                          (x) => x !== op.itemId,
                                      ),
                            };
                    }
                    return next;
                });
                setFood((p) => {
                    let wishes = p.wishes;
                    for (const op of ops) {
                        if (
                            op.kind === "wish.add" &&
                            !wishes.includes(op.name) &&
                            wishes.length < 50
                        )
                            wishes = [...wishes, op.name];
                        if (op.kind === "wish.remove")
                            wishes = wishes.filter((w) => w !== op.name);
                    }
                    return wishes === p.wishes ? p : { ...p, wishes };
                });
                setCompanionAck(ops.map((o) => o.id));
            } catch {
                /* Retry while LifeBoard is running. */
            } finally {
                busy = false;
            }
        };
        void sync();
        const timer = setInterval(sync, 4000);
        return () => {
            closed = true;
            clearInterval(timer);
        };
    }, [ready]);
    const toggleTask = (id: string) =>
        setData((d) => ({
            ...d,
            tasks: d.tasks.map((t) =>
                t.id === id
                    ? {
                          ...t,
                          lastDone: due(t, Date.now()) ? Date.now() : undefined,
                      }
                    : t,
            ),
        }));
    const toggleBought = (id: string) =>
        setData((d) => ({
            ...d,
            bought: d.bought.includes(id)
                ? d.bought.filter((x) => x !== id)
                : [...d.bought, id],
        }));
    function choose(meal: MealDay) {
        if (plan) {
            setData((d) => ({ ...d, selected: mealId(plan, meal) }));
            setDetail(meal);
        }
    }
    function markCooked(meal: MealDay) {
        if (!plan) return;
        if(commitLock.current||data.drafts[recipeKey(plan,meal)]){setCartOpen(true);return;}
        const id = mealId(plan, meal);
        setData((d) => ({
            ...d,
            cooked: d.cooked.includes(id)
                ? d.cooked.filter((x) => x !== id)
                : [...d.cooked, id],
            selected: d.selected === id ? null : d.selected,
        }));
        setDetail(null);
    }
    async function generate(slots: RecipeSlot[]) {
        if (requesting || generation?.isGenerating || commitLock.current || changeCount) return;
        if (
            available.length &&
            !window.confirm(
                tr(
                    "Remplacer la sélection actuelle et sa liste de courses ? Les courses ajoutées à la main seront conservées.",
                ),
            )
        )
            return;
        setRequesting(true);
        setSetupOpen(false);
        setGenerationError("");
        try {
            const res = await fetch("/api/meals/generate", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ preferences: food, slots, language }),
            });
            const result = await res.json();
            if (!res.ok)
                throw new Error(result.message || tr("Génération impossible"));
            if (result.selectionId)
                localStorage.setItem(
                    "lifeboard_pending_wishes",
                    result.selectionId,
                );
            setGeneration({
                isGenerating: true,
                mealPlan: 0,
                mealPlanMax: 1,
                images: 0,
                imagesMax: slots.length,
                status: "running",
            });
        } catch (e) {
            setGenerationError(String(e));
        } finally {
            setRequesting(false);
        }
    }
    function addTask(e: FormEvent) {
        e.preventDefault();
        if (!taskName.trim()) return;
        setData((d) => ({
            ...d,
            tasks: [
                ...d.tasks,
                {
                    id: uid(),
                    name: taskName.trim(),
                    interval: taskInterval,
                    category: "Appartement",
                },
            ],
        }));
        setTaskName("");
    }
    function addItem(e: FormEvent) {
        e.preventDefault();
        if (!itemName.trim()) return;
        setData((d) => ({
            ...d,
            shopping: [
                ...d.shopping,
                { id: uid(), name: itemName.trim(), done: false },
            ],
        }));
        setItemName("");
    }
    function taskRow(t: Task) {
        const isDue = due(t, now);
        return (
            <div key={t.id} className="lb-row">
                <button
                    aria-label={`${isDue ? tr("Terminer") : tr("Réactiver")} ${t.name}`}
                    className={`lb-check ${!isDue ? "lb-checked" : ""}`}
                    onClick={() => toggleTask(t.id)}
                >
                    {!isDue && <Check size={18} />}
                </button>
                <div className="min-w-0 flex-1">
                    <p className={isDue ? "font-medium" : "text-slate-400"}>
                        {tr(t.name)}
                    </p>
                    <p className="text-xs text-slate-400">
                        {t.interval
                            ? tr("Tous les {count} j", { count: t.interval })
                            : tr("Ponctuelle")}
                        {t.lastDone
                            ? ` · ${tr("Fait le {date}", { date: dateLabel(t.lastDone, locale) })}`
                            : ` · ${tr("À faire")}`}
                    </p>
                </div>
                {page === "house" && (
                    <button
                        className="lb-icon"
                        aria-label={`${tr("Supprimer")} ${t.name}`}
                        onClick={() =>
                            setData((d) => ({
                                ...d,
                                tasks: d.tasks.filter((x) => x.id !== t.id),
                            }))
                        }
                    >
                        <Trash2 size={18} />
                    </button>
                )}
            </div>
        );
    }
    function mealCard(m: MealDay) {
        if (!plan) return null;
        const isCooked = data.cooked.includes(mealId(plan, m));
        return (
            <button
                key={mealId(plan, m)}
                className={`lb-meal text-left ${isCooked ? "opacity-60" : ""}`}
                onClick={() => {setRevision("");setRevisionError("");setDetail(m);}}
            >
                <FoodImage plan={plan} meal={m} />
                <div className="p-3">
                    <div className="mb-2 flex items-center justify-between gap-2 text-xs text-teal-300">
                        <span>
                            <Clock size={13} className="inline" />{" "}
                            {m.meal.total_time} min
                        </span>
                        <span>
                            {isCooked
                                ? tr("Cuisiné")
                                : tr("{count} portions", {
                                      count: m.meal.portions,
                                  })}
                        </span>
                    </div>
                    <h3 className="font-bold leading-tight">{m.meal.title}</h3>
                    {m.schedule && <p className="mt-1 text-xs text-teal-300">
                        {tr(mealWeekdays[m.schedule.day])} · {tr(m.schedule.service === "lunch" ? "Midi" : "Soir")}
                        {" · "}{tr(m.schedule.mode === "reheat" ? "Prêt à réchauffer" : "À cuisiner")}
                        {m.schedule.nextLunch > 0 && <span className="block">{tr("1 portion pour demain midi")}</span>}
                    </p>}
                    {data.drafts[recipeKey(plan,m)]&&<p className="mt-1 text-xs text-amber-300">Modification en attente</p>}
                </div>
            </button>
        );
    }
    const shoppingText = [
        ...generatedItems
            .filter((i) => !data.bought.includes(i.id))
            .map((i) => `${i.quantity} ${i.unit} ${i.name}`),
        ...data.shopping.filter((i) => !i.done).map((i) => i.name),
    ].join("\n");
    const changePage = (next: Page) => {
        setPage(next);
        setDetail(null);
        setShowQr(false);
    };

    return (
        <main className="lb-shell">
            <aside
                className="lb-sidebar lb-scroll"
                data-lb-scroll
                {...sidebarScroll}
            >
                <div className="lb-brand-block mb-4 text-center">
                    <div className="lb-brand mx-auto grid h-12 w-12 place-items-center rounded-2xl text-lg font-black">
                        <Home size={25} strokeWidth={2.5} />
                    </div>
                    <p className="mt-2 text-xs font-bold tracking-widest text-slate-400">
                        LIFEBOARD
                    </p>
                </div>
                <nav className="flex flex-1 flex-col gap-1.5">
                    {pages.map((p) => (
                        <button
                            key={p.id}
                            onClick={() => changePage(p.id)}
                            className={`lb-nav ${page === p.id ? "active" : ""}`}
                            aria-current={page === p.id ? "page" : undefined}
                        >
                            <p.icon size={22} />
                            <span>{tr(p.label)}</span>
                        </button>
                    ))}
                </nav>
                <div className="text-center text-[10px] tracking-wide text-slate-500">
                    {tr("TON QUOTIDIEN")}
                </div>
            </aside>
            <section className="lb-main">
                <TopBar
                    firstName={settings.firstName}
                    city={settings.weatherCity}
                    latitude={settings.weatherLatitude}
                    longitude={settings.weatherLongitude}
                    forecast={weather}
                    onWeatherClick={() =>
                        changePage(
                            settings.weatherLocation ? "weather" : "settings",
                        )
                    }
                />
                <div
                    className="lb-content lb-scroll"
                    key={page}
                    data-lb-scroll
                    {...contentScroll}
                >
                    {page === "home" && (
                        <>
                            <div className="lb-page-heading lb-dashboard-hero mb-4">
                                <div>
                                    <p className="lb-eyebrow">
                                        {tr("TON ESPACE PERSONNEL")}
                                    </p>
                                    <h1>{tr("Un quotidien à ton rythme.")}</h1>
                                    <p>
                                        {tr(
                                            "Les repas, les courses et la maison. Tout au même endroit.",
                                        )}
                                    </p>
                                </div>
                                <button
                                    className="lb-primary flex items-center gap-2"
                                    onClick={() => changePage("meals")}
                                >
                                    <Utensils size={18} />{" "}
                                    {tr("Choisir un repas")}{" "}
                                    <ArrowRight size={17} />
                                </button>
                            </div>
                            <div className="lb-home-stats mb-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
                                {[
                                    {
                                        label: tr("Recettes disponibles"),
                                        value: available.length,
                                        icon: Utensils,
                                        p: "meals",
                                    },
                                    {
                                        label: tr("Courses à acheter"),
                                        value: remaining,
                                        icon: ShoppingCart,
                                        p: "shopping",
                                    },
                                    {
                                        label: tr("Tâches à faire"),
                                        value: pendingTasks.length,
                                        icon: ListChecks,
                                        p: "house",
                                    },
                                    {
                                        label: settings.weatherLocation
                                            ? tr("Météo à {city}", {
                                                  city: settings.weatherCity,
                                              })
                                            : tr("Choisir une ville"),
                                        value: weather
                                            ? `${Math.round(weather.temperature)}°`
                                            : "—",
                                        icon: CloudSun,
                                        p: "weather",
                                    },
                                ].map((s) => (
                                    <button
                                        key={s.p}
                                        onClick={() => changePage(s.p as Page)}
                                        className={`lb-stat lb-stat-${s.p}`}
                                    >
                                        <span className="lb-stat-icon">
                                            <s.icon size={22} />
                                        </span>
                                        <ArrowRight
                                            className="lb-stat-arrow"
                                            size={17}
                                        />
                                        <div className="text-3xl font-bold">
                                            {s.value}
                                        </div>
                                        <div className="text-sm text-slate-300">
                                            {s.label}
                                        </div>
                                    </button>
                                ))}
                            </div>
                            <div className="lb-home-panels grid gap-5 xl:grid-cols-2">
                                <Panel
                                    title={tr("Qu’est-ce qu’on mange ?")}
                                    subtitle={tr("Aucun planning imposé")}
                                    action={
                                        <button
                                            className="lb-link"
                                            onClick={() => changePage("meals")}
                                        >
                                            {tr("Tout voir")}{" "}
                                            <ArrowRight size={16} />
                                        </button>
                                    }
                                >
                                    {selected && plan ? (
                                        <div className="space-y-3">
                                            <FoodImage
                                                plan={plan}
                                                meal={selected}
                                            />
                                            <h3 className="text-xl font-bold">
                                                {selected.meal.title}
                                            </h3>
                                            <button
                                                className="lb-primary w-full"
                                                onClick={() =>
                                                    setDetail(selected)
                                                }
                                            >
                                                {tr("Ouvrir ma recette")}
                                            </button>
                                        </div>
                                    ) : available.length ? (
                                        <div className="grid grid-cols-2 gap-3">
                                            {available
                                                .slice(0, 2)
                                                .map(mealCard)}
                                        </div>
                                    ) : (
                                        <div className="lb-empty">
                                            <ChefHat size={36} />
                                            <p>
                                                {tr(
                                                    "Prépare ta prochaine sélection de recettes.",
                                                )}
                                            </p>
                                            <button
                                                className="lb-primary"
                                                onClick={() =>
                                                    changePage("meals")
                                                }
                                            >
                                                {tr("Trouver des idées")}
                                            </button>
                                        </div>
                                    )}
                                </Panel>
                                <Panel
                                    title={tr("À faire chez toi")}
                                    subtitle={tr(
                                        "Les tâches reviennent automatiquement",
                                    )}
                                    action={
                                        <button
                                            className="lb-link"
                                            onClick={() => changePage("house")}
                                        >
                                            {tr("Gérer")}{" "}
                                            <ArrowRight size={16} />
                                        </button>
                                    }
                                >
                                    {pendingTasks.length ? (
                                        pendingTasks.slice(0, 4).map(taskRow)
                                    ) : (
                                        <div className="lb-empty">
                                            <Sparkles size={32} />
                                            {tr("Tout est à jour !")}
                                        </div>
                                    )}
                                </Panel>
                                <Panel
                                    title={tr("Mes chats")}
                                    subtitle={tr("Leurs petites habitudes")}
                                >
                                    <div className="flex items-center gap-3 text-teal-300">
                                        <PawPrint size={26} />
                                        <span className="font-medium">
                                            {tr("Routine quotidienne")}
                                        </span>
                                    </div>
                                    {data.tasks
                                        .filter((t) => t.category === "Chats")
                                        .map(taskRow)}
                                </Panel>
                                <Panel
                                    title={tr("Météo aujourd’hui")}
                                    subtitle={
                                        settings.weatherCity ||
                                        tr("Aucune ville sélectionnée")
                                    }
                                    action={
                                        <button
                                            className="lb-link"
                                            onClick={() =>
                                                changePage("weather")
                                            }
                                        >
                                            {tr("Prévisions")}{" "}
                                            <ArrowRight size={16} />
                                        </button>
                                    }
                                >
                                    {weather ? (
                                        <div className="lb-home-weather">
                                            <div className="flex items-center gap-4">
                                                {getWeatherIcon(
                                                    weather.weatherCode,
                                                    54,
                                                    weather.isDay,
                                                )}
                                                <div>
                                                    <div className="text-4xl font-bold">
                                                        {Math.round(
                                                            weather.temperature,
                                                        )}
                                                        °
                                                    </div>
                                                    <div className="text-sm text-slate-300">
                                                        {tr(
                                                            weatherLabel(
                                                                weather.weatherCode,
                                                            ),
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="flex flex-wrap gap-3 text-sm text-sky-200">
                                                <span className="flex items-center gap-1">
                                                    <Droplets size={16} />
                                                    {weather.daily[0]
                                                        ?.precipitationProbability ??
                                                        "—"}
                                                    % pluie
                                                </span>
                                                <span className="flex items-center gap-1">
                                                    <Wind size={16} />
                                                    {Math.round(
                                                        weather.windSpeed,
                                                    )}{" "}
                                                    km/h
                                                </span>
                                            </div>
                                        </div>
                                    ) : (
                                        <p className="text-slate-400">
                                            {!settings.weatherLocation
                                                ? tr(
                                                      "Renseigne ta ville ou ton village dans les paramètres.",
                                                  )
                                                : weatherError
                                                  ? tr(
                                                        "Météo indisponible pour le moment.",
                                                    )
                                                  : tr("Chargement…")}
                                        </p>
                                    )}
                                </Panel>
                            </div>
                        </>
                    )}
                    {page === "meals" && (
                        <>
                            <div className="lb-page-heading lb-section-hero lb-section-meals mb-4">
                                <div>
                                    <p className="lb-eyebrow text-orange-300">
                                        {tr("À TABLE")}
                                    </p>
                                    <h1 className="text-3xl font-bold">
                                        {tr("Ma cuisine")}
                                    </h1>
                                    <p className="text-slate-400">
                                        {tr(
                                            "Choisis ce qui te fait envie, quand tu veux.",
                                        )}
                                    </p>
                                </div>
                                <button
                                    className="lb-primary flex items-center gap-2"
                                    disabled={
                                        requesting || generation?.isGenerating || revising || changeCount>0
                                    }
                                    onClick={() => setSetupOpen(true)}
                                >
                                    <RefreshCw size={18} />{" "}
                                    {tr("Nouvelle sélection")}
                                </button>
                                <button className="lb-secondary" onClick={()=>{setRevisionError("");setCartOpen(true);}}>Modifications ({changeCount})</button>
                            </div>
                            {changeCount>0&&<p className="lb-panel mb-4 text-amber-200">Des modifications sont en attente. Valide-les ou retire-les du récapitulatif avant de créer une nouvelle sélection.</p>}
                            {(generation?.isGenerating || requesting) && (
                                <div className="lb-panel mb-4">
                                    <p className="font-bold">
                                        {tr(
                                            "Création des recettes et des images…",
                                        )}
                                    </p>
                                    <p className="text-slate-400">
                                        {tr("Recettes")} :{" "}
                                        {generation?.mealPlan ?? 0}/1 ·{" "}
                                        {tr("Images")} :{" "}
                                        {generation?.images ?? 0}/
                                        {generation?.imagesMax ?? food.count}
                                    </p>
                                    <progress
                                        className="mt-3 w-full accent-teal-400"
                                        max={
                                            1 +
                                            (generation?.imagesMax ??
                                                food.count)
                                        }
                                        value={
                                            (generation?.mealPlan ?? 0) +
                                            (generation?.images ?? 0)
                                        }
                                    />
                                    {generation?.waitReason && (
                                        <p>{generation.waitReason}</p>
                                    )}
                                </div>
                            )}
                            {(generationError || generation?.error) && (
                                <p
                                    className="lb-panel mb-4 text-rose-300"
                                    role="alert"
                                >
                                    {generationError || generation?.error}
                                </p>
                            )}
                            <div className="mb-4 flex flex-wrap items-center gap-3">
                                <button className="lb-secondary" onClick={()=>setShowHistory(v=>!v)}>{tr(showHistory ? "Sélection actuelle" : "Historique et favoris")}</button>
                                <button
                                    className="lb-secondary flex items-center gap-2"
                                    onClick={() => changePage("food")}
                                >
                                    <SlidersHorizontal size={17} />{" "}
                                    {tr("Préférences alimentaires")}
                                </button>
                                <span className="lb-counter-pill text-teal-300 font-bold">
                                    {available.length} recette(s) disponible(s)
                                </span>
                                <button
                                    className="lb-secondary"
                                    onClick={() => setShowCooked((v) => !v)}
                                >
                                    {showCooked
                                        ? tr("Masquer les plats cuisinés")
                                        : tr("Voir aussi les plats cuisinés")}
                                </button>
                                {available.length > 0 && (
                                    <button
                                        className="lb-secondary"
                                        onClick={() =>
                                            choose(
                                                available[
                                                    Math.floor(
                                                        Math.random() *
                                                            available.length,
                                                    )
                                                ],
                                            )
                                        }
                                    >
                                        {tr("Surprends-moi !")}
                                    </button>
                                )}
                            </div>
                            {showHistory ? <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
                                {Object.entries(data.history).sort((a,b)=>Number(b[1].favorite)-Number(a[1].favorite)||b[1].saved.localeCompare(a[1].saved)).map(([id,h])=><button key={id} className="lb-panel text-left" onClick={()=>setHistoryDetail(id)}><p className="text-teal-300">{h.favorite?"♥ ":""}{"★".repeat(h.rating)}</p><h3 className="font-bold">{h.recipe.meal.title}</h3><p className="text-slate-400">{h.recipe.meal.portions} portions · {h.recipe.meal.total_time} min</p></button>)}
                            </div> : <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 2xl:grid-cols-4">
                                {(showCooked
                                    ? (plan?.days ?? [])
                                    : available
                                ).map(mealCard)}
                            </div>}
                            {!showHistory && !available.length && !showCooked && (
                                <div className="lb-empty lb-panel">
                                    <ChefHat size={36} />
                                    {tr(
                                        "Aucune recette disponible. Lance une nouvelle sélection pour commencer.",
                                    )}
                                </div>
                            )}
                        </>
                    )}
                    {page === "shopping" && (
                        <>
                            {plan&&plan!==basePlan&&<p className="lb-panel mb-4 text-amber-200">Liste recalculée après modification des recettes. Les quantités sont celles requises par les plats ; les conditionnements et prix restent à vérifier.</p>}
                            <div className="lb-page-heading lb-section-hero lb-section-shopping mb-4">
                                <div>
                                    <p className="lb-eyebrow">
                                        {tr("LISTE INTELLIGENTE")}
                                    </p>
                                    <h1 className="text-3xl font-bold">
                                        {tr("Mes courses")}
                                    </h1>
                                    <p className="text-slate-400">
                                        {tr(
                                            "{count} article(s) restant(s) à acheter.",
                                            { count: remaining },
                                        )}
                                    </p>
                                </div>
                                <button
                                    className="lb-secondary"
                                    disabled={!shoppingText}
                                    onClick={() => setShowQr(true)}
                                >
                                    {tr("Liste sur téléphone · QR")}
                                </button>
                            </div>
                            <form
                                className="mb-5 flex gap-2"
                                onSubmit={addItem}
                            >
                                <input
                                    className="input"
                                    placeholder={tr(
                                        "Ex. croquettes, papier toilette…",
                                    )}
                                    value={itemName}
                                    onChange={(e) =>
                                        setItemName(e.target.value)
                                    }
                                />
                                <button
                                    className="lb-primary"
                                    aria-label={tr("Ajouter aux courses")}
                                >
                                    <Plus />
                                </button>
                            </form>
                            <div className="grid gap-4 lg:grid-cols-2">
                                <Panel
                                    title={tr("Mes ajouts")}
                                    subtitle={tr("Maison, chats et envies")}
                                >
                                    <>
                                        {data.shopping.length ? (
                                            data.shopping.map((i) => (
                                                <div
                                                    className="lb-row"
                                                    key={i.id}
                                                >
                                                    <button
                                                        aria-label={`${tr("Cocher")} ${i.name}`}
                                                        className={`lb-check ${i.done ? "lb-checked" : ""}`}
                                                        onClick={() =>
                                                            setData((d) => ({
                                                                ...d,
                                                                shopping:
                                                                    d.shopping.map(
                                                                        (x) =>
                                                                            x.id ===
                                                                            i.id
                                                                                ? {
                                                                                      ...x,
                                                                                      done: !x.done,
                                                                                  }
                                                                                : x,
                                                                    ),
                                                            }))
                                                        }
                                                    >
                                                        {i.done && (
                                                            <Check size={18} />
                                                        )}
                                                    </button>
                                                    <span
                                                        className={`flex-1 ${i.done ? "line-through text-slate-500" : ""}`}
                                                    >
                                                        {i.name}
                                                    </span>
                                                    <button
                                                        className="lb-icon"
                                                        aria-label={`${tr("Supprimer")} ${i.name}`}
                                                        onClick={() =>
                                                            setData((d) => ({
                                                                ...d,
                                                                shopping:
                                                                    d.shopping.filter(
                                                                        (x) =>
                                                                            x.id !==
                                                                            i.id,
                                                                    ),
                                                            }))
                                                        }
                                                    >
                                                        <Trash2 size={18} />
                                                    </button>
                                                </div>
                                            ))
                                        ) : (
                                            <p className="text-slate-400">
                                                {tr(
                                                    "Ajoute ce dont tu as besoin.",
                                                )}
                                            </p>
                                        )}
                                    </>
                                </Panel>
                                {Object.keys(plan?.shopping_list ?? {}).map(
                                    (category) => (
                                        <Panel
                                            key={category}
                                            title={tr(
                                                categoryNames[category] ??
                                                    category,
                                            )}
                                            subtitle={tr(
                                                "Sélection de recettes",
                                            )}
                                        >
                                            {generatedItems
                                                .filter(
                                                    (i) =>
                                                        i.category === category,
                                                )
                                                .map((i) => (
                                                    <div
                                                        key={i.id}
                                                        className="lb-row"
                                                    >
                                                        <button
                                                            aria-label={`${tr("Cocher")} ${i.name}`}
                                                            className={`lb-check ${data.bought.includes(i.id) ? "lb-checked" : ""}`}
                                                            onClick={() =>
                                                                toggleBought(
                                                                    i.id,
                                                                )
                                                            }
                                                        >
                                                            {data.bought.includes(
                                                                i.id,
                                                            ) && (
                                                                <Check
                                                                    size={18}
                                                                />
                                                            )}
                                                        </button>
                                                        <span
                                                            className={`flex-1 ${data.bought.includes(i.id) ? "line-through text-slate-500" : ""}`}
                                                        >
                                                            {i.quantity}{" "}
                                                            {i.unit} · {i.name}
                                                        </span>
                                                    </div>
                                                ))}
                                        </Panel>
                                    ),
                                )}
                            </div>
                            {showQr && (
                                <div className="lb-overlay">
                                    <div
                                        className="lb-panel lb-scroll max-h-[90vh] overflow-y-auto max-w-lg text-center"
                                        data-lb-scroll
                                        {...qrScroll}
                                    >
                                        <button
                                            className="lb-icon ml-auto"
                                            aria-label={tr("Fermer")}
                                            onClick={() => setShowQr(false)}
                                        >
                                            <X />
                                        </button>
                                        <h2 className="mb-4 text-xl font-bold">
                                            {tr("Scanner ma liste")}
                                        </h2>
                                        {shoppingText.length < 1800 ? (
                                            <div className="mx-auto w-fit rounded-xl bg-white p-4">
                                                <QRCode
                                                    value={shoppingText}
                                                    size={240}
                                                />
                                            </div>
                                        ) : (
                                            <p>
                                                {tr(
                                                    "La liste est trop longue pour un QR code unique.",
                                                )}
                                            </p>
                                        )}
                                        <textarea
                                            aria-label={tr("Liste des courses")}
                                            readOnly
                                            className="input mt-4 h-32"
                                            value={shoppingText}
                                        />
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                    {page === "house" && (
                        <>
                            <div className="lb-page-heading lb-section-hero lb-section-house mb-4">
                                <div>
                                    <p className="lb-eyebrow">
                                        {tr("ENTRETIEN & ROUTINES")}
                                    </p>
                                    <h1>{tr("Ma maison")}</h1>
                                    <p>
                                        {tr(
                                            "Un suivi simple de ton appartement et de tes chats.",
                                        )}
                                    </p>
                                </div>
                                <span className="lb-counter-pill">
                                    {tr("{count} à faire · {done} terminées", {
                                        count: pendingTasks.length,
                                        done:
                                            data.tasks.length -
                                            pendingTasks.length,
                                    })}
                                </span>
                            </div>
                            <form
                                className="lb-panel mb-5 flex flex-wrap gap-3"
                                onSubmit={addTask}
                            >
                                <input
                                    className="input flex-1 min-w-48"
                                    placeholder={tr("Nouvelle tâche…")}
                                    value={taskName}
                                    onChange={(e) =>
                                        setTaskName(e.target.value)
                                    }
                                />
                                <select
                                    className="lb-select"
                                    value={taskInterval}
                                    onChange={(e) =>
                                        setTaskInterval(Number(e.target.value))
                                    }
                                >
                                    {[0, 1, 2, 3, 7, 14, 30, 90].map((n) => (
                                        <option key={n} value={n}>
                                            {n
                                                ? tr("Tous les {count} jours", {
                                                      count: n,
                                                  })
                                                : tr("Une seule fois")}
                                        </option>
                                    ))}
                                </select>
                                <button className="lb-primary flex items-center gap-2">
                                    <Plus size={18} /> {tr("Ajouter")}
                                </button>
                            </form>
                            <div className="grid gap-4 lg:grid-cols-2">
                                <Panel
                                    title={tr("À faire")}
                                    subtitle={tr(
                                        "{count} tâche(s) en attente",
                                        { count: pendingTasks.length },
                                    )}
                                >
                                    {pendingTasks.length ? (
                                        pendingTasks.map(taskRow)
                                    ) : (
                                        <p className="text-teal-300">
                                            {tr("Tout est fait !")}
                                        </p>
                                    )}
                                </Panel>
                                <Panel
                                    title={tr("Terminé")}
                                    subtitle={tr(
                                        "L’historique de tes dernières actions",
                                    )}
                                >
                                    {data.tasks
                                        .filter((t) => !due(t, now))
                                        .map(taskRow)}
                                </Panel>
                            </div>
                        </>
                    )}
                    {page === "calendar" && <CalendarPage events={data.events} onChange={events=>setData(d=>({...d,events}))}/>}
                    {page === "energy" && <EnergyPage/>}
                    {page === "weather" && (
                        <WeatherPage
                            weather={weather}
                            city={settings.weatherCity}
                            error={weatherError}
                            retry={retryWeather}
                            onChooseLocation={() => changePage("settings")}
                            key={settings.weatherLocation?.id ?? "none"}
                        />
                    )}
                    {page === "food" && (
                        <FoodPreferencesPage
                            value={food}
                            onChange={setFood}
                            onGenerate={() => changePage("meals")}
                        />
                    )}
                    {page === "settings" && (
                        <>
                            <div className="lb-page-heading lb-section-hero lb-section-settings mb-4">
                                <div>
                                    <p className="lb-eyebrow">
                                        {tr("CONFIGURATION")}
                                    </p>
                                    <h1>{tr("Paramètres")}</h1>
                                    <p>
                                        {tr(
                                            "Personnalise LifeBoard et gère ses mises à jour.",
                                        )}
                                    </p>
                                </div>
                            </div>
                            <SystemSettings
                                settings={settings}
                                onChange={(v: AppSettings) => setSettings(v)}
                            />
                        </>
                    )}
                </div>
            </section>
            {setupOpen && (
                <GenerationSetup
                    preferences={food}
                    onClose={() => setSetupOpen(false)}
                    onConfirm={(slots) => void generate(slots)}
                />
            )}
            {historyDetail && data.history[historyDetail] && (()=> {
                const h=data.history[historyDetail];
                return <div className="lb-overlay"><section className="lb-panel max-h-[90vh] overflow-y-auto w-full max-w-3xl" data-lb-scroll {...recipeScroll}>
                    <div className="flex justify-between"><h2 className="text-2xl font-bold">{h.recipe.meal.title}</h2><button className="lb-icon" onClick={()=>setHistoryDetail(null)}><X/></button></div>
                    <div className="flex gap-2 my-3">{[1,2,3,4,5].map(n=><button key={n} className="lb-secondary" aria-label={`Note ${n}/5`} onClick={()=>setData(d=>({...d,history:{...d.history,[historyDetail]:{...h,rating:n}}}))}>{n<=h.rating?"★":"☆"}</button>)}<button className="lb-secondary" onClick={()=>setData(d=>({...d,history:{...d.history,[historyDetail]:{...h,favorite:!h.favorite}}}))}>{h.favorite?"♥ Favori":"♡ Favori"}</button></div>
                    <button className="lb-primary mb-4" onClick={()=>{setFood(f=>({...f,wishes:[...new Set([...f.wishes,h.recipe.meal.title.slice(0,100)])]}));setHistoryDetail(null);}}>{tr("Ajouter aux envies")}</button>
                    <h3 className="font-bold">Ingrédients</h3>{h.recipe.ingredients.map((i,n)=><p key={n} className="lb-row">{i.quantity} {i.unit} {i.name}</p>)}
                    <h3 className="font-bold mt-4">Préparation</h3>{h.recipe.recipe.map(s=><p key={s.step} className="lb-row">{s.step}. {s.text}</p>)}
                </section></div>;
            })()}
            {cartOpen&& <div className="lb-overlay"><section className="lb-panel flex flex-col w-full max-w-3xl max-h-[92vh] overflow-hidden">
                <div className="flex items-center justify-between mb-4"><div><p className="lb-eyebrow">RÉCAPITULATIF</p><h2 className="text-2xl font-bold">Mes modifications ({changeCount})</h2></div><button className="lb-icon" disabled={revising} onClick={()=>setCartOpen(false)}><X/></button></div>
                <div className="lb-scroll overflow-y-auto min-h-0 flex-1 space-y-3" data-lb-scroll {...recipeScroll}>
                    <p className="text-slate-400">Les recettes et les courses restent inchangées jusqu’à la validation. Tu peux retirer chaque modification.</p>
                    {!drafts.length&&<p className="lb-panel">Aucune modification en attente.</p>}
                    {drafts.map(([id,d])=><div key={id} className="lb-panel space-y-2"><div className="flex items-center justify-between"><h3 className="font-bold">{d.original.meal.title}</h3><button className="lb-secondary" disabled={revising} onClick={()=>updateDraft(id,x=>({...x,portions:x.original.meal.portions,requests:[]}))}>Retirer le plat</button></div>
                        {d.portions!==d.original.meal.portions&&<div className="lb-row flex justify-between"><span>{d.original.meal.portions} → {d.portions} portions</span><button className="lb-secondary" disabled={revising} onClick={()=>updateDraft(id,x=>({...x,portions:x.original.meal.portions}))}>Retirer</button></div>}
                        {d.requests.map((request,i)=><div className="lb-row flex items-center justify-between gap-2" key={i}><span className="break-words min-w-0">IA : {request}</span><button className="lb-secondary" disabled={revising} onClick={()=>updateDraft(id,x=>({...x,requests:x.requests.filter((_,n)=>n!==i)}))}>Retirer</button></div>)}
                    </div>)}
                    {revisionError && <p role="alert" className="text-rose-300">{revisionError}</p>}
                    {revising&&<p className="text-teal-300 animate-pulse">{cartProgress} · aucune modification appliquée pour l’instant…</p>}
                    <details className="lb-panel"><summary className="font-bold cursor-pointer">Historique des validations ({data.revisionReceipts.length})</summary>{data.revisionReceipts.map(r=><div key={r.id} className="border-t border-white/10 py-3 mt-2"><p className="text-sm text-slate-400">{new Date(r.date).toLocaleString(locale)}</p>{r.items.map((item,i)=><div key={i} className="mt-2"><p className="font-bold">{item.title}{item.newTitle!==item.title?" → "+item.newTitle:""}</p><p>{item.from} → {item.to} portions</p>{item.requests.map((s,n)=><p key={n} className="text-sm text-slate-400">{s}</p>)}</div>)}</div>)}</details>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                    <button className="lb-secondary flex-1" disabled={revising} onClick={()=>setCartOpen(false)}>Continuer mes modifications</button>
                    <button className="lb-primary flex-1" disabled={revising||!changeCount||generation?.isGenerating} onClick={()=>void validateCart()}>{revising?"Validation en cours…":`Valider les ${changeCount} modification(s)`}</button>
                </div>
                <p className="text-xs text-slate-400 mt-2">La liste de courses de la sélection sera recalculée une seule fois ; les articles déjà cochés devront être revérifiés.</p>
            </section></div>}
            {detail && plan && !cartOpen && (
                <div className="lb-overlay">
                    <section className="lb-panel flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden">
                        <div className="mb-4 flex items-start justify-between gap-3">
                            <div>
                                <h2 className="text-2xl font-bold">
                                    {detail.meal.title}
                                </h2>
                                <p className="text-slate-400">
                                    {detail.meal.total_time} min ·{" "}
                                    {detail.meal.portions} portions
                                </p>
                            </div>
                            <button
                                className="lb-icon"
                                aria-label={tr("Fermer")}
                                onClick={() => {setDetail(null);setRevision("");setRevisionError("");}}
                            >
                                <X />
                            </button>
                        </div>
                        <div
                            className="lb-scroll grid min-h-0 flex-1 gap-5 overflow-y-auto lg:grid-cols-2"
                            data-lb-scroll
                            {...recipeScroll}
                        >
                            <div>
                                <FoodImage key={mealImage(plan, detail)} plan={plan} meal={detail} canGenerate />
                                <p className="my-4 text-slate-300">
                                    {detail.meal.description}
                                </p>
                                {data.history[recipeKey(plan,detail)]&&<button className="lb-secondary mb-3" onClick={()=>{setHistoryDetail(recipeKey(plan,detail));setDetail(null);setRevision("");}}>{tr("★ Noter / ajouter aux favoris")}</button>}
                                {!data.cooked.includes(mealId(plan,detail)) && <div className="lb-panel mb-4 space-y-3">
                                    <p className="font-bold">{tr("Modifier la recette")}</p>
                                    <div className="flex items-center gap-3"><button className="lb-secondary" disabled={revising||(detailDraft?.portions??detail.meal.portions)<=1} onClick={()=>queuePortions((detailDraft?.portions??detail.meal.portions)-1)}>−</button><span>{detailDraft?.portions??detail.meal.portions} portions {detailDraft?.portions!==undefined&&detailDraft.portions!==detail.meal.portions?" (en attente)":""}</span><button className="lb-secondary" disabled={revising||(detailDraft?.portions??detail.meal.portions)>=24} onClick={()=>queuePortions((detailDraft?.portions??detail.meal.portions)+1)}>+</button></div>
                                    <textarea className="lb-field w-full" placeholder="Ex. remplacer la viande par des légumes…" value={revision} maxLength={500} onChange={e=>setRevision(e.target.value)}/>
                                    <button className="lb-primary" disabled={revising||generation?.isGenerating||!revision.trim()} onClick={queueRevision}>Ajouter la demande IA au récapitulatif</button>
                                    <button className="lb-secondary" onClick={()=>{setRevisionError("");setCartOpen(true);}}>Voir le récapitulatif ({changeCount})</button>
                                    {revisionError && <p role="alert" className="text-rose-300">{revisionError}</p>}
                                    <p className="text-xs text-slate-400">Les modifications seront appliquées ensemble après validation. Les quantités affichées restent celles de la recette actuelle.</p>
                                </div>}
                                <h3 className="mb-2 font-bold text-teal-300">
                                    {tr("Ingrédients")}
                                </h3>
                                {detail.ingredients.map((i, n) => (
                                    <div className="lb-row" key={n}>
                                        {i.quantity} {i.unit} {i.name}
                                        {i.from_pantry && (
                                            <span className="ml-auto text-xs text-slate-400">
                                                {tr("Placard")}
                                            </span>
                                        )}
                                    </div>
                                ))}
                            </div>
                            <div>
                                <h3 className="mb-3 font-bold text-teal-300">
                                    {tr("Préparation")}
                                </h3>
                                {detail.recipe.map((s) => (
                                    <div
                                        className="mb-3 rounded-xl bg-white/5 p-3"
                                        key={s.step}
                                    >
                                        <p className="mb-1 text-sm font-bold text-teal-300">
                                            {tr("Étape")} {s.step}
                                        </p>
                                        {s.text}
                                    </div>
                                ))}
                            </div>
                        </div>
                        <div className="mt-4 flex flex-wrap gap-3">
                            <button
                                className="lb-secondary flex-1"
                                disabled={revising||data.cooked.includes(mealId(plan,detail))}
                                onClick={() => {
                                    setData((d) => ({
                                        ...d,
                                        selected: mealId(plan, detail),
                                    }));
                                    setDetail(null);
                                }}
                            >
                                {tr("Garder pour mon prochain repas")}
                            </button>
                            <button
                                className="lb-primary flex-1"
                                disabled={revising}
                                onClick={() => markCooked(detail)}
                            >
                                {data.cooked.includes(mealId(plan, detail))
                                    ? tr("Remettre dans mes choix")
                                    : tr("Marquer comme cuisiné")}
                            </button>
                        </div>
                    </section>
                </div>
            )}
        </main>
    );
}
