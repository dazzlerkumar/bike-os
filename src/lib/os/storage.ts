import type {
  Bike,
  FuelLog,
  PdiSnapshot,
  SyncEntityType,
  SyncOperation,
  SyncOutboxItem,
  UserProfile,
} from "./types";

const DB_NAME = "tripmeter-os-db";
const DB_VERSION = 1;

const STORE_PROFILE = "profile";
const STORE_BIKES = "bikes";
const STORE_FUEL_LOGS = "fuel_logs";
const STORE_PDI_SNAPSHOTS = "pdi_snapshots";
const STORE_OUTBOX = "sync_outbox";

const FALLBACK_KEY = "tripmeter_os_fallback_v1";

interface FallbackStore {
  profile: UserProfile | null;
  bikes: Record<string, Bike>;
  fuelLogs: Record<string, FuelLog>;
  pdiSnapshots: Record<string, PdiSnapshot>;
  outbox: Record<string, SyncOutboxItem>;
}

function hasIndexedDb(): boolean {
  return typeof window !== "undefined" && typeof indexedDB !== "undefined";
}

function createId(prefix: string): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function readFallback(): FallbackStore {
  if (typeof window === "undefined") {
    return {
      profile: null,
      bikes: {},
      fuelLogs: {},
      pdiSnapshots: {},
      outbox: {},
    };
  }
  try {
    const raw = window.localStorage.getItem(FALLBACK_KEY);
    if (!raw) {
      return {
        profile: null,
        bikes: {},
        fuelLogs: {},
        pdiSnapshots: {},
        outbox: {},
      };
    }
    return JSON.parse(raw) as FallbackStore;
  } catch {
    return {
      profile: null,
      bikes: {},
      fuelLogs: {},
      pdiSnapshots: {},
      outbox: {},
    };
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
      if (!db.objectStoreNames.contains(STORE_FUEL_LOGS)) {
        const fuelStore = db.createObjectStore(STORE_FUEL_LOGS, {
          keyPath: "id",
        });
        fuelStore.createIndex("by_bike_id", "bikeId", { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_PDI_SNAPSHOTS)) {
        const snapStore = db.createObjectStore(STORE_PDI_SNAPSHOTS, {
          keyPath: "id",
        });
        snapStore.createIndex("by_bike_id", "bikeId", { unique: false });
      }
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
  try {
    await idbPut(STORE_OUTBOX, item);
  } catch {
    const fb = readFallback();
    fb.outbox[item.id] = item;
    writeFallback(fb);
  }
}

export async function ensureGuestProfile(): Promise<UserProfile> {
  const now = Date.now();
  try {
    const profiles = await idbGetAll<UserProfile>(STORE_PROFILE);
    if (profiles.length > 0) {
      return profiles[0];
    }
    const guest: UserProfile = {
      id: createId("guest"),
      displayName: "Rider",
      currency: "INR",
      distanceUnit: "km",
      volumeUnit: "L",
      accountMode: "guest",
      createdAt: now,
      updatedAt: now,
    };
    await idbPut(STORE_PROFILE, guest);
    return guest;
  } catch {
    const fb = readFallback();
    if (fb.profile) return fb.profile;
    const guest: UserProfile = {
      id: createId("guest"),
      displayName: "Rider",
      currency: "INR",
      distanceUnit: "km",
      volumeUnit: "L",
      accountMode: "guest",
      createdAt: now,
      updatedAt: now,
    };
    fb.profile = guest;
    writeFallback(fb);
    return guest;
  }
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
  try {
    await idbPut(STORE_PROFILE, updated);
  } catch {
    const fb = readFallback();
    fb.profile = updated;
    writeFallback(fb);
  }
  await enqueueOutbox("profile", updated.id, "upsert", updated);
  return updated;
}

export async function listBikes(includeArchived = false): Promise<Bike[]> {
  let bikes: Bike[] = [];
  try {
    bikes = await idbGetAll<Bike>(STORE_BIKES);
  } catch {
    bikes = Object.values(readFallback().bikes);
  }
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
    id: input.id || createId("bike"),
    userId: profile.id,
    createdAt: existing?.createdAt ?? input.createdAt ?? now,
    updatedAt: now,
    deletedAt: null,
  };

  try {
    await idbPut(STORE_BIKES, bike);
  } catch {
    const fb = readFallback();
    fb.bikes[bike.id] = bike;
    writeFallback(fb);
  }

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

  try {
    await idbPut(STORE_BIKES, tombstoned);
  } catch {
    const fb = readFallback();
    fb.bikes[id] = tombstoned;
    writeFallback(fb);
  }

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

export async function listFuelLogs(bikeId?: string): Promise<FuelLog[]> {
  let logs: FuelLog[] = [];
  try {
    logs = await idbGetAll<FuelLog>(STORE_FUEL_LOGS);
  } catch {
    logs = Object.values(readFallback().fuelLogs);
  }
  return logs
    .filter((l) => !l.deletedAt && (!bikeId || l.bikeId === bikeId))
    .sort((a, b) => b.odometerKm - a.odometerKm || b.loggedAt - a.loggedAt);
}

export async function saveFuelLog(
  input: Omit<FuelLog, "id" | "userId" | "createdAt" | "updatedAt"> & {
    id?: string;
    createdAt?: number;
  },
): Promise<FuelLog> {
  const profile = await ensureGuestProfile();
  const now = Date.now();
  let existing: FuelLog | null = null;
  if (input.id) {
    try {
      existing = await idbGet<FuelLog>(STORE_FUEL_LOGS, input.id);
    } catch {
      existing = readFallback().fuelLogs[input.id] || null;
    }
  }

  const log: FuelLog = {
    ...input,
    id: input.id || createId("fuel"),
    userId: profile.id,
    createdAt: existing?.createdAt ?? input.createdAt ?? now,
    updatedAt: now,
    deletedAt: null,
  };

  try {
    await idbPut(STORE_FUEL_LOGS, log);
  } catch {
    const fb = readFallback();
    fb.fuelLogs[log.id] = log;
    writeFallback(fb);
  }

  await enqueueOutbox("fuel_log", log.id, "upsert", log);
  return log;
}

export async function deleteFuelLog(id: string): Promise<void> {
  let existing: FuelLog | null = null;
  try {
    existing = await idbGet<FuelLog>(STORE_FUEL_LOGS, id);
  } catch {
    existing = readFallback().fuelLogs[id] || null;
  }
  if (!existing) return;

  const tombstoned: FuelLog = {
    ...existing,
    deletedAt: Date.now(),
    updatedAt: Date.now(),
  };

  try {
    await idbPut(STORE_FUEL_LOGS, tombstoned);
  } catch {
    const fb = readFallback();
    fb.fuelLogs[id] = tombstoned;
    writeFallback(fb);
  }

  await enqueueOutbox("fuel_log", id, "delete", {
    id,
    deletedAt: tombstoned.deletedAt,
  });
}

export async function savePdiSnapshot(
  input: Omit<PdiSnapshot, "id" | "userId" | "updatedAt"> & { id?: string },
): Promise<PdiSnapshot> {
  const profile = await ensureGuestProfile();
  const snapshot: PdiSnapshot = {
    ...input,
    id: input.id || createId("pdisnap"),
    userId: profile.id,
    updatedAt: Date.now(),
  };

  try {
    await idbPut(STORE_PDI_SNAPSHOTS, snapshot);
  } catch {
    const fb = readFallback();
    fb.pdiSnapshots[snapshot.id] = snapshot;
    writeFallback(fb);
  }

  await enqueueOutbox("pdi_snapshot", snapshot.id, "upsert", snapshot);
  return snapshot;
}

export async function listPdiSnapshots(
  bikeId?: string,
): Promise<PdiSnapshot[]> {
  let snaps: PdiSnapshot[] = [];
  try {
    snaps = await idbGetAll<PdiSnapshot>(STORE_PDI_SNAPSHOTS);
  } catch {
    snaps = Object.values(readFallback().pdiSnapshots);
  }
  return snaps
    .filter((s) => !bikeId || s.bikeId === bikeId)
    .sort((a, b) => b.completedAt - a.completedAt);
}

export async function listSyncOutbox(): Promise<SyncOutboxItem[]> {
  try {
    return await idbGetAll<SyncOutboxItem>(STORE_OUTBOX);
  } catch {
    return Object.values(readFallback().outbox);
  }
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

export function formatCurrency(amount: number, currency = "INR"): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}
