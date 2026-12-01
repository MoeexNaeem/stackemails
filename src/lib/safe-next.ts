/** Only allow same-site relative redirects (no open redirect via ?next=). */
export function safeNext(next: string | null | undefined): string | null {
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : null;
}

/** Where a paid-plan button sends people: our checkout (it handles signup/login itself). */
export function checkoutPath(plan: string): string {
  return `/checkout?plan=${encodeURIComponent(plan)}`;
}
