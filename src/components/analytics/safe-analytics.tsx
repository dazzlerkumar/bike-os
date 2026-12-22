"use client";

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";

function filterEmergencyRoutes(event: BeforeSendEvent): BeforeSendEvent | null {
  try {
    const pathname = new URL(event.url, window.location.origin).pathname;
    if (pathname === "/e" || pathname.startsWith("/e/")) {
      return null;
    }
  } catch {
    if (event.url.includes("/e/")) {
      return null;
    }
  }
  return event;
}

export function SafeAnalytics() {
  return <Analytics beforeSend={filterEmergencyRoutes} />;
}
