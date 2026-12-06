"use client";

import React, { useEffect, useRef, useState } from "react";
import "./MapContainer.css";
import { getTileProvider, tileLayerOptions } from "@/lib/mapTiles";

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
 * The canonical Spargs S and horizon bars (from `brand/geometry.ts`).
 * Inlined so Leaflet's divIcon HTML carries the real brand mark rather than a
 * generic pin glyph.
 */
const SPARGS_S =
  "M249 12 C226 4 199 0 168 0 C123 0 82 7 55 22 C34 34 25 49 28 64 C31 79 49 87 84 96 C114 103 128 108 126 117 C124 128 103 134 72 134 C42 134 18 127 2 115 L0 138 C19 146 47 150 80 150 C126 150 168 142 197 126 C222 112 234 96 229 81 C224 66 201 57 167 48 C139 40 126 34 128 26 C130 18 150 14 176 14 C205 14 231 22 249 34 L274 14 Z";
const SPARGS_BARS = [
  "M80 7 L200 7 C201.5 7 203 8.5 203 10 C203 11.5 201.5 13 200 13 L80 13 C78.5 13 77 11.5 77 10 C77 8.5 78.5 7 80 7 Z",
  "M42 30 L238 30 C239.5 30 241 31.5 241 33 C241 34.5 239.5 36 238 36 L42 36 C40.5 36 39 34.5 39 33 C39 31.5 40.5 30 42 30 Z",
  "M26 53 L254 53 C255.5 53 257 54.5 257 56 C257 57.5 255.5 59 254 59 L26 59 C24.5 59 23 57.5 23 56 C23 54.5 24.5 53 26 53 Z",
  "M20 76 L260 76 C261.5 76 263 77.5 263 79 C263 80.5 261.5 82 260 82 L20 82 C18.5 82 17 80.5 17 79 C17 77.5 18.5 76 20 76 Z",
  "M34 99 L246 99 C247.5 99 249 100.5 249 102 C249 103.5 247.5 105 246 105 L34 105 C32.5 105 31 103.5 31 102 C31 100.5 32.5 99 34 99 Z",
  "M73 122 L207 122 C208.5 122 210 123.5 210 125 C210 126.5 208.5 128 207 128 L73 128 C71.5 128 70 126.5 70 125 C70 123.5 71.5 122 73 122 Z",
];

/**
 * Spargs-branded store pin: navy teardrop, white locator disc, and the Spargs
 * S over sunrise-orange horizon bars. Replaces Leaflet's default blue marker
 * on every map surface.
 */
function spargsPinIcon(L: any) {
  return L.divIcon({
    className: "spargs-map-pin",
    html: `
      <svg width="30" height="40" viewBox="0 0 36 48" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Spargs store location">
        <path d="M18 1C8.6 1 1 8.6 1 18c0 5.5 3.2 11.6 6.4 16.4 3.3 5 6.9 9 8.9 11 .9.9 2.5.9 3.4 0 2-2 5.6-6 8.9-11C31.8 29.6 35 23.5 35 18 35 8.6 27.4 1 18 1z"
          fill="#00468B" stroke="#ffffff" stroke-width="2"/>
        <circle cx="18" cy="17" r="10.5" fill="#ffffff"/>
        <g transform="translate(10.5 12.98) scale(0.0536)">
          ${SPARGS_BARS.map((d) => `<path d="${d}" fill="#F37021" opacity="0.55"/>`).join("")}
          <path d="${SPARGS_S}" fill="#00468B"/>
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
      if (!Array.isArray(position) || position.length < 2 || !Number.isFinite(position[0]) || !Number.isFinite(position[1])) {
        return;
      }
      try {
        const marker = L.marker(position, { icon: spargsPinIcon(L) }).addTo(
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
      const validBounds = fitBounds.filter(
        (pt) => Array.isArray(pt) && pt.length >= 2 && Number.isFinite(pt[0]) && Number.isFinite(pt[1]),
      );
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
