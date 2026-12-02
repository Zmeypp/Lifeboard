import { NextRequest, NextResponse } from "next/server";
import { spawn } from "child_process";
import path from "path";
import fs from "fs";
import os from "node:os";

let isUpdating = false;

export async function POST(request: NextRequest) {
    let mode: "update" | "restart" | "shutdown" = "update";
    // Older versions sent an empty POST; retain that update behavior.
    const raw = await request.text();
    if (raw) {
        try {
            const body = JSON.parse(raw);
            if (body?.mode !== "update" && body?.mode !== "restart" && body?.mode !== "shutdown")
                throw Error();
            mode = body.mode;
        } catch {
            return NextResponse.json(
                { message: "Action système invalide." },
                { status: 400 },
            );
        }
    }
    if (process.platform !== "linux") {
        return NextResponse.json(
            {
                ok: false,
                message:
                    "La mise à jour et le redémarrage sont uniquement disponibles sur le Raspberry Pi.",
            },
            {
                status: 400,
            },
        );
    }

    if (isUpdating) {
        return NextResponse.json(
            {
                ok: false,
                message: "Une mise à jour est déjà en cours.",
            },
            {
                status: 409,
            },
        );
    }

    /*
     * Évite qu'un autre site puisse déclencher facilement
     * la route depuis le navigateur.
     */
    const origin = request.headers.get("origin");
    const host = request.headers.get("host");

    if (mode === "shutdown" && (
        !/^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(host ?? "") ||
        origin !== `http://${host}` ||
        request.headers.get("sec-fetch-site") !== "same-origin"
    )) {
        return NextResponse.json(
            { message: "L’arrêt est disponible depuis l’écran local du Raspberry Pi." },
            { status: 403 },
        );
    }

    if (origin && host) {
        try {
            const originHost = new URL(origin).host;

            if (originHost !== host) {
                return NextResponse.json(
                    {
                        ok: false,
                        message: "Requête non autorisée.",
                    },
                    {
                        status: 403,
                    },
                );
            }
        } catch {
            return NextResponse.json(
                {
                    ok: false,
                    message: "Origine de la requête invalide.",
                },
                {
                    status: 403,
                },
            );
        }
    }

    const projectDirectory =
        process.env.LIFEBOARD_DIR ?? "/home/lifeboard/Desktop/Lifeboard";

    const scriptPath = path.join(
        projectDirectory,
        "scripts",
        "update_and_reboot.sh",
    );

    if (!fs.existsSync(scriptPath)) {
        return NextResponse.json(
            {
                ok: false,
                message: "Le script de mise à jour est introuvable.",
            },
            {
                status: 500,
            },
        );
    }

    let bootId = "unknown";
    try {
        bootId = fs
            .readFileSync("/proc/sys/kernel/random/boot_id", "utf8")
            .trim();
    } catch {}
    const lock = path.join(os.homedir(), `lifeboard-system-${bootId}.lock`);
    try {
        fs.writeFileSync(
            lock,
            JSON.stringify({ pid: process.pid, kind: "lifeboard" }),
            {
                flag: "wx",
                mode: 0o600,
            },
        );
    } catch {
        return NextResponse.json(
            {
                message:
                    "Une opération réseau ou système est déjà en cours. Attends sa fin avant de redémarrer.",
            },
            { status: 409 },
        );
    }
    let released = false;
    const release = () => {
        if (released) return;
        released = true;
        try {
            fs.unlinkSync(lock);
        } catch {}
    };
    isUpdating = true;

    try {
        const updateProcess = spawn(
            "/bin/bash",
            [scriptPath, projectDirectory, mode],
            {
                cwd: projectDirectory,
                detached: true,
                stdio: "ignore",
                env: {
                    ...process.env,
                    HOME: process.env.HOME,
                },
            },
        );

        updateProcess.once("error", (error) => {
            isUpdating = false;
            release();

            console.error("[lifeboard-update-spawn-error]", error);
        });

        updateProcess.once("exit", (code, signal) => {
            if (code !== 0) {
                console.error("[lifeboard-update-exit-error]", {
                    code,
                    signal,
                });
            }

            isUpdating = false;
            // A successful reboot request keeps the lock until the next boot.
            // Otherwise a late OS update could begin during shutdown.
            if (code !== 0) release();
        });

        updateProcess.unref();

        /*
         * Le script continue même lorsque Next.js
         * est arrêté pendant le redémarrage.
         */

        return NextResponse.json(
            {
                ok: true,
                message:
                    mode === "shutdown"
                        ? "Arrêt du Raspberry Pi demandé."
                        : mode === "restart"
                        ? "Redémarrage du Raspberry Pi demandé."
                        : "Mise à jour lancée. Le Raspberry Pi redémarrera après la compilation.",
                mode,
            },
            {
                status: 202,
            },
        );
    } catch (error) {
        isUpdating = false;
        release();

        console.error("[lifeboard-update-start-error]", error);

        return NextResponse.json(
            {
                ok: false,
                message: "Impossible de lancer la mise à jour.",
            },
            {
                status: 500,
            },
        );
    }
}
