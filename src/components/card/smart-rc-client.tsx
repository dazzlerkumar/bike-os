"use client";

import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Download,
  Gauge,
  Pencil,
  RotateCw,
  Share2,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { renderSmartRcStoryPng } from "@/lib/card/render-story-png";
import {
  buildShareCaption,
  buildSmartRcViewModel,
  clearSmartRcDraft,
  DEFAULT_SMART_RC_INPUT,
  loadSmartRcDraft,
  pickRandomRoastIndex,
  SAMPLE_SMART_RC_INPUT,
  saveSmartRcDraft,
  SMART_RC_SITE_HOST,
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

type Step = "intro" | "form" | "preview";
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
  const [step, setStep] = useState<Step>("intro");
  const [form, setForm] = useState<SmartRcFormInput>(DEFAULT_SMART_RC_INPUT);
  const [hasSavedDraft, setHasSavedDraft] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [formErrors, setFormErrors] = useState<string[]>([]);
  const [previewMode, setPreviewMode] = useState<PreviewMode>("flip");
  const [sampleFlipped, setSampleFlipped] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [cachedPng, setCachedPng] = useState<{
    key: string;
    blob: Blob;
  } | null>(null);
  const statusTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const saved = loadSmartRcDraft();
    if (saved) {
      setForm(saved);
      setHasSavedDraft(validateSmartRcInput(saved).length === 0);
    } else {
      setForm((prev) => ({ ...prev, roastIndex: pickRandomRoastIndex() }));
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated || step === "intro") return;
    saveSmartRcDraft(form);
    setHasSavedDraft(validateSmartRcInput(form).length === 0);
  }, [form, hydrated, step]);

  const sampleVm = useMemo(
    () => buildSmartRcViewModel(SAMPLE_SMART_RC_INPUT, { isSample: true }),
    [],
  );
  const userVm = useMemo(() => buildSmartRcViewModel(form), [form]);
  const renderKey = useMemo(() => JSON.stringify(userVm), [userVm]);
  const fileName = `tripmeter-${SMART_RC_YEAR}-rider-card.png`;

  useEffect(() => {
    if (step !== "preview") return;
    let active = true;
    renderSmartRcStoryPng(userVm)
      .then((blob) => {
        if (active) setCachedPng({ key: renderKey, blob });
      })
      .catch(() => {
        if (active) setCachedPng(null);
      });
    return () => {
      active = false;
    };
  }, [step, userVm, renderKey]);

  useEffect(() => {
    return () => {
      if (statusTimerRef.current !== null) {
        window.clearTimeout(statusTimerRef.current);
      }
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const goToStep = (next: Step) => {
    setErrorMessage(null);
    setStatusMessage(null);
    setStep(next);
    if (typeof window !== "undefined") {
      const reduced = window.matchMedia?.(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
    }
  };

  const flashStatus = (msg: string) => {
    setErrorMessage(null);
    setStatusMessage(msg);
    if (statusTimerRef.current !== null) {
      window.clearTimeout(statusTimerRef.current);
    }
    statusTimerRef.current = window.setTimeout(() => {
      setStatusMessage((curr) => (curr === msg ? null : curr));
    }, 3200);
  };

  const handleFormChange = (next: SmartRcFormInput) => {
    setForm(next);
    if (formErrors.length > 0) {
      setFormErrors([]);
    }
  };

  const handleFormSubmit = () => {
    const errors = validateSmartRcInput(form);
    if (errors.length > 0) {
      setFormErrors(errors);
      return;
    }
    setFormErrors([]);
    setFlipped(false);
    goToStep("preview");
  };

  const handleReset = () => {
    clearSmartRcDraft();
    setForm({
      ...DEFAULT_SMART_RC_INPUT,
      roastIndex: pickRandomRoastIndex(form.roastIndex),
    });
    setFormErrors([]);
    setHasSavedDraft(false);
    setFlipped(false);
  };

  const getStoryBlob = async (): Promise<Blob> => {
    if (cachedPng && cachedPng.key === renderKey) {
      return cachedPng.blob;
    }
    const blob = await renderSmartRcStoryPng(userVm);
    setCachedPng({ key: renderKey, blob });
    return blob;
  };

  const handleDownload = async () => {
    setExporting(true);
    setErrorMessage(null);
    try {
      const blob = await getStoryBlob();
      triggerDownload(blob, fileName);
      flashStatus("9:16 PNG saved. Ready for Instagram Story & WhatsApp.");
    } catch {
      setErrorMessage("Could not generate PNG image. Try again.");
    } finally {
      setExporting(false);
    }
  };

  const handleShare = async () => {
    setExporting(true);
    setErrorMessage(null);
    let readyBlob: Blob | null = null;
    try {
      readyBlob =
        cachedPng && cachedPng.key === renderKey ? cachedPng.blob : null;
      const blob = readyBlob ?? (await getStoryBlob());
      readyBlob = blob;
      const file = new File([blob], fileName, { type: "image/png" });
      const canShareFiles =
        typeof navigator !== "undefined" &&
        typeof navigator.share === "function" &&
        typeof navigator.canShare === "function" &&
        navigator.canShare({ files: [file] });

      if (canShareFiles) {
        await navigator.share({
          files: [file],
          title: `My ${userVm.year} Rider & Machine Card`,
          text: buildShareCaption(userVm),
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
      if (readyBlob) {
        triggerDownload(readyBlob, fileName);
        flashStatus(
          "Downloaded 9:16 PNG — share directly in Instagram or WhatsApp.",
        );
        return;
      }
      setErrorMessage("Sharing failed. Use Download PNG instead.");
    } finally {
      setExporting(false);
    }
  };

  const handleCopyCaption = async () => {
    try {
      await navigator.clipboard.writeText(buildShareCaption(userVm));
      setCopiedCaption(true);
      flashStatus("Caption copied.");
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedCaption(false);
      }, 2000);
    } catch {
      setErrorMessage("Could not copy caption on this browser.");
    }
  };

  return (
    <div className="min-h-dvh bg-gradient-to-b from-[#f4f7fa] via-[#eef3f7] to-[#e7eef4] text-[#141b24]">
      <header className="sticky top-0 z-20 border-b border-border/70 bg-card/85 backdrop-blur-md pt-[env(safe-area-inset-top,0px)]">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3 sm:px-6">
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

      <main className="mx-auto max-w-3xl px-4 py-7 pb-[calc(3rem+env(safe-area-inset-bottom,0px))] sm:px-6 sm:py-10">
        {step === "intro" ? (
          <section className="flex flex-col items-center gap-6 text-center">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-0.5 font-mono text-[10px] font-bold tracking-wider text-racing-red">
                <span className="size-1.5 rounded-full bg-racing-red" />
                <span>{SMART_RC_YEAR} RIDER &amp; MACHINE CARD</span>
              </div>
              <h1 className="text-3xl font-black tracking-tight sm:text-4xl">
                Your {SMART_RC_YEAR} year, Smart RC style
              </h1>
              <p className="mx-auto max-w-md text-sm text-muted-foreground">
                Flip the sample card below, then create your own and share a
                9:16 story to Instagram &amp; WhatsApp. Free, no login.
              </p>
            </div>

            <div className="flex w-full max-w-[440px] flex-col items-center gap-3">
              <SmartRcFlipCard
                vm={sampleVm}
                flipped={sampleFlipped}
                onToggleFlip={() => setSampleFlipped((prev) => !prev)}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSampleFlipped((prev) => !prev)}
                className="rounded-full bg-card/85"
              >
                <RotateCw className="size-3.5" />
                <span>{sampleFlipped ? "Show Front" : "Flip Sample Card"}</span>
              </Button>
            </div>

            <div className="flex w-full max-w-xs flex-col gap-2.5 pt-1">
              <Button
                type="button"
                size="lg"
                onClick={() => goToStep("form")}
                className="h-12 w-full justify-center gap-2 bg-racing-red font-bold text-white shadow-md shadow-racing-red/20 hover:bg-racing-red/90"
              >
                <span>Create mine</span>
                <ArrowRight className="size-4" />
              </Button>

              {hasSavedDraft ? (
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  onClick={() => goToStep("preview")}
                  className="h-11 w-full justify-center gap-2 bg-card font-semibold"
                >
                  <span>Resume my card</span>
                </Button>
              ) : null}
            </div>
          </section>
        ) : null}

        {step === "form" ? (
          <SmartRcForm
            value={form}
            errors={formErrors}
            onChange={handleFormChange}
            onSubmit={handleFormSubmit}
            onBack={() => goToStep("intro")}
            onReset={handleReset}
          />
        ) : null}

        {step === "preview" ? (
          <section className="mx-auto max-w-xl space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => goToStep("form")}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground transition hover:text-foreground"
              >
                <ArrowLeft className="size-3.5" />
                <span>Edit details</span>
              </button>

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
            </div>

            {previewMode === "flip" ? (
              <div className="flex flex-col items-center gap-3.5 rounded-2xl border border-border/70 bg-white/55 px-3 py-8 sm:px-6">
                <SmartRcFlipCard
                  vm={userVm}
                  flipped={flipped}
                  onToggleFlip={() => setFlipped((prev) => !prev)}
                />
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setFlipped((prev) => !prev)}
                    className="rounded-full bg-card"
                  >
                    <RotateCw className="size-3.5" />
                    <span>{flipped ? "Show Front" : "Flip to Back"}</span>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => goToStep("form")}
                    className="rounded-full bg-card"
                  >
                    <Pencil className="size-3.5" />
                    <span>Edit</span>
                  </Button>
                </div>
              </div>
            ) : (
              <div className="mx-auto w-full max-w-[390px] space-y-4 rounded-[26px] border border-[#19344f]/10 bg-gradient-to-b from-[#f8fbfe] to-[#e6edf4] p-4 shadow-xl sm:p-5">
                <div className="space-y-0.5 text-center">
                  <div className="font-mono text-[10px] font-bold tracking-[0.2em] text-racing-red">
                    TRIPMETER • {userVm.year} RECAP
                  </div>
                  <div className="truncate text-lg font-extrabold tracking-tight text-[#141b24]">
                    {userVm.ownerName}&apos;s Official Rider Card
                  </div>
                </div>
                <SmartRcCardFront vm={userVm} />
                <SmartRcCardBack vm={userVm} />
                <div className="flex items-center justify-between px-1 pt-0.5 font-mono text-[10px] text-[#52606d]">
                  <span className="truncate">
                    {userVm.handle || userVm.displayCityCode}
                  </span>
                  <span>{SMART_RC_SITE_HOST}/card/2026</span>
                </div>
              </div>
            )}

            <div className="flex flex-col gap-2.5 sm:flex-row">
              <Button
                type="button"
                size="lg"
                onClick={handleShare}
                disabled={exporting}
                className="h-12 flex-1 bg-racing-red font-bold text-white shadow-sm hover:bg-racing-red/90"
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
                className="h-12 flex-1 bg-card font-semibold"
              >
                <Download className="size-4" />
                <span>Download PNG</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={handleCopyCaption}
                className="h-12 bg-card font-semibold"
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
        ) : null}
      </main>
    </div>
  );
}
