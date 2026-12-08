/**
 * After the Razorpay sheet closes (Back button / X / app backgrounded) we can't be sure the success callback ran.
 * Ask the server to re-check with Razorpay a few times (UPI can take several seconds to capture), stopping as soon
 * as `check` reports the payment has been recorded.
 */
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
export async function syncAfterCheckout(check: () => Promise<boolean | void>, delaysMs: number[] = [0, 3000, 8000, 15000]) {
  for (const d of delaysMs) {
    if (d) await sleep(d);
    try { if (await check()) return true; } catch { /* keep trying */ }
  }
  return false;
}
