import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  claimGuestWorkspaceForCloudUser,
  ensureGuestProfile,
  listSyncOutbox,
  mergeCloudRecords,
  removeSyncOutboxItem,
  switchLocalProfileToGuest,
  updateSyncOutboxItem,
} from "./storage";
import type {
  Bike,
  FuelLog,
  PdiSnapshot,
  SyncOutboxItem,
  UserProfile,
} from "./types";

interface DbProfileRow {
  id: string;
  display_name: string;
  email: string | null;
  currency: string;
  distance_unit: "km" | "mi";
  volume_unit: "L" | "gal";
  active_bike_id: string | null;
  created_at: string;
  updated_at: string;
}

interface DbBikeRow {
  id: string;
  user_id: string;
  nickname: string;
  make: string;
  model: string;
  variant: string | null;
  model_year: number | null;
  color: string | null;
  purchase_date: string | null;
  purchase_price: number | null;
  dealer_name: string | null;
  start_odometer_km: number;
  status: "active" | "sold" | "archived";
  identity_ids: Bike["identityIds"] | null;
  specs: Bike["specs"] | null;
  source_pdi_id: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

interface DbFuelLogRow {
  id: string;
  bike_id: string;
  user_id: string;
  logged_at: string;
  odometer_km: number;
  litres: number;
  price_per_litre: number;
  total_cost: number;
  is_full_tank: boolean;
  missed_previous_fill: boolean;
  fuel_grade: "regular" | "premium" | "e20";
  station_name: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

interface DbPdiSnapshotRow {
  id: string;
  bike_id: string;
  user_id: string;
  original_pdi_id: string;
  baseline_readings: PdiSnapshot["baselineReadings"] | null;
  flagged_issues: PdiSnapshot["flaggedIssues"] | null;
  completed_at: string;
  updated_at: string;
}

function toIso(ts: number): string {
  return new Date(ts).toISOString();
}

function fromIso(iso: string | null | undefined): number {
  if (!iso) return Date.now();
  const parsed = new Date(iso).getTime();
  return Number.isNaN(parsed) ? Date.now() : parsed;
}

function profileToDb(profile: UserProfile): DbProfileRow {
  return {
    id: profile.id,
    display_name: profile.displayName,
    email: profile.email ?? null,
    currency: profile.currency,
    distance_unit: profile.distanceUnit,
    volume_unit: profile.volumeUnit,
    active_bike_id: profile.activeBikeId ?? null,
    created_at: toIso(profile.createdAt),
    updated_at: toIso(profile.updatedAt),
  };
}

function dbToProfile(row: DbProfileRow): UserProfile {
  return {
    id: row.id,
    displayName: row.display_name,
    email: row.email ?? undefined,
    currency: row.currency,
    distanceUnit: row.distance_unit,
    volumeUnit: row.volume_unit,
    activeBikeId: row.active_bike_id ?? undefined,
    accountMode: "synced",
    createdAt: fromIso(row.created_at),
    updatedAt: fromIso(row.updated_at),
  };
}

function bikeToDb(bike: Bike, userId: string): DbBikeRow {
  return {
    id: bike.id,
    user_id: userId,
    nickname: bike.nickname,
    make: bike.make,
    model: bike.model,
    variant: bike.variant ?? null,
    model_year: bike.modelYear ?? null,
    color: bike.color ?? null,
    purchase_date: bike.purchaseDate ?? null,
    purchase_price: bike.purchasePrice ?? null,
    dealer_name: bike.dealerName ?? null,
    start_odometer_km: bike.startOdometerKm,
    status: bike.status,
    identity_ids: bike.identityIds ?? {},
    specs: bike.specs ?? {},
    source_pdi_id: bike.sourcePdiId ?? null,
    created_at: toIso(bike.createdAt),
    updated_at: toIso(bike.updatedAt),
    deleted_at: bike.deletedAt ? toIso(bike.deletedAt) : null,
  };
}

function dbToBike(row: DbBikeRow): Bike {
  return {
    id: row.id,
    userId: row.user_id,
    nickname: row.nickname,
    make: row.make,
    model: row.model,
    variant: row.variant ?? undefined,
    modelYear: row.model_year ?? undefined,
    color: row.color ?? undefined,
    purchaseDate: row.purchase_date ?? undefined,
    purchasePrice:
      row.purchase_price !== null ? Number(row.purchase_price) : undefined,
    dealerName: row.dealer_name ?? undefined,
    startOdometerKm: Number(row.start_odometer_km),
    status: row.status,
    identityIds: row.identity_ids ?? {},
    specs: row.specs ?? {},
    sourcePdiId: row.source_pdi_id ?? undefined,
    createdAt: fromIso(row.created_at),
    updatedAt: fromIso(row.updated_at),
    deletedAt: row.deleted_at ? fromIso(row.deleted_at) : null,
  };
}

function fuelLogToDb(log: FuelLog, userId: string): DbFuelLogRow {
  return {
    id: log.id,
    bike_id: log.bikeId,
    user_id: userId,
    logged_at: toIso(log.loggedAt),
    odometer_km: log.odometerKm,
    litres: log.litres,
    price_per_litre: log.pricePerLitre,
    total_cost: log.totalCost,
    is_full_tank: log.isFullTank,
    missed_previous_fill: log.missedPreviousFill,
    fuel_grade: log.fuelGrade,
    station_name: log.stationName ?? null,
    notes: log.notes ?? null,
    created_at: toIso(log.createdAt),
    updated_at: toIso(log.updatedAt),
    deleted_at: log.deletedAt ? toIso(log.deletedAt) : null,
  };
}

function dbToFuelLog(row: DbFuelLogRow): FuelLog {
  return {
    id: row.id,
    bikeId: row.bike_id,
    userId: row.user_id,
    loggedAt: fromIso(row.logged_at),
    odometerKm: Number(row.odometer_km),
    litres: Number(row.litres),
    pricePerLitre: Number(row.price_per_litre),
    totalCost: Number(row.total_cost),
    isFullTank: row.is_full_tank,
    missedPreviousFill: row.missed_previous_fill,
    fuelGrade: row.fuel_grade,
    stationName: row.station_name ?? undefined,
    notes: row.notes ?? undefined,
    createdAt: fromIso(row.created_at),
    updatedAt: fromIso(row.updated_at),
    deletedAt: row.deleted_at ? fromIso(row.deleted_at) : null,
  };
}

function pdiSnapshotToDb(snap: PdiSnapshot, userId: string): DbPdiSnapshotRow {
  return {
    id: snap.id,
    bike_id: snap.bikeId,
    user_id: userId,
    original_pdi_id: snap.originalPdiId,
    baseline_readings: snap.baselineReadings,
    flagged_issues: snap.flaggedIssues,
    completed_at: toIso(snap.completedAt),
    updated_at: toIso(snap.updatedAt),
  };
}

function dbToPdiSnapshot(row: DbPdiSnapshotRow): PdiSnapshot {
  return {
    id: row.id,
    bikeId: row.bike_id,
    userId: row.user_id,
    originalPdiId: row.original_pdi_id,
    baselineReadings: row.baseline_readings ?? {},
    flaggedIssues: row.flagged_issues ?? [],
    completedAt: fromIso(row.completed_at),
    updatedAt: fromIso(row.updated_at),
  };
}

const ENTITY_ORDER: Record<SyncOutboxItem["entityType"], number> = {
  profile: 0,
  bike: 1,
  fuel_log: 2,
  pdi_snapshot: 3,
};

export interface SyncResult {
  status: "synced" | "offline" | "unconfigured" | "unauthenticated" | "error";
  pushed: number;
  pulled: number;
  message?: string;
}

let activeSyncPromise: Promise<SyncResult> | null = null;

export async function syncGarageNow(): Promise<SyncResult> {
  if (activeSyncPromise) return activeSyncPromise;
  activeSyncPromise = runSyncInternal().finally(() => {
    activeSyncPromise = null;
  });
  return activeSyncPromise;
}

async function runSyncInternal(): Promise<SyncResult> {
  if (!isSupabaseConfigured()) {
    return { status: "unconfigured", pushed: 0, pulled: 0 };
  }
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return { status: "offline", pushed: 0, pulled: 0 };
  }

  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return { status: "unconfigured", pushed: 0, pulled: 0 };
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { status: "unauthenticated", pushed: 0, pulled: 0 };
  }

