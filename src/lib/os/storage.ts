import { buildDefaultServiceTemplates } from "./stats";
import type {
  Bike,
  DocumentRecord,
  Expense,
  ExpenseCategory,
  ExpenseSource,
  FuelLog,
  PdiSnapshot,
  ServiceItem,
  ServiceVisit,
  SyncEntityType,
  SyncOperation,
  SyncOutboxItem,
  UserProfile,
  WishlistItem,
} from "./types";

const DB_NAME = "tripmeter-os-db";
const DB_VERSION = 2;

const STORE_PROFILE = "profile";
const STORE_BIKES = "bikes";
const STORE_FUEL_LOGS = "fuel_logs";
const STORE_PDI_SNAPSHOTS = "pdi_snapshots";
const STORE_OUTBOX = "sync_outbox";
const STORE_SERVICE_ITEMS = "service_items";
const STORE_SERVICE_VISITS = "service_visits";
const STORE_EXPENSES = "expenses";
const STORE_DOCUMENTS = "documents";
const STORE_WISHLIST = "wishlist_items";

const FALLBACK_KEY = "tripmeter_os_fallback_v1";

interface FallbackStore {
  profile: UserProfile | null;
  bikes: Record<string, Bike>;
  fuelLogs: Record<string, FuelLog>;
  pdiSnapshots: Record<string, PdiSnapshot>;
  outbox: Record<string, SyncOutboxItem>;
  serviceItems?: Record<string, ServiceItem>;
  serviceVisits?: Record<string, ServiceVisit>;
  expenses?: Record<string, Expense>;
  documents?: Record<string, DocumentRecord>;
  wishlistItems?: Record<string, WishlistItem>;
}

function hasIndexedDb(): boolean {
  return typeof window !== "undefined" && typeof indexedDB !== "undefined";
}

function generateUuid(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.getRandomValues === "function"
  ) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 16; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0"));
  return `${hex.slice(0, 4).join("")}-${hex.slice(4, 6).join("")}-${hex.slice(6, 8).join("")}-${hex.slice(8, 10).join("")}-${hex.slice(10, 16).join("")}`;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function normalizeUuid(id: string, remap: Map<string, string>): string {
  if (UUID_REGEX.test(id)) return id;
  const existing = remap.get(id);
  if (existing) return existing;
  const fresh = generateUuid();
  remap.set(id, fresh);
  return fresh;
}

function emptyFallback(): FallbackStore {
  return {
    profile: null,
    bikes: {},
    fuelLogs: {},
    pdiSnapshots: {},
    outbox: {},
    serviceItems: {},
    serviceVisits: {},
    expenses: {},
    documents: {},
    wishlistItems: {},
  };
}

function readFallback(): FallbackStore {
  if (typeof window === "undefined") return emptyFallback();
  try {
    const raw = window.localStorage.getItem(FALLBACK_KEY);
    if (!raw) return emptyFallback();
    return { ...emptyFallback(), ...(JSON.parse(raw) as FallbackStore) };
  } catch {
    return emptyFallback();
  }
}

function writeFallback(data: FallbackStore): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(FALLBACK_KEY, JSON.stringify(data));
  } catch {
    // Storage quota exceeded
  }
}

function ensureBikeIndexedStore(db: IDBDatabase, name: string) {
  if (!db.objectStoreNames.contains(name)) {
    const store = db.createObjectStore(name, { keyPath: "id" });
    store.createIndex("by_bike_id", "bikeId", { unique: false });
  }
}

function openOsDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!hasIndexedDb()) {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);

    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_PROFILE)) {
        db.createObjectStore(STORE_PROFILE, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORE_BIKES)) {
        db.createObjectStore(STORE_BIKES, { keyPath: "id" });
      }
      ensureBikeIndexedStore(db, STORE_FUEL_LOGS);
      ensureBikeIndexedStore(db, STORE_PDI_SNAPSHOTS);
      ensureBikeIndexedStore(db, STORE_SERVICE_ITEMS);
      ensureBikeIndexedStore(db, STORE_SERVICE_VISITS);
      ensureBikeIndexedStore(db, STORE_EXPENSES);
      ensureBikeIndexedStore(db, STORE_DOCUMENTS);
      ensureBikeIndexedStore(db, STORE_WISHLIST);
      if (!db.objectStoreNames.contains(STORE_OUTBOX)) {
        db.createObjectStore(STORE_OUTBOX, { keyPath: "id" });
      }
    };

    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGetAll<T>(storeName: string): Promise<T[]> {
  const db = await openOsDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readonly");
    const store = tx.objectStore(storeName);
    const req = store.getAll();
    req.onsuccess = () => resolve((req.result || []) as T[]);
    req.onerror = () => reject(req.error);
  });
}

