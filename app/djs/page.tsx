import type {Metadata} from 'next';
import Link from 'next/link';

import Mark from '../components/Mark';

import ArtistPressKit from './ArtistPressKit';
import {artists} from './artists';
import styles from './page.module.css';
import PromoPhotos from './PromoPhotos';

export const metadata: Metadata = {
  title: 'DJ Press Kit | Evan Purkhiser',
  description: 'Mixes, logos, and brand colors for PURKHISER and Cheezy-P.',
};

export default function DjsPage() {
  return (
    <main className={styles.page} id="top">
      <header className={styles.header}>
        <Link href="/" className={styles.siteName}>
          <Mark className="intro-mark" strokeWidth={1.25} aria-hidden="true" />
          Evan Purkhiser
        </Link>
        <nav aria-label="Press kit">
          {artists.map(({id, name}) => (
            <a key={id} href={`#${id}`}>
              {name}
            </a>
          ))}
          <a href="#photos">Photos</a>
        </nav>
      </header>

      <header className={`intro ${styles.intro}`}>
        <h1>DJ press kit</h1>
        <p>
          I’m a New York City DJ playing uplifting trance as PURKHISER and happy hardcore
          as Cheezy-P. I love the emotion and energy in both, and I bring that same
          passion behind the decks.
        </p>
      </header>

      {artists.map(artist => (
        <ArtistPressKit key={artist.id} artist={artist} />
      ))}

      <PromoPhotos />

      <footer className={styles.footer}>
        <a href="#top">Back to top</a>
        <nav aria-label="Social profiles">
          <a href="https://soundcloud.com/evanpurkhiser">SoundCloud</a>
          <a href="https://www.youtube.com/@evanpurkhiser">YouTube</a>
          <a href="https://www.instagram.com/evanpurkhiser/">Instagram</a>
        </nav>
      </footer>
    </main>
  );
}
