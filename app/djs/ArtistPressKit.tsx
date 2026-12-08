import styles from './ArtistPressKit.module.css';
import type {Artist} from './artists';
import CopyColor from './CopyColor';
import DownloadIcon from './DownloadIcon';
import media from './media.module.css';

function logoUrl(file: string) {
  return `/dj-assets/${file}.svg`;
}

interface LogoAsset {
  file: string;
  whiteFile?: string;
  darkPreview?: boolean;
}

function logoVersions({
  file,
  whiteFile,
}: LogoAsset): Array<{file: string; theme?: 'light' | 'dark'}> {
  return whiteFile
    ? [
        {file, theme: 'light'},
        {file: whiteFile, theme: 'dark'},
      ]
    : [{file}];
}

function LogoArtwork({logo}: {logo: LogoAsset}) {
  return logoVersions(logo).map(({file, theme}) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      key={file}
      data-dark-preview={logo.darkPreview}
      data-logo-theme={theme}
      src={logoUrl(file)}
      alt=""
    />
  ));
}

function LogoGuidelines({background}: {background: string}) {
  return (
    <dl className={styles.logoGuidelines}>
      <div>
        <dt>
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path d="M20 6 9 17l-5-5" />
          </svg>
          Do
        </dt>
        <dd>Use black or white artwork. Use {background} as a background or accent.</dd>
      </div>
      <div>
        <dt>
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path d="m18 6-12 12M6 6l12 12" />
          </svg>
          Do not
        </dt>
        <dd>Recolor the logo with {background} or any other accent color.</dd>
      </div>
    </dl>
  );
}

export default function ArtistPressKit({artist}: {artist: Artist}) {
  const titleId = `${artist.id}-title`;

  return (
    <section id={artist.id} className={styles.artist} aria-labelledby={titleId}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={styles.artistMark} src={logoUrl(artist.hero)} alt="" />
      <header className={styles.bio}>
        <p className={styles.genre}>{artist.genre}</p>
        <h2 id={titleId}>{artist.name}</h2>
        <p className={styles.description}>{artist.description}</p>
        <ul className={`${media.list} ${styles.mixes}`} aria-label="Mixes">
          {artist.mixes.map(({name, href, platform}) => (
            <li key={href}>
              <a className={styles.mix} href={href}>
                <span>{name}</span>
                <span>{platform}</span>
              </a>
            </li>
          ))}
        </ul>
      </header>

      <section className={styles.logos} aria-labelledby={`${titleId} ${artist.id}-logos`}>
        <h3 id={`${artist.id}-logos`} className={media.heading}>
          Logos
        </h3>
        <ul className={`${styles.logoGrid} ${media.cards}`}>
          {artist.logos.map(logo => (
            <li key={logo.file}>
              <LogoArtwork logo={logo} />
              <span>{logo.name}</span>
              {logoVersions(logo).map(({file, theme}) => (
                <a
                  key={file}
                  className={media.download}
                  data-logo-theme={theme}
                  href={logoUrl(file)}
                  download
                  aria-label={`Download ${artist.name} ${logo.name.toLowerCase()} as SVG`}
                >
                  <DownloadIcon />
                  SVG
                </a>
              ))}
            </li>
          ))}
        </ul>
        <p className={styles.usage}>
          {artist.usage} Keep the original proportions and allow space around the mark.
        </p>
        <LogoGuidelines background={artist.logoBackground} />
      </section>

      <section
        className={styles.palette}
        aria-labelledby={`${titleId} ${artist.id}-colors`}
      >
        <h3 id={`${artist.id}-colors`} className={media.heading}>
          Colors
        </h3>
        <ul className={media.list}>
          {artist.colors.map(color => (
            <CopyColor key={color.hex} {...color} />
          ))}
        </ul>
      </section>
    </section>
  );
}
