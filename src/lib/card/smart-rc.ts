import { BIKE_TEMPLATE_PRESETS } from "../os/presets.ts";

export const SMART_RC_YEAR = 2026;
export const SMART_RC_DRAFT_KEY = "tripmeter_smart_rc_2026_v1";
export const SMART_RC_MAX_NAME_LENGTH = 28;
export const SMART_RC_MAX_HANDLE_LENGTH = 24;
export const SMART_RC_MAX_HIGHLIGHT_LENGTH = 40;
export const SMART_RC_MAX_REG_LENGTH = 16;
export const DEFAULT_PETROL_PRICE_INR = 103.5;

export interface SmartRcFormInput {
  ownerName: string;
  handle: string;
  presetId: string;
  customMake: string;
  customModel: string;
  ridingSinceYear: number;
  distanceKm: number;
  totalSpendInr: number;
  challansCount: number;
  accidentsCount: number;
  regNumber: string;
  hideReg: boolean;
  avgMileageKml: number | null;
  fuelSpentInr: number | null;
  highlightNote: string;
  roastIndex: number;
  photoDataUrl: string | null;
}

export interface SmartRcBikeProfile {
  id: string;
  label: string;
  make: string;
  model: string;
  code: string;
  baselineKml: number;
  roastTitle: string;
  roastNote: string;
  footerFact: string;
}

export interface SmartRcRoast {
  title: string;
  note: string;
}

export interface SmartRcViewModel {
  year: number;
  ownerName: string;
  handle: string;
  make: string;
  model: string;
  bikeLabel: string;
  bikeCode: string;
  ridingSinceYear: number;
  distanceKm: number;
  totalSpendInr: number;
  costPerKmInr: number;
  challansCount: number;
  accidentsCount: number;
  displayReg: string;
  photoDataUrl: string | null;
  badgeText: "SELF-DECLARED";
  archetypeTitle: string;
  stripeNote: string;
  footerFact: string;
  mileageKml: number;
  mileageEstimated: boolean;
  litresEstimated: number;
  fuelSpendInr: number;
  fuelEstimated: boolean;
  otherSpendInr: number;
  challanNote: string;
  challanStatus: string;
  challanIsClean: boolean;
}

const BIKE_CARD_META: Record<
  string,
  Omit<SmartRcBikeProfile, "id" | "label" | "make" | "model">
> = {
  "re-himalayan-450": {
    code: "ADV",
    baselineKml: 31.4,
    roastTitle: "Certified Chai-Stop Collector",
    roastNote:
      "Bought for Ladakh. Actually used for Sunday filter coffee & speed-breakers.",
    footerFact: "145 plates of momos or 1 Goa trip — chose petrol.",
  },
  "ktm-duke-390": {
    code: "STR",
    baselineKml: 26.8,
    roastTitle: "Redline & Regret Enthusiast",
    roastNote:
      "Radiator fan kicks on at traffic lights like it's launching a rocket.",
    footerFact: "Fuel pump attendants now greet you by first name.",
  },
  "re-hunter-350": {
    code: "CLS",
    baselineKml: 34.8,
    roastTitle: "Golden-Hour Cafe Cruiser",
    roastNote: "Pure exhaust thump, zero rush, and one questionable U-turn.",
    footerFact: "Spent more on riding vibes than weekend cab fares.",
  },
  "honda-activa-6g": {
    code: "SCT",
    baselineKml: 46.5,
    roastTitle: "Silent Traffic Legend",
    roastNote: "Carried groceries, two friends, a cylinder, and zero ego.",
    footerFact: "Still cheaper per km than literally walking with chai.",
  },
  "yamaha-r15-v4": {
    code: "SPT",
    baselineKml: 43.2,
    roastTitle: "Aero-Tuck Commuter",
    roastNote: "Full MotoGP tuck at 42 km/h in second gear. Back pain pending.",
    footerFact: "Mileage of a commuter, drama of a superbike.",
  },
};

export const SMART_RC_BIKE_OPTIONS: SmartRcBikeProfile[] =
  BIKE_TEMPLATE_PRESETS.map((preset) => {
    const meta = BIKE_CARD_META[preset.id] ?? {
      code: "MCW",
      baselineKml: 35,
      roastTitle: "Sunday Breakfast Raider",
      roastNote: "Wakes up at 5:30 AM for 120 km rides and 2 idlis.",
      footerFact: "Wallet cried a little. Helmet smile won every time.",
    };
    return {
      id: preset.id,
      label: preset.label,
      make: preset.make,
      model: preset.model,
      ...meta,
    };
  });

