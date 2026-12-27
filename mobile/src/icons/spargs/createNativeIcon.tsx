import type { ReactElement } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { FRONT_STROKE, frontOptical, type Glyph, type OpticalSize, type Tone } from './types';

export type NativeIconProps<S extends string = string> = {
  size?: number;
  /** Ink. */
  color?: string;
  state?: S;
  treatment?: 'line' | 'accent' | 'duotone';
  /** Overrides the orange. Defaults to the state's own tone. */
  accent?: string;
  /** Pale layer for duotone. Pass #1E3A5F on dark screens. */
  tint?: string;
  /** Read out by TalkBack and VoiceOver. Leave it out when a label sits beside the icon. */
  title?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export type NativeIcon<S extends string = string> = {
  (props: NativeIconProps<S>): ReactElement;
  glyph: Glyph<S>;
  displayName?: string;
};

const TONE: Record<Exclude<Tone, 'muted'>, string> = { success: '#0D9488', warning: '#B45309', error: '#DC2626' };

/** The same drawings as the web, rendered with react-native-svg. */
export function createNativeIcon<S extends string>(glyph: Glyph<S>): NativeIcon<S> {
  const first = Object.keys(glyph.states)[0] as S;
  function Icon({ size = 20, color = '#00468B', state = first, treatment = 'line', accent, tint = '#DDEAF6', title, style, testID }: NativeIconProps<S>) {
    const optical = frontOptical(size);
    const master: OpticalSize = treatment === 'duotone' && optical < 24 ? 24 : optical;
    const tone = glyph.states[state]?.tone;
    const live = treatment === 'line' || tone === 'muted' ? color : (accent ?? (tone ? TONE[tone] : '#F37021'));
    const a11y = title
      ? ({ accessible: true, accessibilityRole: 'image', accessibilityLabel: title } as const)
      : ({ accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' } as const);
    return (
      <Svg width={size} height={size} viewBox={`0 0 ${master} ${master}`} fill="none" style={style} testID={testID} {...a11y}>
        {glyph.masters[master].map((e, i) => {
          if ((e.s && !e.s.includes(state)) || (e.r === 'tint' && treatment !== 'duotone')) return null;
          const fill = e.r === 'ink' || e.r === 'track' ? color : e.r === 'accent' || e.r === 'soft' ? live : e.r === 'tint' ? tint : undefined;
          return fill ? (
            <Path key={i} d={e.d} fill={fill} fillOpacity={e.r === 'track' ? 0.24 : 1} />
          ) : (
            <Path key={i} d={e.d} fill="none" stroke={e.r === 'accentLine' ? live : color} strokeWidth={e.w ?? FRONT_STROKE[master]} strokeLinecap="round" strokeLinejoin="round" />
          );
        })}
      </Svg>
    );
  }
  Icon.glyph = glyph;
  Icon.displayName = glyph.name;
  return Icon;
}
