export type DistanceUnit = "km" | "mi";
export type VolumeUnit = "L" | "gal";
export type AccountMode = "guest" | "synced";
export type BikeStatus = "active" | "sold" | "archived";
export type DriveType = "chain" | "belt" | "shaft";
export type BrakeType = "abs" | "cbs" | "neither";
export type CoolingType = "air" | "oil" | "liquid";
export type FuelSystemType = "fuel_injection" | "carburettor";
export type TyreType = "tubeless" | "tube";
export type FuelGrade = "regular" | "premium" | "e20";

export type ExpenseCategory =
  | "fuel"
  | "service"
  | "accessories"
  | "insurance"
  | "challan"
  | "parking"
  | "wash"
  | "puncture"
  | "toll"
  | "other";

export type ExpenseSource = "manual" | "fuel" | "service" | "wishlist";

export type DocumentType =
  | "insurance"
  | "puc"
  | "rc"
  | "dl"
  | "warranty"
  | "other";

export type WishlistPriority = "high" | "medium" | "low";
export type WishlistStatus = "wishlist" | "ordered" | "bought" | "installed";

export interface UserProfile {
  id: string;
  displayName: string;
  email?: string;
  currency: string;
  distanceUnit: DistanceUnit;
  volumeUnit: VolumeUnit;
  activeBikeId?: string;
  accountMode: AccountMode;
  lastSyncedAt?: number;
  createdAt: number;
  updatedAt: number;
}

export interface BikeIdentityIds {
  registrationNumber?: string;
  chassisVin?: string;
  engineNumber?: string;
  insurerName?: string;
  policyNumber?: string;
  insuranceExpiry?: string;
  pucExpiry?: string;
  warrantyEndDate?: string;
  warrantyEndKm?: number;
}

export interface BikeSpecs {
  tankCapacityL?: number;
  reserveCapacityL?: number;
  recommendedOctane?: string;
  frontTyrePsi?: number;
  rearTyrePsi?: number;
  rearTyrePillionPsi?: number;
  engineOilGrade?: string;
  engineOilCapacityMl?: number;
  driveType?: DriveType;
  brakes?: BrakeType;
  cooling?: CoolingType;
  fuelSystem?: FuelSystemType;
  tyres?: TyreType;
}

export interface Bike {
  id: string;
  userId: string;
  nickname: string;
  make: string;
  model: string;
  variant?: string;
  modelYear?: number;
  color?: string;
  purchaseDate?: string;
  purchasePrice?: number;
  dealerName?: string;
  startOdometerKm: number;
  status: BikeStatus;
  photoDataUrl?: string;
  identityIds: BikeIdentityIds;
  specs: BikeSpecs;
  sourcePdiId?: string;
  createdAt: number;
  updatedAt: number;
  deletedAt?: number | null;
}

export interface FuelLog {
  id: string;
  bikeId: string;
  userId: string;
  loggedAt: number;
  odometerKm: number;
  litres: number;
  pricePerLitre: number;
  totalCost: number;
  isFullTank: boolean;
  missedPreviousFill: boolean;
  fuelGrade: FuelGrade;
  stationName?: string;
  notes?: string;
  createdAt: number;
  updatedAt: number;
  deletedAt?: number | null;
}

export interface PdiIssueSnapshot {
  itemId: string;
  label: string;
  note?: string;
  severity?: string;
}

export interface PdiSnapshot {
  id: string;
  bikeId: string;
  userId: string;
  originalPdiId: string;
  baselineReadings: {
    chassisVin?: string;
    engineNumber?: string;
    odometerKm?: number;
    frontTyrePsi?: number;
    rearTyrePsi?: number;
    oilLevelNote?: string;
    firstFreeServiceNote?: string;
  };
  flaggedIssues: PdiIssueSnapshot[];
  completedAt: number;
  updatedAt: number;
}

export interface ServiceItem {
  id: string;
  bikeId: string;
  userId: string;
  name: string;
  intervalKm?: number;
  intervalDays?: number;
  lastDoneOdometerKm?: number;
  lastDoneDate?: string;
  createdAt: number;
  updatedAt: number;
  deletedAt?: number | null;
}

