// Fallback for using MaterialIcons on Android and web.

import MaterialIcons from '@expo/vector-icons/MaterialIcons';

/**
 * Add your SF Symbols to Material Icons mappings here.
 * - see Material Icons in the [Icons Directory](https://icons.expo.fyi).
 * - see SF Symbols in the [SF Symbols](https://developer.apple.com/sf-symbols/) app.
 */
const MAPPING = {
  // Navigation
  'house.fill': 'home',
  'paperplane.fill': 'send',
  'chevron.left.forwardslash.chevron.right': 'code',
  'chevron.left': 'chevron-left',
  'chevron.right': 'chevron-right',
  'magnifyingglass': 'search',
  'person.fill': 'person',
  'gearshape': 'settings',
  'map': 'map',
  'map.fill': 'map',

  // UI Elements
  'rectangle.stack': 'layers',
  'text.alignleft': 'format-align-left',
  'square.stack.3d.up': 'view-quilt',

  // Pickup/Delivery
  'clock': 'schedule',
  'clock.fill': 'schedule',
  'location': 'place',
  'location.fill': 'place',
  'phone': 'phone',
  'phone.fill': 'phone',
  'cube': 'inventory-2',
  'cube.fill': 'inventory-2',
  'cube.box': 'inventory-2',
  'shippingbox': 'inventory-2',
  'shippingbox.fill': 'inventory-2',
  'scalemass': 'scale',
  'scalemass.fill': 'scale',
  'exclamationmark.circle': 'warning',
  'exclamationmark.circle.fill': 'warning',
  'checkmark.circle': 'check-circle',
  'checkmark.circle.fill': 'check-circle',
  'xmark.circle': 'cancel',
  'xmark.circle.fill': 'cancel',

  // Actions
  'arrow.right': 'arrow-forward',
  'arrow.left': 'arrow-back',
  'plus': 'add',
  'plus.circle': 'add-circle',
  'minus': 'remove',
  'bell': 'notifications',
  'bell.fill': 'notifications',
  'camera': 'photo-camera',
  'camera.fill': 'photo-camera',
  'rectangle.portrait.and.arrow.right': 'logout',
};

/**
 * An icon component that uses native SF Symbols on iOS, and Material Icons on Android and web.
 * This ensures a consistent look across platforms, and optimal resource usage.
 * Icon `name`s are based on SF Symbols and require manual mapping to Material Icons.
 */
export function IconSymbol({
  name,
  size = 24,
  color,
  style,
}) {
  return <MaterialIcons color={color} size={size} name={MAPPING[name]} style={style} />;
}
