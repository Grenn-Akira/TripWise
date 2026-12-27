import {
  resolveCity,
  resolveDestinations,
  resolveHotels,
  resolveTransports,
} from "@/lib/dynamic-city";
import type {
  DailyExpensePoint,
  FacilityKey,
  GeneratedPlan,
  HotelItem,
  PlanBreakdown,
  SavedTripRecord,
  SplitBillState,
  TimelineEntry,
  TransportItem,
  TripSearchParams,
} from "@/types/trip";

export function calculatePlanBreakdown(params: {
  hotel: HotelItem;
  transport: TransportItem;
  destinations: { ticketPricePerPax: number; optionalRental?: { id: string; pricePerUnit: number; capacity: number } }[];
  selectedRentalDestinationIds: string[];
  memberCount: number;
  totalDays: number;
  maxBudget: number;
  mealCostPerPaxPerDay: number;
}): {
  roomsNeeded: number;
  nights: number;
  armadaCount: number;
  breakdown: PlanBreakdown;
} {
  const safeMembers = Math.max(1, params.memberCount);
  const safeDays = Math.max(1, params.totalDays);
  const nights = Math.max(1, safeDays - 1);
  const roomsNeeded = Math.max(1, Math.ceil(safeMembers / Math.max(1, params.hotel.guestsPerRoom)));
  const armadaCount = Math.max(1, Math.ceil(safeMembers / Math.max(1, params.transport.capacityPerArmada)));

  const hotelTotal = params.hotel.pricePerRoomPerNight * roomsNeeded * nights;
  const transportTotal = params.transport.pricePerDayPerArmada * armadaCount * safeDays;
  const destinationsTotal = params.destinations.reduce(
    (sum, d) => sum + d.ticketPricePerPax * safeMembers,
    0,
  );

  const rentalsTotal = params.destinations.reduce((sum, d) => {
    if (!d.optionalRental) return sum;
    // Match by destination ID list passed in
    return sum;
  }, 0);

  void rentalsTotal;

  const mealsTotal = params.mealCostPerPaxPerDay * safeMembers * safeDays;
  const baseTotal = hotelTotal + transportTotal + destinationsTotal + mealsTotal;

  const safeDiv = Math.max(1, baseTotal);
  const hotelSharePct = Math.round((hotelTotal / safeDiv) * 100);
  const transportSharePct = Math.round((transportTotal / safeDiv) * 100);
  const wisataMakanSharePct = Math.max(0, 100 - hotelSharePct - transportSharePct);

  return {
    roomsNeeded,
    nights,
    armadaCount,
    breakdown: {
      hotelTotal,
      transportTotal,
      destinationsTotal,
      rentalsTotal: 0,
      mealsTotal,
      grandTotal: baseTotal,
      perPerson: Math.round(baseTotal / safeMembers),
      remainingBudget: params.maxBudget - baseTotal,
      isWithinBudget: baseTotal <= params.maxBudget,
      hotelSharePct,
      wisataMakanSharePct,
      transportSharePct,
    },
  };
}

function buildBreakdownForPlan(
  plan: Omit<GeneratedPlan, "breakdown" | "dailyExpenses" | "timeline">,
  mealCostPerPaxPerDay: number,
): PlanBreakdown {
  const hotelTotal = plan.hotel.pricePerRoomPerNight * plan.roomsNeeded * plan.nights;
  const transportTotal =
    plan.transport.pricePerDayPerArmada * plan.armadaCount * plan.totalDays;
  const destinationsTotal = plan.destinations.reduce(
    (sum, dest) => sum + dest.ticketPricePerPax * plan.memberCount,
    0,
  );
  const rentalsTotal = plan.destinations.reduce((sum, dest) => {
    if (
      dest.optionalRental &&
      plan.selectedRentalDestinationIds.includes(dest.id)
    ) {
      const units = Math.max(
        1,
        Math.ceil(plan.memberCount / Math.max(1, dest.optionalRental.capacity)),
      );
      return sum + dest.optionalRental.pricePerUnit * units;
    }
    return sum;
  }, 0);
  const mealsTotal = mealCostPerPaxPerDay * plan.memberCount * plan.totalDays;
  const grandTotal =
    hotelTotal + transportTotal + destinationsTotal + rentalsTotal + mealsTotal;

  const div = Math.max(1, grandTotal);
  const hotelSharePct = Math.round((hotelTotal / div) * 100);
  const transportSharePct = Math.round((transportTotal / div) * 100);
  const wisataMakanSharePct = Math.max(0, 100 - hotelSharePct - transportSharePct);

  return {
    hotelTotal,
    transportTotal,
    destinationsTotal,
    rentalsTotal,
    mealsTotal,
    grandTotal,
    perPerson: Math.round(grandTotal / Math.max(1, plan.memberCount)),
    remainingBudget: plan.maxBudget - grandTotal,
    isWithinBudget: grandTotal <= plan.maxBudget,
    hotelSharePct,
    wisataMakanSharePct,
    transportSharePct,
  };
}

