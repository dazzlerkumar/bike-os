export const BLOOD_GROUPS = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
] as const;

export type BloodGroup = (typeof BLOOD_GROUPS)[number];

export interface EmergencyContact {
  name: string;
  relationship: string;
  phone: string;
}

export interface EmergencyVisibility {
  displayName: boolean;
  bloodGroup: boolean;
  iceContacts: boolean;
  allergies: boolean;
  conditions: boolean;
  medications: boolean;
  emergencyNote: boolean;
}

export interface EmergencyCard {
  userId: string;
  publicToken: string;
  isEnabled: boolean;
  displayName: string;
  bloodGroup: BloodGroup | "";
  iceContacts: EmergencyContact[];
  allergies: string;
  conditions: string;
  medications: string;
  emergencyNote: string;
  visibility: EmergencyVisibility;
  consentAcceptedAt: string | null;
  updatedAt: string;
}

export interface EmergencyCardDraft {
  isEnabled: boolean;
  displayName: string;
  bloodGroup: BloodGroup | "";
  iceContacts: EmergencyContact[];
  allergies: string;
  conditions: string;
  medications: string;
  emergencyNote: string;
  visibility: EmergencyVisibility;
  consentAccepted: boolean;
}

export interface PublicEmergencyCard {
  displayName: string | null;
  bloodGroup: BloodGroup | null;
  iceContacts: EmergencyContact[] | null;
  allergies: string | null;
  conditions: string | null;
  medications: string | null;
  emergencyNote: string | null;
  updatedAt: string;
}

export const MAX_ICE_CONTACTS = 2;

export const EMERGENCY_TOKEN_PATTERN = /^[A-Za-z0-9_-]{22,64}$/;

export const EMERGENCY_FIELD_LIMITS = {
  displayName: 80,
  contactName: 80,
  relationship: 40,
  phone: 24,
  allergies: 300,
  conditions: 300,
  medications: 300,
  emergencyNote: 400,
} as const;

export const BLOOD_GROUP_DISCLAIMER =
  "Self-reported — not clinically verified. Hospital staff will crossmatch before any transfusion.";

export const EMERGENCY_HELPLINES = [
  { label: "National Emergency", number: "112" },
  { label: "Ambulance", number: "108" },
] as const;

export const PRINT_SIZE_PRESETS = [
  {
    id: "compact",
    label: "Compact",
    sizeMm: 32,
    description: "Small helmet side or visor edge sticker",
  },
  {
    id: "helmet",
    label: "Helmet",
    sizeMm: 48,
    description: "Rear helmet shell — balanced scan distance",
  },
  {
    id: "frame",
    label: "Frame",
    sizeMm: 64,
    description: "Bike frame, tank badge, or windshield corner",
  },
] as const;

export function defaultEmergencyVisibility(): EmergencyVisibility {
  return {
    displayName: false,
    bloodGroup: false,
    iceContacts: false,
    allergies: false,
    conditions: false,
    medications: false,
    emergencyNote: false,
  };
}

export function createEmptyEmergencyDraft(): EmergencyCardDraft {
  return {
    isEnabled: false,
    displayName: "",
    bloodGroup: "",
    iceContacts: [],
    allergies: "",
    conditions: "",
    medications: "",
    emergencyNote: "",
    visibility: defaultEmergencyVisibility(),
    consentAccepted: false,
  };
}

export function normalizePhoneForTel(phone: string): string {
  const trimmed = phone.trim();
  const hasPlus = trimmed.startsWith("+");
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length < 3) {
    return "";
  }
  return hasPlus ? `+${digits}` : digits;
}

export function isValidEmergencyToken(token: string): boolean {
  return EMERGENCY_TOKEN_PATTERN.test(token);
}

export function isValidBloodGroup(value: string): value is BloodGroup {
  return (BLOOD_GROUPS as readonly string[]).includes(value);
}

export function sanitizeEmergencyContacts(
  contacts: EmergencyContact[],
): EmergencyContact[] {
  const sanitized: EmergencyContact[] = [];
  for (const contact of contacts) {
    const name = contact.name.trim();
    const relationship = contact.relationship.trim();
    const phone = contact.phone.trim();
    if (!name && !relationship && !phone) {
      continue;
    }
    sanitized.push({ name, relationship, phone });
    if (sanitized.length >= MAX_ICE_CONTACTS) {
      break;
    }
  }
  return sanitized;
}

