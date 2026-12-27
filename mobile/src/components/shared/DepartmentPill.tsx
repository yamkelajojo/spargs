import { useRef, useState, type ComponentRef } from 'react';
import { Dimensions, Modal, Pressable, StyleSheet, View } from 'react-native';
import { BlurView } from 'expo-blur';
import Animated, { FadeIn, ZoomInEasyDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme';
import { DEPARTMENTS, useDepartment, type DepartmentId } from '../../stores/department';
import { NxibaIcon, SellaIcon } from '../../icons/spargs';
import { useTheme as useIconTheme } from '../../theme';
import { SpargsLogo } from '../brand/SpargsLogo';
import { TactilePressable } from './TactilePressable';
import { useReducedMotion } from './useReducedMotion';

const TARGET = 44;
const PANEL_WIDTH = 56;

/** The brand mark for a department: S, Sella bottle or Nxiba hanger. */
function DepartmentMark({ id, size = 30 }: { id: DepartmentId; size?: number }) {
  const theme = useIconTheme();
  if (id === 'grocery') return <SpargsLogo variant="monogram-mark" state="idle" size={size} decorative />;
  const Mark = id === 'sella' ? SellaIcon : NxibaIcon;
  return <Mark size={size} color={theme.colors.text.primary} treatment="accent" />;
}

/**
 * DepartmentPill - the Spargs / Sella / Nxiba switch.
 *
 * Collapsed it shows only the active department's mark in a 44px target.
 * Tapping morphs it open into a glass dropdown of all three marks (icons, no
 * words); picking one collapses the panel immediately while the visible mark
 * morphs into the newly selected department. Sits in the logo row on Home and
 * in the Browse header.
 */
export function DepartmentPill() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const department = useDepartment((s) => s.department);
  const setDepartment = useDepartment((s) => s.setDepartment);
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState({ top: insets.top + 56, right: 16 });
  const pillRef = useRef<ComponentRef<typeof View>>(null);

  const openMenu = () => {
    // Anchor the dropdown under the pill. The fallback above covers the first
    // frame (and environments without a native measure, e.g. tests).
    pillRef.current?.measureInWindow?.((x, y, width, height) => {
      setAnchor({
        top: y + height + 6,
        right: Math.max(8, Dimensions.get('window').width - (x + width)),
      });
    });
    setOpen(true);
  };

  const select = (id: DepartmentId) => {
    setOpen(false);
    if (id !== department) setDepartment(id);
  };

  const active = DEPARTMENTS.find((d) => d.id === department) ?? DEPARTMENTS[0];

  return (
    <View ref={pillRef} collapsable={false}>
      <TactilePressable
        haptic="selection"
        onPress={openMenu}
        accessibilityRole="button"
        accessibilityLabel={`Department: ${active.label}. Change department`}
        accessibilityState={{ expanded: open }}
        style={{
          width: TARGET,
          height: TARGET,
          borderRadius: TARGET / 2,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: theme.colors.surface.primary,
          borderWidth: 1,
          borderColor: theme.colors.border.subtle,
        }}
      >
        <DepartmentMark id={department} />
      </TactilePressable>

      <Modal
        transparent
        visible={open}
        animationType="none"
        statusBarTranslucent
        onRequestClose={() => setOpen(false)}
      >
        <Pressable
          style={{ flex: 1 }}
          onPress={() => setOpen(false)}
          accessibilityRole="button"
          accessibilityLabel="Close department menu"
        >
          <Animated.View
            entering={reduceMotion ? undefined : ZoomInEasyDown.duration(220)}
            style={{ position: 'absolute', top: anchor.top, right: anchor.right, width: PANEL_WIDTH }}
          >
            <BlurView
              intensity={60}
              tint={theme.name === 'dark' ? 'dark' : 'light'}
              style={{
                borderRadius: PANEL_WIDTH / 2,
                overflow: 'hidden',
                borderWidth: StyleSheet.hairlineWidth,
                borderColor: theme.colors.border.subtle,
                backgroundColor:
                  theme.name === 'dark' ? 'rgba(9, 21, 36, 0.62)' : 'rgba(255, 255, 255, 0.62)',
                paddingVertical: 6,
                alignItems: 'center',
                gap: 2,
              }}
            >
              {DEPARTMENTS.map((d, index) => {
                const selected = d.id === department;
                return (
                  <Animated.View
                    key={d.id}
                    entering={
                      reduceMotion ? undefined : FadeIn.delay(30 + index * 40).duration(180)
                    }
                  >
                    <TactilePressable
                      haptic="selection"
                      onPress={() => select(d.id)}
                      accessibilityRole="menuitem"
                      accessibilityLabel={`Shop ${d.label}`}
                      accessibilityState={{ selected }}
                      style={{
                        width: TARGET,
                        height: TARGET,
                        borderRadius: TARGET / 2,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: selected ? theme.colors.accent.soft : 'transparent',
                        borderWidth: selected ? 1 : 0,
                        borderColor: theme.colors.accent.primary,
                      }}
                    >
                      <DepartmentMark id={d.id} />
                    </TactilePressable>
                  </Animated.View>
                );
              })}
            </BlurView>
          </Animated.View>
        </Pressable>
      </Modal>
    </View>
  );
}
