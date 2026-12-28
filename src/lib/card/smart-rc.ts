export const SMART_RC_YEAR = 2026;
export const SMART_RC_SITE_URL = "https://tripmeter-five.vercel.app";
export const SMART_RC_SITE_HOST = "tripmeter-five.vercel.app";
export const SMART_RC_CARD_URL = `${SMART_RC_SITE_URL}/card/2026`;
export const SMART_RC_DRAFT_KEY = "tripmeter_smart_rc_2026_v2";
export const SMART_RC_MAX_NAME_LENGTH = 28;
export const SMART_RC_MAX_MAKE_LENGTH = 24;
export const SMART_RC_MAX_MODEL_LENGTH = 28;
export const SMART_RC_MAX_HANDLE_LENGTH = 24;
export const SMART_RC_MAX_HIGHLIGHT_LENGTH = 40;
export const SMART_RC_MAX_CITY_CODE_LENGTH = 6;
export const DEFAULT_CITY_CODE = "BH";
export const DEFAULT_PETROL_PRICE_INR = 103.5;
export const DEFAULT_BASELINE_KML = 35;

export interface SmartRcFormInput {
  ownerName: string;
  handle: string;
  make: string;
  model: string;
  bikeClass: string;
  ridingSinceYear: number;
  distanceKm: number;
  totalSpendInr: number;
  challansCount: number;
  accidentsCount: number;
  cityCode: string;
  avgMileageKml: number | null;
  fuelSpentInr: number | null;
  highlightNote: string;
  roastIndex: number;
  photoDataUrl: string | null;
}

export interface SmartRcBikeClassOption {
  code: string;
  name: string;
  label: string;
}

export const SMART_RC_BIKE_CLASSES: SmartRcBikeClassOption[] = [
  { code: "ADV", name: "Adventure", label: "ADV — Adventure" },
  { code: "CLS", name: "Cruiser / Classic", label: "CLS — Cruiser / Classic" },
  { code: "STR", name: "Street / Naked", label: "STR — Street / Naked" },
  { code: "SPT", name: "Sport", label: "SPT — Sport" },
  { code: "TRG", name: "Tourer", label: "TRG — Tourer" },
  { code: "OFF", name: "Dual-Sport / Dirt", label: "OFF — Dual-Sport / Dirt" },
  { code: "SCT", name: "Scooter", label: "SCT — Scooter" },
  { code: "EV", name: "Electric", label: "EV — Electric" },
  {
    code: "MCW",
    name: "Standard / Commuter",
    label: "MCW — Standard / Commuter",
  },
];

export interface SmartRcRoast {
  title: string;
  note: string;
  footerFact: string;
}

export type SmartRcBadgeTone =
  | "navy"
  | "green"
  | "amber"
  | "red"
  | "brass"
  | "slate";

export type SmartRcBadgeIcon =
  | "route"
  | "shield"
  | "check"
  | "compass"
  | "fuel"
  | "crest";

export interface SmartRcBadge {
  id: string;
  label: string;
  sublabel: string;
  tone: SmartRcBadgeTone;
  icon: SmartRcBadgeIcon;
}

export interface SmartRcViewModel {
  year: number;
  ownerName: string;
  handle: string;
  make: string;
  model: string;
  bikeLabel: string;
  bikeCode: string;
  bikeClassDisplay: string;
  ridingSinceYear: number;
  distanceKm: number;
  totalSpendInr: number;
  costPerKmInr: number;
  challansCount: number;
  accidentsCount: number;
  displayCityCode: string;
  photoDataUrl: string | null;
  badgeText: "SELF-DECLARED" | "SAMPLE CARD";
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
  badges: SmartRcBadge[];
}

