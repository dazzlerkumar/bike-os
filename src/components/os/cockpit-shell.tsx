"use client";

import {
  Bike as BikeIcon,
  Check,
  ChevronDown,
  ClipboardCheck,
  Fuel,
  Gauge,
  Plus,
  User,
  Wifi,
  WifiOff,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { Bike, UserProfile } from "@/lib/os/types";

interface CockpitShellProps {
  profile: UserProfile | null;
  bikes: Bike[];
  activeBike: Bike | null;
  onSelectBike?: (bikeId: string) => void;
  onQuickAddFuel?: () => void;
  children: React.ReactNode;
}

export function CockpitShell({
  profile,
  bikes,
  activeBike,
  onSelectBike,
  onQuickAddFuel,
  children,
}: CockpitShellProps) {
  const pathname = usePathname();
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [online, setOnline] = useState(true);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setOnline(navigator.onLine);
    const goOnline = () => setOnline(true);
    const goOffline = () => setOnline(false);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground pb-24">
      <header className="sticky top-0 z-30 border-b border-border/80 bg-card/90 backdrop-blur-md pt-[env(safe-area-inset-top,0px)]">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-2 px-4 py-2.5">
          <Link
            href="/"
            className="flex items-center gap-2 font-bold tracking-tight text-foreground shrink-0"
          >
            <Image
              src="/tripmeter-primary.svg"
              alt="tripmeter"
              width={24}
              height={24}
              className="size-6 rounded-md"
            />
            <span className="text-sm font-black hidden sm:inline">
              tripmeter
            </span>
          </Link>

          {activeBike ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setSwitcherOpen(!switcherOpen)}
                className="flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-bold text-foreground hover:bg-muted transition-colors max-w-48 sm:max-w-64"
              >
                <BikeIcon className="size-3.5 text-racing-red shrink-0" />
                <span className="truncate">
                  {activeBike.nickname ||
                    `${activeBike.make} ${activeBike.model}`}
                </span>
                <ChevronDown className="size-3.5 text-muted-foreground shrink-0" />
              </button>

              {switcherOpen && (
                <div className="absolute left-1/2 -translate-x-1/2 top-11 z-40 w-60 rounded-xl border border-border bg-popover p-1.5 shadow-lg text-xs max-h-80 overflow-y-auto">
                  <div className="px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    Your Garage (
                    {bikes.filter((b) => b.status === "active").length})
                  </div>
                  {bikes
                    .filter((b) => b.status === "active")
                    .map((bike) => {
                      const isSelected = bike.id === activeBike.id;
                      return (
                        <button
                          key={bike.id}
                          type="button"
                          onClick={() => {
                            setSwitcherOpen(false);
                            onSelectBike?.(bike.id);
                          }}
                          className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left hover:bg-muted"
                        >
                          <div className="min-w-0">
                            <span className="block font-bold text-foreground truncate">
                              {bike.nickname || bike.model}
                            </span>
                            <span className="block text-[10px] text-muted-foreground truncate">
                              {bike.make} {bike.model}
                            </span>
                          </div>
                          {isSelected && (
                            <Check className="size-3.5 text-glacier-blue shrink-0" />
                          )}
                        </button>
                      );
                    })}

                  {bikes.some((b) => b.status !== "active") && (
                    <>
                      <div className="px-2.5 pt-2 pb-1 font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground border-t border-border mt-1">
                        Sold / Archived
                      </div>
                      {bikes
                        .filter((b) => b.status !== "active")
                        .map((bike) => {
                          const isSelected = bike.id === activeBike.id;
                          return (
                            <button
                              key={bike.id}
                              type="button"
                              onClick={() => {
                                setSwitcherOpen(false);
                                onSelectBike?.(bike.id);
                              }}
                              className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left opacity-75 hover:opacity-100 hover:bg-muted"
                            >
                              <div className="min-w-0">
                                <span className="block font-semibold text-foreground truncate">
                                  {bike.nickname || bike.model}
                                </span>
                                <span className="block text-[10px] uppercase font-mono text-muted-foreground">
                                  {bike.status}
                                </span>
                              </div>
                              {isSelected && (
                                <Check className="size-3.5 text-glacier-blue shrink-0" />
                              )}
                            </button>
                          );
                        })}
                    </>
                  )}
                  <div className="my-1 border-t border-border" />
                  <Link
                    href="/garage/bikes/new"
                    onClick={() => setSwitcherOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-2.5 py-2 font-semibold text-sky-950 dark:text-sky-200 hover:bg-muted"
                  >
                    <Plus className="size-3.5" />
                    <span>Add Motorcycle</span>
                  </Link>
                </div>
              )}
            </div>
          ) : (
            <span className="text-xs font-mono text-muted-foreground">
              Garage OS
            </span>
          )}

          <div className="flex items-center gap-1.5 shrink-0">
            <span
              className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2 py-0.5 font-mono text-[10px] font-medium text-muted-foreground"
              title={
                online
                  ? profile?.accountMode === "synced"
                    ? "Synced"
                    : "Local storage active"
                  : "Offline mode"
              }
            >
              {online ? (
                <Wifi className="size-3 text-glacier-blue" />
              ) : (
                <WifiOff className="size-3 text-amber-500" />
              )}
              <span>
                {!online
                  ? "Offline"
                  : profile?.accountMode === "synced"
                    ? "Synced"
                    : "Local"}
              </span>
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-4 px-4 pt-4">
        {children}
      </main>

      <nav
        aria-label="Cockpit navigation"
        className="fixed bottom-0 left-0 right-0 z-30 border-t border-border bg-card/95 backdrop-blur-lg pb-[env(safe-area-inset-bottom,0px)] shadow-lg"
      >
        <div className="mx-auto grid max-w-xl grid-cols-5 items-center px-2 py-1.5">
          <Link
            href="/garage"
            className={`flex flex-col items-center justify-center gap-0.5 py-1.5 text-[10px] font-medium transition-colors ${
              pathname === "/garage" || pathname.startsWith("/garage/bikes")
                ? "text-foreground font-bold"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Gauge className="size-4" />
            <span>Garage</span>
          </Link>

          <Link
            href="/garage/fuel"
            className={`flex flex-col items-center justify-center gap-0.5 py-1.5 text-[10px] font-medium transition-colors ${
              pathname.startsWith("/garage/fuel")
                ? "text-foreground font-bold"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Fuel className="size-4" />
            <span>Fuel</span>
          </Link>

          <div className="flex items-center justify-center">
            {onQuickAddFuel && activeBike ? (
              <button
                type="button"
                onClick={onQuickAddFuel}
                className="flex h-10 items-center justify-center gap-1 rounded-full bg-racing-red px-3.5 text-xs font-bold text-white shadow-md shadow-racing-red/25 hover:bg-racing-red/90 active:scale-95 transition-all"
              >
                <Plus className="size-4" />
                <span>Fuel</span>
              </button>
            ) : (
              <Link
                href="/garage/bikes/new"
                className="flex h-10 items-center justify-center gap-1 rounded-full bg-racing-red px-3.5 text-xs font-bold text-white shadow-md shadow-racing-red/25 hover:bg-racing-red/90"
              >
                <Plus className="size-4" />
                <span>Bike</span>
              </Link>
            )}
          </div>

          <Link
            href="/pdi"
            className={`flex flex-col items-center justify-center gap-0.5 py-1.5 text-[10px] font-medium transition-colors ${
              pathname.startsWith("/pdi")
                ? "text-foreground font-bold"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <ClipboardCheck className="size-4" />
            <span>PDI</span>
          </Link>

          <Link
            href="/account"
            className={`flex flex-col items-center justify-center gap-0.5 py-1.5 text-[10px] font-medium transition-colors ${
              pathname.startsWith("/account")
                ? "text-foreground font-bold"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <User className="size-4" />
            <span>Account</span>
          </Link>
        </div>
      </nav>
    </div>
  );
}
