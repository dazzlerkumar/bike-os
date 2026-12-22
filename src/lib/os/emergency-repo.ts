import {
  type BloodGroup,
  defaultEmergencyVisibility,
  EMERGENCY_FIELD_LIMITS,
  type EmergencyCard,
  type EmergencyCardDraft,
  type EmergencyContact,
  isValidBloodGroup,
  isValidEmergencyToken,
  sanitizeEmergencyContacts,
} from "./emergency";

interface DbEmergencyCardRow {
  user_id: string;
  public_token: string;
  is_enabled: boolean;
  display_name: string | null;
  blood_group: string | null;
  ice_contacts: unknown;
  allergies: string | null;
  conditions: string | null;
  medications: string | null;
  emergency_note: string | null;
  show_display_name: boolean;
  show_blood_group: boolean;
  show_ice_contacts: boolean;
  show_allergies: boolean;
  show_conditions: boolean;
  show_medications: boolean;
  show_emergency_note: boolean;
  consent_accepted_at: string | null;
  updated_at: string;
}

import { getSupabaseBrowserClient } from "@/lib/supabase/client";

const EMERGENCY_CARD_COLUMNS = [
  "user_id",
  "public_token",
  "is_enabled",
  "display_name",
  "blood_group",
  "ice_contacts",
  "allergies",
  "conditions",
  "medications",
  "emergency_note",
  "show_display_name",
  "show_blood_group",
  "show_ice_contacts",
  "show_allergies",
  "show_conditions",
  "show_medications",
  "show_emergency_note",
  "consent_accepted_at",
  "updated_at",
].join(", ");

function normalizeNullableText(
  value: string | null | undefined,
  maxLength: number,
): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, maxLength);
}

function parseNullableBloodGroup(
  value: string | null | undefined,
): BloodGroup | null {
  if (!value || !isValidBloodGroup(value)) return null;
  return value;
}

function parseContacts(value: unknown): EmergencyContact[] {
  if (!Array.isArray(value)) return [];
  const candidates: EmergencyContact[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const record = item as Record<string, unknown>;
    if (typeof record.name !== "string" || typeof record.phone !== "string") {
      continue;
    }
    candidates.push({
      name: record.name,
      relationship:
        typeof record.relationship === "string" ? record.relationship : "",
      phone: record.phone,
    });
  }
  return sanitizeEmergencyContacts(candidates);
}

function mapEmergencyCardRow(row: DbEmergencyCardRow): EmergencyCard {
  const defaults = defaultEmergencyVisibility();
  return {
    userId: row.user_id,
    publicToken: row.public_token,
    isEnabled: Boolean(row.is_enabled),
    displayName: row.display_name ?? "",
    bloodGroup: parseNullableBloodGroup(row.blood_group) ?? "",
    iceContacts: parseContacts(row.ice_contacts),
    allergies: row.allergies ?? "",
    conditions: row.conditions ?? "",
    medications: row.medications ?? "",
    emergencyNote: row.emergency_note ?? "",
    visibility: {
      displayName: row.show_display_name ?? defaults.displayName,
      bloodGroup: row.show_blood_group ?? defaults.bloodGroup,
      iceContacts: row.show_ice_contacts ?? defaults.iceContacts,
      allergies: row.show_allergies ?? defaults.allergies,
      conditions: row.show_conditions ?? defaults.conditions,
      medications: row.show_medications ?? defaults.medications,
      emergencyNote: row.show_emergency_note ?? defaults.emergencyNote,
    },
    consentAcceptedAt: row.consent_accepted_at,
    updatedAt: row.updated_at,
  };
}

async function requireAuthenticatedClient() {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    throw new Error("Cloud sync is not configured.");
  }
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error) {
    throw new Error(error.message);
  }
  if (!user) {
    throw new Error("Sign in required to manage your Emergency QR card.");
  }
  return { supabase, user };
}

export async function fetchOwnEmergencyCard(): Promise<EmergencyCard | null> {
  const { supabase, user } = await requireAuthenticatedClient();
  const { data, error } = await supabase
    .from("emergency_cards")
    .select(EMERGENCY_CARD_COLUMNS)
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }
  if (!data) return null;
  return mapEmergencyCardRow(data as unknown as DbEmergencyCardRow);
}

