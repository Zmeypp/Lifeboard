"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { isLanguage, locales, type Language } from "@/lib/language";
import { translate, type TranslationParams } from "@/lib/translations";

const KEY = "lifeboard_language";
type LanguageContext = {language: Language; locale: string; setLanguage: (language: Language) => void; tr: (message: string, params?: TranslationParams) => string};
const Context = createContext<LanguageContext>({language:"fr", locale:"fr-FR", setLanguage: () => {}, tr: (message, params) => translate("fr", message, params)});

export function useI18n() {
    return useContext(Context);
}

export default function LanguageProvider({children}: {children: ReactNode}) {
    const [language, updateLanguage] = useState<Language>("fr");
    useEffect(() => {
        try {
            const saved = localStorage.getItem(KEY);
            if (isLanguage(saved)) updateLanguage(saved);
        } catch { /* use the default language if browser storage is unavailable */ }
    }, []);
    const setLanguage = useCallback((next: Language) => {
        updateLanguage(next);
        try { localStorage.setItem(KEY, next); } catch { /* still update the current session */ }
    }, []);
    useEffect(() => {
        document.documentElement.lang = language;
        document.title = translate(language, "LifeBoard — Maison & cuisine");
    }, [language]);
    const tr = useCallback((message: string, params?: TranslationParams) => translate(language, message, params), [language]);
    const value = useMemo(() => ({language, locale: locales[language], setLanguage, tr}), [language, setLanguage, tr]);
    return <Context.Provider value={value}>{children}</Context.Provider>;
}
