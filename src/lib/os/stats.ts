import type {
  Bike,
  BikeStats,
  DocumentRecord,
  DocumentStatus,
  DocumentUrgency,
  Expense,
  ExpenseCategory,
  ExpenseSummary,
  FuelLog,
  MileageSegment,
  MonthlySpendPoint,
  ServiceItem,
  ServiceItemStatus,
  ServiceUrgency,
  ServiceVisit,
} from "./types.ts";

const MS_PER_DAY = 86_400_000;
const SERVICE_DUE_SOON_KM = 500;
const SERVICE_DUE_SOON_DAYS = 15;
const DOC_EXPIRING_SOON_DAYS = 30;

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function getMonthKey(timestampMs: number): { key: string; label: string } {
  const d = new Date(timestampMs);
  const year = d.getFullYear();
  const month = d.getMonth();
  const key = `${year}-${String(month + 1).padStart(2, "0")}`;
  const label = d.toLocaleDateString("en-IN", {
    month: "short",
    year: "2-digit",
  });
  return { key, label };
}

export function computeBikeStats(
  bike: Bike,
  rawLogs: FuelLog[],
  nowMs = Date.now(),
  rawServiceVisits: ServiceVisit[] = [],
  rawExpenses: Expense[] = [],
): BikeStats {
  const logs = rawLogs
    .filter((log) => !log.deletedAt && log.bikeId === bike.id)
    .sort((a, b) => a.odometerKm - b.odometerKm || a.loggedAt - b.loggedAt);

  const fillCount = logs.length;
  const fullFillCount = logs.filter((l) => l.isFullTank).length;

  let maxOdometer = bike.startOdometerKm;
  for (const visit of rawServiceVisits) {
    if (
      !visit.deletedAt &&
      visit.bikeId === bike.id &&
      visit.odometerKm > maxOdometer
    ) {
      maxOdometer = visit.odometerKm;
    }
  }
  for (const exp of rawExpenses) {
    if (
      !exp.deletedAt &&
      exp.bikeId === bike.id &&
      exp.odometerKm &&
      exp.odometerKm > maxOdometer
    ) {
      maxOdometer = exp.odometerKm;
    }
  }

  let totalFuelSpend = 0;
  let totalLitres = 0;

  const nowMonth = getMonthKey(nowMs).key;
  const prevDate = new Date(nowMs);
  prevDate.setMonth(prevDate.getMonth() - 1);
  const prevMonth = getMonthKey(prevDate.getTime()).key;

  let thisMonthFuelSpend = 0;
  let lastMonthFuelSpend = 0;
  const monthMap = new Map<string, MonthlySpendPoint>();

  // Partial fills accumulate into the next full-tank fill unless a missed fill resets the window.
  let anchorFullFill: FuelLog | null = null;
  let pendingLitres = 0;
  const mileageSegments: MileageSegment[] = [];

  for (const log of logs) {
    if (log.odometerKm > maxOdometer) {
      maxOdometer = log.odometerKm;
    }
    totalFuelSpend += log.totalCost;
    totalLitres += log.litres;

    const { key, label } = getMonthKey(log.loggedAt);
    if (key === nowMonth) {
      thisMonthFuelSpend += log.totalCost;
    } else if (key === prevMonth) {
      lastMonthFuelSpend += log.totalCost;
    }

    const bucket = monthMap.get(key) ?? {
      monthKey: key,
      label,
      totalCost: 0,
      litres: 0,
    };
    bucket.totalCost += log.totalCost;
    bucket.litres += log.litres;
    monthMap.set(key, bucket);

    if (log.missedPreviousFill) {
      pendingLitres = 0;
      anchorFullFill = log.isFullTank ? log : null;
      continue;
    }

    if (!anchorFullFill) {
      if (log.isFullTank) {
        anchorFullFill = log;
        pendingLitres = 0;
      }
      continue;
    }

    pendingLitres += log.litres;

    if (log.isFullTank) {
      const distanceKm = log.odometerKm - anchorFullFill.odometerKm;
      if (distanceKm > 0 && pendingLitres > 0) {
        mileageSegments.push({
          logId: log.id,
          loggedAt: log.loggedAt,
          odometerKm: log.odometerKm,
          distanceKm: roundTo(distanceKm, 1),
          litresUsed: roundTo(pendingLitres, 2),
          kml: roundTo(distanceKm / pendingLitres, 2),
        });
      }
      anchorFullFill = log;
      pendingLitres = 0;
    }
  }

  const lastSegment =
    mileageSegments.length > 0
      ? mileageSegments[mileageSegments.length - 1]
      : null;

  const lastMileageKml = lastSegment ? lastSegment.kml : null;

  const sumWeightedKml = (segments: MileageSegment[]): number | null => {
    if (segments.length === 0) return null;
    const dist = segments.reduce((acc, s) => acc + s.distanceKm, 0);
    const fuel = segments.reduce((acc, s) => acc + s.litresUsed, 0);
    return fuel > 0 ? roundTo(dist / fuel, 2) : null;
  };

  const rolling5MileageKml = sumWeightedKml(mileageSegments.slice(-5));
  const lifetimeMileageKml = sumWeightedKml(mileageSegments);

  const kmlValues = mileageSegments.map((s) => s.kml);
  const bestKml = kmlValues.length > 0 ? Math.max(...kmlValues) : null;
  const worstKml = kmlValues.length > 0 ? Math.min(...kmlValues) : null;

  let mileageDeltaPercent: number | null = null;
  if (mileageSegments.length >= 2) {
    const prev = mileageSegments[mileageSegments.length - 2].kml;
    const curr = mileageSegments[mileageSegments.length - 1].kml;
    if (prev > 0) {
      mileageDeltaPercent = roundTo(((curr - prev) / prev) * 100, 1);
    }
  }

  const distanceTrackedKm = roundTo(
    Math.max(0, maxOdometer - bike.startOdometerKm),
    1,
  );

  const avgPricePerLitre =
    totalLitres > 0 ? roundTo(totalFuelSpend / totalLitres, 2) : null;

  const fuelCostPerKm =
    distanceTrackedKm > 0
      ? roundTo(totalFuelSpend / distanceTrackedKm, 2)
      : null;

  const nonFuelSpend = rawExpenses
    .filter((e) => !e.deletedAt && e.bikeId === bike.id && e.source !== "fuel")
    .reduce((sum, e) => sum + e.amount, 0);

  const purchasePrice = bike.purchasePrice ?? 0;
  const ownershipCostPerKm =
    distanceTrackedKm > 0
      ? roundTo(
          (purchasePrice + totalFuelSpend + nonFuelSpend) / distanceTrackedKm,
          2,
        )
      : null;

  const referenceKml = rolling5MileageKml ?? lastMileageKml;
  const estimatedRangeKm =
    bike.specs.tankCapacityL && referenceKml
      ? Math.round(bike.specs.tankCapacityL * referenceKml)
      : null;

  const startMs = bike.purchaseDate
    ? new Date(bike.purchaseDate).getTime()
    : logs.length > 0
      ? logs[0].loggedAt
      : bike.createdAt;
  const elapsedDays = Math.max(1, (nowMs - startMs) / MS_PER_DAY);
  const avgDailyKm =
    distanceTrackedKm > 0 ? roundTo(distanceTrackedKm / elapsedDays, 1) : null;
  const projectedAnnualKm =
    avgDailyKm !== null ? Math.round(avgDailyKm * 365) : null;

  const monthlySpend = Array.from(monthMap.values())
    .sort((a, b) => a.monthKey.localeCompare(b.monthKey))
    .slice(-6)
    .map((m) => ({
      ...m,
      totalCost: roundTo(m.totalCost, 2),
      litres: roundTo(m.litres, 2),
    }));

  return {
    currentOdometerKm: maxOdometer,
    distanceTrackedKm,
    fillCount,
    fullFillCount,
    lastMileageKml,
    rolling5MileageKml,
    lifetimeMileageKml,
    bestKml,
    worstKml,
    mileageDeltaPercent,
    mileageSegments,
    totalFuelSpend: roundTo(totalFuelSpend, 2),
    thisMonthFuelSpend: roundTo(thisMonthFuelSpend, 2),
    lastMonthFuelSpend: roundTo(lastMonthFuelSpend, 2),
    totalLitres: roundTo(totalLitres, 2),
    avgPricePerLitre,
    fuelCostPerKm,
    ownershipCostPerKm,
    estimatedRangeKm,
    avgDailyKm,
    projectedAnnualKm,
    monthlySpend,
  };
}

