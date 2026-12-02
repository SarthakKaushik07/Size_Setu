/**
 * Verifies that mutating requests originate from the same host/origin to guard against CSRF.
 */
export function verifySameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  const host = request.headers.get('host');

  if (!origin) {
    // Allow non-browser / same-site server requests when Origin is absent,
    // unless Sec-Fetch-Site explicitly says cross-site.
    const fetchSite = request.headers.get('sec-fetch-site');
    if (fetchSite && fetchSite === 'cross-site') {
      return false;
    }
    return true;
  }

  if (!host) return false;

  try {
    const originUrl = new URL(origin);
    return originUrl.host === host;
  } catch {
    return false;
  }
}
