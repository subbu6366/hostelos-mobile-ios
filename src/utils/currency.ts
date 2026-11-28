// Manual formatting (no dependency on Intl support in the JS engine) so numbers look identical on every device.
const group = (n: string) => {
  if (n.length <= 3) return n;
  const last3 = n.slice(-3);
  const rest = n.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${rest},${last3}`;
};
/** Rupees without decimals, Indian grouping: 650000 paise -> ₹6,500 */
export const inr = (paise = 0) => {
  const rupees = Math.round(Math.abs(paise) / 100);
  return `${paise < 0 ? '-' : ''}₹${group(String(rupees))}`;
};
/** Rupees with 2 decimals (platform billing screens) */
export const inr2 = (paise = 0) => {
  const abs = Math.abs(paise);
  const whole = Math.floor(abs / 100);
  const frac = String(abs % 100).padStart(2, '0');
  return `${paise < 0 ? '-' : ''}₹${group(String(whole))}.${frac}`;
};
export const toPaise = (rupees: string | number) => Math.round(Number(rupees) * 100);

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const toDate = (d?: string | Date) => (d ? new Date(d) : null);
export const fmtDate = (d?: string | Date) => {
  const x = toDate(d);
  return x && !isNaN(x.getTime()) ? `${x.getDate()} ${MONTHS[x.getMonth()]} ${x.getFullYear()}` : '—';
};
export const fmtTime = (d?: string | Date) => {
  const x = toDate(d);
  if (!x || isNaN(x.getTime())) return '';
  const h = x.getHours();
  return `${h % 12 || 12}:${String(x.getMinutes()).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
};
export const fmtDateTime = (d?: string | Date) => {
  const x = toDate(d);
  return x && !isNaN(x.getTime()) ? `${fmtDate(x)}, ${fmtTime(x)}` : '—';
};
export const monthKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
export const pad2 = (n: number) => String(n).padStart(2, '0');
