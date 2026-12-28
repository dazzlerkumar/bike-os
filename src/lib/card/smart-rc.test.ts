import assert from "node:assert/strict";
import test from "node:test";
import {
  buildShareCaption,
  buildSmartRcViewModel,
  DEFAULT_SMART_RC_INPUT,
  inferBikeCode,
  isSafePhotoDataUrl,
  nextRoastIndex,
  normalizeCityCode,
  normalizeHandle,
  pickRandomRoastIndex,
  sanitizeSmartRcDraft,
  SMART_RC_ROASTS,
  validateSmartRcInput,
} from "./smart-rc.ts";

test("normalizeCityCode formats RTO codes and defaults to BH", () => {
  assert.equal(normalizeCityCode("up 32"), "UP32");
  assert.equal(normalizeCityCode("mh-14"), "MH14");
  assert.equal(normalizeCityCode("ka01ab"), "KA01AB");
  assert.equal(normalizeCityCode("   "), "BH");
  assert.equal(normalizeCityCode(""), "BH");
});

test("normalizeHandle prepends @ and strips spaces", () => {
  assert.equal(normalizeHandle("  rider 26 "), "@rider26");
  assert.equal(normalizeHandle("@uranian"), "@uranian");
  assert.equal(normalizeHandle("   "), "");
});

test("inferBikeCode classifies common Indian two-wheelers", () => {
  assert.equal(inferBikeCode("Royal Enfield", "Himalayan 450"), "ADV");
  assert.equal(inferBikeCode("KTM", "390 Duke"), "STR");
  assert.equal(inferBikeCode("Honda", "Activa 6G"), "SCT");
  assert.equal(inferBikeCode("Yamaha", "YZF-R15 V4"), "SPT");
  assert.equal(inferBikeCode("Royal Enfield", "Hunter 350"), "CLS");
  assert.equal(inferBikeCode("Triumph", "Speed 400"), "MCW");
});

test("buildSmartRcViewModel computes cost per km and handles zero distance", () => {
  const vm = buildSmartRcViewModel({
    ...DEFAULT_SMART_RC_INPUT,
    ownerName: "Nobita",
    handle: "uranian",
    make: "Royal Enfield",
    model: "Himalayan 450",
    distanceKm: 10000,
    totalSpendInr: 50000,
    challansCount: 2,
    accidentsCount: 0,
    cityCode: "ka 01",
  });
  assert.equal(vm.costPerKmInr, 5);
  assert.equal(vm.handle, "@uranian");
  assert.equal(vm.bikeCode, "ADV");
  assert.equal(vm.bikeClassDisplay, "Adventure (ADV)");
  assert.equal(vm.displayCityCode, "KA01");
  assert.equal(vm.challanIsClean, false);
  assert.equal(vm.challanStatus, "2 PAID");
  assert.equal(vm.mileageEstimated, true);
  assert.equal(vm.fuelEstimated, true);
  assert.equal(vm.badgeText, "SELF-DECLARED");

  const sampleVm = buildSmartRcViewModel(
    {
      ...DEFAULT_SMART_RC_INPUT,
      ownerName: "Aarav",
      make: "KTM",
      model: "390 Duke",
    },
    { isSample: true },
  );
  assert.equal(sampleVm.badgeText, "SAMPLE CARD");

  const overrideClassVm = buildSmartRcViewModel({
    ...DEFAULT_SMART_RC_INPUT,
    ownerName: "Aarav",
    make: "Royal Enfield",
    model: "Himalayan 450",
    bikeClass: "TRG",
  });
  assert.equal(overrideClassVm.bikeCode, "TRG");
  assert.equal(overrideClassVm.bikeClassDisplay, "Tourer (TRG)");

  const zeroKm = buildSmartRcViewModel({
    ...DEFAULT_SMART_RC_INPUT,
    distanceKm: 0,
    totalSpendInr: 1000,
  });
  assert.equal(zeroKm.costPerKmInr, 0);
  assert.equal(zeroKm.litresEstimated, 0);
  assert.equal(zeroKm.displayCityCode, "BH");
});

