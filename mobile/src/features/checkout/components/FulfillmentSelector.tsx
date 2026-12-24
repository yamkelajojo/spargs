import { useEffect, useState } from 'react';
import { View, Text } from 'react-native';
import { ShoppingBag, MapPin } from '../../../components/shared/AppIcons';
import { TactilePressable } from '../../../components/shared/TactilePressable';
import { CrashCascadeIn } from '../../../components/shared/CrashCascadeIn';
import { useTheme } from '../../../theme';
import { semanticSpacing, semanticRadius } from '../../../theme/spacing';
import { fontWeight } from '../../../theme/typography';
import type { ApiStore } from '../../../lib/types';

interface FulfillmentSelectorProps {
  fulfilment: 'delivery' | 'pickup';
  onFulfilmentChange: (key: 'delivery' | 'pickup') => void;
  selectedStoreId: number | null;
  onStoreSelect: (id: number) => void;
  stores: ApiStore[];
  eligibleStores: ApiStore[];
  isPickup: boolean;
  validationState: 'idle' | 'validating' | 'error' | 'success';
  fulfillmentStore: { id: number; name: string; address: string } | null;
  fulfillmentError: string | null;
}

export function FulfillmentSelector({
  fulfilment,
  onFulfilmentChange,
  selectedStoreId,
  onStoreSelect,
  stores,
  eligibleStores,
  isPickup,
  validationState,
  fulfillmentStore,
  fulfillmentError,
}: FulfillmentSelectorProps) {
  const theme = useTheme();

  return (
    <View style={{ paddingHorizontal: semanticSpacing.screenPadding, gap: 14 }}>
      {/* Fulfillment method: delivery or pickup */}
      <View
        style={{
          flexDirection: 'row',
          backgroundColor: theme.colors.surface.elevated,
          borderRadius: 999,
          padding: 3,
          gap: 3,
          borderWidth: 1,
          borderColor: theme.colors.border.subtle,
        }}
      >
        {(['delivery', 'pickup'] as const).map((opt) => {
          const active = fulfilment === opt;
          const Icon = opt === 'delivery' ? MapPin : ShoppingBag;
          return (
            <TactilePressable
              key={opt}
              onPress={() => onFulfilmentChange(opt)}
              style={{
                flex: 1,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                paddingVertical: 10,
                borderRadius: 999,
                backgroundColor: active ? theme.colors.surface.primary : 'transparent',
                borderWidth: 1,
                borderColor: active ? theme.colors.border.subtle : 'transparent',
              }}
            >
              <Icon
                size={14}
                color={active ? theme.colors.accent.foreground : theme.colors.text.secondary}
                strokeWidth={active ? 2.2 : 1.8}
              />
              <Text
                style={{
                  fontWeight: active ? fontWeight.bold : fontWeight.semibold,
                  fontSize: 12,
                  letterSpacing: 0.2,
                  color: active ? theme.colors.text.primary : theme.colors.text.secondary,
                }}
              >
                {opt}
              </Text>
            </TactilePressable>
          );
        })}
      </View>

      {isPickup && (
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
          <Text style={{ fontWeight: fontWeight.bold, color: theme.colors.text.primary, letterSpacing: -0.2, fontSize: 13 }}>
            Collect from
          </Text>
          {eligibleStores.length === 0 ? (
            <Text style={{ color: theme.colors.text.secondary, fontSize: 12, lineHeight: 16 }}>
              No stores are available for this collection right now.
            </Text>
          ) : (
            eligibleStores.map((storeOpt, idx) => {
              const active = storeOpt.id === selectedStoreId;
              return (
                <CrashCascadeIn key={storeOpt.id} index={idx}>
                  <TactilePressable
                    onPress={() => onStoreSelect(storeOpt.id)}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 10,
                      padding: 12,
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: active ? theme.colors.accent.primary : theme.colors.border.subtle,
                      backgroundColor: active ? theme.colors.accent.soft : theme.colors.surface.primary,
                    }}
                  >
                    {active ? (
                      <ShoppingBag size={16} color={theme.colors.accent.foreground} strokeWidth={2.2} />
                    ) : (
                      <ShoppingBag size={16} color={theme.colors.text.secondary} />
                    )}
                    <View style={{ flex: 1 }}>
                      <Text
                        style={{
                          fontWeight: fontWeight.semibold,
                          color: theme.colors.text.primary,
                          fontSize: 13,
                          letterSpacing: -0.1,
                        }}
                      >
                        {storeOpt.name}
                      </Text>
                      <Text style={{ color: theme.colors.text.secondary, fontSize: 11, marginTop: 2 }}>
                        {storeOpt.address}
                      </Text>
                    </View>
                  </TactilePressable>
                </CrashCascadeIn>
              );
            })
          )}
          <Text style={{ color: theme.colors.text.tertiary, fontSize: 10, lineHeight: 13 }}>
            We'll pack your order ready for collection — no delivery fee.
          </Text>
        </View>
      )}

      {validationState === 'validating' && (
        <View
          style={{
            backgroundColor: theme.colors.surface.primary,
            borderRadius: semanticRadius.card,
            padding: 14,
            gap: 6,
            borderWidth: 1,
            borderColor: theme.colors.border.subtle,
          }}
        >
          <Text style={{ fontWeight: fontWeight.bold, color: theme.colors.text.primary, fontSize: 13 }}>
            Finding best store...
          </Text>
          <Text style={{ color: theme.colors.text.secondary, fontSize: 12 }}>
            Checking which store can fulfill your order
          </Text>
        </View>
      )}

      {validationState === 'error' && fulfillmentError && (
        <View
          style={{
            backgroundColor: '#FEF2F2',
            borderRadius: semanticRadius.card,
            padding: 14,
            gap: 8,
            borderWidth: 1,
            borderColor: '#FECACA',
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <ShoppingBag size={16} color="#DC2626" />
            <Text style={{ color: '#DC2626', fontWeight: '600', fontSize: 12 }}>
              Cannot fulfill order
            </Text>
          </View>
          <Text style={{ color: '#991B1B', fontSize: 12, lineHeight: 16 }}>{fulfillmentError}</Text>
        </View>
      )}

      {validationState === 'success' && fulfillmentStore && !fulfillmentError && (
        <View
          style={{
            backgroundColor: theme.colors.surface.primary,
            borderRadius: semanticRadius.card,
            padding: 14,
            gap: 8,
            borderWidth: 1,
            borderColor: theme.colors.border.subtle,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View
              style={{
                width: 24,
                height: 24,
                borderRadius: 12,
                backgroundColor: theme.colors.accent.soft,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <MapPin size={12} color={theme.colors.accent.foreground} strokeWidth={2.2} />
            </View>
            <Text style={{ color: theme.colors.text.secondary, fontSize: 12, flex: 1, lineHeight: 16 }}>
              Fulfilled from <Text style={{ fontWeight: '700', color: theme.colors.text.primary }}>
                {fulfillmentStore.name}
              </Text>
            </Text>
          </View>
        </View>
      )}
    </View>
  );
}
