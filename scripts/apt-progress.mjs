// APT reports real phase percentages via APT::Status-Fd. A package name can
// include an architecture suffix (e.g. libc6:arm64), so split at the numeric field.
export function parseAptStatus(line) {
    const match = line.match(
        /(?:^|\r)(pmstatus|dlstatus):(.*?):(\d+(?:\.\d+)?):([^\r\n]*)/,
    );
    if (!match) return null;
    return {
        phase: match[1] === "pmstatus" ? "install" : "download",
        percent: Math.min(100, Math.max(0, Number(match[3]))),
        detail: match[4].trim(),
    };
}

export function updateAptProgress(previous, status) {
    // APT's download and dpkg counters measure different work. Do not invent
    // a weighted total or regress to download after installation has started.
    if (previous.phase === "install" && status.phase === "download")
        return previous;
    const field =
        status.phase === "install" ? "installPercent" : "downloadPercent";
    return {
        ...previous,
        phase: status.phase,
        [field]: status.percent,
        ...(status.phase === "install" && previous.downloadPercent !== null
            ? { downloadPercent: 100 }
            : {}),
        detail: status.detail,
    };
}