test("buildSmartRcViewModel prefers custom highlight and explicit mileage", () => {
  const vm = buildSmartRcViewModel({
    ...DEFAULT_SMART_RC_INPUT,
    ownerName: "Aarav",
    make: "Triumph",
    model: "Speed 400",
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

test("roast index helpers wrap cleanly and avoid excluded index", () => {
  assert.equal(nextRoastIndex(0), 1);
  assert.equal(nextRoastIndex(SMART_RC_ROASTS.length - 1), 0);
  for (let i = 0; i < 20; i++) {
    const picked = pickRandomRoastIndex(3);
    assert.ok(picked >= 0 && picked < SMART_RC_ROASTS.length);
    assert.notEqual(picked, 3);
  }
});

test("validateSmartRcInput enforces owner, maker, model, distance, spend, and photo", () => {
  const emptyErrors = validateSmartRcInput(DEFAULT_SMART_RC_INPUT);
  assert.equal(emptyErrors.length, 4);

  const missingPhoto = validateSmartRcInput({
    ...DEFAULT_SMART_RC_INPUT,
    ownerName: "Aarav",
    make: "Royal Enfield",
    model: "Hunter 350",
    distanceKm: 1200,
    totalSpendInr: 5000,
    photoDataUrl: null,
  });
  assert.deepEqual(missingPhoto, ["Add your photo with your bike."]);

  const valid = validateSmartRcInput({
    ...DEFAULT_SMART_RC_INPUT,
    ownerName: "Aarav",
    make: "Royal Enfield",
    model: "Hunter 350",
    distanceKm: 1200,
    totalSpendInr: 5000,
    photoDataUrl: "data:image/jpeg;base64,abc",
  });
  assert.deepEqual(valid, []);
});

test("buildShareCaption formats clean share text", () => {
  const vm = buildSmartRcViewModel({
    ...DEFAULT_SMART_RC_INPUT,
    ownerName: "Aarav",
    handle: "@aarav",
    make: "KTM",
    model: "390 Duke",
    distanceKm: 4200,
    totalSpendInr: 21000,
  });
  const caption = buildShareCaption(vm);
  assert.match(caption, /2026 Rider & Machine Card — KTM 390 Duke/);
  assert.match(caption, /4,200 km/);
  assert.match(caption, /@aarav/);
  assert.match(caption, /https:\/\/tripmeter-five\.vercel\.app\/card\/2026/);
});

test("buildSmartRcViewModel derives 6 riding-group badges from inputs", () => {
  const vm = buildSmartRcViewModel({
    ...DEFAULT_SMART_RC_INPUT,
    ownerName: "Aarav",
    make: "Royal Enfield",
    model: "Himalayan 450",
    cityCode: "UP32",
    ridingSinceYear: 2016,
    distanceKm: 12000,
    totalSpendInr: 82000,
    challansCount: 0,
    accidentsCount: 0,
  });
  assert.equal(vm.badges.length, 6);
  assert.equal(vm.badges[0].label, "10K CLUB");
  assert.equal(vm.badges[1].label, "SAFE RIDER");
  assert.equal(vm.badges[2].label, "CLEAN SHEET");
  assert.equal(vm.badges[3].label, "ROAD VETERAN");
  assert.equal(vm.badges[4].label, "FULL SEND");
  assert.equal(vm.badges[5].label, "TRAIL READY");
  assert.equal(vm.badges[5].sublabel, "ADV · UP32");
});

test("sanitizeSmartRcDraft rejects unsafe photos and wrong field types", () => {
  assert.equal(sanitizeSmartRcDraft(null), null);
  assert.equal(sanitizeSmartRcDraft([]), null);
  assert.equal(isSafePhotoDataUrl("https://evil.example/x.jpg"), false);
  assert.equal(isSafePhotoDataUrl("data:image/svg+xml;base64,PHN2Zz4="), false);
  assert.equal(isSafePhotoDataUrl("data:image/jpeg;base64,abc123=="), true);

  const sanitized = sanitizeSmartRcDraft({
    ownerName: 12345,
    make: "KTM",
    model: "390 Duke",
    ridingSinceYear: 1800,
    distanceKm: "oops",
    totalSpendInr: -50,
    photoDataUrl: "https://evil.example/pic.jpg",
    roastIndex: 999,
  });
  assert.ok(sanitized);
  assert.equal(sanitized.ownerName, "");
  assert.equal(sanitized.make, "KTM");
  assert.equal(sanitized.ridingSinceYear, 1970);
  assert.equal(sanitized.distanceKm, DEFAULT_SMART_RC_INPUT.distanceKm);
  assert.equal(sanitized.totalSpendInr, 0);
  assert.equal(sanitized.photoDataUrl, null);
  assert.equal(sanitized.roastIndex, 0);
});

test("buildSmartRcViewModel clamps fuelSpendInr when totalSpendInr is zero", () => {
  const vm = buildSmartRcViewModel({
    ...DEFAULT_SMART_RC_INPUT,
    distanceKm: 1000,
    totalSpendInr: 0,
    fuelSpentInr: 500,
  });
  assert.equal(vm.fuelSpendInr, 0);
  assert.equal(vm.otherSpendInr, 0);
});
