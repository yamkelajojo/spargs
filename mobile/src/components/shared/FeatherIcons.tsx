import type { ComponentType } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { Feather } from '@expo/vector-icons';

type IconProps = { size?: number; color?: string; strokeWidth?: number; fill?: string; style?: StyleProp<ViewStyle> };
type FeatherName = React.ComponentProps<typeof Feather>['name'];

function icon(name: FeatherName): ComponentType<IconProps> {
  return function FeatherIcon({ size = 20, color = '#17211D', style }: IconProps) {
    return <Feather name={name} size={size} color={color} style={style} />;
  };
}

export const ArrowLeft = icon('arrow-left');
export const ArrowRight = icon('arrow-right');
export const AlertCircle = icon('alert-circle');
export const AlertTriangle = icon('alert-triangle');
export const Bike = icon('truck');
export const Check = icon('check');
export const CheckCircle2 = icon('check-circle');
export const ChevronDown = icon('chevron-down');
export const ChevronLeft = icon('chevron-left');
export const ChevronRight = icon('chevron-right');
export const ChevronUp = icon('chevron-up');
export const Clock = icon('clock');
export const Heart = icon('heart');
export const History = icon('clock');
export const Home = icon('home');
export const Hourglass = icon('loader');
export const Inbox = icon('inbox');
export const LayoutGrid = icon('grid');
export const LocateFixed = icon('crosshair');
export const Lock = icon('lock');
export const LogOut = icon('log-out');
export const Map = icon('map');
export const MapPin = icon('map-pin');
export const Minus = icon('minus');
export const Navigation = icon('navigation');
export const Package = icon('package');
export const PackageCheck = icon('package');
export const PackageSearch = icon('search');
export const Plus = icon('plus');
export const RefreshCw = icon('refresh-cw');
export const Search = icon('search');
export const SearchX = icon('x');
export const Settings = icon('settings');
export const ShoppingBag = icon('shopping-bag');
export const ShoppingBasket = icon('shopping-bag');
export const ShoppingCart = icon('shopping-cart');
export const Star = icon('star');
export const Store = icon('shopping-bag');
export const Tag = icon('tag');
export const Trash2 = icon('trash-2');
export const User = icon('user');
export const Volume2 = icon('volume-2');
export const VolumeX = icon('volume-x');
export const WifiOff = icon('wifi-off');
export const X = icon('x');
export const XCircle = icon('x-circle');
