"use client";

import { Download, Fuel, Plus, TrendingUp } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { buildFuelCsv, triggerFileDownload } from "@/lib/os/export";
import { formatCurrency } from "@/lib/os/storage";
import type { FuelLog } from "@/lib/os/types";
import { CockpitShell } from "./cockpit-shell";
import { FuelSheet } from "./fuel-sheet";
import { useGarageData } from "./use-garage-data";

export function FuelLogbookClient() {
  const {
    loading,
    profile,
    allBikes,
    activeBike,
    activeBikeLogs,
    activeBikeStats,
    selectActiveBike,
    upsertFuelLog,
    removeFuelLog,
  } = useGarageData();

  const searchParams = useSearchParams();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingLog, setEditingLog] = useState<FuelLog | null>(null);

  useEffect(() => {
    if (searchParams.get("action") === "add" && activeBike && !loading) {
      setEditingLog(null);
      setSheetOpen(true);
    }
  }, [searchParams, activeBike, loading]);

  if (loading) {
    return (
      <CockpitShell profile={profile} bikes={allBikes} activeBike={activeBike}>
        <div className="h-44 rounded-2xl border border-border bg-card animate-pulse" />
      </CockpitShell>
    );
  }

  if (!activeBike || !activeBikeStats) {
    return (
      <CockpitShell profile={profile} bikes={allBikes} activeBike={null}>
        <div className="rounded-2xl border border-border bg-card p-6 text-center flex flex-col gap-3 items-center">
          <Fuel className="size-6 text-racing-red" />
          <h1 className="text-lg font-bold text-foreground">
            Add a motorcycle first
          </h1>
          <p className="text-xs text-muted-foreground max-w-xs">
            Fuel logs, tank-to-tank mileage, and cost per km are tracked per
            motorcycle.
          </p>
          <Link
            href="/garage/bikes/new"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-racing-red px-4 text-xs font-bold text-white"
          >
            <Plus className="size-4" />
            <span>Add Motorcycle</span>
          </Link>
        </div>
      </CockpitShell>
    );
  }

  const currency = profile?.currency || "INR";
  const segmentByLogId = new Map(
    activeBikeStats.mileageSegments.map((s) => [s.logId, s]),
  );
  const lastPrice = activeBikeLogs[0]?.pricePerLitre;
  const lastFullOdo = activeBikeLogs.find((l) => l.isFullTank)?.odometerKm;

  const handleExportCsv = () => {
    const csv = buildFuelCsv(activeBike, activeBikeLogs);
    const slug = (activeBike.nickname || activeBike.model)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-");
    triggerFileDownload(`${slug}-fuel-log.csv`, csv, "text/csv;charset=utf-8");
  };

  return (
    <CockpitShell
      profile={profile}
      bikes={allBikes}
      activeBike={activeBike}
      onSelectBike={selectActiveBike}
      onQuickAddFuel={() => {
        setEditingLog(null);
        setSheetOpen(true);
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-black tracking-tight text-foreground">
            Fuel Logbook
          </h1>
          <p className="text-xs text-muted-foreground">
            {activeBikeLogs.length}{" "}
            {activeBikeLogs.length === 1 ? "entry" : "entries"} ·{" "}
            {activeBikeStats.totalLitres} L total
          </p>
        </div>

        <div className="flex items-center gap-2">
          {activeBikeLogs.length > 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleExportCsv}
              className="text-xs gap-1.5"
            >
              <Download className="size-3.5" />
              <span>CSV</span>
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            onClick={() => {
              setEditingLog(null);
              setSheetOpen(true);
            }}
            className="bg-racing-red text-white hover:bg-racing-red/90 font-bold text-xs gap-1"
          >
            <Plus className="size-3.5" />
            <span>Add</span>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-2 text-center">
        <div className="rounded-xl border border-border bg-card p-2.5">
          <span className="font-mono text-[9px] text-muted-foreground block">
            LAST
          </span>
          <span className="font-mono text-sm font-black text-foreground">
            {activeBikeStats.lastMileageKml ?? "—"}
          </span>
          <span className="block text-[9px] text-muted-foreground">km/L</span>
        </div>
        <div className="rounded-xl border border-glacier-blue/40 bg-glacier-blue/10 p-2.5">
          <span className="font-mono text-[9px] text-muted-foreground block">
            5-AVG
          </span>
          <span className="font-mono text-sm font-black text-foreground">
            {activeBikeStats.rolling5MileageKml ?? "—"}
          </span>
          <span className="block text-[9px] text-muted-foreground">km/L</span>
        </div>
        <div className="rounded-xl border border-border bg-card p-2.5">
          <span className="font-mono text-[9px] text-muted-foreground block">
            BEST
          </span>
          <span className="font-mono text-sm font-black text-foreground">
            {activeBikeStats.bestKml ?? "—"}
          </span>
          <span className="block text-[9px] text-muted-foreground">km/L</span>
        </div>
        <div className="rounded-xl border border-border bg-card p-2.5">
          <span className="font-mono text-[9px] text-muted-foreground block">
            AVG {currency}/L
          </span>
          <span className="font-mono text-sm font-black text-foreground">
            {activeBikeStats.avgPricePerLitre ?? "—"}
          </span>
          <span className="block text-[9px] text-muted-foreground">rate</span>
        </div>
      </div>

      {activeBikeStats.monthlySpend.length > 0 && (
        <div className="rounded-2xl border border-border bg-card p-4 flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <TrendingUp className="size-3.5 text-racing-red" />
              Monthly Fuel Spend
            </span>
            <span className="font-mono text-xs font-bold text-foreground">
              {formatCurrency(activeBikeStats.totalFuelSpend, currency)} total
            </span>
          </div>
          <div className="flex items-end gap-2 h-20 pt-2">
            {(() => {
              const maxSpend = Math.max(
                1,
                ...activeBikeStats.monthlySpend.map((m) => m.totalCost),
              );
              return activeBikeStats.monthlySpend.map((m) => {
                const heightPct = Math.max(
                  14,
                  Math.round((m.totalCost / maxSpend) * 100),
                );
                return (
                  <div
                    key={m.monthKey}
                    className="flex-1 flex flex-col items-center justify-end gap-1 h-full"
                  >
                    <span className="font-mono text-[9px] text-muted-foreground">
                      {Math.round(m.totalCost)}
                    </span>
                    <div
                      className="w-full rounded-t-md bg-racing-red/80"
                      style={{ height: `${heightPct}%` }}
                    />
                    <span className="font-mono text-[9px] text-muted-foreground">
                      {m.label}
                    </span>
                  </div>
                );
              });
            })()}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-2">
        {activeBikeLogs.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-6 text-center text-xs text-muted-foreground">
            No fill-ups logged yet. Tap &ldquo;Add&rdquo; above to log your
            first tank.
          </div>
        ) : (
          activeBikeLogs.map((log) => {
            const seg = segmentByLogId.get(log.id);
            return (
              <button
                key={log.id}
                type="button"
                onClick={() => {
                  setEditingLog(log);
                  setSheetOpen(true);
                }}
                className="flex items-center justify-between rounded-2xl border border-border bg-card p-3.5 text-left hover:border-glacier-blue/50 transition-colors"
              >
                <div className="flex flex-col gap-0.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-sm font-bold text-foreground">
                      {log.odometerKm.toLocaleString("en-IN")} km
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                        log.isFullTank
                          ? "bg-glacier-blue/20 text-sky-950 dark:text-sky-200"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {log.isFullTank ? "FULL" : "PARTIAL"}
                    </span>
                    {log.missedPreviousFill && (
                      <span className="rounded-full bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                        RESET
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {new Date(log.loggedAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}{" "}
                    · {log.litres} L @ {log.pricePerLitre}/L
                    {log.stationName ? ` · ${log.stationName}` : ""}
                  </span>
                </div>

                <div className="text-right shrink-0 pl-2">
                  <span className="font-mono text-sm font-bold text-foreground block">
                    {formatCurrency(log.totalCost, currency)}
                  </span>
                  {seg ? (
                    <span className="font-mono text-xs font-bold text-sky-950 dark:text-sky-200">
                      {seg.kml} km/L
                    </span>
                  ) : (
                    <span className="font-mono text-[10px] text-muted-foreground">
                      {log.isFullTank ? "Baseline" : "Pending full"}
                    </span>
                  )}
                </div>
              </button>
            );
          })
        )}
      </div>

      {sheetOpen && (
        <FuelSheet
          bike={activeBike}
          currentOdometerKm={activeBikeStats.currentOdometerKm}
          lastFullOdometerKm={lastFullOdo}
          lastPricePerLitre={lastPrice}
          initialLog={editingLog}
          currency={currency}
          onSave={upsertFuelLog}
          onDelete={removeFuelLog}
          onClose={() => {
            setSheetOpen(false);
            setEditingLog(null);
          }}
        />
      )}
    </CockpitShell>
  );
}
