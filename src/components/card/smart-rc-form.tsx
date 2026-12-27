"use client";

import { ChevronDown, ImagePlus, Shuffle, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  nextRoastIndex,
  SMART_RC_BIKE_OPTIONS,
  SMART_RC_MAX_HANDLE_LENGTH,
  SMART_RC_MAX_HIGHLIGHT_LENGTH,
  SMART_RC_MAX_NAME_LENGTH,
  SMART_RC_MAX_REG_LENGTH,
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
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground/70 focus:border-[#1d4e89] focus:ring-2 focus:ring-glacier-blue/40";
const labelClass = "block text-xs font-semibold text-foreground/85 mb-1";

export function SmartRcForm({
  value,
  onChange,
  onReset,
}: {
  value: SmartRcFormInput;
  onChange: (next: SmartRcFormInput) => void;
  onReset: () => void;
}) {
  const [showOptional, setShowOptional] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [compressing, setCompressing] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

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

  return (
    <div className="space-y-4 rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold tracking-tight text-foreground">
            Your {SMART_RC_YEAR} Details
          </h2>
          <p className="text-xs text-muted-foreground">
            Self-declared, stays on your device. No login needed.
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="xs"
          onClick={onReset}
          className="text-muted-foreground hover:text-foreground"
        >
          Reset
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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

        <div className="sm:col-span-2">
          <label htmlFor="rc-bike" className={labelClass}>
            Bike / Scooter
          </label>
          <select
            id="rc-bike"
            value={value.presetId}
            onChange={(e) =>
              onChange({
                ...value,
                presetId: e.target.value,
                roastIndex: -1,
              })
            }
            className={inputClass}
          >
            {SMART_RC_BIKE_OPTIONS.map((bike) => (
              <option key={bike.id} value={bike.id}>
                {bike.label}
              </option>
            ))}
            <option value="custom">Other / Custom bike</option>
          </select>
        </div>

        {value.presetId === "custom" ? (
          <>
            <div>
              <label htmlFor="rc-make" className={labelClass}>
                Make
              </label>
              <input
                id="rc-make"
                type="text"
                maxLength={24}
                placeholder="e.g. Triumph"
                value={value.customMake}
                onChange={(e) => update("customMake", e.target.value)}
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
                maxLength={28}
                placeholder="e.g. Speed 400"
                value={value.customModel}
                onChange={(e) => update("customModel", e.target.value)}
                className={inputClass}
              />
            </div>
          </>
        ) : null}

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
            value={Number.isFinite(value.distanceKm) ? value.distanceKm : ""}
            onChange={(e) =>
              update("distanceKm", Number.parseFloat(e.target.value) || 0)
            }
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
            value={
              Number.isFinite(value.totalSpendInr) ? value.totalSpendInr : ""
            }
            onChange={(e) =>
              update("totalSpendInr", Number.parseFloat(e.target.value) || 0)
            }
            className={`${inputClass} font-mono tabular-nums`}
          />
          <p className="mt-1 text-[11px] text-muted-foreground">
            Fuel + service + gear/mods.
          </p>
        </div>

        <div className="sm:col-span-2">
          <span className={labelClass}>Bike Photo (optional)</span>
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
              className="flex-1 justify-center gap-2"
            >
              <ImagePlus className="size-4" />
              <span>
                {compressing
                  ? "Processing..."
                  : value.photoDataUrl
                    ? "Change photo"
                    : "Upload photo"}
              </span>
            </Button>
            {value.photoDataUrl ? (
              <Button
                type="button"
                variant="outline"
                size="icon-lg"
                onClick={() => update("photoDataUrl", null)}
                aria-label="Remove bike photo"
              >
                <Trash2 className="size-4 text-destructive" />
              </Button>
            ) : null}
          </div>
          {photoError ? (
            <p className="mt-1 text-xs text-destructive">{photoError}</p>
          ) : (
            <p className="mt-1 text-[11px] text-muted-foreground">
              Stays inside your browser. Never uploaded.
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
          <span>Optional details &amp; humour</span>
          <ChevronDown
            className={`size-4 text-muted-foreground transition-transform ${
              showOptional ? "rotate-180" : ""
            }`}
          />
        </button>

        {showOptional ? (
          <div className="mt-3 grid grid-cols-2 gap-3">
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
              <label htmlFor="rc-since" className={labelClass}>
                Riding Since
              </label>
              <input
                id="rc-since"
                type="number"
                inputMode="numeric"
                min={1970}
                max={SMART_RC_YEAR}
                value={value.ridingSinceYear}
                onChange={(e) =>
                  update(
                    "ridingSinceYear",
                    Number.parseInt(e.target.value, 10) || SMART_RC_YEAR,
                  )
                }
                className={`${inputClass} font-mono tabular-nums`}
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
                value={value.challansCount}
                onChange={(e) =>
                  update(
                    "challansCount",
                    Number.parseInt(e.target.value, 10) || 0,
                  )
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
                value={value.accidentsCount}
                onChange={(e) =>
                  update(
                    "accidentsCount",
                    Number.parseInt(e.target.value, 10) || 0,
                  )
                }
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>

            <div className="col-span-2">
              <label htmlFor="rc-reg" className={labelClass}>
                Reg No. / State Code
              </label>
              <input
                id="rc-reg"
                type="text"
                maxLength={SMART_RC_MAX_REG_LENGTH}
                placeholder="e.g. KA 01 JS 4842"
                value={value.regNumber}
                onChange={(e) => update("regNumber", e.target.value)}
                className={`${inputClass} font-mono uppercase`}
              />
              <div className="mt-2 flex items-center justify-between gap-2">
                <label
                  htmlFor="rc-hide-reg"
                  className="text-xs text-muted-foreground"
                >
                  Mask middle digits on card
                </label>
                <Switch
                  id="rc-hide-reg"
                  checked={value.hideReg}
                  onCheckedChange={(checked) => update("hideReg", checked)}
                />
              </div>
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
                placeholder="Overrides auto-roast (max 40 chars)"
                value={value.highlightNote}
                onChange={(e) => update("highlightNote", e.target.value)}
                className={inputClass}
              />
            </div>
          </div>
        ) : null}
      </div>

      <Button
        type="button"
        variant="outline"
        size="lg"
        onClick={() => update("roastIndex", nextRoastIndex(value.roastIndex))}
        className="w-full justify-center gap-2"
      >
        <Shuffle className="size-4" />
        <span>New Roast / Title</span>
      </Button>
    </div>
  );
}