  let localProfile = await ensureGuestProfile();
  if (localProfile.accountMode !== "synced" || localProfile.id !== user.id) {
    const cloudName =
      (user.user_metadata?.full_name as string | undefined) ||
      (user.user_metadata?.name as string | undefined);
    localProfile = await claimGuestWorkspaceForCloudUser(
      user.id,
      user.email,
      cloudName,
    );
  }

  const outbox = (await listSyncOutbox()).sort(
    (a, b) => ENTITY_ORDER[a.entityType] - ENTITY_ORDER[b.entityType],
  );

  let pushed = 0;

  for (const item of outbox) {
    try {
      if (item.entityType === "profile") {
        const payload = item.payload as UserProfile;
        const { error } = await supabase
          .from("profiles")
          .upsert(profileToDb({ ...payload, id: user.id }), {
            onConflict: "id",
          });
        if (error) throw error;
      } else if (item.entityType === "bike") {
        if (item.operation === "delete") {
          const del = item.payload as { id: string; deletedAt?: number };
          const { error } = await supabase
            .from("bikes")
            .update({
              deleted_at: toIso(del.deletedAt || Date.now()),
              updated_at: toIso(Date.now()),
            })
            .eq("id", del.id)
            .eq("user_id", user.id);
          if (error) throw error;
        } else {
          const bike = item.payload as Bike;
          const { error } = await supabase
            .from("bikes")
            .upsert(bikeToDb(bike, user.id), { onConflict: "id" });
          if (error) throw error;
        }
      } else if (item.entityType === "fuel_log") {
        if (item.operation === "delete") {
          const del = item.payload as { id: string; deletedAt?: number };
          const { error } = await supabase
            .from("fuel_logs")
            .update({
              deleted_at: toIso(del.deletedAt || Date.now()),
              updated_at: toIso(Date.now()),
            })
            .eq("id", del.id)
            .eq("user_id", user.id);
          if (error) throw error;
        } else {
          const log = item.payload as FuelLog;
          const { error } = await supabase
            .from("fuel_logs")
            .upsert(fuelLogToDb(log, user.id), { onConflict: "id" });
          if (error) throw error;
        }
      } else if (item.entityType === "pdi_snapshot") {
        const snap = item.payload as PdiSnapshot;
        const { error } = await supabase
          .from("pdi_snapshots")
          .upsert(pdiSnapshotToDb(snap, user.id), { onConflict: "id" });
        if (error) throw error;
      }

      await removeSyncOutboxItem(item.id);
      pushed += 1;
    } catch (err) {
      await updateSyncOutboxItem({
        ...item,
        retryCount: item.retryCount + 1,
        lastError: err instanceof Error ? err.message : "Sync failed",
      });
    }
  }

