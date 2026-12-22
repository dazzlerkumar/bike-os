"use client";

import { usePathname } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { OdometerLoadingScreen } from "./odometer-loading-screen";

const LOADER_ROUTES = new Set(["/", "/pdi"]);
const STORAGE_KEY_PREFIX = "tripmeter_odometer_seen:";

function OdometerRouteGate() {
  const pathname = usePathname();
  const [activeRoute, setActiveRoute] = useState<string | null>(null);
  const shownRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!pathname || !LOADER_ROUTES.has(pathname)) {
      setActiveRoute(null);
      return;
    }
    if (shownRef.current.has(pathname)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      shownRef.current.add(pathname);
      return;
    }

    const storageKey = `${STORAGE_KEY_PREFIX}${pathname}`;
    try {
      if (window.sessionStorage.getItem(storageKey) === "1") {
        shownRef.current.add(pathname);
        return;
      }
      window.sessionStorage.setItem(storageKey, "1");
    } catch {
      shownRef.current.add(pathname);
      return;
    }

    shownRef.current.add(pathname);
    setActiveRoute(pathname);
  }, [pathname]);

  const handleComplete = useCallback(() => {
    setActiveRoute(null);
  }, []);

  if (
    !activeRoute ||
    activeRoute !== pathname ||
    !LOADER_ROUTES.has(activeRoute)
  ) {
    return null;
  }

  return (
    <OdometerLoadingScreen key={activeRoute} onComplete={handleComplete} />
  );
}

export function SiteOdometerLoader({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      {children}
      <Suspense fallback={null}>
        <OdometerRouteGate />
      </Suspense>
    </>
  );
}
