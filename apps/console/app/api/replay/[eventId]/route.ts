import { NextResponse } from 'next/server';

const apiBaseUrl = process.env.API_BASE_URL ?? 'http://localhost:3333';

export async function POST(_request: Request, context: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await context.params;
  const response = await fetch(`${apiBaseUrl}/events/${eventId}/replay`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ reason: 'Manual replay from local console' }),
  });
  const body = (await response.json()) as unknown;
  return NextResponse.json(body, { status: response.status });
}
