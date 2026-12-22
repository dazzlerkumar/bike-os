"use client";

import {
  Bike as BikeIcon,
  Check,
  ChevronDown,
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
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Bike, UserProfile } from "@/lib/os/types";

const NAV_ITEMS = [
  { href: "/garage", label: "Garage", icon: Gauge },
  { href: "/garage/fuel", label: "Fuel", icon: Fuel },
  { href: "/account", label: "Account", icon: User },
] as const;

let lastNavIndex: number | null = null;

function getActiveNavIndex(pathname: string): number | null {
  if (pathname === "/garage" || pathname.startsWith("/garage/bikes")) {
    return 0;
  }
  if (pathname.startsWith("/garage/fuel")) {
    return 1;
  }
  if (pathname.startsWith("/account")) {
    return 2;
  }
  return null;
}

interface CockpitShellProps {
  profile: UserProfile | null;
  bikes: Bike[];
  activeBike: Bike | null;
  onSelectBike?: (bikeId: string) => void;
  children: React.ReactNode;
}

export function CockpitShell({
  profile,
  bikes,
  activeBike,
  onSelectBike,
  children,
}: CockpitShellProps) {
  const pathname = usePathname();
  const activeNavIndex = getActiveNavIndex(pathname);
  const pillRef = useRef<HTMLSpanElement>(null);
  const iconRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const prevNavRef = useRef<number | null | undefined>(undefined);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [online, setOnline] = useState(true);

  useLayoutEffect(() => {
    const pill = pillRef.current;
    if (!pill || prevNavRef.current === activeNavIndex) return;

    const prev =
      prevNavRef.current === undefined ? lastNavIndex : prevNavRef.current;
    prevNavRef.current = activeNavIndex;

    if (activeNavIndex === null) {
      pill.style.opacity = "0";
      pill.style.transform = `translateX(${(prev ?? 0) * 100}%) scale(0.92)`;
      lastNavIndex = null;
      return;
    }

    pill.style.transition = "none";
    pill.style.opacity = "1";

    if (prev !== null && prev !== activeNavIndex) {
      pill.style.transform = `translateX(${prev * 100}%) scale(1)`;
      void pill.offsetWidth;
      pill.style.transition = "";
      pill.style.transform = `translateX(${activeNavIndex * 100}%) scale(1)`;

      const activeIcon = iconRefs.current[activeNavIndex];
      if (activeIcon) {
        activeIcon.classList.remove("nav-icon-pop");
        void activeIcon.offsetWidth;
        activeIcon.classList.add("nav-icon-pop");
      }
    } else {
      pill.style.transform = `translateX(${activeNavIndex * 100}%) scale(1)`;
      void pill.offsetWidth;
      pill.style.transition = "";
    }

    lastNavIndex = activeNavIndex;
  }, [activeNavIndex]);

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
    <div className="flex min-h-dvh flex-col bg-background text-foreground pb-[calc(6.5rem+env(safe-area-inset-bottom,0px))]">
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
        className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-4 pb-[calc(env(safe-area-inset-bottom,0px)+0.75rem)]"
      >
        <div className="pointer-events-auto w-full max-w-sm rounded-full border border-border/75 bg-card/85 p-1.5 shadow-[0_12px_32px_-8px_rgba(0,0,0,0.22),0_2px_8px_-2px_rgba(0,0,0,0.08)] backdrop-blur-xl ring-1 ring-black/5 dark:ring-white/10">
          <div className="relative grid grid-cols-3 items-center">
            <span
              ref={pillRef}
              aria-hidden="true"
              className="nav-pill pointer-events-none absolute inset-y-0 left-0 w-1/3 rounded-full bg-accent shadow-md shadow-accent/40"
              style={{
                transform: `translateX(${(activeNavIndex ?? 0) * 100}%) scale(${activeNavIndex === null ? 0.92 : 1})`,
                opacity: activeNavIndex === null ? 0 : 1,
              }}
            />

            {NAV_ITEMS.map((item, index) => {
              const Icon = item.icon;
              const isActive = activeNavIndex === index;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`group relative z-10 flex min-h-12 flex-col items-center justify-center rounded-full px-3 py-1.5 text-[11px] tracking-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card ${
                    isActive
                      ? "font-bold text-accent-foreground transition-colors duration-200 delay-75 ease-out motion-reduce:transition-none"
                      : "font-medium text-muted-foreground hover:text-foreground transition-colors duration-150 ease-out motion-reduce:transition-none"
                  }`}
                >
                  <span className="flex flex-col items-center justify-center gap-0.5 transition-transform duration-100 ease-out group-active:scale-95 motion-reduce:transition-none">
                    <span
                      ref={(el) => {
                        iconRefs.current[index] = el;
                      }}
                      className="inline-flex"
                    >
                      <Icon
                        className="size-4"
                        strokeWidth={isActive ? 2.4 : 1.9}
                      />
                    </span>
                    <span>{item.label}</span>
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </nav>
    </div>
  );
}
