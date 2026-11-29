import type {
  CleanedSoundCloudTrackMetadata,
  SoundCloudTrackMetadata,
} from './trackMetadata';

export interface SoundCloudTrackMetadataCache {
  read(track: SoundCloudTrackMetadata): Promise<CleanedSoundCloudTrackMetadata | null>;
  write(
    rawTrack: SoundCloudTrackMetadata,
    cleaned: CleanedSoundCloudTrackMetadata,
  ): Promise<void>;
}
