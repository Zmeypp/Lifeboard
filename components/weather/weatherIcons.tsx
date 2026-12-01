import {
    Sun,
    CloudSun,
    Cloud,
    CloudRain,
    CloudSnow,
    CloudLightning,
    CloudFog,
    Moon,
    CloudMoon,
} from "lucide-react";

export function getWeatherIcon(code: number, size = 42, isDay = true) {
    if (code === 0)
        return isDay ? (
            <Sun size={size} className="text-yellow-400" />
        ) : (
            <Moon size={size} className="text-indigo-200" />
        );

    if ([1, 2].includes(code))
        return isDay ? (
            <CloudSun size={size} className="text-yellow-400" />
        ) : (
            <CloudMoon size={size} className="text-indigo-200" />
        );

    if (code === 3) return <Cloud size={size} className="text-slate-300" />;

    if ([45, 48].includes(code))
        return <CloudFog size={size} className="text-slate-400" />;

    if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code))
        return <CloudRain size={size} className="text-blue-400" />;

    if ([71, 73, 75, 77, 85, 86].includes(code))
        return <CloudSnow size={size} className="text-cyan-300" />;

    if ([95, 96, 99].includes(code))
        return <CloudLightning size={size} className="text-yellow-300" />;

    return <Cloud size={size} />;
}

export function weatherLabel(code: number) {
    if (code === 0) return "Ciel dégagé";
    if (code === 1 || code === 2) return "Éclaircies";
    if (code === 3) return "Couvert";
    if ([45, 48].includes(code)) return "Brouillard";
    if ([51, 53, 55, 56, 57].includes(code)) return "Bruine";
    if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return "Pluie";
    if ([71, 73, 75, 77, 85, 86].includes(code)) return "Neige";
    if ([95, 96, 99].includes(code)) return "Orages";
    return "Variable";
}
