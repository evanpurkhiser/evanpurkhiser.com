import {createCloudflareTrackMetadataCache} from './cloudflareTrackMetadataCache';
import {
  getSoundCloudRecentlyListened,
  type SoundCloudCredentials,
} from './recentlyListened';
import {
  readRecentlyListenedSnapshot,
  writeRecentlyListenedSnapshot,
} from './recentlyListenedSnapshot';

export class MissingSoundCloudTokenError extends Error {}

export function usesSoundCloudOAuth(env: CloudflareEnv) {
  return Boolean(env.SC_OAUTH_REFRESH_TOKEN?.trim());
}

export async function refreshRecentlyListened(
  env: CloudflareEnv,
  credentials: SoundCloudCredentials = {
    kind: 'web',
    accessToken: env.SC_WEB_ACCESS_TOKEN?.trim() ?? '',
  },
) {
  if (!credentials.accessToken) {
    throw new MissingSoundCloudTokenError();
  }

  const tracks = await getSoundCloudRecentlyListened({
    credentials,
    metadataCache: createCloudflareTrackMetadataCache(env.SOUNDCLOUD_TITLE_CACHE),
    openAiApiKey: env.OPENAI_API_KEY,
  });

  await writeRecentlyListenedSnapshot(env.SOUNDCLOUD_TITLE_CACHE, tracks);

  return tracks;
}

export async function loadRecentlyListenedSnapshot(env: CloudflareEnv) {
  try {
    const tracks = await readRecentlyListenedSnapshot(env.SOUNDCLOUD_TITLE_CACHE);

    if (tracks) {
      return tracks;
    }
  } catch (error) {
    console.error('Failed to read recently listened snapshot', error);
  }

  if (usesSoundCloudOAuth(env)) {
    return [];
  }

  return refreshRecentlyListened(env);
}
