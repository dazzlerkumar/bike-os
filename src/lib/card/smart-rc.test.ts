import assert from "node:assert/strict";
import test from "node:test";
import {
  buildShareCaption,
  buildSmartRcViewModel,
  DEFAULT_SMART_RC_INPUT,
  EXTRA_SMART_RC_ROASTS,
  maskRegistrationNumber,
  nextRoastIndex,
  normalizeHandle,
  validateSmartRcInput,
} from "./smart-rc.ts";

test("maskRegistrationNumber masks middle digits by default", () => {
  assert.equal(maskRegistrationNumber("KA 01 JS 4842", true), "KA 01 •• ••42");
  assert.equal(maskRegistrationNumber("MH12DK3901", true), "MH 12 •• ••01");
  assert.equal(maskRegistrationNumber("ka 01 js 4842", false), "KA 01 JS 4842");
  assert.equal(maskRegistrationNumber("", true), "IND •• •• ••");
  assert.equal(maskRegistrationNumber("", false), "IND 26");
});

test("normalizeHandle prepends @ and strips spaces", () => {
  assert.equal(normalizeHandle("  rider 26 "), "@rider26");
  assert.equal(normalizeHandle("@uranian"), "@uranian");
  assert.equal(normalizeHandle("   "), "");
});

test("buildSmartRcViewModel computes cost per km and handles zero distance", () => {
  const vm = buildSmartRcViewModel({
    ...DEFAULT_SMART_RC_INPUT,
    ownerName: "Nobita",
    handle: "uranian",
    presetId: "re-himalayan-450",
    distanceKm: 10000,
    totalSpendInr: 50000,
    challansCount: 2,
    accidentsCount: 0,
    regNumber: "KA 01 JS 4842",
  });
  assert.equal(vm.costPerKmInr, 5);
  assert.equal(vm.handle, "@uranian");
  assert.equal(vm.displayReg, "KA 01 •• ••42");
  assert.equal(vm.challanIsClean, false);
  assert.equal(vm.challanStatus, "2 PAID");
  assert.equal(vm.mileageEstimated, true);
  assert.equal(vm.fuelEstimated, true);
  assert.equal(vm.badgeText, "SELF-DECLARED");

  const zeroKm = buildSmartRcViewModel({
    ...DEFAULT_SMART_RC_INPUT,
    distanceKm: 0,
    totalSpendInr: 1000,
  });
  assert.equal(zeroKm.costPerKmInr, 0);
  assert.equal(zeroKm.litresEstimated, 0);
});

test("buildSmartRcViewModel prefers custom highlight and explicit mileage", () => {
  const vm = buildSmartRcViewModel({
    ...DEFAULT_SMART_RC_INPUT,
    ownerName: "Aarav",
    presetId: "custom",
    customMake: "Triumph",
    customModel: "Speed 400",
    distanceKm: 3000,
    totalSpendInr: 15000,
    avgMileageKml: 30,
    fuelSpentInr: 10000,
    highlightNote: "First solo Spiti ride",
  });
  assert.equal(vm.make, "Triumph");
  assert.equal(vm.model, "Speed 400");
  assert.equal(vm.mileageKml, 30);
  assert.equal(vm.mileageEstimated, false);
  assert.equal(vm.litresEstimated, 100);
  assert.equal(vm.fuelSpendInr, 10000);
  assert.equal(vm.otherSpendInr, 5000);
  assert.equal(vm.fuelEstimated, false);
  assert.equal(vm.stripeNote, "First solo Spiti ride");
});

test("nextRoastIndex cycles through extra roasts and back to signature", () => {
  assert.equal(nextRoastIndex(-1), 0);
  assert.equal(nextRoastIndex(EXTRA_SMART_RC_ROASTS.length - 1), -1);
});

test("validateSmartRcInput enforces required fields", () => {
  assert.ok(validateSmartRcInput(DEFAULT_SMART_RC_INPUT).length > 0);
  const valid = validateSmartRcInput({
    ...DEFAULT_SMART_RC_INPUT,
    ownerName: "Aarav",
    distanceKm: 1200,
    totalSpendInr: 5000,
  });
  assert.deepEqual(valid, []);
});

test("buildShareCaption formats clean share text", () => {
  const vm = buildSmartRcViewModel({
    ...DEFAULT_SMART_RC_INPUT,
    ownerName: "Aarav",
    handle: "@aarav",
    distanceKm: 4200,
    totalSpendInr: 21000,
  });
  const caption = buildShareCaption(vm);
  assert.match(caption, /2026 Rider & Machine Card/);
  assert.match(caption, /4,200 km/);
  assert.match(caption, /@aarav/);
});