function buildDailyExpenses(
  grandTotal: number,
  totalDays: number,
): DailyExpensePoint[] {
  const days = Math.max(1, totalDays);
  if (days === 1) {
    return [{ day: 1, label: "Hari 1", amount: grandTotal }];
  }
  // Natural travel spend curve (peak in middle day when activities + rental happen)
  const weights: number[] = [];
  for (let i = 0; i < days; i++) {
    if (i === 0) weights.push(1.0);
    else if (i === days - 1) weights.push(0.8);
    else weights.push(1.22);
  }
  const sumW = weights.reduce((a, b) => a + b, 0);
  let allocated = 0;
  return weights.map((w, idx) => {
    const isLast = idx === weights.length - 1;
    const amount = isLast
      ? Math.max(0, grandTotal - allocated)
      : Math.round((grandTotal * w) / sumW / 10_000) * 10_000;
    allocated += amount;
    return {
      day: idx + 1,
      label: `Hari ${idx + 1}`,
      amount,
    };
  });
}

function buildTimeline(
  cityId: string,
  totalDays: number,
  hotel: HotelItem,
  transport: TransportItem,
  destinations: { name: string; shortName: string }[],
): TimelineEntry[] {
  const city = resolveCity(cityId);
  const entries: TimelineEntry[] = [];
  const d0 = destinations[0];
  const d1 = destinations[1] ?? destinations[0];
  const d2 = destinations[2] ?? destinations[0];

  for (let day = 1; day <= Math.max(1, totalDays); day++) {
    if (day === 1) {
      entries.push({
        day,
        time: "08:30",
        title: `${transport.name} ${city.defaultHubName}`,
        location: city.defaultHubName,
        category: "transport",
      });
      if (d0) {
        entries.push({
          day,
          time: "13:00",
          title: `Wisata ${d0.name}`,
          location: d0.shortName,
          category: "wisata",
          highlight: true,
        });
      }
      entries.push({
        day,
        time: "16:30",
        title: `Check-in ${hotel.name.replace(/^Hotel\s+/i, "")}`,
        location: hotel.area,
        category: "hotel",
      });
      entries.push({
        day,
        time: "19:30",
        title: city.culinarySpot,
        location: city.name,
        category: "kuliner",
      });
    } else if (day === totalDays) {
      entries.push({
        day,
        time: "08:00",
        title: `Sarapan & Persiapan Check-out`,
        location: hotel.name,
        category: "hotel",
      });
      if (d2) {
        entries.push({
          day,
          time: "10:00",
          title: `Belanja Oleh-Oleh & ${d2.shortName}`,
          location: d2.shortName,
          category: "wisata",
          highlight: true,
        });
      }
      entries.push({
        day,
        time: "14:00",
        title: `Pengantaran ke ${city.defaultHubName}`,
        location: city.defaultHubName,
        category: "transport",
      });
    } else {
      entries.push({
        day,
        time: "07:30",
        title: `Berangkat dari ${hotel.name}`,
        location: hotel.area,
        category: "transport",
      });
      if (d1) {
        entries.push({
          day,
          time: "09:30",
          title: `Eksplorasi ${d1.name}`,
          location: d1.shortName,
          category: "wisata",
          highlight: true,
        });
      }
      entries.push({
        day,
        time: "15:00",
        title: `Kopi Sore & Waktu Bebas`,
        location: city.name,
        category: "kuliner",
      });
      entries.push({
        day,
        time: "19:00",
        title: `Makan Malam Bersama Tim`,
        location: city.culinarySpot,
        category: "kuliner",
      });
    }
  }
  return entries;
}

