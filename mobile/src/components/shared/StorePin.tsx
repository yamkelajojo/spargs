import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { BAR_PATHS, S_PATH } from '../../brand/geometry';
import { brand } from '../../theme/colors';

/**
 * Brand store pin — a navy teardrop with the Spargs S over sunrise-orange
 * horizon bars, matching the web map pin (MapContainer.tsx).
 */
export function StorePin({ size = 30 }: { size?: number }) {
  const tail = Math.round(size * 0.4);
  const badge = Math.round(size * 0.62);
  return (
    <View
      style={{
        width: size,
        height: size + tail / 2,
        alignItems: 'center',
        justifyContent: 'flex-start',
      }}
      pointerEvents="none"
    >
      {/* Tail — navy, half hidden behind the head */}
      <View
        style={{
          position: 'absolute',
          top: size - tail / 2 - 2,
          width: tail,
          height: tail,
          borderRadius: 2,
          backgroundColor: brand.primary,
          transform: [{ rotate: '45deg' }],
        }}
      />
      {/* Head — navy disc with a white ring and the Spargs mark */}
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: brand.primary,
          borderWidth: 2,
          borderColor: '#fff',
          alignItems: 'center',
          justifyContent: 'center',
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 1 },
          shadowOpacity: 0.25,
          shadowRadius: 2,
          elevation: 3,
        }}
      >
        <View
          style={{
            width: badge,
            height: badge,
            borderRadius: badge / 2,
            backgroundColor: '#fff',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
          }}
        >
          <Svg width={badge} height={badge} viewBox="0 0 280 150">
            {BAR_PATHS.map((d, i) => (
              <Path key={i} d={d} fill={brand.orange} opacity={0.55} />
            ))}
            <Path d={S_PATH} fill={brand.primary} />
          </Svg>
        </View>
      </View>
    </View>
  );
}
