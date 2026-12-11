"use client";

import { ArrowLeft, FileText, Plus, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { deleteDocument, saveDocument } from "@/lib/os/storage";
import type { DocumentType } from "@/lib/os/types";
import { CockpitShell } from "./cockpit-shell";
import { PhotoAttachmentField } from "./photo-attachment-field";
import { useGarageData } from "./use-garage-data";

const DOC_TYPES: Array<{ id: DocumentType; label: string }> = [
  { id: "insurance", label: "Insurance Policy" },
  { id: "puc", label: "PUC Certificate" },
  { id: "rc", label: "Registration (RC)" },
  { id: "dl", label: "Driving Licence" },
  { id: "warranty", label: "Warranty Card" },
  { id: "other", label: "Other Document" },
];

export function DocsClient() {
  const {
    loading,
    profile,
    allBikes,
    activeBike,
    activeBikeDocumentStatuses,
    selectActiveBike,
    reload,
    triggerSync,
  } = useGarageData();

  const [formOpen, setFormOpen] = useState(false);
  const [docType, setDocType] = useState<DocumentType>("insurance");
  const [title, setTitle] = useState("Insurance Policy");
  const [docNumber, setDocNumber] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [notes, setNotes] = useState("");
  const [attachmentDataUrl, setAttachmentDataUrl] = useState<
    string | undefined
  >();
  const [previewDoc, setPreviewDoc] = useState<string | null>(null);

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
          Add a motorcycle first to store documents.
        </div>
      </CockpitShell>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    await saveDocument({
      bikeId: activeBike.id,
      docType,
      title: title.trim(),
      docNumber: docNumber.trim() || undefined,
      expiryDate: expiryDate || undefined,
      attachmentDataUrl,
      notes: notes.trim() || undefined,
    });

    setDocNumber("");
    setExpiryDate("");
    setNotes("");
    setAttachmentDataUrl(undefined);
    setFormOpen(false);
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
          <span>Add Document</span>
        </Button>
      </div>

      <div>
        <h1 className="text-xl font-black tracking-tight text-foreground">
          Document Vault
        </h1>
        <p className="text-xs text-muted-foreground mt-0.5">
          Store policy numbers, expiry dates, and compressed photo copies
          offline.
        </p>
      </div>

      {formOpen && (
        <form
          onSubmit={handleSave}
          className="rounded-2xl border border-border bg-card p-4 flex flex-col gap-3"
        >
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold">Type</span>
              <select
                value={docType}
                onChange={(e) => {
                  const val = e.target.value as DocumentType;
                  setDocType(val);
                  const found = DOC_TYPES.find((d) => d.id === val);
                  if (found) setTitle(found.label);
                }}
                className="min-h-10 rounded-xl border border-border bg-background px-3 text-xs"
              >
                {DOC_TYPES.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold">Expiry Date</span>
              <input
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="min-h-10 rounded-xl border border-border bg-background px-3 text-xs font-mono"
              />
            </label>
          </div>

          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Document Title"
            className="min-h-10 rounded-xl border border-border bg-background px-3 text-xs"
          />

          <input
            type="text"
            value={docNumber}
            onChange={(e) => setDocNumber(e.target.value)}
            placeholder="Policy / Certificate / RC Number"
            className="min-h-10 rounded-xl border border-border bg-background px-3 text-xs font-mono"
          />

          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Notes (optional)"
            className="min-h-10 rounded-xl border border-border bg-background px-3 text-xs"
          />

          <PhotoAttachmentField
            label="Document Photo"
            value={attachmentDataUrl}
            onChange={setAttachmentDataUrl}
          />

          <Button
            type="submit"
            className="min-h-11 bg-racing-red text-white font-bold hover:bg-racing-red/90"
          >
            Save Document
          </Button>
        </form>
      )}

      <div className="flex flex-col gap-2.5">
        {activeBikeDocumentStatuses.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-6 text-center text-xs text-muted-foreground flex flex-col items-center gap-2">
            <FileText className="size-5 text-muted-foreground" />
            <span>No documents added yet.</span>
          </div>
        ) : (
          activeBikeDocumentStatuses.map((status) => (
            <div
              key={status.doc.id}
              className="rounded-2xl border border-border bg-card p-3.5 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                {status.doc.attachmentDataUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewDoc(status.doc.attachmentDataUrl || null)
                    }
                    className="size-12 rounded-lg overflow-hidden border border-border shrink-0"
                  >
                    {/* biome-ignore lint/performance/noImgElement: compressed base64 document */}
                    <img
                      src={status.doc.attachmentDataUrl}
                      alt={status.doc.title}
                      className="size-full object-cover"
                    />
                  </button>
                )}

                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-foreground truncate">
                      {status.doc.title}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.2 font-mono text-[9px] font-bold uppercase ${
                        status.status === "expired"
                          ? "bg-racing-red text-white"
                          : status.status === "expiring_soon"
                            ? "bg-amber-500/20 text-amber-700 dark:text-amber-300"
                            : "bg-glacier-blue/20 text-sky-950 dark:text-sky-200"
                      }`}
                    >
                      {status.status.replace("_", " ")}
                    </span>
                  </div>
                  {status.doc.docNumber && (
                    <span className="font-mono text-[11px] text-foreground block">
                      {status.doc.docNumber}
                    </span>
                  )}
                  <span className="text-[11px] text-muted-foreground">
                    {status.doc.expiryDate
                      ? status.daysLeft !== null && status.daysLeft < 0
                        ? `Expired ${Math.abs(status.daysLeft)}d ago (${status.doc.expiryDate})`
                        : `Expires ${status.doc.expiryDate} (${status.daysLeft}d left)`
                      : "No expiry set"}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={async () => {
                  await deleteDocument(status.doc.id);
                  await reload();
                  void triggerSync();
                }}
                className="text-muted-foreground hover:text-racing-red p-1.5 shrink-0"
                title="Delete document"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          ))
        )}
      </div>

      {previewDoc && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
        >
          <div className="relative max-w-lg w-full rounded-2xl overflow-hidden bg-black">
            <button
              type="button"
              onClick={() => setPreviewDoc(null)}
              className="absolute top-3 right-3 size-8 rounded-full bg-black/70 text-white flex items-center justify-center"
            >
              <X className="size-4" />
            </button>
            {/* biome-ignore lint/performance/noImgElement: fullscreen document preview */}
            <img
              src={previewDoc}
              alt="Document fullscreen"
              className="w-full max-h-[80vh] object-contain"
            />
          </div>
        </div>
      )}
    </CockpitShell>
  );
}
