import assert from "node:assert/strict";
import test from "node:test";
import { defaultBikeSetup, type InspectionRecord } from "../pdi-data.ts";
import { mapInspectionToBikeDraft } from "./pdi-bridge.ts";

test("mapInspectionToBikeDraft maps identity, specs, readings, and flagged issues", () => {
  const inspection: InspectionRecord = {
    id: "pdi-123",
    createdAt: 1700000000000,
    updatedAt: 1700000005000,
    bikeModel: "Royal Enfield Hunter 350",
    dealerName: "Apex Motors",
    setup: {
      ...defaultBikeSetup,
      drive: "chain",
      brakes: "abs",
      cooling: "air",
      tyres: "tubeless",
      fuelSystem: "fuel_injection",
    },
    answers: {
      "paperwork-chassis": {
        state: "ok",
        value: "me3j3a5f0rc000001",
        photos: [],
        updatedAt: 1,
      },
      "paperwork-engine": {
        state: "ok",
        value: "j3a5f000001",
        photos: [],
        updatedAt: 1,
      },
      "controls-odometer-reading": {
        state: "ok",
        value: "8 km",
        photos: [],
        updatedAt: 1,
      },
      "front-tyre-pressure": {
        state: "ok",
        value: "29 psi",
        photos: [],
        updatedAt: 1,
      },
      "rear-tyre-pressure": {
        state: "ok",
        value: "32",
        photos: [],
        updatedAt: 1,
      },
      "engine-oil-level": {
        state: "ok",
        value: "At MAX",
        photos: [],
        updatedAt: 1,
      },
      "fuel-free-service": {
        state: "ok",
        value: "750 km / 45 days",
        photos: [],
        updatedAt: 1,
      },
      "left-paint-panels": {
        state: "issue",
        note: "Fine swirl mark near fuel cap",
        severity: "cosmetic",
        photos: [],
        updatedAt: 1,
      },
    },
  };

  const draft = mapInspectionToBikeDraft(inspection);

  assert.equal(draft.make, "Royal Enfield");
  assert.equal(draft.model, "Hunter 350");
  assert.equal(draft.dealerName, "Apex Motors");
  assert.equal(draft.startOdometerKm, 8);
  assert.equal(draft.identityIds.chassisVin, "me3j3a5f0rc000001");
  assert.equal(draft.identityIds.engineNumber, "j3a5f000001");
  assert.equal(draft.specs.frontTyrePsi, 29);
  assert.equal(draft.specs.rearTyrePsi, 32);
  assert.equal(draft.specs.driveType, "chain");
  assert.equal(draft.specs.brakes, "abs");
  assert.equal(draft.specs.tyres, "tubeless");
  assert.equal(draft.specs.fuelSystem, "fuel_injection");
  assert.equal(draft.baselineReadings.firstFreeServiceNote, "750 km / 45 days");
  assert.equal(draft.flaggedIssues.length, 1);
  assert.equal(draft.flaggedIssues[0].itemId, "left-paint-panels");
  assert.equal(draft.flaggedIssues[0].severity, "cosmetic");
});
