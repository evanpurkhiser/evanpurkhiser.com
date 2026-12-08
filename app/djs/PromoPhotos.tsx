import DownloadIcon from './DownloadIcon';
import media from './media.module.css';
import styles from './PromoPhotos.module.css';

const photos = [
  {file: 'outside', description: 'Outdoor portrait in a black jacket'},
  {file: 'studio-profile', description: 'Side profile in a black shirt'},
  {file: 'studio-seated', description: 'Seated portrait with arms crossed'},
  {file: 'studio-closeup', description: 'Close-up against a gray backdrop'},
  {file: 'color-looking-up', description: 'Looking up under red and blue lighting'},
  {file: 'color-profile', description: 'Side profile under red and blue lighting'},
  {file: 'color-looking-down', description: 'Looking down under red and blue lighting'},
  {file: 'color-seated', description: 'Seated portrait against a purple backdrop'},
];

export default function PromoPhotos() {
  return (
    <section id="photos" className={styles.photos} aria-labelledby="photos-title">
      <h2 id="photos-title" className={media.heading}>
        Promo photos
      </h2>
      <ul className={`${styles.gallery} ${media.cards}`}>
        {photos.map(({file, description}) => {
          const path = `/dj-assets/photos/evan-purkhiser-${file}`;
          return (
            <li key={file}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`${path}-thumb.webp`}
                alt={`Evan Purkhiser, ${description.toLowerCase()}`}
                width="560"
                height="560"
                loading="lazy"
                decoding="async"
              />
              <a
                className={`${styles.download} ${media.download}`}
                href={`${path}.jpg`}
                download
                aria-label={`Download full-size photo: ${description}`}
              >
                <DownloadIcon />
                Full size
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
