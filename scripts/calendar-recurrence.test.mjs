import test from "node:test";
import assert from "node:assert/strict";
import {
    occurs,
    nextOccurrences,
    validDate,
    validInterval,
} from "../lib/calendarRecurrence.ts";
const e = (date, repeat, interval = 1, until) => ({
    id: "test",
    title: "Test",
    time: "09:00",
    date,
    repeat,
    interval,
    until,
});
test("custom interval in days, weeks, months and years", () => {
    assert.equal(occurs(e("2026-12-01", "daily", 3), "2026-12-07"), true);
    assert.equal(occurs(e("2026-12-01", "weekly", 2), "2026-12-08"), false);
    assert.equal(occurs(e("2026-12-01", "weekly", 2), "2026-12-15"), true);
    assert.equal(occurs(e("2026-12-01", "monthly", 4), "2027-04-01"), true);
    assert.equal(occurs(e("2026-12-01", "yearly", 2), "2027-12-01"), false);
    assert.equal(occurs(e("2026-12-01", "yearly", 2), "2028-12-01"), true);
});
test("short months and leap years retain original anchor", () => {
    assert.deepEqual(
        nextOccurrences(e("2027-01-31", "monthly"), "2027-01-31", 4),
        ["2027-01-31", "2027-02-28", "2027-03-31", "2027-04-30"],
    );
    assert.deepEqual(
        nextOccurrences(e("2024-02-29", "yearly"), "2027-01-01", 2),
        ["2027-02-28", "2028-02-29"],
    );
});
test("inclusive end, no occurrence before start, legacy repeat interval defaults to one", () => {
    assert.deepEqual(
        nextOccurrences(
            e("2026-12-01", "daily", 2, "2026-12-05"),
            "2026-12-01",
            50,
        ),
        ["2026-12-01", "2026-12-03", "2026-12-05"],
    );
    assert.equal(occurs(e("2026-12-01", "yearly"), "2025-12-01"), false);
    const legacy = e("2026-12-01", "weekly");
    delete legacy.interval;
    assert.equal(occurs(legacy, "2026-12-08"), true);
    assert.deepEqual(
        nextOccurrences(e("2031-12-01", "none"), "2026-12-07", 50),
        ["2031-12-01"],
    );
    assert.equal(validDate("2026-02-30"), false);
    assert.equal(validInterval(0), false);
});
