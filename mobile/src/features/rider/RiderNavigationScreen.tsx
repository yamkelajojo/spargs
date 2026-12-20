import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ComponentType } from 'react';
import { Alert, AccessibilityInfo, FlatList, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useQueryClient } from '@tanstack/react-query';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import * as Location from 'expo-location';
import type { LocationObject, LocationSubscription } from 'expo-location';
import * as Speech from 'expo-speech';
import { useKeepAwake } from 'expo-keep-awake';
import { Map as MapLibreMap, Marker } from '@maplibre/maplibre-react-native';
import {
  FerrostarProvider,
  ManualLocationProvider,
  useFerrostar,
  useNavigationState,
  type SpeechEngine,
} from '@stadiamaps/ferrostar-core-react-native';
import {
  BorderedPolyline,
  CameraProvider,
  LocalizedDistanceFormatter,
  LocalizedDurationFormatter,
  ManeuverImage,
  NavigationCamera,
  NavigationPuck,
  useCamera,
} from '@stadiamaps/ferrostar-maplibre-react-native';
import { WaypointKind, TripState_Tags } from '@stadiamaps/ferrostar-uniffi-react-native';
import {
  Map,
  MapPin,
  Minus,
  Navigation,
  Plus,
  Volume2,
  VolumeX,
} from '../../components/shared/AppIcons';
import { TactilePressable } from '../../components/shared/TactilePressable';
import { useToast } from '../../components/shared/GlassToast';
import { getApiBaseUrl, markDelivered } from '../../lib/apiClient';
import { formatTime } from '../../lib/formatters';
import { queryKeys } from '../../lib/queryKeys';
import {
  buildUserLocation,
  makeNavigationConfig,
  makeRouteProvider,
} from '../../lib/ferrostar';
import type { RootStackParamList } from '../../navigation/types';
import { useTheme } from '../../theme';
import {
  borderWidth,
  hitTarget,
  semanticRadius,
  semanticSpacing,
  spacing,
} from '../../theme/spacing';
import { textStyle } from '../../theme/typography';
import { getOfflineMapStyle } from './offlineMap';

type Props = Partial<NativeStackScreenProps<RootStackParamList, 'RiderNavigation'>>;

const FIX_TIMEOUT_MS = 5000;
const CACHED_FIX_MAX_AGE_MS = 30_000;
const CACHED_FIX_REQUIRED_ACCURACY_METERS = 100;
const distanceFormatter = LocalizedDistanceFormatter();
const durationFormatter = LocalizedDurationFormatter();

/** Reject if a live GPS fix has not resolved in time so a recent cached fix can be tried. */
function withFixTimeout<T>(promise: Promise<T>, ms = FIX_TIMEOUT_MS): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Location fix timed out')), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

interface InnerProps {
  locationProvider: ManualLocationProvider;
}

/**
 * Ferrostar turn-by-turn navigation for a rider delivery.
 *
 * The wrapper resolves the API base URL, then builds the (stable) config,
 * location provider, route provider and speech engine that Ferrostar needs.
 * The inner component owns the GPS fix, route request, watcher lifecycle and
 * the on-screen controls.
 */
export function RiderNavigationScreen(_props: Props) {
  const theme = useTheme();
  const { show } = useToast();
  const { goBack } = useNavigation();

  const [apiBaseUrl, setApiBaseUrl] = useState<string | null>(null);

  // The base URL is async (stored preference / Metro host detection). Keep it
  // out of render so a missing/invalid apiClient mock cannot crash render.
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const url = await getApiBaseUrl();
        if (active) setApiBaseUrl(url);
      } catch {
        if (active) {
          show('Unable to start navigation');
          goBack();
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [goBack, show]);

  const config = useMemo(() => makeNavigationConfig(), []);
  const locationProvider = useMemo(() => new ManualLocationProvider(), []);
  const routeProvider = useMemo(
    () => (apiBaseUrl === null ? null : makeRouteProvider(apiBaseUrl)),
    [apiBaseUrl],
  );
  const speechEngine = useMemo<SpeechEngine>(
    () => ({
      speak: (text, isMuted) => Speech.speak(text, { volume: isMuted ? 0 : 1 }),
      stop: () => Speech.stop(),
    }),
    [],
  );

  // Until the URL resolves there is nothing to hand to FerrostarProvider.
  // Show a neutral loading surface (never a blank map); failure paths goBack.
  if (routeProvider === null) {
    return (
      <View
        testID="rider-navigation-stub"
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: theme.colors.background.primary,
        }}
      >
        <Text style={{ ...textStyle.body, color: theme.colors.text.secondary }}>
          Preparing navigation…
        </Text>
      </View>
    );
  }

  return (
    <FerrostarProvider
      config={config}
      locationProvider={locationProvider}
      routeProvider={routeProvider}
      speechEngine={speechEngine}
    >
      <CameraProvider>
        <RiderNavigationInner locationProvider={locationProvider} />
      </CameraProvider>
    </FerrostarProvider>
  );
}

