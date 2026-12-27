"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
} from "react";
import {
  resolveCity,
  syncDynamicRegistry,
} from "@/lib/dynamic-city";
import {
  createDemoYogyakartaTrip,
  createInitialSplitBill,
  createSampleArchivedTrip,
  recalculatePlan,
} from "@/lib/trip-generator";
import type {
  CityItem,
  DestinationItem,
  GeneratedPlan,
  InitialSearchInput,
  SplitBillState,
  TripDraft,
  TripSearchParams,
  TripWiseState,
  UserProfile,
} from "@/types/trip";

const STORAGE_KEY = "tripwise_web_state_v1";

const DEFAULT_STATE: TripWiseState = {
  user: null,
  pendingSearch: null,
  customCities: [],
  customDestinations: [],
  drafts: [],
  currentPlanning: null,
  activeTrip: null,
  archivedTrips: [createSampleArchivedTrip()],
  activeDraftId: null,
};

interface LoginPayload {
  username: string;
  password: string;
  displayName?: string;
}

interface TripWiseContextValue {
  state: TripWiseState;
  hydrated: boolean;
  savePendingSearch: (input: InitialSearchInput) => void;
  clearPendingSearch: () => void;
  loginOrRegister: (payload: LoginPayload) => "/trips" | "/dashboard";
  updateProfile: (patch: Partial<UserProfile>) => void;
  logout: () => void;
  registerCustomCity: (city: CityItem) => void;
  addCustomDestination: (dest: DestinationItem) => void;
  setCurrentPlanning: (params: TripSearchParams | null) => void;
  saveDraft: (params: TripSearchParams, label?: string) => TripDraft;
  loadDraft: (draftId: string) => TripSearchParams | null;
  deleteDraft: (draftId: string) => void;
  confirmActiveTrip: (
    params: TripSearchParams,
    plans: GeneratedPlan[],
    chosenCode: "A" | "B" | "C",
    splitBill?: SplitBillState,
  ) => void;
  switchActivePlan: (code: "A" | "B" | "C") => void;
  updateActivePlanRentals: (
    planCode: "A" | "B" | "C",
    rentalDestinationIds: string[],
  ) => void;
  updateSplitBill: (splitBill: SplitBillState) => void;
  archiveActiveTrip: () => void;
  duplicateArchivedTrip: (tripId: string) => TripSearchParams | null;
  deleteArchivedTrip: (tripId: string) => void;
  loadDemoYogyakartaTrip: () => void;
  prefillCityForTrip: (cityId: string, destinationId?: string) => void;
  resetAllData: () => void;
}

const TripWiseContext = createContext<TripWiseContextValue | null>(null);

const emptySubscribe = () => () => {};
const stateListeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cachedSnapshot: TripWiseState = DEFAULT_STATE;

function subscribeState(onStoreChange: () => void) {
  stateListeners.add(onStoreChange);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      cachedRaw = null;
      onStoreChange();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    stateListeners.delete(onStoreChange);
    window.removeEventListener("storage", onStorage);
  };
}

function readStateSnapshot(): TripWiseState {
  if (typeof window === "undefined") return DEFAULT_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedSnapshot;
    cachedRaw = raw;
    if (!raw) {
      cachedSnapshot = DEFAULT_STATE;
      return cachedSnapshot;
    }
    const parsed = JSON.parse(raw) as Partial<TripWiseState>;
    cachedSnapshot = {
      ...DEFAULT_STATE,
      ...parsed,
      customCities: Array.isArray(parsed.customCities) ? parsed.customCities : [],
      customDestinations: Array.isArray(parsed.customDestinations)
        ? parsed.customDestinations
        : [],
      archivedTrips: Array.isArray(parsed.archivedTrips)
        ? parsed.archivedTrips
        : DEFAULT_STATE.archivedTrips,
      drafts: Array.isArray(parsed.drafts) ? parsed.drafts : [],
    };
    syncDynamicRegistry(
      cachedSnapshot.customCities,
      cachedSnapshot.customDestinations,
    );
    return cachedSnapshot;
  } catch {
    return DEFAULT_STATE;
  }
}

function getServerSnapshot(): TripWiseState {
  return DEFAULT_STATE;
}

function writeStateSnapshot(next: TripWiseState) {
  syncDynamicRegistry(next.customCities, next.customDestinations);
  const raw = JSON.stringify(next);
  cachedRaw = raw;
  cachedSnapshot = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, raw);
  } catch {
    // Ignore quota or storage restrictions
  }
  stateListeners.forEach((listener) => listener());
}

function setState(updater: (prev: TripWiseState) => TripWiseState) {
  const current = readStateSnapshot();
  const next = updater(current);
  writeStateSnapshot(next);
}

