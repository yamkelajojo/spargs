import React, { useId, useState } from 'react';
import type {
  AccentPalette,
  AnimationVersionId,
  LockupLayout,
  SurfaceMode,
} from './animationPresets';
import {
  clamp,
  easeInOutExpo,
  easeOutBack,
  easeOutCubic,
  easeOutElasticSpring,
  easeOutQuint,
  lerp,
  windowProgress,
} from './easing';

export type LayerFilterMode =
  | 'all'
  | 'logo-only'
  | 'guides-focus'
  | 'facets-focus'
  | 'core-focus';

export interface KineticLogoStageProps {
  versionId: AnimationVersionId;
  progress: number; // 0 to 1
  palette: AccentPalette;
  layout: LockupLayout;
  surfaceMode: SurfaceMode;
  topLineText: string;
  bottomPrefixText: string;
  bottomSuffixText: string;
  showGuidesOverlay: boolean;
  wireframeOnly: boolean;
  exploded3DView: boolean;
  layerFilter: LayerFilterMode;
  compactMode?: boolean;
  logoScaleMultiplier?: number;
}

interface PetalLobeGeometry {
  index: number;
  angleDeg: number; // 0, 45, 90, 135, 180, 225, 270, 315 (0 is 12 o'clock top)
  radCenter: number;
  lobeCenterX: number;
  lobeCenterY: number;
  outerPeakX: number;
  outerPeakY: number;
  innerTipX: number;
  innerTipY: number;
  cuspRightX: number;
  cuspRightY: number;
  wedgeClipPoints: string;
  individualPetalPath: string;
  shardOffsetX: number;
  shardOffsetY: number;
  shardRot: number;
}

const CIPHER_GLYPHS = ['◊', '◈', '✿', 'Ø', '∆', '⬡', '⌘', '0', '1', 'Σ'];

/**
 * Builds the exact mathematical geometry for the 8-lobed CANNA COLLECTIVE
 * flower emblem in a 200x200 coordinate space centered at (100, 100):
 * - 8 symmetrical rounded outer semicircular lobes at 0°, 45°, 90°, 135°, 180°, 225°, 270°, 315°
 * - 8-pointed inner negative-space star cutout whose 8 outward tips reach into each lobe
 *   and whose 8 rounded inward cusps sit at the valley angles (22.5°, 67.5°, ...).
 */
function buildCannaRosetteGeometry(breathMod = 0): {
  compoundRosettePath: string;
  outerSilhouettePath: string;
  innerStarCutoutPath: string;
  centerlineWavePath: string;
  lobes: PetalLobeGeometry[];
} {
  const cx = 100;
  const cy = 100;

  // Exact proportions matching the CANNA COLLECTIVE reference image
  const rOuterValley = 63.5;
  const rOuterArcRadius = 24.4;
  const rInnerCusp = 31.5 - breathMod * 3.2;
  const rInnerTip = 49.5 + breathMod * 3.5;
  const rCenterlineValley = 48.5;
  const rCenterlineArc = 19.5;

  const outerSegments: string[] = [];
  const innerSegments: string[] = [];
  const centerlineSegments: string[] = [];
  const lobes: PetalLobeGeometry[] = [];

  for (let i = 0; i < 8; i++) {
    const angleDeg = i * 45;
    // -90deg puts index 0 at 12 o'clock top
    const radCenter = ((angleDeg - 90) * Math.PI) / 180;
    const radLeft = ((angleDeg - 22.5 - 90) * Math.PI) / 180;
    const radRight = ((angleDeg + 22.5 - 90) * Math.PI) / 180;

    // Outer valley vertices for lobe i
    const ox1 = cx + Math.cos(radLeft) * rOuterValley;
    const oy1 = cy + Math.sin(radLeft) * rOuterValley;
    const ox2 = cx + Math.cos(radRight) * rOuterValley;
    const oy2 = cy + Math.sin(radRight) * rOuterValley;

    if (i === 0) {
      outerSegments.push(`M ${ox1.toFixed(2)},${oy1.toFixed(2)}`);
    }
    // Smooth semicircular outer lobe dome
    outerSegments.push(
      `A ${rOuterArcRadius} ${rOuterArcRadius} 0 0 1 ${ox2.toFixed(2)},${oy2.toFixed(2)}`
    );

    // Centerline wave path for continuous stroke-dashoffset tracing
    const mx1 = cx + Math.cos(radLeft) * rCenterlineValley;
    const my1 = cy + Math.sin(radLeft) * rCenterlineValley;
    const mx2 = cx + Math.cos(radRight) * rCenterlineValley;
    const my2 = cy + Math.sin(radRight) * rCenterlineValley;
    if (i === 0) {
      centerlineSegments.push(`M ${mx1.toFixed(2)},${my1.toFixed(2)}`);
    }
    centerlineSegments.push(
      `A ${rCenterlineArc} ${rCenterlineArc} 0 0 1 ${mx2.toFixed(2)},${my2.toFixed(2)}`
    );

    // Inner 8-pointed star cutout (with softly rounded star tips at radCenter and rounded inward cusps at radRight)
    const ixLeft = cx + Math.cos(radLeft) * rInnerCusp;
    const iyLeft = cy + Math.sin(radLeft) * rInnerCusp;
    const ixTip = cx + Math.cos(radCenter) * rInnerTip;
    const iyTip = cy + Math.sin(radCenter) * rInnerTip;
    const ixRight = cx + Math.cos(radRight) * rInnerCusp;
    const iyRight = cy + Math.sin(radRight) * rInnerCusp;

    // Control points to give the inner cutout its exact 8-point star-flower contour
    const radLeftCtrl = ((angleDeg - 10 - 90) * Math.PI) / 180;
    const radRightCtrl = ((angleDeg + 10 - 90) * Math.PI) / 180;
    const ctrl1X = cx + Math.cos(radLeftCtrl) * (rInnerCusp + 5.5);
    const ctrl1Y = cy + Math.sin(radLeftCtrl) * (rInnerCusp + 5.5);
    const ctrl2X = cx + Math.cos(radRightCtrl) * (rInnerCusp + 5.5);
    const ctrl2Y = cy + Math.sin(radRightCtrl) * (rInnerCusp + 5.5);

    if (i === 0) {
      innerSegments.push(`M ${ixLeft.toFixed(2)},${iyLeft.toFixed(2)}`);
    }
    innerSegments.push(
      `Q ${ctrl1X.toFixed(2)},${ctrl1Y.toFixed(2)} ${ixTip.toFixed(2)},${iyTip.toFixed(2)}`,
      `Q ${ctrl2X.toFixed(2)},${ctrl2Y.toFixed(2)} ${ixRight.toFixed(2)},${iyRight.toFixed(2)}`
    );

    // Individual closed petal path for independent per-lobe choreography
    const individualPetalPath = [
      `M ${ox1.toFixed(2)},${oy1.toFixed(2)}`,
      `A ${rOuterArcRadius} ${rOuterArcRadius} 0 0 1 ${ox2.toFixed(2)},${oy2.toFixed(2)}`,
      `L ${ixRight.toFixed(2)},${iyRight.toFixed(2)}`,
      `Q ${ctrl2X.toFixed(2)},${ctrl2Y.toFixed(2)} ${ixTip.toFixed(2)},${iyTip.toFixed(2)}`,
      `Q ${ctrl1X.toFixed(2)},${ctrl1Y.toFixed(2)} ${ixLeft.toFixed(2)},${iyLeft.toFixed(2)}`,
      'Z',
    ].join(' ');

    // 45-degree wedge clip polygon (with slight 0.4deg overlap to prevent seam hairlines)
    const clipRadLeft = ((angleDeg - 22.9 - 90) * Math.PI) / 180;
    const clipRadRight = ((angleDeg + 22.9 - 90) * Math.PI) / 180;
    const wx1 = cx + Math.cos(clipRadLeft) * 140;
    const wy1 = cy + Math.sin(clipRadLeft) * 140;
    const wx2 = cx + Math.cos(clipRadRight) * 140;
    const wy2 = cy + Math.sin(clipRadRight) * 140;
    const wedgeClipPoints = `${cx},${cy} ${wx1.toFixed(1)},${wy1.toFixed(1)} ${wx2.toFixed(1)},${wy2.toFixed(1)}`;

    // Deterministic shard dispersion vectors for Version 06
    const spreadDist = 85 + (i % 3) * 18;
    const shardOffsetX = Math.cos(radCenter) * spreadDist;
    const shardOffsetY = Math.sin(radCenter) * spreadDist;
    const shardRot = (i % 2 === 0 ? 1 : -1) * (42 + i * 9);

    lobes.push({
      index: i,
      angleDeg,
      radCenter,
      lobeCenterX: cx + Math.cos(radCenter) * 60,
      lobeCenterY: cy + Math.sin(radCenter) * 60,
      outerPeakX: cx + Math.cos(radCenter) * 83.5,
      outerPeakY: cy + Math.sin(radCenter) * 83.5,
      innerTipX: ixTip,
      innerTipY: iyTip,
      cuspRightX: ixRight,
      cuspRightY: iyRight,
      wedgeClipPoints,
      individualPetalPath,
      shardOffsetX,
      shardOffsetY,
      shardRot,
    });
  }

  outerSegments.push('Z');
  innerSegments.push('Z');
  centerlineSegments.push('Z');

  const outerSilhouettePath = outerSegments.join(' ');
  const innerStarCutoutPath = innerSegments.join(' ');
  const compoundRosettePath = `${outerSilhouettePath} ${innerStarCutoutPath}`;
  const centerlineWavePath = centerlineSegments.join(' ');

  return {
    compoundRosettePath,
    outerSilhouettePath,
    innerStarCutoutPath,
    centerlineWavePath,
    lobes,
  };
}

