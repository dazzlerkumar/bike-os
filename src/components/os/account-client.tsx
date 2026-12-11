"use client";

import { Check, Cloud, Download, RefreshCw, Upload, User } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  buildGarageExportBundle,
  importGarageBundle,
  triggerFileDownload,
} from "@/lib/os/export";
import { listSyncOutbox, updateUserProfile } from "@/lib/os/storage";
import type { DistanceUnit } from "@/lib/os/types";
import { CockpitShell } from "./cockpit-shell";
import { useGarageData } from "./use-garage-data";

export function AccountClient() {
  const {
    loading,
    profile,
    bikes,
    fuelLogs,
    activeBike,
    selectActiveBike,
    reload,
  } = useGarageData();

  const [displayName, setDisplayName] = useState("");
  const [currency, setCurrency] = useState("INR");
  const [distanceUnit, setDistanceUnit] = useState<DistanceUnit>("km");
  const [outboxCount, setOutboxCount] = useState(0);
  const [savedNotice, setSavedNotice] = useState(false);
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName);
      setCurrency(profile.currency);
      setDistanceUnit(profile.distanceUnit);
    }
    listSyncOutbox().then((items) => setOutboxCount(items.length));
  }, [profile]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateUserProfile({
      displayName: displayName.trim() || "Rider",
      currency: currency.trim().toUpperCase() || "INR",
      distanceUnit,
    });
    await reload();
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  const handleExportJson = async () => {
    const bundle = await buildGarageExportBundle();
    const dateStamp = new Date().toISOString().split("T")[0];
    triggerFileDownload(
      `tripmeter-backup-${dateStamp}.json`,
      JSON.stringify(bundle, null, 2),
      "application/json",
    );
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const result = await importGarageBundle(text);
      await reload();
      setImportMessage(
        `Imported ${result.bikesImported} bike(s) and ${result.fuelLogsImported} fuel log(s).`,
      );
    } catch {
      setImportMessage(
        "Could not import file. Verify it is a valid tripmeter JSON backup.",
      );
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  if (loading) {
    return (
      <CockpitShell profile={profile} bikes={bikes} activeBike={activeBike}>
        <div className="h-44 rounded-2xl border border-border bg-card animate-pulse" />
      </CockpitShell>
    );
  }

  return (
    <CockpitShell
      profile={profile}
      bikes={bikes}
      activeBike={activeBike}
      onSelectBike={selectActiveBike}
    >
      <div>
        <h1 className="text-xl font-black tracking-tight text-foreground">
          Rider Account &amp; Data
        </h1>
        <p className="text-xs text-muted-foreground mt-0.5">
          Manage your profile, units, local backups, and sync queue.
        </p>
      </div>

      <form
        onSubmit={handleSaveProfile}
        className="rounded-2xl border border-border bg-card p-4 flex flex-col gap-3.5"
      >
        <div className="flex items-center justify-between">
          <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <User className="size-3.5 text-racing-red" />
            Rider Profile
          </span>
          <span className="rounded-full border border-border bg-muted px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-foreground">
            {profile?.accountMode === "synced" ? "Synced" : "Guest Local"}
          </span>
        </div>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-semibold text-foreground">
            Display Name
          </span>
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="min-h-10 rounded-xl border border-border bg-background px-3 text-sm text-foreground"
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-foreground">
              Currency
            </span>
            <input
              type="text"
              maxLength={4}
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="min-h-10 rounded-xl border border-border bg-background px-3 text-sm font-mono uppercase text-foreground"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-foreground">
              Distance Unit
            </span>
            <select
              value={distanceUnit}
              onChange={(e) => setDistanceUnit(e.target.value as DistanceUnit)}
              className="min-h-10 rounded-xl border border-border bg-background px-3 text-sm font-mono text-foreground"
            >
              <option value="km">Kilometres (km)</option>
              <option value="mi">Miles (mi)</option>
            </select>
          </label>
        </div>

        <Button
          type="submit"
          className="min-h-10 bg-foreground text-background hover:bg-foreground/90 font-bold text-xs gap-1.5"
        >
          {savedNotice ? (
            <>
              <Check className="size-3.5" />
              <span>Preferences Saved</span>
            </>
          ) : (
            <span>Save Preferences</span>
          )}
        </Button>
      </form>

      <div className="rounded-2xl border border-glacier-blue/40 bg-glacier-blue/[0.08] p-4 flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-sky-950 dark:text-sky-200 flex items-center gap-1.5">
            <Cloud className="size-3.5" />
            Cloud Sync Queue
          </span>
          <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-muted-foreground">
            <RefreshCw className="size-3" />
            {outboxCount} pending changes
          </span>
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">
          All {bikes.length} {bikes.length === 1 ? "motorcycle" : "motorcycles"}{" "}
          and {fuelLogs.length} fuel{" "}
          {fuelLogs.length === 1 ? "entry" : "entries"} are safely stored in
          this device&apos;s IndexedDB and queued for multi-device cloud sync
          (Google / Email OTP) in Milestone 2.
        </p>
      </div>

      <div className="rounded-2xl border border-border bg-card p-4 flex flex-col gap-3">
        <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
          Portable Backups (JSON)
        </span>

        <div className="grid grid-cols-2 gap-2.5">
          <Button
            type="button"
            variant="outline"
            onClick={handleExportJson}
            className="min-h-11 text-xs font-semibold gap-1.5"
          >
            <Download className="size-4 text-glacier-blue" />
            <span>Export Backup</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-11 text-xs font-semibold gap-1.5"
          >
            <Upload className="size-4 text-racing-red" />
            <span>Import Backup</span>
          </Button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          onChange={handleImportJson}
          className="hidden"
        />

        {importMessage && (
          <p className="rounded-lg bg-muted px-3 py-2 text-xs text-foreground">
            {importMessage}
          </p>
        )}
      </div>
    </CockpitShell>
  );
}
