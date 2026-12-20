/**
 * Spargs Mobile Design System — App Icons
 *
 * Single icon boundary for the whole app. Screens import semantic names from
 * here (`MapPin`, `ShoppingCart`, ...) instead of an icon vendor directly, so
 * the icon family can change in one place. The web app uses Phosphor
 * (@phosphor-icons/react); mobile matches it with phosphor-react-native.
 *
 * `strokeWidth` is accepted for backwards compatibility with the old Feather
 * call sites and ignored: Phosphor expresses weight through `weight`.
 */
import type { ComponentType } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import {
  ArrowLeft as PhosphorArrowLeft,
  ArrowRight as PhosphorArrowRight,
  ArrowsClockwise,
  Bag,
  Basket,
  Bicycle,
  CaretDown,
  CaretLeft,
  CaretRight,
  CaretUp,
  Check as PhosphorCheck,
  CheckCircle,
  Clock as PhosphorClock,
  ClockCounterClockwise,
  Crosshair,
  Gear,
  Heart as PhosphorHeart,
  Hourglass as PhosphorHourglass,
  House,
  Lock as PhosphorLock,
  MagnifyingGlass,
  MapPin as PhosphorMapPin,
  MapTrifold,
  Minus as PhosphorMinus,
  NavigationArrow,
  Package as PhosphorPackage,
  Plus as PhosphorPlus,
  SignOut,
  ShoppingCart as PhosphorShoppingCart,
  SquaresFour,
  Star as PhosphorStar,
  Storefront,
  Tag as PhosphorTag,
  Trash,
  Tray,
  User as PhosphorUser,
  Warning,
  WarningCircle,
  WifiSlash,
  X as PhosphorX,
  XCircle as PhosphorXCircle,
  SpeakerHigh,
  SpeakerX,
  type IconProps as PhosphorIconProps,
  type IconWeight,
} from 'phosphor-react-native';

export type IconProps = {
  size?: number;
  color?: string;
  /** @deprecated Phosphor uses `weight`; kept so old call sites compile. */
  strokeWidth?: number;
  /** A non-empty fill switches the icon to Phosphor's fill weight. */
  fill?: string;
  weight?: IconWeight;
  style?: StyleProp<ViewStyle>;
};

function icon(Component: ComponentType<PhosphorIconProps>): ComponentType<IconProps> {
  return function AppIcon({ size = 20, color = '#17211D', fill, weight, style }: IconProps) {
    const filled = fill != null && fill !== 'none' && fill !== 'transparent';
    return (
      <Component
        size={size}
        color={filled ? fill : color}
        weight={weight ?? (filled ? 'fill' : 'regular')}
        style={style}
      />
    );
  };
}

export const ArrowLeft = icon(PhosphorArrowLeft);
export const ArrowRight = icon(PhosphorArrowRight);
export const AlertCircle = icon(WarningCircle);
export const AlertTriangle = icon(Warning);
export const Bike = icon(Bicycle);
export const Check = icon(PhosphorCheck);
export const CheckCircle2 = icon(CheckCircle);
export const ChevronDown = icon(CaretDown);
export const ChevronLeft = icon(CaretLeft);
export const ChevronRight = icon(CaretRight);
export const ChevronUp = icon(CaretUp);
export const Clock = icon(PhosphorClock);
export const Heart = icon(PhosphorHeart);
export const History = icon(ClockCounterClockwise);
export const Home = icon(House);
export const Hourglass = icon(PhosphorHourglass);
export const Inbox = icon(Tray);
export const LayoutGrid = icon(SquaresFour);
export const LocateFixed = icon(Crosshair);
export const Lock = icon(PhosphorLock);
export const LogOut = icon(SignOut);
export const Map = icon(MapTrifold);
export const MapPin = icon(PhosphorMapPin);
export const Minus = icon(PhosphorMinus);
export const Navigation = icon(NavigationArrow);
export const Package = icon(PhosphorPackage);
export const PackageCheck = icon(PhosphorPackage);
export const PackageSearch = icon(MagnifyingGlass);
export const Plus = icon(PhosphorPlus);
export const RefreshCw = icon(ArrowsClockwise);
export const Search = icon(MagnifyingGlass);
export const SearchX = icon(PhosphorX);
export const Settings = icon(Gear);
export const ShoppingBag = icon(Bag);
export const ShoppingBasket = icon(Basket);
export const ShoppingCart = icon(PhosphorShoppingCart);
export const Star = icon(PhosphorStar);
export const Store = icon(Storefront);
export const Tag = icon(PhosphorTag);
export const Trash2 = icon(Trash);
export const User = icon(PhosphorUser);
export const Volume2 = icon(SpeakerHigh);
export const VolumeX = icon(SpeakerX);
export const WifiOff = icon(WifiSlash);
export const X = icon(PhosphorX);
export const XCircle = icon(PhosphorXCircle);
