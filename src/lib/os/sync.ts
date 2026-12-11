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
  DocumentRecord,
  Expense,
  FuelLog,
  PdiSnapshot,
  ServiceItem,
  ServiceVisit,
  SyncOutboxItem,
  UserProfile,
  WishlistItem,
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
  photo_data_url?: string | null;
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

interface DbServiceItemRow {
  id: string;
  bike_id: string;
  user_id: string;
  name: string;
  interval_km: number | null;
  interval_days: number | null;
  last_done_odometer_km: number | null;
  last_done_date: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

interface DbServiceVisitRow {
  id: string;
  bike_id: string;
  user_id: string;
  visit_date: string;
  odometer_km: number;
  workshop_name: string | null;
  total_cost: number;
  notes: string | null;
  items_done: string[] | null;
  bill_photo_data_url: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

interface DbExpenseRow {
  id: string;
  bike_id: string;
  user_id: string;
  spent_at: string;
  odometer_km: number | null;
  category: Expense["category"];
  amount: number;
  note: string | null;
  receipt_photo_data_url: string | null;
  source: Expense["source"];
  source_id: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

interface DbDocumentRow {
  id: string;
  bike_id: string;
  user_id: string;
  doc_type: DocumentRecord["docType"];
  title: string;
  doc_number: string | null;
  expiry_date: string | null;
  attachment_data_url: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

interface DbWishlistRow {
  id: string;
  bike_id: string;
  user_id: string;
  name: string;
  estimated_price: number | null;
  actual_price: number | null;
  link: string | null;
  priority: WishlistItem["priority"];
  status: WishlistItem["status"];
  notes: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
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
    photo_data_url: bike.photoDataUrl ?? null,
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
    photoDataUrl: row.photo_data_url ?? undefined,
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

function serviceItemToDb(item: ServiceItem, userId: string): DbServiceItemRow {
  return {
    id: item.id,
    bike_id: item.bikeId,
    user_id: userId,
    name: item.name,
    interval_km: item.intervalKm ?? null,
    interval_days: item.intervalDays ?? null,
    last_done_odometer_km: item.lastDoneOdometerKm ?? null,
    last_done_date: item.lastDoneDate ?? null,
    created_at: toIso(item.createdAt),
    updated_at: toIso(item.updatedAt),
    deleted_at: item.deletedAt ? toIso(item.deletedAt) : null,
  };
}

function dbToServiceItem(row: DbServiceItemRow): ServiceItem {
  return {
    id: row.id,
    bikeId: row.bike_id,
    userId: row.user_id,
    name: row.name,
    intervalKm: row.interval_km ?? undefined,
    intervalDays: row.interval_days ?? undefined,
    lastDoneOdometerKm:
      row.last_done_odometer_km !== null
        ? Number(row.last_done_odometer_km)
        : undefined,
    lastDoneDate: row.last_done_date ?? undefined,
    createdAt: fromIso(row.created_at),
    updatedAt: fromIso(row.updated_at),
    deletedAt: row.deleted_at ? fromIso(row.deleted_at) : null,
  };
}

function serviceVisitToDb(
  visit: ServiceVisit,
  userId: string,
): DbServiceVisitRow {
  return {
    id: visit.id,
    bike_id: visit.bikeId,
    user_id: userId,
    visit_date: visit.visitDate,
    odometer_km: visit.odometerKm,
    workshop_name: visit.workshopName ?? null,
    total_cost: visit.totalCost,
    notes: visit.notes ?? null,
    items_done: visit.itemsDone,
    bill_photo_data_url: visit.billPhotoDataUrl ?? null,
    created_at: toIso(visit.createdAt),
    updated_at: toIso(visit.updatedAt),
    deleted_at: visit.deletedAt ? toIso(visit.deletedAt) : null,
  };
}

function dbToServiceVisit(row: DbServiceVisitRow): ServiceVisit {
  return {
    id: row.id,
    bikeId: row.bike_id,
    userId: row.user_id,
    visitDate: row.visit_date,
    odometerKm: Number(row.odometer_km),
    workshopName: row.workshop_name ?? undefined,
    totalCost: Number(row.total_cost),
    notes: row.notes ?? undefined,
    itemsDone: row.items_done ?? [],
    billPhotoDataUrl: row.bill_photo_data_url ?? undefined,
    createdAt: fromIso(row.created_at),
    updatedAt: fromIso(row.updated_at),
    deletedAt: row.deleted_at ? fromIso(row.deleted_at) : null,
  };
}

function expenseToDb(exp: Expense, userId: string): DbExpenseRow {
  return {
    id: exp.id,
    bike_id: exp.bikeId,
    user_id: userId,
    spent_at: toIso(exp.spentAt),
    odometer_km: exp.odometerKm ?? null,
    category: exp.category,
    amount: exp.amount,
    note: exp.note ?? null,
    receipt_photo_data_url: exp.receiptPhotoDataUrl ?? null,
    source: exp.source,
    source_id: exp.sourceId ?? null,
    created_at: toIso(exp.createdAt),
    updated_at: toIso(exp.updatedAt),
    deleted_at: exp.deletedAt ? toIso(exp.deletedAt) : null,
  };
}

function dbToExpense(row: DbExpenseRow): Expense {
  return {
    id: row.id,
    bikeId: row.bike_id,
    userId: row.user_id,
    spentAt: fromIso(row.spent_at),
    odometerKm: row.odometer_km !== null ? Number(row.odometer_km) : undefined,
    category: row.category,
    amount: Number(row.amount),
    note: row.note ?? undefined,
    receiptPhotoDataUrl: row.receipt_photo_data_url ?? undefined,
    source: row.source,
    sourceId: row.source_id ?? undefined,
    createdAt: fromIso(row.created_at),
    updatedAt: fromIso(row.updated_at),
    deletedAt: row.deleted_at ? fromIso(row.deleted_at) : null,
  };
}

function documentToDb(doc: DocumentRecord, userId: string): DbDocumentRow {
  return {
    id: doc.id,
    bike_id: doc.bikeId,
    user_id: userId,
    doc_type: doc.docType,
    title: doc.title,
    doc_number: doc.docNumber ?? null,
    expiry_date: doc.expiryDate ?? null,
    attachment_data_url: doc.attachmentDataUrl ?? null,
    notes: doc.notes ?? null,
    created_at: toIso(doc.createdAt),
    updated_at: toIso(doc.updatedAt),
    deleted_at: doc.deletedAt ? toIso(doc.deletedAt) : null,
  };
}

function dbToDocument(row: DbDocumentRow): DocumentRecord {
  return {
    id: row.id,
    bikeId: row.bike_id,
    userId: row.user_id,
    docType: row.doc_type,
    title: row.title,
    docNumber: row.doc_number ?? undefined,
    expiryDate: row.expiry_date ?? undefined,
    attachmentDataUrl: row.attachment_data_url ?? undefined,
    notes: row.notes ?? undefined,
    createdAt: fromIso(row.created_at),
    updatedAt: fromIso(row.updated_at),
    deletedAt: row.deleted_at ? fromIso(row.deleted_at) : null,
  };
}

function wishlistToDb(item: WishlistItem, userId: string): DbWishlistRow {
  return {
    id: item.id,
    bike_id: item.bikeId,
    user_id: userId,
    name: item.name,
    estimated_price: item.estimatedPrice ?? null,
    actual_price: item.actualPrice ?? null,
    link: item.link ?? null,
    priority: item.priority,
    status: item.status,
    notes: item.notes ?? null,
    created_at: toIso(item.createdAt),
    updated_at: toIso(item.updatedAt),
    deleted_at: item.deletedAt ? toIso(item.deletedAt) : null,
  };
}

function dbToWishlist(row: DbWishlistRow): WishlistItem {
  return {
    id: row.id,
    bikeId: row.bike_id,
    userId: row.user_id,
    name: row.name,
    estimatedPrice:
      row.estimated_price !== null ? Number(row.estimated_price) : undefined,
    actualPrice:
      row.actual_price !== null ? Number(row.actual_price) : undefined,
    link: row.link ?? undefined,
    priority: row.priority,
    status: row.status,
    notes: row.notes ?? undefined,
    createdAt: fromIso(row.created_at),
    updatedAt: fromIso(row.updated_at),
    deletedAt: row.deleted_at ? fromIso(row.deleted_at) : null,
  };
}

const ENTITY_ORDER: Record<SyncOutboxItem["entityType"], number> = {
  profile: 0,
  bike: 1,
  fuel_log: 2,
  pdi_snapshot: 3,
  service_item: 4,
  service_visit: 5,
  expense: 6,
  document: 7,
  wishlist_item: 8,
};

const TABLE_FOR_ENTITY: Record<
  Exclude<SyncOutboxItem["entityType"], "profile">,
  {
    table: string;
    softDeletable: boolean;
    // biome-ignore lint/suspicious/noExplicitAny: uniform mapper table
    toRow: (payload: any, userId: string) => unknown;
  }
> = {
  bike: { table: "bikes", softDeletable: true, toRow: bikeToDb },
  fuel_log: { table: "fuel_logs", softDeletable: true, toRow: fuelLogToDb },
  pdi_snapshot: {
    table: "pdi_snapshots",
    softDeletable: false,
    toRow: pdiSnapshotToDb,
  },
  service_item: {
    table: "service_items",
    softDeletable: true,
    toRow: serviceItemToDb,
  },
  service_visit: {
    table: "service_visits",
    softDeletable: true,
    toRow: serviceVisitToDb,
  },
  expense: { table: "expenses", softDeletable: true, toRow: expenseToDb },
  document: { table: "documents", softDeletable: true, toRow: documentToDb },
  wishlist_item: {
    table: "wishlist_items",
    softDeletable: true,
    toRow: wishlistToDb,
  },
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
      } else {
        const spec = TABLE_FOR_ENTITY[item.entityType];
        if (item.operation === "delete" && spec.softDeletable) {
          const del = item.payload as { id: string; deletedAt?: number };
          const { error } = await supabase
            .from(spec.table)
            .update({
              deleted_at: toIso(del.deletedAt || Date.now()),
              updated_at: toIso(Date.now()),
            })
            .eq("id", del.id)
            .eq("user_id", user.id);
          if (error) throw error;
        } else {
          const { error } = await supabase
            .from(spec.table)
            .upsert(spec.toRow(item.payload, user.id), { onConflict: "id" });
          if (error) throw error;
        }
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

    const pullSince = (table: string) =>
      supabase
        .from(table)
        .select("*")
        .eq("user_id", user.id)
        .gte("updated_at", syncCursor);

    const [
      profileRes,
      bikesRes,
      logsRes,
      snapsRes,
      serviceItemsRes,
      serviceVisitsRes,
      expensesRes,
      docsRes,
      wishlistRes,
    ] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
      pullSince("bikes"),
      pullSince("fuel_logs"),
      pullSince("pdi_snapshots"),
      pullSince("service_items"),
      pullSince("service_visits"),
      pullSince("expenses"),
      pullSince("documents"),
      pullSince("wishlist_items"),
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

    // Tolerate Milestone 3 tables not existing yet if migration 002 hasn't been applied
    const remoteServiceItems = !serviceItemsRes.error
      ? ((serviceItemsRes.data || []) as DbServiceItemRow[]).map(
          dbToServiceItem,
        )
      : [];
    const remoteServiceVisits = !serviceVisitsRes.error
      ? ((serviceVisitsRes.data || []) as DbServiceVisitRow[]).map(
          dbToServiceVisit,
        )
      : [];
    const remoteExpenses = !expensesRes.error
      ? ((expensesRes.data || []) as DbExpenseRow[]).map(dbToExpense)
      : [];
    const remoteDocuments = !docsRes.error
      ? ((docsRes.data || []) as DbDocumentRow[]).map(dbToDocument)
      : [];
    const remoteWishlistItems = !wishlistRes.error
      ? ((wishlistRes.data || []) as DbWishlistRow[]).map(dbToWishlist)
      : [];

    await mergeCloudRecords({
      remoteProfile,
      remoteBikes,
      remoteFuelLogs,
      remoteSnapshots,
      remoteServiceItems,
      remoteServiceVisits,
      remoteExpenses,
      remoteDocuments,
      remoteWishlistItems,
      syncedAtMs: Date.now(),
    });

    const pulled =
      remoteBikes.length +
      remoteFuelLogs.length +
      remoteSnapshots.length +
      remoteServiceItems.length +
      remoteServiceVisits.length +
      remoteExpenses.length +
      remoteDocuments.length +
      remoteWishlistItems.length;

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