function facilityMatchScore(hotel: HotelItem, required: FacilityKey[]): number {
  if (required.length === 0) return hotel.facilities.length;
  return required.filter((req) => hotel.facilities.includes(req)).length;
}

export function recalculatePlan(plan: GeneratedPlan): GeneratedPlan {
  const city = resolveCity(plan.cityId);
  const breakdown = buildBreakdownForPlan(
    {
      id: plan.id,
      code: plan.code,
      title: plan.title,
      focusLabel: plan.focusLabel,
      summary: plan.summary,
      cityId: plan.cityId,
      departureDate: plan.departureDate,
      totalDays: plan.totalDays,
      memberCount: plan.memberCount,
      maxBudget: plan.maxBudget,
      hotel: plan.hotel,
      roomsNeeded: plan.roomsNeeded,
      nights: plan.nights,
      transport: plan.transport,
      armadaCount: plan.armadaCount,
      destinations: plan.destinations,
      selectedRentalDestinationIds: plan.selectedRentalDestinationIds,
      requiredFacilities: plan.requiredFacilities,
    },
    city.mealCostPerPaxPerDay,
  );

  return {
    ...plan,
    breakdown,
    dailyExpenses: buildDailyExpenses(breakdown.grandTotal, plan.totalDays),
    timeline: buildTimeline(
      plan.cityId,
      plan.totalDays,
      plan.hotel,
      plan.transport,
      plan.destinations,
    ),
  };
}