export const EXTRA_SMART_RC_ROASTS: SmartRcRoast[] = [
  {
    title: "Petrol Pump VIP Member",
    note: "UPI 'Paid to HPCL' appeared more than 'Good morning' texts.",
  },
  {
    title: "Sunday Breakfast Raider",
    note: "Wakes up at 5:30 AM for 120 km rides and 2 idlis.",
  },
  {
    title: "Pothole Slalom Athlete",
    note: "Suspension worked harder than office Wi-Fi all year.",
  },
  {
    title: "Zero-Ego Mile Muncher",
    note: "Checked tyre pressure twice a month like a real adult.",
  },
  {
    title: "EMI & Happy Miles Club",
    note: "Wallet cried a little. Helmet smile won every time.",
  },
  {
    title: "Monsoon Waterproof Myth",
    note: "Raincoat stayed in the bag until 30 seconds after the downpour.",
  },
];

export const DEFAULT_SMART_RC_INPUT: SmartRcFormInput = {
  ownerName: "",
  handle: "",
  presetId: "re-himalayan-450",
  customMake: "",
  customModel: "",
  ridingSinceYear: 2022,
  distanceKm: 4200,
  totalSpendInr: 24500,
  challansCount: 0,
  accidentsCount: 0,
  regNumber: "",
  hideReg: true,
  avgMileageKml: null,
  fuelSpentInr: null,
  highlightNote: "",
  roastIndex: -1,
  photoDataUrl: null,
};

function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function normalizeHandle(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/\s+/g, "")
    .slice(0, SMART_RC_MAX_HANDLE_LENGTH);
  if (!cleaned) return "";
  return cleaned.startsWith("@") ? cleaned : `@${cleaned}`;
}

export function maskRegistrationNumber(raw: string, hideReg: boolean): string {
  const cleaned = raw
    .toUpperCase()
    .replace(/[^A-Z0-9\s-]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, SMART_RC_MAX_REG_LENGTH);

  if (!cleaned) {
    return hideReg ? "IND •• •• ••" : "IND 26";
  }

  if (!hideReg) return cleaned;

  const compact = cleaned.replace(/[\s-]/g, "");
  if (compact.length <= 4) {
    return `${compact.slice(0, 2)} ••`;
  }

  const head = compact.slice(0, 2);
  const district = compact.length >= 6 ? compact.slice(2, 4) : "";
  const tail = compact.slice(-2);
  return district ? `${head} ${district} •• ••${tail}` : `${head} •• ••${tail}`;
}

export function resolveBikeProfile(
  input: SmartRcFormInput,
): SmartRcBikeProfile {
  if (input.presetId === "custom") {
    const make = input.customMake.trim() || "Custom";
    const model = input.customModel.trim() || "Two-Wheeler";
    return {
      id: "custom",
      label: `${make} ${model}`.trim(),
      make,
      model,
      code: "MCW",
      baselineKml: 35,
      roastTitle: "Garage Custom Legend",
      roastNote: "Off-preset bike. Clearly knows things the brochure doesn't.",
      footerFact: "Wallet cried a little. Helmet smile won every time.",
    };
  }
  return (
    SMART_RC_BIKE_OPTIONS.find((item) => item.id === input.presetId) ??
    SMART_RC_BIKE_OPTIONS[0]
  );
}

export function nextRoastIndex(current: number): number {
  if (current >= EXTRA_SMART_RC_ROASTS.length - 1) return -1;
  return current + 1;
}

export function validateSmartRcInput(input: SmartRcFormInput): string[] {
  const errors: string[] = [];
  if (!input.ownerName.trim()) {
    errors.push("Enter rider name.");
  }
  if (input.presetId === "custom" && !input.customModel.trim()) {
    errors.push("Enter bike model.");
  }
  if (!Number.isFinite(input.distanceKm) || input.distanceKm <= 0) {
    errors.push("Distance must be greater than 0 km.");
  }
  if (!Number.isFinite(input.totalSpendInr) || input.totalSpendInr < 0) {
    errors.push("Total spend cannot be negative.");
  }
  return errors;
}

