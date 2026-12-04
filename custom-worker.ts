/// <reference types="@cloudflare/workers-types" />

// @ts-expect-error The OpenNext worker is generated after Next.js type checking.
import handler from './.open-next/worker.js';
import {
  refreshRecentlyListened,
  usesSoundCloudOAuth,
} from './app/lib/soundcloud/recentlyListenedService';

export {SoundCloudOAuth} from './app/lib/soundcloud/soundCloudOAuth';

const DAILY_CRON = '0 0 * * *';

export default {
  fetch: handler.fetch,

  async scheduled(controller: ScheduledController, env: CloudflareEnv) {
    const usesOAuth = usesSoundCloudOAuth(env);

    if (usesOAuth !== (controller.cron === DAILY_CRON)) {
      return;
    }

    if (!usesOAuth) {
      await refreshRecentlyListened(env);
      return;
    }

    const oauth = env.SOUNDCLOUD_OAUTH.getByName('listening-history');
    const accessToken = await oauth.getAccessToken(controller.scheduledTime);

    if (accessToken) {
      await refreshRecentlyListened(env, {kind: 'oauth', accessToken});
    }
  },
};
