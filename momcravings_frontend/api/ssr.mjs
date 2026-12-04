/**
 * Vercel serverless entry for Angular SSR.
 *
 * Static files (JS, CSS, images) are served from dist/momcravings_frontend/browser by Vercel's CDN;
 * every other request is rewritten here (see vercel.json) and rendered by the same Express app
 * that `npm run serve:ssr` runs locally (src/server.ts exports it as `reqHandler`).
 */
import { reqHandler } from '../dist/momcravings_frontend/server/server.mjs';

export default reqHandler;
