"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { computeBikeStats } from "@/lib/os/stats";
import {
  deleteFuelLog,
  ensureGuestProfile,
  listBikes,
  listFuelLogs,
  listPdiSnapshots,
  saveFuelLog,
  updateUserProfile,
} from "@/lib/os/storage";
import type {
  Bike,
  BikeStats,
  FuelLog,
  PdiSnapshot,
  UserProfile,
} from "@/lib/os/types";

export function useGarageData() {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [bikes, setBikes] = useState<Bike[]>([]);
  const [fuelLogs, setFuelLogs] = useState<FuelLog[]>([]);
  const [pdiSnapshots, setPdiSnapshots] = useState<PdiSnapshot[]>([]);

  const reload = useCallback(async () => {
    const [loadedProfile, loadedBikes, loadedLogs, loadedSnaps] =
      await Promise.all([
        ensureGuestProfile(),
        listBikes(),
        listFuelLogs(),
        listPdiSnapshots(),
      ]);
    setProfile(loadedProfile);
    setBikes(loadedBikes);
    setFuelLogs(loadedLogs);
    setPdiSnapshots(loadedSnaps);
    setLoading(false);
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const activeBike = useMemo(() => {
    if (bikes.length === 0) return null;
    if (profile?.activeBikeId) {
      const match = bikes.find((b) => b.id === profile.activeBikeId);
      if (match) return match;
    }
    return bikes[0];
  }, [bikes, profile?.activeBikeId]);

  const activeBikeLogs = useMemo(() => {
    if (!activeBike) return [];
    return fuelLogs.filter((l) => l.bikeId === activeBike.id);
  }, [activeBike, fuelLogs]);

  const activeBikeStats: BikeStats | null = useMemo(() => {
    if (!activeBike) return null;
    return computeBikeStats(activeBike, activeBikeLogs);
  }, [activeBike, activeBikeLogs]);

  const activeBikeSnapshot = useMemo(() => {
    if (!activeBike) return null;
    return pdiSnapshots.find((s) => s.bikeId === activeBike.id) || null;
  }, [activeBike, pdiSnapshots]);

  const selectActiveBike = useCallback(async (bikeId: string) => {
    const updated = await updateUserProfile({ activeBikeId: bikeId });
    setProfile(updated);
  }, []);

  const upsertFuelLog = useCallback(
    async (
      data: Omit<FuelLog, "id" | "userId" | "createdAt" | "updatedAt"> & {
        id?: string;
        createdAt?: number;
      },
    ) => {
      await saveFuelLog(data);
      await reload();
    },
    [reload],
  );

  const removeFuelLog = useCallback(
    async (id: string) => {
      await deleteFuelLog(id);
      await reload();
    },
    [reload],
  );

  return {
    loading,
    profile,
    bikes,
    fuelLogs,
    pdiSnapshots,
    activeBike,
    activeBikeLogs,
    activeBikeStats,
    activeBikeSnapshot,
    reload,
    selectActiveBike,
    upsertFuelLog,
    removeFuelLog,
  };
}
