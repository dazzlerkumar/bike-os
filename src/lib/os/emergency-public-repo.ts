import { createClient } from "@supabase/supabase-js";
import { getSupabaseConfig, isSupabaseConfigured } from "@/lib/supabase/config";
import {
  type BloodGroup,
  type EmergencyContact,
  isValidBloodGroup,
  isValidEmergencyToken,
  type PublicEmergencyCard,
  sanitizeEmergencyContacts,
} from "./emergency";

interface DbPublicEmergencyCardRow {
  display_name: string | null;
  blood_group: string | null;
  ice_contacts: unknown;
  allergies: string | null;
  conditions: string | null;
  medications: string | null;
  emergency_note: string | null;
  updated_at: string;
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

function mapPublicEmergencyCardRow(
  row: DbPublicEmergencyCardRow,
): PublicEmergencyCard {
  const contacts = parseContacts(row.ice_contacts);
  return {
    displayName: row.display_name,
    bloodGroup: parseNullableBloodGroup(row.blood_group),
    iceContacts: contacts.length > 0 ? contacts : null,
    allergies: row.allergies,
    conditions: row.conditions,
    medications: row.medications,
    emergencyNote: row.emergency_note,
    updatedAt: row.updated_at,
  };
}

export async function fetchPublicEmergencyCard(
  token: string,
): Promise<PublicEmergencyCard | null> {
  if (!isValidEmergencyToken(token) || !isSupabaseConfigured()) {
    return null;
  }

  const { url, anonKey } = getSupabaseConfig();
  const supabase = createClient(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });

  const { data, error } = await supabase.rpc("get_public_emergency_card", {
    p_token: token,
  });

  if (error || !Array.isArray(data) || data.length === 0) {
    return null;
  }

  return mapPublicEmergencyCardRow(data[0] as DbPublicEmergencyCardRow);
}
