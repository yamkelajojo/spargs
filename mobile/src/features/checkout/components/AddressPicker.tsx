import { View, Text, TextInput, Linking } from 'react-native';
import { MapPin } from '../../../components/shared/AppIcons';
import { TactilePressable } from '../../../components/shared/TactilePressable';
import { CrashCascadeIn } from '../../../components/shared/CrashCascadeIn';
import { FadeSlideIn } from '../../../components/shared/FadeSlideIn';
import { useTheme } from '../../../theme';
import { brand } from '../../../theme/colors';
import { semanticSpacing, semanticRadius } from '../../../theme/spacing';
import { fontWeight } from '../../../theme/typography';
import { copy } from '../../../lib/strings';
import type { ApiUserAddress } from '../../../lib/types';
import type { AddressSuggestion } from '../../../lib/addressSuggestions';

interface AddressPickerProps {
  isPickup: boolean;
  usingSavedAddress: boolean;
  selectedAddressId: number | 'new';
  savedAddresses: ApiUserAddress[];
  address: string;
  locating: boolean;
  onAddressChange: (val: string) => void;
  onAddressFocus: () => void;
  onSelectSavedAddress: (id: number) => void;
  onSelectNewAddress: () => void;
  onUseCurrentLocation: () => void;
  onSelectSuggestion: (suggestion: AddressSuggestion) => void;
  addressSuggestions: AddressSuggestion[];
}