export function solveFuelFields(input: {
  litres: string;
  pricePerLitre: string;
  totalCost: string;
  edited: "litres" | "pricePerLitre" | "totalCost";
}): { litres: string; pricePerLitre: string; totalCost: string } {
  const l = Number.parseFloat(input.litres);
  const p = Number.parseFloat(input.pricePerLitre);
  const t = Number.parseFloat(input.totalCost);

  const hasL = Number.isFinite(l) && l > 0;
  const hasP = Number.isFinite(p) && p > 0;
  const hasT = Number.isFinite(t) && t > 0;

  if (input.edited === "litres" || input.edited === "pricePerLitre") {
    if (hasL && hasP) {
      return { ...input, totalCost: String(roundTo(l * p, 2)) };
    }
    if (input.edited === "litres" && hasL && hasT) {
      return { ...input, pricePerLitre: String(roundTo(t / l, 2)) };
    }
    if (input.edited === "pricePerLitre" && hasP && hasT) {
      return { ...input, litres: String(roundTo(t / p, 2)) };
    }
  }

  if (input.edited === "totalCost" && hasT) {
    if (hasP) {
      return { ...input, litres: String(roundTo(t / p, 2)) };
    }
    if (hasL) {
      return { ...input, pricePerLitre: String(roundTo(t / l, 2)) };
    }
  }

  return {
    litres: input.litres,
    pricePerLitre: input.pricePerLitre,
    totalCost: input.totalCost,
  };
}

