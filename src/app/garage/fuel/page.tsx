import type { Metadata } from "next";
import { Suspense } from "react";
import { FuelLogbookClient } from "@/components/os/fuel-logbook-client";

export const metadata: Metadata = {
  title: "Fuel Logbook • tripmeter",
  description:
    "Log fuel fill-ups in seconds and track real tank-to-tank mileage.",
};

export default function FuelPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-xl px-4 py-8">
          <div className="h-44 rounded-2xl border border-border bg-card animate-pulse" />
        </div>
      }
    >
      <FuelLogbookClient />
    </Suspense>
  );
}
