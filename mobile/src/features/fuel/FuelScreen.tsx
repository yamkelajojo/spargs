import React from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import { useTheme } from '../../theme';
import { PlaceholderImage } from '../../components/shared/PlaceholderImage';

export function FuelScreen() {
  const theme = useTheme();
  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background.primary }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.colors.text.primary }]}>Spargs Fuel</Text>
        <Text style={[styles.subtitle, { color: theme.colors.text.secondary }]}>Kokstad Hub — Petrol, Diesel, Paraffin</Text>
      </View>
      <View style={styles.content}>
        <PlaceholderImage 
          source="fuel" 
          style={styles.placeholder} 
          fallback="placeholder"
        />
        <View style={styles.grades}>
          <Text style={[styles.grade, { color: theme.colors.text.primary }]}>Petrol 93 / 95</Text>
          <Text style={[styles.grade, { color: theme.colors.text.primary }]}>Diesel</Text>
          <Text style={[styles.grade, { color: theme.colors.text.primary }]}>Paraffin</Text>
        </View>
        <Text style={[styles.info, { color: theme.colors.text.secondary }]}>
          Pump collection (Express) or store counter.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { padding: 24, alignItems: 'center' },
  title: { fontSize: 24, fontWeight: 'bold' },
  subtitle: { fontSize: 16, marginTop: 8 },
  content: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  placeholder: { width: 200, height: 200 },
  grades: { flexDirection: 'row', gap: 16, marginTop: 16 },
  grade: { fontSize: 18, fontWeight: '600' },
  info: { marginTop: 16, textAlign: 'center', paddingHorizontal: 32 },
});
