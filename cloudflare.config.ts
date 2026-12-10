import {bindings, defineConfig, defineWorker, exports, triggers} from 'cf/config';

import * as entrypoint from './custom-worker.ts' with {type: 'cf-worker'};

export default defineConfig({
  worker: defineWorker(({isPreview}) => ({
    name: 'evanpurkhiser-website',
    entrypoint,
    compatibilityDate: '2026-08-04',
    compatibilityFlags: ['nodejs_compat'],
    domains: isPreview ? undefined : ['evanpurkhiser.com', 'www.evanpurkhiser.com'],
    workersDev: true,
    previewUrls: true,
    observability: {enabled: true},
    assets: {
      htmlHandling: 'none',
      notFoundHandling: 'none',
      runWorkerFirst: ['/*', '!/_next/static/*', '!/*/_next/static/*'],
    },
    env: {
      ASSETS: bindings.assets(),
      SOUNDCLOUD_TITLE_CACHE: bindings.kv({id: 'e05ec052de9e48838ce359071c86bb8a'}),
      GITHUB_TOKEN: bindings.secret(),
      OPENAI_API_KEY: bindings.secret(),
      SC_OAUTH_CLIENT_ID: bindings.secret(),
      SC_OAUTH_CLIENT_SECRET: bindings.secret(),
      SC_OAUTH_REDIRECT_URI: bindings.secret(),
      SC_OAUTH_REFRESH_TOKEN: bindings.secret(),
    },
    exports: {SoundCloudOAuth: exports.durableObject({storage: 'sqlite'})},
    triggers: isPreview ? undefined : [triggers.scheduled({schedule: '*/5 * * * *'})],
  })),
});