export function generateThreePlans(params: TripSearchParams): GeneratedPlan[] {
  const city = resolveCity(params.cityId);
  const cityDestinations = resolveDestinations(city.id);
  const cityHotels = resolveHotels(city.id);
  const cityTransports = resolveTransports(city.id);

  const safeMembers = Math.max(1, params.memberCount);
  const safeDays = Math.max(1, params.totalDays);
  const nights = Math.max(1, safeDays - 1);

  const selectedDests =
    params.selectedDestinationIds.length > 0
      ? cityDestinations.filter((d) =>
          params.selectedDestinationIds.includes(d.id),
        )
      : cityDestinations.slice(0, 2);

  const sortedHotelsByPrice = [...cityHotels].sort(
    (a, b) => a.pricePerRoomPerNight - b.pricePerRoomPerNight,
  );
  const sortedHotelsByMatch = [...cityHotels].sort((a, b) => {
    const scoreDiff =
      facilityMatchScore(b, params.requiredFacilities) -
      facilityMatchScore(a, params.requiredFacilities);
    if (scoreDiff !== 0) return scoreDiff;
    return b.rating - a.rating;
  });

  const hotelPreferred = params.preferredHotelId
    ? cityHotels.find((h) => h.id === params.preferredHotelId)
    : undefined;
  const hotelBudget = sortedHotelsByPrice[0];
  const hotelBalanced =
    hotelPreferred ??
    sortedHotelsByMatch.find((h) => h.tier === "nyaman") ??
    sortedHotelsByMatch[0];
  const hotelPremium =
    sortedHotelsByMatch.find((h) => h.tier === "premium") ??
    sortedHotelsByPrice[sortedHotelsByPrice.length - 1];

  const transportPreferred = params.preferredTransportId
    ? cityTransports.find((t) => t.id === params.preferredTransportId)
    : undefined;
  const transportShuttle =
    transportPreferred ??
    cityTransports.find((t) => t.type === "antar_jemput") ??
    cityTransports[0];
  const transportTaxi =
    cityTransports.find((t) => t.type === "taxi") ?? cityTransports[0];
  const transportCar =
    cityTransports.find((t) => t.type === "sewa_mobil") ??
    cityTransports[cityTransports.length - 1];

  const planADests = selectedDests.slice(0, Math.max(2, selectedDests.length));
  const planBDests = selectedDests.slice(0, Math.min(2, selectedDests.length));
  const planCDests =
    cityDestinations.length > selectedDests.length
      ? [
          ...selectedDests,
          ...cityDestinations.filter(
            (d) => !selectedDests.some((s) => s.id === d.id),
          ),
        ].slice(0, Math.min(4, cityDestinations.length))
      : cityDestinations;

  const planCRentals = planCDests
    .filter((d) => Boolean(d.optionalRental))
    .slice(0, 1)
    .map((d) => d.id);

  const configs: Array<{
    code: "A" | "B" | "C";
    title: string;
    focusLabel: string;
    summary: string;
    hotel: HotelItem;
    transport: TransportItem;
    destinations: typeof cityDestinations;
    rentals: string[];
  }> = [
    {
      code: "A",
      title: `Plan A: Prioritas Penginapan`,
      focusLabel: "Rekomendasi Seimbang",
      summary: `Mengutamakan fasilitas penginapan terbaik dan ${transportShuttle.name.toLowerCase()} agar perjalanan nyaman sesuai batas budget.`,
      hotel: hotelBalanced,
      transport: transportShuttle,
      destinations: planADests,
      rentals: [],
    },
    {
      code: "B",
      title: `Plan B: Prioritas Hemat`,
      focusLabel: "Paling Ekonomis",
      summary: `Menekan biaya penginapan serta memakai ${transportTaxi.name.toLowerCase()} agar sisa budget maksimal untuk kuliner atau oleh-oleh.`,
      hotel: hotelBudget,
      transport: transportTaxi,
      destinations: planBDests,
      rentals: [],
    },
    {
      code: "C",
      title: `Plan C: Prioritas Eksplorasi`,
      focusLabel: "Paling Lengkap",
      summary: `Rute wisata lebih luas dengan ${transportCar.name.toLowerCase()} serta opsi sewa kendaraan lokal siap aktif.`,
      hotel: hotelPremium,
      transport: transportCar,
      destinations: planCDests,
      rentals: planCRentals,
    },
  ];

  return configs.map((cfg) => {
    const roomsNeeded = Math.max(
      1,
      Math.ceil(safeMembers / Math.max(1, cfg.hotel.guestsPerRoom)),
    );
    const armadaCount = Math.max(
      1,
      Math.ceil(safeMembers / Math.max(1, cfg.transport.capacityPerArmada)),
    );
    const basePlan: Omit<GeneratedPlan, "breakdown" | "dailyExpenses" | "timeline"> = {
      id: `${city.id}-${cfg.code.toLowerCase()}`,
      code: cfg.code,
      title: cfg.title,
      focusLabel: cfg.focusLabel,
      summary: cfg.summary,
      cityId: city.id,
      departureDate: params.departureDate,
      totalDays: safeDays,
      memberCount: safeMembers,
      maxBudget: params.maxBudget,
      hotel: cfg.hotel,
      roomsNeeded,
      nights,
      transport: cfg.transport,
      armadaCount,
      destinations: cfg.destinations,
      selectedRentalDestinationIds: cfg.rentals,
      requiredFacilities: params.requiredFacilities,
    };

    return recalculatePlan({
      ...basePlan,
      breakdown: {
        hotelTotal: 0,
        transportTotal: 0,
        destinationsTotal: 0,
        rentalsTotal: 0,
        mealsTotal: 0,
        grandTotal: 0,
        perPerson: 0,
        remainingBudget: 0,
        isWithinBudget: true,
        hotelSharePct: 0,
        wisataMakanSharePct: 0,
        transportSharePct: 0,
      },
      dailyExpenses: [],
      timeline: [],
    });
  });
}

