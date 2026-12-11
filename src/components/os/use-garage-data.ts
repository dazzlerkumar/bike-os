"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  computeBikeStats,
  computeDocumentStatus,
  computeExpenseSummary,
  computeServiceStatus,
} from "@/lib/os/stats";
import {
  backfillFuelExpenses,
  deleteFuelLog,
  ensureGuestProfile,
  listBikes,
  listDocuments,
  listExpenses,
  listFuelLogs,
  listPdiSnapshots,
  listServiceItems,
  listServiceVisits,
  listWishlistItems,
  saveFuelLog,
  updateUserProfile,
} from "@/lib/os/storage";
import { type SyncResult, syncGarageNow } from "@/lib/os/sync";
import type {
  Bike,
  BikeStats,
  DocumentRecord,
  DocumentStatus,
  Expense,
  ExpenseSummary,
  FuelLog,
  PdiSnapshot,
  ServiceItem,
  ServiceItemStatus,
  ServiceVisit,
  UserProfile,
  WishlistItem,
} from "@/lib/os/types";

const FOCUS_SYNC_COOLDOWN_MS = 15_000;

export function useGarageData() {
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [lastSync, setLastSync] = useState<SyncResult | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [allBikes, setAllBikes] = useState<Bike[]>([]);
  const [fuelLogs, setFuelLogs] = useState<FuelLog[]>([]);
  const [pdiSnapshots, setPdiSnapshots] = useState<PdiSnapshot[]>([]);
  const [serviceItems, setServiceItems] = useState<ServiceItem[]>([]);
  const [serviceVisits, setServiceVisits] = useState<ServiceVisit[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [wishlistItems, setWishlistItems] = useState<WishlistItem[]>([]);

  const lastFocusSyncRef = useRef<number>(0);

  const reload = useCallback(async () => {
    const [
      loadedProfile,
      loadedBikes,
      loadedLogs,
      loadedSnaps,
      loadedServiceItems,
      loadedServiceVisits,
      loadedExpenses,
      loadedDocs,
      loadedWishlist,
    ] = await Promise.all([
      ensureGuestProfile(),
      listBikes(true),
      listFuelLogs(),
      listPdiSnapshots(),
      listServiceItems(),
      listServiceVisits(),
      listExpenses(),
      listDocuments(),
      listWishlistItems(),
    ]);
    setProfile(loadedProfile);
    setAllBikes(loadedBikes);
    setFuelLogs(loadedLogs);
    setPdiSnapshots(loadedSnaps);
    setServiceItems(loadedServiceItems);
    setServiceVisits(loadedServiceVisits);
    setExpenses(loadedExpenses);
    setDocuments(loadedDocs);
    setWishlistItems(loadedWishlist);
    setLoading(false);
  }, []);

  const triggerSync = useCallback(async () => {
    lastFocusSyncRef.current = Date.now();
    setSyncing(true);
    try {
      const result = await syncGarageNow();
      setLastSync(result);
      if (result.status === "synced") {
        await reload();
      }
      return result;
    } finally {
      setSyncing(false);
    }
  }, [reload]);

  useEffect(() => {
    reload().then(() => {
      void triggerSync();
    });

    if (typeof window === "undefined") return;
    const handleOnline = () => {
      void triggerSync();
    };
    const handleFocusOrVisible = () => {
      if (
        typeof document !== "undefined" &&
        document.visibilityState === "hidden"
      ) {
        return;
      }
      const now = Date.now();
      if (now - lastFocusSyncRef.current >= FOCUS_SYNC_COOLDOWN_MS) {
        void triggerSync();
      }
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("focus", handleFocusOrVisible);
    document.addEventListener("visibilitychange", handleFocusOrVisible);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("focus", handleFocusOrVisible);
      document.removeEventListener("visibilitychange", handleFocusOrVisible);
    };
  }, [reload, triggerSync]);

  const bikes = useMemo(
    () => allBikes.filter((b) => b.status === "active"),
    [allBikes],
  );

  const activeBike = useMemo(() => {
    if (allBikes.length === 0) return null;
    if (profile?.activeBikeId) {
      const match = allBikes.find((b) => b.id === profile.activeBikeId);
      if (match) return match;
    }
    return bikes[0] || allBikes[0];
  }, [allBikes, bikes, profile?.activeBikeId]);

  useEffect(() => {
    if (!activeBike) return;
    const bikeLogsCount = fuelLogs.filter(
      (l) => l.bikeId === activeBike.id,
    ).length;
    const linkedFuelCount = expenses.filter(
      (e) => e.bikeId === activeBike.id && e.source === "fuel",
    ).length;
    if (bikeLogsCount > linkedFuelCount) {
      backfillFuelExpenses(activeBike.id).then(() => {
        void reload();
      });
    }
  }, [activeBike, fuelLogs, expenses, reload]);

  const activeBikeLogs = useMemo(
    () =>
      activeBike ? fuelLogs.filter((l) => l.bikeId === activeBike.id) : [],
    [activeBike, fuelLogs],
  );

  const activeBikeServiceItems = useMemo(
    () =>
      activeBike ? serviceItems.filter((s) => s.bikeId === activeBike.id) : [],
    [activeBike, serviceItems],
  );

  const activeBikeServiceVisits = useMemo(
    () =>
      activeBike ? serviceVisits.filter((v) => v.bikeId === activeBike.id) : [],
    [activeBike, serviceVisits],
  );

  const activeBikeExpenses = useMemo(
    () =>
      activeBike ? expenses.filter((e) => e.bikeId === activeBike.id) : [],
    [activeBike, expenses],
  );

  const activeBikeDocuments = useMemo(
    () =>
      activeBike ? documents.filter((d) => d.bikeId === activeBike.id) : [],
    [activeBike, documents],
  );

  const activeBikeWishlist = useMemo(
    () =>
      activeBike ? wishlistItems.filter((w) => w.bikeId === activeBike.id) : [],
    [activeBike, wishlistItems],
  );

  const activeBikeStats: BikeStats | null = useMemo(() => {
    if (!activeBike) return null;
    return computeBikeStats(
      activeBike,
      activeBikeLogs,
      Date.now(),
      activeBikeServiceVisits,
      activeBikeExpenses,
    );
  }, [activeBike, activeBikeLogs, activeBikeServiceVisits, activeBikeExpenses]);

  const activeBikeServiceStatuses: ServiceItemStatus[] = useMemo(() => {
    if (!activeBikeStats) return [];
    const odo = activeBikeStats.currentOdometerKm;
    return activeBikeServiceItems.map((item) =>
      computeServiceStatus(item, odo),
    );
  }, [activeBikeServiceItems, activeBikeStats]);

  const activeBikeDocumentStatuses: DocumentStatus[] = useMemo(
    () => activeBikeDocuments.map((doc) => computeDocumentStatus(doc)),
    [activeBikeDocuments],
  );

  const activeBikeExpenseSummary: ExpenseSummary | null = useMemo(() => {
    if (!activeBike || !activeBikeStats) return null;
    return computeExpenseSummary(
      activeBikeExpenses,
      activeBike,
      activeBikeStats.distanceTrackedKm,
    );
  }, [activeBike, activeBikeExpenses, activeBikeStats]);

  const activeBikeSnapshot = useMemo(() => {
    if (!activeBike) return null;
    return pdiSnapshots.find((s) => s.bikeId === activeBike.id) || null;
  }, [activeBike, pdiSnapshots]);

  const selectActiveBike = useCallback(
    async (bikeId: string) => {
      const updated = await updateUserProfile({ activeBikeId: bikeId });
      setProfile(updated);
      void triggerSync();
    },
    [triggerSync],
  );

  const upsertFuelLog = useCallback(
    async (
      data: Omit<FuelLog, "id" | "userId" | "createdAt" | "updatedAt"> & {
        id?: string;
        createdAt?: number;
      },
    ) => {
      await saveFuelLog(data);
      await reload();
      void triggerSync();
    },
    [reload, triggerSync],
  );

  const removeFuelLog = useCallback(
    async (id: string) => {
      await deleteFuelLog(id);
      await reload();
      void triggerSync();
    },
    [reload, triggerSync],
  );

  return {
    loading,
    syncing,
    lastSync,
    profile,
    bikes,
    allBikes,
    fuelLogs,
    pdiSnapshots,
    serviceItems,
    serviceVisits,
    expenses,
    documents,
    wishlistItems,
    activeBike,
    activeBikeLogs,
    activeBikeStats,
    activeBikeSnapshot,
    activeBikeServiceStatuses,
    activeBikeServiceVisits,
    activeBikeExpenses,
    activeBikeExpenseSummary,
    activeBikeDocumentStatuses,
    activeBikeWishlist,
    reload,
    triggerSync,
    selectActiveBike,
    upsertFuelLog,
    removeFuelLog,
  };
}
