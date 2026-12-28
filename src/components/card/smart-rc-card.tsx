"use client";

import { Bike } from "lucide-react";
import {
  formatInr,
  formatNumberIn,
  type SmartRcViewModel,
} from "@/lib/card/smart-rc";
import { cn } from "@/lib/utils";

function SmartChip() {
  return (
    <div
      className="pvc-chip relative h-6 w-8 shrink-0 overflow-hidden rounded-[5px] sm:h-7 sm:w-9"
      aria-hidden="true"
    >
      <div className="absolute inset-x-0 top-1/2 h-px bg-[#8a6518]/45" />
      <div className="absolute inset-y-0 left-[32%] w-px bg-[#8a6518]/45" />
      <div className="absolute inset-y-0 right-[32%] w-px bg-[#8a6518]/45" />
      <div className="absolute inset-x-[32%] inset-y-[28%] rounded-[2px] border border-[#8a6518]/45" />
    </div>
  );
}

export function SmartRcCardFront({
  vm,
  className,
}: {
  vm: SmartRcViewModel;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "pvc-card-surface pvc-guilloche relative flex aspect-[1.586/1] w-full flex-col justify-between overflow-hidden rounded-[16px] border border-[#19344f]/12 p-3.5 text-[#141b24] select-none sm:rounded-[18px] sm:p-5",
        className,
      )}
    >
      <div
        className="pvc-holo-glint pointer-events-none absolute inset-0 opacity-75"
        aria-hidden="true"
      />

      <div className="relative z-10 flex items-end justify-between gap-4 border-b border-[#1b3f5e]/22 pb-1.5 sm:pb-2">
        <div className="min-w-0 text-left">
          <div className="text-[8px] font-semibold uppercase tracking-[0.14em] leading-none text-[#355b7d] sm:text-[9px]">
            State of
          </div>
          <div className="font-card-condensed mt-0.5 text-lg font-extrabold uppercase leading-[0.86] tracking-[0.02em] text-[#1b3f5e]">
            Riders
          </div>
        </div>

        <div className="shrink-0 text-right">
          <div className="text-base font-extrabold uppercase leading-[0.95] tracking-[0.03em] text-[#141b24]">
            Ride Card
          </div>
          <div className="mt-0.5 font-mono text-[8px] font-semibold leading-none tracking-[0.22em] text-[#355b7d] tabular-nums sm:text-[9px]">
            {vm.year}
          </div>
        </div>
      </div>

      <div className="relative z-10 flex flex-1 items-stretch gap-3 py-2.5 sm:gap-5 sm:py-3.5">
        <div className="w-[88px] shrink-0 overflow-hidden rounded-[4px] bg-[#dce6ee] sm:w-[116px]">
          {vm.photoDataUrl ? (
            <img
              src={vm.photoDataUrl}
              alt={vm.bikeLabel}
              className="block size-full object-cover"
            />
          ) : (
            <div className="flex size-full flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-[#dbe7f2] to-[#c2d6e7] text-[#1d4e89]">
              <Bike className="size-7 stroke-[1.6] sm:size-9" />
              <span className="font-mono text-[8px] font-bold tracking-[0.14em]">
                {vm.bikeCode}
              </span>
            </div>
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-between">
          <div className="flex items-start justify-between gap-2 border-b border-[#1b3f5e]/18 pb-1.5 sm:pb-2">
            <div className="min-w-0">
              <div className="font-mono text-[6.5px] font-semibold uppercase tracking-[0.14em] text-[#355b7d] sm:text-[7.5px]">
                Name
              </div>
              <div className="mt-0.5 truncate text-[13px] font-extrabold uppercase leading-none tracking-[0.02em] text-[#141b24] sm:text-[16px]">
                {vm.ownerName}
              </div>
            </div>
            <div className="shrink-0 text-right">
              <div className="font-mono text-[6.5px] font-semibold uppercase tracking-[0.14em] text-[#355b7d] sm:text-[7.5px]">
                City Code
              </div>
              <div className="mt-0.5 font-mono text-[12px] font-bold leading-none tracking-[0.04em] text-[#141b24] tabular-nums sm:text-[16px]">
                {vm.displayCityCode}
              </div>
            </div>
          </div>

          <div className="relative flex flex-1 items-end justify-between gap-2 pt-2 sm:pt-2.5">
            <div className="flex min-w-0 flex-1 flex-col justify-between self-stretch">
              <div className="space-y-1.5 sm:space-y-2.5">
                <div className="min-w-0">
                  <div className="font-mono text-[6.5px] font-semibold uppercase tracking-[0.14em] text-[#355b7d] sm:text-[7.5px]">
                    Machine
                  </div>
                  <div className="mt-0.5 truncate text-[12px] font-extrabold uppercase leading-none tracking-[0.02em] text-[#141b24] sm:text-[14px]">
                    {vm.bikeLabel}
                  </div>
                </div>

                <div className="min-w-0">
                  <div className="font-mono text-[6.5px] font-semibold uppercase tracking-[0.14em] text-[#355b7d] sm:text-[7.5px]">
                    Class
                  </div>
                  <div className="mt-0.5 truncate text-[10.5px] font-extrabold uppercase leading-none tracking-[0.02em] text-[#141b24] sm:text-[12px]">
                    {vm.bikeClassDisplay}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-4 pt-2 sm:gap-6">
                <div className="min-w-0">
                  <div className="font-mono text-[6px] font-semibold uppercase tracking-[0.12em] text-[#355b7d] sm:text-[7px]">
                    Distance
                  </div>
                  <div className="mt-0.5 font-mono text-[9.5px] font-bold leading-none text-[#141b24] tabular-nums sm:text-[11px]">
                    {formatNumberIn(vm.distanceKm)} KM
                  </div>
                </div>
                <div className="min-w-0">
                  <div className="whitespace-nowrap font-mono text-[6px] font-semibold uppercase tracking-[0.12em] text-[#355b7d] sm:text-[7px]">
                    Riding Since
                  </div>
                  <div className="mt-0.5 font-mono text-[9.5px] font-bold leading-none text-[#141b24] tabular-nums sm:text-[11px]">
                    {vm.ridingSinceYear}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex shrink-0 flex-col items-center gap-1">
              <div className="relative h-[52px] w-[44px] overflow-hidden rounded-[3px] bg-[#dbe7f2]/70 sm:h-[68px] sm:w-[56px]">
                {vm.photoDataUrl ? (
                  <img
                    src={vm.photoDataUrl}
                    alt=""
                    aria-hidden="true"
                    className="block size-full object-cover opacity-35 saturate-50 mix-blend-multiply"
                  />
                ) : (
                  <div className="flex size-full items-center justify-center text-[#1d4e89]/40">
                    <Bike className="size-5 stroke-[1.6] sm:size-6" />
                  </div>
                )}
                <div
                  className="pvc-holo-glint pointer-events-none absolute inset-0 opacity-90"
                  aria-hidden="true"
                />
              </div>
              <span className="max-w-[58px] truncate font-mono text-[6px] font-semibold tracking-[0.06em] text-[#355b7d] tabular-nums sm:text-[7px]">
                {vm.bikeCode} {vm.year}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="relative z-10 space-y-1 border-t border-[#1b3f5e]/15 pt-1.5 sm:pt-2">
        <div
          className="overflow-hidden whitespace-nowrap font-mono text-[5.5px] tracking-[0.16em] text-[#355b7d]/55 uppercase sm:text-[6.5px]"
          aria-hidden="true"
        >
          State of Riders · {vm.year} · Tripmeter · State of Riders · {vm.year}{" "}
          · Tripmeter · State of Riders
        </div>
        <div className="flex items-center justify-between gap-2 font-mono text-[7.5px] font-semibold tracking-[0.06em] text-[#1b3f5e] uppercase sm:text-[8.5px]">
          <span className="truncate">MCWG · {vm.archetypeTitle}</span>
          <span className="shrink-0 text-[#355b7d]">
            {vm.handle || "tripmeter"}
          </span>
        </div>
      </div>
    </div>
  );
}

