import { computeBikeStats } from "./stats";
import {
  ensureGuestProfile,
  listBikes,
  listDocuments,
  listExpenses,
  listFuelLogs,
  listPdiSnapshots,
  listServiceItems,
  listServiceVisits,
  listWishlistItems,
  saveBike,
  saveDocument,
  saveExpense,
  saveFuelLog,
  savePdiSnapshot,
  saveServiceItem,
  saveServiceVisit,
  saveWishlistItem,
  updateUserProfile,
} from "./storage";
import type { Bike, Expense, FuelLog, GarageExportBundle } from "./types";

export async function buildGarageExportBundle(): Promise<GarageExportBundle> {
  const [
    profile,
    bikes,
    fuelLogs,
    pdiSnapshots,
    serviceItems,
    serviceVisits,
    expenses,
    documents,
    wishlistItems,
  ] = await Promise.all([
    ensureGuestProfile(),
    listBikes(true),
    listFuelLogs(),
    listPdiSnapshots(),
    listServiceItems(),
    listServiceVisits(),
    listExpenses(),
    listDocuments(),
    listWishlistItems(),
  ]);

  return {
    version: 2,
    exportedAt: Date.now(),
    profile,
    bikes,
    fuelLogs,
    pdiSnapshots,
    serviceItems,
    serviceVisits,
    expenses,
    documents,
    wishlistItems,
  };
}

function escapeCsv(val: string | number | boolean | undefined): string {
  const str = val === undefined ? "" : String(val);
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildFuelCsv(bike: Bike, logs: FuelLog[]): string {
  const stats = computeBikeStats(bike, logs);
  const kmlByLogId = new Map(
    stats.mileageSegments.map((seg) => [seg.logId, seg]),
  );

  const sorted = [...logs]
    .filter((l) => !l.deletedAt && l.bikeId === bike.id)
    .sort((a, b) => a.odometerKm - b.odometerKm || a.loggedAt - b.loggedAt);

  const header = [
    "Date",
    "Odometer (km)",
    "Litres",
    "Price/L",
    "Total Cost",
    "Full Tank",
    "Missed Previous Fill",
    "Grade",
    "Segment Distance (km)",
    "Mileage (km/L)",
    "Station",
    "Notes",
  ].join(",");

  const rows = sorted.map((log) => {
    const seg = kmlByLogId.get(log.id);
    const dateStr = new Date(log.loggedAt).toISOString().split("T")[0];
    return [
      dateStr,
      log.odometerKm,
      log.litres,
      log.pricePerLitre,
      log.totalCost,
      log.isFullTank ? "Yes" : "No",
      log.missedPreviousFill ? "Yes" : "No",
      log.fuelGrade,
      seg ? seg.distanceKm : "",
      seg ? seg.kml : "",
      log.stationName || "",
      log.notes || "",
    ]
      .map(escapeCsv)
      .join(",");
  });

  return [header, ...rows].join("\n");
}

export function buildExpensesCsv(bike: Bike, expenses: Expense[]): string {
  const sorted = [...expenses]
    .filter((e) => !e.deletedAt && e.bikeId === bike.id)
    .sort((a, b) => a.spentAt - b.spentAt);

  const header = [
    "Date",
    "Category",
    "Amount",
    "Odometer (km)",
    "Source",
    "Notes",
  ].join(",");
  const rows = sorted.map((exp) =>
    [
      new Date(exp.spentAt).toISOString().split("T")[0],
      exp.category,
      exp.amount,
      exp.odometerKm ?? "",
      exp.source,
      exp.note || "",
    ]
      .map(escapeCsv)
      .join(","),
  );
  return [header, ...rows].join("\n");
}

export async function importGarageBundle(jsonText: string): Promise<{
  bikesImported: number;
  fuelLogsImported: number;
  expensesImported: number;
}> {
  const parsed = JSON.parse(jsonText) as Partial<GarageExportBundle>;
  if (
    !parsed ||
    (parsed.version !== 1 && parsed.version !== 2) ||
    !Array.isArray(parsed.bikes)
  ) {
    throw new Error("Invalid tripmeter backup file.");
  }

  if (parsed.profile) {
    await updateUserProfile({
      displayName: parsed.profile.displayName,
      currency: parsed.profile.currency,
      distanceUnit: parsed.profile.distanceUnit,
      volumeUnit: parsed.profile.volumeUnit,
      activeBikeId: parsed.profile.activeBikeId,
    });
  }

  let bikesImported = 0;
  for (const bike of parsed.bikes) {
    if (!bike.id || !bike.model) continue;
    await saveBike(bike);
    bikesImported += 1;
  }

  let fuelLogsImported = 0;
  if (Array.isArray(parsed.fuelLogs)) {
    for (const log of parsed.fuelLogs) {
      if (!log.id || !log.bikeId) continue;
      await saveFuelLog(log);
      fuelLogsImported += 1;
    }
  }

  if (Array.isArray(parsed.pdiSnapshots)) {
    for (const snap of parsed.pdiSnapshots) {
      if (!snap.id || !snap.bikeId) continue;
      await savePdiSnapshot(snap);
    }
  }

  if (Array.isArray(parsed.serviceItems)) {
    for (const item of parsed.serviceItems) {
      if (!item.id || !item.bikeId) continue;
      await saveServiceItem(item);
    }
  }

  if (Array.isArray(parsed.serviceVisits)) {
    for (const visit of parsed.serviceVisits) {
      if (!visit.id || !visit.bikeId) continue;
      await saveServiceVisit(visit);
    }
  }

  let expensesImported = 0;
  if (Array.isArray(parsed.expenses)) {
    for (const exp of parsed.expenses) {
      if (!exp.id || !exp.bikeId) continue;
      await saveExpense(exp);
      expensesImported += 1;
    }
  }

  if (Array.isArray(parsed.documents)) {
    for (const doc of parsed.documents) {
      if (!doc.id || !doc.bikeId) continue;
      await saveDocument(doc);
    }
  }

  if (Array.isArray(parsed.wishlistItems)) {
    for (const item of parsed.wishlistItems) {
      if (!item.id || !item.bikeId) continue;
      await saveWishlistItem(item);
    }
  }

  return { bikesImported, fuelLogsImported, expensesImported };
}

export function triggerFileDownload(
  filename: string,
  content: string,
  mimeType: string,
): void {
  if (typeof window === "undefined") return;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
