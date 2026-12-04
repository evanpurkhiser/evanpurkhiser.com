import {DurableObject} from 'cloudflare:workers';

import {exchangeSoundCloudToken} from './oauth';

interface TokenState {
  accessToken: string;
  expiresAt: number;
  refreshToken: string;
  scheduledTime: number;
  seedHash: string;
}

export class SoundCloudOAuth extends DurableObject<CloudflareEnv> {
  private pendingRefresh?: Promise<TokenState>;

  async getAccessToken(scheduledTime: number) {
    // Concurrent deliveries share one exchange because SoundCloud refresh tokens are single-use.
    this.pendingRefresh ??= this.refresh(scheduledTime).finally(() => {
      this.pendingRefresh = undefined;
    });
    const token = await this.pendingRefresh;

    return token.scheduledTime === scheduledTime && token.expiresAt > Date.now()
      ? token.accessToken
      : null;
  }

  private async refresh(scheduledTime: number): Promise<TokenState> {
    const clientId = this.env.SC_OAUTH_CLIENT_ID?.trim();
    const clientSecret = this.env.SC_OAUTH_CLIENT_SECRET?.trim();
    const redirectUri = this.env.SC_OAUTH_REDIRECT_URI?.trim();
    const seed = this.env.SC_OAUTH_REFRESH_TOKEN?.trim();

    if (!clientId || !clientSecret || !redirectUri || !seed) {
      throw new Error(
        'SoundCloud OAuth requires app credentials, a redirect URI, and a refresh token',
      );
    }

    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(seed));
    const seedHash = Buffer.from(digest).toString('hex');
    const stored = await this.ctx.storage.get<TokenState>('token');
    const current = stored?.seedHash === seedHash ? stored : undefined;

    if (current && current.scheduledTime >= scheduledTime) {
      return current;
    }

    const token = await exchangeSoundCloudToken({
      grant_type: 'refresh_token',
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      refresh_token: current?.refreshToken ?? seed,
    });
    const next = {
      accessToken: token.access_token,
      expiresAt: Date.now() + token.expires_in * 1000,
      refreshToken: token.refresh_token,
      scheduledTime,
      seedHash,
    };

    await this.ctx.storage.put('token', next);

    return next;
  }
}