function RiderNavigationInner({ locationProvider }: InnerProps) {
  const theme = useTheme();
  const core = useFerrostar();
  const queryClient = useQueryClient();
  const { show } = useToast();
  const { goBack } = useNavigation();
  const { params } = useRoute();
  const { orderId, storeName, deliveryLat, deliveryLng } =
    (params ?? {}) as Partial<RootStackParamList['RiderNavigation']>;

  const watcherRef = useRef<LocationSubscription | null>(null);
  const startedRef = useRef(false);
  // Keep the loading surface up until the first route is actually started;
  // mounting NavigationMap earlier would show an empty map during the fix.
  const [navReady, setNavReady] = useState(false);
  const [arrived, setArrived] = useState(false);
  const [mapStyle, setMapStyle] = useState<string | null>(null);
  const [mapStyleError, setMapStyleError] = useState(false);

  // Ferrostar reports arrival through the trip state, but `useNavigationState`
  // does not expose it. Listen directly so the rider gets an explicit
  // "arrived" cue (and an announcement) instead of the screen silently
  // returning to the destination step.
  useEffect(() => {
    const listenerId = core.addStateListener((state) => {
      if (state.tripState?.tag === TripState_Tags.Complete) {
        setArrived(true);
        AccessibilityInfo.announceForAccessibility('Arrived at the delivery location');
      }
    });
    return () => core.removeStateListener(listenerId);
  }, [core]);

  useEffect(() => {
    let active = true;
    const configuredStyle = process.env.EXPO_PUBLIC_NAV_MAP_STYLE;
    const loadStyle = configuredStyle
      ? Promise.resolve(configuredStyle)
      : getOfflineMapStyle();

    void loadStyle.then(
      (style) => {
        if (active) setMapStyle(style);
      },
      () => {
        if (active) setMapStyleError(true);
      },
    );

    return () => {
      active = false;
    };
  }, []);

  const cleanupNavigation = useCallback(() => {
    if (watcherRef.current) {
      watcherRef.current.remove();
      watcherRef.current = null;
    }
    if (startedRef.current) {
      core.stopNavigation();
      startedRef.current = false;
    }
  }, [core]);

  const endNavigation = useCallback(() => {
    cleanupNavigation();
    goBack();
  }, [cleanupNavigation, goBack]);

  const completeDelivery = useCallback(async () => {
    if (orderId == null) {
      show('Order information is unavailable');
      return;
    }
    try {
      await markDelivered(orderId);
      // Mirror RiderOrderDetailScreen: the previous screen stays mounted in
      // the native stack, so invalidate its queries before popping back or it
      // would keep showing out_for_delivery with Start Navigation still live.
      void queryClient.invalidateQueries({ queryKey: queryKeys.order(orderId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.activeDeliveries });
      void queryClient.invalidateQueries({ queryKey: queryKeys.availableOrders });
      endNavigation();
    } catch {
      // Stay on the navigation screen so the rider can retry.
      show('Could not mark the order as delivered');
    }
  }, [endNavigation, orderId, queryClient, show]);

  const onMarkDelivered = useCallback(() => {
    if (orderId == null) {
      show('Order information is unavailable');
      return;
    }

    Alert.alert(
      'Confirm delivery',
      'Mark this order delivered only after handing it to the customer.',
      [
        { text: 'Keep navigating', style: 'cancel' },
        { text: 'Mark delivered', onPress: () => completeDelivery() },
      ],
      { cancelable: true },
    );
  }, [completeDelivery, orderId, show]);

  useEffect(() => {
    let cancelled = false;
    let startupStage = 'validate-coordinates';

    const start = async () => {
      if (deliveryLat == null || deliveryLng == null) {
        show('Delivery location is unavailable');
        goBack();
        return;
      }

      startupStage = 'check-location-permission';
      let { status } = await Location.getForegroundPermissionsAsync();
      if (cancelled) return;
      // A fresh rider has never been prompted, so `getForegroundPermissions`
      // reports `undetermined`. Ask the OS before declaring a denial — without
      // this the feature is unreachable for new accounts.
      if (status === 'undetermined') {
        const requested = await Location.requestForegroundPermissionsAsync();
        if (cancelled) return;
        status = requested.status;
      }
      if (status !== 'granted') {
        show('Location permission is required for navigation');
        goBack();
        return;
      }

      // Bound the live fix request, then fall back only to a recent, accurate fix.
      startupStage = 'get-initial-location';
      let fix: LocationObject;
      try {
        fix = await withFixTimeout(
          Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
        );
      } catch (error) {
        const lastKnownFix = await Location.getLastKnownPositionAsync({
          maxAge: CACHED_FIX_MAX_AGE_MS,
          requiredAccuracy: CACHED_FIX_REQUIRED_ACCURACY_METERS,
        });
        if (!lastKnownFix) throw error;
        fix = lastKnownFix;
      }
      if (cancelled) return;

      const initialLocation = buildUserLocation(fix);
      locationProvider.updateLocation(initialLocation);

      startupStage = 'request-route';
      const routes = await core.getRoutes(initialLocation, [
        {
          coordinate: { lat: deliveryLat, lng: deliveryLng },
          kind: WaypointKind.Break,
        },
      ]);
      if (cancelled) return;

      if (!routes || routes.length === 0) {
        show('No route found to the delivery location');
        goBack();
        return;
      }

      startupStage = 'start-navigation';
      core.startNavigation(routes[0]);
      startedRef.current = true;
      if (!cancelled) setNavReady(true);

      startupStage = 'start-location-watcher';
      const watcher = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.High, distanceInterval: 5 },
        (position) => locationProvider.updateLocation(buildUserLocation(position)),
      );
      if (cancelled) {
        watcher.remove();
        return;
      }
      watcherRef.current = watcher;
    };

    start().catch((error) => {
      if (cancelled) return;
      const byStage: Record<string, string> = {
        'get-initial-location': 'Unable to get your location. Check location services and try again.',
        'request-route': 'Unable to request a route. Check your connection and try again.',
      };
      show(byStage[startupStage] ?? 'Unable to start navigation');
      // Surface the stage and cause in dev; the rider still gets a plain message.
      if (__DEV__) console.warn(`Rider navigation failed during ${startupStage}`, error);
      goBack();
    });

    return () => {
      cancelled = true;
      cleanupNavigation();
    };
  }, [cleanupNavigation, core, deliveryLat, deliveryLng, goBack, locationProvider, show]);

  // Until navigation actually starts, keep a loading surface instead of a
  // live-but-empty NavigationMap (e.g. while waiting on the bounded GPS fix).
  if (!navReady) {
    return (
      <View
        testID="rider-navigation-stub"
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: theme.colors.background.primary,
        }}
      >
        <Text style={{ ...textStyle.body, color: theme.colors.text.secondary }}>
          Starting navigation…
        </Text>
      </View>
    );
  }

  if (!mapStyle) {
    return (
      <View
        testID="rider-navigation-map-loading"
        style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.background.primary }}
      >
        <Text style={{ ...textStyle.body, color: theme.colors.text.secondary }}>
          {mapStyleError ? 'Offline map could not be loaded' : 'Loading offline map…'}
        </Text>
      </View>
    );
  }

  return (
    <RiderNavigationMap
      mapStyle={mapStyle}
      storeName={storeName}
      deliveryLat={deliveryLat}
      deliveryLng={deliveryLng}
      arrived={arrived}
      onEndNavigation={endNavigation}
      onMarkDelivered={onMarkDelivered}
    />
  );
}

