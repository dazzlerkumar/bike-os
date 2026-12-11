"use client";

import { ArrowLeft, CheckCircle2, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { computeBikeStats } from "@/lib/os/stats";
import {
  deleteBike,
  getBike,
  listFuelLogs,
  listPdiSnapshots,
  saveBike,
  updateUserProfile,
} from "@/lib/os/storage";
import type { Bike, BikeStatus, FuelLog, PdiSnapshot } from "@/lib/os/types";
import { BikeForm } from "./bike-form";
import { CockpitShell } from "./cockpit-shell";
import { useGarageData } from "./use-garage-data";

export function BikeDetailClient({ bikeId }: { bikeId: string }) {
  const router = useRouter();
  const {
    profile,
    allBikes,
    activeBike,
    selectActiveBike,
    reload,
    triggerSync,
  } = useGarageData();
  const [bike, setBike] = useState<Bike | null>(null);
  const [logs, setLogs] = useState<FuelLog[]>([]);
  const [snapshots, setSnapshots] = useState<PdiSnapshot[]>([]);
  const [notFound, setNotFound] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    async function load() {
      const [b, l, s] = await Promise.all([
        getBike(bikeId),
        listFuelLogs(bikeId),
        listPdiSnapshots(bikeId),
      ]);
      if (!b) {
        setNotFound(true);
        return;
      }
      setBike(b);
      setLogs(l);
      setSnapshots(s);
    }
    load();
  }, [bikeId]);

  if (notFound) {
    return (
      <CockpitShell profile={profile} bikes={allBikes} activeBike={activeBike}>
        <div className="rounded-2xl border border-border bg-card p-6 text-center flex flex-col gap-3">
          <h1 className="text-lg font-bold text-foreground">
            Motorcycle not found
          </h1>
          <Link
            href="/garage"
            className="text-xs font-semibold text-racing-red hover:underline"
          >
            Back to Garage
          </Link>
        </div>
      </CockpitShell>
    );
  }

  if (!bike) {
    return (
      <CockpitShell profile={profile} bikes={allBikes} activeBike={activeBike}>
        <div className="h-48 rounded-2xl border border-border bg-card animate-pulse" />
      </CockpitShell>
    );
  }

  const stats = computeBikeStats(bike, logs);
  const isPrimary = profile?.activeBikeId === bike.id;

  return (
    <CockpitShell
      profile={profile}
      bikes={allBikes}
      activeBike={activeBike}
      onSelectBike={selectActiveBike}
    >
      <div className="flex items-center justify-between">
        <Link
          href="/garage"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          <span>Back to Garage</span>
        </Link>

        {!isPrimary && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={async () => {
              await updateUserProfile({ activeBikeId: bike.id });
              await reload();
            }}
            className="text-xs gap-1.5"
          >
            <CheckCircle2 className="size-3.5 text-glacier-blue" />
            <span>Set Active</span>
          </Button>
        )}
      </div>

      <div className="rounded-2xl border border-border bg-card p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {bike.photoDataUrl && (
              /* biome-ignore lint/performance/noImgElement: compressed base64 bike photo */
              <img
                src={bike.photoDataUrl}
                alt={bike.nickname || bike.model}
                className="size-12 rounded-xl object-cover border border-border shrink-0"
              />
            )}
            <div className="min-w-0">
              <h1 className="text-lg font-black tracking-tight text-foreground truncate">
                {bike.nickname || `${bike.make} ${bike.model}`}
              </h1>
              <p className="text-xs text-muted-foreground">
                {stats.currentOdometerKm.toLocaleString("en-IN")} km ·{" "}
                {stats.fillCount} fill-ups · Lifetime{" "}
                {stats.lifetimeMileageKml ?? "—"} km/L
              </p>
            </div>
          </div>
          {isPrimary && (
            <span className="rounded-full bg-glacier-blue/20 border border-glacier-blue/40 px-2.5 py-0.5 font-mono text-[10px] font-bold text-sky-950 dark:text-sky-200 shrink-0">
              ACTIVE
            </span>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-2.5">
          <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Garage Status
          </span>
          <div className="flex items-center gap-1.5">
            {(["active", "sold", "archived"] as BikeStatus[]).map(
              (statusOption) => (
                <button
                  key={statusOption}
                  type="button"
                  onClick={async () => {
                    const updated = await saveBike({
                      ...bike,
                      id: bike.id,
                      status: statusOption,
                    });
                    setBike(updated);
                    await reload();
                    void triggerSync();
                  }}
                  className={`rounded-full px-2.5 py-1 font-mono text-[10px] font-bold uppercase transition-colors ${
                    bike.status === statusOption
                      ? "bg-foreground text-background"
                      : "border border-border bg-background text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {statusOption}
                </button>
              ),
            )}
          </div>
        </div>
      </div>

      {snapshots.length > 0 && (
        <div className="rounded-2xl border border-border bg-card p-4 flex flex-col gap-2 text-xs">
          <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            Imported PDI Snapshot
          </span>
          <p className="text-muted-foreground">
            Baseline Odometer:{" "}
            <strong className="text-foreground">
              {snapshots[0].baselineReadings.odometerKm ?? bike.startOdometerKm}{" "}
              km
            </strong>
            {snapshots[0].baselineReadings.oilLevelNote
              ? ` · Oil: ${snapshots[0].baselineReadings.oilLevelNote}`
              : ""}
          </p>
          {snapshots[0].flaggedIssues.length > 0 && (
            <ul className="flex flex-col gap-1 pt-1">
              {snapshots[0].flaggedIssues.map((issue) => (
                <li
                  key={issue.itemId}
                  className="rounded-lg bg-racing-red/[0.05] border border-racing-red/20 px-2.5 py-1.5"
                >
                  <span className="font-semibold text-foreground">
                    {issue.label}
                  </span>
                  {issue.note && (
                    <span className="block text-muted-foreground">
                      {issue.note}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <BikeForm
        initialBike={bike}
        submitLabel="Update Motorcycle Metadata"
        onSubmit={async (data) => {
          const updated = await saveBike({
            ...bike,
            ...data,
            id: bike.id,
            status: bike.status,
          });
          setBike(updated);
          await reload();
          void triggerSync();
          router.push("/garage");
        }}
      />

      <div className="rounded-2xl border border-racing-red/30 bg-racing-red/[0.04] p-4 flex items-center justify-between gap-3">
        <div className="text-xs">
          <span className="font-bold text-foreground block">
            Remove Motorcycle
          </span>
          <span className="text-muted-foreground">
            Removes this bike from your active garage.
          </span>
        </div>

        {confirmDelete ? (
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setConfirmDelete(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={async () => {
                await deleteBike(bike.id);
                await reload();
                void triggerSync();
                router.push("/garage");
              }}
              className="bg-racing-red text-white hover:bg-racing-red/90"
            >
              Confirm
            </Button>
          </div>
        ) : (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setConfirmDelete(true)}
            className="text-racing-red border-racing-red/40 hover:bg-racing-red/10 gap-1.5"
          >
            <Trash2 className="size-3.5" />
            <span>Delete</span>
          </Button>
        )}
      </div>
    </CockpitShell>
  );
}
