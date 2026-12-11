import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountClient } from "@/components/os/account-client";

export const metadata: Metadata = {
  title: "Account & Backups • tripmeter",
};

export default function AccountPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-xl px-4 py-8">
          <div className="h-44 rounded-2xl border border-border bg-card animate-pulse" />
        </div>
      }
    >
      <AccountClient />
    </Suspense>
  );
}
