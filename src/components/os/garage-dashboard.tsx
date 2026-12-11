"use client";

import {
  AlertTriangle,
  ArrowRight,
  Bike as BikeIcon,
  ClipboardCheck,
  Droplets,
  FileText,
  Fuel,
  Gauge,
  Plus,
  Receipt,
  Settings2,
  ShoppingBag,
  TrendingDown,
  TrendingUp,
  Wrench,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/os/storage";
import type { FuelLog } from "@/lib/os/types";
import type { InspectionRecord } from "@/lib/pdi-data";
import { listInspections } from "@/lib/pdi-storage";
import { CockpitShell } from "./cockpit-shell";
import { FuelSheet } from "./fuel-sheet";
import { useGarageData } from "./use-garage-data";

function getDocExpiryStatus(dateStr?: string): {
  label: string;
  tone: "ok" | "warn" | "expired";
} | null {
  if (!dateStr) return null;
  const target = new Date(dateStr).getTime();
  if (Number.isNaN(target)) return null;
  const daysLeft = Math.ceil((target - Date.now()) / 86_400_000);
  if (daysLeft < 0) {
    return { label: `Expired ${Math.abs(daysLeft)}d ago`, tone: "expired" };
  }
  if (daysLeft <= 30) {
    return { label: `Due in ${daysLeft}d`, tone: "warn" };
  }
  return { label: "Valid", tone: "ok" };
}

export function GarageDashboard() {
  const {
    loading,
    profile,
    bikes,
    allBikes,
    activeBike,
    activeBikeLogs,
    activeBikeStats,
    activeBikeSnapshot,
    activeBikeServiceStatuses,
    activeBikeDocumentStatuses,
    activeBikeExpenseSummary,
    activeBikeWishlist,
    selectActiveBike,
    upsertFuelLog,
    removeFuelLog,
  } = useGarageData();

  const [fuelSheetOpen, setFuelSheetOpen] = useState(false);
  const [editingLog, setEditingLog] = useState<FuelLog | null>(null);
  const [latestPdi, setLatestPdi] = useState<InspectionRecord | null>(null);

  useEffect(() => {
    if (bikes.length === 0) {
      listInspections().then((list) => {
        if (list.length > 0) setLatestPdi(list[0]);
      });
    }
  }, [bikes.length]);

  const lastPrice = activeBikeLogs[0]?.pricePerLitre;
  const lastFullOdo = activeBikeLogs.find((l) => l.isFullTank)?.odometerKm;

  if (loading) {
    return (
      <CockpitShell profile={profile} bikes={bikes} activeBike={activeBike}>
        <div className="flex flex-col gap-3 py-6">
          <div className="h-36 rounded-2xl bg-card animate-pulse border border-border" />
          <div className="h-32 rounded-2xl bg-card animate-pulse border border-border" />
        </div>
      </CockpitShell>
    );
  }

  if (!activeBike || !activeBikeStats) {
    return (
      <CockpitShell profile={profile} bikes={bikes} activeBike={null}>
        <div className="flex flex-col gap-4 py-6">
          <div className="rounded-2xl border border-border bg-card p-6 flex flex-col gap-4 text-center items-center shadow-2xs">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-racing-red/15 text-racing-red">
              <BikeIcon className="size-6" />
            </div>
            <div className="flex flex-col gap-1.5">
              <h1 className="text-xl font-black tracking-tight text-foreground">
                Your Garage is Empty
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground max-w-sm leading-relaxed">
                Add your motorcycle to track odometer, real tank-to-tank
                mileage, fuel spend per km, and registration metadata. Works
                offline on this device.
              </p>
            </div>

            <div className="flex w-full max-w-xs flex-col gap-2.5 pt-1">
              <Link
                href="/garage/bikes/new"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-racing-red px-5 text-sm font-bold text-white shadow-md shadow-racing-red/20 hover:bg-racing-red/90"
              >
                <Plus className="size-4" />
                <span>Add Motorcycle</span>
              </Link>

              {latestPdi && (
                <Link
                  href={`/garage/bikes/new?fromPdi=${encodeURIComponent(latestPdi.id)}`}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-glacier-blue bg-glacier-blue/15 px-4 text-xs font-bold text-sky-950 dark:text-sky-200 hover:bg-glacier-blue/25"
                >
                  <ClipboardCheck className="size-4" />
                  <span>
                    Import PDI ({latestPdi.bikeModel || "Saved Inspection"})
                  </span>
                </Link>
              )}
            </div>
          </div>
        </div>
      </CockpitShell>
    );
  }

  const currency = profile?.currency || "INR";
  const insuranceStatus = getDocExpiryStatus(
    activeBike.identityIds.insuranceExpiry,
  );
  const pucStatus = getDocExpiryStatus(activeBike.identityIds.pucExpiry);

  const recentSegments = activeBikeStats.mileageSegments.slice(-6);
  const maxSegmentKml = Math.max(
    1,
    ...recentSegments.map((segment) => segment.kml),
  );

  const urgentService = [...activeBikeServiceStatuses].sort((a, b) => {
    const score = (s: string) =>
      s === "overdue" ? 0 : s === "due_soon" ? 1 : 2;
    const diff = score(a.status) - score(b.status);
    if (diff !== 0) return diff;
    return (a.remainingKm ?? 99999) - (b.remainingKm ?? 99999);
  })[0];

  const urgentDoc = [...activeBikeDocumentStatuses]
    .filter((d) => d.status === "expired" || d.status === "expiring_soon")
    .sort((a, b) => (a.daysLeft ?? 9999) - (b.daysLeft ?? 9999))[0];

  return (
    <CockpitShell
      profile={profile}
      bikes={allBikes}
      activeBike={activeBike}
      onSelectBike={selectActiveBike}
      onQuickAddFuel={() => {
        setEditingLog(null);
        setFuelSheetOpen(true);
      }}
    >
      <section className="rounded-2xl border border-border bg-card p-4 shadow-2xs flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {activeBike.photoDataUrl && (
              /* biome-ignore lint/performance/noImgElement: compressed base64 bike photo */
              <img
                src={activeBike.photoDataUrl}
                alt={activeBike.nickname || activeBike.model}
                className="size-12 rounded-xl object-cover border border-border shrink-0"
              />
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg sm:text-xl font-black tracking-tight text-foreground truncate">
                  {activeBike.nickname ||
                    `${activeBike.make} ${activeBike.model}`}
                </h1>
                {activeBike.identityIds.registrationNumber && (
                  <span className="rounded-md border border-border bg-muted px-2 py-0.5 font-mono text-[10px] font-bold text-foreground">
                    {activeBike.identityIds.registrationNumber}
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                {activeBike.make} {activeBike.model}
                {activeBike.variant ? ` · ${activeBike.variant}` : ""}
                {activeBike.modelYear ? ` (${activeBike.modelYear})` : ""}
              </p>
            </div>
          </div>

          <Link
            href={`/garage/bikes/${activeBike.id}`}
            className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted shrink-0"
          >
            <Settings2 className="size-3.5 text-muted-foreground" />
            <span>Specs</span>
          </Link>
        </div>

        <div className="flex items-end justify-between border-t border-border/60 pt-3">
          <div>
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
              Current Odometer
            </span>
            <div className="flex items-baseline gap-1.5">
              <span className="font-mono text-2xl sm:text-3xl font-black tracking-tight text-foreground">
                {activeBikeStats.currentOdometerKm.toLocaleString("en-IN")}
              </span>
              <span className="font-mono text-xs font-semibold text-muted-foreground">
                {profile?.distanceUnit || "km"}
              </span>
            </div>
          </div>

          <Button
            type="button"
            onClick={() => {
              setEditingLog(null);
              setFuelSheetOpen(true);
            }}
            className="min-h-10 bg-racing-red text-white font-bold text-xs px-4 hover:bg-racing-red/90 shadow-sm shadow-racing-red/20"
          >
            <Plus className="size-3.5" />
            <span>Add Fill-up</span>
          </Button>
        </div>

        <div className="flex flex-wrap gap-1.5 pt-1">
          {activeBike.specs.tankCapacityL && (
            <span className="rounded-full border border-border bg-muted/50 px-2.5 py-0.5 font-mono text-[10px] text-muted-foreground">
              Tank {activeBike.specs.tankCapacityL}L
            </span>
          )}
          {(activeBike.specs.frontTyrePsi || activeBike.specs.rearTyrePsi) && (
            <span className="rounded-full border border-border bg-muted/50 px-2.5 py-0.5 font-mono text-[10px] text-muted-foreground">
              PSI {activeBike.specs.frontTyrePsi ?? "-"}/
              {activeBike.specs.rearTyrePsi ?? "-"}
            </span>
          )}
          {activeBike.specs.engineOilGrade && (
            <span className="rounded-full border border-border bg-muted/50 px-2.5 py-0.5 font-mono text-[10px] text-muted-foreground">
              Oil {activeBike.specs.engineOilGrade}
            </span>
          )}
          {insuranceStatus && (
            <span
              className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold ${
                insuranceStatus.tone === "expired"
                  ? "border-racing-red/40 bg-racing-red/10 text-racing-red"
                  : insuranceStatus.tone === "warn"
                    ? "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                    : "border-glacier-blue/40 bg-glacier-blue/15 text-sky-950 dark:text-sky-200"
              }`}
            >
              Ins: {insuranceStatus.label}
            </span>
          )}
          {pucStatus && (
            <span
              className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold ${
                pucStatus.tone === "expired"
                  ? "border-racing-red/40 bg-racing-red/10 text-racing-red"
                  : pucStatus.tone === "warn"
                    ? "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                    : "border-glacier-blue/40 bg-glacier-blue/15 text-sky-950 dark:text-sky-200"
              }`}
            >
              PUC: {pucStatus.label}
            </span>
          )}
        </div>
      </section>

      <div className="grid grid-cols-4 gap-2">
        <Link
          href="/garage/service"
          className="flex flex-col items-center justify-center gap-1 rounded-xl border border-border bg-card py-2.5 text-[11px] font-semibold text-foreground hover:border-glacier-blue/50 transition-colors"
        >
          <Wrench className="size-4 text-glacier-blue" />
          <span>Service</span>
        </Link>
        <Link
          href="/garage/expenses"
          className="flex flex-col items-center justify-center gap-1 rounded-xl border border-border bg-card py-2.5 text-[11px] font-semibold text-foreground hover:border-glacier-blue/50 transition-colors"
        >
          <Receipt className="size-4 text-racing-red" />
          <span>Expenses</span>
        </Link>
        <Link
          href="/garage/docs"
          className="flex flex-col items-center justify-center gap-1 rounded-xl border border-border bg-card py-2.5 text-[11px] font-semibold text-foreground hover:border-glacier-blue/50 transition-colors"
        >
          <FileText className="size-4 text-sky-600 dark:text-sky-300" />
          <span>Docs</span>
        </Link>
        <Link
          href="/garage/wishlist"
          className="flex flex-col items-center justify-center gap-1 rounded-xl border border-border bg-card py-2.5 text-[11px] font-semibold text-foreground hover:border-glacier-blue/50 transition-colors"
        >
          <ShoppingBag className="size-4 text-muted-foreground" />
          <span>
            Gear{" "}
            {activeBikeWishlist.filter((w) => w.status === "wishlist").length >
            0
              ? `(${activeBikeWishlist.filter((w) => w.status === "wishlist").length})`
              : ""}
          </span>
        </Link>
      </div>

      {(urgentService || urgentDoc) && (
        <section className="rounded-2xl border border-border bg-card p-4 shadow-2xs flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Next Due
            </span>
            <Link
              href={urgentDoc ? "/garage/docs" : "/garage/service"}
              className="text-xs font-semibold text-sky-950 dark:text-sky-200 hover:underline"
            >
              Manage &rarr;
            </Link>
          </div>

          {urgentService && (
            <Link
              href="/garage/service"
              className={`flex items-center justify-between rounded-xl border p-3 ${
                urgentService.status === "overdue"
                  ? "border-racing-red/40 bg-racing-red/[0.06]"
                  : urgentService.status === "due_soon"
                    ? "border-amber-500/40 bg-amber-500/10"
                    : "border-border/80 bg-background/60"
              }`}
            >
              <div>
                <span className="text-xs font-bold text-foreground block">
                  {urgentService.item.name}
                </span>
                <span className="text-[11px] text-muted-foreground">
                  {urgentService.remainingKm !== null
                    ? urgentService.remainingKm <= 0
                      ? `Overdue by ${Math.abs(urgentService.remainingKm)} km`
                      : `Due in ${urgentService.remainingKm} km`
                    : ""}
                  {urgentService.remainingKm !== null &&
                  urgentService.remainingDays !== null
                    ? " · "
                    : ""}
                  {urgentService.remainingDays !== null
                    ? urgentService.remainingDays <= 0
                      ? `${Math.abs(urgentService.remainingDays)}d overdue`
                      : `${urgentService.remainingDays}d left`
                    : ""}
                </span>
              </div>
              <span
                className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                  urgentService.status === "overdue"
                    ? "bg-racing-red text-white"
                    : urgentService.status === "due_soon"
                      ? "bg-amber-500/20 text-amber-700 dark:text-amber-300"
                      : "bg-glacier-blue/20 text-sky-950 dark:text-sky-200"
                }`}
              >
                {urgentService.status.replace("_", " ")}
              </span>
            </Link>
          )}

          {urgentDoc && (
            <Link
              href="/garage/docs"
              className="flex items-center justify-between rounded-xl border border-racing-red/30 bg-racing-red/[0.05] p-3"
            >
              <div>
                <span className="text-xs font-bold text-foreground block">
                  {urgentDoc.doc.title}
                </span>
                <span className="text-[11px] text-muted-foreground">
                  {urgentDoc.daysLeft !== null && urgentDoc.daysLeft < 0
                    ? `Expired ${Math.abs(urgentDoc.daysLeft)} days ago`
                    : `Expires in ${urgentDoc.daysLeft} days`}
                </span>
              </div>
              <span className="rounded-full bg-racing-red/15 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-racing-red">
                {urgentDoc.status === "expired" ? "EXPIRED" : "RENEW"}
              </span>
            </Link>
          )}
        </section>
      )}

      <section className="rounded-2xl border border-border bg-card p-4 shadow-2xs flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Droplets className="size-4 text-glacier-blue" />
            <h2 className="text-sm font-bold text-foreground">
              Fuel Economy &amp; Range
            </h2>
          </div>

          {activeBikeStats.mileageDeltaPercent !== null && (
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                activeBikeStats.mileageDeltaPercent >= 0
                  ? "bg-glacier-blue/20 text-sky-950 dark:text-sky-200"
                  : "bg-racing-red/15 text-racing-red"
              }`}
            >
              {activeBikeStats.mileageDeltaPercent >= 0 ? (
                <TrendingUp className="size-3" />
              ) : (
                <TrendingDown className="size-3" />
              )}
              <span>
                {activeBikeStats.mileageDeltaPercent > 0 ? "+" : ""}
                {activeBikeStats.mileageDeltaPercent}%
              </span>
            </span>
          )}
        </div>

        <div className="grid grid-cols-3 gap-2.5 text-center">
          <div className="rounded-xl border border-border/80 bg-background/60 p-2.5">
            <span className="font-mono text-[10px] text-muted-foreground block">
              LAST TANK
            </span>
            <span className="font-mono text-lg font-black text-foreground">
              {activeBikeStats.lastMileageKml !== null
                ? `${activeBikeStats.lastMileageKml}`
                : "—"}
            </span>
            <span className="block text-[10px] text-muted-foreground">
              km/L
            </span>
          </div>

          <div className="rounded-xl border border-glacier-blue/40 bg-glacier-blue/10 p-2.5">
            <span className="font-mono text-[10px] text-muted-foreground block">
              5-TANK AVG
            </span>
            <span className="font-mono text-lg font-black text-foreground">
              {activeBikeStats.rolling5MileageKml !== null
                ? `${activeBikeStats.rolling5MileageKml}`
                : "—"}
            </span>
            <span className="block text-[10px] text-muted-foreground">
              km/L
            </span>
          </div>

          <div className="rounded-xl border border-border/80 bg-background/60 p-2.5">
            <span className="font-mono text-[10px] text-muted-foreground block">
              EST. RANGE
            </span>
            <span className="font-mono text-lg font-black text-foreground">
              {activeBikeStats.estimatedRangeKm !== null
                ? `${activeBikeStats.estimatedRangeKm}`
                : "—"}
            </span>
            <span className="block text-[10px] text-muted-foreground">
              km/tank
            </span>
          </div>
        </div>

        {recentSegments.length > 0 ? (
          <div className="flex flex-col gap-1.5 pt-1">
            <div className="flex items-end gap-1.5 h-16 px-1">
              {recentSegments.map((seg) => {
                const heightPct = Math.max(
                  18,
                  Math.round((seg.kml / maxSegmentKml) * 100),
                );
                return (
                  <div
                    key={seg.logId}
                    className="flex-1 flex flex-col items-center justify-end gap-1 h-full"
                    title={`${seg.kml} km/L at ${seg.odometerKm} km`}
                  >
                    <span className="font-mono text-[9px] text-muted-foreground">
                      {seg.kml.toFixed(1)}
                    </span>
                    <div
                      className="w-full rounded-t-md bg-glacier-blue/80"
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                );
              })}
            </div>
            <span className="text-[10px] font-mono text-muted-foreground text-right">
              Last {recentSegments.length} full-tank fills (Lifetime:{" "}
              {activeBikeStats.lifetimeMileageKml ?? "—"} km/L)
            </span>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">
            Log two full-tank fill-ups to unlock tank-to-tank mileage &amp;
            range estimates.
          </p>
        )}
      </section>

      <section className="rounded-2xl border border-border bg-card p-4 shadow-2xs flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Gauge className="size-4 text-racing-red" />
            <h2 className="text-sm font-bold text-foreground">
              Running Costs &amp; Pace
            </h2>
          </div>
          <Link
            href="/garage/fuel"
            className="inline-flex items-center gap-1 text-xs font-semibold text-sky-950 dark:text-sky-200 hover:underline"
          >
            <span>Fuel Log</span>
            <ArrowRight className="size-3" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-xl border border-border/80 bg-background/60 p-3">
            <span className="font-mono text-[10px] text-muted-foreground block">
              THIS MONTH SPEND
            </span>
            <span className="font-mono text-base font-black text-foreground">
              {formatCurrency(
                activeBikeExpenseSummary?.thisMonthSpend ??
                  activeBikeStats.thisMonthFuelSpend,
                currency,
              )}
            </span>
          </div>

          <div className="rounded-xl border border-border/80 bg-background/60 p-3">
            <span className="font-mono text-[10px] text-muted-foreground block">
              RUNNING COST / KM
            </span>
            <span className="font-mono text-base font-black text-foreground">
              {activeBikeExpenseSummary?.runningCostPerKm !== null &&
              activeBikeExpenseSummary?.runningCostPerKm !== undefined
                ? `${formatCurrency(activeBikeExpenseSummary.runningCostPerKm, currency)}/km`
                : activeBikeStats.fuelCostPerKm !== null
                  ? `${formatCurrency(activeBikeStats.fuelCostPerKm, currency)}/km`
                  : "—"}
            </span>
          </div>

          <div className="rounded-xl border border-border/80 bg-background/60 p-3">
            <span className="font-mono text-[10px] text-muted-foreground block">
              RIDING PACE
            </span>
            <span className="font-mono text-base font-bold text-foreground">
              {activeBikeStats.avgDailyKm !== null
                ? `${activeBikeStats.avgDailyKm} km/day`
                : "—"}
            </span>
            {activeBikeStats.projectedAnnualKm !== null && (
              <span className="block text-[10px] font-mono text-muted-foreground">
                ~{activeBikeStats.projectedAnnualKm.toLocaleString("en-IN")}{" "}
                km/yr
              </span>
            )}
          </div>

          <div className="rounded-xl border border-border/80 bg-background/60 p-3">
            <span className="font-mono text-[10px] text-muted-foreground block">
              TOTAL SPEND ({activeBikeStats.distanceTrackedKm} km)
            </span>
            <span className="font-mono text-base font-bold text-foreground">
              {formatCurrency(
                activeBikeExpenseSummary?.totalSpend ??
                  activeBikeStats.totalFuelSpend,
                currency,
              )}
            </span>
          </div>
        </div>
      </section>

      {activeBikeSnapshot && (
        <section className="rounded-2xl border border-border bg-card p-4 shadow-2xs flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ClipboardCheck className="size-4 text-glacier-blue" />
              <h2 className="text-sm font-bold text-foreground">
                Day-Zero PDI Record
              </h2>
            </div>
            <span className="font-mono text-[10px] text-muted-foreground">
              {new Date(activeBikeSnapshot.completedAt).toLocaleDateString(
                "en-IN",
              )}
            </span>
          </div>

          {activeBikeSnapshot.baselineReadings.firstFreeServiceNote && (
            <p className="text-xs text-muted-foreground">
              1st Free Service:{" "}
              <strong className="text-foreground">
                {activeBikeSnapshot.baselineReadings.firstFreeServiceNote}
              </strong>
            </p>
          )}

          {activeBikeSnapshot.flaggedIssues.length > 0 ? (
            <div className="flex flex-col gap-1.5">
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-racing-red">
                <AlertTriangle className="size-3.5" />
                {activeBikeSnapshot.flaggedIssues.length} flagged{" "}
                {activeBikeSnapshot.flaggedIssues.length === 1
                  ? "issue"
                  : "issues"}{" "}
                from delivery
              </span>
              {activeBikeSnapshot.flaggedIssues.slice(0, 3).map((issue) => (
                <div
                  key={issue.itemId}
                  className="rounded-lg border border-racing-red/20 bg-racing-red/[0.04] px-2.5 py-1.5 text-xs"
                >
                  <span className="font-semibold text-foreground block">
                    {issue.label}
                  </span>
                  {issue.note && (
                    <span className="text-muted-foreground">{issue.note}</span>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              Delivery checklist completed with zero flagged defects.
            </p>
          )}
        </section>
      )}

      <section className="rounded-2xl border border-border bg-card p-4 shadow-2xs flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Fuel className="size-4 text-muted-foreground" />
            <h2 className="text-sm font-bold text-foreground">
              Recent Fill-ups
            </h2>
          </div>
          {activeBikeLogs.length > 0 && (
            <Link
              href="/garage/fuel"
              className="text-xs font-semibold text-sky-950 dark:text-sky-200 hover:underline"
            >
              See all ({activeBikeLogs.length})
            </Link>
          )}
        </div>

        {activeBikeLogs.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            No fill-ups logged yet. Tap &ldquo;Add Fill-up&rdquo; after your
            next petrol stop.
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            {activeBikeLogs.slice(0, 4).map((log) => {
              const seg = activeBikeStats.mileageSegments.find(
                (s) => s.logId === log.id,
              );
              return (
                <button
                  key={log.id}
                  type="button"
                  onClick={() => {
                    setEditingLog(log);
                    setFuelSheetOpen(true);
                  }}
                  className="flex items-center justify-between rounded-xl border border-border/80 bg-background/60 p-3 text-left hover:bg-muted/60 transition-colors"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-foreground">
                        {log.odometerKm.toLocaleString("en-IN")} km
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.2 font-mono text-[9px] font-bold ${
                          log.isFullTank
                            ? "bg-glacier-blue/20 text-sky-950 dark:text-sky-200"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {log.isFullTank ? "FULL" : "PARTIAL"}
                      </span>
                    </div>
                    <span className="text-[11px] text-muted-foreground">
                      {new Date(log.loggedAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                      })}{" "}
                      · {log.litres} L @ {log.pricePerLitre}/L
                    </span>
                  </div>

                  <div className="text-right">
                    <span className="font-mono text-xs font-bold text-foreground block">
                      {formatCurrency(log.totalCost, currency)}
                    </span>
                    {seg && (
                      <span className="font-mono text-[10px] font-bold text-sky-950 dark:text-sky-200">
                        {seg.kml} km/L
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {fuelSheetOpen && (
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
            setFuelSheetOpen(false);
            setEditingLog(null);
          }}
        />
      )}
    </CockpitShell>
  );
}
