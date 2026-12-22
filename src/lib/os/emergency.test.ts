import assert from "node:assert/strict";
import test from "node:test";
import {
  BLOOD_GROUP_DISCLAIMER,
  BLOOD_GROUPS,
  buildEmergencyUrl,
  createEmptyEmergencyDraft,
  defaultEmergencyVisibility,
  EMERGENCY_FIELD_LIMITS,
  EMERGENCY_HELPLINES,
  type EmergencyCard,
  type EmergencyCardDraft,
  hasAnyVisibleEmergencyField,
  isValidBloodGroup,
  isValidEmergencyToken,
  MAX_ICE_CONTACTS,
  normalizePhoneForTel,
  PRINT_SIZE_PRESETS,
  projectPublicEmergencyCard,
  sanitizeEmergencyContacts,
  validateEmergencyDraft,
} from "./emergency.ts";

test("default visibility keeps every field hidden", () => {
  const visibility = defaultEmergencyVisibility();
  assert.deepEqual(visibility, {
    displayName: false,
    bloodGroup: false,
    iceContacts: false,
    allergies: false,
    conditions: false,
    medications: false,
    emergencyNote: false,
  });

  const draft = createEmptyEmergencyDraft();
  assert.equal(draft.isEnabled, false);
  assert.equal(draft.consentAccepted, false);
  assert.equal(draft.bloodGroup, "");
  assert.deepEqual(draft.iceContacts, []);
  assert.deepEqual(draft.visibility, visibility);
});

test("constants expose expected blood groups, helplines, disclaimer, and print presets", () => {
  assert.equal(BLOOD_GROUPS.length, 8);
  assert.equal(MAX_ICE_CONTACTS, 2);
  assert.equal(EMERGENCY_HELPLINES.length, 2);
  assert.equal(EMERGENCY_HELPLINES[0].number, "112");
  assert.equal(EMERGENCY_HELPLINES[1].number, "108");
  assert.match(BLOOD_GROUP_DISCLAIMER, /not clinically verified/i);
  assert.equal(PRINT_SIZE_PRESETS.length, 3);
  assert.deepEqual(
    PRINT_SIZE_PRESETS.map((p) => p.sizeMm),
    [32, 48, 64],
  );
});

test("normalizePhoneForTel preserves leading plus and digits only", () => {
  assert.equal(normalizePhoneForTel("+91 98765-43210"), "+919876543210");
  assert.equal(normalizePhoneForTel("  (080) 2222 3333 "), "08022223333");
  assert.equal(normalizePhoneForTel("+12"), "");
  assert.equal(normalizePhoneForTel("12"), "");
  assert.equal(normalizePhoneForTel("108"), "108");
  assert.equal(normalizePhoneForTel("abc"), "");
});

test("isValidEmergencyToken validates token format and length bounds", () => {
  assert.equal(isValidEmergencyToken("a".repeat(22)), true);
  assert.equal(isValidEmergencyToken("A9_-".repeat(16)), true);
  assert.equal(isValidEmergencyToken("a".repeat(21)), false);
  assert.equal(isValidEmergencyToken("a".repeat(65)), false);
  assert.equal(isValidEmergencyToken("invalid token with spaces 12345"), false);
  assert.equal(isValidEmergencyToken("bad/char+token_1234567890"), false);
});

test("isValidBloodGroup accepts only enum values", () => {
  for (const bg of BLOOD_GROUPS) {
    assert.equal(isValidBloodGroup(bg), true);
  }
  assert.equal(isValidBloodGroup(""), false);
  assert.equal(isValidBloodGroup("o+"), false);
  assert.equal(isValidBloodGroup("C+"), false);
});

test("sanitizeEmergencyContacts trims fields, drops empty rows, and caps at max", () => {
  const result = sanitizeEmergencyContacts([
    { name: "   ", relationship: "", phone: "  " },
    { name: " Asha ", relationship: " Spouse ", phone: " +91 99999 11111 " },
    { name: "Rohan", relationship: "Brother", phone: "9876543210" },
    { name: "Extra", relationship: "Friend", phone: "9111122222" },
  ]);

  assert.deepEqual(result, [
    { name: "Asha", relationship: "Spouse", phone: "+91 99999 11111" },
    { name: "Rohan", relationship: "Brother", phone: "9876543210" },
  ]);
});