export interface ServiceVisit {
  id: string;
  bikeId: string;
  userId: string;
  visitDate: string;
  odometerKm: number;
  workshopName?: string;
  totalCost: number;
  notes?: string;
  itemsDone: string[];
  billPhotoDataUrl?: string;
  createdAt: number;
  updatedAt: number;
  deletedAt?: number | null;
}

export interface Expense {
  id: string;
  bikeId: string;
  userId: string;
  spentAt: number;
  odometerKm?: number;
  category: ExpenseCategory;
  amount: number;
  note?: string;
  receiptPhotoDataUrl?: string;
  source: ExpenseSource;
  sourceId?: string;
  createdAt: number;
  updatedAt: number;
  deletedAt?: number | null;
}

export interface DocumentRecord {
  id: string;
  bikeId: string;
  userId: string;
  docType: DocumentType;
  title: string;
  docNumber?: string;
  expiryDate?: string;
  attachmentDataUrl?: string;
  notes?: string;
  createdAt: number;
  updatedAt: number;
  deletedAt?: number | null;
}

export interface WishlistItem {
  id: string;
  bikeId: string;
  userId: string;
  name: string;
  estimatedPrice?: number;
  actualPrice?: number;
  link?: string;
  priority: WishlistPriority;
  status: WishlistStatus;
  notes?: string;
  createdAt: number;
  updatedAt: number;
  deletedAt?: number | null;
}

export type SyncEntityType =
  | "profile"
  | "bike"
  | "fuel_log"
  | "pdi_snapshot"
  | "service_item"
  | "service_visit"
  | "expense"
  | "document"
  | "wishlist_item";

export type SyncOperation = "upsert" | "delete";

export interface SyncOutboxItem {
  id: string;
  entityType: SyncEntityType;
  entityId: string;
  operation: SyncOperation;
  payload: unknown;
  createdAt: number;
  retryCount: number;
  lastError?: string;
}

export interface MileageSegment {
  logId: string;
  loggedAt: number;
  odometerKm: number;
  distanceKm: number;
  litresUsed: number;
  kml: number;
}

export interface MonthlySpendPoint {
  monthKey: string;
  label: string;
  totalCost: number;
  litres: number;
}

export interface BikeStats {
  currentOdometerKm: number;
  distanceTrackedKm: number;
  fillCount: number;
  fullFillCount: number;
  lastMileageKml: number | null;
  rolling5MileageKml: number | null;
  lifetimeMileageKml: number | null;
  bestKml: number | null;
  worstKml: number | null;
  mileageDeltaPercent: number | null;
  mileageSegments: MileageSegment[];
  totalFuelSpend: number;
  thisMonthFuelSpend: number;
  lastMonthFuelSpend: number;
  totalLitres: number;
  avgPricePerLitre: number | null;
  fuelCostPerKm: number | null;
  ownershipCostPerKm: number | null;
  estimatedRangeKm: number | null;
  avgDailyKm: number | null;
  projectedAnnualKm: number | null;
  monthlySpend: MonthlySpendPoint[];
}

export type ServiceUrgency = "ok" | "due_soon" | "overdue";

export interface ServiceItemStatus {
  item: ServiceItem;
  remainingKm: number | null;
  remainingDays: number | null;
  status: ServiceUrgency;
}

export type DocumentUrgency =
  | "valid"
  | "expiring_soon"
  | "expired"
  | "no_expiry";

export interface DocumentStatus {
  doc: DocumentRecord;
  daysLeft: number | null;
  status: DocumentUrgency;
}

export interface ExpenseSummary {
  totalSpend: number;
  thisMonthSpend: number;
  thisYearSpend: number;
  runningCostPerKm: number | null;
  ownershipCostPerKm: number | null;
  byCategory: Record<ExpenseCategory, number>;
}

export interface GarageExportBundle {
  version: 1 | 2;
  exportedAt: number;
  profile: UserProfile;
  bikes: Bike[];
  fuelLogs: FuelLog[];
  pdiSnapshots: PdiSnapshot[];
  serviceItems?: ServiceItem[];
  serviceVisits?: ServiceVisit[];
  expenses?: Expense[];
  documents?: DocumentRecord[];
  wishlistItems?: WishlistItem[];
}
