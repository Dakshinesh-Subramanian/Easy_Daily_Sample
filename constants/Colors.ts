/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

const tintColorLight = '#0a7ea4';
const tintColorDark = '#fff';

export const Colors = {
  light: {
    text: '#11181C',
    background: '#fff',
    tint: tintColorLight,
    icon: '#687076',
    tabIconDefault: '#687076',
    tabIconSelected: tintColorLight,
    border: '#E0E0E0',
    textSecondary: '#687076',
    danger: '#dc3545',
    success: '#28a745',
    warning: '#ffc107',
    info: '#007bff',
    primary: '#007bff',
    secondary: '#6c757d',
    tertiary: '#adb5bd',
    quaternary: '#dee2e6',
    toolbarBackground: '#007bff',
    toolbarText: '#fff',
    toolbarIcon: '#fff',
    buttonText: '#fff',
    error : '#FF0000',
    cardBackground  : '#F9F9F9',
    /** Product/browse screens: muted chrome behind white cards (Medicine-style list) */
    contentMuted: '#ECEFF1',
    surfaceWhite: '#FFFFFF',
  },
  dark: {
    text: '#ECEDEE',
    background: '#151718',
    tint: tintColorDark,
    icon: '#9BA1A6',
    tabIconDefault: '#9BA1A6',
    tabIconSelected: tintColorDark,
    border: '#212529',
    textSecondary: '#9BA1A6',
    danger: '#dc3545',
    success: '#28a745',
    warning: '#ffc107',
    info: '#007bff',
    primary: '#007bff',   
    toolbarBackground: '#212529',
    toolbarText: '#fff',
    toolbarIcon: '#fff',
    buttonText: '#fff',
    error : '#FF0000',
    cardBackground  : '#F9F9F9',
    contentMuted: '#161616',
    surfaceWhite: '#1e2328',
  },
};
