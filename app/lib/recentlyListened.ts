import 'server-only';

import {env} from 'cloudflare:workers';

import {readRecentlyListenedSnapshot} from './soundcloud/recentlyListenedSnapshot';

export function loadRecentlyListened() {
  return readRecentlyListenedSnapshot(env.SOUNDCLOUD_TITLE_CACHE);
}
