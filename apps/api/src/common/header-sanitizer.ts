const blockedHeaders = new Set([
  'authorization',
  'cookie',
  'set-cookie',
  'x-webhook-signature',
  'demo-signature',
]);

export function sanitizeHeaders(
  headers: Record<string, string | string[] | undefined>,
): Record<string, string> {
  const safe: Record<string, string> = {};

  for (const [key, value] of Object.entries(headers)) {
    const lower = key.toLowerCase();
    if (blockedHeaders.has(lower) || lower.includes('signature')) {
      continue;
    }

    if (Array.isArray(value)) {
      safe[lower] = value.join(',');
    } else if (typeof value === 'string') {
      safe[lower] = value;
    }
  }

  return safe;
}
