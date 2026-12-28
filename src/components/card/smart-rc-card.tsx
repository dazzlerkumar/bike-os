"use client";

import {
  Award,
  BadgeCheck,
  Bike,
  Compass,
  Fuel,
  Route,
  ShieldCheck,
} from "lucide-react";
import {
  formatNumberIn,
  SMART_RC_SITE_HOST,
  type SmartRcBadge,
  type SmartRcBadgeTone,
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

const BADGE_TONE_CLASSES: Record<
  SmartRcBadgeTone,
  { ring: string; inner: string; icon: string; label: string }
> = {
  navy: {
    ring: "border-[#1b3f5e]/35 bg-[#1b3f5e]/6",
    inner: "border-[#1b3f5e]/22",
    icon: "text-[#1b3f5e]",
    label: "text-[#1b3f5e]",
  },
  green: {
    ring: "border-[#166534]/35 bg-[#166534]/7",
    inner: "border-[#166534]/22",
    icon: "text-[#166534]",
    label: "text-[#14532d]",
  },
  amber: {
    ring: "border-[#9a5b08]/35 bg-[#b45309]/7",
    inner: "border-[#9a5b08]/22",
    icon: "text-[#9a5b08]",
    label: "text-[#78350f]",
  },
  red: {
    ring: "border-[#b8202a]/35 bg-[#d1242f]/7",
    inner: "border-[#b8202a]/22",
    icon: "text-[#b8202a]",
    label: "text-[#991b1b]",
  },
  brass: {
    ring: "border-[#8a6518]/40 bg-[#c9a24e]/12",
    inner: "border-[#8a6518]/28",
    icon: "text-[#7a5610]",
    label: "text-[#6b490c]",
  },
  slate: {
    ring: "border-[#355b7d]/35 bg-[#355b7d]/7",
    inner: "border-[#355b7d]/20",
    icon: "text-[#355b7d]",
    label: "text-[#26425c]",
  },
};

function BadgeIcon({ badge }: { badge: SmartRcBadge }) {
  const iconClass = cn(
    "size-4.5 stroke-[2] sm:size-5",
    BADGE_TONE_CLASSES[badge.tone].icon,
  );
  switch (badge.icon) {
    case "route":
      return <Route className={iconClass} />;
    case "shield":
      return <ShieldCheck className={iconClass} />;
    case "check":
      return <BadgeCheck className={iconClass} />;
    case "compass":
      return <Compass className={iconClass} />;
    case "fuel":
      return <Fuel className={iconClass} />;
    default:
      return <Award className={iconClass} />;
  }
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

      <div className="relative z-10 flex items-center justify-between gap-3 bg-[#141b24] px-3.5 py-2 text-white sm:px-5 sm:py-2.5">
        <div className="truncate text-[9px] font-medium leading-tight text-white/92 sm:text-[10px]">
          &ldquo;{vm.stripeNote}&rdquo;
        </div>
        <span className="shrink-0 font-mono text-[7px] font-semibold tracking-[0.18em] text-[#9ec1dc] uppercase sm:text-[8px]">
          &apos;{String(vm.year).slice(-2)}
        </span>
      </div>

      <div className="relative z-10 flex flex-1 flex-col justify-between px-3.5 pt-2.5 pb-2 sm:px-5 sm:pt-3 sm:pb-2.5">
        <div className="my-auto grid grid-cols-3 gap-x-2 gap-y-3 sm:gap-x-3 sm:gap-y-4">
          {vm.badges.map((badge) => {
            const tone = BADGE_TONE_CLASSES[badge.tone];
            return (
              <div
                key={badge.id}
                className="flex min-w-0 flex-col items-center text-center"
              >
                <div
                  className={cn(
                    "flex size-10 items-center justify-center rounded-full border sm:size-12",
                    tone.ring,
                  )}
                >
                  <div
                    className={cn(
                      "flex size-8 items-center justify-center rounded-full border border-dashed sm:size-9.5",
                      tone.inner,
                    )}
                  >
                    <BadgeIcon badge={badge} />
                  </div>
                </div>
                <span
                  className={cn(
                    "mt-1.5 max-w-full truncate font-mono text-[8.5px] font-bold uppercase leading-none tracking-[0.05em] sm:text-[10.5px]",
                    tone.label,
                  )}
                >
                  {badge.label}
                </span>
                <span className="mt-1 max-w-full truncate font-mono text-[7.5px] font-semibold leading-none tracking-[0.04em] text-[#355b7d] tabular-nums sm:text-[9px]">
                  {badge.sublabel}
                </span>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-[#1b3f5e]/15 pt-1.5 text-[7.5px] text-[#355b7d] sm:pt-2 sm:text-[8.5px]">
          <span className="truncate italic text-[#263847]">
            {vm.footerFact}
          </span>
          <span className="shrink-0 font-mono font-bold text-[#1b3f5e]">
            {SMART_RC_SITE_HOST}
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
