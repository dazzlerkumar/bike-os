"use client";

import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  Plus,
  Printer,
  QrCode,
  RefreshCw,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import QRCode from "qrcode";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  BLOOD_GROUP_DISCLAIMER,
  BLOOD_GROUPS,
  type BloodGroup,
  buildEmergencyUrl,
  createEmptyEmergencyDraft,
  EMERGENCY_FIELD_LIMITS,
  type EmergencyCard,
  type EmergencyCardDraft,
  type EmergencyVisibility,
  MAX_ICE_CONTACTS,
  PRINT_SIZE_PRESETS,
  projectPublicEmergencyCard,
  validateEmergencyDraft,
} from "@/lib/os/emergency";
import {
  deleteOwnEmergencyCard,
  fetchOwnEmergencyCard,
  regenerateEmergencyToken,
  saveOwnEmergencyCard,
} from "@/lib/os/emergency-repo";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { CockpitShell } from "./cockpit-shell";
import { EmergencyCardView } from "./emergency-card-view";
import { useGarageData } from "./use-garage-data";

type PrintPresetId = (typeof PRINT_SIZE_PRESETS)[number]["id"];

function makeContactId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `c-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function toDraft(card: EmergencyCard): EmergencyCardDraft {
  return {
    isEnabled: card.isEnabled,
    displayName: card.displayName,
    bloodGroup: card.bloodGroup,
    iceContacts:
      card.iceContacts.length > 0
        ? card.iceContacts.map((c) => ({ ...c }))
        : [],
    allergies: card.allergies,
    conditions: card.conditions,
    medications: card.medications,
    emergencyNote: card.emergencyNote,
    visibility: { ...card.visibility },
    consentAccepted: Boolean(card.consentAcceptedAt),
  };
}

function VisibilityToggle({
  id,
  label,
  checked,
  hasValue,
  onChange,
}: {
  id: string;
  label: string;
  checked: boolean;
  hasValue: boolean;
  onChange: (next: boolean) => void;
}) {
  const statusText = !checked
    ? "Hidden"
    : hasValue
      ? "Visible on QR"
      : "Empty — add info";

  return (
    <label
      htmlFor={id}
      className="inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 select-none"
    >
      <span
        className={`font-mono text-[10px] font-bold uppercase tracking-wide whitespace-nowrap ${
          !checked
            ? "text-muted-foreground"
            : hasValue
              ? "text-foreground"
              : "text-racing-red"
        }`}
      >
        {statusText}
      </span>
      <Switch
        id={id}
        checked={checked}
        onCheckedChange={onChange}
        aria-label={`Show ${label} on public emergency page`}
      />
    </label>
  );
}

export function EmergencyManagerClient() {
  const { loading, profile, allBikes, activeBike, selectActiveBike } =
    useGarageData();
  const cloudEnabled = isSupabaseConfigured();
  const isSynced = cloudEnabled && profile?.accountMode === "synced";

  const [fetching, setFetching] = useState(true);
  const [busy, setBusy] = useState(false);
  const [savedCard, setSavedCard] = useState<EmergencyCard | null>(null);
  const [draft, setDraft] = useState<EmergencyCardDraft>(
    createEmptyEmergencyDraft,
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<{
    kind: "ok" | "error";
    text: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);
  const [confirmRegen, setConfirmRegen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [origin, setOrigin] = useState<string>("");
  const [printPresetId, setPrintPresetId] = useState<PrintPresetId>("helmet");
  const [includePlainIce, setIncludePlainIce] = useState(false);
  const [contactIds, setContactIds] = useState<string[]>([]);
  const defaultDisplayNameRef = useRef("");

  useEffect(() => {
    if (profile?.displayName && !defaultDisplayNameRef.current) {
      defaultDisplayNameRef.current = profile.displayName;
    }
  }, [profile?.displayName]);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  useEffect(() => {
    if (loading) return;
    if (!isSynced) {
      setFetching(false);
      return;
    }

    let cancelled = false;
    setFetching(true);
    fetchOwnEmergencyCard()
      .then((card) => {
        if (cancelled) return;
        setSavedCard(card);
        if (card) {
          setDraft(toDraft(card));
          setContactIds(card.iceContacts.map(() => makeContactId()));
        } else {
          setDraft({
            ...createEmptyEmergencyDraft(),
            displayName: defaultDisplayNameRef.current,
          });
          setContactIds([]);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setNotice({
          kind: "error",
          text:
            err instanceof Error
              ? err.message
              : "Could not load emergency card.",
        });
      })
      .finally(() => {
        if (!cancelled) setFetching(false);
      });

    return () => {
      cancelled = true;
    };
  }, [loading, isSynced]);

  const emergencyUrl = useMemo(() => {
    if (!savedCard?.publicToken || !origin) return "";
    return buildEmergencyUrl(origin, savedCard.publicToken);
  }, [savedCard?.publicToken, origin]);

  useEffect(() => {
    if (!emergencyUrl) {
      setQrDataUrl("");
      return;
    }
    let cancelled = false;
    QRCode.toString(emergencyUrl, {
      type: "svg",
      errorCorrectionLevel: "Q",
      margin: 4,
      color: { dark: "#000000", light: "#FFFFFF" },
    })
      .then((svg) => {
        if (cancelled) return;
        setQrDataUrl(
          `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`,
        );
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl("");
      });
    return () => {
      cancelled = true;
    };
  }, [emergencyUrl]);

  const previewCard = useMemo(
    () => projectPublicEmergencyCard(draft, savedCard?.updatedAt || ""),
    [draft, savedCard?.updatedAt],
  );

  const selectedPreset =
    PRINT_SIZE_PRESETS.find((p) => p.id === printPresetId) ??
    PRINT_SIZE_PRESETS[1];

  const primaryIce = draft.iceContacts.find(
    (c) => c.name.trim() && c.phone.trim(),
  );

  const updateVisibility = (key: keyof EmergencyVisibility, value: boolean) => {
    setDraft((prev) => ({
      ...prev,
      visibility: { ...prev.visibility, [key]: value },
    }));
  };

  const updateContact = (
    index: number,
    field: "name" | "relationship" | "phone",
    value: string,
  ) => {
    setDraft((prev) => {
      const next = [...prev.iceContacts];
      next[index] = { ...next[index], [field]: value };
      return { ...prev, iceContacts: next };
    });
  };

  const addContact = () => {
    setDraft((prev) => {
      if (prev.iceContacts.length >= MAX_ICE_CONTACTS) return prev;
      return {
        ...prev,
        iceContacts: [
          ...prev.iceContacts,
          { name: "", relationship: "", phone: "" },
        ],
      };
    });
    setContactIds((prev) =>
      prev.length >= MAX_ICE_CONTACTS ? prev : [...prev, makeContactId()],
    );
  };

  const removeContact = (index: number) => {
    setDraft((prev) => ({
      ...prev,
      iceContacts: prev.iceContacts.filter((_, i) => i !== index),
    }));
    setContactIds((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    const validation = validateEmergencyDraft(draft);
    setErrors(validation.errors);
    if (!validation.ok) {
      setNotice({
        kind: "error",
        text: "Fix the highlighted fields before saving.",
      });
      return;
    }

    setBusy(true);
    try {
      const updated = await saveOwnEmergencyCard(draft);
      setSavedCard(updated);
      setDraft(toDraft(updated));
      setContactIds(updated.iceContacts.map(() => makeContactId()));
      setNotice({
        kind: "ok",
        text: updated.isEnabled
          ? "Emergency card saved and public link is active."
          : "Emergency card saved (public link currently disabled).",
      });
    } catch (err) {
      setNotice({
        kind: "error",
        text:
          err instanceof Error ? err.message : "Could not save emergency card.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleToggleEnabled = async () => {
    if (!savedCard) return;
    const nextEnabled = !savedCard.isEnabled;
    const nextDraft: EmergencyCardDraft = {
      ...draft,
      isEnabled: nextEnabled,
    };
    if (nextEnabled) {
      const validation = validateEmergencyDraft(nextDraft);
      setErrors(validation.errors);
      if (!validation.ok) {
        setNotice({
          kind: "error",
          text: "Accept consent and make at least one field public before enabling.",
        });
        return;
      }
    }

    setBusy(true);
    setNotice(null);
    try {
      const updated = await saveOwnEmergencyCard(nextDraft);
      setSavedCard(updated);
      setDraft(toDraft(updated));
      setContactIds(updated.iceContacts.map(() => makeContactId()));
      setNotice({
        kind: "ok",
        text: updated.isEnabled
          ? "Changes saved and public emergency link enabled."
          : "Public emergency link disabled immediately.",
      });
    } catch (err) {
      setNotice({
        kind: "error",
        text: err instanceof Error ? err.message : "Could not update status.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleRegenerate = async () => {
    setBusy(true);
    setNotice(null);
    try {
      const newToken = await regenerateEmergencyToken();
      setSavedCard((prev) =>
        prev ? { ...prev, publicToken: newToken } : prev,
      );
      setConfirmRegen(false);
      setNotice({
        kind: "ok",
        text: "New QR generated. Old printed stickers no longer work.",
      });
    } catch (err) {
      setNotice({
        kind: "error",
        text:
          err instanceof Error ? err.message : "Could not regenerate QR token.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    setBusy(true);
    setNotice(null);
    try {
      await deleteOwnEmergencyCard();
      setSavedCard(null);
      setDraft({
        ...createEmptyEmergencyDraft(),
        displayName: profile?.displayName || "",
      });
      setContactIds([]);
      setConfirmDelete(false);
      setNotice({
        kind: "ok",
        text: "Emergency card deleted and link revoked.",
      });
    } catch (err) {
      setNotice({
        kind: "error",
        text:
          err instanceof Error
            ? err.message
            : "Could not delete emergency card.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleCopyLink = async () => {
    if (!emergencyUrl) return;
    try {
      await navigator.clipboard.writeText(emergencyUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setNotice({
        kind: "error",
        text: "Copy failed. Select the URL manually.",
      });
    }
  };

  if (loading || fetching) {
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
      <div className="no-print flex flex-col gap-4">
        <div className="flex items-center gap-2">
          <Link
            href="/account"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-card px-3 text-xs font-semibold text-foreground hover:bg-muted"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <span>Account</span>
          </Link>
          <div className="min-w-0">
            <h1 className="text-xl font-black tracking-tight text-foreground">
              Emergency QR Card
            </h1>
            <p className="text-xs text-muted-foreground">
              One revocable QR for helmet or bike. Edit details without
              reprinting.
            </p>
          </div>
        </div>

        {!isSynced ? (
          <div className="rounded-2xl border border-glacier-blue/50 bg-glacier-blue/15 p-5 flex flex-col gap-3">
            <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-foreground">
              <QrCode className="size-4 text-racing-red" aria-hidden="true" />
              Sign-in Required
            </div>
            <p className="text-sm text-foreground leading-relaxed">
              Dynamic Emergency QR links require cloud storage so responders can
              load your latest details and you can disable or replace the
              sticker anytime.
            </p>
            <Link
              href="/account"
              className="inline-flex min-h-11 items-center justify-center rounded-xl bg-foreground px-4 text-xs font-bold text-background hover:opacity-90"
            >
              Go to Account to Sign In
            </Link>
          </div>
        ) : (
          <>
            {notice && (
              <output
                className={`flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                  notice.kind === "error"
                    ? "border-racing-red/40 bg-racing-red/10 text-foreground"
                    : "border-glacier-blue/60 bg-glacier-blue/15 text-foreground"
                }`}
              >
                {notice.kind === "error" ? (
                  <AlertTriangle
                    className="mt-0.5 size-3.5 shrink-0 text-racing-red"
                    aria-hidden="true"
                  />
                ) : (
                  <Check
                    className="mt-0.5 size-3.5 shrink-0 text-foreground"
                    aria-hidden="true"
                  />
                )}
                <span>{notice.text}</span>
              </output>
            )}

            {savedCard && (
              <section className="rounded-2xl border border-border bg-card p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <ShieldAlert
                      className="size-3.5 text-racing-red"
                      aria-hidden="true"
                    />
                    Public Link Status
                  </span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                      savedCard.isEnabled
                        ? "border-foreground bg-foreground text-background"
                        : "border-border bg-muted text-muted-foreground"
                    }`}
                  >
                    {savedCard.isEnabled ? "Active" : "Disabled"}
                  </span>
                </div>

                {emergencyUrl && (
                  <div className="rounded-xl border border-border bg-muted px-3 py-2 font-mono text-[11px] text-foreground break-all">
                    {emergencyUrl}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={busy}
                    onClick={handleToggleEnabled}
                    className="min-h-11 text-xs font-semibold"
                  >
                    {savedCard.isEnabled ? "Disable Link" : "Enable Link"}
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    disabled={!emergencyUrl}
                    onClick={handleCopyLink}
                    className="min-h-11 text-xs font-semibold gap-1.5"
                  >
                    {copied ? (
                      <>
                        <Check className="size-3.5" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="size-3.5" aria-hidden="true" />
                        <span>Copy Link</span>
                      </>
                    )}
                  </Button>
                </div>

                {savedCard.isEnabled && emergencyUrl && (
                  <a
                    href={emergencyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-border bg-background px-3 text-xs font-semibold text-foreground hover:bg-muted"
                  >
                    <ExternalLink className="size-3.5" aria-hidden="true" />
                    <span>Open Live Public Page</span>
                  </a>
                )}

                <div className="border-t border-border pt-3 flex flex-col gap-2">
                  {!confirmRegen ? (
                    <Button
                      type="button"
                      variant="outline"
                      disabled={busy}
                      onClick={() => {
                        setConfirmRegen(true);
                        setConfirmDelete(false);
                      }}
                      className="min-h-11 text-xs font-semibold gap-1.5"
                    >
                      <RefreshCw className="size-3.5" aria-hidden="true" />
                      <span>Regenerate QR Token</span>
                    </Button>
                  ) : (
                    <div className="rounded-xl border border-racing-red/40 bg-racing-red/10 p-3 flex flex-col gap-2">
                      <p className="text-xs text-foreground leading-snug">
                        Regenerating immediately breaks any QR sticker already
                        printed on your bike or helmet.
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          disabled={busy}
                          onClick={() => setConfirmRegen(false)}
                          className="min-h-11 text-xs font-semibold"
                        >
                          Cancel
                        </Button>
                        <Button
                          type="button"
                          disabled={busy}
                          onClick={handleRegenerate}
                          className="min-h-11 bg-racing-red text-white hover:bg-racing-red/90 text-xs font-bold"
                        >
                          Confirm Regenerate
                        </Button>
                      </div>
                    </div>
                  )}

                  {!confirmDelete ? (
                    <Button
                      type="button"
                      variant="outline"
                      disabled={busy}
                      onClick={() => {
                        setConfirmDelete(true);
                        setConfirmRegen(false);
                      }}
                      className="min-h-11 text-xs font-semibold text-racing-red border-racing-red/30 hover:bg-racing-red/10 gap-1.5"
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                      <span>Delete Emergency Card</span>
                    </Button>
                  ) : (
                    <div className="rounded-xl border border-racing-red/40 bg-racing-red/10 p-3 flex flex-col gap-2">
                      <p className="text-xs text-foreground leading-snug">
                        This permanently deletes your stored emergency details
                        and disables the QR link.
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          disabled={busy}
                          onClick={() => setConfirmDelete(false)}
                          className="min-h-11 text-xs font-semibold"
                        >
                          Cancel
                        </Button>
                        <Button
                          type="button"
                          disabled={busy}
                          onClick={handleDelete}
                          className="min-h-11 bg-racing-red text-white hover:bg-racing-red/90 text-xs font-bold"
                        >
                          Confirm Delete
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </section>
            )}

            {savedCard && qrDataUrl && (
              <section className="rounded-2xl border border-border bg-card p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-mono text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <Printer
                      className="size-3.5 text-racing-red"
                      aria-hidden="true"
                    />
                    Printable QR Sticker Sheet
                  </h2>
                </div>

                <div className="flex items-center gap-4 rounded-xl border border-border bg-muted/40 p-3">
                  <Image
                    src={qrDataUrl}
                    alt="Emergency QR code"
                    width={96}
                    height={96}
                    unoptimized
                    className="size-24 shrink-0 rounded-lg border border-border bg-white p-1"
                  />
                  <div className="min-w-0 text-xs text-muted-foreground leading-relaxed">
                    <p className="font-semibold text-foreground">
                      Durability tip
                    </p>
                    <p className="mt-0.5">
                      Laminate the cutout or print on waterproof vinyl. Plain
                      paper fades in monsoon rain and UV sun.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {PRINT_SIZE_PRESETS.map((preset) => {
                    const active = preset.id === printPresetId;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setPrintPresetId(preset.id)}
                        className={`flex min-h-14 flex-col items-center justify-center rounded-xl border px-2 py-2 text-center transition-colors ${
                          active
                            ? "border-foreground bg-foreground text-background"
                            : "border-border bg-background text-foreground hover:bg-muted"
                        }`}
                      >
                        <span className="text-xs font-bold">
                          {preset.label}
                        </span>
                        <span className="font-mono text-[10px] opacity-80">
                          {preset.sizeMm} mm
                        </span>
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-muted-foreground">
                  {selectedPreset.description}
                </p>

                <label className="flex min-h-11 cursor-pointer items-start gap-2.5 rounded-xl border border-border bg-muted/40 p-3">
                  <input
                    type="checkbox"
                    checked={includePlainIce}
                    onChange={(e) => setIncludePlainIce(e.target.checked)}
                    className="mt-0.5 size-4 shrink-0"
                  />
                  <span className="text-xs text-foreground leading-snug">
                    Print primary emergency phone in plain text beside QR
                    (recommended for no-signal highways).
                  </span>
                </label>

                <Button
                  type="button"
                  onClick={() => window.print()}
                  className="min-h-11 bg-foreground text-background hover:bg-foreground/90 font-bold text-xs gap-1.5"
                >
                  <Printer className="size-4" aria-hidden="true" />
                  <span>Print Sticker Sheet ({selectedPreset.sizeMm} mm)</span>
                </Button>
              </section>
            )}

            <form
              onSubmit={handleSave}
              className="rounded-2xl border border-border bg-card p-4 flex flex-col gap-4"
            >
              <div>
                <h2 className="font-mono text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Emergency Details &amp; Visibility
                </h2>
                <p className="text-xs text-muted-foreground mt-1">
                  All switches start OFF (Hidden). Flip a switch ON to show that
                  field when someone scans your QR. Your email, garage, and bike
                  records are never exposed.
                </p>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="emergency-display-name"
                    className="text-xs font-semibold text-foreground"
                  >
                    Name / Alias / Initials
                  </label>
                  <VisibilityToggle
                    id="toggle-display-name"
                    label="name"
                    checked={draft.visibility.displayName}
                    hasValue={draft.displayName.trim().length > 0}
                    onChange={(v) => updateVisibility("displayName", v)}
                  />
                </div>
                <input
                  id="emergency-display-name"
                  type="text"
                  maxLength={EMERGENCY_FIELD_LIMITS.displayName}
                  value={draft.displayName}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, displayName: e.target.value }))
                  }
                  placeholder="e.g. D. Sharma"
                  className="min-h-11 rounded-xl border border-border bg-background px-3 text-sm text-foreground"
                />
                {errors.displayName && (
                  <p className="text-xs text-racing-red">
                    {errors.displayName}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-2 border-t border-border pt-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-foreground">
                    Emergency Contacts (up to {MAX_ICE_CONTACTS})
                  </span>
                  <VisibilityToggle
                    id="toggle-ice-contacts"
                    label="emergency contacts"
                    checked={draft.visibility.iceContacts}
                    hasValue={draft.iceContacts.some(
                      (c) => c.name.trim() && c.phone.trim(),
                    )}
                    onChange={(v) => updateVisibility("iceContacts", v)}
                  />
                </div>

                {draft.iceContacts.map((contact, idx) => (
                  <div
                    key={contactIds[idx] ?? `slot-${idx}`}
                    className="rounded-xl border border-border bg-muted/40 p-3 flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] font-bold uppercase text-muted-foreground">
                        Contact {idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeContact(idx)}
                        className="inline-flex min-h-11 items-center gap-1 rounded-lg px-2.5 text-[11px] font-semibold text-racing-red hover:bg-racing-red/10"
                      >
                        <Trash2 className="size-3" aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    </div>
                    <input
                      type="text"
                      maxLength={EMERGENCY_FIELD_LIMITS.contactName}
                      value={contact.name}
                      onChange={(e) =>
                        updateContact(idx, "name", e.target.value)
                      }
                      placeholder="Contact name"
                      aria-label={`Contact ${idx + 1} name`}
                      className="min-h-11 rounded-xl border border-border bg-background px-3 text-sm text-foreground"
                    />
                    {errors[`iceContacts.${idx}.name`] && (
                      <p className="text-xs text-racing-red">
                        {errors[`iceContacts.${idx}.name`]}
                      </p>
                    )}
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <input
                        type="text"
                        maxLength={EMERGENCY_FIELD_LIMITS.relationship}
                        value={contact.relationship}
                        onChange={(e) =>
                          updateContact(idx, "relationship", e.target.value)
                        }
                        placeholder="Relation (e.g. Spouse)"
                        aria-label={`Contact ${idx + 1} relationship`}
                        className="min-h-11 rounded-xl border border-border bg-background px-3 text-sm text-foreground"
                      />
                      <input
                        type="tel"
                        maxLength={EMERGENCY_FIELD_LIMITS.phone}
                        value={contact.phone}
                        onChange={(e) =>
                          updateContact(idx, "phone", e.target.value)
                        }
                        placeholder="+91 98765 43210"
                        aria-label={`Contact ${idx + 1} phone`}
                        className="min-h-11 rounded-xl border border-border bg-background px-3 font-mono text-sm text-foreground"
                      />
                    </div>
                    {errors[`iceContacts.${idx}.phone`] && (
                      <p className="text-xs text-racing-red">
                        {errors[`iceContacts.${idx}.phone`]}
                      </p>
                    )}
                  </div>
                ))}

                {draft.iceContacts.length < MAX_ICE_CONTACTS && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={addContact}
                    className="min-h-11 text-xs font-semibold gap-1.5"
                  >
                    <Plus className="size-3.5" aria-hidden="true" />
                    <span>Add Emergency Contact</span>
                  </Button>
                )}
              </div>

              <div className="flex flex-col gap-1.5 border-t border-border pt-3">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="emergency-allergies"
                    className="text-xs font-semibold text-foreground"
                  >
                    Severe Allergies
                  </label>
                  <VisibilityToggle
                    id="toggle-allergies"
                    label="allergies"
                    checked={draft.visibility.allergies}
                    hasValue={draft.allergies.trim().length > 0}
                    onChange={(v) => updateVisibility("allergies", v)}
                  />
                </div>
                <textarea
                  id="emergency-allergies"
                  rows={2}
                  maxLength={EMERGENCY_FIELD_LIMITS.allergies}
                  value={draft.allergies}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, allergies: e.target.value }))
                  }
                  placeholder="e.g. Penicillin, sulfa drugs"
                  className="rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
                />
                {errors.allergies && (
                  <p className="text-xs text-racing-red">{errors.allergies}</p>
                )}
              </div>

              <div className="flex flex-col gap-1.5 border-t border-border pt-3">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="emergency-conditions"
                    className="text-xs font-semibold text-foreground"
                  >
                    Medical Conditions
                  </label>
                  <VisibilityToggle
                    id="toggle-conditions"
                    label="medical conditions"
                    checked={draft.visibility.conditions}
                    hasValue={draft.conditions.trim().length > 0}
                    onChange={(v) => updateVisibility("conditions", v)}
                  />
                </div>
                <textarea
                  id="emergency-conditions"
                  rows={2}
                  maxLength={EMERGENCY_FIELD_LIMITS.conditions}
                  value={draft.conditions}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, conditions: e.target.value }))
                  }
                  placeholder="e.g. Asthma, Type 1 diabetes"
                  className="rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
                />
                {errors.conditions && (
                  <p className="text-xs text-racing-red">{errors.conditions}</p>
                )}
              </div>

              <div className="flex flex-col gap-1.5 border-t border-border pt-3">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="emergency-medications"
                    className="text-xs font-semibold text-foreground"
                  >
                    Critical Medications
                  </label>
                  <VisibilityToggle
                    id="toggle-medications"
                    label="medications"
                    checked={draft.visibility.medications}
                    hasValue={draft.medications.trim().length > 0}
                    onChange={(v) => updateVisibility("medications", v)}
                  />
                </div>
                <textarea
                  id="emergency-medications"
                  rows={2}
                  maxLength={EMERGENCY_FIELD_LIMITS.medications}
                  value={draft.medications}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, medications: e.target.value }))
                  }
                  placeholder="e.g. Blood thinners, inhaler"
                  className="rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
                />
                {errors.medications && (
                  <p className="text-xs text-racing-red">
                    {errors.medications}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-1.5 border-t border-border pt-3">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="emergency-blood-group"
                    className="text-xs font-semibold text-foreground"
                  >
                    Blood Group (Self-Reported)
                  </label>
                  <VisibilityToggle
                    id="toggle-blood-group"
                    label="blood group"
                    checked={draft.visibility.bloodGroup}
                    hasValue={draft.bloodGroup !== ""}
                    onChange={(v) => updateVisibility("bloodGroup", v)}
                  />
                </div>
                <select
                  id="emergency-blood-group"
                  value={draft.bloodGroup}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      bloodGroup: e.target.value as BloodGroup | "",
                    }))
                  }
                  className="min-h-11 rounded-xl border border-border bg-background px-3 font-mono text-sm text-foreground"
                >
                  <option value="">Not specified</option>
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-muted-foreground leading-snug">
                  {BLOOD_GROUP_DISCLAIMER}
                </p>
                {errors.bloodGroup && (
                  <p className="text-xs text-racing-red">{errors.bloodGroup}</p>
                )}
              </div>

              <div className="flex flex-col gap-1.5 border-t border-border pt-3">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="emergency-note"
                    className="text-xs font-semibold text-foreground"
                  >
                    Additional Note
                  </label>
                  <VisibilityToggle
                    id="toggle-note"
                    label="note"
                    checked={draft.visibility.emergencyNote}
                    hasValue={draft.emergencyNote.trim().length > 0}
                    onChange={(v) => updateVisibility("emergencyNote", v)}
                  />
                </div>
                <textarea
                  id="emergency-note"
                  rows={2}
                  maxLength={EMERGENCY_FIELD_LIMITS.emergencyNote}
                  value={draft.emergencyNote}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, emergencyNote: e.target.value }))
                  }
                  placeholder="Optional instructions for bystanders"
                  className="rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
                />
                {errors.emergencyNote && (
                  <p className="text-xs text-racing-red">
                    {errors.emergencyNote}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-2.5 border-t border-border pt-3">
                <label className="flex min-h-11 cursor-pointer items-start gap-2.5 rounded-xl border border-border bg-muted/40 p-3">
                  <input
                    type="checkbox"
                    checked={draft.consentAccepted}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        consentAccepted: e.target.checked,
                        isEnabled: e.target.checked ? p.isEnabled : false,
                      }))
                    }
                    className="mt-0.5 size-4 shrink-0"
                  />
                  <span className="text-xs text-foreground leading-snug">
                    I consent to storing these details and making only the
                    fields switched <strong>ON (Visible on QR)</strong> readable
                    without login by anyone holding my QR link. I can disable or
                    delete this anytime.
                  </span>
                </label>
                {errors.consentAccepted && (
                  <p className="text-xs text-racing-red">
                    {errors.consentAccepted}
                  </p>
                )}

                <label
                  htmlFor="toggle-enable-public-link"
                  className="flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-xl border border-border bg-background px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <span className="block text-xs font-semibold text-foreground">
                      Enable public QR link on save
                    </span>
                    <span className="block text-[11px] text-muted-foreground">
                      {!draft.consentAccepted
                        ? "Accept consent above first to turn this on."
                        : draft.isEnabled
                          ? "Active — anyone with the QR can view public fields."
                          : "Off — QR link stays unavailable until switched on."}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className={`font-mono text-[10px] font-bold uppercase ${
                        draft.isEnabled
                          ? "text-foreground"
                          : "text-muted-foreground"
                      }`}
                    >
                      {draft.isEnabled ? "On" : "Off"}
                    </span>
                    <Switch
                      id="toggle-enable-public-link"
                      checked={draft.isEnabled}
                      disabled={!draft.consentAccepted}
                      onCheckedChange={(checked) =>
                        setDraft((p) => ({ ...p, isEnabled: checked }))
                      }
                    />
                  </div>
                </label>
                {errors.visibility && (
                  <p className="text-xs text-racing-red">{errors.visibility}</p>
                )}
              </div>

              <Button
                type="submit"
                disabled={busy}
                className="min-h-11 bg-foreground text-background hover:bg-foreground/90 font-bold text-xs"
              >
                {busy ? "Saving..." : "Save Emergency Card"}
              </Button>
            </form>

            <section className="flex flex-col gap-2">
              <h2 className="font-mono text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Live Public Preview
              </h2>
              <EmergencyCardView card={previewCard} isPreview />
            </section>
          </>
        )}
      </div>

      {savedCard && qrDataUrl && (
        <div className="print-sheet-only">
          <p className="font-mono text-[10pt] font-bold uppercase tracking-wider mb-3">
            tripmeter Emergency QR · Cut along dashed border · Laminate for
            helmet/bike
          </p>
          <div className="grid grid-cols-2 gap-4">
            {[0, 1, 2, 3].map((slot) => (
              <div
                key={slot}
                className="flex flex-col items-center gap-1.5 border border-dashed border-black p-3"
              >
                <span className="font-mono text-[8pt] font-bold uppercase tracking-widest">
                  ICE · SCAN IN EMERGENCY
                </span>
                <Image
                  src={qrDataUrl}
                  alt="Emergency QR sticker"
                  width={Math.round(selectedPreset.sizeMm * 3.78)}
                  height={Math.round(selectedPreset.sizeMm * 3.78)}
                  unoptimized
                  style={{
                    width: `${selectedPreset.sizeMm}mm`,
                    height: `${selectedPreset.sizeMm}mm`,
                  }}
                />
                {includePlainIce && primaryIce && (
                  <span className="font-mono text-[8pt] font-bold text-center">
                    {primaryIce.name}: {primaryIce.phone}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </CockpitShell>
  );
}
