import {createHash, randomBytes} from 'node:crypto';
import {createInterface} from 'node:readline/promises';

import {exchangeSoundCloudToken} from '../app/lib/soundcloud/oauth.ts';

const clientId = process.env.SC_OAUTH_CLIENT_ID?.trim();
const clientSecret = process.env.SC_OAUTH_CLIENT_SECRET?.trim();
const redirectUri = process.argv[2];

if (!clientId || !clientSecret || !redirectUri || !URL.canParse(redirectUri)) {
  throw new Error(
    'Set SC_OAUTH_CLIENT_ID and SC_OAUTH_CLIENT_SECRET and pass the registered redirect URI',
  );
}

if (process.stdout.isTTY) {
  throw new Error('Pipe the OAuth credentials into your secret store');
}

const redirect = new URL(redirectUri);
const codeVerifier = randomBytes(32).toString('base64url');
const state = randomBytes(32).toString('base64url');
const authorizationUrl = new URL('https://secure.soundcloud.com/authorize');
authorizationUrl.search = new URLSearchParams({
  client_id: clientId,
  redirect_uri: redirectUri,
  response_type: 'code',
  code_challenge: createHash('sha256').update(codeVerifier).digest('base64url'),
  code_challenge_method: 'S256',
  state,
}).toString();

console.error(
  `Open this URL and authorize access to your SoundCloud account:\n${authorizationUrl}`,
);
const terminal = createInterface({input: process.stdin, output: process.stderr});

const callback = await terminal
  .question('Paste the redirected URL: ')
  .finally(() => terminal.close());

const result = URL.parse(callback.trim());
const code = result?.searchParams.get('code');

if (
  !code ||
  result.searchParams.get('state') !== state ||
  result.protocol !== redirect.protocol ||
  result.host !== redirect.host ||
  result.pathname !== redirect.pathname
) {
  throw new Error('SoundCloud did not return a matching OAuth callback');
}

const token = await exchangeSoundCloudToken({
  grant_type: 'authorization_code',
  client_id: clientId,
  client_secret: clientSecret,
  redirect_uri: redirectUri,
  code_verifier: codeVerifier,
  code,
});

const credentials = {
  SC_OAUTH_CLIENT_ID: clientId,
  SC_OAUTH_CLIENT_SECRET: clientSecret,
  SC_OAUTH_REDIRECT_URI: redirectUri,
  SC_OAUTH_REFRESH_TOKEN: token.refresh_token,
};

process.stdout.write(JSON.stringify(credentials));
