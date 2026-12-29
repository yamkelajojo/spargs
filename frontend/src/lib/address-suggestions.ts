export interface AddressSuggestion {

  id: string

  address: string

  suburb: string

  city: string

  postalCode: string

  latitude: number

  longitude: number

  storeArea: 'Kokstad'

}



const SOUTH_AFRICA_BOUNDS = {

  minLatitude: -35,

  maxLatitude: -22,

  minLongitude: 16,

  maxLongitude: 33,

}



const KOKSTAD_BOUNDS = {

  minLatitude: -30.5875,

  maxLatitude: -30.5075,

  minLongitude: 29.384444,

  maxLongitude: 29.464444,

}



const KOKSTAD_DEFAULT = { latitude: -30.5472, longitude: 29.4244 }



/** Kokstad street locations sourced from OpenStreetMap. */

export const KOKSTAD_ADDRESS_CATALOG: AddressSuggestion[] = [

  {

    id: 'kok-1',

    address: 'Main Street, Kokstad, 4700',

    suburb: 'Kokstad',

    city: 'Kokstad',

    postalCode: '4700',

    latitude: -30.5480759,

    longitude: 29.4247842,

    storeArea: 'Kokstad',

  },

  {

    id: 'kok-2',

    address: 'Hope Street, Kokstad, 4700',

    suburb: 'Kokstad',

    city: 'Kokstad',

    postalCode: '4700',

    latitude: -30.5512952,

    longitude: 29.4251964,

    storeArea: 'Kokstad',

  },

  {

    id: 'kok-3',

    address: 'Railway Street, Kokstad, 4700',

    suburb: 'Kokstad',

    city: 'Kokstad',

    postalCode: '4700',

    latitude: -30.5586993,

    longitude: 29.4270179,

    storeArea: 'Kokstad',

  },

]



export function searchAddressSuggestions(query: string, limit = 6): AddressSuggestion[] {

  const q = query.trim().toLowerCase()

  if (!q) {

    return KOKSTAD_ADDRESS_CATALOG.slice(0, limit)

  }



  const tokens = q.split(/[\s,]+/).filter(Boolean)



  return KOKSTAD_ADDRESS_CATALOG.map((item) => {

    const haystack = `${item.address} ${item.suburb} ${item.city} ${item.postalCode} ${item.storeArea}`.toLowerCase()

    let score = 0

    if (haystack.startsWith(q)) score += 100

    if (item.address.toLowerCase().includes(q)) score += 50

    for (const token of tokens) {

      if (haystack.includes(token)) score += 20

    }

    return { item, score }

  })

    .filter((entry) => entry.score > 0)

    .sort((a, b) => b.score - a.score)

    .map((entry) => entry.item)

    .slice(0, limit)

}



export function resolveAddressCoordinates(

  addressText: string,

): { latitude: number; longitude: number } | null {

  const q = addressText.trim().toLowerCase()

  if (!q) return null



  const exact = KOKSTAD_ADDRESS_CATALOG.find((item) => item.address.toLowerCase() === q)

  if (exact) {

    return { latitude: exact.latitude, longitude: exact.longitude }

  }



  if (!/\b(kokstad|4700|greater kokstad)\b/i.test(q)) {

    return null

  }



  const streetMatch = KOKSTAD_ADDRESS_CATALOG.find((item) => {

    const streetPart = item.address.split(',')[0]?.trim().toLowerCase() ?? ''

    const streetWords = streetPart.replace(/^\d+\s*/, '')

    return streetWords.length >= 5 && q.includes(streetWords)

  })

  if (streetMatch) {

    return { latitude: streetMatch.latitude, longitude: streetMatch.longitude }

  }



  return KOKSTAD_DEFAULT

}



export function reverseResolveAddress(

  latitude: number,

  longitude: number,

): { address: string; label: string; latitude: number; longitude: number } {

  const inSouthAfricaBounds =

    latitude >= SOUTH_AFRICA_BOUNDS.minLatitude &&

    latitude <= SOUTH_AFRICA_BOUNDS.maxLatitude &&

    longitude >= SOUTH_AFRICA_BOUNDS.minLongitude &&

    longitude <= SOUTH_AFRICA_BOUNDS.maxLongitude

  const inKokstadBounds =

    latitude >= KOKSTAD_BOUNDS.minLatitude &&

    latitude <= KOKSTAD_BOUNDS.maxLatitude &&

    longitude >= KOKSTAD_BOUNDS.minLongitude &&

    longitude <= KOKSTAD_BOUNDS.maxLongitude



  let closest = KOKSTAD_ADDRESS_CATALOG[0]

  let bestDistSq = Number.POSITIVE_INFINITY



  for (const item of KOKSTAD_ADDRESS_CATALOG) {

    const dLat = item.latitude - latitude

    const dLng = item.longitude - longitude

    const distSq = dLat * dLat + dLng * dLng

    if (distSq < bestDistSq) {

      bestDistSq = distSq

      closest = item

    }

  }



  if (inSouthAfricaBounds && !inKokstadBounds) {

    return { address: 'Current location', label: 'Current location', latitude, longitude }

  }



  return {

    address: closest.address,

    label: closest.suburb || 'Home',

    latitude: inSouthAfricaBounds ? latitude : closest.latitude,

    longitude: inSouthAfricaBounds ? longitude : closest.longitude,

  }

}