export function AddressPicker({
  isPickup,
  usingSavedAddress,
  selectedAddressId,
  savedAddresses,
  address,
  locating,
  onAddressChange,
  onAddressFocus,
  onSelectSavedAddress,
  onSelectNewAddress,
  onUseCurrentLocation,
  onSelectSuggestion,
  addressSuggestions,
}: AddressPickerProps) {
  const theme = useTheme();

  const showInput = !isPickup && !usingSavedAddress;

  const activeSavedAddress = usingSavedAddress
    ? savedAddresses.find((a) => a.id === selectedAddressId) ?? null
    : null;

  return (
    <View style={{ paddingHorizontal: semanticSpacing.screenPadding, gap: 14 }}>
      {!isPickup && savedAddresses.length > 0 && (
        <View
          style={{
            backgroundColor: theme.colors.surface.primary,
            borderRadius: semanticRadius.card,
            padding: 14,
            gap: 10,
            borderWidth: 1,
            borderColor: theme.colors.border.subtle,
          }}
        >
          <Text style={{ fontWeight: fontWeight.bold, color: theme.colors.text.primary, fontSize: 13, letterSpacing: -0.2 }}>
            Deliver to
          </Text>
          {savedAddresses.map((savedOpt, idx) => {
            const active = selectedAddressId === savedOpt.id;
            return (
              <CrashCascadeIn key={savedOpt.id} index={idx}>
                <TactilePressable
                  onPress={() => onSelectSavedAddress(savedOpt.id)}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 10,
                    padding: 12,
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: active ? theme.colors.accent.primary : theme.colors.border.subtle,
                    backgroundColor: active ? theme.colors.accent.soft : 'transparent',
                  }}
                >
                  {active ? (
                    <MapPin size={16} color={theme.colors.accent.foreground} />
                  ) : (
                    <MapPin size={16} color={theme.colors.text.secondary} />
                  )}
                  <View style={{ flex: 1 }}>
                    <Text
                      style={{
                        fontWeight: '600',
                        color: theme.colors.text.primary,
                        fontSize: 12,
                      }}
                    >
                      {savedOpt.label}{savedOpt.is_default ? ' · Default' : ''}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={{ color: theme.colors.text.secondary, fontSize: 11, marginTop: 2 }}
                    >
                      {savedOpt.address}
                    </Text>
                  </View>
                </TactilePressable>
              </CrashCascadeIn>
            );
          })}
          <TactilePressable
            onPress={onSelectNewAddress}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
              padding: 12,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: selectedAddressId === 'new' ? theme.colors.accent.primary : theme.colors.border.subtle,
            }}
          >
            <MapPin
              size={16}
              color={selectedAddressId === 'new' ? theme.colors.accent.foreground : theme.colors.text.secondary}
            />
            <Text style={{ fontWeight: '600', color: theme.colors.text.primary, fontSize: 12 }}>
              Enter a new address
            </Text>
          </TactilePressable>
        </View>
      )}

      {showInput && (
        <FadeSlideIn delay={200} distance={8}>
          <View style={{ gap: 8 }}>
            <Text
              style={{
                fontWeight: '600',
                color: theme.colors.text.primary,
                fontSize: 11,
                letterSpacing: 0.5,
                textTransform: 'uppercase',
              }}
            >
              {copy.checkout.deliveryAddress}
            </Text>
            <TextInput
              value={address}
              onChangeText={onAddressChange}
              onFocus={onAddressFocus}
              placeholder={copy.checkout.deliveryAddressPlaceholder}
              placeholderTextColor={theme.colors.text.tertiary}
              multiline
              style={{
                backgroundColor: theme.colors.surface.primary,
                borderRadius: 12,
                paddingHorizontal: 14,
                paddingVertical: 12,
                color: theme.colors.text.primary,
                fontSize: 13,
                minHeight: 56,
                borderWidth: 1,
                borderColor: theme.colors.border.subtle,
                textAlignVertical: 'top',
              }}
            />
            <TactilePressable
              onPress={onUseCurrentLocation}
              disabled={locating}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                alignSelf: 'flex-start',
                paddingVertical: 6,
                opacity: locating ? 0.6 : 1,
              }}
            >
              <MapPin size={14} color={theme.colors.accent.foreground} />
              <Text style={{ color: theme.colors.accent.foreground, fontWeight: '600', fontSize: 11 }}>
                {locating ? 'Locating…' : 'Use my current location'}
              </Text>
            </TactilePressable>
            {addressSuggestions.length > 0 && (
              <View
                style={{
                  backgroundColor: theme.colors.surface.primary,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: theme.colors.border.subtle,
                  overflow: 'hidden',
                }}
              >
                <Text
                  style={{
                    paddingHorizontal: 12,
                    paddingTop: 8,
                    paddingBottom: 4,
                    fontSize: 10,
                    fontWeight: '700',
                    color: theme.colors.text.tertiary,
                    letterSpacing: 0.4,
                    textTransform: 'uppercase',
                  }}
                >
                  Suggested Delivery Addresses
                </Text>
                {addressSuggestions.map((suggestion) => (
                  <TactilePressable
                    key={suggestion.id}
                    onPress={() => onSelectSuggestion(suggestion)}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 8,
                      paddingHorizontal: 12,
                      paddingVertical: 10,
                      borderTopWidth: 1,
                      borderTopColor: theme.colors.border.subtle,
                    }}
                  >
                    <MapPin size={14} color={theme.colors.accent.foreground} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 12, fontWeight: '600', color: theme.colors.text.primary }}>
                        {suggestion.label}
                      </Text>
                      <Text style={{ fontSize: 11, color: theme.colors.text.secondary }} numberOfLines={1}>
                        {suggestion.address}
                      </Text>
                    </View>
                  </TactilePressable>
                ))}
                <Text
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    fontSize: 10,
                    color: theme.colors.text.tertiary,
                  }}
                >
                  Map data{' '}
                  <Text
                    accessibilityRole="link"
                    onPress={() => Linking.openURL('https://www.openstreetmap.org/copyright')}
                    style={{ textDecorationLine: 'underline' }}
                  >
                    © OpenStreetMap contributors
                  </Text>
                  , ODbL 1.0
                </Text>
              </View>
            )}
          </View>
        </FadeSlideIn>
      )}

      {activeSavedAddress && (
        <View style={{ paddingHorizontal: semanticSpacing.screenPadding }}>
          <Text style={{ color: theme.colors.text.tertiary, fontSize: 12, lineHeight: 16 }}>
            {activeSavedAddress.address}
          </Text>
        </View>
      )}
    </View>
  );
}
