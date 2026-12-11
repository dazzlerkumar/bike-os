import type { Metadata } from "next";
import { Suspense } from "react";
import { NewBikeClient } from "@/components/os/new-bike-client";

export const metadata: Metadata = {
  title: "Add Motorcycle • tripmeter",
};

export default function NewBikePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-xl px-4 py-8">
          <div className="h-64 rounded-2xl border border-border bg-card animate-pulse" />
        </div>
      }
    >
      <NewBikeClient />
    </Suspense>
  );
}