export function validateFuelInput(params: {
  odometerKm: number;
  previousOdometerKm: number;
  litres: number;
  tankCapacityL?: number;
  lastFullOdometerKm?: number;
  isFullTank?: boolean;
}): string[] {
  const warnings: string[] = [];

  if (
    Number.isFinite(params.odometerKm) &&
    params.odometerKm < params.previousOdometerKm
  ) {
    warnings.push(
      `Odometer (${params.odometerKm} km) is lower than current reading (${params.previousOdometerKm} km). Check digits or log as past fill-up.`,
    );
  }

  if (
    params.tankCapacityL &&
    Number.isFinite(params.litres) &&
    params.litres > params.tankCapacityL * 1.15
  ) {
    warnings.push(
      `${params.litres} L exceeds configured tank capacity (${params.tankCapacityL} L).`,
    );
  }

  const distance = params.odometerKm - params.previousOdometerKm;
  if (distance > 1200) {
    warnings.push(
      `Large ${distance} km gap since last entry. Toggle "Missed previous fill-up" if you skipped logging a tank.`,
    );
  }

  if (
    params.isFullTank &&
    params.lastFullOdometerKm !== undefined &&
    Number.isFinite(params.odometerKm) &&
    Number.isFinite(params.litres) &&
    params.litres > 0
  ) {
    const segmentDistance = params.odometerKm - params.lastFullOdometerKm;
    if (segmentDistance > 0) {
      const impliedKml = segmentDistance / params.litres;
      if (impliedKml < 5 || impliedKml > 120) {
        warnings.push(
          `Implied mileage (${roundTo(impliedKml, 1)} km/L) looks unusual. Verify odometer and litres, or mark missed previous fill.`,
        );
      }
    }
  }

  return warnings;
}

export function computeServiceStatus(
  item: ServiceItem,
  currentOdometerKm: number,
  nowMs = Date.now(),
): ServiceItemStatus {
  const baseOdo = item.lastDoneOdometerKm ?? 0;
  const remainingKm =
    item.intervalKm && item.intervalKm > 0
      ? roundTo(baseOdo + item.intervalKm - currentOdometerKm, 1)
      : null;

  let remainingDays: number | null = null;
  if (item.intervalDays && item.intervalDays > 0 && item.lastDoneDate) {
    const lastMs = new Date(item.lastDoneDate).getTime();
    if (!Number.isNaN(lastMs)) {
      const dueMs = lastMs + item.intervalDays * MS_PER_DAY;
      remainingDays = Math.ceil((dueMs - nowMs) / MS_PER_DAY);
    }
  }

  let status: ServiceUrgency = "ok";
  if (
    (remainingKm !== null && remainingKm <= 0) ||
    (remainingDays !== null && remainingDays <= 0)
  ) {
    status = "overdue";
  } else if (
    (remainingKm !== null && remainingKm <= SERVICE_DUE_SOON_KM) ||
    (remainingDays !== null && remainingDays <= SERVICE_DUE_SOON_DAYS)
  ) {
    status = "due_soon";
  }

  return { item, remainingKm, remainingDays, status };
}

