import {z} from 'zod';

import {
  cleanSoundCloudTrackMetadata,
  type CleanedSoundCloudTrackMetadata,
} from './trackMetadata';
import type {SoundCloudTrackMetadataCache} from './trackMetadataCache';
import type {SoundCloudHistoryTrack} from './types';

const HISTORY_URL = 'https://api.soundcloud.com/me/recently-played/tracks';
const TRACK_LIMIT = 5;
const REQUEST_TIMEOUT_MILLISECONDS = 10_000;

class InvalidSoundCloudResponseError extends Error {}
class SoundCloudApiError extends Error {}

const optionalString = z
  .string()
  .nullish()
  .transform(value => value || null);
const publicTrackSchema = z.object({
  urn: z.string().regex(/^soundcloud:tracks:[0-9]+$/),
  sharing: z.literal('public'),
  permalink_url: z.string().min(1),
  artwork_url: optionalString,
  genre: optionalString,
  title: z.string().min(1),
  publisher_metadata: z.object({artist: optionalString}).nullish(),
  metadata_artist: optionalString,
  user: z.object({username: optionalString}).nullish(),
});
const historyTrackSchema = z.discriminatedUnion('sharing', [
  publicTrackSchema,
  z.object({sharing: z.literal('private')}),
]);
const historyResponseSchema = z.object({
  collection: z.array(historyTrackSchema),
});

interface RecentlyListenedOptions {
  accessToken: string;
  metadataCache: SoundCloudTrackMetadataCache;
  openAiApiKey: string;
}

function normalizeTrack(
  track: z.infer<typeof publicTrackSchema>,
): SoundCloudHistoryTrack {
  const artist =
    track.publisher_metadata?.artist ?? track.metadata_artist ?? track.user?.username;

  if (!artist) {
    throw new InvalidSoundCloudResponseError();
  }

  return {
    id: track.urn.slice('soundcloud:tracks:'.length),
    played_at: null,
    permalink_url: track.permalink_url,
    artwork_url: track.artwork_url ?? null,
    genre: track.genre ?? null,
    artist,
    title: track.title,
  };
}

async function fetchRecentlyListened(accessToken: string) {
  const response = await fetch(HISTORY_URL, {
    headers: {
      Accept: 'application/json',
      Authorization: `OAuth ${accessToken}`,
    },
    redirect: 'manual',
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MILLISECONDS),
  });

  if (!response.ok) {
    throw new SoundCloudApiError(`SoundCloud returned ${response.status}`);
  }

  const parsed = historyResponseSchema.safeParse(await response.json());

  if (!parsed.success) {
    throw new InvalidSoundCloudResponseError('Invalid SoundCloud history response', {
      cause: parsed.error,
    });
  }

  return parsed.data.collection
    .filter(track => track.sharing === 'public')
    .slice(0, TRACK_LIMIT)
    .map(normalizeTrack);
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
  accessToken,
  metadataCache,
  openAiApiKey,
}: RecentlyListenedOptions) {
  const tracks = await fetchRecentlyListened(accessToken);

  return cleanRecentlyListened(openAiApiKey, metadataCache, tracks);
}
