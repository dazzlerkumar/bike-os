import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { EmergencyCardView } from "@/components/os/emergency-card-view";
import { hasAnyVisibleEmergencyField } from "@/lib/os/emergency";
import { fetchPublicEmergencyCard } from "@/lib/os/emergency-public-repo";

export const metadata: Metadata = {
  title: "Emergency Card • tripmeter",
  description: "Rider emergency contact and medical alert card.",
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

async function PublicEmergencyLoader({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  await connection();
  const { token } = await params;
  const card = await fetchPublicEmergencyCard(token);
  if (!card || !hasAnyVisibleEmergencyField(card)) {
    notFound();
  }
  return <EmergencyCardView card={card} />;
}

export default function EmergencyPublicPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-start gap-4 px-4 py-6">
      <Suspense
        fallback={
          <div className="flex flex-col gap-3">
            <div className="h-24 rounded-2xl border border-border bg-card animate-pulse" />
            <div className="h-32 rounded-2xl border border-border bg-card animate-pulse" />
          </div>
        }
      >
        <PublicEmergencyLoader params={params} />
      </Suspense>
    </main>
  );
}
