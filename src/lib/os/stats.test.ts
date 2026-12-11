import assert from "node:assert/strict";
import test from "node:test";
import {
  buildDefaultServiceTemplates,
  computeBikeStats,
  computeDocumentStatus,
  computeExpenseSummary,
  computeServiceStatus,
  solveFuelFields,
  validateFuelInput,
} from "./stats.ts";
import type {
  Bike,
  DocumentRecord,
  Expense,
  FuelLog,
  ServiceItem,
} from "./types.ts";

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
  specs: { tankCapacityL: 13, driveType: "chain" },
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

test("validateFuelInput warns on anomalies and extreme mileage deviation", () => {
  const warnings1 = validateFuelInput({
    odometerKm: 90,
    previousOdometerKm: 120,
    litres: 16,
    tankCapacityL: 13,
  });
  assert.equal(warnings1.length, 2);

  const warnings2 = validateFuelInput({
    odometerKm: 800,
    previousOdometerKm: 100,
    lastFullOdometerKm: 100,
    litres: 5,
    isFullTank: true,
    tankCapacityL: 13,
  });
  assert.equal(warnings2.length, 1);
  assert.match(warnings2[0], /140 km\/L/);
});

test("computeServiceStatus classifies ok, due_soon, and overdue", () => {
  const item: ServiceItem = {
    id: "s1",
    bikeId: "bike-1",
    userId: "user-1",
    name: "Chain Clean",
    intervalKm: 500,
    intervalDays: 30,
    lastDoneOdometerKm: 100,
    lastDoneDate: "2026-10-01",
    createdAt: 1,
    updatedAt: 1,
  };

  const nowOk = Date.UTC(2026, 9, 5);
  assert.equal(computeServiceStatus(item, 200, nowOk).status, "due_soon");

  const farItem: ServiceItem = { ...item, intervalKm: 5000, intervalDays: 180 };
  assert.equal(computeServiceStatus(farItem, 200, nowOk).status, "ok");
  assert.equal(computeServiceStatus(item, 650, nowOk).status, "overdue");
});

test("computeDocumentStatus classifies valid, expiring_soon, and expired", () => {
  const doc: DocumentRecord = {
    id: "d1",
    bikeId: "bike-1",
    userId: "user-1",
    docType: "puc",
    title: "PUC Certificate",
    expiryDate: "2026-11-20",
    createdAt: 1,
    updatedAt: 1,
  };

  assert.equal(
    computeDocumentStatus(doc, Date.UTC(2026, 9, 1)).status,
    "valid",
  );
  assert.equal(
    computeDocumentStatus(doc, Date.UTC(2026, 10, 5)).status,
    "expiring_soon",
  );
  assert.equal(
    computeDocumentStatus(doc, Date.UTC(2026, 10, 25)).status,
    "expired",
  );
});

test("computeExpenseSummary totals categories and ownership cost per km", () => {
  const expenses: Expense[] = [
    {
      id: "e1",
      bikeId: "bike-1",
      userId: "user-1",
      spentAt: Date.UTC(2026, 10, 5),
      category: "fuel",
      amount: 1000,
      source: "fuel",
      createdAt: 1,
      updatedAt: 1,
    },
    {
      id: "e2",
      bikeId: "bike-1",
      userId: "user-1",
      spentAt: Date.UTC(2026, 10, 10),
      category: "wash",
      amount: 200,
      source: "manual",
      createdAt: 1,
      updatedAt: 1,
    },
  ];

  const summary = computeExpenseSummary(
    expenses,
    baseBike,
    600,
    Date.UTC(2026, 10, 20),
  );
  assert.equal(summary.totalSpend, 1200);
  assert.equal(summary.thisMonthSpend, 1200);
  assert.equal(summary.byCategory.wash, 200);
  assert.equal(summary.runningCostPerKm, 2);
});

test("buildDefaultServiceTemplates parses PDI first free service note", () => {
  const templates = buildDefaultServiceTemplates(baseBike, "1000 km / 60 days");
  assert.equal(templates[0].intervalKm, 1000);
  assert.equal(templates[0].intervalDays, 60);
  assert.ok(templates.some((t) => t.name === "Chain Clean & Lube"));
});
