# evanpurkhiser.com

Evan's personal website, built with [Next.js](https://nextjs.org).

```sh
pnpm install
pnpm dev
```

## SoundCloud listening history

Create or retrieve a SoundCloud app in
[Your Apps](https://soundcloud.com/you/apps).
SoundCloud requires
[Artist Pro for app registration](https://developers.soundcloud.com/docs/api/register-app).
Put the app’s client ID and secret in `.dev.vars` as `SC_OAUTH_CLIENT_ID`
and `SC_OAUTH_CLIENT_SECRET`.
Use the app’s registered redirect URI for authorization.
For a new app, you can register `http://127.0.0.1:8910/callback`.

After deploying the Worker,
run the authorization helper and sign in through SoundCloud in your browser.
Paste the full redirected address into the terminal even
if the browser cannot connect to the loopback address.

```sh
node --env-file=.dev.vars scripts/authorize-soundcloud.mjs http://127.0.0.1:8910/callback \
  | pnpm exec wrangler secret bulk
```

The Worker renews its OAuth token at 00:00 UTC
and updates the public listening snapshot.
Each renewal saves the new single-use refresh token for the next run.
The site serves its saved listening snapshot until the first successful refresh.
Repeat the authorization helper if SoundCloud revokes the refresh token.
