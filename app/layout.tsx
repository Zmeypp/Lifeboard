import type { Metadata } from "next";
import "./globals.css";
import LanguageProvider from "@/components/i18n/LanguageProvider";

export const metadata: Metadata = {
    title: "LifeBoard — Maison & cuisine",
    description: "Ton quotidien à la maison, en un coup d’œil.",
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html
            lang="fr"
            className="h-full antialiased"
        >
            <body className="min-h-full flex flex-col"><LanguageProvider>{children}</LanguageProvider></body>
        </html>
    );
}
