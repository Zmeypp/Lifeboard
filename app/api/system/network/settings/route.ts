import { NextRequest, NextResponse } from "next/server";
import { spawn } from "node:child_process";
import { NETWORK_EDITOR, nativeEditorAvailable } from "@/lib/networkStatus";

export const runtime = "nodejs";
let launching = false;
let lastLaunch = 0;

export async function POST(request: NextRequest) {
    // The kiosk opens localhost. This only opens a fixed native window; the
    // user must make any actual network changes through the OS interface.
    const host = request.headers.get("host") ?? "";
    const origin = request.headers.get("origin");
    if (
        !/^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(host) ||
        origin !== `http://${host}` ||
        request.headers.get("sec-fetch-site") !== "same-origin"
    ) {
        return NextResponse.json(
            {
                message:
                    "Ouvre ce réglage directement depuis l’écran du Raspberry Pi.",
            },
            { status: 403 },
        );
    }
    if (!(await nativeEditorAvailable()))
        return NextResponse.json(
            {
                message:
                    "L’éditeur réseau natif n’est pas disponible dans cette session graphique.",
            },
            { status: 503 },
        );
    if (launching || Date.now() - lastLaunch < 5000)
        return NextResponse.json(
            {
                message:
                    "L’éditeur réseau est déjà ouvert ou en cours d’ouverture.",
            },
            { status: 409 },
        );
    launching = true;
    lastLaunch = Date.now();
    try {
        const child = spawn(NETWORK_EDITOR, [], {
            shell: false,
            stdio: "ignore",
            detached: true,
        });
        child.once("exit", () => {
            launching = false;
        });
        child.once("error", () => {
            launching = false;
        });
        await new Promise<void>((resolve, reject) => {
            child.once("spawn", resolve);
            child.once("error", reject);
        });
        child.unref();
        return NextResponse.json(
            { message: "Éditeur réseau ouvert sur le Raspberry Pi." },
            { status: 202 },
        );
    } catch {
        launching = false;
        return NextResponse.json(
            {
                message:
                    "Impossible d’ouvrir l’éditeur réseau du Raspberry Pi.",
            },
            { status: 500 },
        );
    }
}