interface RiderNavigationMapProps {
  mapStyle: string;
  storeName?: string;
  deliveryLat?: number;
  deliveryLng?: number;
  arrived: boolean;
  onEndNavigation: () => void;
  onMarkDelivered: () => void;
}

function RiderNavigationMap({
  mapStyle,
  storeName,
  deliveryLat,
  deliveryLng,
  arrived,
  onEndNavigation,
  onMarkDelivered,
}: RiderNavigationMapProps) {
  // Turn-by-turn guidance is useless with the screen asleep mid-ride.
  useKeepAwake();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { height, width } = useWindowDimensions();
  const core = useFerrostar();
  const [mapFailed, setMapFailed] = useState(false);
  // Remounting the map is the only reliable retry when the native style
  // failed to load once; MapLibre caches the failure on the view instance.
  const [mapInstance, setMapInstance] = useState(0);
  const {
    cameraChange,
    cameraMode,
    muted,
    overview,
    recenter,
    toggleMuted,
    zoomIn,
    zoomOut,
  } = useCamera();
  const {
    currentStepRoadName,
    progress,
    remainingSteps,
    visualInstruction,
  } = useNavigationState(core);
  const [instructionsExpanded, setInstructionsExpanded] = useState(false);
  const isLandscape = width > height;
  const instruction = visualInstruction?.primaryContent;
  const upcomingInstructions = (remainingSteps ?? [])
    .slice(1)
    .map((step) => step.visualInstructions[0])
    .filter((step) => step != null);
  const maneuverBadgeStyle = {
    width: 60,
    height: 60,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    overflow: 'hidden' as const,
    borderRadius: semanticRadius.avatar,
    backgroundColor: theme.colors.action.primary.background,
  };
  const eta = progress
    ? formatTime(new Date(Date.now() + progress.durationRemaining * 1000))
    : null;

  return (
    <View testID="rider-navigation-screen" style={{ flex: 1, backgroundColor: theme.colors.background.primary }}>
      <MapLibreMap
        key={mapInstance}
        testID="navigation-map"
        style={{ flex: 1 }}
        mapStyle={mapStyle}
        attribution={false}
        compass={false}
        logo={false}
        onRegionIsChanging={cameraChange}
        onDidFailLoadingMap={() => setMapFailed(true)}
      >
        <NavigationCamera layout="dynamic" />
        <NavigationPuck />
        <BorderedPolyline zIndex={0} />
        {deliveryLat != null && deliveryLng != null && (
          <Marker
            id="delivery-destination"
            lngLat={[deliveryLng, deliveryLat]}
            anchor="bottom"
          >
            <View
              accessible
              accessibilityLabel="Delivery destination"
              accessibilityRole="image"
              style={{
                width: hitTarget.minimum,
                height: hitTarget.minimum,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: semanticRadius.avatar,
                borderWidth: borderWidth.thick,
                borderColor: theme.colors.surface.elevated,
                backgroundColor: theme.colors.action.primary.background,
              }}
            >
              <MapPin size={20} color={theme.colors.action.primary.foreground} />
            </View>
          </Marker>
        )}
      </MapLibreMap>

      {mapFailed ? (
        <View
          accessibilityRole="alert"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            alignItems: 'center',
            justifyContent: 'center',
            paddingHorizontal: semanticSpacing.screenPadding,
            backgroundColor: 'rgba(0, 0, 0, 0.45)',
          }}
        >
          <Text
            style={{
              ...textStyle.body,
              color: '#fff',
              marginBottom: spacing.xs,
              textAlign: 'center',
            }}
          >
            Map unavailable — follow the voice guidance
          </Text>
          <TactilePressable
            accessibilityLabel="Retry map"
            accessibilityRole="button"
            onPress={() => {
              setMapFailed(false);
              setMapInstance((instance) => instance + 1);
            }}
            style={{
              minHeight: hitTarget.minimum,
              paddingHorizontal: semanticSpacing.cardPadding,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: semanticRadius.button,
              backgroundColor: theme.colors.action.primary.background,
            }}
          >
            <Text
              style={{
                ...textStyle.buttonPrimary,
                color: theme.colors.action.primary.foreground,
              }}
            >
              Retry map
            </Text>
          </TactilePressable>
        </View>
      ) : null}

      <View pointerEvents="box-none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
        <View
          style={{
            position: 'absolute',
            top: insets.top + spacing.md,
            left: spacing.md,
            right: isLandscape ? 240 : spacing.md,
            padding: semanticSpacing.cardPadding,
            borderRadius: semanticRadius.card,
            borderWidth: borderWidth.thin,
            borderColor: theme.colors.border.default,
            backgroundColor: theme.colors.surface.elevated,
          }}
        >
          <Text
            numberOfLines={1}
            style={{ ...textStyle.labelStrong, color: theme.colors.text.secondary }}
          >
            {storeName ?? 'Delivery route'}
          </Text>
          <TactilePressable
            accessibilityLabel={
              upcomingInstructions.length > 0
                ? instructionsExpanded
                  ? 'Hide upcoming turns'
                  : 'Show upcoming turns'
                : 'Current navigation instruction'
            }
            accessibilityRole={upcomingInstructions.length > 0 ? 'button' : 'text'}
            accessibilityHint={
              upcomingInstructions.length > 0
                ? 'Shows the upcoming route steps'
                : undefined
            }
            accessibilityState={
              upcomingInstructions.length > 0
                ? { expanded: instructionsExpanded }
                : undefined
            }
            disabled={upcomingInstructions.length === 0}
            haptic="selection"
            onPress={() => setInstructionsExpanded((expanded) => !expanded)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              marginTop: spacing.xs,
            }}
          >
            {instruction ? (
              <View style={maneuverBadgeStyle}>
                <ManeuverImage content={instruction} />
              </View>
            ) : null}
            <View style={{ flex: 1 }}>
              <Text style={{ ...textStyle.title, color: theme.colors.text.brand }}>
                {progress
                  ? distanceFormatter.format(progress.distanceToNextManeuver)
                  : 'Route active'}
              </Text>
              <Text
                numberOfLines={2}
                ellipsizeMode="tail"
                style={{ ...textStyle.body, color: theme.colors.text.primary }}
              >
                {instruction?.text ?? 'Follow the route to the delivery point'}
              </Text>
              {currentStepRoadName ? (
                <Text
                  numberOfLines={1}
                  ellipsizeMode="tail"
                  style={{ ...textStyle.caption, color: theme.colors.text.secondary }}
                >
                  On {currentStepRoadName}
                </Text>
              ) : null}
            </View>
          </TactilePressable>
        </View>

        {instructionsExpanded && upcomingInstructions.length > 0 ? (
          <View
            style={{
              position: 'absolute',
              top: insets.top + 148,
              left: spacing.md,
              right: isLandscape ? 240 : spacing.md,
              maxHeight: Math.min(height * 0.4, 280),
              paddingHorizontal: semanticSpacing.cardPadding,
              borderRadius: semanticRadius.card,
              borderWidth: borderWidth.thin,
              borderColor: theme.colors.border.default,
              backgroundColor: theme.colors.surface.elevated,
            }}
          >
            <FlatList
              data={upcomingInstructions}
              keyExtractor={(item, index) => `${index}-${item.primaryContent.text}`}
              renderItem={({ item }) => (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingVertical: spacing.xs,
                  }}
                >
                  <View style={maneuverBadgeStyle}>
                    <ManeuverImage content={item.primaryContent} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ ...textStyle.label, color: theme.colors.text.brand }}>
                      {distanceFormatter.format(item.triggerDistanceBeforeManeuver)}
                    </Text>
                    <Text
                      numberOfLines={2}
                      style={{ ...textStyle.bodySmall, color: theme.colors.text.primary }}
                    >
                      {item.primaryContent.text}
                    </Text>
                  </View>
                </View>
              )}
            />
          </View>
        ) : null}

        {!instructionsExpanded ? (
          <View
            style={{
              position: 'absolute',
              top: isLandscape ? insets.top + spacing.md : insets.top + 184,
              right: spacing.md,
              flexDirection: isLandscape ? 'row' : 'column',
              gap: spacing.xs,
            }}
          >
            <NavigationControl
              label={cameraMode === 'following' ? 'Show route overview' : 'Recenter on rider'}
              icon={cameraMode === 'following' ? Map : Navigation}
              onPress={cameraMode === 'following' ? overview : recenter}
              theme={theme}
            />
            <NavigationControl
              label={muted ? 'Unmute voice guidance' : 'Mute voice guidance'}
              icon={muted ? VolumeX : Volume2}
              onPress={toggleMuted}
              selected={muted}
              theme={theme}
            />
            <NavigationControl
              label="Zoom in"
              icon={Plus}
              onPress={zoomIn}
              theme={theme}
            />
            <NavigationControl
              label="Zoom out"
              icon={Minus}
              onPress={zoomOut}
              theme={theme}
            />
          </View>
        ) : null}

        <View
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            paddingHorizontal: semanticSpacing.screenPadding,
            paddingTop: spacing.sm,
            paddingBottom: insets.bottom + spacing.sm,
            borderTopWidth: borderWidth.thin,
            borderTopColor: theme.colors.border.subtle,
            backgroundColor: theme.colors.background.primary,
          }}
        >
          {arrived ? (
            <View
              accessibilityRole="alert"
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.xs,
                marginBottom: spacing.xs,
                paddingVertical: spacing.xxs,
              }}
            >
              <MapPin size={16} color={theme.colors.text.brand} />
              <Text
                style={{
                  ...textStyle.bodySmall,
                  color: theme.colors.text.brand,
                  fontWeight: '600',
                  flexShrink: 1,
                }}
              >
                Arrived — hand the order over, then mark it delivered
              </Text>
            </View>
          ) : null}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: spacing.xs,
            }}
          >
            <Text
              numberOfLines={1}
              style={{ ...textStyle.bodySmall, color: theme.colors.text.primary, flexShrink: 1 }}
            >
              {progress
                ? `${distanceFormatter.format(progress.distanceRemaining)} · ${durationFormatter.format(progress.durationRemaining)} left`
                : 'Route progress unavailable'}
            </Text>
            {eta ? (
              <Text style={{ ...textStyle.labelStrong, color: theme.colors.text.brand }}>
                ETA {eta}
              </Text>
            ) : null}
          </View>
          <Text
            accessibilityLabel="Map data © OpenStreetMap contributors"
            style={{
              ...textStyle.caption,
              color: theme.colors.text.secondary,
              marginTop: spacing.xxs,
            }}
          >
            © OpenStreetMap contributors
          </Text>
          <View
            style={{
              flexDirection: 'row',
              gap: semanticSpacing.inlineGap,
              marginTop: spacing.xs,
            }}
          >
            <TactilePressable
              accessibilityLabel="End Navigation"
              accessibilityRole="button"
              variant="assertive"
              onPress={onEndNavigation}
              style={{
                flex: 1,
                minHeight: hitTarget.large,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: semanticRadius.button,
                backgroundColor: theme.colors.action.secondary.background,
              }}
            >
              <Text
                style={{
                  ...textStyle.buttonPrimary,
                  color: theme.colors.action.secondary.foreground,
                }}
              >
                End Navigation
              </Text>
            </TactilePressable>
            <TactilePressable
              accessibilityLabel="Mark Delivered"
              accessibilityRole="button"
              haptic="success"
              onPress={onMarkDelivered}
              style={{
                flex: 1,
                minHeight: hitTarget.large,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: semanticRadius.button,
                backgroundColor: theme.colors.action.primary.background,
              }}
            >
              <Text
                style={{
                  ...textStyle.buttonPrimary,
                  color: theme.colors.action.primary.foreground,
                }}
              >
                Mark Delivered
              </Text>
            </TactilePressable>
          </View>
        </View>
      </View>
    </View>
  );
}

function NavigationControl({
  label,
  icon,
  onPress,
  selected = false,
  theme,
}: {
  label: string;
  icon: ComponentType<{ size?: number; color?: string }>;
  onPress: () => void;
  selected?: boolean;
  theme: ReturnType<typeof useTheme>;
}) {
  const Icon = icon;
  return (
    <TactilePressable
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={selected ? { selected: true } : undefined}
      haptic="selection"
      onPress={onPress}
      style={{
        width: hitTarget.comfortable,
        height: hitTarget.comfortable,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: semanticRadius.smallControl,
        borderWidth: borderWidth.thin,
        borderColor: theme.colors.border.default,
        backgroundColor: theme.colors.surface.elevated,
      }}
    >
      <Icon
        size={24}
        color={selected ? theme.colors.text.brand : theme.colors.text.primary}
      />
    </TactilePressable>
  );
}

export default RiderNavigationScreen;
