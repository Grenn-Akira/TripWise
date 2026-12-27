"use client";

import React, { useEffect, useRef, useState } from "react";
import type * as LeafletNS from "leaflet";
import { formatRupiah } from "@/lib/format";

export type MapLayerStyle = "voyager" | "osm" | "satellite";

const TILE_LAYERS: Record<
  MapLayerStyle,
  { label: string; url: string; attribution: string; maxZoom: number }
> = {
  voyager: {
    label: "Bersih",
    url: "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png",
    attribution: "&copy; OpenStreetMap &copy; CARTO",
    maxZoom: 19,
  },
  osm: {
    label: "OSM",
    url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution: "&copy; OpenStreetMap",
    maxZoom: 19,
  },
  satellite: {
    label: "Satelit",
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attribution: "Tiles &copy; Esri",
    maxZoom: 18,
  },
};

export interface MapMarkerPoint {
  id: string;
  label: string;
  subtitle?: string;
  pricePerPax?: number;
  lat: number;
  lng: number;
  kind?: "hub" | "destination" | "custom";
}

interface InteractiveMapProps {
  centerLat: number;
  centerLng: number;
  zoom?: number;
  points: MapMarkerPoint[];
  selectedId?: string;
  onSelectPoint?: (id: string) => void;
  onMapClick?: (lat: number, lng: number) => void;
  showRoute?: boolean;
  compact?: boolean;
  showLayerSwitcher?: boolean;
  ariaLabel?: string;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function InteractiveMap({
  centerLat,
  centerLng,
  zoom = 10,
  points,
  selectedId,
  onSelectPoint,
  onMapClick,
  showRoute = true,
  compact = false,
  showLayerSwitcher = false,
  ariaLabel = "Peta interaktif OpenStreetMap",
}: InteractiveMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletNS.Map | null>(null);
  const tileLayerRef = useRef<LeafletNS.TileLayer | null>(null);
  const layerGroupRef = useRef<LeafletNS.LayerGroup | null>(null);
  const leafletRef = useRef<typeof LeafletNS | null>(null);
  const onSelectRef = useRef(onSelectPoint);
  const onMapClickRef = useRef(onMapClick);
  const [mapReady, setMapReady] = useState(0);
  const [layerStyle, setLayerStyle] = useState<MapLayerStyle>("osm");

  useEffect(() => {
    onSelectRef.current = onSelectPoint;
  }, [onSelectPoint]);

  useEffect(() => {
    onMapClickRef.current = onMapClick;
  }, [onMapClick]);

  // Initialize Leaflet once and watch container resizes via ResizeObserver
  useEffect(() => {
    let active = true;
    let resizeObserver: ResizeObserver | null = null;

    async function initMap() {
      const container = containerRef.current;
      if (!container || mapRef.current) return;

      const L = await import("leaflet");
      if (!active || !containerRef.current) return;

      leafletRef.current = L;
      const map = L.map(containerRef.current, {
        center: [centerLat, centerLng],
        zoom,
        zoomControl: false,
        scrollWheelZoom: !compact,
        attributionControl: true,
      });

      const cfg = TILE_LAYERS.osm;
      tileLayerRef.current = L.tileLayer(cfg.url, {
        maxZoom: cfg.maxZoom,
        attribution: cfg.attribution,
      }).addTo(map);

      L.control.zoom({ position: "bottomright" }).addTo(map);

      map.on("click", (ev: LeafletNS.LeafletMouseEvent) => {
        if (onMapClickRef.current) {
          onMapClickRef.current(ev.latlng.lat, ev.latlng.lng);
        }
      });

      const group = L.layerGroup().addTo(map);
      mapRef.current = map;
      layerGroupRef.current = group;

      resizeObserver = new ResizeObserver(() => {
        map.invalidateSize({ animate: false });
      });
      resizeObserver.observe(containerRef.current);

      requestAnimationFrame(() => {
        if (active && mapRef.current) {
          mapRef.current.invalidateSize({ animate: false });
          setMapReady((v) => v + 1);
        }
      });
    }

    void initMap();

    return () => {
      active = false;
      resizeObserver?.disconnect();
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        tileLayerRef.current = null;
        layerGroupRef.current = null;
      }
    };
  }, [compact]); // eslint-disable-line react-hooks/exhaustive-deps

  // Switch tile layer style seamlessly without remounting the map
  useEffect(() => {
    const map = mapRef.current;
    const L = leafletRef.current;
    if (!map || !L || mapReady === 0) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    const cfg = TILE_LAYERS[layerStyle];
    tileLayerRef.current = L.tileLayer(cfg.url, {
      maxZoom: cfg.maxZoom,
      attribution: cfg.attribution,
    }).addTo(map);
    tileLayerRef.current.bringToBack();
  }, [layerStyle, mapReady]);

  // Draw markers, route polyline, and fit bounds
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    const L = leafletRef.current;
    if (!map || !group || !L || mapReady === 0) return;

    group.clearLayers();

    const routePts = points.filter((p) => p.kind !== "custom");
    const latLngs: Array<[number, number]> = routePts.map((p) => [p.lat, p.lng]);

    if (showRoute && latLngs.length >= 2) {
      L.polyline(latLngs, {
        color: "#0D47A1",
        weight: compact ? 2.5 : 3,
        dashArray: compact ? undefined : "7 7",
        opacity: 0.9,
      }).addTo(group);
    }

