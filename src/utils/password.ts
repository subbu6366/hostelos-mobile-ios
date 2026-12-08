/** Same rules as the server (backend/validators/index.js). Returns '' when valid. */
export function checkPassword(p: string) {
  if (p.length < 10) return 'Password must be at least 10 characters.';
  if (!/[a-z]/.test(p)) return 'Password needs a lowercase letter.';
  if (!/[A-Z]/.test(p)) return 'Password needs an uppercase letter.';
  if (!/\d/.test(p)) return 'Password needs a number.';
  if (!/[^A-Za-z0-9]/.test(p)) return 'Password needs a symbol.';
  return '';
}
