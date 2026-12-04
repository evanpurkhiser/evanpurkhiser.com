/// <reference types="@cloudflare/workers-types" />

// @ts-expect-error The OpenNext worker is generated after Next.js type checking.
import handler from './.open-next/worker.js';
import {createCloudflareTrackMetadataCache} from './app/lib/soundcloud/cloudflareTrackMetadataCache';
import {getSoundCloudRecentlyListened} from './app/lib/soundcloud/recentlyListened';
import {writeRecentlyListenedSnapshot} from './app/lib/soundcloud/recentlyListenedSnapshot';

export {SoundCloudOAuth} from './app/lib/soundcloud/soundCloudOAuth';

export default {
  fetch: handler.fetch,

  async scheduled(controller: ScheduledController, env: CloudflareEnv) {
    const oauth = env.SOUNDCLOUD_OAUTH.getByName('listening-history');
    const accessToken = await oauth.getAccessToken(controller.scheduledTime);

    if (!accessToken) {
      return;
    }

    const kv = env.SOUNDCLOUD_TITLE_CACHE;
    const tracks = await getSoundCloudRecentlyListened({
      accessToken,
      metadataCache: createCloudflareTrackMetadataCache(kv),
      openAiApiKey: env.OPENAI_API_KEY,
    });

    await writeRecentlyListenedSnapshot(kv, tracks);
  },
};
