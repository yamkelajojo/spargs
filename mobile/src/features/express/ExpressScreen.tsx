import React from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import { useTheme } from '../../theme';
import { PlaceholderImage } from '../../components/shared/PlaceholderImage';

export function ExpressScreen() {
  const theme = useTheme();
  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background.primary }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.colors.text.primary }]}>24-hour Express</Text>
        <Text style={[styles.subtitle, { color: theme.colors.text.secondary }]}>Kokstad Hub — Instant delivery & pickup</Text>
      </View>
      <View style={styles.content}>
        <PlaceholderImage 
          source="express" 
          style={styles.placeholder} 
          fallback="placeholder"
        />
        <Text style={[styles.info, { color: theme.colors.text.secondary }]}>
          Browse 24/7 essentials, snacks, and household items.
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
  info: { marginTop: 16, textAlign: 'center', paddingHorizontal: 32 },
});
