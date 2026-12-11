"use client";

import { ArrowLeft, Plus, Trash2, Wrench, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  deleteServiceItem,
  deleteServiceVisit,
  formatCurrency,
  saveServiceItem,
  saveServiceVisit,
  seedDefaultServiceItems,
} from "@/lib/os/storage";
import { CockpitShell } from "./cockpit-shell";
import { PhotoAttachmentField } from "./photo-attachment-field";
import { useGarageData } from "./use-garage-data";

export function ServiceClient() {
  const {
    loading,
    profile,
    allBikes,
    activeBike,
    activeBikeStats,
    activeBikeServiceStatuses,
    activeBikeServiceVisits,
    activeBikeSnapshot,
    selectActiveBike,
    reload,
    triggerSync,
  } = useGarageData();

  const [visitOpen, setVisitOpen] = useState(false);
  const [itemFormOpen, setItemFormOpen] = useState(false);

  const [newItemName, setNewItemName] = useState("");
  const [newItemKm, setNewItemKm] = useState("");
  const [newItemDays, setNewItemDays] = useState("");

  const [visitDate, setVisitDate] = useState("");
  const [visitOdo, setVisitOdo] = useState("");
  const [workshopName, setWorkshopName] = useState("");
  const [totalCost, setTotalCost] = useState("");
  const [visitNotes, setVisitNotes] = useState("");
  const [itemsDone, setItemsDone] = useState<string[]>([]);
  const [billPhotoDataUrl, setBillPhotoDataUrl] = useState<
    string | undefined
  >();
  const [previewBill, setPreviewBill] = useState<string | null>(null);

  useEffect(() => {
    if (activeBikeStats && visitOpen && !visitOdo) {
      setVisitOdo(String(activeBikeStats.currentOdometerKm));
    }
  }, [activeBikeStats, visitOpen, visitOdo]);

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
        <div className="rounded-2xl border border-border bg-card p-6 text-center text-xs text-muted-foreground">
          Add a motorcycle first to track service intervals.
        </div>
      </CockpitShell>
    );
  }

  const currency = profile?.currency || "INR";

  const handleSeedDefaults = async () => {
    await seedDefaultServiceItems(
      activeBike,
      activeBikeSnapshot?.baselineReadings.firstFreeServiceNote,
    );
    await reload();
    void triggerSync();
  };

  const handleCreateItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemName.trim()) return;
    await saveServiceItem({
      bikeId: activeBike.id,
      name: newItemName.trim(),
      intervalKm: newItemKm ? Number.parseInt(newItemKm, 10) : undefined,
      intervalDays: newItemDays ? Number.parseInt(newItemDays, 10) : undefined,
      lastDoneOdometerKm: activeBikeStats.currentOdometerKm,
      lastDoneDate: new Date().toISOString().split("T")[0],
    });
    setNewItemName("");
    setNewItemKm("");
    setNewItemDays("");
    setItemFormOpen(false);
    await reload();
    void triggerSync();
  };

  const handleSaveVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    const odoNum = Number.parseFloat(visitOdo);
    const costNum = Number.parseFloat(totalCost || "0");
    if (!Number.isFinite(odoNum) || odoNum < 0) return;

    await saveServiceVisit({
      bikeId: activeBike.id,
      visitDate,
      odometerKm: odoNum,
      workshopName: workshopName.trim() || undefined,
      totalCost: Number.isFinite(costNum) ? costNum : 0,
      notes: visitNotes.trim() || undefined,
      itemsDone,
      billPhotoDataUrl,
    });

    setVisitOpen(false);
    setWorkshopName("");
    setTotalCost("");
    setVisitNotes("");
    setItemsDone([]);
    setBillPhotoDataUrl(undefined);
    await reload();
    void triggerSync();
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

        <Button
          type="button"
          size="sm"
          onClick={() => {
            setVisitDate(new Date().toISOString().split("T")[0]);
            setVisitOdo(String(activeBikeStats.currentOdometerKm));
            setVisitOpen(true);
          }}
          className="bg-racing-red text-white hover:bg-racing-red/90 text-xs font-bold gap-1"
        >
          <Plus className="size-3.5" />
          <span>Log Service</span>
        </Button>
      </div>

      <div>
        <h1 className="text-xl font-black tracking-tight text-foreground">
          Service Schedule &amp; Visits
        </h1>
        <p className="text-xs text-muted-foreground mt-0.5">
          Track km &amp; time intervals; logging a visit resets due dates and
          adds an expense entry.
        </p>
      </div>

      <section className="rounded-2xl border border-border bg-card p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <Wrench className="size-3.5 text-glacier-blue" />
            Service Items ({activeBikeServiceStatuses.length})
          </span>
          <button
            type="button"
            onClick={() => setItemFormOpen(!itemFormOpen)}
            className="text-xs font-semibold text-sky-950 dark:text-sky-200 hover:underline"
          >
            {itemFormOpen ? "Cancel" : "+ Custom Item"}
          </button>
        </div>

        {itemFormOpen && (
          <form
            onSubmit={handleCreateItem}
            className="flex flex-col gap-2.5 rounded-xl border border-border bg-background/60 p-3"
          >
            <input
              type="text"
              required
              value={newItemName}
              onChange={(e) => setNewItemName(e.target.value)}
              placeholder="Item name (e.g. Spark Plug, Coolant)"
              className="min-h-10 rounded-lg border border-border bg-background px-3 text-xs text-foreground"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                inputMode="numeric"
                value={newItemKm}
                onChange={(e) => setNewItemKm(e.target.value)}
                placeholder="Every km (e.g. 5000)"
                className="min-h-10 rounded-lg border border-border bg-background px-3 text-xs font-mono text-foreground"
              />
              <input
                type="number"
                inputMode="numeric"
                value={newItemDays}
                onChange={(e) => setNewItemDays(e.target.value)}
                placeholder="Every days (e.g. 180)"
                className="min-h-10 rounded-lg border border-border bg-background px-3 text-xs font-mono text-foreground"
              />
            </div>
            <Button
              type="submit"
              size="sm"
              className="bg-foreground text-background text-xs font-bold"
            >
              Add Service Item
            </Button>
          </form>
        )}

        {activeBikeServiceStatuses.length === 0 ? (
          <div className="flex flex-col gap-2 items-start">
            <p className="text-xs text-muted-foreground">
              No service schedule set for this bike yet.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleSeedDefaults}
              className="text-xs font-semibold"
            >
              Load Default Two-Wheeler Schedule
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {activeBikeServiceStatuses.map((s) => (
              <div
                key={s.item.id}
                className={`flex items-center justify-between rounded-xl border p-3 ${
                  s.status === "overdue"
                    ? "border-racing-red/40 bg-racing-red/[0.05]"
                    : s.status === "due_soon"
                      ? "border-amber-500/40 bg-amber-500/10"
                      : "border-border/80 bg-background/60"
                }`}
              >
                <div className="min-w-0 pr-2">
                  <span className="text-xs font-bold text-foreground block">
                    {s.item.name}
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    {s.remainingKm !== null
                      ? s.remainingKm <= 0
                        ? `Overdue by ${Math.abs(s.remainingKm)} km`
                        : `${s.remainingKm} km left`
                      : ""}
                    {s.remainingKm !== null && s.remainingDays !== null
                      ? " · "
                      : ""}
                    {s.remainingDays !== null
                      ? s.remainingDays <= 0
                        ? `${Math.abs(s.remainingDays)}d overdue`
                        : `${s.remainingDays}d left`
                      : ""}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                      s.status === "overdue"
                        ? "bg-racing-red text-white"
                        : s.status === "due_soon"
                          ? "bg-amber-500/20 text-amber-700 dark:text-amber-300"
                          : "bg-glacier-blue/20 text-sky-950 dark:text-sky-200"
                    }`}
                  >
                    {s.status.replace("_", " ")}
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteServiceItem(s.item.id);
                      await reload();
                      void triggerSync();
                    }}
                    className="text-muted-foreground hover:text-racing-red p-1"
                    title="Delete item"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-border bg-card p-4 flex flex-col gap-3">
        <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
          Service History ({activeBikeServiceVisits.length})
        </span>

        {activeBikeServiceVisits.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            No service visits logged yet.
          </p>
        ) : (
          <div className="flex flex-col gap-2.5">
            {activeBikeServiceVisits.map((visit) => (
              <div
                key={visit.id}
                className="rounded-xl border border-border/80 bg-background/60 p-3 flex flex-col gap-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-bold text-foreground block">
                      {visit.visitDate} ·{" "}
                      {visit.odometerKm.toLocaleString("en-IN")} km
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      {visit.workshopName || "Workshop"} ·{" "}
                      {visit.itemsDone.length} item(s) serviced
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-foreground">
                      {formatCurrency(visit.totalCost, currency)}
                    </span>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteServiceVisit(visit.id);
                        await reload();
                        void triggerSync();
                      }}
                      className="text-muted-foreground hover:text-racing-red p-1"
                      title="Delete visit"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>

                {visit.notes && (
                  <p className="text-xs text-muted-foreground">{visit.notes}</p>
                )}

                {visit.billPhotoDataUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewBill(visit.billPhotoDataUrl || null)
                    }
                    className="w-fit rounded-lg overflow-hidden border border-border"
                  >
                    {/* biome-ignore lint/performance/noImgElement: compressed base64 bill photo */}
                    <img
                      src={visit.billPhotoDataUrl}
                      alt="Service bill"
                      className="size-16 object-cover"
                    />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {visitOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4"
        >
          <div className="w-full max-w-md rounded-t-2xl sm:rounded-2xl border border-border bg-card shadow-xl max-h-[92dvh] overflow-y-auto">
            <div className="sticky top-0 flex items-center justify-between border-b border-border bg-card px-4 py-3">
              <h2 className="text-sm font-bold text-foreground">
                Log Service Visit
              </h2>
              <button
                type="button"
                onClick={() => setVisitOpen(false)}
                className="p-1 text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>

            <form
              onSubmit={handleSaveVisit}
              className="flex flex-col gap-3.5 p-4"
            >
              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold">Date</span>
                  <input
                    type="date"
                    value={visitDate}
                    onChange={(e) => setVisitDate(e.target.value)}
                    className="min-h-10 rounded-xl border border-border bg-background px-3 text-xs font-mono"
                    required
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold">Odometer (km)</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    value={visitOdo}
                    onChange={(e) => setVisitOdo(e.target.value)}
                    className="min-h-10 rounded-xl border border-border bg-background px-3 text-sm font-mono font-bold"
                    required
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold">Workshop</span>
                  <input
                    type="text"
                    value={workshopName}
                    onChange={(e) => setWorkshopName(e.target.value)}
                    placeholder="Authorized / Local"
                    className="min-h-10 rounded-xl border border-border bg-background px-3 text-xs"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold">
                    Total Cost ({currency})
                  </span>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    value={totalCost}
                    onChange={(e) => setTotalCost(e.target.value)}
                    placeholder="0 for free"
                    className="min-h-10 rounded-xl border border-border bg-background px-3 text-sm font-mono font-bold"
                  />
                </label>
              </div>

              {activeBikeServiceStatuses.length > 0 && (
                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-semibold">
                    Items Serviced (resets intervals)
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {activeBikeServiceStatuses.map((s) => {
                      const checked = itemsDone.includes(s.item.id);
                      return (
                        <button
                          key={s.item.id}
                          type="button"
                          onClick={() =>
                            setItemsDone((prev) =>
                              checked
                                ? prev.filter((id) => id !== s.item.id)
                                : [...prev, s.item.id],
                            )
                          }
                          className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                            checked
                              ? "bg-glacier-blue text-slate-950 font-bold"
                              : "border border-border bg-background text-muted-foreground"
                          }`}
                        >
                          {s.item.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <textarea
                rows={2}
                value={visitNotes}
                onChange={(e) => setVisitNotes(e.target.value)}
                placeholder="Notes, parts replaced, advisor feedback..."
                className="rounded-xl border border-border bg-background p-2.5 text-xs resize-none"
              />

              <PhotoAttachmentField
                label="Service Bill Photo"
                value={billPhotoDataUrl}
                onChange={setBillPhotoDataUrl}
              />

              <Button
                type="submit"
                className="min-h-11 bg-racing-red text-white font-bold hover:bg-racing-red/90"
              >
                Save Service Visit
              </Button>
            </form>
          </div>
        </div>
      )}

      {previewBill && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
        >
          <div className="relative max-w-lg w-full rounded-2xl overflow-hidden bg-black">
            <button
              type="button"
              onClick={() => setPreviewBill(null)}
              className="absolute top-3 right-3 size-8 rounded-full bg-black/70 text-white flex items-center justify-center"
            >
              <X className="size-4" />
            </button>
            {/* biome-ignore lint/performance/noImgElement: fullscreen bill photo */}
            <img
              src={previewBill}
              alt="Service bill fullscreen"
              className="w-full max-h-[80vh] object-contain"
            />
          </div>
        </div>
      )}
    </CockpitShell>
  );
}
