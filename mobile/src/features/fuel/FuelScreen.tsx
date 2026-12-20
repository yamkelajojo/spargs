import { Linking, ScrollView, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../navigation/types';
import { fetchFuelBoard } from '../../lib/apiClient';
import { formatZar } from '../../lib/currency';
import { useTheme } from '../../theme';
import { ScreenHeader } from '../../components/shared/ScreenHeader';
import { TactilePressable } from '../../components/shared/TactilePressable';

export function FuelScreen() {
  const theme = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['fuel-board'], queryFn: fetchFuelBoard });
  const button = (label: string, onPress: () => void) => (
    <TactilePressable onPress={onPress} haptic="tap" accessibilityRole="button"
      style={{ padding: 14, borderRadius: 12, backgroundColor: theme.colors.accent.primary }}>
      <Text style={{ color: theme.colors.accent.onPrimary, fontWeight: '700' }}>{label}</Text>
    </TactilePressable>
  );
  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background.primary }}>
      <ScreenHeader title="Spargs Fuel" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        {isLoading ? <Text style={{ color: theme.colors.text.secondary }}>Loading fuel prices…</Text> : error ? (
          <><Text style={{ color: theme.colors.text.primary }}>Fuel prices are unavailable.</Text>{button('Try again', () => { void refetch(); })}</>
        ) : data ? (
          <>
            <Text style={{ color: theme.colors.text.primary, fontSize: 22, fontWeight: '700' }}>{data.store.name}</Text>
            <Text style={{ color: theme.colors.text.secondary }}>{data.store.address ?? 'Kokstad'}</Text>
            <Text style={{ color: theme.colors.text.primary, fontWeight: '700' }}>Price per litre</Text>
            {data.grades.length === 0 && <Text style={{ color: theme.colors.text.secondary }}>No prices published yet.</Text>}
            {data.grades.map(grade => (
              <View key={grade.grade} style={{ padding: 14, borderRadius: 12, backgroundColor: theme.colors.surface.primary, flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ color: theme.colors.text.primary }}>{grade.label}</Text>
                <Text style={{ color: theme.colors.text.primary, fontWeight: '700' }}>{formatZar(grade.price_cents)}</Text>
              </View>
            ))}
            {data.updated_at && <Text style={{ color: theme.colors.text.secondary }}>Updated {new Date(data.updated_at).toLocaleDateString()}</Text>}
            {data.store.latitude != null && data.store.longitude != null && button('Get directions', () => {
              void Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${data.store.latitude},${data.store.longitude}`).catch(() => {});
            })}
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}
