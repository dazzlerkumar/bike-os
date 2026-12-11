import assert from "node:assert/strict";
import test from "node:test";
import {
  computeBikeStats,
  solveFuelFields,
  validateFuelInput,
} from "./stats.ts";
import type { Bike, FuelLog } from "./types.ts";

const baseBike: Bike = {
  id: "bike-1",
  userId: "user-1",
  nickname: "Hunter",
  make: "Royal Enfield",
  model: "Hunter 350",
  purchasePrice: 185000,
  purchaseDate: "2026-10-01",
  startOdometerKm: 10,
  status: "active",
  identityIds: {},
  specs: { tankCapacityL: 13 },
  createdAt: Date.UTC(2026, 9, 1),
  updatedAt: Date.UTC(2026, 9, 1),
};

function makeLog(overrides: Partial<FuelLog> & { id: string }): FuelLog {
  return {
    bikeId: "bike-1",
    userId: "user-1",
    loggedAt: Date.UTC(2026, 10, 1),
    odometerKm: 100,
    litres: 5,
    pricePerLitre: 105,
    totalCost: 525,
    isFullTank: true,
    missedPreviousFill: false,
    fuelGrade: "regular",
    createdAt: Date.UTC(2026, 10, 1),
    updatedAt: Date.UTC(2026, 10, 1),
    ...overrides,
  };
}

test("computeBikeStats handles partial fills accumulated into next full fill", () => {
  const logs: FuelLog[] = [
    makeLog({
      id: "f1",
      loggedAt: Date.UTC(2026, 10, 2),
      odometerKm: 100,
      litres: 8,
      totalCost: 840,
      isFullTank: true,
    }),
    makeLog({
      id: "f2",
      loggedAt: Date.UTC(2026, 10, 10),
      odometerKm: 280,
      litres: 3,
      totalCost: 315,
      isFullTank: false,
    }),
    makeLog({
      id: "f3",
      loggedAt: Date.UTC(2026, 10, 20),
      odometerKm: 460,
      litres: 6,
      totalCost: 630,
      isFullTank: true,
    }),
  ];

  const stats = computeBikeStats(baseBike, logs, Date.UTC(2026, 10, 21));

  // Distance 460 - 100 = 360 km, fuel added after f1 = 3 + 6 = 9 L -> 40 km/L
  assert.equal(stats.currentOdometerKm, 460);
  assert.equal(stats.distanceTrackedKm, 450);
  assert.equal(stats.mileageSegments.length, 1);
  assert.equal(stats.lastMileageKml, 40);
  assert.equal(stats.rolling5MileageKml, 40);
  assert.equal(stats.lifetimeMileageKml, 40);
  assert.equal(stats.totalFuelSpend, 1785);
  assert.equal(stats.thisMonthFuelSpend, 1785);
  assert.equal(stats.estimatedRangeKm, 520);
  assert.equal(stats.fuelCostPerKm, 3.97);
});

test("computeBikeStats resets accumulation on missedPreviousFill", () => {
  const logs: FuelLog[] = [
    makeLog({ id: "f1", odometerKm: 100, litres: 8, isFullTank: true }),
    makeLog({ id: "f2", odometerKm: 220, litres: 3, isFullTank: false }),
    makeLog({
      id: "f3",
      odometerKm: 700,
      litres: 10,
      isFullTank: true,
      missedPreviousFill: true,
    }),
    makeLog({ id: "f4", odometerKm: 1050, litres: 10, isFullTank: true }),
  ];

  const stats = computeBikeStats(baseBike, logs, Date.UTC(2026, 10, 25));

  // f2->f3 segment skipped because missedPreviousFill is true; only f3->f4 (350/10 = 35) counts
  assert.equal(stats.mileageSegments.length, 1);
  assert.equal(stats.lastMileageKml, 35);
});

test("computeBikeStats excludes soft-deleted logs", () => {
  const logs: FuelLog[] = [
    makeLog({ id: "f1", odometerKm: 100, litres: 5, totalCost: 500 }),
    makeLog({
      id: "f2",
      odometerKm: 300,
      litres: 5,
      totalCost: 500,
      deletedAt: Date.UTC(2026, 10, 5),
    }),
  ];

  const stats = computeBikeStats(baseBike, logs, Date.UTC(2026, 10, 6));
  assert.equal(stats.fillCount, 1);
  assert.equal(stats.currentOdometerKm, 100);
  assert.equal(stats.totalFuelSpend, 500);
});

test("solveFuelFields computes third field from two inputs", () => {
  const res1 = solveFuelFields({
    litres: "5",
    pricePerLitre: "104",
    totalCost: "",
    edited: "litres",
  });
  assert.equal(res1.totalCost, "520");

  const res2 = solveFuelFields({
    litres: "",
    pricePerLitre: "100",
    totalCost: "550",
    edited: "totalCost",
  });
  assert.equal(res2.litres, "5.5");
});

test("validateFuelInput emits non-blocking warnings for anomalies", () => {
  const warnings = validateFuelInput({
    odometerKm: 90,
    previousOdometerKm: 120,
    litres: 16,
    tankCapacityL: 13,
  });
  assert.equal(warnings.length, 2);
});
