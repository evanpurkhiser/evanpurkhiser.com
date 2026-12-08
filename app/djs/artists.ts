export const artists = [
  {
    id: 'purkhiser',
    name: 'PURKHISER',
    genre: 'Uplifting trance',
    description:
      'Long builds, big riffs, and the kind of melodies that give you goosebumps.',
    logoBackground: 'Pulse Red',
    logos: [
      {
        file: 'purkhiser-wordmark-black',
        whiteFile: 'purkhiser-wordmark-white',
        name: 'Wordmark',
      },
      {file: 'purkhiser-stacked', name: 'Stacked logo'},
      {file: 'purkhiser-wordmark', name: 'Wordmark on red'},
    ],
    colors: [
      {name: 'Pulse Red', hex: '#FF3D3D'},
      {name: 'Midnight Black', hex: '#161616'},
      {name: 'Emotional White', hex: '#FFFFFF'},
    ],
    usage:
      'Use the wordmark when you have room for the full name and the stacked logo in square placements.',
    mixes: [
      {
        name: '2022 Uplifting Trance',
        href: 'https://soundcloud.com/evanpurkhiser/purkhiser-2022-promo',
        platform: 'SoundCloud',
      },
      {
        name: '2020 Uplifting Trance',
        href: 'https://soundcloud.com/evanpurkhiser/purkhiser-promo-2020',
        platform: 'SoundCloud',
      },
      {
        name: 'Black Hole Recordings Tribute',
        href: 'https://soundcloud.com/evanpurkhiser/purkhiser-black-hole-recordings-tribute',
        platform: 'SoundCloud',
      },
    ],
  },
  {
    id: 'cheezy-p',
    name: 'Cheezy-P',
    genre: 'Happy Hardcore / UK Hardcore',
    description:
      'Happy hardcore with big melodies, fast kicks, and a ton of energy behind the decks. My sets sometimes start in hard trance and build into hardcore.',
    logoBackground: 'Cheezy Yellow',
    logos: [
      {file: 'cheezy-p-horizontal', name: 'Horizontal logo'},
      {file: 'cheezy-p-square', name: 'Square logo'},
      {file: 'cheezy-p-wordmark', whiteFile: 'cheezy-p-wordmark-white', name: 'Wordmark'},
      {file: 'cheezy-p-wheel', whiteFile: 'cheezy-p-wheel-white', name: 'Cheese wheel'},
    ],
    colors: [
      {name: 'Cheezy Yellow', hex: '#FFED4F'},
      {name: 'Shredded Cheez', hex: '#FCAB32'},
      {name: 'Plack', hex: '#272721'},
      {name: 'White Cheddar', hex: '#FFFFFF'},
    ],
    usage:
      'Use the horizontal or square logo for promotion. The cheese wheel can stand on its own on merch and stickers.',
    mixes: [
      {
        name: 'Hydration Station 4',
        href: 'https://www.youtube.com/watch?v=Thy_htLyqck',
        platform: 'YouTube',
      },
      {
        name: 'A State of Rave 008',
        href: 'https://soundcloud.com/evanpurkhiser/a-state-of-rave-008-cheezyp-guestmix',
        platform: 'SoundCloud',
      },
      {
        name: 'High Impact Cheese',
        href: 'https://soundcloud.com/evanpurkhiser/high-impact-cheese',
        platform: 'SoundCloud',
      },
    ],
  },
] as const;

export type Artist = (typeof artists)[number];
