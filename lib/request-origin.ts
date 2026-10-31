// Next.js may construct request.url with an internal hostname. Compare the
// browser origin to the incoming Host instead; do not trust X-Forwarded-Host.
// This is a browser-origin guard, not API authentication or an abuse limiter.
export function hasAllowedOrigin(headers: Headers): boolean {
  const origin = headers.get('origin');
  if (!origin) return true;
  try {
    const parsed = new URL(origin);
    return ['http:', 'https:'].includes(parsed.protocol)
      && parsed.origin === origin
      && parsed.host === headers.get('host')?.toLowerCase();
  } catch {
    return false;
  }
}
