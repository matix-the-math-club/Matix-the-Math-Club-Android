/* MATIX STATS boot (module): loaded by matix-stats.js only when the first event or error is sent
   and stats are allowed. posthog-js is bundled in vendor/ (slim, no-external build), plus the
   extensions file the website uses: the apps switch on only its two error ones. */
import posthog from './vendor/posthog.slim.js';
import { WebExtensions } from './vendor/posthog.web.js';
if (window.__mxStatsReady) window.__mxStatsReady(posthog, WebExtensions);
