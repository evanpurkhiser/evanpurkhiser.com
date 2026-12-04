import {z} from 'zod';

import type {RecentlyListenedTrack, SoundCloudTrack} from './types';

const SNAPSHOT_KEY = 'soundcloud-recently-listened:v1';

const recentlyListenedTrackSchema = z.object({
  permalink_url: z.string().min(1),
  artwork_url: z.string().min(1).nullable(),
  genre: z.string().min(1).nullable(),
  artist: z.string().min(1),
  title: z.string().min(1),
  observedAt: z.number().optional(),
});
const snapshotSchema = z.object({
  tracks: z.array(recentlyListenedTrackSchema),
  updatedAt: z.number(),
});

export async function readRecentlyListenedSnapshot(
  kv: CloudflareEnv['SOUNDCLOUD_TITLE_CACHE'],
): Promise<RecentlyListenedTrack[]> {
  const snapshot = snapshotSchema.safeParse(await kv.get(SNAPSHOT_KEY, 'json'));

  if (!snapshot.success) {
    return [];
  }

  const {tracks, updatedAt} = snapshot.data;

  return tracks.map(track => ({...track, observedAt: track.observedAt ?? updatedAt}));
}

export async function writeRecentlyListenedSnapshot(
  kv: CloudflareEnv['SOUNDCLOUD_TITLE_CACHE'],
  tracks: SoundCloudTrack[],
) {
  const updatedAt = Date.now();
  const previous = await readRecentlyListenedSnapshot(kv);
  const observedTimes = new Map(
    previous.map(track => [track.permalink_url, track.observedAt]),
  );
  const next = tracks.map(track => ({
    ...track,
    observedAt: observedTimes.get(track.permalink_url) ?? updatedAt,
  }));

  return kv.put(
    SNAPSHOT_KEY,
    JSON.stringify({
      tracks: next,
      updatedAt,
    }),
  );
}
