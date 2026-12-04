'use client';

import {useQuery} from '@tanstack/react-query';

import useCurrentTime from '../../hooks/useCurrentTime';
import {recentlyListenedQueryOptions} from '../../lib/recentlyListenedQuery';
import type {RecentlyListenedTrack} from '../../lib/soundcloud/types';

import styles from './ListeningToFact.module.css';
import ListeningToFactInteraction from './ListeningToFactInteraction';
import {SnapshotFactIcon} from './SnapshotFact';
import TrackMetadata from './TrackMetadata';

const relativeTime = new Intl.RelativeTimeFormat('en', {numeric: 'auto', style: 'short'});
const observedDate = new Intl.DateTimeFormat('en', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'UTC',
});

function formatObservedTime(observedAt: number, now: number) {
  const minutes = Math.max(0, Math.floor((now - observedAt) / 60_000));

  if (minutes < 60) {
    return relativeTime.format(-minutes, 'minute');
  }

  const hours = Math.floor(minutes / 60);

  if (hours < 24) {
    return relativeTime.format(-hours, 'hour');
  }

  return relativeTime.format(-Math.floor(hours / 24), 'day');
}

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

function TrackLink({track, now}: {track: RecentlyListenedTrack; now: number}) {
  return (
    <a className={styles.trackLink} href={track.permalink_url}>
      <SnapshotFactIcon>
        <TrackArtwork track={track} />
      </SnapshotFactIcon>
      <TrackMetadata artist={track.artist} title={track.title} />
      <time
        className={styles.observedAt}
        dateTime={new Date(track.observedAt).toISOString()}
        title={`Seen ${observedDate.format(track.observedAt)} UTC`}
      >
        seen {formatObservedTime(track.observedAt, now)}
      </time>
    </a>
  );
}

export default function ListeningToFactContent({initialTime}: {initialTime: number}) {
  const {data: tracks = []} = useQuery(recentlyListenedQueryOptions);
  const now = useCurrentTime(initialTime);
  const [track, ...history] = tracks;

  if (!track) {
    return null;
  }

  return (
    <ListeningToFactInteraction
      primaryTrack={<TrackLink now={now} track={track} />}
      historyTracks={history.map(historyTrack => ({
        content: <TrackLink now={now} track={historyTrack} />,
        id: historyTrack.permalink_url,
      }))}
    />
  );
}