export const SMART_RC_ROASTS: SmartRcRoast[] = [
  {
    title: "Certified Chai-Stop Collector",
    note: "Bought for Ladakh. Actually used for Sunday filter coffee & speed-breakers.",
    footerFact: "145 plates of momos or 1 Goa trip — chose petrol.",
  },
  {
    title: "Redline & Regret Enthusiast",
    note: "Radiator fan kicks on at traffic lights like it's launching a rocket.",
    footerFact: "Fuel pump attendants now greet you by first name.",
  },
  {
    title: "Golden-Hour Cafe Cruiser",
    note: "Pure exhaust thump, zero rush, and one questionable U-turn.",
    footerFact: "Spent more on riding vibes than weekend cab fares.",
  },
  {
    title: "Silent Traffic Legend",
    note: "Carried groceries, two friends, a cylinder, and zero ego.",
    footerFact: "Still cheaper per km than literally walking with chai.",
  },
  {
    title: "Aero-Tuck Commuter",
    note: "Full MotoGP tuck at 42 km/h in second gear. Back pain pending.",
    footerFact: "Mileage of a commuter, drama of a superbike.",
  },
  {
    title: "Petrol Pump VIP Member",
    note: "UPI 'Paid to HPCL' appeared more than 'Good morning' texts.",
    footerFact: "Wallet cried a little. Helmet smile won every time.",
  },
  {
    title: "Sunday Breakfast Raider",
    note: "Wakes up at 5:30 AM for 120 km rides and 2 idlis.",
    footerFact: "Alarm snoozed for work, never for a sunrise ride.",
  },
  {
    title: "Pothole Slalom Athlete",
    note: "Suspension worked harder than office Wi-Fi all year.",
    footerFact: "Knows every speed-breaker in a 15 km radius by name.",
  },
  {
    title: "Zero-Ego Mile Muncher",
    note: "Checked tyre pressure twice a month like a real adult.",
    footerFact: "Chain lube bottle lasted longer than most gym passes.",
  },
  {
    title: "EMI & Happy Miles Club",
    note: "Wallet cried a little. Helmet smile won every time.",
    footerFact: "Financial advisor blocked your number. Worth it.",
  },
  {
    title: "Monsoon Waterproof Myth",
    note: "Raincoat stayed in the bag until 30 seconds after the downpour.",
    footerFact: "Shoes still drying from that one August evening.",
  },
];

export const SAMPLE_SMART_RC_INPUT: SmartRcFormInput = {
  ownerName: "Aarav",
  handle: "@ridewithaarav",
  make: "Royal Enfield",
  model: "Himalayan 450",
  bikeClass: "ADV",
  ridingSinceYear: 2019,
  distanceKm: 8420,
  totalSpendInr: 46500,
  challansCount: 1,
  accidentsCount: 0,
  cityCode: "KA01",
  avgMileageKml: 31.4,
  fuelSpentInr: 28200,
  highlightNote: "",
  roastIndex: 0,
  photoDataUrl: null,
};

export const DEFAULT_SMART_RC_INPUT: SmartRcFormInput = {
  ownerName: "",
  handle: "",
  make: "",
  model: "",
  bikeClass: "",
  ridingSinceYear: 2022,
  distanceKm: 4200,
  totalSpendInr: 24500,
  challansCount: 0,
  accidentsCount: 0,
  cityCode: "",
  avgMileageKml: null,
  fuelSpentInr: null,
  highlightNote: "",
  roastIndex: 0,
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

export function normalizeCityCode(raw: string): string {
  const cleaned = raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, SMART_RC_MAX_CITY_CODE_LENGTH);
  return cleaned || DEFAULT_CITY_CODE;
}

export function inferBikeCode(make: string, model: string): string {
  const combined = `${make} ${model}`.toLowerCase();
  if (
    /activa|jupiter|access|ntorq|aerox|ather|ola|chetak|burgman/.test(combined)
  ) {
    return "SCT";
  }
  if (
    /himalayan|xpulse|v-strom|tiger|gs\b|tenere|scrambler|adv/.test(combined)
  ) {
    return "ADV";
  }
  if (
    /duke|mt-?15|mt-?03|apache|pulsar|ns\d|fz\b|hornet|cb300r/.test(combined)
  ) {
    return "STR";
  }
  if (
    /r15|rr\s?310|rs\s?200|ninja|rc\s?\d|cbr|panigale|gt\s?650/.test(combined)
  ) {
    return "SPT";
  }
  if (
    /hunter|classic|bullet|meteor|cb350|hness|ronin|interceptor|jawa|yezdi/.test(
      combined,
    )
  ) {
    return "CLS";
  }
  return "MCW";
}

export function resolveRoast(index: number): SmartRcRoast {
  const normalized =
    ((Math.round(index) % SMART_RC_ROASTS.length) + SMART_RC_ROASTS.length) %
    SMART_RC_ROASTS.length;
  return SMART_RC_ROASTS[normalized];
}