export async function saveOwnEmergencyCard(
  draft: EmergencyCardDraft,
): Promise<EmergencyCard> {
  const { supabase, user } = await requireAuthenticatedClient();
  const now = new Date().toISOString();

  const { data: existing, error: lookupError } = await supabase
    .from("emergency_cards")
    .select("user_id, consent_accepted_at")
    .eq("user_id", user.id)
    .maybeSingle();

  if (lookupError) {
    throw new Error(lookupError.message);
  }

  const existingRow = existing as {
    user_id: string;
    consent_accepted_at: string | null;
  } | null;

  const visibility = {
    ...defaultEmergencyVisibility(),
    ...draft.visibility,
  };

  const payload = {
    display_name: normalizeNullableText(
      draft.displayName,
      EMERGENCY_FIELD_LIMITS.displayName,
    ),
    blood_group: parseNullableBloodGroup(draft.bloodGroup),
    ice_contacts: sanitizeEmergencyContacts(draft.iceContacts),
    allergies: normalizeNullableText(
      draft.allergies,
      EMERGENCY_FIELD_LIMITS.allergies,
    ),
    conditions: normalizeNullableText(
      draft.conditions,
      EMERGENCY_FIELD_LIMITS.conditions,
    ),
    medications: normalizeNullableText(
      draft.medications,
      EMERGENCY_FIELD_LIMITS.medications,
    ),
    emergency_note: normalizeNullableText(
      draft.emergencyNote,
      EMERGENCY_FIELD_LIMITS.emergencyNote,
    ),
    show_display_name: Boolean(visibility.displayName),
    show_blood_group: Boolean(visibility.bloodGroup),
    show_ice_contacts: Boolean(visibility.iceContacts),
    show_allergies: Boolean(visibility.allergies),
    show_conditions: Boolean(visibility.conditions),
    show_medications: Boolean(visibility.medications),
    show_emergency_note: Boolean(visibility.emergencyNote),
    consent_accepted_at: draft.consentAccepted
      ? (existingRow?.consent_accepted_at ?? now)
      : null,
    is_enabled: draft.consentAccepted ? Boolean(draft.isEnabled) : false,
    updated_at: now,
  };

  if (existingRow) {
    const { data, error } = await supabase
      .from("emergency_cards")
      .update(payload)
      .eq("user_id", user.id)
      .select(EMERGENCY_CARD_COLUMNS)
      .single();

    if (error) {
      throw new Error(error.message);
    }
    return mapEmergencyCardRow(data as unknown as DbEmergencyCardRow);
  }

  const { data, error } = await supabase
    .from("emergency_cards")
    .insert({
      user_id: user.id,
      ...payload,
    })
    .select(EMERGENCY_CARD_COLUMNS)
    .single();

  if (error) {
    throw new Error(error.message);
  }
  return mapEmergencyCardRow(data as unknown as DbEmergencyCardRow);
}

export async function setEmergencyCardEnabled(
  isEnabled: boolean,
): Promise<EmergencyCard> {
  const { supabase, user } = await requireAuthenticatedClient();
  const { data, error } = await supabase
    .from("emergency_cards")
    .update({
      is_enabled: isEnabled,
      updated_at: new Date().toISOString(),
    })
    .eq("user_id", user.id)
    .select(EMERGENCY_CARD_COLUMNS)
    .single();

  if (error) {
    throw new Error(error.message);
  }
  return mapEmergencyCardRow(data as unknown as DbEmergencyCardRow);
}

export async function regenerateEmergencyToken(): Promise<string> {
  const { supabase } = await requireAuthenticatedClient();
  const { data, error } = await supabase.rpc("regenerate_emergency_token");
  if (error) {
    throw new Error(error.message);
  }
  if (typeof data !== "string" || !isValidEmergencyToken(data)) {
    throw new Error("Received an invalid emergency token.");
  }
  return data;
}

export async function deleteOwnEmergencyCard(): Promise<void> {
  const { supabase, user } = await requireAuthenticatedClient();
  const { error } = await supabase
    .from("emergency_cards")
    .delete()
    .eq("user_id", user.id);

  if (error) {
    throw new Error(error.message);
  }
}