export function computeDocumentStatus(
  doc: DocumentRecord,
  nowMs = Date.now(),
): DocumentStatus {
  if (!doc.expiryDate) {
    return { doc, daysLeft: null, status: "no_expiry" };
  }
  const targetMs = new Date(doc.expiryDate).getTime();
  if (Number.isNaN(targetMs)) {
    return { doc, daysLeft: null, status: "no_expiry" };
  }
  const daysLeft = Math.ceil((targetMs - nowMs) / MS_PER_DAY);
  let status: DocumentUrgency = "valid";
  if (daysLeft < 0) {
    status = "expired";
  } else if (daysLeft <= DOC_EXPIRING_SOON_DAYS) {
    status = "expiring_soon";
  }
  return { doc, daysLeft, status };
}

export function computeExpenseSummary(
  expenses: Expense[],
  bike: Bike,
  distanceTrackedKm: number,
  nowMs = Date.now(),
): ExpenseSummary {
  const byCategory: Record<ExpenseCategory, number> = {
    fuel: 0,
    service: 0,
    accessories: 0,
    insurance: 0,
    challan: 0,
    parking: 0,
    wash: 0,
    puncture: 0,
    toll: 0,
    other: 0,
  };

  const now = new Date(nowMs);
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();

  let totalSpend = 0;
  let thisMonthSpend = 0;
  let thisYearSpend = 0;

  for (const exp of expenses) {
    if (exp.deletedAt || exp.bikeId !== bike.id) continue;
    totalSpend += exp.amount;
    byCategory[exp.category] = roundTo(
      (byCategory[exp.category] || 0) + exp.amount,
      2,
    );
    const d = new Date(exp.spentAt);
    if (d.getFullYear() === currentYear) {
      thisYearSpend += exp.amount;
      if (d.getMonth() === currentMonth) {
        thisMonthSpend += exp.amount;
      }
    }
  }

  const purchasePrice = bike.purchasePrice ?? 0;
  const runningCostPerKm =
    distanceTrackedKm > 0 ? roundTo(totalSpend / distanceTrackedKm, 2) : null;
  const ownershipCostPerKm =
    distanceTrackedKm > 0
      ? roundTo((purchasePrice + totalSpend) / distanceTrackedKm, 2)
      : null;

  return {
    totalSpend: roundTo(totalSpend, 2),
    thisMonthSpend: roundTo(thisMonthSpend, 2),
    thisYearSpend: roundTo(thisYearSpend, 2),
    runningCostPerKm,
    ownershipCostPerKm,
    byCategory,
  };
}

export function buildDefaultServiceTemplates(
  bike: Bike,
  firstFreeServiceNote?: string,
): Array<{
  name: string;
  intervalKm?: number;
  intervalDays?: number;
  lastDoneOdometerKm: number;
  lastDoneDate: string;
}> {
  const startDate =
    bike.purchaseDate || new Date(bike.createdAt).toISOString().split("T")[0];
  const baseOdo = bike.startOdometerKm || 0;

  let firstKm = 750;
  let firstDays = 45;
  if (firstFreeServiceNote) {
    const kmMatch = firstFreeServiceNote.match(/(\d{3,4})\s*km/i);
    const dayMatch = firstFreeServiceNote.match(/(\d{1,3})\s*day/i);
    if (kmMatch) firstKm = Number.parseInt(kmMatch[1], 10);
    if (dayMatch) firstDays = Number.parseInt(dayMatch[1], 10);
  }

  const items: Array<{
    name: string;
    intervalKm?: number;
    intervalDays?: number;
    lastDoneOdometerKm: number;
    lastDoneDate: string;
  }> = [
    {
      name: "First Free Service",
      intervalKm: firstKm,
      intervalDays: firstDays,
      lastDoneOdometerKm: baseOdo,
      lastDoneDate: startDate,
    },
    {
      name: "Engine Oil & Filter",
      intervalKm: 5000,
      intervalDays: 180,
      lastDoneOdometerKm: baseOdo,
      lastDoneDate: startDate,
    },
    {
      name: "Air Filter Check / Clean",
      intervalKm: 5000,
      intervalDays: 180,
      lastDoneOdometerKm: baseOdo,
      lastDoneDate: startDate,
    },
    {
      name: "Brake Pads & Fluid",
      intervalKm: 10000,
      intervalDays: 365,
      lastDoneOdometerKm: baseOdo,
      lastDoneDate: startDate,
    },
  ];

  if (bike.specs.driveType === "chain" || !bike.specs.driveType) {
    items.splice(1, 0, {
      name: "Chain Clean & Lube",
      intervalKm: 500,
      intervalDays: 30,
      lastDoneOdometerKm: baseOdo,
      lastDoneDate: startDate,
    });
  }

  return items;
}
