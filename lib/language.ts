export type Language = "fr" | "en" | "pt-BR";
export const locales: Record<Language, string> = {fr: "fr-FR", en: "en-GB", "pt-BR": "pt-BR"};
export function isLanguage(value: unknown): value is Language {
    return value === "fr" || value === "en" || value === "pt-BR";
}
