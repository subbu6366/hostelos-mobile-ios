/** Two-colour system, exactly like the web app: BRAND (indigo) + SPARK (amber). Everything else is neutral slate/white. */
export const colors = {
  brand: { 50: '#eef2ff', 100: '#e0e7ff', 200: '#c7d2fe', 300: '#a5b4fc', 400: '#818cf8', 500: '#6366f1', 600: '#4f46e5', 700: '#4338ca', 800: '#3730a3', 900: '#312e81', 950: '#1e1b4b' },
  spark: { 50: '#fffbeb', 100: '#fef3c7', 200: '#fde68a', 300: '#fcd34d', 400: '#fbbf24', 500: '#f59e0b', 600: '#d97706', 700: '#b45309', 800: '#92400e', 900: '#78350f' },
  slate: { 50: '#f8fafc', 100: '#f1f5f9', 200: '#e2e8f0', 300: '#cbd5e1', 400: '#94a3b8', 500: '#64748b', 600: '#475569', 700: '#334155', 800: '#1e293b', 900: '#0f172a' },
  white: '#ffffff',
};

/** Resolved at render time (see components/ui.tsx Text) so a failed font download falls back to system fonts. */
export const fonts = {
  display: 'BricolageGrotesque_800ExtraBold' as string | undefined,
  displayMd: 'BricolageGrotesque_700Bold' as string | undefined,
  body: 'DMSans_400Regular' as string | undefined,
  medium: 'DMSans_500Medium' as string | undefined,
  semibold: 'DMSans_600SemiBold' as string | undefined,
  bold: 'DMSans_700Bold' as string | undefined,
};
export function fallbackToSystemFonts() {
  (Object.keys(fonts) as (keyof typeof fonts)[]).forEach((k) => { fonts[k] = undefined; });
}

export const radius = { sm: 8, md: 12, lg: 16, xl: 24 };
export const shadow = {
  card: { shadowColor: '#0f172a', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
  lift: { shadowColor: '#4338ca', shadowOpacity: 0.28, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 6 },
};

/** Bed cell colours (signature visual of the product) */
export const bedStyle: Record<string, { bg: string; fg: string; border?: string }> = {
  available: { bg: '#e0e7ff', fg: '#3730a3', border: '#818cf8' },
  occupied: { bg: '#4338ca', fg: '#ffffff' },
  reserved: { bg: '#fbbf24', fg: '#1e293b' },
  blocked_maintenance: { bg: '#e2e8f0', fg: '#475569', border: '#94a3b8' },
  inactive: { bg: '#f1f5f9', fg: '#94a3b8' },
};
