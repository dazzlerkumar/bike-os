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

function createId(_prefix: string): string {
  return generateUuid();
}

function normalizeUuid(id: string, remap: Map<string, string>): string {
  if (UUID_REGEX.test(id)) return id;
  const existing = remap.get(id);
  if (existing) return existing;
  const fresh = generateUuid();
  remap.set(id, fresh);
  return fresh;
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

export async function updateSyncOutboxItem(
  item: SyncOutboxItem,
): Promise<void> {
  try {
    await idbPut(STORE_OUTBOX, item);
  } catch {
    const fb = readFallback();
    fb.outbox[item.id] = item;
    writeFallback(fb);
  }
}

async function getRawAll<T>(
  storeName: string,
  fallbackSelector: (fb: FallbackStore) => Record<string, T>,
): Promise<T[]> {
  try {
    return await idbGetAll<T>(storeName);
  } catch {
    return Object.values(fallbackSelector(readFallback()));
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

export async function claimGuestWorkspaceForCloudUser(
  cloudUserId: string,
  cloudEmail?: string,
  cloudDisplayName?: string,
): Promise<UserProfile> {
  const current = await ensureGuestProfile();
  const idRemap = new Map<string, string>();
  const now = Date.now();

  const allBikes = await getRawAll<Bike>(STORE_BIKES, (fb) => fb.bikes);
  const allLogs = await getRawAll<FuelLog>(
    STORE_FUEL_LOGS,
    (fb) => fb.fuelLogs,
  );
  const allSnaps = await getRawAll<PdiSnapshot>(
    STORE_PDI_SNAPSHOTS,
    (fb) => fb.pdiSnapshots,
  );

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

  for (const log of allLogs) {
    const nextLogId = normalizeUuid(log.id, idRemap);
    const nextBikeId = normalizeUuid(log.bikeId, idRemap);
    const updatedLog: FuelLog = {
      ...log,
      id: nextLogId,
      bikeId: nextBikeId,
      userId: cloudUserId,
    };
    if (nextLogId !== log.id) {
      try {
        await idbDelete(STORE_FUEL_LOGS, log.id);
      } catch {
        const fb = readFallback();
        delete fb.fuelLogs[log.id];
        writeFallback(fb);
      }
    }
    await putRaw(STORE_FUEL_LOGS, updatedLog, (fb) => {
      fb.fuelLogs[updatedLog.id] = updatedLog;
    });
    await enqueueOutbox(
      "fuel_log",
      updatedLog.id,
      updatedLog.deletedAt ? "delete" : "upsert",
      updatedLog,
    );
  }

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

export async function mergeCloudRecords(params: {
  remoteProfile?: UserProfile | null;
  remoteBikes: Bike[];
  remoteFuelLogs: FuelLog[];
  remoteSnapshots: PdiSnapshot[];
  syncedAtMs: number;
}): Promise<void> {
  const localProfile = await ensureGuestProfile();
  const localBikes = await getRawAll<Bike>(STORE_BIKES, (fb) => fb.bikes);
  const localLogs = await getRawAll<FuelLog>(
    STORE_FUEL_LOGS,
    (fb) => fb.fuelLogs,
  );
  const localSnaps = await getRawAll<PdiSnapshot>(
    STORE_PDI_SNAPSHOTS,
    (fb) => fb.pdiSnapshots,
  );

  const bikeMap = new Map(localBikes.map((b) => [b.id, b]));
  for (const remote of params.remoteBikes) {
    const local = bikeMap.get(remote.id);
    if (!local || remote.updatedAt > local.updatedAt) {
      await putRaw(STORE_BIKES, remote, (fb) => {
        fb.bikes[remote.id] = remote;
      });
    }
  }

  const logMap = new Map(localLogs.map((l) => [l.id, l]));
  for (const remote of params.remoteFuelLogs) {
    const local = logMap.get(remote.id);
    if (!local || remote.updatedAt > local.updatedAt) {
      await putRaw(STORE_FUEL_LOGS, remote, (fb) => {
        fb.fuelLogs[remote.id] = remote;
      });
    }
  }

  const snapMap = new Map(localSnaps.map((s) => [s.id, s]));
  for (const remote of params.remoteSnapshots) {
    const local = snapMap.get(remote.id);
    if (!local || remote.updatedAt > local.updatedAt) {
      await putRaw(STORE_PDI_SNAPSHOTS, remote, (fb) => {
        fb.pdiSnapshots[remote.id] = remote;
      });
    }
  }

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
