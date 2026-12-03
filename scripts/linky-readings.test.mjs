import test from "node:test";
import assert from "node:assert/strict";
import { decodeLinkyReadings } from "../lib/linkyReadings.ts";

const prm = "00000000000000";
const start = "2026-01-01",
    end = "2026-01-04";
const response = () => ({
    idPrm: prm,
    etapeMetier: "BRUT",
    periode: { dateDebut: start, dateFin: end },
    typeValeur: "GLOBALE",
    modeCalcul: "DIFF.INDEX",
    pas: "P1D",
    grandeur: [
        {
            grandeurMetier: "CONS",
            grandeurPhysique: "EA",
            unite: "Wh",
            points: [
                { v: "7250", d: start },
                { v: "4100", d: "2026-01-02" },
                { v: "10200", d: "2026-01-03" },
            ],
            calendrier: [],
        },
    ],
    contexte: [],
});

test("Enedis V2 daily active energy converts Wh to kWh", () => {
    assert.deepEqual(decodeLinkyReadings(response(), prm, start, end), [
        { date: start, kwh: 7.25 },
        { date: "2026-01-02", kwh: 4.1 },
        { date: "2026-01-03", kwh: 10.2 },
    ]);
});
test("kWh values remain unchanged and end date is exclusive", () => {
    const raw = response();
    raw.grandeur[0].unite = "kWh";
    raw.grandeur[0].points = [
        { v: "4.25", d: start },
        { v: "3", d: end },
    ];
    assert.deepEqual(decodeLinkyReadings(raw, prm, start, end), [
        { date: start, kwh: 4.25 },
    ]);
});
test("reject another meter, unsupported units, and conflicting duplicate readings", () => {
    assert.deepEqual(
        decodeLinkyReadings(response(), "11111111111111", start, end),
        [],
    );
    const raw = response();
    raw.grandeur[0].unite = "W";
    assert.deepEqual(decodeLinkyReadings(raw, prm, start, end), []);
    raw.grandeur[0].unite = "Wh";
    raw.grandeur[0].points.push({ v: "5", d: start });
    assert.deepEqual(decodeLinkyReadings(raw, prm, start, end), []);
});
