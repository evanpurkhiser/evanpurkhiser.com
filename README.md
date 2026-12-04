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

For the first deployment with OAuth,
run the authorization helper and sign in through SoundCloud in your browser.
Paste the full redirected address into the terminal even
if the browser cannot connect to the loopback address.

```sh
(
  secrets_file=$(mktemp)
  trap 'rm -f "$secrets_file"' EXIT
  node --env-file=.dev.vars scripts/authorize-soundcloud.mjs \
    http://127.0.0.1:8910/callback > "$secrets_file" &&
    pnpm run deploy --secrets-file "$secrets_file"
)
```

Wrangler requires the OAuth bindings and the existing GitHub and OpenAI tokens.
Later deploys inherit the Worker’s configured secrets.
The Worker updates the public listening snapshot every five minutes
and renews its OAuth token near expiration.
Each renewal saves the new single-use refresh token for the next run.
The card shows when each track first appeared in the snapshot.
The site serves its saved listening snapshot until the first successful refresh.
Repeat the authorization helper if SoundCloud revokes the refresh token.
