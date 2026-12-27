import {
  CITIES,
  DESTINATIONS,
  HOTELS,
  TRANSPORTS,
} from "@/data/mock-dataset";
import type {
  CityItem,
  DestinationItem,
  HotelItem,
  TransportItem,
} from "@/types/trip";

export function slugifyCityId(name: string): string {
  const clean = name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return clean || "destinasi";
}

function makeShortCode(name: string): string {
  const words = name
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, "")
    .split(/\s+/)
    .filter(Boolean);
  if (words.length >= 2) {
    return `${words[0].slice(0, 2)}${words[1].slice(0, 1)}`;
  }
  return (words[0] || "DST").slice(0, 3);
}

export function buildDynamicCity(input: {
  id?: string;
  name: string;
  province: string;
  lat: number;
  lng: number;
}): CityItem {
  const id = input.id || slugifyCityId(input.name);
  const code = makeShortCode(input.name);
  return {
    id,
    name: input.name,
    shortCode: code,
    province: input.province || "Indonesia",
    tagline: `Jelajahi destinasi unggulan, kuliner lokal, dan penginapan nyaman di ${input.name}`,
    heroImage: "/images/jogja-coast.jpg",
    weatherImage: "/images/bali-coast.jpg",
    weatherTempC: 27,
    weatherCondition: "Cerah Berawan",
    defaultHubCode: code,
    defaultHubName: `Pusat Kota ${input.name}`,
    hubLat: input.lat,
    hubLng: input.lng,
    centerLat: input.lat,
    centerLng: input.lng,
    defaultZoom: 11,
    mealCostPerPaxPerDay: 85_000,
    culinarySpot: `Kuliner Malam ${input.name}`,
  };
}

export function buildFallbackDestinations(city: CityItem): DestinationItem[] {
  return [
    {
      id: `${city.id}-landmark`,
      cityId: city.id,
      name: `Landmark Utama ${city.name}`,
      shortName: `${city.name} Utama`,
      category: "Budaya",
      ticketPricePerPax: 40_000,
      recommendedDurationHours: 3,
      description: `Titik wisata ikonik dan kawasan pusat yang paling sering dikunjungi di ${city.name}. (Estimasi data contoh)`,
      imageUrl: "/images/jogja-hero.jpg",
      mapX: 48,
      mapY: 42,
      lat: city.centerLat + 0.018,
      lng: city.centerLng + 0.022,
    },
    {
      id: `${city.id}-alam`,
      cityId: city.id,
      name: `Wisata Alam ${city.name}`,
      shortName: `Alam ${city.shortCode}`,
      category: "Alam",
      ticketPricePerPax: 50_000,
      recommendedDurationHours: 4,
      description: `Pilihan wisata lanskap alam terbuka di sekitar ${city.name}. (Estimasi data contoh)`,
      imageUrl: "/images/jogja-coast.jpg",
      mapX: 72,
      mapY: 64,
      lat: city.centerLat - 0.032,
      lng: city.centerLng + 0.045,
      optionalRental: {
        id: `rent-${city.id}-local`,
        label: `Sewa Kendaraan Lokal ${city.name}`,
        unitLabel: "unit",
        pricePerUnit: 120_000,
        capacity: 2,
        description: `Opsional sewa motor atau kendaraan lokal untuk mobilitas di area ${city.name}.`,
      },
    },
    {
      id: `${city.id}-kuliner`,
      cityId: city.id,
      name: `Kawasan Kuliner ${city.name}`,
      shortName: `Kuliner`,
      category: "Kuliner",
      ticketPricePerPax: 20_000,
      recommendedDurationHours: 2.5,
      description: `Pusat kuliner sore dan malam khas ${city.name}. (Estimasi data contoh)`,
      imageUrl: "/images/hotel-pool.jpg",
      mapX: 28,
      mapY: 60,
      lat: city.centerLat - 0.012,
      lng: city.centerLng - 0.024,
    },
  ];
}

