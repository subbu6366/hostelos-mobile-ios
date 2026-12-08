import { useMemo, useState } from 'react';

/**
 * Date-range filtering shared by Billing & dues, Platform invoices, Payments, Admissions and Enquiries.
 * Everything is evaluated in the viewer's local time and works on data that is already loaded,
 * so it never needs a different API call and never changes what the server returns.
 */
export type RangePreset = 'month' | 'last-month' | 'quarter' | 'all' | 'custom';
export interface DateRange { preset: RangePreset; from: string; to: string }
/** Inclusive YYYY-MM-DD bounds. null = open-ended. */
export interface Bounds { from: string | null; to: string | null }

export const PRESET_LABEL: Record<RangePreset, string> = { month: 'This month', 'last-month': 'Last month', quarter: 'Last 3 months', all: 'All time', custom: 'Custom range' };

const p2 = (n: number) => String(n).padStart(2, '0');
export const dayKey = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const firstOfMonth = (y: number, m: number) => dayKey(new Date(y, m, 1));
const lastOfMonth = (y: number, m: number) => dayKey(new Date(y, m + 1, 0));
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const prettyDay = (k: string) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(k); return m ? `${+m[3]} ${MON[+m[2] - 1]} ${m[1]}` : k; };

export const initialRange = (preset: RangePreset): DateRange => ({ preset, from: '', to: '' });

export function boundsFor(r: DateRange, now = new Date()): Bounds {
  const y = now.getFullYear(); const m = now.getMonth();
  switch (r.preset) {
    case 'month': return { from: firstOfMonth(y, m), to: lastOfMonth(y, m) };
    case 'last-month': return { from: firstOfMonth(y, m - 1), to: lastOfMonth(y, m - 1) };
    case 'quarter': return { from: firstOfMonth(y, m - 2), to: lastOfMonth(y, m) };
    case 'custom': {
      const from = r.from || null; const to = r.to || null;
      return from && to && from > to ? { from: to, to: from } : { from, to };
    }
    default: return { from: null, to: null };
  }
}

export function rangeLabel(r: DateRange, now = new Date()): string {
  if (r.preset === 'all') return 'All time';
  const b = boundsFor(r, now);
  if (r.preset === 'month' || r.preset === 'last-month') { const [y, mo] = (b.from as string).split('-'); return `${PRESET_LABEL[r.preset]} (${MON[+mo - 1]} ${y})`; }
  if (r.preset === 'quarter') return `${PRESET_LABEL.quarter} (${prettyDay(b.from as string)} – ${prettyDay(b.to as string)})`;
  if (b.from && b.to) return `${prettyDay(b.from)} – ${prettyDay(b.to)}`;
  if (b.from) return `From ${prettyDay(b.from)}`;
  if (b.to) return `Up to ${prettyDay(b.to)}`;
  return 'All time';
}

/** Rows with no usable date are never hidden. */
export function inRange(value: unknown, b: Bounds): boolean {
  if (!b.from && !b.to) return true;
  if (!value) return true;
  const d = new Date(value as any);
  if (isNaN(d.getTime())) return true;
  const k = dayKey(d);
  return (!b.from || k >= b.from) && (!b.to || k <= b.to);
}

/** A billing period "YYYY-MM" matches when any day of that month falls inside the range. */
export function periodInRange(period: unknown, b: Bounds): boolean {
  if (!b.from && !b.to) return true;
  const m = /^(\d{4})-(\d{2})/.exec(String(period || ''));
  if (!m) return true;
  const start = `${m[1]}-${m[2]}-01`; const end = lastOfMonth(+m[1], +m[2] - 1);
  return (!b.from || end >= b.from) && (!b.to || start <= b.to);
}

/** Invoices: match by billing period when the invoice has one, otherwise by due date / created date. */
export function invoiceInRange(inv: any, b: Bounds): boolean {
  const period = inv?.periodKey || inv?.period || inv?.month;
  if (period && /^\d{4}-\d{2}/.test(String(period))) return periodInRange(period, b);
  return inRange(inv?.dueDate || inv?.createdAt || inv?.issuedAt, b);
}

/**
 * `canPick` = may this person change the range? (organization owner / super admin).
 * Everyone else always sees the page's default scope and gets no picker.
 */
export function useDateRange(defaultPreset: RangePreset, canPick: boolean) {
  const [picked, setPicked] = useState<DateRange>(initialRange(defaultPreset));
  const range = canPick ? picked : initialRange(defaultPreset);
  const bounds = useMemo(() => boundsFor(range), [range.preset, range.from, range.to]);
  return { range, setRange: setPicked, bounds, canPick, defaultPreset, label: rangeLabel(range) };
}

/** Request-body part for a server-side export, so the PDF / CSV matches the range the person is looking at. */
export const exportRange = (b: Bounds): { from?: string; to?: string } => ({ ...(b.from ? { from: b.from } : {}), ...(b.to ? { to: b.to } : {}) });