export function TripWiseProvider({ children }: { children: React.ReactNode }) {
  const hydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const state = useSyncExternalStore(
    subscribeState,
    readStateSnapshot,
    getServerSnapshot,
  );

  const savePendingSearch = useCallback((input: InitialSearchInput) => {
    setState((prev) => ({
      ...prev,
      pendingSearch: input,
    }));
  }, []);

  const clearPendingSearch = useCallback(() => {
    setState((prev) => ({ ...prev, pendingSearch: null }));
  }, []);

  const loginOrRegister = useCallback(
    (payload: LoginPayload): "/trips" | "/dashboard" => {
      const cleanUser = payload.username.trim().replace(/^@+/, "") || "aniq";
      const cleanName =
        payload.displayName?.trim() ||
        cleanUser.charAt(0).toUpperCase() + cleanUser.slice(1);

      const user: UserProfile = {
        username: cleanUser,
        displayName: cleanName,
        createdAt: new Date().toISOString(),
      };

      let target: "/trips" | "/dashboard" = "/dashboard";

      setState((prev) => {
        if (prev.pendingSearch) {
          target = "/trips";
          const draftParams: TripSearchParams = {
            ...prev.pendingSearch,
            selectedDestinationIds: [],
            requiredFacilities: ["wifi", "ac", "lemari"],
          };
          return {
            ...prev,
            user,
            currentPlanning: draftParams,
            pendingSearch: null,
          };
        }
        return {
          ...prev,
          user,
        };
      });

      return target;
    },
    [],
  );

  const updateProfile = useCallback((patch: Partial<UserProfile>) => {
    setState((prev) => {
      if (!prev.user) return prev;
      return {
        ...prev,
        user: {
          ...prev.user,
          ...patch,
          username: (patch.username ?? prev.user.username).trim().replace(/^@+/, "") || prev.user.username,
          displayName: (patch.displayName ?? prev.user.displayName).trim() || prev.user.displayName,
        },
      };
    });
  }, []);

  const logout = useCallback(() => {
    setState((prev) => ({
      ...prev,
      user: null,
      pendingSearch: null,
    }));
  }, []);

  const registerCustomCity = useCallback((city: CityItem) => {
    setState((prev) => {
      const filtered = prev.customCities.filter((c) => c.id !== city.id);
      return {
        ...prev,
        customCities: [city, ...filtered],
      };
    });
  }, []);

  const addCustomDestination = useCallback((dest: DestinationItem) => {
    setState((prev) => {
      const filtered = prev.customDestinations.filter((d) => d.id !== dest.id);
      return {
        ...prev,
        customDestinations: [dest, ...filtered],
      };
    });
  }, []);

  const setCurrentPlanning = useCallback((params: TripSearchParams | null) => {
    setState((prev) => ({
      ...prev,
      currentPlanning: params,
      activeDraftId: params ? prev.activeDraftId : null,
    }));
  }, []);

  const saveDraft = useCallback(
    (params: TripSearchParams, label?: string): TripDraft => {
      const city = resolveCity(params.cityId);
      const id = `draft-${Date.now()}`;
      const newDraft: TripDraft = {
        id,
        updatedAt: new Date().toISOString(),
        params,
        label:
          label ||
          `Draft ${city.name} (${params.totalDays} Hari · ${params.memberCount} Org)`,
      };
      setState((prev) => {
        const filtered = prev.activeDraftId
          ? prev.drafts.filter((d) => d.id !== prev.activeDraftId)
          : prev.drafts;
        return {
          ...prev,
          drafts: [newDraft, ...filtered],
          activeDraftId: id,
          currentPlanning: params,
        };
      });
      return newDraft;
    },
    [],
  );

  const loadDraft = useCallback(
    (draftId: string): TripSearchParams | null => {
      const found = state.drafts.find((d) => d.id === draftId);
      if (!found) return null;
      setState((prev) => ({
        ...prev,
        currentPlanning: found.params,
        activeDraftId: found.id,
      }));
      return found.params;
    },
    [state.drafts],
  );

  const deleteDraft = useCallback((draftId: string) => {
    setState((prev) => ({
      ...prev,
      drafts: prev.drafts.filter((d) => d.id !== draftId),
      activeDraftId: prev.activeDraftId === draftId ? null : prev.activeDraftId,
    }));
  }, []);

  const confirmActiveTrip = useCallback(
    (
      params: TripSearchParams,
      plans: GeneratedPlan[],
      chosenCode: "A" | "B" | "C",
      splitBill?: SplitBillState,
    ) => {
      setState((prev) => {
        const record = {
          id: `trip-${Date.now()}`,
          createdAt: new Date().toISOString(),
          params,
          activePlanCode: chosenCode,
          plans,
          splitBill:
            splitBill ??
            createInitialSplitBill(
              params.memberCount,
              prev.user?.displayName || "Aniq",
            ),
        };
        const remainingDrafts = prev.activeDraftId
          ? prev.drafts.filter((d) => d.id !== prev.activeDraftId)
          : prev.drafts;
        return {
          ...prev,
          activeTrip: record,
          currentPlanning: null,
          activeDraftId: null,
          drafts: remainingDrafts,
        };
      });
    },
    [],
  );

  const switchActivePlan = useCallback((code: "A" | "B" | "C") => {
    setState((prev) => {
      if (!prev.activeTrip) return prev;
      return {
        ...prev,
        activeTrip: {
          ...prev.activeTrip,
          activePlanCode: code,
        },
      };
    });
  }, []);

  const updateActivePlanRentals = useCallback(
    (planCode: "A" | "B" | "C", rentalDestinationIds: string[]) => {
      setState((prev) => {
        if (!prev.activeTrip) return prev;
        return {
          ...prev,
          activeTrip: {
            ...prev.activeTrip,
            plans: prev.activeTrip.plans.map((p) => {
              if (p.code !== planCode) return p;
              return recalculatePlan({
                ...p,
                selectedRentalDestinationIds: rentalDestinationIds,
              });
            }),
          },
        };
      });
    },
    [],
  );

  const updateSplitBill = useCallback((splitBill: SplitBillState) => {
    setState((prev) => {
      if (!prev.activeTrip) return prev;
      return {
        ...prev,
        activeTrip: {
          ...prev.activeTrip,
          splitBill,
        },
      };
    });
  }, []);

  const archiveActiveTrip = useCallback(() => {
    setState((prev) => {
      if (!prev.activeTrip) return prev;
      const archived = {
        ...prev.activeTrip,
        archivedAt: new Date().toISOString(),
      };
      return {
        ...prev,
        activeTrip: null,
        archivedTrips: [archived, ...prev.archivedTrips],
      };
    });
  }, []);

  const duplicateArchivedTrip = useCallback(
    (tripId: string): TripSearchParams | null => {
      const target = state.archivedTrips.find((t) => t.id === tripId);
      if (!target) return null;
      const nextParams: TripSearchParams = {
        ...target.params,
        departureDate: "2027-01-16",
      };
      setState((prev) => ({
        ...prev,
        currentPlanning: nextParams,
        activeDraftId: null,
      }));
      return nextParams;
    },
    [state.archivedTrips],
  );

  const deleteArchivedTrip = useCallback((tripId: string) => {
    setState((prev) => ({
      ...prev,
      archivedTrips: prev.archivedTrips.filter((t) => t.id !== tripId),
    }));
  }, []);

  const loadDemoYogyakartaTrip = useCallback(() => {
    setState((prev) => ({
      ...prev,
      activeTrip: createDemoYogyakartaTrip(prev.user?.displayName || "Aniq"),
    }));
  }, []);

  const prefillCityForTrip = useCallback(
    (cityId: string, destinationId?: string) => {
      setState((prev) => ({
        ...prev,
        currentPlanning: {
          cityId,
          departureDate: prev.currentPlanning?.departureDate || "2026-12-18",
          totalDays: prev.currentPlanning?.totalDays || 3,
          memberCount: prev.currentPlanning?.memberCount || 4,
          maxBudget: prev.currentPlanning?.maxBudget || 4_500_000,
          selectedDestinationIds: destinationId ? [destinationId] : [],
          requiredFacilities: prev.currentPlanning?.requiredFacilities || [
            "wifi",
            "ac",
            "lemari",
          ],
        },
        activeDraftId: null,
      }));
    },
    [],
  );

  const resetAllData = useCallback(() => {
    cachedRaw = null;
    cachedSnapshot = DEFAULT_STATE;
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    stateListeners.forEach((listener) => listener());
  }, []);

  const value = useMemo<TripWiseContextValue>(
    () => ({
      state,
      hydrated,
      savePendingSearch,
      clearPendingSearch,
      loginOrRegister,
      updateProfile,
      logout,
      registerCustomCity,
      addCustomDestination,
      setCurrentPlanning,
      saveDraft,
      loadDraft,
      deleteDraft,
      confirmActiveTrip,
      switchActivePlan,
      updateActivePlanRentals,
      updateSplitBill,
      archiveActiveTrip,
      duplicateArchivedTrip,
      deleteArchivedTrip,
      loadDemoYogyakartaTrip,
      prefillCityForTrip,
      resetAllData,
    }),
    [
      state,
      hydrated,
      savePendingSearch,
      clearPendingSearch,
      loginOrRegister,
      updateProfile,
      logout,
      registerCustomCity,
      addCustomDestination,
      setCurrentPlanning,
      saveDraft,
      loadDraft,
      deleteDraft,
      confirmActiveTrip,
      switchActivePlan,
      updateActivePlanRentals,
      updateSplitBill,
      archiveActiveTrip,
      duplicateArchivedTrip,
      deleteArchivedTrip,
      loadDemoYogyakartaTrip,
      prefillCityForTrip,
      resetAllData,
    ],
  );

  return (
    <TripWiseContext.Provider value={value}>
      {children}
    </TripWiseContext.Provider>
  );
}

export function useTripWise(): TripWiseContextValue {
  const ctx = useContext(TripWiseContext);
  if (!ctx) {
    throw new Error("useTripWise must be used inside TripWiseProvider");
  }
  return ctx;
}
