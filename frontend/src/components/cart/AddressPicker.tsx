'use client'

import { useCallback } from 'react'
import { MapPin } from '@/components/icons'
import { addressService, type AddressSearchResult } from '@/lib/address-service'
import Select from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import type { UserAddress } from '@/types'

interface AddressPickerProps {
  fulfilment: 'delivery' | 'pickup'
  selectedAddressId: number | 'new'
  savedAddresses: UserAddress[]
  addressesLoading: boolean
  deliveryAddress: string
  coords: { latitude: number; longitude: number; usedFallback: boolean } | null
  onAddressChange: (value: string) => void
  onSelectAddressId: (id: number | 'new') => void
  onUseCurrentLocation: () => void
  /** Fired when a typed-address suggestion is selected, with its resolved coords. */
  onSuggestionSelect: (coords: { latitude: number; longitude: number; usedFallback: boolean }) => void
  showSuggestions: boolean
  onToggleSuggestions: (show: boolean) => void
  onBlur: () => void
  /** Whether the "save this address" checkbox is checked. */
  saveAddress: boolean
  /** Label for the saved address. */
  addressLabel: string
  onSaveAddressChange: (checked: boolean) => void
  onAddressLabelChange: (value: string) => void
}

export function AddressPicker({
  fulfilment,
  selectedAddressId,
  savedAddresses,
  addressesLoading,
  deliveryAddress,
  coords,
  onAddressChange,
  onSelectAddressId,
  onUseCurrentLocation,
  onSuggestionSelect,
  showSuggestions,
  onToggleSuggestions,
  onBlur,
  saveAddress,
  addressLabel,
  onSaveAddressChange,
  onAddressLabelChange,
}: AddressPickerProps) {
  const searchResults: AddressSearchResult | null =
    showSuggestions && fulfilment === 'delivery' && selectedAddressId === 'new'
      ? addressService.search(deliveryAddress, 5)
      : null

  const handleAddressChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      onAddressChange(e.target.value)
      onToggleSuggestions(true)
    },
    [onAddressChange, onToggleSuggestions],
  )

  const handleSuggestionSelect = useCallback(
    (s: { address: string; latitude: number; longitude: number }) => {
      onAddressChange(s.address)
      onSelectAddressId('new')
      onToggleSuggestions(false)
      onSuggestionSelect({ latitude: s.latitude, longitude: s.longitude, usedFallback: false })
    },
    [onAddressChange, onSelectAddressId, onToggleSuggestions, onSuggestionSelect],
  )

  if (fulfilment === 'pickup') {
    return null
  }

  return (
    <>
      {savedAddresses.length > 0 || addressesLoading ? (
        <div>
          <label htmlFor="saved-address" className="block text-[11px] font-semibold tracking-wide text-gray-600 mb-1.5 uppercase">
            Deliver to
          </label>
          {addressesLoading ? (
            <div className="h-10 rounded-button bg-gray-100 animate-pulse" aria-hidden="true" />
          ) : (
            <Select
              id="saved-address"
              value={String(selectedAddressId)}
              onChange={(v: string) => onSelectAddressId(v === 'new' ? 'new' : Number(v))}
              options={[
                ...savedAddresses.map(a => ({
                  value: String(a.id),
                  label: `${a.label} — ${a.address}`,
                })),
                { value: 'new', label: 'Enter a new address…' },
              ]}
              placeholder={addressesLoading ? 'Loading stores…' : savedAddresses.length === 0 ? 'No saved addresses' : 'Select a saved address'}
            />
          )}
        </div>
      ) : null}

      {fulfilment === 'delivery' && selectedAddressId === 'new' && (
        <>
          <div>
            <label htmlFor="delivery-address" className="block text-[11px] font-semibold tracking-wide text-gray-600 mb-1.5 uppercase">
              Delivery Address
            </label>
            <div className="relative">
              <MapPin size={14} className="absolute left-3.5 top-3.5 text-gray-400" strokeWidth={1.75} />
              <textarea
                id="delivery-address"
                rows={2}
                value={deliveryAddress}
                onFocus={() => onToggleSuggestions(true)}
                onBlur={() => setTimeout(() => onToggleSuggestions(false), 180)}
                onChange={handleAddressChange}
                onBlurCapture={onBlur}
                className="w-full pl-10 pr-3.5 py-2.5 border border-gray-200 rounded-button text-[13px] focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none resize-none leading-relaxed"
                placeholder="Start typing a street in Kokstad"
              />
              <button
                type="button"
                onClick={onUseCurrentLocation}
                className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:text-primary-dark"
              >
                <MapPin size={13} />
                Use my current location
              </button>
              {showSuggestions && searchResults && searchResults.suggestions.length > 0 && (
                <div
                  role="listbox"
                  aria-label="Suggested delivery addresses"
                  className="absolute left-0 right-0 top-full mt-1 z-30 bg-white border border-gray-200 rounded-xl shadow-lg max-h-52 overflow-y-auto divide-y divide-gray-50"
                >
                  {searchResults.suggestions.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onMouseDown={ev => {
                        ev.preventDefault()
                        handleSuggestionSelect({ address: s.address, latitude: s.latitude, longitude: s.longitude })
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-gray-50 transition-colors flex items-start gap-2"
                    >
                      <MapPin size={13} className="text-primary mt-0.5 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-[12px] font-medium text-gray-900 truncate">{s.address}</p>
                        <p className="text-[10px] text-gray-400">Spargs {s.storeArea} delivery zone</p>
                      </div>
                    </button>
                  ))}
                  <p className="px-3 py-2 text-[10px] text-gray-500">
                    Map data <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="underline">© OpenStreetMap contributors</a>, ODbL 1.0
                  </p>
                </div>
              )}
            </div>
          </div>

          {coords && (
            <div className="text-[11px] text-gray-500 space-y-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <Checkbox
                  size="sm"
                  checked={saveAddress}
                  onChange={(e) => onSaveAddressChange(e.target.checked)}
                />
                Save this address for next time
              </label>
              {saveAddress && (
                <input
                  type="text"
                  value={addressLabel}
                  onChange={(e) => onAddressLabelChange(e.target.value)}
                  maxLength={50}
                  aria-label="Address label"
                  placeholder="Label (e.g. Home, Work)"
                  className="w-full px-3.5 py-2 border border-gray-200 rounded-button text-[12px] focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                />
              )}
            </div>
          )}
        </>
      )}
    </>
  )
}

export default AddressPicker
