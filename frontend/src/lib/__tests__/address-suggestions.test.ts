import { describe, it, expect } from 'vitest'

import {

  KOKSTAD_ADDRESS_CATALOG,

  searchAddressSuggestions,

  resolveAddressCoordinates,

  reverseResolveAddress,

} from '../address-suggestions'

import { decodePolyline, encodePolyline, buildSyntheticRoadGeometry } from '../polyline'



describe('address-suggestions & synthetic road geometry (White-Box Coverage: Statement, Branch, Condition, Path & Loop)', () => {

  describe('searchAddressSuggestions', () => {

    it('returns the first N catalog items when query is empty or whitespace (empty-query branch + limit boundaries)', () => {

      expect(searchAddressSuggestions('')).toHaveLength(3)

      expect(searchAddressSuggestions('   ', 3)).toHaveLength(3)

      expect(searchAddressSuggestions('', 0)).toEqual([])

      expect(searchAddressSuggestions('', 1)[0].id).toBe(KOKSTAD_ADDRESS_CATALOG[0].id)

    })



    it('scores haystack prefix highest, address substring second, and token matches third (all scoring branches)', () => {

      const prefixResults = searchAddressSuggestions('main street')

      expect(prefixResults.length).toBeGreaterThan(0)

      expect(prefixResults[0].address).toContain('Main Street')



      // Substring match inside address without haystack prefix

      const substringResults = searchAddressSuggestions('railway street')

      expect(substringResults.some((a) => a.address.includes('Railway Street'))).toBe(true)



      const multiToken = searchAddressSuggestions('kokstad 4700')

      expect(multiToken.length).toBeGreaterThan(0)

      expect(multiToken[0].city).toBe('Kokstad')

    })



    it('returns an empty array when no token matches (score === 0 filter branch)', () => {

      expect(searchAddressSuggestions('durban')).toEqual([])

      expect(searchAddressSuggestions('zzzz-no-such-street-99999')).toEqual([])

    })

  })



  describe('resolveAddressCoordinates', () => {

    it('resolves exact catalog match (Branch 1)', () => {

      const target = KOKSTAD_ADDRESS_CATALOG[0]

      expect(resolveAddressCoordinates(target.address)).toEqual({

        latitude: target.latitude,

        longitude: target.longitude,

      })

    })



    it('resolves street-level catalog match when street words >= 5 chars are present (Branch 2)', () => {

      const target = KOKSTAD_ADDRESS_CATALOG.find((a) => a.address.includes('Main Street'))!

      expect(resolveAddressCoordinates('Main Street, Kokstad')).toEqual({

        latitude: target.latitude,

        longitude: target.longitude,

      })

    })



    it('resolves Kokstad keyword matches to the flagship delivery zone', () => {

      expect(resolveAddressCoordinates('Kokstad, KwaZulu-Natal')).toEqual({

        latitude: -30.5472,

        longitude: 29.4244,

      })

      expect(resolveAddressCoordinates('Main Street, Durban')).toBeNull()

    })



    it('does not assign coordinates to an unknown address or borrow unrelated GPS', () => {

      expect(resolveAddressCoordinates('Unknown Place')).toBeNull()

      expect(resolveAddressCoordinates('Unknown Place, Kokstad')).toEqual({

        latitude: -30.5472,

        longitude: 29.4244,

      })

    })

  })



  describe('reverseResolveAddress', () => {

    it('resolves a nearby Kokstad street and preserves its GPS coordinates', () => {

      const res = reverseResolveAddress(-30.548, 29.4247)

      expect(res.address).toContain('Main Street')

      expect(res.label).toBe('Kokstad')

      expect(res.latitude).toBe(-30.548)

      expect(res.longitude).toBe(29.4247)

    })



    it('does not label a GPS fix outside Kokstad as a Kokstad street', () => {

      const res = reverseResolveAddress(-29.828, 31.014)

      expect(res.address).toBe('Current location')

      expect(res.label).toBe('Current location')

      expect(res.latitude).toBe(-29.828)

      expect(res.longitude).toBe(31.014)

    })



    it('snaps coordinates to the closest catalog address when GPS fix is outside South African bounds (inSouthAfricaBounds = false)', () => {

      const res = reverseResolveAddress(51.5074, -0.1278) // London

      expect(res.address).toBe(KOKSTAD_ADDRESS_CATALOG[0].address)

      expect(res.label).toBe('Kokstad')

      expect(res.latitude).toBeGreaterThanOrEqual(-30.6)

      expect(res.latitude).toBeLessThanOrEqual(-30.5)

    })

  })



  describe('encodePolyline & buildSyntheticRoadGeometry', () => {

    it('encodes and decodes empty, single-point, and multi-point coordinates with positive and negative deltas', () => {

      expect(encodePolyline([])).toBe('')

      expect(decodePolyline('')).toEqual([])



      const pts = [

        { lat: -30.5480759, lng: 29.4247842 },

        { lat: -30.5512952, lng: 29.4251964 },

        { lat: -30.5586993, lng: 29.4270179 },

      ]

      const encoded = encodePolyline(pts)

      const decoded = decodePolyline(encoded)

      expect(decoded).toHaveLength(3)

      expect(decoded[0].lat).toBeCloseTo(-30.5480759, 4)

      expect(decoded[2].lng).toBeCloseTo(29.4270179, 4)

    })



    it('builds a 17-point curved road polyline and offsets identical start/end coordinates', () => {

      const normal = decodePolyline(buildSyntheticRoadGeometry(-30.5480759, 29.4247842, -30.5586993, 29.4270179))

      expect(normal).toHaveLength(17)

      expect(normal[0].lat).toBeCloseTo(-30.5480759, 4)

      expect(normal[16].lat).toBeCloseTo(-30.5586993, 4)



      const degenerate = decodePolyline(buildSyntheticRoadGeometry(-30.5480759, 29.4247842, -30.5480759, 29.4247842))

      expect(degenerate).toHaveLength(17)

      expect(Math.abs(degenerate[16].lat - degenerate[0].lat)).toBeGreaterThan(0.01)

    })

  })

})

