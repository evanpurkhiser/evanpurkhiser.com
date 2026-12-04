'use client';

import {useQuery} from '@tanstack/react-query';

import {recentlyListenedQueryOptions} from '../../lib/recentlyListenedQuery';
import type {RecentlyListenedTrack} from '../../lib/soundcloud/types';

import styles from './ListeningToFact.module.css';
import ListeningToFactInteraction from './ListeningToFactInteraction';
import {SnapshotFactIcon} from './SnapshotFact';
import TrackMetadata from './TrackMetadata';

function TrackArtwork({track}: {track: RecentlyListenedTrack}) {
  if (!track.artwork_url) {
    return <span className={styles.artworkFallback} aria-hidden="true" />;
  }

  return (
    <img
      className={styles.artwork}
      src={track.artwork_url}
      alt=""
      width="18"
      height="18"
    />
  );
}

function TrackLink({track}: {track: RecentlyListenedTrack}) {
  return (
    <a className={styles.trackLink} href={track.permalink_url}>
      <SnapshotFactIcon>
        <TrackArtwork track={track} />
      </SnapshotFactIcon>
      <TrackMetadata artist={track.artist} title={track.title} />
    </a>
  );
}

export default function ListeningToFactContent() {
  const {data: tracks = []} = useQuery(recentlyListenedQueryOptions);
  const [track, ...history] = tracks;

  if (!track) {
    return null;
  }

  return (
    <ListeningToFactInteraction
      primaryTrack={<TrackLink track={track} />}
      historyTracks={history.map(historyTrack => ({
        content: <TrackLink track={historyTrack} />,
        id: historyTrack.permalink_url,
      }))}
    />
  );
}
