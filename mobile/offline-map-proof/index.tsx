import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Camera, Map, NetworkManager } from '@maplibre/maplibre-react-native';
import { StatusBar } from 'expo-status-bar';
import { getDurbanOfflineMapStyle } from '../src/features/rider/durbanOfflineMap';

export default function OfflineMapProof() {
  const [style, setStyle] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);

  useEffect(() => {
    NetworkManager.setConnected(false);
    getDurbanOfflineMapStyle().then(setStyle, (reason) => setError(String(reason)));
  }, []);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      {style ? (
        <Map
          style={StyleSheet.absoluteFill}
          mapStyle={style}
          onDidFinishLoadingMap={() => setMapLoaded(true)}
        >
          <Camera initialViewState={{ center: [31.02, -29.86], zoom: 12 }} />
        </Map>
      ) : null}
      <View style={styles.status}>
        <Text testID="offline-map-status">
          {error ?? (mapLoaded ? 'Offline Durban map loaded' : 'Loading offline tiles…')}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#e9e5dc' },
  status: {
    position: 'absolute',
    top: 48,
    left: 16,
    padding: 10,
    borderRadius: 8,
    backgroundColor: '#ffffffdd',
  },
});
