export type FacilityKey =
  | "wifi"
  | "ac"
  | "lemari"
  | "kulkas"
  | "sarapan"
  | "kolam"
  | "parkir";

export interface FacilityOption {
  key: FacilityKey;
  label: string;
}

export type DestinationCategory =
  | "Budaya"
  | "Alam"
  | "Pantai"
  | "Kuliner"
  | "Keluarga";

export interface VehicleRentalOption {
  id: string;
  label: string;
  unitLabel: string;
  pricePerUnit: number;
  capacity: number;
  description: string;
}

export interface DestinationItem {
  id: string;
  cityId: string;
  name: string;
  shortName: string;
  category: DestinationCategory;
  ticketPricePerPax: number;
  recommendedDurationHours: number;
  description: string;
  imageUrl: string;
  mapX: number; // Fallback 0-100 SVG coordinate
  mapY: number; // Fallback 0-100 SVG coordinate
  lat: number;
  lng: number;
  optionalRental?: VehicleRentalOption;
}

export type TransportType = "antar_jemput" | "taxi" | "sewa_mobil" | "shuttle";

export interface TransportItem {
  id: string;
  cityId: string;
  name: string;
  type: TransportType;
  originCode: string;
  originName: string;
  destinationCode: string;
  destinationName: string;
  pricePerDayPerArmada: number;
  capacityPerArmada: number;
  notes: string;
}

export interface HotelItem {
  id: string;
  cityId: string;
  name: string;
  tier: "hemat" | "nyaman" | "premium";
  area: string;
  pricePerRoomPerNight: number;
  guestsPerRoom: number;
  rating: number;
  facilities: FacilityKey[];
  imageUrl: string;
  description: string;
}

export interface CityItem {
  id: string;
  name: string;
  shortCode: string;
  province: string;
  tagline: string;
  heroImage: string;
  weatherImage: string;
  weatherTempC: number;
  weatherCondition: string;
  defaultHubCode: string;
  defaultHubName: string;
  hubLat: number;
  hubLng: number;
  centerLat: number;
  centerLng: number;
  defaultZoom: number;
  mealCostPerPaxPerDay: number;
  culinarySpot: string;
}

export interface InitialSearchInput {
  cityId: string;
  departureDate: string; // YYYY-MM-DD
  totalDays: number;
  memberCount: number;
  maxBudget: number;
}

export interface TripSearchParams extends InitialSearchInput {
  selectedDestinationIds: string[];
  preferredTransportId?: string;
  preferredHotelId?: string;
  requiredFacilities: FacilityKey[];
}

export interface PlanBreakdown {
  hotelTotal: number;
  transportTotal: number;
  destinationsTotal: number;
  rentalsTotal: number;
  mealsTotal: number;
  grandTotal: number;
  perPerson: number;
  remainingBudget: number;
  isWithinBudget: boolean;
  hotelSharePct: number;
  wisataMakanSharePct: number;
  transportSharePct: number;
}

export interface DailyExpensePoint {
  day: number;
  label: string;
  amount: number;
}

export interface TimelineEntry {
  day: number;
  time: string;
  title: string;
  location: string;
  category: "transport" | "wisata" | "hotel" | "kuliner";
  highlight?: boolean;
}

export interface GeneratedPlan {
  id: string;
  code: "A" | "B" | "C";
  title: string;
  focusLabel: string;
  summary: string;
  cityId: string;
  departureDate: string;
  totalDays: number;
  memberCount: number;
  maxBudget: number;
  hotel: HotelItem;
  roomsNeeded: number;
  nights: number;
  transport: TransportItem;
  armadaCount: number;
  destinations: DestinationItem[];
  selectedRentalDestinationIds: string[];
  requiredFacilities: FacilityKey[];
  breakdown: PlanBreakdown;
  dailyExpenses: DailyExpensePoint[];
  timeline: TimelineEntry[];
}

export interface SplitMember {
  id: string;
  initials: string;
  name: string;
  customAmount: number | null;
  paid: boolean;
}

export type SplitMode = "equal" | "custom";

export interface SplitBillState {
  mode: SplitMode;
  members: SplitMember[];
}

export interface TripDraft {
  id: string;
  updatedAt: string;
  params: TripSearchParams;
  label: string;
}

export interface SavedTripRecord {
  id: string;
  createdAt: string;
  archivedAt?: string;
  params: TripSearchParams;
  activePlanCode: "A" | "B" | "C";
  plans: GeneratedPlan[];
  splitBill: SplitBillState;
  isDemo?: boolean;
}

export interface UserProfile {
  username: string;
  displayName: string;
  avatarColor?: string;
  bio?: string;
  defaultMemberCount?: number;
  defaultBudget?: number;
  defaultFacilities?: FacilityKey[];
  createdAt: string;
}

export interface TripWiseState {
  user: UserProfile | null;
  pendingSearch: InitialSearchInput | null;
  customCities: CityItem[];
  customDestinations: DestinationItem[];
  drafts: TripDraft[];
  currentPlanning: TripSearchParams | null;
  activeTrip: SavedTripRecord | null;
  archivedTrips: SavedTripRecord[];
  activeDraftId: string | null;
}