async function idbGet<T>(storeName: string, key: string): Promise<T | null> {
  const db = await openOsDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readonly");
    const store = tx.objectStore(storeName);
    const req = store.get(key);
    req.onsuccess = () => resolve((req.result as T) || null);
    req.onerror = () => reject(req.error);
  });
}

async function idbPut<T>(storeName: string, value: T): Promise<void> {
  const db = await openOsDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    const store = tx.objectStore(storeName);
    const req = store.put(value);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

async function idbDelete(storeName: string, key: string): Promise<void> {
  const db = await openOsDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    const store = tx.objectStore(storeName);
    const req = store.delete(key);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

async function getRawAll<T>(
  storeName: string,
  fallbackMap: (fb: FallbackStore) => Record<string, T>,
): Promise<T[]> {
  try {
    return await idbGetAll<T>(storeName);
  } catch {
    return Object.values(fallbackMap(readFallback()));
  }
}

async function putRaw<T>(
  storeName: string,
  item: T,
  fallbackWriter: (fb: FallbackStore) => void,
): Promise<void> {
  try {
    await idbPut(storeName, item);
  } catch {
    const fb = readFallback();
    fallbackWriter(fb);
    writeFallback(fb);
  }
}

async function enqueueOutbox(
  entityType: SyncEntityType,
  entityId: string,
  operation: SyncOperation,
  payload: unknown,
): Promise<void> {
  const item: SyncOutboxItem = {
    id: `${entityType}:${entityId}`,
    entityType,
    entityId,
    operation,
    payload,
    createdAt: Date.now(),
    retryCount: 0,
  };
  await putRaw(STORE_OUTBOX, item, (fb) => {
    fb.outbox[item.id] = item;
  });
}

interface BaseBikeEntity {
  id: string;
  bikeId: string;
  userId: string;
  createdAt: number;
  updatedAt: number;
  deletedAt?: number | null;
}

async function listBikeEntities<T extends BaseBikeEntity>(
  storeName: string,
  fallbackMap: (fb: FallbackStore) => Record<string, T>,
  bikeId?: string,
): Promise<T[]> {
  const all = await getRawAll<T>(storeName, fallbackMap);
  return all.filter(
    (item) => !item.deletedAt && (!bikeId || item.bikeId === bikeId),
  );
}

async function saveBikeEntity<T extends BaseBikeEntity>(
  storeName: string,
  entityType: SyncEntityType,
  fallbackMap: (fb: FallbackStore) => Record<string, T>,
  input: Omit<T, "id" | "userId" | "createdAt" | "updatedAt"> & {
    id?: string;
    createdAt?: number;
  },
): Promise<T> {
  const profile = await ensureGuestProfile();
  const now = Date.now();
  let existing: T | null = null;
  if (input.id) {
    try {
      existing = await idbGet<T>(storeName, input.id);
    } catch {
      existing = fallbackMap(readFallback())[input.id] || null;
    }
  }

  const record = {
    ...input,
    id: input.id || generateUuid(),
    userId: profile.id,
    createdAt: existing?.createdAt ?? input.createdAt ?? now,
    updatedAt: now,
    deletedAt: null,
  } as T;

  await putRaw(storeName, record, (fb) => {
    fallbackMap(fb)[record.id] = record;
  });
  await enqueueOutbox(entityType, record.id, "upsert", record);
  return record;
}

async function deleteBikeEntity<T extends BaseBikeEntity>(
  storeName: string,
  entityType: SyncEntityType,
  fallbackMap: (fb: FallbackStore) => Record<string, T>,
  id: string,
): Promise<void> {
  let existing: T | null = null;
  try {
    existing = await idbGet<T>(storeName, id);
  } catch {
    existing = fallbackMap(readFallback())[id] || null;
  }
  if (!existing) return;

  const tombstoned: T = {
    ...existing,
    deletedAt: Date.now(),
    updatedAt: Date.now(),
  };

  await putRaw(storeName, tombstoned, (fb) => {
    fallbackMap(fb)[id] = tombstoned;
  });
  await enqueueOutbox(entityType, id, "delete", {
    id,
    deletedAt: tombstoned.deletedAt,
  });
}

export async function ensureGuestProfile(): Promise<UserProfile> {
  const now = Date.now();
  const existing = await getRawAll<UserProfile>(STORE_PROFILE, (fb) =>
    fb.profile ? { [fb.profile.id]: fb.profile } : {},
  );
  if (existing.length > 0) return existing[0];

  const guest: UserProfile = {
    id: generateUuid(),
    displayName: "Rider",
    currency: "INR",
    distanceUnit: "km",
    volumeUnit: "L",
    accountMode: "guest",
    createdAt: now,
    updatedAt: now,
  };
  await putRaw(STORE_PROFILE, guest, (fb) => {
    fb.profile = guest;
  });
  return guest;
}

export async function updateUserProfile(
  patch: Partial<Omit<UserProfile, "id" | "createdAt">>,
): Promise<UserProfile> {
  const current = await ensureGuestProfile();
  const updated: UserProfile = {
    ...current,
    ...patch,
    updatedAt: Date.now(),
  };
  await putRaw(STORE_PROFILE, updated, (fb) => {
    fb.profile = updated;
  });
  await enqueueOutbox("profile", updated.id, "upsert", updated);
  return updated;
}

export async function listBikes(includeArchived = false): Promise<Bike[]> {
  const bikes = await getRawAll<Bike>(STORE_BIKES, (fb) => fb.bikes);
  return bikes
    .filter((b) => !b.deletedAt && (includeArchived || b.status === "active"))
    .sort((a, b) => b.createdAt - a.createdAt);
}

export async function getBike(id: string): Promise<Bike | null> {
  try {
    const bike = await idbGet<Bike>(STORE_BIKES, id);
    return bike && !bike.deletedAt ? bike : null;
  } catch {
    const bike = readFallback().bikes[id];
    return bike && !bike.deletedAt ? bike : null;
  }
}

export async function saveBike(
  input: Omit<Bike, "id" | "userId" | "createdAt" | "updatedAt"> & {
    id?: string;
    createdAt?: number;
  },
): Promise<Bike> {
  const profile = await ensureGuestProfile();
  const now = Date.now();
  const existing = input.id ? await getBike(input.id) : null;

  const bike: Bike = {
    ...input,
    id: input.id || generateUuid(),
    userId: profile.id,
    createdAt: existing?.createdAt ?? input.createdAt ?? now,
    updatedAt: now,
    deletedAt: null,
  };

  await putRaw(STORE_BIKES, bike, (fb) => {
    fb.bikes[bike.id] = bike;
  });
  await enqueueOutbox("bike", bike.id, "upsert", bike);

  if (!profile.activeBikeId && bike.status === "active") {
    await updateUserProfile({ activeBikeId: bike.id });
  }

  return bike;
}

export async function deleteBike(id: string): Promise<void> {
  const existing = await getBike(id);
  if (!existing) return;

  const tombstoned: Bike = {
    ...existing,
    deletedAt: Date.now(),
    updatedAt: Date.now(),
  };

  await putRaw(STORE_BIKES, tombstoned, (fb) => {
    fb.bikes[id] = tombstoned;
  });
  await enqueueOutbox("bike", id, "delete", {
    id,
    deletedAt: tombstoned.deletedAt,
  });

  const profile = await ensureGuestProfile();
  if (profile.activeBikeId === id) {
    const remaining = await listBikes();
    await updateUserProfile({ activeBikeId: remaining[0]?.id });
  }
}

async function syncLinkedExpense(params: {
  bikeId: string;
  source: ExpenseSource;
  sourceId: string;
  category: ExpenseCategory;
  amount: number;
  spentAt: number;
  odometerKm?: number;
  note?: string;
  receiptPhotoDataUrl?: string;
}): Promise<void> {
  const existing = (await listExpenses(params.bikeId)).find(
    (e) => e.source === params.source && e.sourceId === params.sourceId,
  );
  await saveExpense({
    id: existing?.id,
    createdAt: existing?.createdAt,
    bikeId: params.bikeId,
    spentAt: params.spentAt,
    odometerKm: params.odometerKm,
    category: params.category,
    amount: params.amount,
    note: params.note,
    receiptPhotoDataUrl: params.receiptPhotoDataUrl,
    source: params.source,
    sourceId: params.sourceId,
  });
}

async function deleteLinkedExpense(
  source: ExpenseSource,
  sourceId: string,
): Promise<void> {
  const all = await listExpenses();
  const match = all.find((e) => e.source === source && e.sourceId === sourceId);
  if (match) {
    await deleteExpense(match.id);
  }
}

export async function listFuelLogs(bikeId?: string): Promise<FuelLog[]> {
  const list = await listBikeEntities<FuelLog>(
    STORE_FUEL_LOGS,
    (fb) => fb.fuelLogs,
    bikeId,
  );
  return list.sort(
    (a, b) => b.odometerKm - a.odometerKm || b.loggedAt - a.loggedAt,
  );
}

export async function saveFuelLog(
  input: Omit<FuelLog, "id" | "userId" | "createdAt" | "updatedAt"> & {
    id?: string;
    createdAt?: number;
  },
): Promise<FuelLog> {
  const log = await saveBikeEntity<FuelLog>(
    STORE_FUEL_LOGS,
    "fuel_log",
    (fb) => fb.fuelLogs,
    input,
  );

  await syncLinkedExpense({
    bikeId: log.bikeId,
    source: "fuel",
    sourceId: log.id,
    category: "fuel",
    amount: log.totalCost,
    spentAt: log.loggedAt,
    odometerKm: log.odometerKm,
    note: `${log.litres} L @ ${log.pricePerLitre}/L${log.stationName ? ` · ${log.stationName}` : ""}`,
  });

  return log;
}

export async function deleteFuelLog(id: string): Promise<void> {
  await deleteBikeEntity<FuelLog>(
    STORE_FUEL_LOGS,
    "fuel_log",
    (fb) => fb.fuelLogs,
    id,
  );
  await deleteLinkedExpense("fuel", id);
}

export async function listServiceItems(
  bikeId?: string,
): Promise<ServiceItem[]> {
  const list = await listBikeEntities<ServiceItem>(
    STORE_SERVICE_ITEMS,
    (fb) => {
      fb.serviceItems = fb.serviceItems || {};
      return fb.serviceItems;
    },
    bikeId,
  );
  return list.sort((a, b) => a.createdAt - b.createdAt);
}

export async function saveServiceItem(
  input: Omit<ServiceItem, "id" | "userId" | "createdAt" | "updatedAt"> & {
    id?: string;
    createdAt?: number;
  },
): Promise<ServiceItem> {
  return saveBikeEntity<ServiceItem>(
    STORE_SERVICE_ITEMS,
    "service_item",
    (fb) => {
      fb.serviceItems = fb.serviceItems || {};
      return fb.serviceItems;
    },
    input,
  );
}

export async function deleteServiceItem(id: string): Promise<void> {
  return deleteBikeEntity<ServiceItem>(
    STORE_SERVICE_ITEMS,
    "service_item",
    (fb) => {
      fb.serviceItems = fb.serviceItems || {};
      return fb.serviceItems;
    },
    id,
  );
}

export async function seedDefaultServiceItems(
  bike: Bike,
  firstFreeServiceNote?: string,
): Promise<ServiceItem[]> {
  const existing = await listServiceItems(bike.id);
  if (existing.length > 0) return existing;

  const templates = buildDefaultServiceTemplates(bike, firstFreeServiceNote);
  const created: ServiceItem[] = [];
  for (const tpl of templates) {
    created.push(
      await saveServiceItem({
        bikeId: bike.id,
        name: tpl.name,
        intervalKm: tpl.intervalKm,
        intervalDays: tpl.intervalDays,
        lastDoneOdometerKm: tpl.lastDoneOdometerKm,
        lastDoneDate: tpl.lastDoneDate,
      }),
    );
  }
  return created;
}

export async function listServiceVisits(
  bikeId?: string,
): Promise<ServiceVisit[]> {
  const list = await listBikeEntities<ServiceVisit>(
    STORE_SERVICE_VISITS,
    (fb) => {
      fb.serviceVisits = fb.serviceVisits || {};
      return fb.serviceVisits;
    },
    bikeId,
  );
  return list.sort(
    (a, b) =>
      b.odometerKm - a.odometerKm || b.visitDate.localeCompare(a.visitDate),
  );
}

export async function saveServiceVisit(
  input: Omit<ServiceVisit, "id" | "userId" | "createdAt" | "updatedAt"> & {
    id?: string;
    createdAt?: number;
  },
): Promise<ServiceVisit> {
  const visit = await saveBikeEntity<ServiceVisit>(
    STORE_SERVICE_VISITS,
    "service_visit",
    (fb) => {
      fb.serviceVisits = fb.serviceVisits || {};
      return fb.serviceVisits;
    },
    input,
  );

  const items = await listServiceItems(visit.bikeId);
  for (const item of items) {
    if (visit.itemsDone.includes(item.id)) {
      await saveServiceItem({
        ...item,
        lastDoneOdometerKm: Math.max(
          item.lastDoneOdometerKm ?? 0,
          visit.odometerKm,
        ),
        lastDoneDate: visit.visitDate,
      });
    }
  }

  const spentAt = new Date(visit.visitDate).getTime() || Date.now();
  await syncLinkedExpense({
    bikeId: visit.bikeId,
    source: "service",
    sourceId: visit.id,
    category: "service",
    amount: visit.totalCost,
    spentAt,
    odometerKm: visit.odometerKm,
    note: visit.workshopName
      ? `Service at ${visit.workshopName}`
      : "Service visit",
    receiptPhotoDataUrl: visit.billPhotoDataUrl,
  });

  return visit;
}

export async function deleteServiceVisit(id: string): Promise<void> {
  await deleteBikeEntity<ServiceVisit>(
    STORE_SERVICE_VISITS,
    "service_visit",
    (fb) => {
      fb.serviceVisits = fb.serviceVisits || {};
      return fb.serviceVisits;
    },
    id,
  );
  await deleteLinkedExpense("service", id);
}

export async function listExpenses(bikeId?: string): Promise<Expense[]> {
  const list = await listBikeEntities<Expense>(
    STORE_EXPENSES,
    (fb) => {
      fb.expenses = fb.expenses || {};
      return fb.expenses;
    },
    bikeId,
  );
  return list.sort((a, b) => b.spentAt - a.spentAt);
}

export async function saveExpense(
  input: Omit<Expense, "id" | "userId" | "createdAt" | "updatedAt"> & {
    id?: string;
    createdAt?: number;
  },
): Promise<Expense> {
  return saveBikeEntity<Expense>(
    STORE_EXPENSES,
    "expense",
    (fb) => {
      fb.expenses = fb.expenses || {};
      return fb.expenses;
    },
    input,
  );
}

export async function deleteExpense(id: string): Promise<void> {
  return deleteBikeEntity<Expense>(
    STORE_EXPENSES,
    "expense",
    (fb) => {
      fb.expenses = fb.expenses || {};
      return fb.expenses;
    },
    id,
  );
}

export async function backfillFuelExpenses(bikeId: string): Promise<void> {
  const [logs, expenses] = await Promise.all([
    listFuelLogs(bikeId),
    listExpenses(bikeId),
  ]);
  const linkedFuelIds = new Set(
    expenses
      .filter((e) => e.source === "fuel" && e.sourceId)
      .map((e) => e.sourceId as string),
  );
  for (const log of logs) {
    if (!linkedFuelIds.has(log.id)) {
      await syncLinkedExpense({
        bikeId: log.bikeId,
        source: "fuel",
        sourceId: log.id,
        category: "fuel",
        amount: log.totalCost,
        spentAt: log.loggedAt,
        odometerKm: log.odometerKm,
        note: `${log.litres} L @ ${log.pricePerLitre}/L${log.stationName ? ` · ${log.stationName}` : ""}`,
      });
    }
  }
}

export async function listDocuments(
  bikeId?: string,
): Promise<DocumentRecord[]> {
  const list = await listBikeEntities<DocumentRecord>(
    STORE_DOCUMENTS,
    (fb) => {
      fb.documents = fb.documents || {};
      return fb.documents;
    },
    bikeId,
  );
  return list.sort((a, b) =>
    (a.expiryDate || "9999-12-31").localeCompare(b.expiryDate || "9999-12-31"),
  );
}

export async function saveDocument(
  input: Omit<DocumentRecord, "id" | "userId" | "createdAt" | "updatedAt"> & {
    id?: string;
    createdAt?: number;
  },
): Promise<DocumentRecord> {
  return saveBikeEntity<DocumentRecord>(
    STORE_DOCUMENTS,
    "document",
    (fb) => {
      fb.documents = fb.documents || {};
      return fb.documents;
    },
    input,
  );
}

export async function deleteDocument(id: string): Promise<void> {
  return deleteBikeEntity<DocumentRecord>(
    STORE_DOCUMENTS,
    "document",
    (fb) => {
      fb.documents = fb.documents || {};
      return fb.documents;
    },
    id,
  );
}

export async function listWishlistItems(
  bikeId?: string,
): Promise<WishlistItem[]> {
  const list = await listBikeEntities<WishlistItem>(
    STORE_WISHLIST,
    (fb) => {
      fb.wishlistItems = fb.wishlistItems || {};
      return fb.wishlistItems;
    },
    bikeId,
  );
  return list.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function saveWishlistItem(
  input: Omit<WishlistItem, "id" | "userId" | "createdAt" | "updatedAt"> & {
    id?: string;
    createdAt?: number;
  },
): Promise<WishlistItem> {
  const item = await saveBikeEntity<WishlistItem>(
    STORE_WISHLIST,
    "wishlist_item",
    (fb) => {
      fb.wishlistItems = fb.wishlistItems || {};
      return fb.wishlistItems;
    },
    input,
  );

  if (
    (item.status === "bought" || item.status === "installed") &&
    item.actualPrice &&
    item.actualPrice > 0
  ) {
    await syncLinkedExpense({
      bikeId: item.bikeId,
      source: "wishlist",
      sourceId: item.id,
      category: "accessories",
      amount: item.actualPrice,
      spentAt: Date.now(),
      note: item.name,
    });
  } else if (item.status === "wishlist" || item.status === "ordered") {
    await deleteLinkedExpense("wishlist", item.id);
  }

  return item;
}

export async function deleteWishlistItem(id: string): Promise<void> {
  await deleteBikeEntity<WishlistItem>(
    STORE_WISHLIST,
    "wishlist_item",
    (fb) => {
      fb.wishlistItems = fb.wishlistItems || {};
      return fb.wishlistItems;
    },
    id,
  );
  await deleteLinkedExpense("wishlist", id);
}

export async function savePdiSnapshot(
  input: Omit<PdiSnapshot, "id" | "userId" | "updatedAt"> & { id?: string },
): Promise<PdiSnapshot> {
  const profile = await ensureGuestProfile();
  const snapshot: PdiSnapshot = {
    ...input,
    id: input.id || generateUuid(),
    userId: profile.id,
    updatedAt: Date.now(),
  };

  await putRaw(STORE_PDI_SNAPSHOTS, snapshot, (fb) => {
    fb.pdiSnapshots[snapshot.id] = snapshot;
  });
  await enqueueOutbox("pdi_snapshot", snapshot.id, "upsert", snapshot);
  return snapshot;
}

export async function listPdiSnapshots(
  bikeId?: string,
): Promise<PdiSnapshot[]> {
  const snaps = await getRawAll<PdiSnapshot>(
    STORE_PDI_SNAPSHOTS,
    (fb) => fb.pdiSnapshots,
  );
  return snaps
    .filter((s) => !bikeId || s.bikeId === bikeId)
    .sort((a, b) => b.completedAt - a.completedAt);
}

export async function listSyncOutbox(): Promise<SyncOutboxItem[]> {
  return getRawAll<SyncOutboxItem>(STORE_OUTBOX, (fb) => fb.outbox);
}

export async function removeSyncOutboxItem(id: string): Promise<void> {
  try {
    await idbDelete(STORE_OUTBOX, id);
  } catch {
    const fb = readFallback();
    delete fb.outbox[id];
    writeFallback(fb);
  }
}

export async function updateSyncOutboxItem(
  item: SyncOutboxItem,
): Promise<void> {
  await putRaw(STORE_OUTBOX, item, (fb) => {
    fb.outbox[item.id] = item;
  });
}

async function claimStoreRecords<T extends BaseBikeEntity>(
  storeName: string,
  entityType: SyncEntityType,
  fallbackMap: (fb: FallbackStore) => Record<string, T>,
  cloudUserId: string,
  idRemap: Map<string, string>,
): Promise<void> {
  const records = await getRawAll<T>(storeName, fallbackMap);
  for (const record of records) {
    const nextId = normalizeUuid(record.id, idRemap);
    const nextBikeId = normalizeUuid(record.bikeId, idRemap);
    const updated: T = {
      ...record,
      id: nextId,
      bikeId: nextBikeId,
      userId: cloudUserId,
    };
    if (nextId !== record.id) {
      try {
        await idbDelete(storeName, record.id);
      } catch {
        const fb = readFallback();
        delete fallbackMap(fb)[record.id];
        writeFallback(fb);
      }
    }
    await putRaw(storeName, updated, (fb) => {
      fallbackMap(fb)[updated.id] = updated;
    });
    await enqueueOutbox(
      entityType,
      updated.id,
      updated.deletedAt ? "delete" : "upsert",
      updated,
    );
  }
}

export async function claimGuestWorkspaceForCloudUser(
  cloudUserId: string,
  cloudEmail?: string,
  cloudDisplayName?: string,
): Promise<UserProfile> {
  const current = await ensureGuestProfile();
  const idRemap = new Map<string, string>();
  const now = Date.now();

  const allBikes = await getRawAll<Bike>(STORE_BIKES, (fb) => fb.bikes);
  for (const bike of allBikes) {
    const nextBikeId = normalizeUuid(bike.id, idRemap);
    const updatedBike: Bike = {
      ...bike,
      id: nextBikeId,
      userId: cloudUserId,
    };
    if (nextBikeId !== bike.id) {
      try {
        await idbDelete(STORE_BIKES, bike.id);
      } catch {
        const fb = readFallback();
        delete fb.bikes[bike.id];
        writeFallback(fb);
      }
    }
    await putRaw(STORE_BIKES, updatedBike, (fb) => {
      fb.bikes[updatedBike.id] = updatedBike;
    });
    await enqueueOutbox(
      "bike",
      updatedBike.id,
      updatedBike.deletedAt ? "delete" : "upsert",
      updatedBike,
    );
  }

  await claimStoreRecords<FuelLog>(
    STORE_FUEL_LOGS,
    "fuel_log",
    (fb) => fb.fuelLogs,
    cloudUserId,
    idRemap,
  );
  await claimStoreRecords<ServiceItem>(
    STORE_SERVICE_ITEMS,
    "service_item",
    (fb) => {
      fb.serviceItems = fb.serviceItems || {};
      return fb.serviceItems;
    },
    cloudUserId,
    idRemap,
  );
  await claimStoreRecords<ServiceVisit>(
    STORE_SERVICE_VISITS,
    "service_visit",
    (fb) => {
      fb.serviceVisits = fb.serviceVisits || {};
      return fb.serviceVisits;
    },
    cloudUserId,
    idRemap,
  );
  await claimStoreRecords<Expense>(
    STORE_EXPENSES,
    "expense",
    (fb) => {
      fb.expenses = fb.expenses || {};
      return fb.expenses;
    },
    cloudUserId,
    idRemap,
  );
  await claimStoreRecords<DocumentRecord>(
    STORE_DOCUMENTS,
    "document",
    (fb) => {
      fb.documents = fb.documents || {};
      return fb.documents;
    },
    cloudUserId,
    idRemap,
  );
  await claimStoreRecords<WishlistItem>(
    STORE_WISHLIST,
    "wishlist_item",
    (fb) => {
      fb.wishlistItems = fb.wishlistItems || {};
      return fb.wishlistItems;
    },
    cloudUserId,
    idRemap,
  );

  const allSnaps = await getRawAll<PdiSnapshot>(
    STORE_PDI_SNAPSHOTS,
    (fb) => fb.pdiSnapshots,
  );
  for (const snap of allSnaps) {
    const nextSnapId = normalizeUuid(snap.id, idRemap);
    const nextBikeId = normalizeUuid(snap.bikeId, idRemap);
    const updatedSnap: PdiSnapshot = {
      ...snap,
      id: nextSnapId,
      bikeId: nextBikeId,
      userId: cloudUserId,
    };
    if (nextSnapId !== snap.id) {
      try {
        await idbDelete(STORE_PDI_SNAPSHOTS, snap.id);
      } catch {
        const fb = readFallback();
        delete fb.pdiSnapshots[snap.id];
        writeFallback(fb);
      }
    }
    await putRaw(STORE_PDI_SNAPSHOTS, updatedSnap, (fb) => {
      fb.pdiSnapshots[updatedSnap.id] = updatedSnap;
    });
    await enqueueOutbox("pdi_snapshot", updatedSnap.id, "upsert", updatedSnap);
  }

  const nextActiveBikeId = current.activeBikeId
    ? normalizeUuid(current.activeBikeId, idRemap)
    : undefined;

  const syncedProfile: UserProfile = {
    ...current,
    id: cloudUserId,
    email: cloudEmail || current.email,
    displayName:
      current.displayName === "Rider" && cloudDisplayName
        ? cloudDisplayName
        : current.displayName,
    activeBikeId: nextActiveBikeId,
    accountMode: "synced",
    updatedAt: now,
  };

  if (current.id !== cloudUserId) {
    try {
      await idbDelete(STORE_PROFILE, current.id);
    } catch {
      // ignore
    }
  }
  await putRaw(STORE_PROFILE, syncedProfile, (fb) => {
    fb.profile = syncedProfile;
  });
  await enqueueOutbox("profile", syncedProfile.id, "upsert", syncedProfile);

  return syncedProfile;
}

async function mergeEntityList<T extends { id: string; updatedAt: number }>(
  storeName: string,
  fallbackMap: (fb: FallbackStore) => Record<string, T>,
  remotes: T[],
): Promise<void> {
  if (remotes.length === 0) return;
  const locals = await getRawAll<T>(storeName, fallbackMap);
  const localMap = new Map(locals.map((item) => [item.id, item]));
  for (const remote of remotes) {
    const local = localMap.get(remote.id);
    if (!local || remote.updatedAt > local.updatedAt) {
      await putRaw(storeName, remote, (fb) => {
        fallbackMap(fb)[remote.id] = remote;
      });
    }
  }
}

export async function mergeCloudRecords(params: {
  remoteProfile?: UserProfile | null;
  remoteBikes: Bike[];
  remoteFuelLogs: FuelLog[];
  remoteSnapshots: PdiSnapshot[];
  remoteServiceItems?: ServiceItem[];
  remoteServiceVisits?: ServiceVisit[];
  remoteExpenses?: Expense[];
  remoteDocuments?: DocumentRecord[];
  remoteWishlistItems?: WishlistItem[];
  syncedAtMs: number;
}): Promise<void> {
  const localProfile = await ensureGuestProfile();

  await mergeEntityList<Bike>(
    STORE_BIKES,
    (fb) => fb.bikes,
    params.remoteBikes,
  );
  await mergeEntityList<FuelLog>(
    STORE_FUEL_LOGS,
    (fb) => fb.fuelLogs,
    params.remoteFuelLogs,
  );
  await mergeEntityList<PdiSnapshot>(
    STORE_PDI_SNAPSHOTS,
    (fb) => fb.pdiSnapshots,
    params.remoteSnapshots,
  );
  await mergeEntityList<ServiceItem>(
    STORE_SERVICE_ITEMS,
    (fb) => {
      fb.serviceItems = fb.serviceItems || {};
      return fb.serviceItems;
    },
    params.remoteServiceItems || [],
  );
  await mergeEntityList<ServiceVisit>(
    STORE_SERVICE_VISITS,
    (fb) => {
      fb.serviceVisits = fb.serviceVisits || {};
      return fb.serviceVisits;
    },
    params.remoteServiceVisits || [],
  );
  await mergeEntityList<Expense>(
    STORE_EXPENSES,
    (fb) => {
      fb.expenses = fb.expenses || {};
      return fb.expenses;
    },
    params.remoteExpenses || [],
  );
  await mergeEntityList<DocumentRecord>(
    STORE_DOCUMENTS,
    (fb) => {
      fb.documents = fb.documents || {};
      return fb.documents;
    },
    params.remoteDocuments || [],
  );
  await mergeEntityList<WishlistItem>(
    STORE_WISHLIST,
    (fb) => {
      fb.wishlistItems = fb.wishlistItems || {};
      return fb.wishlistItems;
    },
    params.remoteWishlistItems || [],
  );

  const mergedProfile: UserProfile =
    params.remoteProfile &&
    params.remoteProfile.updatedAt > localProfile.updatedAt
      ? {
          ...params.remoteProfile,
          accountMode: "synced",
          lastSyncedAt: params.syncedAtMs,
        }
      : {
          ...localProfile,
          accountMode: "synced",
          lastSyncedAt: params.syncedAtMs,
        };

  await putRaw(STORE_PROFILE, mergedProfile, (fb) => {
    fb.profile = mergedProfile;
  });
}

export async function switchLocalProfileToGuest(): Promise<UserProfile> {
  const current = await ensureGuestProfile();
  const updated: UserProfile = {
    ...current,
    accountMode: "guest",
    email: undefined,
    updatedAt: Date.now(),
  };
  await putRaw(STORE_PROFILE, updated, (fb) => {
    fb.profile = updated;
  });
  return updated;
}

export function formatCurrency(amount: number, currency = "INR"): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}
