"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  mapInspectionToBikeDraft,
  type PdiBikeDraft,
} from "@/lib/os/pdi-bridge";
import {
  saveBike,
  savePdiSnapshot,
  seedDefaultServiceItems,
  updateUserProfile,
} from "@/lib/os/storage";
import { getInspection } from "@/lib/pdi-storage";
import { BikeForm } from "./bike-form";
import { CockpitShell } from "./cockpit-shell";
import { useGarageData } from "./use-garage-data";

export function NewBikeClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const fromPdiId = searchParams.get("fromPdi");
  const { profile, allBikes, activeBike, selectActiveBike, triggerSync } =
    useGarageData();

  const [pdiDraft, setPdiDraft] = useState<PdiBikeDraft | null>(null);
  const [loadingPdi, setLoadingPdi] = useState(Boolean(fromPdiId));

  useEffect(() => {
    if (!fromPdiId) {
      setLoadingPdi(false);
      return;
    }
    getInspection(fromPdiId)
      .then((record) => {
        if (record) {
          setPdiDraft(mapInspectionToBikeDraft(record));
        }
      })
      .finally(() => setLoadingPdi(false));
  }, [fromPdiId]);

  return (
    <CockpitShell
      profile={profile}
      bikes={allBikes}
      activeBike={activeBike}
      onSelectBike={selectActiveBike}
    >
      <div className="flex items-center justify-between">
        <Link
          href="/garage"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          <span>Back to Garage</span>
        </Link>
      </div>

      <div>
        <h1 className="text-2xl font-black tracking-tight text-foreground">
          {pdiDraft ? "Import from PDI" : "Add Motorcycle"}
        </h1>
        <p className="text-xs text-muted-foreground mt-0.5">
          Store specs, registration IDs, and starting odometer locally.
        </p>
      </div>

      {loadingPdi ? (
        <div className="h-64 rounded-2xl border border-border bg-card animate-pulse" />
      ) : (
        <BikeForm
          pdiDraft={pdiDraft}
          submitLabel={pdiDraft ? "Create Bike & Import PDI" : "Add to Garage"}
          onSubmit={async (data) => {
            const bike = await saveBike({
              ...data,
              status: "active",
            });
            await updateUserProfile({ activeBikeId: bike.id });

            if (pdiDraft) {
              await savePdiSnapshot({
                bikeId: bike.id,
                originalPdiId: pdiDraft.sourcePdiId,
                baselineReadings: pdiDraft.baselineReadings,
                flaggedIssues: pdiDraft.flaggedIssues,
                completedAt: pdiDraft.completedAt,
              });
            }

            await seedDefaultServiceItems(
              bike,
              pdiDraft?.baselineReadings.firstFreeServiceNote,
            );

            void triggerSync();
            router.push("/garage");
          }}
        />
      )}
    </CockpitShell>
  );
}