  try {
    const syncCursor = localProfile.lastSyncedAt
      ? toIso(localProfile.lastSyncedAt - 5000)
      : "1970-01-01T00:00:00.000Z";

    const [profileRes, bikesRes, logsRes, snapsRes] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
      supabase
        .from("bikes")
        .select("*")
        .eq("user_id", user.id)
        .gte("updated_at", syncCursor),
      supabase
        .from("fuel_logs")
        .select("*")
        .eq("user_id", user.id)
        .gte("updated_at", syncCursor),
      supabase
        .from("pdi_snapshots")
        .select("*")
        .eq("user_id", user.id)
        .gte("updated_at", syncCursor),
    ]);

    if (profileRes.error) throw profileRes.error;
    if (bikesRes.error) throw bikesRes.error;
    if (logsRes.error) throw logsRes.error;
    if (snapsRes.error) throw snapsRes.error;

    const remoteProfile = profileRes.data
      ? dbToProfile(profileRes.data as DbProfileRow)
      : null;
    const remoteBikes = ((bikesRes.data || []) as DbBikeRow[]).map(dbToBike);
    const remoteFuelLogs = ((logsRes.data || []) as DbFuelLogRow[]).map(
      dbToFuelLog,
    );
    const remoteSnapshots = ((snapsRes.data || []) as DbPdiSnapshotRow[]).map(
      dbToPdiSnapshot,
    );

    await mergeCloudRecords({
      remoteProfile,
      remoteBikes,
      remoteFuelLogs,
      remoteSnapshots,
      syncedAtMs: Date.now(),
    });

    const pulled =
      remoteBikes.length + remoteFuelLogs.length + remoteSnapshots.length;

    return { status: "synced", pushed, pulled };
  } catch (err) {
    return {
      status: "error",
      pushed,
      pulled: 0,
      message: err instanceof Error ? err.message : "Pull failed",
    };
  }
}

export async function signInWithGoogle() {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) throw new Error("Supabase is not configured.");
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${origin}/auth/callback?next=/account`,
    },
  });
  if (error) throw error;
}

export async function sendEmailOtp(email: string) {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) throw new Error("Supabase is not configured.");
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const { error } = await supabase.auth.signInWithOtp({
    email: email.trim(),
    options: {
      emailRedirectTo: `${origin}/auth/callback?next=/account`,
    },
  });
  if (error) throw error;
}

export async function verifyEmailOtp(email: string, token: string) {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) throw new Error("Supabase is not configured.");
  const { error } = await supabase.auth.verifyOtp({
    email: email.trim(),
    token: token.trim(),
    type: "email",
  });
  if (error) throw error;
}

export async function signOutCloud() {
  const supabase = getSupabaseBrowserClient();
  if (supabase) {
    await supabase.auth.signOut();
  }
  await switchLocalProfileToGuest();
}
