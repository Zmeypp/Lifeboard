import type { Metadata } from "next";
import "./globals.css";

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
            <body className="min-h-full flex flex-col">{children}</body>
        </html>
    );
}
