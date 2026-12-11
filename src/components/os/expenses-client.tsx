"use client";

import { ArrowLeft, Download, Plus, Receipt, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { buildExpensesCsv, triggerFileDownload } from "@/lib/os/export";
import { deleteExpense, formatCurrency, saveExpense } from "@/lib/os/storage";
import type { ExpenseCategory } from "@/lib/os/types";
import { CockpitShell } from "./cockpit-shell";
import { PhotoAttachmentField } from "./photo-attachment-field";
import { useGarageData } from "./use-garage-data";

const QUICK_CATEGORIES: ExpenseCategory[] = [
  "wash",
  "parking",
  "puncture",
  "toll",
  "insurance",
  "challan",
  "accessories",
  "service",
  "other",
];

export function ExpensesClient() {
  const {
    loading,
    profile,
    allBikes,
    activeBike,
    activeBikeStats,
    activeBikeExpenses,
    activeBikeExpenseSummary,
    selectActiveBike,
    reload,
    triggerSync,
  } = useGarageData();

  const [formOpen, setFormOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<ExpenseCategory | "all">(
    "all",
  );
  const [category, setCategory] = useState<ExpenseCategory>("wash");
  const [amount, setAmount] = useState("");
  const [odometerKm, setOdometerKm] = useState("");
  const [note, setNote] = useState("");
  const [receiptPhotoDataUrl, setReceiptPhotoDataUrl] = useState<
    string | undefined
  >();
  const [previewReceipt, setPreviewReceipt] = useState<string | null>(null);

  if (loading) {
    return (
      <CockpitShell profile={profile} bikes={allBikes} activeBike={activeBike}>
        <div className="h-44 rounded-2xl border border-border bg-card animate-pulse" />
      </CockpitShell>
    );
  }

  if (!activeBike || !activeBikeStats || !activeBikeExpenseSummary) {
    return (
      <CockpitShell profile={profile} bikes={allBikes} activeBike={null}>
        <div className="rounded-2xl border border-border bg-card p-6 text-center text-xs text-muted-foreground">
          Add a motorcycle first to track expenses.
        </div>
      </CockpitShell>
    );
  }

  const currency = profile?.currency || "INR";
  const filtered =
    categoryFilter === "all"
      ? activeBikeExpenses
      : activeBikeExpenses.filter((e) => e.category === categoryFilter);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number.parseFloat(amount);
    if (!Number.isFinite(amt) || amt <= 0) return;

    await saveExpense({
      bikeId: activeBike.id,
      spentAt: Date.now(),
      odometerKm: odometerKm ? Number.parseFloat(odometerKm) : undefined,
      category,
      amount: amt,
      note: note.trim() || undefined,
      receiptPhotoDataUrl,
      source: "manual",
    });

    setAmount("");
    setNote("");
    setReceiptPhotoDataUrl(undefined);
    setFormOpen(false);
    await reload();
    void triggerSync();
  };

  const handleExportCsv = () => {
    const csv = buildExpensesCsv(activeBike, activeBikeExpenses);
    const slug = (activeBike.nickname || activeBike.model)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-");
    triggerFileDownload(`${slug}-expenses.csv`, csv, "text/csv;charset=utf-8");
  };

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
          <span>Garage</span>
        </Link>

        <div className="flex items-center gap-2">
          {activeBikeExpenses.length > 0 && (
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
              setOdometerKm(String(activeBikeStats.currentOdometerKm));
              setFormOpen(!formOpen);
            }}
            className="bg-racing-red text-white hover:bg-racing-red/90 text-xs font-bold gap-1"
          >
            <Plus className="size-3.5" />
            <span>Add Expense</span>
          </Button>
        </div>
      </div>

      <div>
        <h1 className="text-xl font-black tracking-tight text-foreground">
          Expense Ledger
        </h1>
        <p className="text-xs text-muted-foreground mt-0.5">
          Fuel, service, gear, and running expenses unified in one ledger.
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl border border-border bg-card p-2.5">
          <span className="font-mono text-[9px] text-muted-foreground block">
            THIS MONTH
          </span>
          <span className="font-mono text-sm font-black text-foreground">
            {formatCurrency(activeBikeExpenseSummary.thisMonthSpend, currency)}
          </span>
        </div>
        <div className="rounded-xl border border-border bg-card p-2.5">
          <span className="font-mono text-[9px] text-muted-foreground block">
            RUNNING / KM
          </span>
          <span className="font-mono text-sm font-black text-foreground">
            {activeBikeExpenseSummary.runningCostPerKm !== null
              ? `${formatCurrency(activeBikeExpenseSummary.runningCostPerKm, currency)}`
              : "—"}
          </span>
        </div>
        <div className="rounded-xl border border-glacier-blue/40 bg-glacier-blue/10 p-2.5">
          <span className="font-mono text-[9px] text-muted-foreground block">
            OWNERSHIP / KM
          </span>
          <span className="font-mono text-sm font-black text-foreground">
            {activeBikeExpenseSummary.ownershipCostPerKm !== null
              ? `${formatCurrency(activeBikeExpenseSummary.ownershipCostPerKm, currency)}`
              : "—"}
          </span>
        </div>
      </div>

      {formOpen && (
        <form
          onSubmit={handleSave}
          className="rounded-2xl border border-border bg-card p-4 flex flex-col gap-3"
        >
          <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            Quick Add Expense
          </span>

          <div className="flex flex-wrap gap-1.5">
            {QUICK_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-full px-3 py-1 text-xs font-mono capitalize transition-colors ${
                  category === cat
                    ? "bg-foreground text-background font-bold"
                    : "border border-border bg-background text-muted-foreground hover:text-foreground"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <input
              type="number"
              inputMode="decimal"
              step="0.01"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder={`Amount (${currency})`}
              className="min-h-10 rounded-xl border border-border bg-background px-3 text-sm font-mono font-bold"
            />
            <input
              type="number"
              inputMode="decimal"
              value={odometerKm}
              onChange={(e) => setOdometerKm(e.target.value)}
              placeholder="Odometer (km)"
              className="min-h-10 rounded-xl border border-border bg-background px-3 text-xs font-mono"
            />
          </div>

          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Note (optional)"
            className="min-h-10 rounded-xl border border-border bg-background px-3 text-xs"
          />

          <PhotoAttachmentField
            label="Receipt Photo"
            value={receiptPhotoDataUrl}
            onChange={setReceiptPhotoDataUrl}
          />

          <Button
            type="submit"
            className="min-h-11 bg-racing-red text-white font-bold hover:bg-racing-red/90"
          >
            Save Expense
          </Button>
        </form>
      )}

      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {(["all", "fuel", ...QUICK_CATEGORIES] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`rounded-full px-3 py-1 font-mono text-[10px] uppercase shrink-0 transition-colors ${
              categoryFilter === cat
                ? "bg-glacier-blue text-slate-950 font-bold"
                : "border border-border bg-card text-muted-foreground"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-2">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-6 text-center text-xs text-muted-foreground flex flex-col items-center gap-2">
            <Receipt className="size-5 text-muted-foreground" />
            <span>No expenses recorded in this category.</span>
          </div>
        ) : (
          filtered.map((exp) => (
            <div
              key={exp.id}
              className="flex items-center justify-between rounded-2xl border border-border bg-card p-3.5 gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                {exp.receiptPhotoDataUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewReceipt(exp.receiptPhotoDataUrl || null)
                    }
                    className="size-10 rounded-lg overflow-hidden border border-border shrink-0"
                  >
                    {/* biome-ignore lint/performance/noImgElement: compressed base64 receipt */}
                    <img
                      src={exp.receiptPhotoDataUrl}
                      alt="Receipt"
                      className="size-full object-cover"
                    />
                  </button>
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-mono text-xs font-bold uppercase text-foreground">
                      {exp.category}
                    </span>
                    <span className="rounded bg-muted px-1.5 py-0.2 font-mono text-[9px] uppercase text-muted-foreground">
                      {exp.source}
                    </span>
                  </div>
                  <span className="text-xs text-muted-foreground block truncate">
                    {new Date(exp.spentAt).toLocaleDateString("en-IN")}
                    {exp.note ? ` · ${exp.note}` : ""}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="font-mono text-sm font-bold text-foreground">
                  {formatCurrency(exp.amount, currency)}
                </span>
                {exp.source === "manual" && (
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteExpense(exp.id);
                      await reload();
                      void triggerSync();
                    }}
                    className="text-muted-foreground hover:text-racing-red p-1"
                    title="Delete expense"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {previewReceipt && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
        >
          <div className="relative max-w-lg w-full rounded-2xl overflow-hidden bg-black">
            <button
              type="button"
              onClick={() => setPreviewReceipt(null)}
              className="absolute top-3 right-3 size-8 rounded-full bg-black/70 text-white flex items-center justify-center"
            >
              <X className="size-4" />
            </button>
            {/* biome-ignore lint/performance/noImgElement: fullscreen receipt */}
            <img
              src={previewReceipt}
              alt="Receipt fullscreen"
              className="w-full max-h-[80vh] object-contain"
            />
          </div>
        </div>
      )}
    </CockpitShell>
  );
}
