import {
  searchAddressSuggestions,
  resolveAddressCoordinates,
  reverseResolveAddress,
  type AddressSuggestion,
} from './address-suggestions'

import { getDeliveryCoords, type DeliveryCoords } from './delivery-coords'

/** Result of searching Kokstad address suggestions for a query string. */
export interface AddressSearchResult {
  suggestions: AddressSuggestion[]
  query: string
}

/** Result of resolving an address string to coordinates. */
export interface AddressResolution {
  latitude: number
  longitude: number
  exact: boolean
}

/** Result of reverse-resolving coordinates to an address. */
export interface ReverseAddressResult {
  address: string
  label: string
  latitude: number
  longitude: number
  kokstad: boolean
}

/** Result of attempting a device location fix. */
export interface DeviceLocationResult {
  coords: DeliveryCoords
  address: ReverseAddressResult | null
  error: string | null
}

export class AddressService {
  /**
   * Search Kokstad address suggestions. Fail-closed: never returns
   * non-Kokstad streets. Empty query returns the top of the catalog.
   */
  search(query: string, limit = 5): AddressSearchResult {
    const suggestions = searchAddressSuggestions(query, limit)
    return { suggestions, query }
  }

  /**
   * Resolve an address string to coordinates. Returns null when the address
   * cannot be pinned to a Kokstad street — callers must prompt for a
   * suggestion or device location instead of silently falling back to CBD.
   */
  resolve(addressText: string): AddressResolution | null {
    const resolved = resolveAddressCoordinates(addressText)
    if (!resolved) return null
    return { latitude: resolved.latitude, longitude: resolved.longitude, exact: true }
  }

  /** Reverse-resolve coordinates to an address, flagging out-of-Kokstad fixes. */
  reverse(latitude: number, longitude: number): ReverseAddressResult {
    const resolved = reverseResolveAddress(latitude, longitude)
    return {
      address: resolved.address,
      label: resolved.label,
      latitude: resolved.latitude,
      longitude: resolved.longitude,
      kokstad: resolved.address !== 'Current location',
    }
  }

  /**
   * Attempt a device location fix with a 5s timeout, falling back to Kokstad
   * CBD. Never blocks ordering on GPS.
   */
  async deviceLocation(): Promise<DeviceLocationResult> {
    try {
      const fix = await getDeliveryCoords()
      const address = this.reverse(fix.latitude, fix.longitude)
      return { coords: fix, address, error: null }
    } catch {
      const fallback = { ...{ latitude: -30.5472, longitude: 29.4244 }, usedFallback: true }
      const address = this.reverse(fallback.latitude, fallback.longitude)
      return { coords: fallback, address, error: 'Could not get your location. Choose a Kokstad suggestion instead.' }
    }
  }
}

export const addressService = new AddressService()
