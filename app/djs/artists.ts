export const artists = [
  {
    id: 'purkhiser',
    name: 'PURKHISER',
    genre: 'Uplifting trance',
    description:
      'Long builds, big riffs, and the kind of melodies that give you goosebumps.',
    hero: 'purkhiser-wordmark',
    logoBackground: 'Pulse Red',
    logos: [
      {file: 'purkhiser-wordmark', name: 'Wordmark'},
      {file: 'purkhiser-stacked', name: 'Stacked logo'},
    ],
    colors: [
      {name: 'Pulse Red', hex: '#FF1E00'},
      {name: 'Midnight Black', hex: '#161616'},
    ],
    usage:
      'Use the wordmark when you have room for the full name and the stacked logo in square placements.',
    mix: {
      name: '2022 Uplifting Trance',
      href: 'https://soundcloud.com/evanpurkhiser/purkhiser-2022-promo',
      platform: 'SoundCloud',
    },
  },
  {
    id: 'cheezy-p',
    name: 'Cheezy-P',
    genre: 'Happy Hardcore / UK Hardcore',
    description:
      'Happy hardcore with big melodies, fast kicks, and a ton of energy behind the decks. My sets sometimes start in hard trance and build into hardcore.',
    hero: 'cheezy-p-horizontal',
    logoBackground: 'Cheezy Yellow',
    logos: [
      {file: 'cheezy-p-horizontal', name: 'Horizontal logo'},
      {file: 'cheezy-p-square', name: 'Square logo'},
      {file: 'cheezy-p-wordmark', name: 'Wordmark'},
      {file: 'cheezy-p-wheel', name: 'Cheese wheel'},
    ],
    colors: [
      {name: 'Cheezy Yellow', hex: '#FFED4F'},
      {name: 'Shredded Cheez', hex: '#FCAB32'},
      {name: 'Plack', hex: '#272721'},
      {name: 'White Cheddar', hex: '#FFFFFF'},
    ],
    usage:
      'Use the horizontal or square logo for promotion. The cheese wheel can stand on its own on merch and stickers.',
    mix: {
      name: 'Hydration Station 4',
      href: 'https://www.youtube.com/watch?v=Thy_htLyqck',
      platform: 'YouTube',
    },
  },
];

export type Artist = (typeof artists)[number];
