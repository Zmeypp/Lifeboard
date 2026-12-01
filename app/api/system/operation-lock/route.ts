import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
export const dynamic = "force-dynamic";
export async function GET() {
    const headers = { "Cache-Control": "no-store" };
    try {
        const bootId = (
            await readFile("/proc/sys/kernel/random/boot_id", "utf8").catch(
                () => "unknown",
            )
        ).trim();
        const raw = await readFile(
            join(homedir(), `lifeboard-system-${bootId}.lock`),
            "utf8",
        );
        let kind = "unknown";
        try {
            const data = JSON.parse(raw);
            if (["os", "network", "lifeboard"].includes(data.kind))
                kind = data.kind;
        } catch {}
        return NextResponse.json({ busy: true, kind }, { headers });
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT")
            return NextResponse.json({ busy: false, kind: null }, { headers });
        return NextResponse.json(
            { busy: true, kind: "unknown" },
            { status: 503, headers },
        );
    }
}
