import type { Metadata } from "next";
import { Suspense } from "react";
import { EmergencyManagerClient } from "@/components/os/emergency-manager-client";

export const metadata: Metadata = {
  title: "Emergency QR • tripmeter",
};

export default function EmergencyAccountPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-xl px-4 py-8">
          <div className="h-44 rounded-2xl border border-border bg-card animate-pulse" />
        </div>
      }
    >
      <EmergencyManagerClient />
    </Suspense>
  );
}
