import { NextResponse } from "next/server";
import fs from "fs/promises";
import os from "os";
import path from "path";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type RebootStatus = {
    status: "idle" | "running" | "rebooting" | "error";
    progress: number;
    message: string;
    error: string | null;
    updatedAt?: string;
    bootId?: string | null;
    mode?: "update" | "restart" | "shutdown";
};

const statusFile = path.join(os.homedir(), "lifeboard-update-status.json");

export async function GET() {
    try {
        const content = await fs.readFile(statusFile, "utf-8");

        const status = JSON.parse(content) as RebootStatus;
        const bootId = await fs
            .readFile("/proc/sys/kernel/random/boot_id", "utf8")
            .then((s) => s.trim())
            .catch(() => null);
        const previousBoot =
            status.bootId && bootId
                ? status.bootId !== bootId
                : status.updatedAt &&
                  Date.parse(status.updatedAt) <
                      Date.now() - os.uptime() * 1000 - 2000;
        if (
            previousBoot &&
            (status.status === "running" || status.status === "rebooting")
        ) {
            return NextResponse.json(
                {
                    status: "idle",
                    progress: 0,
                    message: "Le Raspberry Pi a redémarré.",
                    error: null,
                },
                { headers: { "Cache-Control": "no-store" } },
            );
        }

        return NextResponse.json(status, {
            headers: {
                "Cache-Control": "no-store, no-cache, must-revalidate",
            },
        });
    } catch {
        return NextResponse.json(
            {
                status: "idle",
                progress: 0,
                message: "Aucune mise à jour en cours.",
                error: null,
            } satisfies RebootStatus,
            {
                headers: {
                    "Cache-Control": "no-store, no-cache, must-revalidate",
                },
            },
        );
    }
}
