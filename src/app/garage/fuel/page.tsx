import type { Metadata } from "next";
import { FuelLogbookClient } from "@/components/os/fuel-logbook-client";

export const metadata: Metadata = {
  title: "Fuel Logbook • tripmeter",
  description:
    "Log fuel fill-ups in seconds and track real tank-to-tank mileage.",
};

export default function FuelPage() {
  return <FuelLogbookClient />;
}