export function buildSmartRcViewModel(raw: SmartRcFormInput): SmartRcViewModel {
  const profile = resolveBikeProfile(raw);
  const ownerName =
    raw.ownerName.trim().slice(0, SMART_RC_MAX_NAME_LENGTH) || "Rider";
  const handle = normalizeHandle(raw.handle);
  const ridingSinceYear = Math.round(
    clampNumber(raw.ridingSinceYear, 1970, SMART_RC_YEAR),
  );
  const distanceKm = Math.round(clampNumber(raw.distanceKm, 0, 500_000));
  const totalSpendInr = Math.round(
    clampNumber(raw.totalSpendInr, 0, 50_000_000),
  );
  const challansCount = Math.round(clampNumber(raw.challansCount, 0, 999));
  const accidentsCount = Math.round(clampNumber(raw.accidentsCount, 0, 99));

  const costPerKmInr =
    distanceKm > 0 ? Math.round((totalSpendInr / distanceKm) * 100) / 100 : 0;

  const hasCustomMileage =
    raw.avgMileageKml !== null &&
    Number.isFinite(raw.avgMileageKml) &&
    raw.avgMileageKml > 0;
  const mileageKml = hasCustomMileage
    ? Math.round(clampNumber(raw.avgMileageKml as number, 3, 120) * 10) / 10
    : profile.baselineKml;
  const mileageEstimated = !hasCustomMileage;

  const litresEstimated =
    distanceKm > 0 && mileageKml > 0 ? Math.round(distanceKm / mileageKml) : 0;

  const hasCustomFuel =
    raw.fuelSpentInr !== null &&
    Number.isFinite(raw.fuelSpentInr) &&
    raw.fuelSpentInr >= 0;
  const rawFuelSpend = hasCustomFuel
    ? Math.round(raw.fuelSpentInr as number)
    : Math.round(litresEstimated * DEFAULT_PETROL_PRICE_INR);
  const fuelSpendInr =
    totalSpendInr > 0 ? Math.min(rawFuelSpend, totalSpendInr) : rawFuelSpend;
  const fuelEstimated = !hasCustomFuel;
  const otherSpendInr = Math.max(0, totalSpendInr - fuelSpendInr);

  const roast: SmartRcRoast =
    raw.roastIndex >= 0 && raw.roastIndex < EXTRA_SMART_RC_ROASTS.length
      ? EXTRA_SMART_RC_ROASTS[raw.roastIndex]
      : { title: profile.roastTitle, note: profile.roastNote };

  const customHighlight = raw.highlightNote
    .trim()
    .slice(0, SMART_RC_MAX_HIGHLIGHT_LENGTH);

  const challanIsClean = challansCount === 0;
  const challanNote = challanIsClean
    ? "Zero challans. Riding in stealth mode."
    : `${challansCount} challan${challansCount === 1 ? "" : "s"} — traffic police thank you.`;

  return {
    year: SMART_RC_YEAR,
    ownerName,
    handle,
    make: profile.make,
    model: profile.model,
    bikeLabel: profile.model,
    bikeCode: profile.code,
    ridingSinceYear,
    distanceKm,
    totalSpendInr,
    costPerKmInr,
    challansCount,
    accidentsCount,
    displayReg: maskRegistrationNumber(raw.regNumber, raw.hideReg),
    photoDataUrl: raw.photoDataUrl,
    badgeText: "SELF-DECLARED",
    archetypeTitle: roast.title,
    stripeNote: customHighlight || roast.note,
    footerFact: profile.footerFact,
    mileageKml,
    mileageEstimated,
    litresEstimated,
    fuelSpendInr,
    fuelEstimated,
    otherSpendInr,
    challanNote,
    challanStatus: challanIsClean ? "CLEAN" : `${challansCount} PAID`,
    challanIsClean,
  };
}

export function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

export function formatNumberIn(value: number): string {
  return Math.round(value).toLocaleString("en-IN");
}

export function buildShareCaption(vm: SmartRcViewModel): string {
  const handlePart = vm.handle ? ` (${vm.handle})` : "";
  return [
    `My ${vm.year} Rider & Machine Card — ${vm.bikeLabel}`,
    `${formatNumberIn(vm.distanceKm)} km · ${formatInr(vm.totalSpendInr)} · ₹${vm.costPerKmInr.toFixed(1)}/km`,
    `Endorsed: ${vm.archetypeTitle}${handlePart}`,
    `Made with tripmeter`,
  ].join("\n");
}

export function loadSmartRcDraft(): SmartRcFormInput | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SMART_RC_DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SmartRcFormInput>;
    return { ...DEFAULT_SMART_RC_INPUT, ...parsed };
  } catch {
    return null;
  }
}

export function saveSmartRcDraft(input: SmartRcFormInput): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SMART_RC_DRAFT_KEY, JSON.stringify(input));
  } catch {
    try {
      const withoutPhoto: SmartRcFormInput = { ...input, photoDataUrl: null };
      window.localStorage.setItem(
        SMART_RC_DRAFT_KEY,
        JSON.stringify(withoutPhoto),
      );
    } catch {
      return;
    }
  }
}

export function clearSmartRcDraft(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(SMART_RC_DRAFT_KEY);
  } catch {
    return;
  }
}
