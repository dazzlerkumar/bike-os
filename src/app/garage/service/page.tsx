import type { Metadata } from "next";
import { ServiceClient } from "@/components/os/service-client";

export const metadata: Metadata = {
  title: "Service Schedule & Visits • tripmeter",
};

export default function ServicePage() {
  return <ServiceClient />;
}
