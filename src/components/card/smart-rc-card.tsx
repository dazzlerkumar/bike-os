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

      <div className="relative z-10 flex items-start justify-between gap-2 border-b border-[#1d4e89]/18 pb-2">
        <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
          <div className="shrink-0 rounded-[5px] bg-[#1d4e89] px-1.5 py-1 text-center leading-none text-white sm:px-2">
            <div className="font-mono text-[8px] tracking-widest opacity-85">
              IND
            </div>
            <div className="mt-0.5 font-mono text-[10px] font-black sm:text-[11px]">
              {String(vm.year).slice(-2)}
            </div>
          </div>
          <div className="min-w-0">
            <div className="truncate font-mono text-[8px] font-bold tracking-[0.14em] text-[#1d4e89] sm:text-[9px]">
              REPUBLIC OF TWO-WHEELERS
            </div>
            <div className="truncate text-[11px] font-extrabold leading-tight tracking-tight text-[#141b24] sm:text-[13px]">
              Rider &amp; Machine Card · {vm.year}
            </div>
          </div>
        </div>

        <span className="shrink-0 rounded-full border border-[#bfd7ec] bg-[#e8f1f8] px-2 py-0.5 font-mono text-[8px] font-bold tracking-wider text-[#1d4e89] sm:text-[8.5px]">
          {vm.badgeText}
        </span>
      </div>

      <div className="relative z-10 my-auto flex items-center gap-3 py-1.5 sm:gap-4 sm:py-2">
        <div className="flex shrink-0 flex-col items-start gap-1.5 sm:gap-2">
          <div className="relative aspect-[4/3] w-[86px] overflow-hidden rounded-lg border-2 border-white bg-[#dce6ee] shadow-md sm:w-[112px]">
            {vm.photoDataUrl ? (
              <img
                src={vm.photoDataUrl}
                alt={vm.bikeLabel}
                className="block size-full object-cover"
              />
            ) : (
              <div className="flex size-full flex-col items-center justify-center gap-1 bg-gradient-to-br from-[#dbe7f2] to-[#c2d6e7] text-[#1d4e89]">
                <Bike className="size-6 stroke-[1.75] sm:size-7" />
                <span className="font-mono text-[8px] font-bold tracking-wider">
                  {vm.bikeCode}
                </span>
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/75 to-transparent px-1.5 py-0.5 font-mono text-[7px] font-bold tracking-wider text-white sm:text-[8px]">
              {vm.bikeCode} • {vm.displayReg}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <SmartChip />
            <div className="pvc-holo-seal flex size-5 items-center justify-center rounded-full text-[6.5px] font-black text-[#141b24]/75 sm:size-6 sm:text-[7px]">
              TM
            </div>
          </div>
        </div>

        <div className="min-w-0 flex-1 space-y-1.5 sm:space-y-2">
          <div className="flex items-baseline justify-between gap-2">
            <div className="min-w-0">
              <div className="font-mono text-[7.5px] tracking-[0.14em] text-[#64748b] uppercase sm:text-[8px]">
                Owner
              </div>
              <div className="truncate text-[13px] font-extrabold leading-tight sm:text-[15px]">
                {vm.ownerName}
              </div>
            </div>
            {vm.handle ? (
              <span className="shrink-0 truncate font-mono text-[9px] font-bold text-[#d1242f] sm:text-[10px]">
                {vm.handle}
              </span>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-x-2 gap-y-1">
            <div className="min-w-0">
              <div className="font-mono text-[7px] tracking-[0.12em] text-[#64748b] sm:text-[7.5px]">
                MACHINE
              </div>
              <div className="truncate text-[10.5px] font-bold sm:text-[12px]">
                {vm.bikeLabel}
              </div>
            </div>
            <div>
              <div className="font-mono text-[7px] tracking-[0.12em] text-[#64748b] sm:text-[7.5px]">
                SINCE
              </div>
              <div className="font-mono text-[10.5px] font-bold tabular-nums sm:text-[12px]">
                {vm.ridingSinceYear}
              </div>
            </div>
          </div>

          <div className="flex items-end justify-between rounded-lg border border-[#bfd7ec]/65 bg-[#edf4fa]/90 px-2 py-1 sm:px-2.5 sm:py-1.5">
            <div className="min-w-0">
              <div className="font-mono text-[7px] font-bold tracking-[0.14em] text-[#1d4e89] sm:text-[7.5px]">
                {vm.year} KM
              </div>
              <div className="truncate text-[17px] font-black leading-none tracking-tight text-[#141b24] tabular-nums sm:text-[22px]">
                {formatNumberIn(vm.distanceKm)}
              </div>
            </div>
            <div className="shrink-0 text-right font-mono text-[8px] leading-snug sm:text-[9px]">
              <div className="font-bold text-[#141b24]">
                ₹{vm.costPerKmInr.toFixed(1)}
                <span className="text-[#64748b]">/km</span>
              </div>
              <div>
                <span className="font-bold text-[#166534]">
                  {vm.accidentsCount} ACC
                </span>{" "}
                ·{" "}
                <span
                  className={cn(
                    "font-bold",
                    vm.challanIsClean ? "text-[#166534]" : "text-[#b45309]",
                  )}
                >
                  {vm.challansCount} CH
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="relative z-10 flex items-center justify-between gap-2 border-t border-[#141b24]/10 pt-1.5 sm:pt-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="shrink-0 rounded bg-[#d1242f] px-1.5 py-0.5 font-mono text-[7.5px] font-bold tracking-wider text-white sm:text-[8px]">
            MCWG
          </span>
          <span className="truncate text-[10px] font-extrabold text-[#141b24] sm:text-[11px]">
            {vm.archetypeTitle}
          </span>
        </div>
        <span className="shrink-0 font-mono text-[8px] font-bold text-[#64748b] sm:text-[8.5px]">
          tripmeter
        </span>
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
