/** GenStayX logo theme. BRAND = logo blue (#228fea; 600 for filled buttons with white text, 400-500 for tinted fills with navy text, 700-800 for blue text on white). SPARK = logo cyan (#21c2f0) accent. SLATE is tinted toward the logo navy (#081130). Errors use DANGER (red). */
export const colors = {
  brand: { 50: '#eef7ff', 100: '#d9edff', 200: '#b9dcff', 300: '#84c3fb', 400: '#4aa8f3', 500: '#228fea', 600: '#1779d3', 700: '#1361ab', 800: '#124e88', 900: '#123f6c', 950: '#081130' },
  spark: { 50: '#ecfcff', 100: '#cdf5fd', 200: '#9eebfa', 300: '#66dcf5', 400: '#35d0f2', 500: '#21c2f0', 600: '#0a8db6', 700: '#0a7596', 800: '#0d5d78', 900: '#104c62' },
  danger: { 50: '#fef2f2', 100: '#fee2e2', 300: '#fca5a5', 500: '#ef4444', 700: '#b91c1c', 800: '#991b1b', 900: '#7f1d1d' },
  slate: { 50: '#f5f8fe', 100: '#eaf0fa', 200: '#dbe3f2', 300: '#bfcbe2', 400: '#8a9bbf', 500: '#5d6e95', 600: '#434f78', 700: '#2d3860', 800: '#172150', 900: '#081130' },
  navy: '#081130',
  white: '#ffffff',
};

/** Resolved at render time (see components/ui.tsx Text) so a failed font download falls back to system fonts. */
export const fonts = {
  // Sora (sharp geometric) for headings, Plus Jakarta Sans for body/UI text: same pairing as the website.
  display: 'PlusJakartaSans_700Bold' as string | undefined,
  displayMd: 'PlusJakartaSans_600SemiBold' as string | undefined,
  displaySm: 'PlusJakartaSans_600SemiBold' as string | undefined,
  body: 'PlusJakartaSans_400Regular' as string | undefined,
  medium: 'PlusJakartaSans_500Medium' as string | undefined,
  semibold: 'PlusJakartaSans_600SemiBold' as string | undefined,
  bold: 'PlusJakartaSans_700Bold' as string | undefined,
};
export function fallbackToSystemFonts() {
  (Object.keys(fonts) as (keyof typeof fonts)[]).forEach((k) => { fonts[k] = undefined; });
}

export const radius = { sm: 8, md: 12, lg: 16, xl: 24 };
export const shadow = {
  card: { shadowColor: '#081130', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
  lift: { shadowColor: '#228fea', shadowOpacity: 0.3, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 6 },
};

/** Bed cell colours (signature visual of the product) */
export const bedStyle: Record<string, { bg: string; fg: string; border?: string }> = {
  available: { bg: '#d9edff', fg: '#123f6c', border: '#4aa8f3' },
  occupied: { bg: '#228fea', fg: '#ffffff' },
  reserved: { bg: '#35d0f2', fg: '#081130' },
  blocked_maintenance: { bg: '#dbe3f2', fg: '#434f78', border: '#8a9bbf' },
  inactive: { bg: '#eaf0fa', fg: '#8a9bbf' },
};