export function buildFallbackHotels(city: CityItem): HotelItem[] {
  return [
    {
      id: `htl-${city.id}-hemat`,
      cityId: city.id,
      name: `Guest House ${city.name} Cozy`,
      tier: "hemat",
      area: `Pusat ${city.name}`,
      pricePerRoomPerNight: 330_000,
      guestsPerRoom: 2,
      rating: 4.4,
      facilities: ["wifi", "ac", "lemari", "parkir"],
      imageUrl: "/images/hotel-pool.jpg",
      description: `Opsi penginapan hemat dengan akses mudah ke pusat ${city.name}. (Data contoh)`,
    },
    {
      id: `htl-${city.id}-nyaman`,
      cityId: city.id,
      name: `Hotel ${city.name} Heritage`,
      tier: "nyaman",
      area: `Area Strategis ${city.name}`,
      pricePerRoomPerNight: 550_000,
      guestsPerRoom: 2,
      rating: 4.7,
      facilities: ["wifi", "ac", "lemari", "kulkas", "sarapan", "kolam", "parkir"],
      imageUrl: "/images/hotel-pool.jpg",
      description: `Kamar nyaman lengkap dengan sarapan dan kolam renang. (Data contoh)`,
    },
    {
      id: `htl-${city.id}-premium`,
      cityId: city.id,
      name: `${city.name} Horizon Resort`,
      tier: "premium",
      area: `Kawasan Wisata ${city.name}`,
      pricePerRoomPerNight: 820_000,
      guestsPerRoom: 2,
      rating: 4.9,
      facilities: ["wifi", "ac", "lemari", "kulkas", "sarapan", "kolam", "parkir"],
      imageUrl: "/images/hotel-pool.jpg",
      description: `Resort pilihan terbaik dengan fasilitas lengkap untuk liburan grup. (Data contoh)`,
    },
  ];
}

export function buildFallbackTransports(city: CityItem): TransportItem[] {
  return [
    {
      id: `trs-${city.id}-shuttle`,
      cityId: city.id,
      name: "Antar Jemput",
      type: "antar_jemput",
      originCode: city.defaultHubCode,
      originName: city.defaultHubName,
      destinationCode: "HOTEL",
      destinationName: "Area Hotel",
      pricePerDayPerArmada: 300_000,
      capacityPerArmada: 6,
      notes: `Layanan antar jemput dari ${city.defaultHubName} ke hotel dan destinasi.`,
    },
    {
      id: `trs-${city.id}-taxi`,
      cityId: city.id,
      name: "Taksi Online",
      type: "taxi",
      originCode: city.defaultHubCode,
      originName: city.defaultHubName,
      destinationCode: "HOTEL",
      destinationName: "Area Hotel",
      pricePerDayPerArmada: 210_000,
      capacityPerArmada: 4,
      notes: `Mobilitas fleksibel dan ekonomis di sekitar ${city.name}.`,
    },
    {
      id: `trs-${city.id}-car`,
      cityId: city.id,
      name: "Sewa Mobil + Driver",
      type: "sewa_mobil",
      originCode: city.defaultHubCode,
      originName: city.defaultHubName,
      destinationCode: "FULL",
      destinationName: "Full Day Tour",
      pricePerDayPerArmada: 430_000,
      capacityPerArmada: 6,
      notes: `Bebas atur rute harian ke destinasi sekitar ${city.name}.`,
    },
  ];
}

// Runtime registry so pure helper functions (like trip-generator) resolve dynamic cities seamlessly
const customCityMap = new Map<string, CityItem>();
const customDestinationList: DestinationItem[] = [];

export function syncDynamicRegistry(
  cities: CityItem[],
  destinations: DestinationItem[],
) {
  customCityMap.clear();
  for (const c of cities) customCityMap.set(c.id, c);
  customDestinationList.length = 0;
  customDestinationList.push(...destinations);
}

export function resolveCity(cityId: string): CityItem {
  return (
    CITIES.find((c) => c.id === cityId) ??
    customCityMap.get(cityId) ??
    CITIES[0]
  );
}

export function resolveAllCities(): CityItem[] {
  const ids = new Set(CITIES.map((c) => c.id));
  const extra = Array.from(customCityMap.values()).filter((c) => !ids.has(c.id));
  return [...CITIES, ...extra];
}

export function resolveDestinations(cityId: string): DestinationItem[] {
  const base = DESTINATIONS.filter((d) => d.cityId === cityId);
  const custom = customDestinationList.filter((d) => d.cityId === cityId);
  if (base.length > 0 || custom.length > 0) {
    return [...base, ...custom];
  }
  const city = resolveCity(cityId);
  return buildFallbackDestinations(city);
}

export function resolveHotels(cityId: string): HotelItem[] {
  const base = HOTELS.filter((h) => h.cityId === cityId);
  if (base.length > 0) return base;
  return buildFallbackHotels(resolveCity(cityId));
}

export function resolveTransports(cityId: string): TransportItem[] {
  const base = TRANSPORTS.filter((t) => t.cityId === cityId);
  if (base.length > 0) return base;
  return buildFallbackTransports(resolveCity(cityId));
}
