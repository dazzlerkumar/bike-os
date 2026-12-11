"use client";

import { AlertTriangle, Fuel, Trash2, X } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { solveFuelFields, validateFuelInput } from "@/lib/os/stats";
import type { Bike, FuelGrade, FuelLog } from "@/lib/os/types";

interface FuelSheetProps {
  bike: Bike;
  currentOdometerKm: number;
  lastFullOdometerKm?: number;
  lastPricePerLitre?: number;
  initialLog?: FuelLog | null;
  currency?: string;
  onSave: (
    data: Omit<FuelLog, "id" | "userId" | "createdAt" | "updatedAt"> & {
      id?: string;
      createdAt?: number;
    },
  ) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
  onClose: () => void;
}

function toDateInputValue(ts: number): string {
  const d = new Date(ts);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function FuelSheet({
  bike,
  currentOdometerKm,
  lastFullOdometerKm,
  lastPricePerLitre,
  initialLog,
  currency = "INR",
  onSave,
  onDelete,
  onClose,
}: FuelSheetProps) {
  const isEditing = Boolean(initialLog);

  const [dateStr, setDateStr] = useState<string>(
    toDateInputValue(initialLog?.loggedAt ?? Date.now()),
  );
  const [odometer, setOdometer] = useState<string>(
    initialLog
      ? String(initialLog.odometerKm)
      : String(currentOdometerKm || ""),
  );
  const [litres, setLitres] = useState<string>(
    initialLog ? String(initialLog.litres) : "",
  );
  const [pricePerLitre, setPricePerLitre] = useState<string>(
    initialLog
      ? String(initialLog.pricePerLitre)
      : lastPricePerLitre
        ? String(lastPricePerLitre)
        : "",
  );
  const [totalCost, setTotalCost] = useState<string>(
    initialLog ? String(initialLog.totalCost) : "",
  );
  const [isFullTank, setIsFullTank] = useState<boolean>(
    initialLog ? initialLog.isFullTank : true,
  );
  const [missedPreviousFill, setMissedPreviousFill] = useState<boolean>(
    initialLog ? initialLog.missedPreviousFill : false,
  );
  const [fuelGrade, setFuelGrade] = useState<FuelGrade>(
    initialLog?.fuelGrade ?? "regular",
  );
  const [stationName, setStationName] = useState<string>(
    initialLog?.stationName ?? "",
  );
  const [notes, setNotes] = useState<string>(initialLog?.notes ?? "");
  const [showExtras, setShowExtras] = useState<boolean>(
    Boolean(
      initialLog?.stationName ||
        initialLog?.notes ||
        initialLog?.missedPreviousFill,
    ),
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAmountChange = (
    field: "litres" | "pricePerLitre" | "totalCost",
    raw: string,
  ) => {
    const next = solveFuelFields({
      litres: field === "litres" ? raw : litres,
      pricePerLitre: field === "pricePerLitre" ? raw : pricePerLitre,
      totalCost: field === "totalCost" ? raw : totalCost,
      edited: field,
    });
    setLitres(next.litres);
    setPricePerLitre(next.pricePerLitre);
    setTotalCost(next.totalCost);
  };

  const warnings = useMemo(() => {
    if (isEditing) return [];
    const odoNum = Number.parseFloat(odometer);
    const litresNum = Number.parseFloat(litres);
    return validateFuelInput({
      odometerKm: odoNum,
      previousOdometerKm: currentOdometerKm,
      litres: litresNum,
      tankCapacityL: bike.specs.tankCapacityL,
      lastFullOdometerKm,
      isFullTank: isFullTank && !missedPreviousFill,
    });
  }, [
    isEditing,
    odometer,
    litres,
    currentOdometerKm,
    bike.specs.tankCapacityL,
    lastFullOdometerKm,
    isFullTank,
    missedPreviousFill,
  ]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const odoVal = Number.parseFloat(odometer);
    const litresVal = Number.parseFloat(litres);
    const priceVal = Number.parseFloat(pricePerLitre);
    const totalVal = Number.parseFloat(totalCost);

    if (!Number.isFinite(odoVal) || odoVal < 0) {
      setError("Enter a valid odometer reading.");
      return;
    }
    if (!Number.isFinite(litresVal) || litresVal <= 0) {
      setError("Enter fuel volume in litres.");
      return;
    }
    if (!Number.isFinite(totalVal) || totalVal <= 0) {
      setError("Enter total amount or price per litre.");
      return;
    }

    const resolvedPrice =
      Number.isFinite(priceVal) && priceVal > 0
        ? priceVal
        : Math.round((totalVal / litresVal) * 100) / 100;

    const [y, m, d] = dateStr.split("-").map(Number);
    const now = new Date();
    const loggedAt =
      y && m && d
        ? new Date(
            y,
            m - 1,
            d,
            now.getHours(),
            now.getMinutes(),
            now.getSeconds(),
          ).getTime()
        : Date.now();

    setSaving(true);
    try {
      await onSave({
        id: initialLog?.id,
        createdAt: initialLog?.createdAt,
        bikeId: bike.id,
        loggedAt,
        odometerKm: odoVal,
        litres: litresVal,
        pricePerLitre: resolvedPrice,
        totalCost: totalVal,
        isFullTank,
        missedPreviousFill,
        fuelGrade,
        stationName: stationName.trim() || undefined,
        notes: notes.trim() || undefined,
      });
      onClose();
    } catch {
      setError("Could not save fill-up locally.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEditing ? "Edit fuel fill-up" : "Log fuel fill-up"}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4"
    >
      <div className="w-full max-w-md rounded-t-2xl sm:rounded-2xl border border-border bg-card shadow-xl max-h-[92dvh] overflow-y-auto">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-card/95 backdrop-blur-md px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="flex size-8 items-center justify-center rounded-lg bg-racing-red/15 text-racing-red">
              <Fuel className="size-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-foreground leading-tight">
                {isEditing ? "Edit Fill-up" : "Log Fuel Fill-up"}
              </h2>
              <p className="text-[11px] text-muted-foreground">
                {bike.nickname || `${bike.make} ${bike.model}`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label="Close"
          >
            <X className="size-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 p-4">
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-muted-foreground">
                Odometer (km)
              </span>
              <input
                type="number"
                inputMode="decimal"
                step="0.1"
                value={odometer}
                onChange={(e) => setOdometer(e.target.value)}
                placeholder={String(currentOdometerKm)}
                className="min-h-11 rounded-xl border border-border bg-background px-3 text-base font-mono font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-glacier-blue"
                required
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-muted-foreground">
                Date
              </span>
              <input
                type="date"
                value={dateStr}
                onChange={(e) => setDateStr(e.target.value)}
                className="min-h-11 rounded-xl border border-border bg-background px-3 text-sm font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-glacier-blue"
              />
            </label>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-muted-foreground">
                Litres
              </span>
              <input
                type="number"
                inputMode="decimal"
                step="0.01"
                value={litres}
                onChange={(e) => handleAmountChange("litres", e.target.value)}
                placeholder="0.00"
                className="min-h-11 rounded-xl border border-border bg-background px-3 text-base font-mono font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-glacier-blue"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-muted-foreground">
                {currency}/L
              </span>
              <input
                type="number"
                inputMode="decimal"
                step="0.01"
                value={pricePerLitre}
                onChange={(e) =>
                  handleAmountChange("pricePerLitre", e.target.value)
                }
                placeholder="105.00"
                className="min-h-11 rounded-xl border border-border bg-background px-3 text-base font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-glacier-blue"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-muted-foreground">
                Total ({currency})
              </span>
              <input
                type="number"
                inputMode="decimal"
                step="0.01"
                value={totalCost}
                onChange={(e) =>
                  handleAmountChange("totalCost", e.target.value)
                }
                placeholder="500"
                className="min-h-11 rounded-xl border border-border bg-background px-3 text-base font-mono font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-glacier-blue"
              />
            </label>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/40 p-3">
            <div>
              <span className="text-xs font-bold text-foreground block">
                Full tank fill-up
              </span>
              <span className="text-[11px] text-muted-foreground">
                Calculates exact tank-to-tank mileage
              </span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={isFullTank}
              onClick={() => setIsFullTank(!isFullTank)}
              className={`min-h-9 rounded-full px-4 text-xs font-mono font-bold transition-colors ${
                isFullTank
                  ? "bg-glacier-blue text-slate-950"
                  : "border border-border bg-card text-muted-foreground"
              }`}
            >
              {isFullTank ? "FULL" : "PARTIAL"}
            </button>
          </div>

          <div className="flex items-center gap-2">
            {(["regular", "premium", "e20"] as FuelGrade[]).map((grade) => (
              <button
                key={grade}
                type="button"
                onClick={() => setFuelGrade(grade)}
                className={`min-h-9 flex-1 rounded-lg border text-xs font-mono uppercase transition-colors ${
                  fuelGrade === grade
                    ? "border-glacier-blue bg-glacier-blue/20 font-bold text-foreground"
                    : "border-border bg-background text-muted-foreground hover:text-foreground"
                }`}
              >
                {grade}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowExtras(!showExtras)}
            className="text-left text-xs font-medium text-muted-foreground hover:text-foreground underline-offset-4 hover:underline"
          >
            {showExtras
              ? "Hide station, notes & missed-fill options"
              : "+ Add station, notes or missed previous fill"}
          </button>

          {showExtras && (
            <div className="flex flex-col gap-3 rounded-xl border border-border bg-muted/20 p-3">
              <label className="flex items-center justify-between gap-2 text-xs cursor-pointer">
                <span className="text-foreground font-medium">
                  Missed logging previous fill-up
                </span>
                <input
                  type="checkbox"
                  checked={missedPreviousFill}
                  onChange={(e) => setMissedPreviousFill(e.target.checked)}
                  className="size-4 accent-racing-red"
                />
              </label>

              <input
                type="text"
                value={stationName}
                onChange={(e) => setStationName(e.target.value)}
                placeholder="Fuel station (optional)"
                className="min-h-10 rounded-lg border border-border bg-background px-3 text-xs text-foreground placeholder:text-muted-foreground"
              />

              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Notes (optional)"
                className="min-h-10 rounded-lg border border-border bg-background px-3 text-xs text-foreground placeholder:text-muted-foreground"
              />
            </div>
          )}

          {warnings.length > 0 && (
            <div className="flex flex-col gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-foreground">
              {warnings.map((w) => (
                <div key={w} className="flex items-start gap-2">
                  <AlertTriangle className="size-4 shrink-0 text-amber-600 mt-0.5" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}

          {error && (
            <p className="rounded-lg bg-racing-red/10 px-3 py-2 text-xs font-medium text-racing-red">
              {error}
            </p>
          )}

          <div className="flex items-center gap-2 pt-1 pb-[env(safe-area-inset-bottom,0px)]">
            {isEditing && initialLog && onDelete && (
              <Button
                type="button"
                variant="outline"
                onClick={async () => {
                  await onDelete(initialLog.id);
                  onClose();
                }}
                className="min-h-12 px-3.5 text-racing-red border-racing-red/30 hover:bg-racing-red/10"
                title="Delete entry"
              >
                <Trash2 className="size-4" />
              </Button>
            )}

            <Button
              type="submit"
              disabled={saving}
              className="min-h-12 flex-1 bg-racing-red font-bold text-white hover:bg-racing-red/90 shadow-md shadow-racing-red/20"
            >
              {saving
                ? "Saving..."
                : isEditing
                  ? "Save Changes"
                  : "Save Fill-up"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
