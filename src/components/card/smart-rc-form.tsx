"use client";

import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ImagePlus,
  Shuffle,
  Trash2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  pickRandomRoastIndex,
  resolveRoast,
  SMART_RC_BIKE_CLASSES,
  SMART_RC_MAX_CITY_CODE_LENGTH,
  SMART_RC_MAX_HANDLE_LENGTH,
  SMART_RC_MAX_HIGHLIGHT_LENGTH,
  SMART_RC_MAX_MAKE_LENGTH,
  SMART_RC_MAX_MODEL_LENGTH,
  SMART_RC_MAX_NAME_LENGTH,
  SMART_RC_YEAR,
  type SmartRcFormInput,
} from "@/lib/card/smart-rc";
import { compressImage } from "@/lib/image-compress";

function parseOptionalNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const num = Number.parseFloat(trimmed);
  return Number.isFinite(num) ? num : null;
}

const inputClass =
  "h-11 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground/70 focus:border-[#1d4e89] focus:ring-2 focus:ring-glacier-blue/40";
const labelClass = "block text-xs font-semibold text-foreground/85 mb-1";

export function SmartRcForm({
  value,
  errors,
  onChange,
  onSubmit,
  onBack,
  onReset,
}: {
  value: SmartRcFormInput;
  errors: string[];
  onChange: (next: SmartRcFormInput) => void;
  onSubmit: () => void;
  onBack: () => void;
  onReset: () => void;
}) {
  const [showOptional, setShowOptional] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [compressing, setCompressing] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const [numDrafts, setNumDrafts] = useState(() => ({
    distanceKm: String(value.distanceKm),
    totalSpendInr: String(value.totalSpendInr),
    ridingSinceYear: String(value.ridingSinceYear),
    challansCount: String(value.challansCount),
    accidentsCount: String(value.accidentsCount),
  }));

  useEffect(() => {
    setNumDrafts((prev) => ({
      distanceKm:
        prev.distanceKm === "" && value.distanceKm === 0
          ? ""
          : String(value.distanceKm),
      totalSpendInr:
        prev.totalSpendInr === "" && value.totalSpendInr === 0
          ? ""
          : String(value.totalSpendInr),
      ridingSinceYear:
        prev.ridingSinceYear === "" ? "" : String(value.ridingSinceYear),
      challansCount:
        prev.challansCount === "" && value.challansCount === 0
          ? ""
          : String(value.challansCount),
      accidentsCount:
        prev.accidentsCount === "" && value.accidentsCount === 0
          ? ""
          : String(value.accidentsCount),
    }));
  }, [
    value.distanceKm,
    value.totalSpendInr,
    value.ridingSinceYear,
    value.challansCount,
    value.accidentsCount,
  ]);

  const handleIntDraft = (
    key:
      | "distanceKm"
      | "totalSpendInr"
      | "ridingSinceYear"
      | "challansCount"
      | "accidentsCount",
    raw: string,
    emptyValue: number,
  ) => {
    setNumDrafts((prev) => ({ ...prev, [key]: raw }));
    if (raw.trim() === "") {
      update(key, emptyValue);
      return;
    }
    const parsed =
      key === "distanceKm" || key === "totalSpendInr"
        ? Number.parseFloat(raw)
        : Number.parseInt(raw, 10);
    if (Number.isFinite(parsed)) {
      update(key, parsed);
    }
  };

  const roast = resolveRoast(value.roastIndex);

  const update = <K extends keyof SmartRcFormInput>(
    key: K,
    nextVal: SmartRcFormInput[K],
  ) => {
    onChange({ ...value, [key]: nextVal });
  };

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setPhotoError("Select a valid image file.");
      return;
    }
    setPhotoError(null);
    setCompressing(true);
    try {
      const dataUrl = await compressImage(file, 960, 0.78);
      update("photoDataUrl", dataUrl);
    } catch {
      setPhotoError("Could not read that photo. Try another image.");
    } finally {
      setCompressing(false);
      e.target.value = "";
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    onSubmit();
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="mx-auto w-full max-w-lg space-y-5 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-1">
          <button
            type="button"
            onClick={onBack}
            className="mb-1 inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground transition hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            <span>Back</span>
          </button>
          <h1 className="text-xl font-black tracking-tight text-foreground">
            Create your {SMART_RC_YEAR} card
          </h1>
          <p className="text-xs text-muted-foreground">
            Self-declared, local to your device. Zero login.
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="xs"
          onClick={() => {
            setNumDrafts({
              distanceKm: "4200",
              totalSpendInr: "24500",
              ridingSinceYear: "2022",
              challansCount: "0",
              accidentsCount: "0",
            });
            onReset();
          }}
          className="text-muted-foreground hover:text-foreground"
        >
          Reset
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="rc-name" className={labelClass}>
            Rider Name
          </label>
          <input
            id="rc-name"
            type="text"
            maxLength={SMART_RC_MAX_NAME_LENGTH}
            placeholder="e.g. Aarav"
            value={value.ownerName}
            onChange={(e) => update("ownerName", e.target.value)}
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="rc-make" className={labelClass}>
            Maker
          </label>
          <input
            id="rc-make"
            type="text"
            maxLength={SMART_RC_MAX_MAKE_LENGTH}
            placeholder="e.g. Royal Enfield"
            value={value.make}
            onChange={(e) => update("make", e.target.value)}
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="rc-model" className={labelClass}>
            Model
          </label>
          <input
            id="rc-model"
            type="text"
            maxLength={SMART_RC_MAX_MODEL_LENGTH}
            placeholder="e.g. Himalayan 450"
            value={value.model}
            onChange={(e) => update("model", e.target.value)}
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="rc-km" className={labelClass}>
            {SMART_RC_YEAR} Distance (km)
          </label>
          <input
            id="rc-km"
            type="number"
            inputMode="numeric"
            min={0}
            max={500000}
            value={numDrafts.distanceKm}
            onChange={(e) => handleIntDraft("distanceKm", e.target.value, 0)}
            className={`${inputClass} font-mono tabular-nums`}
          />
        </div>

        <div>
          <label htmlFor="rc-spend" className={labelClass}>
            Total Spend (₹)
          </label>
          <input
            id="rc-spend"
            type="number"
            inputMode="numeric"
            min={0}
            max={50000000}
            value={numDrafts.totalSpendInr}
            onChange={(e) => handleIntDraft("totalSpendInr", e.target.value, 0)}
            className={`${inputClass} font-mono tabular-nums`}
          />
          <p className="mt-1 text-[11px] text-muted-foreground">
            Fuel + service + gear/mods.
          </p>
        </div>

        <div>
          <label htmlFor="rc-since" className={labelClass}>
            Riding Since (Year)
          </label>
          <input
            id="rc-since"
            type="number"
            inputMode="numeric"
            min={1970}
            max={SMART_RC_YEAR}
            placeholder="e.g. 2019"
            value={numDrafts.ridingSinceYear}
            onChange={(e) =>
              handleIntDraft("ridingSinceYear", e.target.value, SMART_RC_YEAR)
            }
            className={`${inputClass} font-mono tabular-nums`}
          />
        </div>

        <div>
          <label htmlFor="rc-class" className={labelClass}>
            Motorcycle Class
          </label>
          <select
            id="rc-class"
            value={value.bikeClass}
            onChange={(e) => update("bikeClass", e.target.value)}
            className={inputClass}
          >
            <option value="">Auto (from model)</option>
            {SMART_RC_BIKE_CLASSES.map((item) => (
              <option key={item.code} value={item.code}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2">
          <div className="mb-1 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-foreground/85">
              Roast / Title
            </span>
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() =>
                update("roastIndex", pickRandomRoastIndex(value.roastIndex))
              }
              className="gap-1.5"
            >
              <Shuffle className="size-3" />
              <span>Shuffle</span>
            </Button>
          </div>
          <div className="rounded-xl border border-[#bfd7ec] bg-[#edf4fa]/75 px-3.5 py-2.5">
            <div className="flex items-center gap-2">
              <span className="shrink-0 rounded bg-racing-red px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-wider text-white">
                MCWG
              </span>
              <span className="truncate text-sm font-extrabold text-[#141b24]">
                {roast.title}
              </span>
            </div>
            <p className="mt-1 text-xs leading-snug text-[#475569]">
              &ldquo;{roast.note}&rdquo;
            </p>
          </div>
        </div>

        <div className="sm:col-span-2">
          <span className={labelClass}>Your photo with bike *</span>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            onChange={handlePhotoSelect}
            className="hidden"
          />
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={() => fileRef.current?.click()}
              disabled={compressing}
              className="h-11 flex-1 justify-center gap-2"
            >
              <ImagePlus className="size-4" />
              <span>
                {compressing
                  ? "Processing..."
                  : value.photoDataUrl
                    ? "Change photo"
                    : "Upload photo with bike"}
              </span>
            </Button>
            {value.photoDataUrl ? (
              <Button
                type="button"
                variant="outline"
                size="icon-lg"
                onClick={() => update("photoDataUrl", null)}
                aria-label="Remove photo"
                className="h-11 w-11"
              >
                <Trash2 className="size-4 text-destructive" />
              </Button>
            ) : null}
          </div>
          {photoError ? (
            <p className="mt-1 text-xs text-destructive">{photoError}</p>
          ) : (
            <p className="mt-1 text-[11px] text-muted-foreground">
              Required. Stays inside your browser, never uploaded.
            </p>
          )}
        </div>
      </div>

      <div className="border-t border-border pt-3">
        <button
          type="button"
          onClick={() => setShowOptional((prev) => !prev)}
          aria-expanded={showOptional}
          className="flex w-full items-center justify-between py-1 text-left text-xs font-semibold text-foreground/85"
        >
          <span>Optional details (city code, handle, challans)</span>
          <ChevronDown
            className={`size-4 text-muted-foreground transition-transform ${
              showOptional ? "rotate-180" : ""
            }`}
          />
        </button>

        {showOptional ? (
          <div className="mt-3 grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="rc-city" className={labelClass}>
                City Code
              </label>
              <input
                id="rc-city"
                type="text"
                maxLength={SMART_RC_MAX_CITY_CODE_LENGTH}
                placeholder="UP32, MH14 (BH)"
                value={value.cityCode}
                onChange={(e) => update("cityCode", e.target.value)}
                className={`${inputClass} font-mono uppercase`}
              />
            </div>

            <div>
              <label htmlFor="rc-handle" className={labelClass}>
                Handle
              </label>
              <input
                id="rc-handle"
                type="text"
                maxLength={SMART_RC_MAX_HANDLE_LENGTH}
                placeholder="@rider"
                value={value.handle}
                onChange={(e) => update("handle", e.target.value)}
                className={`${inputClass} font-mono`}
              />
            </div>

            <div>
              <label htmlFor="rc-challans" className={labelClass}>
                Challans
              </label>
              <input
                id="rc-challans"
                type="number"
                inputMode="numeric"
                min={0}
                max={999}
                value={numDrafts.challansCount}
                onChange={(e) =>
                  handleIntDraft("challansCount", e.target.value, 0)
                }
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>

            <div>
              <label htmlFor="rc-accidents" className={labelClass}>
                Accidents
              </label>
              <input
                id="rc-accidents"
                type="number"
                inputMode="numeric"
                min={0}
                max={99}
                value={numDrafts.accidentsCount}
                onChange={(e) =>
                  handleIntDraft("accidentsCount", e.target.value, 0)
                }
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>

            <div>
              <label htmlFor="rc-kml" className={labelClass}>
                Avg Mileage (km/L)
              </label>
              <input
                id="rc-kml"
                type="number"
                inputMode="decimal"
                min={3}
                max={120}
                step="0.1"
                placeholder="Auto est."
                value={value.avgMileageKml ?? ""}
                onChange={(e) =>
                  update("avgMileageKml", parseOptionalNumber(e.target.value))
                }
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>

            <div>
              <label htmlFor="rc-fuel" className={labelClass}>
                Fuel Spent (₹)
              </label>
              <input
                id="rc-fuel"
                type="number"
                inputMode="numeric"
                min={0}
                placeholder="Auto est."
                value={value.fuelSpentInr ?? ""}
                onChange={(e) =>
                  update("fuelSpentInr", parseOptionalNumber(e.target.value))
                }
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>

            <div className="col-span-2">
              <label htmlFor="rc-highlight" className={labelClass}>
                Custom Back-Card Line
              </label>
              <input
                id="rc-highlight"
                type="text"
                maxLength={SMART_RC_MAX_HIGHLIGHT_LENGTH}
                placeholder="Overrides roast line (max 40 chars)"
                value={value.highlightNote}
                onChange={(e) => update("highlightNote", e.target.value)}
                className={inputClass}
              />
            </div>
          </div>
        ) : null}
      </div>

      {errors.length > 0 ? (
        <p
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive"
        >
          {errors[0]}
        </p>
      ) : null}

      <Button
        type="submit"
        size="lg"
        className="h-12 w-full justify-center gap-2 bg-racing-red font-bold text-white shadow-sm hover:bg-racing-red/90"
      >
        <span>Preview my card</span>
        <ArrowRight className="size-4" />
      </Button>
    </form>
  );
}