export function pickRandomRoastIndex(excludeIndex?: number): number {
  const total = SMART_RC_ROASTS.length;
  if (total <= 1) return 0;
  let next = Math.floor(Math.random() * total);
  if (excludeIndex !== undefined && next === excludeIndex) {
    next = (next + 1 + Math.floor(Math.random() * (total - 1))) % total;
  }
  return next;
}

export function nextRoastIndex(current: number): number {
  return (Math.max(0, Math.round(current)) + 1) % SMART_RC_ROASTS.length;
}

export function validateSmartRcInput(input: SmartRcFormInput): string[] {
  const errors: string[] = [];
  if (!input.ownerName.trim()) {
    errors.push("Enter rider name.");
  }
  if (!input.make.trim()) {
    errors.push("Enter bike maker.");
  }
  if (!input.model.trim()) {
    errors.push("Enter bike model.");
  }
  if (!Number.isFinite(input.distanceKm) || input.distanceKm <= 0) {
    errors.push("Distance must be greater than 0 km.");
  }
  if (!Number.isFinite(input.totalSpendInr) || input.totalSpendInr < 0) {
    errors.push("Total spend cannot be negative.");
  }
  if (!input.photoDataUrl) {
    errors.push("Add your photo with your bike.");
  }
  return errors;
}

const CLASS_BADGE_MAP: Record<string, string> = {
  ADV: "TRAIL READY",
  CLS: "THUMP CLUB",
  STR: "URBAN PACK",
  SPT: "APEX CREW",
  TRG: "HIGHWAY RUN",
  OFF: "DIRT SQUAD",
  SCT: "CITY GLIDER",
  EV: "SILENT TORQ",
  MCW: "OPEN ROAD",
};

function formatCompactInr(amount: number): string {
  if (amount >= 100_000) return `₹${(amount / 100_000).toFixed(1)}L`;
  if (amount >= 1_000) return `₹${Math.round(amount / 1_000)}K`;
  return `₹${Math.round(amount)}`;
}

