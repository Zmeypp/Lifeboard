import test from "node:test";
import assert from "node:assert/strict";
import {
    billingCycle,
    energyCycleStats,
    parisDate,
    validCycleDay,
} from "../lib/energyCycle.ts";
test("23rd billing cycle crosses the calendar month", () => {
    assert.deepEqual(billingCycle("2026-12-04", 23), {
        start: "2026-11-23",
        end: "2026-12-23",
        lastDay: "2026-12-22",
        days: 30,
        remaining: 19,
        elapsed: 11,
    });
    assert.equal(billingCycle("2026-12-23", 23).start, "2026-12-23");
    assert.equal(billingCycle("2027-01-01", 23).start, "2026-12-23");
});
test("31st is clamped in February and restored in March", () => {
    assert.equal(billingCycle("2028-02-29", 31).start, "2028-02-29");
    assert.equal(billingCycle("2028-02-29", 31).end, "2028-03-31");
    assert.equal(billingCycle("2027-02-28", 31).start, "2027-02-28");
    assert.equal(validCycleDay(32), false);
    assert.equal(validCycleDay(23), true);
});
test("projection ignores missing days and includes subscription once", () => {
    const readings = [
        { date: "2026-11-22", kwh: 100 },
        { date: "2026-11-23", kwh: 6 },
        { date: "2026-12-01", kwh: 8 },
        { date: "2026-12-04", kwh: 99 },
    ];
    const result = energyCycleStats("2026-12-04", 23, readings, 0.2, 15, 60);
    assert.equal(result.observed, 2);
    assert.equal(result.kwh, 14);
    assert.equal(result.cost, 17.8);
    assert.equal(result.projectedKwh, 210);
    assert.equal(result.projectedCost, 57);
    assert.equal(
        energyCycleStats("2026-12-23", 23, readings, 0.2, 15, 60).projectedCost,
        null,
    );
});
test("Paris date follows local midnight during summer time", () => {
    assert.equal(parisDate(new Date("2026-07-22T22:30:00Z")), "2026-07-23");
});