export const KineticLogoStage: React.FC<KineticLogoStageProps> = ({
  versionId,
  progress,
  palette,
  layout,
  surfaceMode,
  topLineText,
  bottomPrefixText,
  bottomSuffixText,
  showGuidesOverlay,
  wireframeOnly,
  exploded3DView,
  layerFilter,
  compactMode = false,
  logoScaleMultiplier = 1,
}) => {
  const uniqueId = useId().replace(/:/g, '');
  const [pointerTilt, setPointerTilt] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const p = clamp(progress, 0, 1);
  const lightSurface = surfaceMode === 'daylight';

  // Breathing modulation for Version 07 (Living Planetary Rosette)
  const v7Breath = versionId === 'orbital-pulse' ? Math.sin(p * Math.PI * 2) : 0;
  const rosette = buildCannaRosetteGeometry(v7Breath);

  // Layer Isolation weights
  const guidesWeight =
    layerFilter === 'facets-focus' || layerFilter === 'core-focus' ? 0.14 : 1;
  const facetsWeight =
    layerFilter === 'guides-focus' || layerFilter === 'core-focus' ? 0.2 : 1;
  const coreWeight =
    layerFilter === 'guides-focus' || layerFilter === 'facets-focus' ? 0.2 : 1;
  const showText = layerFilter !== 'logo-only' && layout !== 'logo-hero';

  // ============================================================================
  // VERSION-SPECIFIC FLOWER LOGO CHOREOGRAPHY CALCULATIONS
  // ============================================================================

  // --- 01: 8-PETAL BOTANICAL BLOOM ---
  const v1OverallRot = lerp(-36, 0, easeOutQuint(windowProgress(p, 0, 0.82)));
  const v1StarRingPop = easeOutBack(windowProgress(p, 0.25, 0.78), 1.9);

  // --- 02: CONTINUOUS RIBBON & CAD TRACE ---
  const v2GuideDraw = easeOutCubic(windowProgress(p, 0.0, 0.48));
  const v2RibbonTrace = easeOutCubic(windowProgress(p, 0.12, 0.74));
  const v2SolidFlood = easeOutCubic(windowProgress(p, 0.5, 0.88));
  const v2Rotate = lerp(-45, 0, easeOutQuint(windowProgress(p, 0.08, 0.78)));

  // --- 03: HERO MACRO SPOTLIGHT ZOOM -> 'O' DOCK ---
  // Starts at 3.1x scale shifted toward center stage, spins & gleams, then docks into the 'O' slot
  const v3DockPhase = easeInOutExpo(windowProgress(p, 0.42, 0.78));
  const v3EntryPop = easeOutBack(windowProgress(p, 0.0, 0.34), 1.45);
  const v3MacroScale =
    p < 0.42
      ? lerp(0.2, 2.85, v3EntryPop)
      : lerp(2.85, 1.0, v3DockPhase);
  const v3OffsetX =
    layout === 'logo-hero' || layerFilter === 'logo-only'
      ? 0
      : (1 - v3DockPhase) * (compactMode ? 48 : 135);
  const v3OffsetY =
    layout === 'logo-hero' || layerFilter === 'logo-only'
      ? 0
      : (1 - v3DockPhase) * (compactMode ? -14 : -34);
  const v3SpinDeg =
    p < 0.42
      ? lerp(-135, 0, easeOutCubic(windowProgress(p, 0, 0.42)))
      : lerp(0, 360, v3DockPhase);
  const v3DockShockwave = windowProgress(p, 0.72, 0.98);
  const v3DockBounce =
    p >= 0.74 && p <= 0.92
      ? 1 + 0.14 * Math.sin(((p - 0.74) / 0.18) * Math.PI)
      : 1;

  // Also allow optional Hero-Dock zoom boost on ANY version when layout === 'hero-dock-lockup'
  const heroModeExtraScale =
    layout === 'hero-dock-lockup' && versionId !== 'hero-spotlight-dock'
      ? lerp(2.15, 1.0, easeInOutExpo(windowProgress(p, 0.48, 0.82)))
      : 1;
  const heroModeExtraX =
    layout === 'hero-dock-lockup' && versionId !== 'hero-spotlight-dock'
      ? lerp(compactMode ? 42 : 110, 0, easeInOutExpo(windowProgress(p, 0.48, 0.82)))
      : 0;

  // --- 04: LIQUID MERCURY COALESCENCE ---
  const v4DropletSpiral = easeOutCubic(windowProgress(p, 0.0, 0.45));
  const v4Ripple1 = windowProgress(p, 0.4, 0.9);
  const v4Ripple2 = windowProgress(p, 0.5, 0.98);

  // --- 05: 3D ORIGAMI PETAL EXTRUSION ---
  const v5Unfold = easeOutQuint(windowProgress(p, 0.0, 0.78));
  const v5RotX = exploded3DView ? 54 : lerp(68, 0, v5Unfold);
  const v5RotY = exploded3DView ? -18 : lerp(-28, 0, v5Unfold);
  const v5RotZ = exploded3DView ? -28 : lerp(-45, 0, v5Unfold);
  const v5PlaneSpread = exploded3DView
    ? 1.0
    : lerp(1.3, 0, easeOutCubic(windowProgress(p, 0.08, 0.76)));
  const v5SpecularSweep = windowProgress(p, 0.46, 0.94);

  // --- 06: MAGNETIC 8-LOBE SHARD IMPACT ---
  const v6Drift = windowProgress(p, 0.0, 0.32);
  const v6Slam = easeInOutExpo(windowProgress(p, 0.28, 0.68));
  const v6ImpactFlash =
    p >= 0.66 && p <= 0.86 ? Math.sin(((p - 0.66) / 0.2) * Math.PI) : 0;
  const v6Shockwave = windowProgress(p, 0.66, 0.96);
  const v6RecoilScale =
    p >= 0.66 && p <= 0.82
      ? 1 + 0.12 * Math.sin(((p - 0.66) / 0.16) * Math.PI)
      : 1;

  // --- 07: LIVING PLANETARY ROSETTE LOOP ---
  const v7OuterSpin = p * 360;
  const v7InnerCounterSpin = -p * 360;

  // --- 08: LASER SCAN & CHROMATIC LOCK ---
  const v8ScanProgress = easeOutCubic(windowProgress(p, 0.04, 0.76));
  const v8ScanY = lerp(8, 192, v8ScanProgress);
  const v8ChromaticIntensity =
    p < 0.78
      ? Math.sin(windowProgress(p, 0.0, 0.78) * Math.PI) *
        (1 + 0.35 * Math.sin(p * 55))
      : 0;
  const v8FlareIntensity =
    p >= 0.62 && p <= 0.94 ? Math.sin(((p - 0.62) / 0.32) * Math.PI) : 0;

  // Interactive pointer tilt
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (compactMode) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * -2;
    setPointerTilt({ x: nx, y: ny });
  };

  const handleMouseLeave = () => {
    setPointerTilt({ x: 0, y: 0 });
  };

  // ============================================================================
  // RENDER HELPER: THE 8-PETAL CANNA COLLECTIVE ROSETTE SVG
  // ============================================================================
  const renderCannaFlowerSvg = (
    overrideChannel?:
      | 'cyan'
      | 'magenta'
      | 'wireframe-underlay'
      | 'shadow-plane'
      | 'rear-wireframe'
      | 'crown-plane',
    isMacroStandalone = false
  ) => {
    const isWireframe =
      wireframeOnly ||
      overrideChannel === 'wireframe-underlay' ||
      overrideChannel === 'rear-wireframe';

    const channelStroke =
      overrideChannel === 'cyan'
        ? '#38BDF8'
        : overrideChannel === 'magenta'
        ? '#EC4899'
        : palette.secondary;

    const svgUid = `${uniqueId}-${isMacroStandalone ? 'macro' : 'inline'}-${
      overrideChannel || 'main'
    }`;

    // Determine whether to render the unified seamless compound path or the 8 articulated lobes
    const useSeamlessCompoundPath =
      (versionId === 'botanical-bloom' && p >= 0.84) ||
      (versionId === 'geometric-construction' && p >= 0.5) ||
      versionId === 'hero-spotlight-dock' ||
      (versionId === 'liquid-elastic' && p >= 0.88) ||
      (versionId === 'dimensional-prism' && p >= 0.82) ||
      (versionId === 'kinetic-shatter' && p >= 0.68) ||
      versionId === 'orbital-pulse' ||
      versionId === 'chromatic-ignition';

    return (
      <svg
        viewBox="0 0 200 200"
        className="w-full h-full overflow-visible select-none"
        style={{
          filter:
            overrideChannel === 'shadow-plane'
              ? 'blur(7px) opacity(0.42)'
              : undefined,
        }}
      >
        <defs>
          {/* Authentic CANNA COLLECTIVE Diagonal Silver-to-White Metallic Gradient */}
          <linearGradient id={`canna-grad-${svgUid}`} x1="15%" y1="85%" x2="88%" y2="12%">
            <stop offset="0%" stopColor={palette.flowerShadow} />
            <stop offset="48%" stopColor={palette.flowerMid} />
            <stop offset="100%" stopColor={palette.flowerLight} />
          </linearGradient>

          {/* Diagonal Specular Sweep Gradient (Version 03 & 05) */}
          <linearGradient
            id={`canna-spec-${svgUid}`}
            x1={`${lerp(-60, 120, versionId === 'hero-spotlight-dock' ? windowProgress(p, 0.1, 0.55) : v5SpecularSweep)}%`}
            y1={`${lerp(-60, 120, versionId === 'hero-spotlight-dock' ? windowProgress(p, 0.1, 0.55) : v5SpecularSweep)}%`}
            x2={`${lerp(-20, 160, versionId === 'hero-spotlight-dock' ? windowProgress(p, 0.1, 0.55) : v5SpecularSweep)}%`}
            y2={`${lerp(-20, 160, versionId === 'hero-spotlight-dock' ? windowProgress(p, 0.1, 0.55) : v5SpecularSweep)}%`}
          >
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
            <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.95" />
            <stop offset="100%" stopColor={palette.secondary} stopOpacity="0" />
          </linearGradient>

          {/* Version 08 Vertical Laser Clip Path */}
          <clipPath id={`canna-laser-clip-${svgUid}`}>
            <rect
              x="0"
              y="0"
              width="200"
              height={
                versionId === 'chromatic-ignition' && !overrideChannel ? v8ScanY : 200
              }
            />
          </clipPath>
        </defs>

        {/* =================================================================
            LAYER 1: 8-AXIS 45° CAD CONSTRUCTION GUIDES & LOBE CIRCLES
        ================================================================== */}
        {!overrideChannel && (
          <g
            style={{
              opacity:
                (versionId === 'geometric-construction'
                  ? p < 0.72
                    ? 0.92
                    : showGuidesOverlay
                    ? 0.65
                    : 0
                  : showGuidesOverlay || layerFilter === 'guides-focus'
                  ? 0.72
                  : 0) * guidesWeight,
              transition: 'opacity 0.2s ease',
            }}
          >
            {/* Outer Petal Peak Construction Circle (R=84) */}
            <circle
              cx="100"
              cy="100"
              r="84"
              fill="none"
              stroke={palette.secondary}
              strokeWidth="1"
              strokeDasharray="3 4"
              style={{
                transformOrigin: '100px 100px',
                transform: `rotate(${p * 45}deg)`,
              }}
            />

            {/* Lobe-Center Ring (R=60) */}
            <circle
              cx="100"
              cy="100"
              r="60"
              fill="none"
              stroke={palette.primary}
              strokeWidth="0.9"
              strokeDasharray="380"
              strokeDashoffset={
                versionId === 'geometric-construction' ? lerp(380, 0, v2GuideDraw) : 0
              }
              opacity="0.6"
            />

            {/* Inner Star Cusp Circle (R=31.5) */}
            <circle
              cx="100"
              cy="100"
              r="31.5"
              fill="none"
              stroke={palette.secondary}
              strokeWidth="0.9"
              strokeDasharray="2 3"
              opacity="0.75"
            />

            {/* 8 Radial 45° Axes & 8 Tangent Lobe Construction Circles */}
            {rosette.lobes.map((lobe) => {
              const axisDraw =
                versionId === 'geometric-construction'
                  ? windowProgress(p, lobe.index * 0.03, 0.36 + lobe.index * 0.03)
                  : 1;
              const xOut = 100 + Math.cos(lobe.radCenter) * 95;
              const yOut = 100 + Math.sin(lobe.radCenter) * 95;

              return (
                <g key={`cad-lobe-${lobe.index}`} opacity={axisDraw}>
                  <line
                    x1="100"
                    y1="100"
                    x2={lerp(100, xOut, axisDraw)}
                    y2={lerp(100, yOut, axisDraw)}
                    stroke={palette.secondary}
                    strokeWidth="0.7"
                    strokeDasharray="2 3"
                    opacity="0.55"
                  />
                  {/* Tangent Lobe Construction Circle */}
                  <circle
                    cx={lobe.lobeCenterX}
                    cy={lobe.lobeCenterY}
                    r="24.4"
                    fill="none"
                    stroke={palette.secondary}
                    strokeWidth="0.75"
                    strokeDasharray="2 3"
                    opacity="0.45"
                  />
                  {/* Outer Peak CAD Vertex Box */}
                  <rect
                    x={lobe.outerPeakX - 2.2}
                    y={lobe.outerPeakY - 2.2}
                    width="4.4"
                    height="4.4"
                    fill="#0A0C12"
                    stroke={palette.secondary}
                    strokeWidth="1.1"
                  />
                </g>
              );
            })}
          </g>
        )}

        {/* =================================================================
            LAYER 2: ORBITAL DROPLETS, MAGNETIC TETHERS & SHOCKWAVE RINGS
        ================================================================== */}
        {!overrideChannel && (
          <g style={{ opacity: guidesWeight }}>
            {/* Version 03: Hero Docking Radial Shockwave Ring */}
            {versionId === 'hero-spotlight-dock' && v3DockShockwave > 0 && (
              <circle
                cx="100"
                cy="100"
                r={lerp(55, 165, easeOutQuint(v3DockShockwave))}
                fill="none"
                stroke={palette.flowerLight}
                strokeWidth={lerp(6, 0.5, v3DockShockwave)}
                opacity={1 - v3DockShockwave}
              />
            )}

            {/* Version 04: 8 Liquid Mercury Droplets Spiraling Inward */}
            {versionId === 'liquid-elastic' &&
              p < 0.54 &&
              rosette.lobes.map((lobe) => {
                const spiralAngle =
                  lobe.radCenter + lerp(-2.2, 0, v4DropletSpiral);
                const spiralR = lerp(135, 58, v4DropletSpiral);
                const dx = 100 + Math.cos(spiralAngle) * spiralR;
                const dy = 100 + Math.sin(spiralAngle) * spiralR;
                const dropAlpha =
                  p < 0.42 ? 1 : lerp(1, 0, windowProgress(p, 0.42, 0.54));

                return (
                  <g
                    key={`mercury-drop-${lobe.index}`}
                    transform={`translate(${dx}, ${dy}) rotate(${
                      lobe.angleDeg + lerp(-90, 0, v4DropletSpiral)
                    }) scale(${lerp(0.65, 1.25, v4DropletSpiral)}, ${lerp(
                      1.45,
                      0.78,
                      v4DropletSpiral
                    )})`}
                    opacity={dropAlpha}
                  >
                    <circle r="11" fill={`url(#canna-grad-${svgUid})`} />
                  </g>
                );
              })}

            {/* Version 04: Concentric Liquid Ripples */}
            {versionId === 'liquid-elastic' && v4Ripple1 > 0 && (
              <>
                <circle
                  cx="100"
                  cy="100"
                  r={lerp(50, 155, easeOutCubic(v4Ripple1))}
                  fill="none"
                  stroke={palette.secondary}
                  strokeWidth={lerp(4, 0.4, v4Ripple1)}
                  opacity={1 - v4Ripple1}
                />
                {v4Ripple2 > 0 && (
                  <circle
                    cx="100"
                    cy="100"
                    r={lerp(42, 135, easeOutCubic(v4Ripple2))}
                    fill="none"
                    stroke={palette.flowerLight}
                    strokeWidth={lerp(3, 0.4, v4Ripple2)}
                    opacity={1 - v4Ripple2}
                  />
                )}
              </>
            )}

            {/* Version 06: Magnetic Tether Vectors & Impact Shockwave */}
            {versionId === 'kinetic-shatter' && (
              <>
                {p < 0.68 &&
                  rosette.lobes.map((lobe) => {
                    const remain = 1 - v6Slam;
                    const sx = lobe.lobeCenterX + lobe.shardOffsetX * remain;
                    const sy = lobe.lobeCenterY + lobe.shardOffsetY * remain;
                    return (
                      <g
                        key={`mag-tether-${lobe.index}`}
                        opacity={lerp(0.9, 0, v6Slam)}
                      >
                        <line
                          x1={lobe.lobeCenterX}
                          y1={lobe.lobeCenterY}
                          x2={sx}
                          y2={sy}
                          stroke={palette.secondary}
                          strokeWidth="1.2"
                          strokeDasharray="3 3"
                        />
                        <circle cx={sx} cy={sy} r="2.8" fill={palette.secondary} />
                      </g>
                    );
                  })}
                {v6Shockwave > 0 && (
                  <circle
                    cx="100"
                    cy="100"
                    r={lerp(60, 165, easeOutQuint(v6Shockwave))}
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth={lerp(6, 0.5, v6Shockwave)}
                    opacity={1 - v6Shockwave}
                  />
                )}
              </>
            )}

            {/* Version 07: Subtle Counter-Rotating Planetary Telemetry Bezel */}
            {versionId === 'orbital-pulse' && (
              <circle
                cx="100"
                cy="100"
                r="94"
                fill="none"
                stroke={palette.secondary}
                strokeWidth="1.2"
                strokeDasharray="6 12 2 12"
                opacity="0.45"
                style={{
                  transformOrigin: '100px 100px',
                  transform: `rotate(${v7InnerCounterSpin}deg)`,
                }}
              />
            )}
          </g>
        )}

        {/* =================================================================
            LAYER 3: THE 8-PETAL CANNA COLLECTIVE ROSETTE BODY
        ================================================================== */}
        <g
          clipPath={
            versionId === 'chromatic-ignition' && !overrideChannel
              ? `url(#canna-laser-clip-${svgUid})`
              : undefined
          }
          style={{
            opacity: facetsWeight,
            transformOrigin: '100px 100px',
            transform:
              versionId === 'botanical-bloom'
                ? `rotate(${v1OverallRot}deg)`
                : versionId === 'geometric-construction'
                ? `rotate(${v2Rotate}deg)`
                : versionId === 'hero-spotlight-dock'
                ? `rotate(${v3SpinDeg}deg) scale(${v3DockBounce})`
                : versionId === 'kinetic-shatter'
                ? `scale(${v6RecoilScale})`
                : versionId === 'orbital-pulse'
                ? `rotate(${v7OuterSpin}deg)`
                : undefined,
          }}
        >
          {/* Version 02 Special: Continuous Scallop Wave Stroke Trace before Solid Flood */}
          {versionId === 'geometric-construction' && (
            <path
              d={rosette.centerlineWavePath}
              fill="none"
              stroke={overrideChannel ? channelStroke : `url(#canna-grad-${svgUid})`}
              strokeWidth={isWireframe ? '3' : lerp(4, 33, easeOutCubic(windowProgress(p, 0.32, 0.78)))}
              strokeLinejoin="round"
              strokeLinecap="round"
              strokeDasharray="620"
              strokeDashoffset={lerp(620, 0, v2RibbonTrace)}
              opacity={p >= 0.72 && !isWireframe ? lerp(1, 0, windowProgress(p, 0.72, 0.86)) : 1}
            />
          )}

          {/* UNIFIED SEAMLESS COMPOUND ROSETTE PATH (Matches Reference Image 100%) */}
          {useSeamlessCompoundPath ? (
            <g
              style={{
                transformOrigin: '100px 100px',
                transform:
                  versionId === 'chromatic-ignition' && overrideChannel === 'cyan'
                    ? `translate(${-11 * v8ChromaticIntensity}px, ${4 * v8ChromaticIntensity}px)`
                    : versionId === 'chromatic-ignition' && overrideChannel === 'magenta'
                    ? `translate(${11 * v8ChromaticIntensity}px, ${-4 * v8ChromaticIntensity}px)`
                    : undefined,
              }}
            >
              <path
                d={rosette.compoundRosettePath}
                fillRule="evenodd"
                fill={
                  isWireframe
                    ? 'none'
                    : overrideChannel
                    ? channelStroke
                    : `url(#canna-grad-${svgUid})`
                }
                fillOpacity={
                  versionId === 'geometric-construction'
                    ? v2SolidFlood
                    : overrideChannel
                    ? 0.55
                    : 1
                }
                stroke={
                  isWireframe || overrideChannel
                    ? channelStroke
                    : showGuidesOverlay
                    ? palette.secondary
                    : 'none'
                }
                strokeWidth={isWireframe ? '2.2' : '0.8'}
              />

              {/* Diagonal Chrome Specular Sweep Overlay (Versions 03 & 05) */}
              {(versionId === 'dimensional-prism' ||
                versionId === 'hero-spotlight-dock') &&
                !isWireframe &&
                !overrideChannel && (
                  <path
                    d={rosette.compoundRosettePath}
                    fillRule="evenodd"
                    fill={`url(#canna-spec-${svgUid})`}
                    style={{ mixBlendMode: 'screen' }}
                  />
                )}
            </g>
          ) : (
            /* 8 ARTICULATED INDIVIDUAL PETAL LOBES (During Active Bloom / Morph / 3D / Shatter Phases) */
            rosette.lobes.map((lobe) => {
              const i = lobe.index;
              const stagger = i * 0.052;

              let tx = 0;
              let ty = 0;
              let scaleX = 1;
              let scaleY = 1;
              let rotDeg = 0;
              let opacity = 1;

              if (versionId === 'botanical-bloom') {
                // Clockwise 45-degree sequential petal bloom with spring overshoot
                const bloomSpring = easeOutElasticSpring(
                  windowProgress(p, stagger, 0.56 + stagger),
                  0.26,
                  2.3
                );
                const fadeP = windowProgress(p, stagger, 0.22 + stagger);
                opacity = clamp(fadeP * 1.6, 0, 1);
                scaleX = clamp(bloomSpring, 0, 1.32);
                scaleY = clamp(bloomSpring, 0, 1.32);
                rotDeg = (1 - bloomSpring) * -55;
              } else if (versionId === 'geometric-construction') {
                opacity = v2SolidFlood;
              } else if (versionId === 'liquid-elastic') {
                // 8 lobes coalesce with viscous radial squash & stretch
                const lobeSpring = easeOutElasticSpring(
                  windowProgress(p, 0.22 + stagger * 0.65, 0.88),
                  0.23,
                  2.6
                );
                const fadeP = windowProgress(p, 0.2 + stagger * 0.6, 0.45 + stagger * 0.6);
                opacity = clamp(fadeP * 1.8, 0, 1);
                const delta = lobeSpring - 1;
                scaleY = clamp(0.2 + lobeSpring * 0.8 + delta * 0.45, 0.15, 1.48);
                scaleX = clamp(0.2 + lobeSpring * 0.8 - delta * 0.28, 0.15, 1.35);
                const radialPull = (1 - lobeSpring) * 32;
                tx = Math.cos(lobe.radCenter) * radialPull;
                ty = Math.sin(lobe.radCenter) * radialPull;
              } else if (versionId === 'dimensional-prism') {
                // 3D Origami Petal Hinge Unfold
                const foldP = easeOutBack(
                  windowProgress(p, 0.06 + stagger * 0.8, 0.74 + stagger * 0.4),
                  1.5
                );
                opacity = clamp(foldP * 1.4, 0, 1);
                scaleX = lerp(0.35, 1, foldP);
                scaleY = lerp(0.55, 1, foldP);
                const radialLift = (1 - foldP) * -26;
                tx = Math.cos(lobe.radCenter) * radialLift;
                ty = Math.sin(lobe.radCenter) * radialLift;
                rotDeg = (1 - foldP) * 38;
              } else if (versionId === 'kinetic-shatter') {
                // Zero-G Shard Drift -> Exponential Ballistic Slam
                const driftWobble =
                  Math.sin((v6Drift + i * 0.25) * Math.PI * 2) * 6;
                const remain = 1 - v6Slam;
                tx = (lobe.shardOffsetX + driftWobble) * remain;
                ty = (lobe.shardOffsetY - driftWobble) * remain;
                rotDeg = lobe.shardRot * remain;
                const s = lerp(0.55, 1.0, v6Slam);
                scaleX = s;
                scaleY = s;
                opacity = lerp(0.35, 1.0, v6Slam);
              }

              return (
                <g
                  key={`petal-lobe-${i}`}
                  opacity={opacity}
                  transform={`translate(${tx}, ${ty})`}
                  style={{
                    transformOrigin: `${lobe.lobeCenterX}px ${lobe.lobeCenterY}px`,
                  }}
                >
                  <g
                    style={{
                      transformOrigin: '100px 100px',
                      transform: `rotate(${rotDeg}deg) scale(${scaleX}, ${scaleY})`,
                    }}
                  >
                    <path
                      d={lobe.individualPetalPath}
                      fill={
                        isWireframe
                          ? 'none'
                          : overrideChannel
                          ? channelStroke
                          : `url(#canna-grad-${svgUid})`
                      }
                      stroke={
                        isWireframe || overrideChannel
                          ? channelStroke
                          : showGuidesOverlay
                          ? palette.secondary
                          : `url(#canna-grad-${svgUid})`
                      }
                      strokeWidth={isWireframe ? '2' : '0.6'}
                      strokeLinejoin="round"
                    />
                  </g>
                </g>
              );
            })
          )}
        </g>

        {/* =================================================================
            LAYER 4: INNER 8-POINTED STAR APERTURE HIGHLIGHT (CORE FOCUS)
        ================================================================== */}
        {!overrideChannel &&
          (showGuidesOverlay ||
            layerFilter === 'core-focus' ||
            (versionId === 'botanical-bloom' && p > 0.25 && p < 0.82)) && (
            <g
              style={{
                opacity:
                  (layerFilter === 'core-focus'
                    ? 0.95
                    : versionId === 'botanical-bloom'
                    ? Math.sin(windowProgress(p, 0.25, 0.82) * Math.PI) * 0.75
                    : 0.45) * coreWeight,
                transformOrigin: '100px 100px',
                transform: `scale(${
                  versionId === 'botanical-bloom' ? clamp(v1StarRingPop, 0, 1.15) : 1
                })`,
              }}
            >
              <path
                d={rosette.innerStarCutoutPath}
                fill="none"
                stroke={palette.secondary}
                strokeWidth="1.6"
              />
            </g>
          )}

        {/* =================================================================
            LAYER 5: IMPACT FLASHES & LASER SCAN BEAM OVERLAYS
        ================================================================== */}
        {/* Version 06: Magnetic Weld Impact Flash */}
        {versionId === 'kinetic-shatter' && !overrideChannel && v6ImpactFlash > 0.01 && (
          <g opacity={v6ImpactFlash} style={{ pointerEvents: 'none' }}>
            <circle
              cx="100"
              cy="100"
              r={lerp(25, 110, 1 - v6ImpactFlash)}
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="4"
            />
          </g>
        )}

        {/* Version 08: Active Horizontal Laser Scan Beam + Anamorphic Core Flare */}
        {versionId === 'chromatic-ignition' && !overrideChannel && (
          <g style={{ pointerEvents: 'none' }}>
            {p > 0.03 && p < 0.79 && (
              <g>
                <line
                  x1="4"
                  y1={v8ScanY}
                  x2="196"
                  y2={v8ScanY}
                  stroke="#EC4899"
                  strokeWidth="7"
                  opacity="0.55"
                  style={{ filter: 'blur(4px)' }}
                />
                <line
                  x1="8"
                  y1={v8ScanY}
                  x2="192"
                  y2={v8ScanY}
                  stroke="#FFFFFF"
                  strokeWidth="2.2"
                />
              </g>
            )}
            {v8FlareIntensity > 0.02 && (
              <g opacity={v8FlareIntensity}>
                <ellipse
                  cx="100"
                  cy="100"
                  rx={lerp(30, 145, v8FlareIntensity)}
                  ry="3"
                  fill="#38BDF8"
                  style={{ filter: 'blur(2px)' }}
                />
                <ellipse
                  cx="100"
                  cy="100"
                  rx={lerp(15, 95, v8FlareIntensity)}
                  ry="1.4"
                  fill="#FFFFFF"
                />
              </g>
            )}
          </g>
        )}
      </svg>
    );
  };

  // ============================================================================
  // RENDER HELPER: 3D MULTI-PLANE STACK CONTAINER FOR THE FLOWER MARK
  // ============================================================================
  const renderFlowerWith3DAndEffects = (
    sizePx: number,
    isMacroStandalone = false
  ) => {
    const rotX =
      (versionId === 'dimensional-prism' || exploded3DView ? v5RotX : 0) +
      pointerTilt.y * 10;
    const rotY =
      (versionId === 'dimensional-prism' || exploded3DView ? v5RotY : 0) +
      pointerTilt.x * 10;
    const rotZ =
      versionId === 'dimensional-prism' || exploded3DView ? v5RotZ : 0;

    // Combine Version 03 Hero Macro Zoom or Hero-Dock Mode transform when inside the 'O' slot
    const applyHeroTranslation = !isMacroStandalone;
    const tx = applyHeroTranslation
      ? (versionId === 'hero-spotlight-dock' ? v3OffsetX : 0) + heroModeExtraX
      : 0;
    const ty = applyHeroTranslation
      ? versionId === 'hero-spotlight-dock'
        ? v3OffsetY
        : 0
      : 0;
    const scaleBoost = applyHeroTranslation
      ? (versionId === 'hero-spotlight-dock' ? v3MacroScale : 1) *
        heroModeExtraScale
      : 1;

    return (
      <div
        className="relative flex items-center justify-center shrink-0 select-none z-20"
        style={{
          width: `${sizePx}px`,
          height: `${sizePx}px`,
          transformStyle: 'preserve-3d',
          transform: `translate3d(${tx}px, ${ty}px, 0px) scale(${scaleBoost}) rotateX(${rotX}deg) rotateY(${rotY}deg) rotateZ(${rotZ}deg)`,
        }}
      >
        {/* Subtle Radial Backlight Glow behind the 8-Petal Flower */}
        <div
          className="absolute -inset-3 rounded-full pointer-events-none"
          style={{
            background: `radial-gradient(circle, ${palette.glow} 0%, transparent 70%)`,
            opacity: wireframeOnly ? 0.2 : 0.65,
            filter: 'blur(14px)',
            transform: 'translateZ(-25px)',
          }}
        />

        {/* 3D EXTRUSION PLANES (Active in Version 05 or when 3D Explode is toggled on) */}
        {(versionId === 'dimensional-prism' || exploded3DView) &&
          v5PlaneSpread > 0.02 && (
            <>
              <div
                className="absolute inset-0 pointer-events-none"
                style={{ transform: `translateZ(${-48 * v5PlaneSpread}px)` }}
              >
                {renderCannaFlowerSvg('shadow-plane', isMacroStandalone)}
              </div>
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  transform: `translateZ(${-24 * v5PlaneSpread}px)`,
                  opacity: 0.6,
                }}
              >
                {renderCannaFlowerSvg('rear-wireframe', isMacroStandalone)}
              </div>
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  transform: `translateZ(${26 * v5PlaneSpread}px)`,
                  opacity: 0.45,
                }}
              >
                {renderCannaFlowerSvg('crown-plane', isMacroStandalone)}
              </div>
            </>
          )}

        {/* VERSION 08: WIREFRAME SKELETON & RGB CHROMATIC SPLIT CHANNELS */}
        {versionId === 'chromatic-ignition' && (
          <>
            <div className="absolute inset-0 pointer-events-none opacity-65">
              {renderCannaFlowerSvg('wireframe-underlay', isMacroStandalone)}
            </div>
            {v8ChromaticIntensity > 0.02 && (
              <>
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    mixBlendMode: 'screen',
                    opacity: 0.75 * v8ChromaticIntensity,
                  }}
                >
                  {renderCannaFlowerSvg('cyan', isMacroStandalone)}
                </div>
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    mixBlendMode: 'screen',
                    opacity: 0.75 * v8ChromaticIntensity,
                  }}
                >
                  {renderCannaFlowerSvg('magenta', isMacroStandalone)}
                </div>
              </>
            )}
          </>
        )}

        {/* FOREGROUND 8-PETAL CANNA COLLECTIVE ROSETTE */}
        <div className="relative inset-0 w-full h-full">
          {renderCannaFlowerSvg(undefined, isMacroStandalone)}
        </div>
      </div>
    );
  };

  // ============================================================================
  // RENDER HELPER: ANIMATED CHARACTERS FOR "CANNA" & "C...LLECTIVE"
  // ============================================================================
  const renderAnimatedGlyphSequence = (
    text: string,
    lineRole: 'top-canna' | 'bottom-prefix-c' | 'bottom-suffix-llective',
    fontSizePx: number
  ) => {
    const chars = text.toUpperCase().split('');
    const textColor = lightSurface ? '#111318' : palette.textPrimary;

    // Version 06 Special: Horizontal Split-Seam Shear Weld
    if (versionId === 'kinetic-shatter') {
      const shearP = easeInOutExpo(windowProgress(p, 0.5, 0.86));
      const offsetPx = (1 - shearP) * (compactMode ? 36 : 85);
      const fadeAlpha = clamp(windowProgress(p, 0.44, 0.66) * 1.6, 0, 1);

      return (
        <div
          className="relative inline-flex font-sans font-extrabold uppercase select-none"
          style={{
            fontSize: `${fontSizePx}px`,
            lineHeight: 1.0,
            letterSpacing: '0.085em',
            color: textColor,
            opacity: fadeAlpha,
          }}
        >
          <span
            style={{
              clipPath: 'inset(0 0 49% 0)',
              transform: `translateX(${-offsetPx}px)`,
            }}
          >
            {text}
          </span>
          <span
            className="absolute inset-0"
            style={{
              clipPath: 'inset(50% 0 0 0)',
              transform: `translateX(${offsetPx}px)`,
            }}
          >
            {text}
          </span>
        </div>
      );
    }

    return (
      <div
        className="inline-flex items-center font-sans font-extrabold uppercase select-none"
        style={{
          fontSize: `${fontSizePx}px`,
          lineHeight: 1.0,
          letterSpacing:
            versionId === 'geometric-construction'
              ? `${lerp(
                  0.26,
                  0.085,
                  easeOutQuint(windowProgress(p, 0.46, 0.92))
                )}em`
              : '0.085em',
          perspective: '700px',
        }}
      >
        {chars.map((char, idx) => {
          // Calculate character index distance from the Flower 'O' slot for radial ripple/impulse effects
          const distFromFlower =
            lineRole === 'bottom-prefix-c'
              ? 1
              : lineRole === 'bottom-suffix-llective'
              ? idx + 1
              : idx + 2;

          const stagger = distFromFlower * 0.036;
          const charP = windowProgress(p, 0.38 + stagger, 0.86 + stagger * 0.5);

          let charTransform = 'none';
          let charOpacity = 1;
          let displayChar = char === ' ' ? '\u00A0' : char;
          let charColor = textColor;
          let textShadow = 'none';

          if (versionId === 'botanical-bloom') {
            // Smooth parting around the blooming flower + baseline rise
            const settleP = easeOutCubic(
              windowProgress(p, 0.32 + stagger, 0.86 + stagger * 0.4)
            );
            charOpacity = clamp(settleP * 1.4, 0, 1);
            const pushX =
              lineRole === 'bottom-prefix-c'
                ? lerp(-18, 0, settleP)
                : lineRole === 'bottom-suffix-llective'
                ? lerp(22, 0, settleP)
                : 0;
            const pushY = lineRole === 'top-canna' ? lerp(18, 0, settleP) : 0;
            charTransform = `translate3d(${pushX}px, ${pushY}px, 0)`;
          } else if (versionId === 'geometric-construction') {
            const easeP = easeOutCubic(charP);
            charOpacity = easeP;
            charTransform = `translateY(${lerp(8, 0, easeP)}px)`;
          } else if (versionId === 'hero-spotlight-dock') {
            // Triggered by the flower docking into the 'O' slot around p=0.62
            const impactP = easeOutBack(
              windowProgress(p, 0.56 + distFromFlower * 0.032, 0.92),
              1.65
            );
            const fadeP = windowProgress(
              p,
              0.54 + distFromFlower * 0.032,
              0.76 + distFromFlower * 0.025
            );
            charOpacity = clamp(fadeP * 1.8, 0, 1);
            const kickX =
              lineRole === 'bottom-prefix-c'
                ? (1 - impactP) * -28
                : lineRole === 'bottom-suffix-llective'
                ? (1 - impactP) * 32
                : 0;
            const kickY =
              lineRole === 'top-canna' ? (1 - impactP) * -22 : 0;
            charTransform = `translate3d(${kickX}px, ${kickY}px, 0) scale(${lerp(
              0.82,
              1,
               clamp(fadeP, 0, 1)
            )})`;
          } else if (versionId === 'liquid-elastic') {
            // Ripple wave radiating from the coalesced flower 'O'
            const springP = easeOutElasticSpring(
              windowProgress(p, 0.42 + distFromFlower * 0.038, 0.95),
              0.26,
              2.4
            );
            charOpacity = clamp(charP * 2.2, 0, 1);
            const dy = (1 - springP) * 26;
            const sy = clamp(1 + (springP - 1) * 0.48, 0.74, 1.38);
            const sx = clamp(1 - (springP - 1) * 0.25, 0.8, 1.22);
            charTransform = `translateY(${dy}px) scale(${sx}, ${sy})`;
          } else if (versionId === 'dimensional-prism') {
            // 3D X-Axis Hinge Flip + Traveling Chrome Highlight
            const flipP = easeOutBack(charP, 1.4);
            charOpacity = clamp(charP * 1.8, 0, 1);
            const rotX = lerp(-86, 0, flipP);
            charTransform = `rotateX(${rotX}deg)`;
            const sweepPos = v5SpecularSweep * 10;
            if (
              Math.abs(sweepPos - distFromFlower) < 1.35 &&
              v5SpecularSweep > 0.1 &&
              v5SpecularSweep < 0.96
            ) {
              charColor = '#FFFFFF';
              textShadow = `0 0 18px ${palette.secondary}`;
            }
          } else if (versionId === 'orbital-pulse') {
            // Continuous living silver shimmer synced to the rotating flower
            const wave = Math.sin(p * Math.PI * 2 - distFromFlower * 0.45);
            charTransform = `translateY(${wave * 1.8}px)`;
            if (wave > 0.6) {
              charColor = '#FFFFFF';
              textShadow = `0 0 14px ${palette.glow}`;
            }
          } else if (versionId === 'chromatic-ignition') {
            const decodeP = windowProgress(
              p,
              0.38 + distFromFlower * 0.04,
              0.74 + distFromFlower * 0.035
            );
            charOpacity = clamp(
              windowProgress(
                p,
                0.3 + distFromFlower * 0.03,
                0.52 + distFromFlower * 0.03
              ),
              0,
              1
            );
            if (decodeP > 0 && decodeP < 1) {
              const cIdx = Math.floor(
                (p * 30 + distFromFlower * 3) % CIPHER_GLYPHS.length
              );
              displayChar = CIPHER_GLYPHS[cIdx];
              charColor = palette.secondary;
              textShadow = `-2px 0px #EC4899, 2px 0px #38BDF8`;
            }
          }

          return (
            <span
              key={`${lineRole}-${idx}`}
              className="inline-block will-change-transform"
              style={{
                transform: charTransform,
                opacity: charOpacity,
                color: charColor,
                textShadow,
                transformOrigin: '50% 80%',
              }}
            >
              {displayChar}
            </span>
          );
        })}
      </div>
    );
  };

  // ============================================================================
  // SIZING CALCULATIONS FOR THE EXACT REFERENCE LOCKUP & MACRO EMBLEM
  // ============================================================================
  const wordmarkFontSizePx = compactMode
    ? 23
    : Math.round(64 * logoScaleMultiplier);

  // In the CANNA COLLECTIVE reference logo, the 8-petal flower replacing the 'O'
  // is ~1.22x the cap-height so its top and bottom petals optically overshoot the cap & baseline.
  const inlineFlowerSizePx = Math.round(wordmarkFontSizePx * 1.24);

  // Standalone Macro Emblem size (for Pure Logo Mode or Dual Showcase Mode)
  const macroEmblemSizePx = compactMode
    ? 145
    : layout === 'logo-hero' || layerFilter === 'logo-only'
    ? Math.round(330 * logoScaleMultiplier)
    : Math.round(210 * logoScaleMultiplier);

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative w-full h-full flex flex-col items-center justify-center px-4"
      style={{ perspective: '1200px' }}
    >
      {/* =================================================================
          MODE 1: PURE MACRO 8-PETAL FLOWER EMBLEM (100% LOGO FOCUS)
      ================================================================== */}
      {!showText ? (
        <div className="relative flex flex-col items-center justify-center gap-4">
          {renderFlowerWith3DAndEffects(macroEmblemSizePx, true)}
          {!compactMode && (
            <div className="font-mono text-[11px] uppercase tracking-[0.25em] text-slate-400">
              CANNA COLLECTIVE // 8-LOBED ROSETTE MARK (MACRO STAGE)
            </div>
          )}
        </div>
      ) : (
        /* =================================================================
            MODE 2 & 3: THE AUTHENTIC "CANNA / C✿LLECTIVE" BRAND LOCKUP
            (With optional Dual Macro Emblem Showcase above)
        ================================================================== */
        <div className="relative flex flex-col items-center justify-center gap-8">
          {/* Optional Macro 8-Petal Emblem Showcase Above Lockup (when layout === 'dual-showcase') */}
          {layout === 'dual-showcase' && !compactMode && (
            <div className="relative flex flex-col items-center">
              {renderFlowerWith3DAndEffects(macroEmblemSizePx, true)}
              <div className="mt-2 px-3 py-0.5 rounded-full bg-white/[0.04] border border-white/10 font-mono text-[10px] tracking-[0.2em] uppercase text-sky-300">
                MACRO 8-PETAL EMBLEM INSPECTOR
              </div>
            </div>
          )}

          {/* ===============================================================
              THE EXACT TWO-LINE "CANNA / C✿LLECTIVE" REFERENCE LOCKUP
              - Line 1: "CANNA" flush right-aligned above "CTIVE"
              - Line 2: "C" + [8-Petal Flower 'O' Mark] + "LLECTIVE"
          ================================================================ */}
          <div className="relative inline-flex flex-col items-end">
            {/* Optional CAD Right-Alignment Caliper Guides (Visible in Version 02 or CAD Guides mode) */}
            {(showGuidesOverlay || versionId === 'geometric-construction') &&
              !compactMode && (
                <>
                  {/* Flush-Right Alignment Guide Line */}
                  <div
                    className="absolute -right-3 -top-3 -bottom-3 w-[1px] pointer-events-none"
                    style={{
                      background: `linear-gradient(to bottom, transparent, ${palette.secondary}88, transparent)`,
                    }}
                  />
                  {/* Baseline & Capline Technical Rules */}
                  <div
                    className="absolute -left-4 -right-4 bottom-0 h-[1px] pointer-events-none"
                    style={{
                      background: `linear-gradient(to right, transparent, ${palette.secondary}44, transparent)`,
                    }}
                  />
                </>
              )}

            {/* TOP ROW: "CANNA" (Right-Aligned flush with the end of COLLECTIVE) */}
            <div
              className="flex items-center justify-end"
              style={{
                marginBottom: `${Math.max(1, Math.round(wordmarkFontSizePx * 0.09))}px`,
                // Compensate for the trailing letter-spacing on the last glyph so right edges align flush
                marginRight: '0px',
              }}
            >
              {renderAnimatedGlyphSequence(
                topLineText || 'CANNA',
                'top-canna',
                wordmarkFontSizePx
              )}
            </div>

            {/* BOTTOM ROW: "C" + [8-PETAL FLOWER LOGO AS 'O'] + "LLECTIVE" */}
            <div className="flex items-center justify-end">
              {/* Leading "C" */}
              {renderAnimatedGlyphSequence(
                bottomPrefixText || 'C',
                'bottom-prefix-c',
                wordmarkFontSizePx
              )}

              {/* THE HERO 8-PETAL CANNA COLLECTIVE FLOWER EMBLEM REPLACING 'O' */}
              <div
                className="relative flex items-center justify-center"
                style={{
                  marginLeft: `${Math.round(wordmarkFontSizePx * -0.03)}px`,
                  marginRight: `${Math.round(wordmarkFontSizePx * 0.11)}px`,
                }}
              >
                {renderFlowerWith3DAndEffects(inlineFlowerSizePx, false)}
              </div>

              {/* Trailing "LLECTIVE" */}
              {renderAnimatedGlyphSequence(
                bottomSuffixText || 'LLECTIVE',
                'bottom-suffix-llective',
                wordmarkFontSizePx
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
