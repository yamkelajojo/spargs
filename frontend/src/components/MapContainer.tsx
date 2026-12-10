"use client";

import React, { useEffect, useRef, useState } from "react";
import "./MapContainer.css";
import { getTileProvider, tileLayerOptions } from "@/lib/mapTiles";
import { S_PATH, BAR_PATHS } from "@/brand/geometry";
import { brandTokens } from "@/brand/tokens";

export interface MapMarker {
  position: [number, number];
  popup?: string;
  tooltip?: string;
}

export interface MapContainerProps {
  center?: [number, number];
  zoom?: number;
  markers?: MapMarker[];
  className?: string;
  style?: React.CSSProperties;
  onMapReady?: (map: any) => void;
  fitBounds?: [number, number][];
}

export const KOKSTAD_CENTER: [number, number] = [-30.5472, 29.4244];
const DEFAULT_ZOOM = 12.5;

/**
 * Laravel serializes `decimal` columns as strings (stores.latitude is
 * "-30.5472000"), and Leaflet only rejects them at render time. Coerce at this
 * boundary so every map surface gets its pins and bounds.
 */
function toLatLng(point: readonly (number | string)[]): [number, number] | null {
  if (!Array.isArray(point) || point.length < 2) return null;
  const latitude = Number(point[0]);
  const longitude = Number(point[1]);
  return Number.isFinite(latitude) && Number.isFinite(longitude)
    ? [latitude, longitude]
    : null;
}

/**
 * Spargs-branded store pin: navy teardrop, white locator disc, and the Spargs
 * S over sunrise-orange horizon bars. Replaces Leaflet's default blue marker
 * on every map surface. Geometry and colours come from the canonical brand
 * module so `brand:check` can detect drift.
 */
function spargsPinIcon(L: any) {
  return L.divIcon({
    className: "spargs-map-pin",
    html: `
      <svg width="30" height="40" viewBox="0 0 36 48" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Spargs store location">
        <path d="M18 1C8.6 1 1 8.6 1 18c0 5.5 3.2 11.6 6.4 16.4 3.3 5 6.9 9 8.9 11 .9.9 2.5.9 3.4 0 2-2 5.6-6 8.9-11C31.8 29.6 35 23.5 35 18 35 8.6 27.4 1 18 1z"
          fill="${brandTokens.colors.primary}" stroke="${brandTokens.colors.white}" stroke-width="2"/>
        <circle cx="18" cy="17" r="10.5" fill="${brandTokens.colors.white}"/>
        <g transform="translate(10.5 12.98) scale(0.0536)">
          ${BAR_PATHS.map((d) => `<path d="${d}" fill="${brandTokens.colors.orange}" opacity="0.55"/>`).join("")}
          <path d="${S_PATH}" fill="${brandTokens.colors.primary}"/>
        </g>
      </svg>`,
    iconSize: [30, 40],
    iconAnchor: [15, 40],
    popupAnchor: [0, -38],
    tooltipAnchor: [0, -34],
  });
}

