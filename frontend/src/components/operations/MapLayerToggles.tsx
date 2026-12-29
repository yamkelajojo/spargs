'use client'

import { useState, useCallback, useEffect, useRef } from 'react'
import { MapPin, Route, BarChart3 } from '@/components/icons'

interface LayerToggle {
  id: string
  label: string
  icon: React.ElementType
  color: string
}

const LAYERS: LayerToggle[] = [
  { id: 'traffic', label: 'Traffic', icon: MapPin, color: '#F59E0B' },
  { id: 'routes', label: 'Routes', icon: Route, color: '#3B82F6' },
  { id: 'demand', label: 'Demand', icon: BarChart3, color: '#10B981' },
]

export interface MapLayerData {
  riders: Array<{
    rider_id: number
    name: string
    is_available: boolean
    latitude: number
    longitude: number
    recorded_at: string
    is_stale: boolean
  }>
  traffic: Array<{ lat: number; lng: number; count: number }>
  /**
   * One path per active delivery. `points` follow the road network (routed),
   * or the rider's recorded GPS trail when no router geometry was available -
   * never a straight line between two arbitrary points.
   */
  routes: Array<{
    rider_id: number
    order_id: number
    rider?: { lat: number; lng: number }
    points: Array<[number, number]>
    source: string
  }>
  demand: Array<{ lat: number; lng: number; count: number }>
}

interface MapLayerTogglesProps {
  map: any
  data: MapLayerData | null
  onToggle?: (layerId: string, active: boolean) => void
}

export default function MapLayerToggles({ map, data, onToggle }: MapLayerTogglesProps) {
  const [active, setActive] = useState<Set<string>>(new Set())
  const layersRef = useRef<Map<string, any>>(new Map())
  // Lets an in-flight Leaflet import bail out after unmount.
  const disposedRef = useRef(false)

  useEffect(() => {
    disposedRef.current = false
    return () => {
      disposedRef.current = true
      layersRef.current.forEach(layer => {
        try { map?.removeLayer(layer) } catch {}
      })
      layersRef.current.clear()
    }
  }, [map])

  const toggle = useCallback(async (layerId: string) => {
    const wasActive = active.has(layerId)

    // Keep the updater pure: map mutations happen below, never inside it.
    setActive(prev => {
      const next = new Set(prev)
      if (next.has(layerId)) next.delete(layerId)
      else next.add(layerId)
      return next
    })
    onToggle?.(layerId, !wasActive)

    if (!map) return

    if (wasActive) {
      const layer = layersRef.current.get(layerId)
      if (layer) {
        try { map.removeLayer(layer) } catch {}
        layersRef.current.delete(layerId)
      }
      return
    }

    if (!data) return
    const layer = await buildLayer(layerId, data)
    if (!layer || disposedRef.current || layersRef.current.has(layerId)) return
    try {
      layer.addTo(map)
      layersRef.current.set(layerId, layer)
    } catch {}
  }, [active, data, map, onToggle])

  // Late-data sync: layers toggled ON before map data arrives (or map ready)
  // render nothing — once data lands, (re)build every active layer. Toggling
  // already handles the immediate add/remove path; this effect covers the
  // async case and refreshes layers when data updates underneath them.
  useEffect(() => {
    if (!map || !data) return
    let cancelled = false

    void (async () => {
      for (const layerId of Array.from(active)) {
        const existing = layersRef.current.get(layerId)
        if (existing) {
          try { map.removeLayer(existing) } catch {}
          layersRef.current.delete(layerId)
        }
        const layer = await buildLayer(layerId, data)
        if (cancelled) return
        if (layer) {
          try {
            layer.addTo(map)
            layersRef.current.set(layerId, layer)
          } catch {}
        }
      }
    })()

    return () => { cancelled = true }
    // `active` intentionally excluded: the toggle callback owns that path.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, data])

  return (
    <div className="absolute top-3 right-3 z-20 flex flex-col gap-1">
      {LAYERS.map(layer => {
        const isActive = active.has(layer.id)
        const Icon = layer.icon
        return (
          <button
            key={layer.id}
            onClick={() => void toggle(layer.id)}
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium shadow-sm transition-colors ${
              isActive
                ? 'bg-white/95 backdrop-blur border text-gray-900'
                : 'bg-white/70 backdrop-blur border border-gray-200/50 text-gray-500 hover:bg-white/90'
            }`}
            style={isActive ? { borderColor: layer.color + '40', color: layer.color } : undefined}
          >
            <Icon size={12} />
            {layer.label}
          </button>
        )
      })}
    </div>
  )
}

async function buildLayer(layerId: string, data: MapLayerData): Promise<any> {
  // The app never publishes a global L (MapContainer imports Leaflet inside
  // its effect), so read it from the module instead of `window.L`.
  const mod = await import('leaflet')
  const L: any = (mod as any).default ?? mod

  const layer = L.layerGroup()

  const valid = (lat: number, lng: number) => Number.isFinite(lat) && Number.isFinite(lng)

  switch (layerId) {
    case 'traffic':
      if (data.traffic.length === 0) return null
      addHeat(L, layer, data.traffic, (share) =>
        share > 0.6 ? '#DC2626' : share > 0.3 ? '#F59E0B' : '#FCD34D'
      )
      return layer
    case 'routes': {
      if (data.routes.length === 0) return null
      data.routes.forEach((route) => {
        const latlngs = route.points.filter(([lat, lng]) => valid(lat, lng))
        // A path needs at least two points; a single ping is not a route.
        if (latlngs.length >= 2) {
          L.polyline(latlngs, {
            color: '#2563EB',
            weight: 4,
            opacity: 0.75,
            lineCap: 'round',
            // Dashed = recorded trail, solid = road-routed to the customer.
            dashArray: route.source === 'trail' ? '6 8' : undefined,
          }).addTo(layer)
        }
        if (route.rider && valid(route.rider.lat, route.rider.lng)) {
          L.circleMarker([route.rider.lat, route.rider.lng], {
            radius: 5,
            color: '#2563EB',
            fillColor: '#ffffff',
            fillOpacity: 1,
            weight: 2,
          }).addTo(layer)
        }
      })
      return layer
    }
    case 'demand':
      if (data.demand.length === 0) return null
      addHeat(L, layer, data.demand, (share) =>
        share > 0.66 ? '#DC2626' : share > 0.33 ? '#F59E0B' : '#10B981'
      )
      return layer
    default:
      return null
  }
}

/**
 * Approximate a density heat without a plugin: each cell is drawn as stacked,
 * low-opacity circles whose radius grows with its share of the maximum count,
 * so overlapping cells accumulate into a gradient. `palette` maps 0..1 to a
 * colour.
 */
function addHeat(
  L: any,
  layer: any,
  points: Array<{ lat: number; lng: number; count: number }>,
  palette: (share: number) => string,
): void {
  const max = Math.max(1, ...points.map((p) => p.count))
  const RINGS = 3
  points.forEach(({ lat, lng, count }) => {
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return
    const share = Math.max(0, Math.min(1, count / max))
    const color = palette(share)
    for (let ring = RINGS; ring >= 1; ring--) {
      L.circle([lat, lng], {
        radius: (180 + share * 1600) * (ring / RINGS),
        stroke: false,
        fillColor: color,
        fillOpacity: 0.09,
      }).addTo(layer)
    }
  })
}
