import {loadRecentlyListened} from '../../lib/recentlyListened';
import {cachedJsonResponse} from '../../lib/serverCache';

export async function GET(request: Request) {
  try {
    return await cachedJsonResponse(request, loadRecentlyListened, {
      freshTtlSeconds: 60,
      staleTtlSeconds: 24 * 60 * 60,
    });
  } catch (error) {
    console.error('Failed to load recently listened tracks', error);

    return Response.json(
      {error: 'Failed to load recently listened tracks'},
      {status: 502, headers: {'Cache-Control': 'no-store'}},
    );
  }
}