    points.forEach((pt) => {
      const isSelected = selectedId === pt.id;
      const isHub = pt.kind === "hub";
      const isCustom = pt.kind === "custom";

      const markerHtml = compact
        ? `<div style="
            width:${isHub ? 14 : 16}px;
            height:${isHub ? 14 : 16}px;
            border-radius:999px;
            background:${isHub ? "#2196F3" : "#0D47A1"};
            border:2.5px solid #FFFFFF;
            box-shadow:0 2px 6px rgba(10,31,61,0.35);
          "></div>`
        : isHub
          ? `<button type="button" title="${escapeHtml(pt.subtitle || pt.label)}" style="
              width:18px;
              height:18px;
              border-radius:999px;
              background:#0A1F3D;
              border:3px solid #FFFFFF;
              box-shadow:0 3px 10px rgba(10,31,61,0.38);
              cursor:pointer;
              transform:translate(-50%, -50%);
            "></button>`
          : isCustom
            ? `<button type="button" style="
                display:inline-flex;
                align-items:center;
                gap:4px;
                white-space:nowrap;
                padding:5px 10px;
                border-radius:999px;
                font-size:11px;
                font-weight:700;
                line-height:1;
                color:#FFFFFF;
                background:#2196F3;
                border:2px solid #FFFFFF;
                box-shadow:0 4px 12px rgba(13,71,161,0.35);
                cursor:pointer;
                transform:translate(-50%, -50%);
              ">${escapeHtml(pt.label)}</button>`
            : `<button type="button" style="
                display:inline-flex;
                align-items:center;
                gap:4px;
                white-space:nowrap;
                padding:5px 10px;
                border-radius:999px;
                font-size:11px;
                font-weight:700;
                line-height:1;
                color:${isSelected ? "#FFFFFF" : "#0D47A1"};
                background:${isSelected ? "#0D47A1" : "#FFFFFF"};
                border:2px solid ${isSelected ? "#FFFFFF" : "#D3E4F8"};
                box-shadow:0 3px 10px rgba(10,31,61,0.28);
                cursor:pointer;
                transform:translate(-50%, -50%);
              ">${escapeHtml(pt.label)}</button>`;

      const icon = L.divIcon({
        className: "tw-map-pin",
        html: markerHtml,
        iconSize: compact ? [16, 16] : [0, 0],
        iconAnchor: compact ? [8, 8] : [0, 0],
      });

      const marker = L.marker([pt.lat, pt.lng], { icon }).addTo(group);

      const safeTitle = escapeHtml(pt.label);
      const safeSub = pt.subtitle ? escapeHtml(pt.subtitle) : "";
      const priceLine =
        typeof pt.pricePerPax === "number"
          ? `<div style="margin-top:2px;font-weight:700;color:#0D47A1;">${escapeHtml(formatRupiah(pt.pricePerPax))} / pax</div>`
          : "";

      marker.bindPopup(
        `<div style="font-size:12px;line-height:1.35;">
          <div style="font-weight:700;">${safeTitle}</div>
          ${safeSub ? `<div style="color:#475D7A;font-size:11px;">${safeSub}</div>` : ""}
          ${priceLine}
        </div>`,
      );

      marker.on("click", () => {
        if (onSelectRef.current && !isHub) {
          onSelectRef.current(pt.id);
        }
      });
    });

    map.invalidateSize({ animate: false });
    const fitCoords: Array<[number, number]> = points.map((p) => [p.lat, p.lng]);
    if (fitCoords.length >= 2) {
      map.fitBounds(L.latLngBounds(fitCoords), {
        padding: compact ? [28, 28] : [56, 56],
        maxZoom: compact ? 10 : 12,
        animate: false,
      });
    } else if (fitCoords.length === 1) {
      map.setView(fitCoords[0], zoom, { animate: false });
    } else {
      map.setView([centerLat, centerLng], zoom, { animate: false });
    }
  }, [mapReady, points, selectedId, showRoute, compact, centerLat, centerLng, zoom]);

  const prevSelectedRef = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (compact || !selectedId || mapReady === 0) return;
    if (prevSelectedRef.current === undefined) {
      prevSelectedRef.current = selectedId;
      return;
    }
    if (prevSelectedRef.current === selectedId) return;
    prevSelectedRef.current = selectedId;
    const map = mapRef.current;
    if (!map) return;
    const target = points.find((p) => p.id === selectedId);
    if (target) {
      map.panTo([target.lat, target.lng], { animate: true, duration: 0.3 });
    }
  }, [mapReady, selectedId, compact, points]);

  return (
    <div
      className="relative h-full w-full bg-[#E6F2FF]"
      style={{ minHeight: compact ? "180px" : "420px" }}
    >
      <div
        ref={containerRef}
        role="region"
        aria-label={ariaLabel}
        className="h-full w-full"
        style={{ width: "100%", height: "100%", minHeight: compact ? "180px" : "420px" }}
      />

      {showLayerSwitcher ? (
        <div
          className="absolute bottom-3 left-3 z-[450] inline-flex rounded-xl border border-border-soft bg-white/95 p-1 shadow-md"
          role="group"
          aria-label="Pilih gaya peta"
        >
          {(Object.keys(TILE_LAYERS) as MapLayerStyle[]).map((key) => {
            const active = layerStyle === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setLayerStyle(key)}
                className={`min-h-8 rounded-lg px-2.5 text-[11px] font-bold transition-colors ${
                  active
                    ? "bg-brand-dark text-white"
                    : "text-ink-muted hover:bg-subtle hover:text-ink"
                }`}
              >
                {TILE_LAYERS[key].label}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
