import {
  type InspectionRecord,
  itemAppliesToSetup,
  PDI_ZONES,
} from "../pdi-data.ts";
import type { BikeIdentityIds, BikeSpecs, PdiIssueSnapshot } from "./types.ts";

export interface PdiBikeDraft {
  make: string;
  model: string;
  dealerName: string;
  startOdometerKm: number;
  identityIds: BikeIdentityIds;
  specs: BikeSpecs;
  sourcePdiId: string;
  baselineReadings: {
    chassisVin?: string;
    engineNumber?: string;
    odometerKm?: number;
    frontTyrePsi?: number;
    rearTyrePsi?: number;
    oilLevelNote?: string;
    firstFreeServiceNote?: string;
  };
  flaggedIssues: PdiIssueSnapshot[];
  completedAt: number;
}

function parseNumericValue(raw?: string): number | undefined {
  if (!raw) return undefined;
  const match = raw.replace(/,/g, "").match(/\d+(?:\.\d+)?/);
  if (!match) return undefined;
  const parsed = Number.parseFloat(match[0]);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function splitMakeAndModel(rawModel?: string): { make: string; model: string } {
  const cleaned = (rawModel || "").trim();
  if (!cleaned || cleaned === "New Motorcycle") {
    return { make: "", model: "" };
  }
  const parts = cleaned.split(/\s+/);
  if (parts.length === 1) {
    return { make: "", model: parts[0] };
  }
  if (
    parts.length >= 2 &&
    `${parts[0]} ${parts[1]}`.toLowerCase() === "royal enfield"
  ) {
    return {
      make: "Royal Enfield",
      model: parts.slice(2).join(" "),
    };
  }
  return {
    make: parts[0],
    model: parts.slice(1).join(" "),
  };
}

export function mapInspectionToBikeDraft(
  inspection: InspectionRecord,
): PdiBikeDraft {
  const answers = inspection.answers || {};
  const { make, model } = splitMakeAndModel(inspection.bikeModel);

  const chassisVin = answers["paperwork-chassis"]?.value?.trim() || undefined;
  const engineNumber = answers["paperwork-engine"]?.value?.trim() || undefined;
  const odometerKm = parseNumericValue(
    answers["controls-odometer-reading"]?.value,
  );
  const frontTyrePsi = parseNumericValue(answers["front-tyre-pressure"]?.value);
  const rearTyrePsi = parseNumericValue(answers["rear-tyre-pressure"]?.value);
  const oilLevelNote = answers["engine-oil-level"]?.value?.trim() || undefined;
  const firstFreeServiceNote =
    answers["fuel-free-service"]?.value?.trim() || undefined;

  const flaggedIssues: PdiIssueSnapshot[] = [];
  for (const zone of PDI_ZONES) {
    for (const item of zone.items) {
      if (!itemAppliesToSetup(item, inspection.setup)) continue;
      const ans = answers[item.id];
      if (ans?.state === "issue") {
        flaggedIssues.push({
          itemId: item.id,
          label: item.label,
          note: ans.note?.trim() || undefined,
          severity: ans.severity,
        });
      }
    }
  }

  const specs: BikeSpecs = {
    frontTyrePsi,
    rearTyrePsi,
    driveType:
      inspection.setup.drive === "all" ? undefined : inspection.setup.drive,
    brakes:
      inspection.setup.brakes === "all" ? undefined : inspection.setup.brakes,
    cooling:
      inspection.setup.cooling === "all" ? undefined : inspection.setup.cooling,
    tyres:
      inspection.setup.tyres === "all" ? undefined : inspection.setup.tyres,
    fuelSystem:
      inspection.setup.fuelSystem === "all"
        ? undefined
        : inspection.setup.fuelSystem,
  };

  return {
    make,
    model,
    dealerName: inspection.dealerName?.trim() || "",
    startOdometerKm: odometerKm ?? 0,
    identityIds: {
      chassisVin,
      engineNumber,
    },
    specs,
    sourcePdiId: inspection.id,
    baselineReadings: {
      chassisVin,
      engineNumber,
      odometerKm,
      frontTyrePsi,
      rearTyrePsi,
      oilLevelNote,
      firstFreeServiceNote,
    },
    flaggedIssues,
    completedAt: inspection.closedAt || inspection.updatedAt || Date.now(),
  };
}
