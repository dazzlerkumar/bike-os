import {
  ensureGuestProfile,
  listBikes,
  listFuelLogs,
  listPdiSnapshots,
  saveBike,
  saveFuelLog,
  savePdiSnapshot,
  updateUserProfile,
} from "./storage";
import { computeBikeStats } from "./stats";
import type { Bike, FuelLog, GarageExportBundle } from "./types";

export async function buildGarageExportBundle(): Promise<GarageExportBundle> {
  const [profile, bikes, fuelLogs, pdiSnapshots] = await Promise.all([
    ensureGuestProfile(),
    listBikes(true),
    listFuelLogs(),
    listPdiSnapshots(),
  ]);

  return {
    version: 1,
    exportedAt: Date.now(),
    profile,
    bikes,
    fuelLogs,
    pdiSnapshots,
  };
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

  const escapeCsv = (val: string | number | boolean | undefined): string => {
    const str = val === undefined ? "" : String(val);
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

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

export async function importGarageBundle(jsonText: string): Promise<{
  bikesImported: number;
  fuelLogsImported: number;
}> {
  const parsed = JSON.parse(jsonText) as Partial<GarageExportBundle>;
  if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.bikes)) {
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

  return { bikesImported, fuelLogsImported };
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
