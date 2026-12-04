import {z} from 'zod';

import {
  cleanSoundCloudTrackMetadata,
  type CleanedSoundCloudTrackMetadata,
} from './trackMetadata';
import type {SoundCloudTrackMetadataCache} from './trackMetadataCache';
import type {SoundCloudHistoryTrack} from './types';

const WEB_HISTORY_URL = 'https://api-v2.soundcloud.com/me/play-history/tracks';
const OAUTH_HISTORY_URL = 'https://api.soundcloud.com/me/recently-played/tracks';
const WEB_CLIENT_ID = 'pJ6Fj6roW2KRzWAOwGj6kkQ8VRBJjyBD';
const TRACK_LIMIT = 5;
const REQUEST_TIMEOUT_MILLISECONDS = 10_000;

class InvalidSoundCloudResponseError extends Error {}
class SoundCloudApiError extends Error {}

export class SoundCloudAuthenticationError extends Error {}

const optionalString = z
  .string()
  .nullish()
  .transform(value => value || null);
const trackSchema = z.object({
  permalink_url: z.string().min(1),
  artwork_url: optionalString,
  genre: optionalString,
  title: z.string().min(1),
  publisher_metadata: z.object({artist: optionalString}).nullish(),
  metadata_artist: optionalString,
  user: z.object({username: optionalString}).nullish(),
});
const publicTrackSchema = trackSchema.extend({
  urn: z.string().regex(/^soundcloud:tracks:[0-9]+$/),
  sharing: z.literal('public'),
});
const oauthTrackSchema = z.discriminatedUnion('sharing', [
  publicTrackSchema,
  z.object({sharing: z.literal('private')}),
]);
const webHistoryResponseSchema = z.object({
  collection: z.array(
    z.object({played_at: z.number(), track: trackSchema.extend({id: z.number().int()})}),
  ),
});
const oauthHistoryResponseSchema = z.object({
  collection: z.array(oauthTrackSchema),
});

export interface SoundCloudCredentials {
  kind: 'oauth' | 'web';
  accessToken: string;
}

interface RecentlyListenedOptions {
  credentials: SoundCloudCredentials;
  metadataCache: SoundCloudTrackMetadataCache;
  openAiApiKey: string;
}

function normalizeTrack(
  track: z.infer<typeof trackSchema>,
  id: string,
  playedAt: number | null,
): SoundCloudHistoryTrack {
  const artist =
    track.publisher_metadata?.artist ?? track.metadata_artist ?? track.user?.username;

  if (!artist) {
    throw new InvalidSoundCloudResponseError();
  }

  return {
    id,
    played_at: playedAt,
    permalink_url: track.permalink_url,
    artwork_url: track.artwork_url ?? null,
    genre: track.genre ?? null,
    artist,
    title: track.title,
  };
}

function parseHistory<T>(schema: z.ZodType<T>, value: unknown): T {
  const parsed = schema.safeParse(value);

  if (!parsed.success) {
    throw new InvalidSoundCloudResponseError('Invalid SoundCloud history response', {
      cause: parsed.error,
    });
  }

  return parsed.data;
}

async function fetchRecentlyListened({kind, accessToken}: SoundCloudCredentials) {
  const url = new URL(kind === 'oauth' ? OAUTH_HISTORY_URL : WEB_HISTORY_URL);

  if (kind === 'web') {
    url.searchParams.set('app_locale', 'en');
    url.searchParams.set('client_id', WEB_CLIENT_ID);
    url.searchParams.set('limit', TRACK_LIMIT.toString());
  }

  const response = await fetch(url, {
    headers: {
      Accept: 'application/json',
      Authorization: `OAuth ${accessToken}`,
    },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MILLISECONDS),
  });

  if (response.status === 401 || response.status === 403) {
    throw new SoundCloudAuthenticationError();
  }

  if (!response.ok) {
    throw new SoundCloudApiError(`SoundCloud returned ${response.status}`);
  }

  const payload: unknown = await response.json();

  if (kind === 'oauth') {
    return parseHistory(oauthHistoryResponseSchema, payload)
      .collection.filter(track => track.sharing === 'public')
      .slice(0, TRACK_LIMIT)
      .map(track =>
        normalizeTrack(track, track.urn.slice('soundcloud:tracks:'.length), null),
      );
  }

  return parseHistory(webHistoryResponseSchema, payload)
    .collection.slice(0, TRACK_LIMIT)
    .map(({track, played_at}) => normalizeTrack(track, track.id.toString(), played_at));
}

async function readCachedMetadata(
  cache: SoundCloudTrackMetadataCache,
  tracks: SoundCloudHistoryTrack[],
) {
  const cacheReads = tracks.map(async track => {
    try {
      return [track.id, await cache.read(track)] as const;
    } catch (error) {
      console.error('Failed to read cleaned SoundCloud metadata from cache', error);

      return [track.id, null] as const;
    }
  });

  const entries = await Promise.all(cacheReads);

  return new Map(
    entries.filter(
      (entry): entry is readonly [string, CleanedSoundCloudTrackMetadata] =>
        entry[1] !== null,
    ),
  );
}

async function cacheGeneratedMetadata(
  cache: SoundCloudTrackMetadataCache,
  tracks: SoundCloudHistoryTrack[],
  generated: Map<string, CleanedSoundCloudTrackMetadata>,
) {
  const cacheWrites = tracks.map(async track => {
    const cleaned = generated.get(track.id);

    if (!cleaned) {
      return;
    }

    try {
      await cache.write(track, cleaned);
    } catch (error) {
      console.error('Failed to cache cleaned SoundCloud metadata', error);
    }
  });

  await Promise.all(cacheWrites);
}

async function generateMissingMetadata(
  apiKey: string,
  cache: SoundCloudTrackMetadataCache,
  tracks: SoundCloudHistoryTrack[],
) {
  if (tracks.length === 0) {
    return new Map<string, CleanedSoundCloudTrackMetadata>();
  }

  try {
    const generated = await cleanSoundCloudTrackMetadata(apiKey, tracks);

    await cacheGeneratedMetadata(cache, tracks, generated);

    return generated;
  } catch (error) {
    console.error('Failed to clean SoundCloud metadata with OpenAI', error);

    return new Map<string, CleanedSoundCloudTrackMetadata>();
  }
}

async function cleanRecentlyListened(
  apiKey: string,
  cache: SoundCloudTrackMetadataCache,
  tracks: SoundCloudHistoryTrack[],
) {
  const cached = await readCachedMetadata(cache, tracks);
  const misses = tracks.filter(track => !cached.has(track.id));
  const generated = await generateMissingMetadata(apiKey, cache, misses);

  return tracks.map(({id, ...track}) => {
    const metadata = cached.get(id) ?? generated.get(id);

    return {...track, ...metadata};
  });
}

export async function getSoundCloudRecentlyListened({
  credentials,
  metadataCache,
  openAiApiKey,
}: RecentlyListenedOptions) {
  const tracks = await fetchRecentlyListened(credentials);

  return cleanRecentlyListened(openAiApiKey, metadataCache, tracks);
}