export function validateEmergencyDraft(draft: EmergencyCardDraft): {
  ok: boolean;
  errors: Record<string, string>;
} {
  const errors: Record<string, string> = {};

  if (draft.displayName.trim().length > EMERGENCY_FIELD_LIMITS.displayName) {
    errors.displayName = `Display name must be ${EMERGENCY_FIELD_LIMITS.displayName} characters or fewer.`;
  }

  if (draft.bloodGroup !== "" && !isValidBloodGroup(draft.bloodGroup)) {
    errors.bloodGroup = "Select a valid blood group.";
  }

  if (draft.allergies.trim().length > EMERGENCY_FIELD_LIMITS.allergies) {
    errors.allergies = `Allergies must be ${EMERGENCY_FIELD_LIMITS.allergies} characters or fewer.`;
  }

  if (draft.conditions.trim().length > EMERGENCY_FIELD_LIMITS.conditions) {
    errors.conditions = `Conditions must be ${EMERGENCY_FIELD_LIMITS.conditions} characters or fewer.`;
  }

  if (draft.medications.trim().length > EMERGENCY_FIELD_LIMITS.medications) {
    errors.medications = `Medications must be ${EMERGENCY_FIELD_LIMITS.medications} characters or fewer.`;
  }

  if (
    draft.emergencyNote.trim().length > EMERGENCY_FIELD_LIMITS.emergencyNote
  ) {
    errors.emergencyNote = `Emergency note must be ${EMERGENCY_FIELD_LIMITS.emergencyNote} characters or fewer.`;
  }

  let populatedCount = 0;
  draft.iceContacts.forEach((contact, index) => {
    const name = contact.name.trim();
    const relationship = contact.relationship.trim();
    const phone = contact.phone.trim();
    if (!name && !relationship && !phone) {
      return;
    }
    populatedCount += 1;
    if (!name) {
      errors[`iceContacts.${index}.name`] = "Contact name is required.";
    } else if (name.length > EMERGENCY_FIELD_LIMITS.contactName) {
      errors[`iceContacts.${index}.name`] =
        `Contact name must be ${EMERGENCY_FIELD_LIMITS.contactName} characters or fewer.`;
    }
    if (relationship.length > EMERGENCY_FIELD_LIMITS.relationship) {
      errors[`iceContacts.${index}.relationship`] =
        `Relationship must be ${EMERGENCY_FIELD_LIMITS.relationship} characters or fewer.`;
    }
    if (!phone) {
      errors[`iceContacts.${index}.phone`] = "Phone number is required.";
    } else if (phone.length > EMERGENCY_FIELD_LIMITS.phone) {
      errors[`iceContacts.${index}.phone`] =
        `Phone number must be ${EMERGENCY_FIELD_LIMITS.phone} characters or fewer.`;
    } else if (!normalizePhoneForTel(phone)) {
      errors[`iceContacts.${index}.phone`] = "Enter a valid phone number.";
    }
  });

  if (populatedCount > MAX_ICE_CONTACTS) {
    errors.iceContacts = `You can add up to ${MAX_ICE_CONTACTS} emergency contacts.`;
  }

  if (draft.isEnabled) {
    if (!draft.consentAccepted) {
      errors.consentAccepted =
        "Accept consent before enabling the public emergency link.";
    }
    const preview = projectPublicEmergencyCard(draft);
    if (!hasAnyVisibleEmergencyField(preview)) {
      errors.visibility =
        "Enable at least one field with content to show publicly.";
    }
  }

  return {
    ok: Object.keys(errors).length === 0,
    errors,
  };
}

function visibleText(enabled: boolean, value: string): string | null {
  if (!enabled) {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function projectPublicEmergencyCard(
  card: EmergencyCard | EmergencyCardDraft,
  updatedAt?: string,
): PublicEmergencyCard {
  const v = card.visibility;
  const contacts = v.iceContacts
    ? sanitizeEmergencyContacts(card.iceContacts)
    : [];
  const bloodGroup =
    v.bloodGroup && isValidBloodGroup(card.bloodGroup) ? card.bloodGroup : null;

  return {
    displayName: visibleText(v.displayName, card.displayName),
    bloodGroup,
    iceContacts: contacts.length > 0 ? contacts : null,
    allergies: visibleText(v.allergies, card.allergies),
    conditions: visibleText(v.conditions, card.conditions),
    medications: visibleText(v.medications, card.medications),
    emergencyNote: visibleText(v.emergencyNote, card.emergencyNote),
    updatedAt: updatedAt ?? ("updatedAt" in card ? card.updatedAt : ""),
  };
}

export function hasAnyVisibleEmergencyField(
  card: PublicEmergencyCard,
): boolean {
  return Boolean(
    card.displayName ||
      card.bloodGroup ||
      (card.iceContacts && card.iceContacts.length > 0) ||
      card.allergies ||
      card.conditions ||
      card.medications ||
      card.emergencyNote,
  );
}

export function buildEmergencyUrl(origin: string, token: string): string {
  const base = origin.trim().replace(/\/+$/, "");
  return `${base}/e/${encodeURIComponent(token)}`;
}
