import 'server-only';

import {getCloudflareContext} from '@opennextjs/cloudflare';

import {readRecentlyListenedSnapshot} from './soundcloud/recentlyListenedSnapshot';

export async function loadRecentlyListened() {
  const {env} = await getCloudflareContext({async: true});

  return readRecentlyListenedSnapshot(env.SOUNDCLOUD_TITLE_CACHE);
}
