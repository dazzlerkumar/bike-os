import type { BikeSpecs } from "./types";

export interface BikeTemplatePreset {
  id: string;
  label: string;
  make: string;
  model: string;
  variant?: string;
  specs: BikeSpecs;
}

export const BIKE_TEMPLATE_PRESETS: BikeTemplatePreset[] = [
  {
    id: "re-hunter-350",
    label: "RE Hunter 350",
    make: "Royal Enfield",
    model: "Hunter 350",
    variant: "Dapper / Rebel",
    specs: {
      tankCapacityL: 13,
      reserveCapacityL: 3,
      recommendedOctane: "91 RON (E20)",
      frontTyrePsi: 29,
      rearTyrePsi: 32,
      rearTyrePillionPsi: 36,
      engineOilGrade: "15W-50 Semi-Synthetic",
      engineOilCapacityMl: 1700,
      driveType: "chain",
      brakes: "abs",
      cooling: "air",
      fuelSystem: "fuel_injection",
      tyres: "tubeless",
    },
  },
  {
    id: "re-himalayan-450",
    label: "RE Himalayan 450",
    make: "Royal Enfield",
    model: "Himalayan 450",
    specs: {
      tankCapacityL: 17,
      reserveCapacityL: 3.5,
      recommendedOctane: "91 RON (E20)",
      frontTyrePsi: 32,
      rearTyrePsi: 32,
      rearTyrePillionPsi: 36,
      engineOilGrade: "10W-40 Full Synthetic",
      engineOilCapacityMl: 2100,
      driveType: "chain",
      brakes: "abs",
      cooling: "liquid",
      fuelSystem: "fuel_injection",
      tyres: "tube",
    },
  },
  {
    id: "ktm-duke-390",
    label: "KTM Duke 390",
    make: "KTM",
    model: "390 Duke",
    specs: {
      tankCapacityL: 15,
      reserveCapacityL: 2.5,
      recommendedOctane: "95 RON",
      frontTyrePsi: 29,
      rearTyrePsi: 29,
      rearTyrePillionPsi: 32,
      engineOilGrade: "15W-50 Full Synthetic",
      engineOilCapacityMl: 1700,
      driveType: "chain",
      brakes: "abs",
      cooling: "liquid",
      fuelSystem: "fuel_injection",
      tyres: "tubeless",
    },
  },
  {
    id: "honda-activa-6g",
    label: "Honda Activa 6G",
    make: "Honda",
    model: "Activa 6G",
    specs: {
      tankCapacityL: 5.3,
      reserveCapacityL: 1,
      recommendedOctane: "91 RON (E20)",
      frontTyrePsi: 22,
      rearTyrePsi: 29,
      rearTyrePillionPsi: 36,
      engineOilGrade: "10W-30 MB",
      engineOilCapacityMl: 700,
      driveType: "belt",
      brakes: "cbs",
      cooling: "air",
      fuelSystem: "fuel_injection",
      tyres: "tubeless",
    },
  },
  {
    id: "yamaha-r15-v4",
    label: "Yamaha R15 V4",
    make: "Yamaha",
    model: "YZF-R15 V4",
    specs: {
      tankCapacityL: 11,
      reserveCapacityL: 2,
      recommendedOctane: "91 RON",
      frontTyrePsi: 29,
      rearTyrePsi: 33,
      rearTyrePillionPsi: 36,
      engineOilGrade: "10W-40 Full Synthetic",
      engineOilCapacityMl: 1000,
      driveType: "chain",
      brakes: "abs",
      cooling: "liquid",
      fuelSystem: "fuel_injection",
      tyres: "tubeless",
    },
  },
];
