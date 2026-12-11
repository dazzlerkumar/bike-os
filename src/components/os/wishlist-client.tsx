"use client";

import {
  ArrowLeft,
  ExternalLink,
  Plus,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  deleteWishlistItem,
  formatCurrency,
  saveWishlistItem,
} from "@/lib/os/storage";
import type {
  WishlistItem,
  WishlistPriority,
  WishlistStatus,
} from "@/lib/os/types";
import { CockpitShell } from "./cockpit-shell";
import { useGarageData } from "./use-garage-data";

export function WishlistClient() {
  const {
    loading,
    profile,
    allBikes,
    activeBike,
    activeBikeWishlist,
    selectActiveBike,
    reload,
    triggerSync,
  } = useGarageData();

  const [formOpen, setFormOpen] = useState(false);
  const [name, setName] = useState("");
  const [estimatedPrice, setEstimatedPrice] = useState("");
  const [priority, setPriority] = useState<WishlistPriority>("medium");
  const [link, setLink] = useState("");
  const [notes, setNotes] = useState("");
  const [buyingItem, setBuyingItem] = useState<WishlistItem | null>(null);
  const [actualPrice, setActualPrice] = useState("");

  if (loading) {
    return (
      <CockpitShell profile={profile} bikes={allBikes} activeBike={activeBike}>
        <div className="h-44 rounded-2xl border border-border bg-card animate-pulse" />
      </CockpitShell>
    );
  }

  if (!activeBike) {
    return (
      <CockpitShell profile={profile} bikes={allBikes} activeBike={null}>
        <div className="rounded-2xl border border-border bg-card p-6 text-center text-xs text-muted-foreground">
          Add a motorcycle first to build an accessories wishlist.
        </div>
      </CockpitShell>
    );
  }

  const currency = profile?.currency || "INR";
  const pendingItems = activeBikeWishlist.filter(
    (w) => w.status === "wishlist" || w.status === "ordered",
  );
  const totalEstimated = pendingItems.reduce(
    (sum, w) => sum + (w.estimatedPrice || 0),
    0,
  );
  const highPriorityEstimated = pendingItems
    .filter((w) => w.priority === "high")
    .reduce((sum, w) => sum + (w.estimatedPrice || 0), 0);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await saveWishlistItem({
      bikeId: activeBike.id,
      name: name.trim(),
      estimatedPrice: estimatedPrice
        ? Number.parseFloat(estimatedPrice)
        : undefined,
      priority,
      status: "wishlist",
      link: link.trim() || undefined,
      notes: notes.trim() || undefined,
    });
    setName("");
    setEstimatedPrice("");
    setLink("");
    setNotes("");
    setFormOpen(false);
    await reload();
    void triggerSync();
  };

  const handleStatusChange = async (
    item: WishlistItem,
    nextStatus: WishlistStatus,
  ) => {
    if (nextStatus === "bought" && !item.actualPrice) {
      setBuyingItem(item);
      setActualPrice(item.estimatedPrice ? String(item.estimatedPrice) : "");
      return;
    }
    await saveWishlistItem({
      ...item,
      status: nextStatus,
    });
    await reload();
    void triggerSync();
  };

  const handleConfirmPurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!buyingItem) return;
    const price = Number.parseFloat(actualPrice || "0");
    await saveWishlistItem({
      ...buyingItem,
      status: "bought",
      actualPrice: Number.isFinite(price) && price > 0 ? price : undefined,
    });
    setBuyingItem(null);
    setActualPrice("");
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
          onClick={() => setFormOpen(!formOpen)}
          className="bg-racing-red text-white hover:bg-racing-red/90 text-xs font-bold gap-1"
        >
          <Plus className="size-3.5" />
          <span>Add Gear</span>
        </Button>
      </div>

      <div>
        <h1 className="text-xl font-black tracking-tight text-foreground">
          Accessories &amp; Gear Wishlist
        </h1>
        <p className="text-xs text-muted-foreground mt-0.5">
          Marking an item bought logs its actual cost straight into your Expense
          Ledger.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-xl border border-border bg-card p-3">
          <span className="font-mono text-[10px] text-muted-foreground block">
            WISHLIST ESTIMATE
          </span>
          <span className="font-mono text-base font-black text-foreground">
            {formatCurrency(totalEstimated, currency)}
          </span>
        </div>
        <div className="rounded-xl border border-racing-red/30 bg-racing-red/[0.06] p-3">
          <span className="font-mono text-[10px] text-muted-foreground block">
            HIGH PRIORITY
          </span>
          <span className="font-mono text-base font-black text-racing-red">
            {formatCurrency(highPriorityEstimated, currency)}
          </span>
        </div>
      </div>

      {formOpen && (
        <form
          onSubmit={handleAdd}
          className="rounded-2xl border border-border bg-card p-4 flex flex-col gap-3"
        >
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Accessory name (e.g. Crash Guard, Saddle Stay)"
            className="min-h-10 rounded-xl border border-border bg-background px-3 text-xs"
          />

          <div className="grid grid-cols-2 gap-3">
            <input
              type="number"
              inputMode="decimal"
              value={estimatedPrice}
              onChange={(e) => setEstimatedPrice(e.target.value)}
              placeholder={`Est. Price (${currency})`}
              className="min-h-10 rounded-xl border border-border bg-background px-3 text-xs font-mono"
            />
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as WishlistPriority)}
              className="min-h-10 rounded-xl border border-border bg-background px-3 text-xs"
            >
              <option value="high">High Priority</option>
              <option value="medium">Medium Priority</option>
              <option value="low">Low Priority</option>
            </select>
          </div>

          <input
            type="url"
            value={link}
            onChange={(e) => setLink(e.target.value)}
            placeholder="Product link (optional)"
            className="min-h-10 rounded-xl border border-border bg-background px-3 text-xs"
          />

          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Compatibility / notes (optional)"
            className="min-h-10 rounded-xl border border-border bg-background px-3 text-xs"
          />

          <Button
            type="submit"
            className="min-h-11 bg-racing-red text-white font-bold hover:bg-racing-red/90"
          >
            Add to Wishlist
          </Button>
        </form>
      )}

      {buyingItem && (
        <form
          onSubmit={handleConfirmPurchase}
          className="rounded-2xl border border-glacier-blue bg-glacier-blue/10 p-4 flex flex-col gap-3"
        >
          <span className="text-xs font-bold text-foreground">
            Mark &ldquo;{buyingItem.name}&rdquo; Bought — Actual Price (
            {currency})
          </span>
          <div className="flex gap-2">
            <input
              type="number"
              inputMode="decimal"
              step="0.01"
              required
              value={actualPrice}
              onChange={(e) => setActualPrice(e.target.value)}
              placeholder="Actual paid"
              className="min-h-10 flex-1 rounded-xl border border-border bg-background px-3 text-sm font-mono font-bold"
            />
            <Button
              type="submit"
              className="min-h-10 bg-foreground text-background font-bold text-xs"
            >
              Save &amp; Log Expense
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setBuyingItem(null)}
              className="min-h-10 text-xs"
            >
              Cancel
            </Button>
          </div>
        </form>
      )}

      <div className="flex flex-col gap-2.5">
        {activeBikeWishlist.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-6 text-center text-xs text-muted-foreground flex flex-col items-center gap-2">
            <ShoppingBag className="size-5 text-muted-foreground" />
            <span>No accessories saved yet.</span>
          </div>
        ) : (
          activeBikeWishlist.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-border bg-card p-3.5 flex flex-col gap-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-sm font-bold text-foreground">
                      {item.name}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.2 font-mono text-[9px] font-bold uppercase ${
                        item.priority === "high"
                          ? "bg-racing-red/15 text-racing-red"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {item.priority}
                    </span>
                  </div>
                  <span className="font-mono text-xs text-muted-foreground">
                    {item.actualPrice
                      ? `Paid ${formatCurrency(item.actualPrice, currency)}`
                      : item.estimatedPrice
                        ? `Est. ${formatCurrency(item.estimatedPrice, currency)}`
                        : "Price not set"}
                  </span>
                  {item.notes && (
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {item.notes}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {item.link && (
                    <a
                      href={item.link}
                      target="_blank"
                      rel="noreferrer"
                      className="p-1.5 text-muted-foreground hover:text-foreground"
                      title="Open link"
                    >
                      <ExternalLink className="size-3.5" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteWishlistItem(item.id);
                      await reload();
                      void triggerSync();
                    }}
                    className="p-1.5 text-muted-foreground hover:text-racing-red"
                    title="Delete item"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    "wishlist",
                    "ordered",
                    "bought",
                    "installed",
                  ] as WishlistStatus[]
                ).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => handleStatusChange(item, st)}
                    className={`rounded-full px-2.5 py-1 font-mono text-[10px] uppercase transition-colors ${
                      item.status === st
                        ? "bg-glacier-blue text-slate-950 font-bold"
                        : "border border-border bg-background text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </CockpitShell>
  );
}
