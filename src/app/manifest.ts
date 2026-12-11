import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "tripmeter — Motorcycle OS & PDI",
    short_name: "tripmeter",
    description:
      "Offline-ready motorcycle garage, fuel mileage tracker, and showroom PDI checklist.",
    start_url: "/garage",
    display: "standalone",
    background_color: "#f1f3f4",
    theme_color: "#f1f3f4",
    orientation: "portrait",
    icons: [
      {
        src: "/tripmeter-primary-1024.png",
        sizes: "1024x1024",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/tripmeter-primary.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
    shortcuts: [
      {
        name: "Log Fuel Fill-up",
        short_name: "Add Fuel",
        description: "Open quick fuel fill-up form",
        url: "/garage/fuel?action=add",
      },
      {
        name: "PDI Checklist",
        short_name: "PDI",
        description: "Open showroom pre-delivery inspection",
        url: "/pdi",
      },
    ],
  };
}