export function computeSmartRcBadges(params: {
  year: number;
  distanceKm: number;
  accidentsCount: number;
  challansCount: number;
  ridingSinceYear: number;
  totalSpendInr: number;
  costPerKmInr: number;
  bikeCode: string;
  displayCityCode: string;
}): SmartRcBadge[] {
  const {
    year,
    distanceKm,
    accidentsCount,
    challansCount,
    ridingSinceYear,
    totalSpendInr,
    costPerKmInr,
    bikeCode,
    displayCityCode,
  } = params;

  const distanceBadge: SmartRcBadge =
    distanceKm >= 15_000
      ? {
          id: "distance",
          label: "15K IRON",
          sublabel: `${formatNumberIn(distanceKm)} KM`,
          tone: "brass",
          icon: "route",
        }
      : distanceKm >= 10_000
        ? {
            id: "distance",
            label: "10K CLUB",
            sublabel: `${formatNumberIn(distanceKm)} KM`,
            tone: "brass",
            icon: "route",
          }
        : distanceKm >= 5_000
          ? {
              id: "distance",
              label: "5K NOMAD",
              sublabel: `${formatNumberIn(distanceKm)} KM`,
              tone: "navy",
              icon: "route",
            }
          : distanceKm >= 1_000
            ? {
                id: "distance",
                label: "1K ROLLER",
                sublabel: `${formatNumberIn(distanceKm)} KM`,
                tone: "navy",
                icon: "route",
              }
            : {
                id: "distance",
                label: "FRESH ODO",
                sublabel: `${formatNumberIn(distanceKm)} KM`,
                tone: "slate",
                icon: "route",
              };

  const safetyBadge: SmartRcBadge =
    accidentsCount === 0
      ? {
          id: "safety",
          label: "SAFE RIDER",
          sublabel: "0 ACCIDENTS",
          tone: "green",
          icon: "shield",
        }
      : {
          id: "safety",
          label: "STILL RIDING",
          sublabel: `${accidentsCount} ACCIDENT${accidentsCount === 1 ? "" : "S"}`,
          tone: "amber",
          icon: "shield",
        };

  const challanBadge: SmartRcBadge =
    challansCount === 0
      ? {
          id: "challan",
          label: "CLEAN SHEET",
          sublabel: "0 CHALLANS",
          tone: "green",
          icon: "check",
        }
      : challansCount <= 2
        ? {
            id: "challan",
            label: "CAMERA SHY",
            sublabel: `${challansCount} CHALLAN${challansCount === 1 ? "" : "S"}`,
            tone: "amber",
            icon: "check",
          }
        : {
            id: "challan",
            label: "TOP SPONSOR",
            sublabel: `${challansCount} CHALLANS`,
            tone: "red",
            icon: "check",
          };

  const yearsRiding = Math.max(0, year - ridingSinceYear);
  const tenureBadge: SmartRcBadge =
    yearsRiding >= 8
      ? {
          id: "tenure",
          label: "ROAD VETERAN",
          sublabel: `EST. ${ridingSinceYear}`,
          tone: "brass",
          icon: "compass",
        }
      : yearsRiding >= 4
        ? {
            id: "tenure",
            label: "SEASONED",
            sublabel: `EST. ${ridingSinceYear}`,
            tone: "navy",
            icon: "compass",
          }
        : yearsRiding >= 2
          ? {
              id: "tenure",
              label: "DAILY RIDER",
              sublabel: `EST. ${ridingSinceYear}`,
              tone: "navy",
              icon: "compass",
            }
          : {
              id: "tenure",
              label: "ROOKIE '26",
              sublabel: `EST. ${ridingSinceYear}`,
              tone: "slate",
              icon: "compass",
            };

  const spendBadge: SmartRcBadge =
    totalSpendInr >= 75_000
      ? {
          id: "spend",
          label: "FULL SEND",
          sublabel: `${formatCompactInr(totalSpendInr)} SPENT`,
          tone: "red",
          icon: "fuel",
        }
      : totalSpendInr >= 25_000
        ? {
            id: "spend",
            label: "BUNK VIP",
            sublabel: `${formatCompactInr(totalSpendInr)} SPENT`,
            tone: "navy",
            icon: "fuel",
          }
        : totalSpendInr > 0
          ? {
              id: "spend",
              label: "SMART RUN",
              sublabel: `₹${costPerKmInr.toFixed(1)}/KM`,
              tone: "green",
              icon: "fuel",
            }
          : {
              id: "spend",
              label: "AIR POWERED",
              sublabel: "₹0 LOGGED",
              tone: "slate",
              icon: "fuel",
            };

  const classBadge: SmartRcBadge = {
    id: "class",
    label: CLASS_BADGE_MAP[bikeCode] ?? "OPEN ROAD",
    sublabel: `${bikeCode} · ${displayCityCode}`,
    tone: "slate",
    icon: "crest",
  };

  return [
    distanceBadge,
    safetyBadge,
    challanBadge,
    tenureBadge,
    spendBadge,
    classBadge,
  ];
}

export function buildSmartRcViewModel(
  raw: SmartRcFormInput,
  options?: { isSample?: boolean },
): SmartRcViewModel {
  const make = raw.make.trim().slice(0, SMART_RC_MAX_MAKE_LENGTH) || "Custom";
  const model =
    raw.model.trim().slice(0, SMART_RC_MAX_MODEL_LENGTH) || "Two-Wheeler";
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
    : DEFAULT_BASELINE_KML;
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
  const fuelSpendInr = Math.min(rawFuelSpend, totalSpendInr);
  const fuelEstimated = !hasCustomFuel;
  const otherSpendInr = Math.max(0, totalSpendInr - fuelSpendInr);

  const roast = resolveRoast(raw.roastIndex);
  const customHighlight = raw.highlightNote
    .trim()
    .slice(0, SMART_RC_MAX_HIGHLIGHT_LENGTH);

  const challanIsClean = challansCount === 0;
  const challanNote = challanIsClean
    ? "Zero challans. Riding in stealth mode."
    : `${challansCount} challan${challansCount === 1 ? "" : "s"} — traffic police thank you.`;

  const selectedClass = raw.bikeClass.trim().toUpperCase();
  const matchedOption = SMART_RC_BIKE_CLASSES.find(
    (option) => option.code === selectedClass,
  );
  const bikeCode = matchedOption
    ? matchedOption.code
    : inferBikeCode(make, model);
  const resolvedClassOption =
    matchedOption ??
    SMART_RC_BIKE_CLASSES.find((option) => option.code === bikeCode);
  const bikeClassDisplay = resolvedClassOption
    ? `${resolvedClassOption.name} (${resolvedClassOption.code})`
    : bikeCode;

  const displayCityCode = normalizeCityCode(raw.cityCode);
  const badges = computeSmartRcBadges({
    year: SMART_RC_YEAR,
    distanceKm,
    accidentsCount,
    challansCount,
    ridingSinceYear,
    totalSpendInr,
    costPerKmInr,
    bikeCode,
    displayCityCode,
  });

  return {
    year: SMART_RC_YEAR,
    ownerName,
    handle,
    make,
    model,
    bikeLabel: model,
    bikeCode,
    bikeClassDisplay,
    ridingSinceYear,
    distanceKm,
    totalSpendInr,
    costPerKmInr,
    challansCount,
    accidentsCount,
    displayCityCode,
    photoDataUrl: raw.photoDataUrl,
    badgeText: options?.isSample ? "SAMPLE CARD" : "SELF-DECLARED",
    archetypeTitle: roast.title,
    stripeNote: customHighlight || roast.note,
    footerFact: roast.footerFact,
    mileageKml,
    mileageEstimated,
    litresEstimated,
    fuelSpendInr,
    fuelEstimated,
    otherSpendInr,
    challanNote,
    challanStatus: challanIsClean ? "CLEAN" : `${challansCount} PAID`,
    challanIsClean,
    badges,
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
    `My ${vm.year} Rider & Machine Card — ${vm.make} ${vm.model}`,
    `${formatNumberIn(vm.distanceKm)} km · ${formatInr(vm.totalSpendInr)} · ₹${vm.costPerKmInr.toFixed(1)}/km`,
    `Endorsed: ${vm.archetypeTitle}${handlePart}`,
    `Create yours: ${SMART_RC_CARD_URL}`,
  ].join("\n");
}

