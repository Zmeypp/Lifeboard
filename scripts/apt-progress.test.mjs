import { test } from "node:test";
import assert from "node:assert/strict";
import { parseAptStatus, updateAptProgress } from "./apt-progress.mjs";

test("APT status records include decimal percentages and multiarch names", () => {
    assert.deepEqual(
        parseAptStatus("pmstatus:libc6:arm64:42.5:Unpacking libc6"),
        { phase: "install", percent: 42.5, detail: "Unpacking libc6" },
    );
    assert.deepEqual(
        parseAptStatus("dlstatus:1:9.05654:Downloading file 1 of 3"),
        {
            phase: "download",
            percent: 9.05654,
            detail: "Downloading file 1 of 3",
        },
    );
    assert.equal(parseAptStatus("Preparing to unpack ..."), null);
});

test("download and installation retain separate measured percentages", () => {
    const initial = {
        phase: "authorization",
        downloadPercent: null,
        installPercent: null,
        detail: "",
    };
    const downloading = updateAptProgress(
        initial,
        parseAptStatus("dlstatus:1:87.45:Downloading"),
    );
    assert.equal(downloading.downloadPercent, 87.45);
    const installing = updateAptProgress(
        downloading,
        parseAptStatus("pmstatus:libc6:0.5:Preparing"),
    );
    assert.equal(installing.downloadPercent, 100);
    assert.equal(installing.installPercent, 0.5);
    assert.equal(
        updateAptProgress(
            installing,
            parseAptStatus("dlstatus:1:1:Downloading"),
        ),
        installing,
    );
});
