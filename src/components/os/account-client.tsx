"use client";

import {
  Check,
  Cloud,
  Download,
  LogOut,
  QrCode,
  RefreshCw,
  Upload,
  User,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  buildGarageExportBundle,
  importGarageBundle,
  triggerFileDownload,
} from "@/lib/os/export";
import { listSyncOutbox, updateUserProfile } from "@/lib/os/storage";
import { signInWithOAuthProvider, signOutCloud } from "@/lib/os/sync";
import type { DistanceUnit } from "@/lib/os/types";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { CockpitShell } from "./cockpit-shell";
import { useGarageData } from "./use-garage-data";

export function AccountClient() {
  const {
    loading,
    syncing,
    profile,
    bikes,
    allBikes,
    fuelLogs,
    activeBike,
    selectActiveBike,
    reload,
    triggerSync,
  } = useGarageData();

  const [displayName, setDisplayName] = useState("");
  const [currency, setCurrency] = useState("INR");
  const [distanceUnit, setDistanceUnit] = useState<DistanceUnit>("km");
  const [outboxCount, setOutboxCount] = useState(0);
  const [savedNotice, setSavedNotice] = useState(false);
  const [importMessage, setImportMessage] = useState<string | null>(null);

  const [authBusy, setAuthBusy] = useState(false);
  const [authMessage, setAuthMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const searchParams = useSearchParams();
  const cloudEnabled = isSupabaseConfigured();

  useEffect(() => {
    const authParam = searchParams.get("auth");
    const reasonParam = searchParams.get("reason");
    if (authParam === "connected") {
      setAuthMessage("Signed in — syncing your garage...");
      void triggerSync();
    } else if (authParam === "error") {
      setAuthMessage(
        reasonParam
          ? `Sign-in error: ${reasonParam}`
          : "Sign-in cancelled or failed. Try again.",
      );
    }
  }, [searchParams, triggerSync]);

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
    void triggerSync();
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  const handleOAuthSignIn = async (provider: "google" | "apple") => {
    setAuthBusy(true);
    setAuthMessage(null);
    try {
      await signInWithOAuthProvider(provider);
    } catch (err) {
      setAuthMessage(
        err instanceof Error
          ? err.message
          : `Could not start ${provider} sign-in.`,
      );
      setAuthBusy(false);
    }
  };

  const handleManualSync = async () => {
    const res = await triggerSync();
    const updatedOutbox = await listSyncOutbox();
    setOutboxCount(updatedOutbox.length);
    if (res.status === "synced") {
      setAuthMessage(`Synced (${res.pushed} pushed, ${res.pulled} updated).`);
    } else if (res.message) {
      setAuthMessage(res.message);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    await signOutCloud();
    await reload();
    setAuthBusy(false);
    setAuthMessage("Signed out. Local device copy kept in guest mode.");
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
      void triggerSync();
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
      <CockpitShell profile={profile} bikes={allBikes} activeBike={activeBike}>
        <div className="h-44 rounded-2xl border border-border bg-card animate-pulse" />
      </CockpitShell>
    );
  }

  return (
    <CockpitShell
      profile={profile}
      bikes={allBikes}
      activeBike={activeBike}
      onSelectBike={selectActiveBike}
    >
      <div>
        <h1 className="text-xl font-black tracking-tight text-foreground">
          Rider Account &amp; Sync
        </h1>
        <p className="text-xs text-muted-foreground mt-0.5">
          Manage your profile, cloud sync, units, and portable backups.
        </p>
      </div>

      <div className="rounded-2xl border border-glacier-blue/40 bg-glacier-blue/[0.08] p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-sky-950 dark:text-sky-200 flex items-center gap-1.5">
            <Cloud className="size-3.5" />
            Cloud Sync &amp; Auth
          </span>
          <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-muted-foreground">
            <RefreshCw className={`size-3 ${syncing ? "animate-spin" : ""}`} />
            {outboxCount} queued
          </span>
        </div>

        {!cloudEnabled ? (
          <p className="text-xs text-muted-foreground leading-relaxed">
            Running in local-only guest mode. Set{" "}
            <code className="font-mono text-[11px] text-foreground">
              NEXT_PUBLIC_SUPABASE_URL
            </code>{" "}
            and{" "}
            <code className="font-mono text-[11px] text-foreground">
              NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
            </code>{" "}
            and apply{" "}
            <code className="font-mono text-[11px] text-foreground">
              supabase/migrations/001_initial_schema.sql
            </code>{" "}
            to enable Google &amp; Apple OAuth sync across devices.
          </p>
        ) : profile?.accountMode === "synced" ? (
          <div className="flex flex-col gap-3">
            <div className="text-xs text-foreground">
              Signed in as{" "}
              <strong>{profile.email || profile.displayName}</strong>.
              {profile.lastSyncedAt && (
                <span className="block text-[11px] text-muted-foreground mt-0.5">
                  Last synced:{" "}
                  {new Date(profile.lastSyncedAt).toLocaleString("en-IN")}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={syncing}
                onClick={handleManualSync}
                className="flex-1 text-xs font-semibold gap-1.5"
              >
                <RefreshCw
                  className={`size-3.5 ${syncing ? "animate-spin" : ""}`}
                />
                <span>{syncing ? "Syncing..." : "Sync Now"}</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={authBusy}
                onClick={handleSignOut}
                className="text-xs font-semibold text-racing-red border-racing-red/30 hover:bg-racing-red/10 gap-1.5"
              >
                <LogOut className="size-3.5" />
                <span>Sign Out</span>
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <p className="text-xs text-muted-foreground leading-relaxed">
              Sign in to back up your {bikes.length}{" "}
              {bikes.length === 1 ? "bike" : "bikes"} and {fuelLogs.length} fuel{" "}
              {fuelLogs.length === 1 ? "entry" : "entries"} and sync across
              devices.
            </p>

            <div className="grid ">
              <Button
                type="button"
                onClick={() => handleOAuthSignIn("google")}
                disabled={authBusy}
                className="min-h-11 w-full bg-foreground text-background hover:bg-foreground/90 font-bold text-xs"
              >
                Continue with Google
              </Button>

              {/*  <Button
                type="button"
                variant="outline"
                onClick={() => handleOAuthSignIn("apple")}
                disabled={authBusy}
                className="min-h-11 w-full border-border bg-background text-foreground hover:bg-muted font-bold text-xs"
              >
                Continue with Apple
              </Button> */}
            </div>
          </div>
        )}

        {authMessage && (
          <p className="rounded-lg bg-background/80 px-3 py-2 text-xs text-foreground border border-border">
            {authMessage}
          </p>
        )}
      </div>

      <Link
        href="/account/emergency"
        className="flex min-h-14 items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 hover:bg-muted/50 transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-racing-red/10 text-racing-red">
            <QrCode className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <span className="block text-sm font-bold text-foreground">
              Emergency QR Card
            </span>
            <span className="block text-xs text-muted-foreground truncate">
              Printable helmet/bike sticker with revocable link
            </span>
          </div>
        </div>
        <span className="font-mono text-[10px] font-bold uppercase text-muted-foreground shrink-0">
          Manage
        </span>
      </Link>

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
