/** Two-colour system: BRAND (soft light orange; 400-500 for fills with dark text, 700-800 for orange text) + SPARK (blue, the complementary accent). Errors use DANGER (red). Everything else is neutral slate/white. */
export const colors = {
  brand: { 50: '#fff7ef', 100: '#ffeadb', 200: '#fed3b0', 300: '#fbb57c', 400: '#f59a4d', 500: '#f07a14', 600: '#e86d0c', 700: '#c25306', 800: '#963f05', 900: '#7a3305', 950: '#431a05' },
  spark: { 50: '#eff8ff', 100: '#dbeefe', 200: '#bfe0fd', 300: '#8ec9fb', 400: '#4fa9f4', 500: '#2b8de0', 600: '#1d72c2', 700: '#1a5c9f', 800: '#174a80', 900: '#153e68' },
  danger: { 50: '#fef2f2', 100: '#fee2e2', 300: '#fca5a5', 500: '#ef4444', 700: '#b91c1c', 800: '#991b1b', 900: '#7f1d1d' },
  slate: { 50: '#f8fafc', 100: '#f1f5f9', 200: '#e2e8f0', 300: '#cbd5e1', 400: '#94a3b8', 500: '#64748b', 600: '#475569', 700: '#334155', 800: '#1e293b', 900: '#0f172a' },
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
  card: { shadowColor: '#0f172a', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
  lift: { shadowColor: '#f07a14', shadowOpacity: 0.3, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 6 },
};

/** Bed cell colours (signature visual of the product) */
export const bedStyle: Record<string, { bg: string; fg: string; border?: string }> = {
  available: { bg: '#ffeadb', fg: '#7a360a', border: '#f59a4d' },
  occupied: { bg: '#f59a4d', fg: '#3b1a05' },
  reserved: { bg: '#4fa9f4', fg: '#0f172a' },
  blocked_maintenance: { bg: '#e2e8f0', fg: '#475569', border: '#94a3b8' },
  inactive: { bg: '#f1f5f9', fg: '#94a3b8' },
};
