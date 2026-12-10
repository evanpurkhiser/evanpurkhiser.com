import handler from 'vinext/server/fetch-handler';

export {SoundCloudOAuth} from './app/lib/soundcloud/soundCloudOAuth';

export default {
  fetch: handler.fetch,

  async scheduled(
    _controller: ScheduledController,
    _env: Env,
    ctx: ExecutionContext,
  ): Promise<void> {
    const oauth = ctx.exports.SoundCloudOAuth.getByName('listening-history');

    await oauth.refreshListeningHistory();
  },
};