export default function MapContainer({
  center = KOKSTAD_CENTER,
  zoom = DEFAULT_ZOOM,
  markers = [],
  className = "",
  style,
  onMapReady,
  fitBounds,
}: MapContainerProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const leafletRef = useRef<any>(null);
  const initializedRef = useRef(false);
  // The map is initialised once on mount with the mount-time center/zoom;
  // later prop changes are handled by the separate view-sync effects below.
  const initialPropsRef = useRef({ center, zoom, onMapReady });
  initialPropsRef.current = { center, zoom, onMapReady };
  // Set when the component unmounts while the leaflet chunk is still being
  // imported — the pending init must not attach a map to a detached element.
  const disposedRef = useRef(false);
  // True when map tiles cannot be fetched (offline / blocked hosts): the map
  // would otherwise be a silent black rectangle with no explanation.
  const [tilesUnavailable, setTilesUnavailable] = useState(false);
  // Flips once the Leaflet chunk has imported and the map instance exists.
  // Marker/fitBounds effects depend on it: data that arrives BEFORE the map
  // is ready would otherwise be dropped forever (the effect bails on a null
  // map and its props never change again) — pins silently missing.
  const [mapReady, setMapReady] = useState(false);

  useEffect(() => {
    const el = mapRef.current;
    if (!el || initializedRef.current) return;
    initializedRef.current = true;
    disposedRef.current = false;
    const mapEl = el;
    const {
      center: initialCenter,
      zoom: initialZoom,
      onMapReady: initialOnMapReady,
    } = initialPropsRef.current;

    let map: any = null;
    let cancelled = false;

    async function initMap() {
      const L = await import("leaflet");
      if (cancelled || !mapEl.isConnected) return;
      leafletRef.current = L;

      if ((mapEl as any)._leaflet_id != null) {
        try {
          delete (mapEl as any)._leaflet_id;
        } catch {}
      }

      try {
        map = L.map(mapEl, {
          center: initialCenter,
          zoom: initialZoom,
          zoomControl: true,
          attributionControl: true,
        });
      } catch {
        return;
      }

      // Resolved per mount (not at module scope) so the provider follows the
      // environment the app actually boots in — and so an operator can add a
      // token without a rebuild touching this component.
      const provider = getTileProvider();

      const tileLayer = L.tileLayer(provider.url, tileLayerOptions(provider));

      // Graceful degradation: if tiles keep failing (offline, blocked hosts,
      // firewall) say so on the map instead of leaving a black rectangle.
      let tileErrors = 0;
      let tilesLoaded = 0;
      tileLayer.on("tileerror", () => {
        tileErrors += 1;
        if (tileErrors >= 3 && tilesLoaded === 0) setTilesUnavailable(true);
      });
      tileLayer.on("tileload", () => {
        tilesLoaded += 1;
        setTilesUnavailable(false);
      });

      tileLayer.addTo(map);

      if (cancelled || disposedRef.current) {
        // Unmounted while the chunk was loading — tear down immediately.
        try {
          map.remove();
        } catch {}
        return;
      }
      mapInstance.current = map;
      setMapReady(true);

      map!.whenReady(() => {
        setTimeout(() => {
          try {
            if (!cancelled) map!.invalidateSize();
          } catch {}
        }, 100);
      });

      if (initialOnMapReady) initialOnMapReady(map);
    }

    initMap();

    return () => {
      cancelled = true;
      disposedRef.current = true;
      if (map) {
        try {
          map.remove();
        } catch {}
        map = null;
      }
      if (mapInstance.current) {
        try {
          mapInstance.current.remove();
        } catch {}
        mapInstance.current = null;
      }
      setMapReady(false);
      initializedRef.current = false;
    };
  }, []);

  useEffect(() => {
    const L = leafletRef.current;
    const map = mapInstance.current;
    if (!L || !map) return;

    markersRef.current.forEach((m) => {
      try {
        map.removeLayer(m);
      } catch {}
    });
    markersRef.current = [];

    markers.forEach(({ position, popup, tooltip }) => {
      const latLng = toLatLng(position);
      if (!latLng) {
        return;
      }
      try {
        const marker = L.marker(latLng, { icon: spargsPinIcon(L) }).addTo(
          map,
        );
        if (popup) marker.bindPopup(popup);
        if (tooltip) marker.bindTooltip(tooltip);
        markersRef.current.push(marker);
      } catch {}
    });
  }, [markers, mapReady]);

  useEffect(() => {
    const map = mapInstance.current;
    if (!map || !fitBounds || fitBounds.length === 0) return;
    try {
      const validBounds = fitBounds
        .map((pt) => toLatLng(pt))
        .filter((pt): pt is [number, number] => pt !== null);
      if (validBounds.length > 0) {
        map.fitBounds(validBounds, { padding: [50, 50] });
      }
    } catch {}
  }, [fitBounds, mapReady]);

  useEffect(() => {
    const container = mapRef.current;
    const map = mapInstance.current;
    if (!container || !map) return;

    const refreshMap = () => {
      try {
        requestAnimationFrame(() => {
          map.invalidateSize({ pan: false, animate: false });
        });
      } catch {
        // Ignore map teardown races during unmount.
      }
    };

    refreshMap();

    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => refreshMap())
        : null;

    if (resizeObserver) resizeObserver.observe(container);
    window.addEventListener("resize", refreshMap);

    return () => {
      resizeObserver?.disconnect();
      window.removeEventListener("resize", refreshMap);
    };
  }, [mapReady]);

  return (
    <div ref={mapRef} className={`MapContainer ${className}`} style={style}>
      {tilesUnavailable && (
        <div
          role="status"
          className="pointer-events-none absolute inset-0 z-[500] flex items-center justify-center bg-[#090B10]/70 px-6 text-center"
        >
          <p className="text-sm text-slate-300">
            Map unavailable right now — check your connection. Store details are
            listed below.
          </p>
        </div>
      )}
    </div>
  );
}
