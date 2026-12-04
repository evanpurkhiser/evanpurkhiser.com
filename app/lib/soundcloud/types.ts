export interface SoundCloudHistoryTrack {
  id: string;
  permalink_url: string;
  artwork_url: string | null;
  genre: string | null;
  artist: string;
  title: string;
}

export type RecentlyListenedTrack = Omit<SoundCloudHistoryTrack, 'id'>;