const SAFE_PHOTO_DATA_URL_RE =
  /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;

export function isSafePhotoDataUrl(value: unknown): value is string {
  return typeof value === "string" && SAFE_PHOTO_DATA_URL_RE.test(value);
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function asFiniteNumber(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function asNullableNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export function sanitizeSmartRcDraft(raw: unknown): SmartRcFormInput | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const photo = isSafePhotoDataUrl(obj.photoDataUrl) ? obj.photoDataUrl : null;
  const rawRoast = asFiniteNumber(obj.roastIndex, 0);
  const roastIndex =
    rawRoast >= 0 && rawRoast < SMART_RC_ROASTS.length
      ? Math.round(rawRoast)
      : 0;

  return {
    ownerName: asString(obj.ownerName).slice(0, SMART_RC_MAX_NAME_LENGTH),
    handle: asString(obj.handle).slice(0, SMART_RC_MAX_HANDLE_LENGTH),
    make: asString(obj.make).slice(0, SMART_RC_MAX_MAKE_LENGTH),
    model: asString(obj.model).slice(0, SMART_RC_MAX_MODEL_LENGTH),
    bikeClass: asString(obj.bikeClass).slice(0, 6),
    ridingSinceYear: Math.round(
      clampNumber(
        asFiniteNumber(
          obj.ridingSinceYear,
          DEFAULT_SMART_RC_INPUT.ridingSinceYear,
        ),
        1970,
        SMART_RC_YEAR,
      ),
    ),
    distanceKm: clampNumber(
      asFiniteNumber(obj.distanceKm, DEFAULT_SMART_RC_INPUT.distanceKm),
      0,
      500_000,
    ),
    totalSpendInr: clampNumber(
      asFiniteNumber(obj.totalSpendInr, DEFAULT_SMART_RC_INPUT.totalSpendInr),
      0,
      50_000_000,
    ),
    challansCount: Math.round(
      clampNumber(asFiniteNumber(obj.challansCount, 0), 0, 999),
    ),
    accidentsCount: Math.round(
      clampNumber(asFiniteNumber(obj.accidentsCount, 0), 0, 99),
    ),
    cityCode: asString(obj.cityCode).slice(0, SMART_RC_MAX_CITY_CODE_LENGTH),
    avgMileageKml: asNullableNumber(obj.avgMileageKml),
    fuelSpentInr: asNullableNumber(obj.fuelSpentInr),
    highlightNote: asString(obj.highlightNote).slice(
      0,
      SMART_RC_MAX_HIGHLIGHT_LENGTH,
    ),
    roastIndex,
    photoDataUrl: photo,
  };
}

export function loadSmartRcDraft(): SmartRcFormInput | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SMART_RC_DRAFT_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return sanitizeSmartRcDraft(parsed);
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