test("validateEmergencyDraft validates field lengths, blood group, and contacts", () => {
  const invalidDraft: EmergencyCardDraft = {
    ...createEmptyEmergencyDraft(),
    displayName: "x".repeat(EMERGENCY_FIELD_LIMITS.displayName + 1),
    bloodGroup: "Z+" as EmergencyCardDraft["bloodGroup"],
    allergies: "a".repeat(EMERGENCY_FIELD_LIMITS.allergies + 1),
    conditions: "c".repeat(EMERGENCY_FIELD_LIMITS.conditions + 1),
    medications: "m".repeat(EMERGENCY_FIELD_LIMITS.medications + 1),
    emergencyNote: "n".repeat(EMERGENCY_FIELD_LIMITS.emergencyNote + 1),
    iceContacts: [
      { name: "", relationship: "Sister", phone: "12" },
      {
        name: "Valid",
        relationship: "r".repeat(EMERGENCY_FIELD_LIMITS.relationship + 1),
        phone: "9".repeat(EMERGENCY_FIELD_LIMITS.phone + 1),
      },
      { name: "Third", relationship: "Friend", phone: "9876543210" },
    ],
  };

  const result = validateEmergencyDraft(invalidDraft);
  assert.equal(result.ok, false);
  assert.ok(result.errors.displayName);
  assert.ok(result.errors.bloodGroup);
  assert.ok(result.errors.allergies);
  assert.ok(result.errors.conditions);
  assert.ok(result.errors.medications);
  assert.ok(result.errors.emergencyNote);
  assert.ok(result.errors["iceContacts.0.name"]);
  assert.ok(result.errors["iceContacts.0.phone"]);
  assert.ok(result.errors["iceContacts.1.relationship"]);
  assert.ok(result.errors["iceContacts.1.phone"]);
  assert.ok(result.errors.iceContacts);
});

test("validateEmergencyDraft enforces consent and at least one visible non-empty field when enabled", () => {
  const enabledEmpty: EmergencyCardDraft = {
    ...createEmptyEmergencyDraft(),
    isEnabled: true,
    consentAccepted: false,
    bloodGroup: "O+",
    visibility: { ...defaultEmergencyVisibility(), bloodGroup: false },
  };

  const fail1 = validateEmergencyDraft(enabledEmpty);
  assert.equal(fail1.ok, false);
  assert.ok(fail1.errors.consentAccepted);
  assert.ok(fail1.errors.visibility);

  const enabledHiddenWithConsent: EmergencyCardDraft = {
    ...enabledEmpty,
    consentAccepted: true,
    allergies: "   ",
    visibility: { ...defaultEmergencyVisibility(), allergies: true },
  };

  const fail2 = validateEmergencyDraft(enabledHiddenWithConsent);
  assert.equal(fail2.ok, false);
  assert.equal(fail2.errors.consentAccepted, undefined);
  assert.ok(fail2.errors.visibility);

  const validEnabled: EmergencyCardDraft = {
    ...enabledEmpty,
    consentAccepted: true,
    visibility: { ...defaultEmergencyVisibility(), bloodGroup: true },
  };

  assert.deepEqual(validateEmergencyDraft(validEnabled), {
    ok: true,
    errors: {},
  });
});

test("projectPublicEmergencyCard strictly exposes only visible non-empty fields", () => {
  const card: EmergencyCard = {
    userId: "user-1",
    publicToken: "a".repeat(24),
    isEnabled: true,
    displayName: "  Vikram  ",
    bloodGroup: "B+",
    iceContacts: [{ name: " Asha ", relationship: "", phone: " 9876543210 " }],
    allergies: "   ",
    conditions: "Asthma",
    medications: "Inhaler",
    emergencyNote: "Helmet has spare key",
    visibility: {
      displayName: true,
      bloodGroup: false,
      iceContacts: true,
      allergies: true,
      conditions: false,
      medications: true,
      emergencyNote: false,
    },
    consentAcceptedAt: "2026-12-22T00:00:00.000Z",
    updatedAt: "2026-12-22T10:00:00.000Z",
  };

  const projected = projectPublicEmergencyCard(card);
  assert.deepEqual(projected, {
    displayName: "Vikram",
    bloodGroup: null,
    iceContacts: [{ name: "Asha", relationship: "", phone: "9876543210" }],
    allergies: null,
    conditions: null,
    medications: "Inhaler",
    emergencyNote: null,
    updatedAt: "2026-12-22T10:00:00.000Z",
  });
  assert.equal(hasAnyVisibleEmergencyField(projected), true);

  const overridden = projectPublicEmergencyCard(
    { ...card, visibility: defaultEmergencyVisibility() },
    "2026-12-22T12:00:00.000Z",
  );
  assert.equal(overridden.updatedAt, "2026-12-22T12:00:00.000Z");
  assert.equal(hasAnyVisibleEmergencyField(overridden), false);
});

test("buildEmergencyUrl strips trailing slashes and encodes token", () => {
  assert.equal(
    buildEmergencyUrl("https://bikeos.app///", "abc_123-XYZ01234567890"),
    "https://bikeos.app/e/abc_123-XYZ01234567890",
  );
  assert.equal(
    buildEmergencyUrl("https://bikeos.app", "tok en/123"),
    "https://bikeos.app/e/tok%20en%2F123",
  );
});
