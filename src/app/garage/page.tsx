import type { Metadata } from "next";
import { GarageDashboard } from "@/components/os/garage-dashboard";

export const metadata: Metadata = {
  title: "Garage Cockpit • tripmeter",
  description:
    "Track motorcycle odometer, tank-to-tank mileage, fuel spend, and registration metadata.",
};

export default function GaragePage() {
  return <GarageDashboard />;
}
