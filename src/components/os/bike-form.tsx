"use client";

import {
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Sparkles,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { PdiBikeDraft } from "@/lib/os/pdi-bridge";
import {
  BIKE_TEMPLATE_PRESETS,
  type BikeTemplatePreset,
} from "@/lib/os/presets";
import type {
  Bike,
  BikeIdentityIds,
  BikeSpecs,
  BrakeType,
  CoolingType,
  DriveType,
  FuelSystemType,
  TyreType,
} from "@/lib/os/types";
import { PhotoAttachmentField } from "./photo-attachment-field";

interface BikeFormProps {
  initialBike?: Bike | null;
  pdiDraft?: PdiBikeDraft | null;
  submitLabel?: string;
  onSubmit: (data: {
    nickname: string;
    make: string;
    model: string;
    variant?: string;
    modelYear?: number;
    color?: string;
    purchaseDate?: string;
    purchasePrice?: number;
    dealerName?: string;
    startOdometerKm: number;
    photoDataUrl?: string;
    identityIds: BikeIdentityIds;
    specs: BikeSpecs;
    sourcePdiId?: string;
  }) => Promise<void>;
}

function parseOptionalNumber(raw: string): number | undefined {
  const val = Number.parseFloat(raw);
  return Number.isFinite(val) ? val : undefined;
}

export function BikeForm({
  initialBike,
  pdiDraft,
  submitLabel = "Save Motorcycle",
  onSubmit,
}: BikeFormProps) {
  const [nickname, setNickname] = useState(initialBike?.nickname || "");
  const [make, setMake] = useState(initialBike?.make || pdiDraft?.make || "");
  const [model, setModel] = useState(
    initialBike?.model || pdiDraft?.model || "",
  );
  const [variant, setVariant] = useState(initialBike?.variant || "");
  const [modelYear, setModelYear] = useState(
    initialBike?.modelYear
      ? String(initialBike.modelYear)
      : String(new Date().getFullYear()),
  );
  const [color, setColor] = useState(initialBike?.color || "");
  const [startOdometerKm, setStartOdometerKm] = useState(
    initialBike
      ? String(initialBike.startOdometerKm)
      : pdiDraft
        ? String(pdiDraft.startOdometerKm)
        : "0",
  );
  const [purchaseDate, setPurchaseDate] = useState(
    initialBike?.purchaseDate || new Date().toISOString().split("T")[0],
  );
  const [purchasePrice, setPurchasePrice] = useState(
    initialBike?.purchasePrice ? String(initialBike.purchasePrice) : "",
  );
  const [dealerName, setDealerName] = useState(
    initialBike?.dealerName || pdiDraft?.dealerName || "",
  );
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(
    initialBike?.photoDataUrl,
  );

  const [registrationNumber, setRegistrationNumber] = useState(
    initialBike?.identityIds.registrationNumber || "",
  );
  const [chassisVin, setChassisVin] = useState(
    initialBike?.identityIds.chassisVin ||
      pdiDraft?.identityIds.chassisVin ||
      "",
  );
  const [engineNumber, setEngineNumber] = useState(
    initialBike?.identityIds.engineNumber ||
      pdiDraft?.identityIds.engineNumber ||
      "",
  );
  const [insurerName, setInsurerName] = useState(
    initialBike?.identityIds.insurerName || "",
  );
  const [policyNumber, setPolicyNumber] = useState(
    initialBike?.identityIds.policyNumber || "",
  );
  const [insuranceExpiry, setInsuranceExpiry] = useState(
    initialBike?.identityIds.insuranceExpiry || "",
  );
  const [pucExpiry, setPucExpiry] = useState(
    initialBike?.identityIds.pucExpiry || "",
  );
  const [warrantyEndDate, setWarrantyEndDate] = useState(
    initialBike?.identityIds.warrantyEndDate || "",
  );
  const [warrantyEndKm, setWarrantyEndKm] = useState(
    initialBike?.identityIds.warrantyEndKm
      ? String(initialBike.identityIds.warrantyEndKm)
      : "",
  );

  const [tankCapacityL, setTankCapacityL] = useState(
    initialBike?.specs.tankCapacityL
      ? String(initialBike.specs.tankCapacityL)
      : "",
  );
  const [reserveCapacityL, setReserveCapacityL] = useState(
    initialBike?.specs.reserveCapacityL
      ? String(initialBike.specs.reserveCapacityL)
      : "",
  );
  const [recommendedOctane, setRecommendedOctane] = useState(
    initialBike?.specs.recommendedOctane || "",
  );
  const [frontTyrePsi, setFrontTyrePsi] = useState(
    initialBike?.specs.frontTyrePsi
      ? String(initialBike.specs.frontTyrePsi)
      : pdiDraft?.specs.frontTyrePsi
        ? String(pdiDraft.specs.frontTyrePsi)
        : "",
  );
  const [rearTyrePsi, setRearTyrePsi] = useState(
    initialBike?.specs.rearTyrePsi
      ? String(initialBike.specs.rearTyrePsi)
      : pdiDraft?.specs.rearTyrePsi
        ? String(pdiDraft.specs.rearTyrePsi)
        : "",
  );
  const [rearTyrePillionPsi, setRearTyrePillionPsi] = useState(
    initialBike?.specs.rearTyrePillionPsi
      ? String(initialBike.specs.rearTyrePillionPsi)
      : "",
  );
  const [engineOilGrade, setEngineOilGrade] = useState(
    initialBike?.specs.engineOilGrade || "",
  );
  const [engineOilCapacityMl, setEngineOilCapacityMl] = useState(
    initialBike?.specs.engineOilCapacityMl
      ? String(initialBike.specs.engineOilCapacityMl)
      : "",
  );
  const [driveType, setDriveType] = useState<DriveType | "">(
    initialBike?.specs.driveType || pdiDraft?.specs.driveType || "",
  );
  const [brakes, setBrakes] = useState<BrakeType | "">(
    initialBike?.specs.brakes || pdiDraft?.specs.brakes || "",
  );
  const [cooling, setCooling] = useState<CoolingType | "">(
    initialBike?.specs.cooling || pdiDraft?.specs.cooling || "",
  );
  const [fuelSystem, setFuelSystem] = useState<FuelSystemType | "">(
    initialBike?.specs.fuelSystem || pdiDraft?.specs.fuelSystem || "",
  );
  const [tyres, setTyres] = useState<TyreType | "">(
    initialBike?.specs.tyres || pdiDraft?.specs.tyres || "",
  );

  const [showIdentity, setShowIdentity] = useState(
    Boolean(
      pdiDraft?.identityIds.chassisVin ||
        initialBike?.identityIds.registrationNumber,
    ),
  );
  const [showSpecs, setShowSpecs] = useState(
    Boolean(pdiDraft || initialBike?.specs.tankCapacityL),
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const applyPreset = (preset: BikeTemplatePreset) => {
    setMake(preset.make);
    setModel(preset.model);
    if (preset.variant) setVariant(preset.variant);
    if (preset.specs.tankCapacityL)
      setTankCapacityL(String(preset.specs.tankCapacityL));
    if (preset.specs.reserveCapacityL)
      setReserveCapacityL(String(preset.specs.reserveCapacityL));
    if (preset.specs.recommendedOctane)
      setRecommendedOctane(preset.specs.recommendedOctane);
    if (preset.specs.frontTyrePsi)
      setFrontTyrePsi(String(preset.specs.frontTyrePsi));
    if (preset.specs.rearTyrePsi)
      setRearTyrePsi(String(preset.specs.rearTyrePsi));
    if (preset.specs.rearTyrePillionPsi)
      setRearTyrePillionPsi(String(preset.specs.rearTyrePillionPsi));
    if (preset.specs.engineOilGrade)
      setEngineOilGrade(preset.specs.engineOilGrade);
    if (preset.specs.engineOilCapacityMl)
      setEngineOilCapacityMl(String(preset.specs.engineOilCapacityMl));
    if (preset.specs.driveType) setDriveType(preset.specs.driveType);
    if (preset.specs.brakes) setBrakes(preset.specs.brakes);
    if (preset.specs.cooling) setCooling(preset.specs.cooling);
    if (preset.specs.fuelSystem) setFuelSystem(preset.specs.fuelSystem);
    if (preset.specs.tyres) setTyres(preset.specs.tyres);
    setShowSpecs(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!make.trim() || !model.trim()) {
      setError("Enter both make and model.");
      return;
    }

    const startOdo = Number.parseFloat(startOdometerKm);
    if (!Number.isFinite(startOdo) || startOdo < 0) {
      setError("Enter a valid starting odometer reading.");
      return;
    }

    setSaving(true);
    try {
      await onSubmit({
        nickname: nickname.trim() || model.trim(),
        make: make.trim(),
        model: model.trim(),
        variant: variant.trim() || undefined,
        modelYear: parseOptionalNumber(modelYear),
        color: color.trim() || undefined,
        purchaseDate: purchaseDate || undefined,
        purchasePrice: parseOptionalNumber(purchasePrice),
        dealerName: dealerName.trim() || undefined,
        startOdometerKm: startOdo,
        photoDataUrl,
        identityIds: {
          registrationNumber:
            registrationNumber.trim().toUpperCase() || undefined,
          chassisVin: chassisVin.trim().toUpperCase() || undefined,
          engineNumber: engineNumber.trim().toUpperCase() || undefined,
          insurerName: insurerName.trim() || undefined,
          policyNumber: policyNumber.trim() || undefined,
          insuranceExpiry: insuranceExpiry || undefined,
          pucExpiry: pucExpiry || undefined,
          warrantyEndDate: warrantyEndDate || undefined,
          warrantyEndKm: parseOptionalNumber(warrantyEndKm),
        },
        specs: {
          tankCapacityL: parseOptionalNumber(tankCapacityL),
          reserveCapacityL: parseOptionalNumber(reserveCapacityL),
          recommendedOctane: recommendedOctane.trim() || undefined,
          frontTyrePsi: parseOptionalNumber(frontTyrePsi),
          rearTyrePsi: parseOptionalNumber(rearTyrePsi),
          rearTyrePillionPsi: parseOptionalNumber(rearTyrePillionPsi),
          engineOilGrade: engineOilGrade.trim() || undefined,
          engineOilCapacityMl: parseOptionalNumber(engineOilCapacityMl),
          driveType: driveType || undefined,
          brakes: brakes || undefined,
          cooling: cooling || undefined,
          fuelSystem: fuelSystem || undefined,
          tyres: tyres || undefined,
        },
        sourcePdiId: initialBike?.sourcePdiId || pdiDraft?.sourcePdiId,
      });
    } catch {
      setError("Could not save motorcycle locally.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      {pdiDraft && (
        <div className="rounded-xl border border-glacier-blue/50 bg-glacier-blue/10 p-3.5 text-xs flex items-start gap-2.5">
          <ClipboardCheck className="size-4 text-glacier-blue shrink-0 mt-0.5" />
          <div className="flex flex-col gap-1">
            <span className="font-bold text-foreground">
              Importing readings from PDI Inspection
            </span>
            <span className="text-muted-foreground">
              Carried over odometer ({pdiDraft.startOdometerKm} km),
              chassis/engine IDs, tyre pressures, and{" "}
              {pdiDraft.flaggedIssues.length} flagged showroom{" "}
              {pdiDraft.flaggedIssues.length === 1 ? "issue" : "issues"}.
            </span>
          </div>
        </div>
      )}

      {!initialBike && (
        <div className="flex flex-col gap-2">
          <span className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            <Sparkles className="size-3.5 text-glacier-blue" />
            Quick Fill Spec Presets
          </span>
          <div className="flex flex-wrap gap-1.5">
            {BIKE_TEMPLATE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground hover:border-glacier-blue hover:bg-glacier-blue/10 transition-colors"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-border bg-card p-4 flex flex-col gap-3.5">
        <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
          Identity &amp; Purchase
        </span>

        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-foreground">
              Make *
            </span>
            <input
              type="text"
              value={make}
              onChange={(e) => setMake(e.target.value)}
              placeholder="Royal Enfield"
              className="min-h-10 rounded-xl border border-border bg-background px-3 text-sm text-foreground"
              required
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-foreground">
              Model *
            </span>
            <input
              type="text"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="Hunter 350"
              className="min-h-10 rounded-xl border border-border bg-background px-3 text-sm text-foreground"
              required
            />
          </label>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-foreground">
              Nickname
            </span>
            <input
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="Daily Commuter"
              className="min-h-10 rounded-xl border border-border bg-background px-3 text-sm text-foreground"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-foreground">
              Variant
            </span>
            <input
              type="text"
              value={variant}
              onChange={(e) => setVariant(e.target.value)}
              placeholder="Rebel Black / ABS"
              className="min-h-10 rounded-xl border border-border bg-background px-3 text-sm text-foreground"
            />
          </label>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-foreground">
              Start Odo (km)
            </span>
            <input
              type="number"
              inputMode="decimal"
              value={startOdometerKm}
              onChange={(e) => setStartOdometerKm(e.target.value)}
              className="min-h-10 rounded-xl border border-border bg-background px-3 text-sm font-mono font-bold text-foreground"
              required
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-foreground">Year</span>
            <input
              type="number"
              inputMode="numeric"
              value={modelYear}
              onChange={(e) => setModelYear(e.target.value)}
              className="min-h-10 rounded-xl border border-border bg-background px-3 text-sm font-mono text-foreground"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-foreground">Color</span>
            <input
              type="text"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              placeholder="Silver"
              className="min-h-10 rounded-xl border border-border bg-background px-3 text-sm text-foreground"
            />
          </label>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-foreground">
              Purchase Date
            </span>
            <input
              type="date"
              value={purchaseDate}
              onChange={(e) => setPurchaseDate(e.target.value)}
              className="min-h-10 rounded-xl border border-border bg-background px-3 text-xs font-mono text-foreground"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-foreground">
              On-road Price (INR)
            </span>
            <input
              type="number"
              inputMode="decimal"
              value={purchasePrice}
              onChange={(e) => setPurchasePrice(e.target.value)}
              placeholder="215000"
              className="min-h-10 rounded-xl border border-border bg-background px-3 text-sm font-mono text-foreground"
            />
          </label>
        </div>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-semibold text-foreground">
            Dealer / Showroom
          </span>
          <input
            type="text"
            value={dealerName}
            onChange={(e) => setDealerName(e.target.value)}
            placeholder="Optional dealer name"
            className="min-h-10 rounded-xl border border-border bg-background px-3 text-sm text-foreground"
          />
        </label>

        <PhotoAttachmentField
          label="Motorcycle Photo"
          value={photoDataUrl}
          onChange={setPhotoDataUrl}
        />
      </div>

      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        <button
          type="button"
          onClick={() => setShowIdentity(!showIdentity)}
          className="flex w-full items-center justify-between p-4 text-left"
        >
          <div>
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">
              Legal &amp; Registration Metadata
            </span>
            <span className="text-xs text-muted-foreground">
              Reg no, Chassis VIN, Engine no, Insurance &amp; PUC expiry
            </span>
          </div>
          <ChevronDown
            className={`size-4 text-muted-foreground transition-transform ${
              showIdentity ? "rotate-180" : ""
            }`}
          />
        </button>

        {showIdentity && (
          <div className="flex flex-col gap-3 border-t border-border/60 p-4">
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-foreground">
                  Reg Number
                </span>
                <input
                  type="text"
                  value={registrationNumber}
                  onChange={(e) => setRegistrationNumber(e.target.value)}
                  placeholder="KA01AB1234"
                  className="min-h-10 rounded-xl border border-border bg-background px-3 text-xs font-mono uppercase text-foreground"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-foreground">
                  Insurer
                </span>
                <input
                  type="text"
                  value={insurerName}
                  onChange={(e) => setInsurerName(e.target.value)}
                  placeholder="HDFC Ergo / Tata AIG"
                  className="min-h-10 rounded-xl border border-border bg-background px-3 text-xs text-foreground"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-foreground">
                  Chassis VIN
                </span>
                <input
                  type="text"
                  value={chassisVin}
                  onChange={(e) => setChassisVin(e.target.value)}
                  placeholder="17-char VIN"
                  className="min-h-10 rounded-xl border border-border bg-background px-3 text-xs font-mono uppercase text-foreground"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-foreground">
                  Engine Number
                </span>
                <input
                  type="text"
                  value={engineNumber}
                  onChange={(e) => setEngineNumber(e.target.value)}
                  placeholder="Engine serial"
                  className="min-h-10 rounded-xl border border-border bg-background px-3 text-xs font-mono uppercase text-foreground"
                />
              </label>
            </div>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-foreground">
                Policy Number
              </span>
              <input
                type="text"
                value={policyNumber}
                onChange={(e) => setPolicyNumber(e.target.value)}
                className="min-h-10 rounded-xl border border-border bg-background px-3 text-xs font-mono text-foreground"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-foreground">
                  Insurance Expiry
                </span>
                <input
                  type="date"
                  value={insuranceExpiry}
                  onChange={(e) => setInsuranceExpiry(e.target.value)}
                  className="min-h-10 rounded-xl border border-border bg-background px-3 text-xs font-mono text-foreground"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-foreground">
                  PUC Expiry
                </span>
                <input
                  type="date"
                  value={pucExpiry}
                  onChange={(e) => setPucExpiry(e.target.value)}
                  className="min-h-10 rounded-xl border border-border bg-background px-3 text-xs font-mono text-foreground"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-foreground">
                  Warranty End Date
                </span>
                <input
                  type="date"
                  value={warrantyEndDate}
                  onChange={(e) => setWarrantyEndDate(e.target.value)}
                  className="min-h-10 rounded-xl border border-border bg-background px-3 text-xs font-mono text-foreground"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-foreground">
                  Warranty Limit (km)
                </span>
                <input
                  type="number"
                  inputMode="numeric"
                  value={warrantyEndKm}
                  onChange={(e) => setWarrantyEndKm(e.target.value)}
                  placeholder="30000"
                  className="min-h-10 rounded-xl border border-border bg-background px-3 text-xs font-mono text-foreground"
                />
              </label>
            </div>
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        <button
          type="button"
          onClick={() => setShowSpecs(!showSpecs)}
          className="flex w-full items-center justify-between p-4 text-left"
        >
          <div>
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">
              Technical Specs &amp; Capacities
            </span>
            <span className="text-xs text-muted-foreground">
              Tank size, tyre PSI, oil grade, drive &amp; cooling
            </span>
          </div>
          <ChevronDown
            className={`size-4 text-muted-foreground transition-transform ${
              showSpecs ? "rotate-180" : ""
            }`}
          />
        </button>

        {showSpecs && (
          <div className="flex flex-col gap-3 border-t border-border/60 p-4">
            <div className="grid grid-cols-3 gap-2.5">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-foreground">
                  Tank (L)
                </span>
                <input
                  type="number"
                  step="0.1"
                  inputMode="decimal"
                  value={tankCapacityL}
                  onChange={(e) => setTankCapacityL(e.target.value)}
                  placeholder="13"
                  className="min-h-10 rounded-xl border border-border bg-background px-3 text-xs font-mono text-foreground"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-foreground">
                  Front PSI
                </span>
                <input
                  type="number"
                  inputMode="decimal"
                  value={frontTyrePsi}
                  onChange={(e) => setFrontTyrePsi(e.target.value)}
                  placeholder="29"
                  className="min-h-10 rounded-xl border border-border bg-background px-3 text-xs font-mono text-foreground"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-foreground">
                  Rear PSI
                </span>
                <input
                  type="number"
                  inputMode="decimal"
                  value={rearTyrePsi}
                  onChange={(e) => setRearTyrePsi(e.target.value)}
                  placeholder="32"
                  className="min-h-10 rounded-xl border border-border bg-background px-3 text-xs font-mono text-foreground"
                />
              </label>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-foreground">
                  Pillion PSI
                </span>
                <input
                  type="number"
                  inputMode="decimal"
                  value={rearTyrePillionPsi}
                  onChange={(e) => setRearTyrePillionPsi(e.target.value)}
                  placeholder="36"
                  className="min-h-10 rounded-xl border border-border bg-background px-3 text-xs font-mono text-foreground"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-foreground">
                  Oil Grade
                </span>
                <input
                  type="text"
                  value={engineOilGrade}
                  onChange={(e) => setEngineOilGrade(e.target.value)}
                  placeholder="15W-50"
                  className="min-h-10 rounded-xl border border-border bg-background px-3 text-xs font-mono text-foreground"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-foreground">
                  Oil (ml)
                </span>
                <input
                  type="number"
                  inputMode="numeric"
                  value={engineOilCapacityMl}
                  onChange={(e) => setEngineOilCapacityMl(e.target.value)}
                  placeholder="1700"
                  className="min-h-10 rounded-xl border border-border bg-background px-3 text-xs font-mono text-foreground"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-foreground">
                  Drive
                </span>
                <select
                  value={driveType}
                  onChange={(e) =>
                    setDriveType(e.target.value as DriveType | "")
                  }
                  className="min-h-10 rounded-xl border border-border bg-background px-3 text-xs text-foreground"
                >
                  <option value="">Unspecified</option>
                  <option value="chain">Chain</option>
                  <option value="belt">Belt / CVT</option>
                  <option value="shaft">Shaft</option>
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-foreground">
                  Brakes
                </span>
                <select
                  value={brakes}
                  onChange={(e) => setBrakes(e.target.value as BrakeType | "")}
                  className="min-h-10 rounded-xl border border-border bg-background px-3 text-xs text-foreground"
                >
                  <option value="">Unspecified</option>
                  <option value="abs">ABS</option>
                  <option value="cbs">CBS</option>
                  <option value="neither">Drum / Standard</option>
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-foreground">
                  Cooling
                </span>
                <select
                  value={cooling}
                  onChange={(e) =>
                    setCooling(e.target.value as CoolingType | "")
                  }
                  className="min-h-10 rounded-xl border border-border bg-background px-3 text-xs text-foreground"
                >
                  <option value="">Unspecified</option>
                  <option value="air">Air Cooled</option>
                  <option value="oil">Oil Cooled</option>
                  <option value="liquid">Liquid Cooled</option>
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-foreground">
                  Tyres
                </span>
                <select
                  value={tyres}
                  onChange={(e) => setTyres(e.target.value as TyreType | "")}
                  className="min-h-10 rounded-xl border border-border bg-background px-3 text-xs text-foreground"
                >
                  <option value="">Unspecified</option>
                  <option value="tubeless">Tubeless</option>
                  <option value="tube">Tube-type</option>
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-foreground">
                  Fuel System
                </span>
                <select
                  value={fuelSystem}
                  onChange={(e) =>
                    setFuelSystem(e.target.value as FuelSystemType | "")
                  }
                  className="min-h-10 rounded-xl border border-border bg-background px-3 text-xs text-foreground"
                >
                  <option value="">Unspecified</option>
                  <option value="fuel_injection">Fuel Injection</option>
                  <option value="carburettor">Carburettor</option>
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-foreground">
                  Reserve (L)
                </span>
                <input
                  type="number"
                  step="0.1"
                  inputMode="decimal"
                  value={reserveCapacityL}
                  onChange={(e) => setReserveCapacityL(e.target.value)}
                  placeholder="3.0"
                  className="min-h-10 rounded-xl border border-border bg-background px-3 text-xs font-mono text-foreground"
                />
              </label>
            </div>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-foreground">
                Recommended Fuel / Octane
              </span>
              <input
                type="text"
                value={recommendedOctane}
                onChange={(e) => setRecommendedOctane(e.target.value)}
                placeholder="91 RON (E20)"
                className="min-h-10 rounded-xl border border-border bg-background px-3 text-xs font-mono text-foreground"
              />
            </label>
          </div>
        )}
      </div>

      {error && (
        <p className="rounded-xl bg-racing-red/10 px-3.5 py-2.5 text-xs font-medium text-racing-red">
          {error}
        </p>
      )}

      <Button
        type="submit"
        disabled={saving}
        size="lg"
        className="min-h-12 w-full justify-between bg-racing-red px-5 font-bold text-white shadow-md shadow-racing-red/20 hover:bg-racing-red/90"
      >
        <span>{saving ? "Saving..." : submitLabel}</span>
        <ChevronRight className="size-4" />
      </Button>
    </form>
  );
}