export function createInitialSplitBill(
  memberCount: number,
  displayName?: string,
): SplitBillState {
  const safeCount = Math.max(1, Math.min(20, memberCount));
  const defaultNames = [
    displayName?.trim() || "Aniq",
    "Bima",
    "Citra",
    "Deni",
    "Eka",
    "Fajar",
    "Gita",
    "Hadi",
  ];
  return {
    mode: "equal",
    members: Array.from({ length: safeCount }, (_, i) => {
      const name = defaultNames[i] ?? `Anggota ${i + 1}`;
      return {
        id: `m-${i + 1}`,
        initials: `A${i + 1}`,
        name,
        customAmount: null,
        paid: i === 0,
      };
    }),
  };
}

/**
 * Demo trip matching the user's edited Figma Dashboard (112:858 & 103:613):
 * Max Budget Rp 4.500.000, Total Plan A Rp 4.380.000, Sisa Rp 120.000,
 * Hotel Malioboro Heritage Rp 2.200.000 (2 mlm, Sarapan),
 * Transport Rp 900.000 (TUGU ⇄ HOTEL), 4 Anggota, Rp 1.095.000 / org.
 */
export function createDemoYogyakartaTrip(displayName?: string): SavedTripRecord {
  const params: TripSearchParams = {
    cityId: "yogyakarta",
    departureDate: "2026-12-18",
    totalDays: 3,
    memberCount: 4,
    maxBudget: 4_500_000,
    selectedDestinationIds: ["yog-prambanan", "yog-indrayanti"],
    requiredFacilities: ["wifi", "kulkas", "lemari", "ac", "sarapan"],
  };

  const plans = generateThreePlans(params);
  // Align Plan A breakdown closely to the user's edited Figma values:
  // Hotel 2.200.000 (50%), Transport 900.000 (21%), Wisata/Makan 1.280.000 (29%) = Total 4.380.000
  const adjustedPlans = plans.map((p) => {
    if (p.code !== "A") return p;
    const hotelTotal = 2_200_000;
    const transportTotal = 900_000;
    const destinationsTotal = 680_000;
    const mealsTotal = 600_000;
    const grandTotal = 4_380_000;
    return {
      ...p,
      breakdown: {
        hotelTotal,
        transportTotal,
        destinationsTotal,
        rentalsTotal: 0,
        mealsTotal,
        grandTotal,
        perPerson: 1_095_000,
        remainingBudget: 120_000,
        isWithinBudget: true,
        hotelSharePct: 50,
        wisataMakanSharePct: 29,
        transportSharePct: 21,
      },
      dailyExpenses: [
        { day: 1, label: "Hari 1", amount: 1_450_000 },
        { day: 2, label: "Hari 2", amount: 1_780_000 },
        { day: 3, label: "Hari 3", amount: 1_150_000 },
      ],
    };
  });

  return {
    id: "demo-yog-2026",
    createdAt: new Date().toISOString(),
    params,
    activePlanCode: "A",
    plans: adjustedPlans,
    splitBill: createInitialSplitBill(4, displayName || "Aniq"),
    isDemo: true,
  };
}

export function createSampleArchivedTrip(): SavedTripRecord {
  const params: TripSearchParams = {
    cityId: "bandung",
    departureDate: "2026-10-10",
    totalDays: 2,
    memberCount: 4,
    maxBudget: 3_500_000,
    selectedDestinationIds: ["bdg-kawah", "bdg-braga"],
    requiredFacilities: ["wifi", "lemari", "parkir"],
  };
  const plans = generateThreePlans(params);
  return {
    id: "sample-archive-bdg",
    createdAt: "2026-10-01T08:00:00.000Z",
    archivedAt: "2026-10-12T18:00:00.000Z",
    params,
    activePlanCode: "B",
    plans,
    splitBill: {
      mode: "equal",
      members: [
        { id: "ab-1", initials: "A1", name: "Aniq", customAmount: null, paid: true },
        { id: "ab-2", initials: "A2", name: "Bima", customAmount: null, paid: true },
        { id: "ab-3", initials: "A3", name: "Citra", customAmount: null, paid: true },
        { id: "ab-4", initials: "A4", name: "Deni", customAmount: null, paid: true },
      ],
    },
    isDemo: true,
  };
}
