import {z} from 'zod';

const tokenResponseSchema = z.object({
  access_token: z.string().min(1),
  expires_in: z.number().positive(),
  refresh_token: z.string().min(1),
});

export async function exchangeSoundCloudToken(parameters: Record<string, string>) {
  const response = await fetch('https://secure.soundcloud.com/oauth/token', {
    method: 'POST',
    headers: {Accept: 'application/json'},
    body: new URLSearchParams(parameters),
    redirect: 'manual',
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) {
    throw new Error(`SoundCloud OAuth token exchange failed (${response.status})`);
  }

  const payload: unknown = await response.json().catch(() => null);
  const result = tokenResponseSchema.safeParse(payload);

  if (!result.success) {
    throw new Error('SoundCloud returned an invalid OAuth token response');
  }

  return result.data;
}