export function SmartRcCardBack({
  vm,
  className,
}: {
  vm: SmartRcViewModel;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "pvc-card-surface pvc-guilloche relative flex aspect-[1.586/1] w-full flex-col justify-between overflow-hidden rounded-[16px] border border-[#19344f]/12 text-[#141b24] select-none sm:rounded-[18px]",
        className,
      )}
    >
      <div
        className="pvc-holo-glint pointer-events-none absolute inset-0 opacity-75"
        aria-hidden="true"
      />

      <div className="relative z-10 flex items-center justify-between gap-3 bg-[#141b24] px-3.5 py-2 text-white sm:px-4 sm:py-2.5">
        <div className="truncate text-[9px] font-medium leading-tight text-white/92 sm:text-[10px]">
          &ldquo;{vm.stripeNote}&rdquo;
        </div>
        <span className="shrink-0 font-mono text-[7.5px] tracking-widest text-[#9ec1dc] sm:text-[8px]">
          BACK / &apos;{String(vm.year).slice(-2)}
        </span>
      </div>

      <div className="relative z-10 flex flex-1 flex-col justify-between gap-2 px-3.5 py-2 sm:px-5 sm:py-2.5">
        <div className="grid grid-cols-3 gap-1.5 text-center sm:gap-2">
          <div className="rounded-lg border border-[#141b24]/10 bg-white/85 px-1 py-1 sm:py-1.5">
            <div className="font-mono text-[6.5px] tracking-[0.1em] text-[#64748b] sm:text-[7.5px]">
              TOTAL SPENT
            </div>
            <div className="mt-0.5 truncate text-[12px] font-black text-[#141b24] tabular-nums sm:text-[14px]">
              {formatInr(vm.totalSpendInr)}
            </div>
          </div>
          <div className="rounded-lg border border-[#141b24]/10 bg-white/85 px-1 py-1 sm:py-1.5">
            <div className="font-mono text-[6.5px] tracking-[0.1em] text-[#64748b] sm:text-[7.5px]">
              COST / KM
            </div>
            <div className="mt-0.5 truncate text-[12px] font-black text-[#d1242f] tabular-nums sm:text-[14px]">
              ₹{vm.costPerKmInr.toFixed(2)}
            </div>
          </div>
          <div className="rounded-lg border border-[#141b24]/10 bg-white/85 px-1 py-1 sm:py-1.5">
            <div className="font-mono text-[6.5px] tracking-[0.1em] text-[#64748b] sm:text-[7.5px]">
              {vm.mileageEstimated ? "AVG (EST)" : "AVG MILEAGE"}
            </div>
            <div className="mt-0.5 truncate text-[12px] font-black text-[#1d4e89] tabular-nums sm:text-[14px]">
              {vm.mileageKml.toFixed(1)} KM/L
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-lg border border-[#141b24]/14 bg-white/75 font-mono text-[8px] sm:text-[9px]">
          <div className="grid grid-cols-4 border-b border-[#141b24]/12 bg-[#e8f1f8] px-2 py-1 font-bold text-[#1d4e89]">
            <span>CLASS</span>
            <span className="col-span-2">ENDORSED ({vm.year})</span>
            <span className="text-right">STATUS</span>
          </div>
          <div className="grid grid-cols-4 items-center border-b border-[#141b24]/8 px-2 py-1">
            <span className="font-bold text-[#141b24]">FUEL</span>
            <span className="col-span-2 truncate text-[#475569] tabular-nums">
              {formatNumberIn(vm.litresEstimated)} L (
              {vm.fuelEstimated ? "~" : ""}
              {formatInr(vm.fuelSpendInr)})
            </span>
            <span className="text-right font-bold text-[#166534]">
              {vm.fuelEstimated ? "EST." : "VIP"}
            </span>
          </div>
          <div className="grid grid-cols-4 items-center border-b border-[#141b24]/8 px-2 py-1">
            <span className="font-bold text-[#141b24]">WRCH</span>
            <span className="col-span-2 truncate text-[#475569] tabular-nums">
              Mods &amp; Service ({formatInr(vm.otherSpendInr)})
            </span>
            <span className="text-right font-bold text-[#1d4e89]">
              {vm.fuelEstimated ? "EST." : "LOGGED"}
            </span>
          </div>
          <div className="grid grid-cols-4 items-center px-2 py-1">
            <span className="font-bold text-[#141b24]">CHLN</span>
            <span className="col-span-2 truncate text-[#475569]">
              {vm.challanNote}
            </span>
            <span
              className={cn(
                "text-right font-bold",
                vm.challanIsClean ? "text-[#166534]" : "text-[#b45309]",
              )}
            >
              {vm.challanStatus}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 text-[8.5px] text-[#52606d]">
          <span className="truncate italic text-[#334155] sm:text-[9.5px]">
            {vm.footerFact}
          </span>
          <span className="shrink-0 font-mono font-bold text-[#141b24]">
            tripmeter.app
          </span>
        </div>
      </div>
    </div>
  );
}

export function SmartRcFlipCard({
  vm,
  flipped,
  onToggleFlip,
}: {
  vm: SmartRcViewModel;
  flipped: boolean;
  onToggleFlip: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggleFlip}
      aria-pressed={flipped}
      aria-label={
        flipped
          ? "Showing back of 2026 Rider Card. Tap to show front."
          : "Showing front of 2026 Rider Card. Tap to show back."
      }
      className="pvc-flip-scene block w-full max-w-[440px] cursor-pointer rounded-[18px] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4e89] focus-visible:ring-offset-2"
    >
      <div className={cn("pvc-flip-inner", flipped && "is-flipped")}>
        <div className="pvc-flip-face pvc-flip-front">
          <SmartRcCardFront vm={vm} />
        </div>
        <div className="pvc-flip-face pvc-flip-back">
          <SmartRcCardBack vm={vm} />
        </div>
      </div>
    </button>
  );
}
