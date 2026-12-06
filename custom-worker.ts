/// <reference types="@cloudflare/workers-types" />

// @ts-expect-error The OpenNext worker is generated after Next.js type checking.
import handler from './.open-next/worker.js';

export {SoundCloudOAuth} from './app/lib/soundcloud/soundCloudOAuth';

export default {
  fetch: handler.fetch,

  async scheduled(_controller: ScheduledController, env: CloudflareEnv) {
    const oauth = env.SOUNDCLOUD_OAUTH.getByName('listening-history');

    await oauth.refreshListeningHistory();
  },
};
