import type { Metadata } from "next";
import { Suspense } from "react";
import { BikeDetailClient } from "@/components/os/bike-detail-client";

export const metadata: Metadata = {
  title: "Motorcycle Specs & Metadata • tripmeter",
};

async function BikeDetailLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <BikeDetailClient bikeId={id} />;
}

export default function BikeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-xl px-4 py-8">
          <div className="h-64 rounded-2xl border border-border bg-card animate-pulse" />
        </div>
      }
    >
      <BikeDetailLoader params={params} />
    </Suspense>
  );
}
