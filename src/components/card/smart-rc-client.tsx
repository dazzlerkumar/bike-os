"use client";

import {
  ArrowRight,
  Check,
  Copy,
  Download,
  Gauge,
  RotateCw,
  Share2,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { renderSmartRcStoryPng } from "@/lib/card/render-story-png";
import {
  buildShareCaption,
  buildSmartRcViewModel,
  clearSmartRcDraft,
  DEFAULT_SMART_RC_INPUT,
  loadSmartRcDraft,
  saveSmartRcDraft,
  SMART_RC_YEAR,
  type SmartRcFormInput,
  validateSmartRcInput,
} from "@/lib/card/smart-rc";
import { cn } from "@/lib/utils";
import {
  SmartRcCardBack,
  SmartRcCardFront,
  SmartRcFlipCard,
} from "./smart-rc-card";
import { SmartRcForm } from "./smart-rc-form";

type PreviewMode = "flip" | "story";

function triggerDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function SmartRcClient() {
  const [form, setForm] = useState<SmartRcFormInput>(DEFAULT_SMART_RC_INPUT);
  const [hydrated, setHydrated] = useState(false);
  const [previewMode, setPreviewMode] = useState<PreviewMode>("flip");
  const [flipped, setFlipped] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const saved = loadSmartRcDraft();
    if (saved) setForm(saved);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveSmartRcDraft(form);
  }, [form, hydrated]);

  const vm = useMemo(() => buildSmartRcViewModel(form), [form]);
  const validationErrors = useMemo(() => validateSmartRcInput(form), [form]);
  const fileName = `tripmeter-${SMART_RC_YEAR}-rider-card.png`;

  const flashStatus = (msg: string) => {
    setErrorMessage(null);
    setStatusMessage(msg);
    setTimeout(() => {
      setStatusMessage((curr) => (curr === msg ? null : curr));
    }, 3200);
  };

  const handleDownload = async () => {
    if (validationErrors.length > 0) {
      setErrorMessage(validationErrors[0]);
      return;
    }
    setExporting(true);
    setErrorMessage(null);
    try {
      const blob = await renderSmartRcStoryPng(vm);
      triggerDownload(blob, fileName);
      flashStatus("9:16 PNG saved. Ready for Instagram Story & WhatsApp.");
    } catch {
      setErrorMessage("Could not generate PNG image. Try again.");
    } finally {
      setExporting(false);
    }
  };

  const handleShare = async () => {
    if (validationErrors.length > 0) {
      setErrorMessage(validationErrors[0]);
      return;
    }
    setExporting(true);
    setErrorMessage(null);
    try {
      const blob = await renderSmartRcStoryPng(vm);
      const file = new File([blob], fileName, { type: "image/png" });
      const canShareFiles =
        typeof navigator !== "undefined" &&
        typeof navigator.share === "function" &&
        typeof navigator.canShare === "function" &&
        navigator.canShare({ files: [file] });

      if (canShareFiles) {
        await navigator.share({
          files: [file],
          title: `My ${vm.year} Rider & Machine Card`,
          text: buildShareCaption(vm),
        });
        flashStatus("Shared.");
      } else {
        triggerDownload(blob, fileName);
        flashStatus(
          "Downloaded 9:16 PNG — share directly in Instagram or WhatsApp.",
        );
      }
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        return;
      }
      setErrorMessage("Sharing failed. Use Download PNG instead.");
    } finally {
      setExporting(false);
    }
  };

  const handleCopyCaption = async () => {
    try {
      await navigator.clipboard.writeText(buildShareCaption(vm));
      setCopiedCaption(true);
      flashStatus("Caption copied.");
      setTimeout(() => setCopiedCaption(false), 2000);
    } catch {
      setErrorMessage("Could not copy caption on this browser.");
    }
  };

  const handleReset = () => {
    clearSmartRcDraft();
    setForm(DEFAULT_SMART_RC_INPUT);
    setFlipped(false);
    setErrorMessage(null);
    flashStatus("Cleared draft.");
  };

  return (
    <div className="min-h-dvh bg-gradient-to-b from-[#f4f7fa] via-[#eef3f7] to-[#e7eef4] text-foreground">
      <header className="sticky top-0 z-20 border-b border-border/70 bg-card/85 backdrop-blur-md pt-[env(safe-area-inset-top,0px)]">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2">
            <Image
              src="/tripmeter-primary.svg"
              alt="tripmeter"
              width={28}
              height={28}
              className="size-7 rounded-lg"
            />
            <span className="text-sm font-bold tracking-tight">tripmeter</span>
          </Link>

          <Link
            href="/garage"
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "h-8 text-xs font-semibold",
            )}
          >
            Open Garage
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 pb-[calc(2.5rem+env(safe-area-inset-bottom,0px))] sm:px-6">
        <div className="mb-6 space-y-1.5 text-center sm:text-left">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-0.5 font-mono text-[10px] font-bold tracking-wider text-racing-red">
            <span className="size-1.5 rounded-full bg-racing-red" />
            <span>{SMART_RC_YEAR} RIDER &amp; MACHINE CARD</span>
          </div>
          <h1 className="text-2xl font-black tracking-tight sm:text-3xl">
            Mint your {SMART_RC_YEAR} Smart RC Card
          </h1>
          <p className="text-sm text-muted-foreground">
            Interactive flip card plus instant 9:16 PNG export for Instagram
            Story and WhatsApp Status.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-center gap-2 lg:justify-start">
              <div className="inline-flex rounded-full border border-border bg-card p-1 text-xs shadow-2xs">
                <button
                  type="button"
                  onClick={() => setPreviewMode("flip")}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 font-semibold transition",
                    previewMode === "flip"
                      ? "bg-[#141b24] text-white"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  3D Flip Card
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode("story")}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 font-semibold transition",
                    previewMode === "story"
                      ? "bg-[#141b24] text-white"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  9:16 Story View
                </button>
              </div>

              {previewMode === "flip" ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setFlipped((prev) => !prev)}
                  className="rounded-full"
                >
                  <RotateCw className="size-3.5" />
                  <span>{flipped ? "Show Front" : "Flip to Back"}</span>
                </Button>
              ) : null}
            </div>

            {previewMode === "flip" ? (
              <div className="flex flex-col items-center gap-3 rounded-2xl border border-border/70 bg-white/55 px-3 py-8 sm:px-6 lg:py-12">
                <SmartRcFlipCard
                  vm={vm}
                  flipped={flipped}
                  onToggleFlip={() => setFlipped((prev) => !prev)}
                />
                <p className="text-center text-xs text-muted-foreground">
                  Tap card to flip between Front (flex &amp; identity) and Back
                  (honest math &amp; roast).
                </p>
              </div>
            ) : (
              <div className="mx-auto w-full max-w-[390px] space-y-4 rounded-[26px] border border-[#19344f]/10 bg-gradient-to-b from-[#f8fbfe] to-[#e6edf4] p-4 shadow-xl sm:p-5">
                <div className="space-y-0.5 text-center">
                  <div className="font-mono text-[10px] font-bold tracking-[0.2em] text-racing-red">
                    TRIPMETER • {vm.year} RECAP
                  </div>
                  <div className="truncate text-lg font-extrabold tracking-tight text-[#141b24]">
                    {vm.ownerName}&apos;s Official Rider Card
                  </div>
                </div>
                <SmartRcCardFront vm={vm} />
                <SmartRcCardBack vm={vm} />
                <div className="flex items-center justify-between px-1 pt-0.5 font-mono text-[10px] text-[#52606d]">
                  <span className="truncate">{vm.handle || vm.displayReg}</span>
                  <span>GET YOURS · /CARD/2026</span>
                </div>
              </div>
            )}

            <div className="flex flex-col gap-2.5 sm:flex-row">
              <Button
                type="button"
                size="lg"
                onClick={handleShare}
                disabled={exporting}
                className="h-11 flex-1 bg-racing-red font-bold text-white shadow-sm hover:bg-racing-red/90"
              >
                <Share2 className="size-4" />
                <span>
                  {exporting ? "Rendering 9:16..." : "Share 9:16 Story"}
                </span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={handleDownload}
                disabled={exporting}
                className="h-11 flex-1 bg-card font-semibold"
              >
                <Download className="size-4" />
                <span>Download PNG</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={handleCopyCaption}
                className="h-11 bg-card font-semibold"
              >
                {copiedCaption ? (
                  <Check className="size-4 text-[#166534]" />
                ) : (
                  <Copy className="size-4" />
                )}
                <span>{copiedCaption ? "Copied" : "Caption"}</span>
              </Button>
            </div>

            {errorMessage ? (
              <p
                role="alert"
                className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive"
              >
                {errorMessage}
              </p>
            ) : null}

            {statusMessage ? (
              <output className="block rounded-lg border border-[#b7e4cc] bg-[#e3f5ec] px-3 py-2 text-xs font-medium text-[#166534]">
                {statusMessage}
              </output>
            ) : null}

            <div className="grid grid-cols-1 gap-2.5 pt-2 sm:grid-cols-2">
              <Link
                href="/garage"
                className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3 text-left transition hover:bg-muted/60"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                    <Gauge className="size-3.5 text-racing-red" />
                    <span>Auto-track 2027 in Garage</span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    Fuel, mileage, service &amp; true ₹/km.
                  </p>
                </div>
                <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
              </Link>

              <Link
                href="/pdi"
                className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3 text-left transition hover:bg-muted/60"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-foreground">
                    Buying a bike? Launch PDI
                  </div>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    Free showroom inspection checklist.
                  </p>
                </div>
                <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
              </Link>
            </div>
          </section>

          <aside>
            <SmartRcForm
              value={form}
              onChange={setForm}
              onReset={handleReset}
            />
          </aside>
        </div>
      </main>
    </div>
  );
}
