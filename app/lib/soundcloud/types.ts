export interface SoundCloudTrack {
  permalink_url: string;
  artwork_url: string | null;
  genre: string | null;
  artist: string;
  title: string;
}

export interface SoundCloudHistoryTrack extends SoundCloudTrack {
  id: string;
}

export interface RecentlyListenedTrack extends SoundCloudTrack {
  observedAt: number;
}
