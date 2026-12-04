import {DurableObject} from 'cloudflare:workers';

import {createCloudflareTrackMetadataCache} from './cloudflareTrackMetadataCache';
import {exchangeSoundCloudToken} from './oauth';
import {getSoundCloudRecentlyListened} from './recentlyListened';
import {writeRecentlyListenedSnapshot} from './recentlyListenedSnapshot';

const ACCESS_TOKEN_EXPIRY_BUFFER_MILLISECONDS = 10_000;

interface TokenState {
  accessToken: string;
  expiresAt: number;
  refreshToken: string;
  seedHash: string;
}

export class SoundCloudOAuth extends DurableObject<CloudflareEnv> {
  private pendingSync?: Promise<void>;

  refreshListeningHistory() {
    // Overlapping runs share one refresh and snapshot write.
    this.pendingSync ??= this.sync().finally(() => {
      this.pendingSync = undefined;
    });

    return this.pendingSync;
  }

  private async sync() {
    const accessToken = await this.getAccessToken();
    const kv = this.env.SOUNDCLOUD_TITLE_CACHE;
    const tracks = await getSoundCloudRecentlyListened({
      accessToken,
      metadataCache: createCloudflareTrackMetadataCache(kv),
      openAiApiKey: this.env.OPENAI_API_KEY,
    });

    await writeRecentlyListenedSnapshot(kv, tracks);
  }

  private async getAccessToken() {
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

    if (
      current &&
      current.expiresAt > Date.now() + ACCESS_TOKEN_EXPIRY_BUFFER_MILLISECONDS
    ) {
      return current.accessToken;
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
      seedHash,
    };

    await this.ctx.storage.put('token', next);

    return next.accessToken;
  }
}
