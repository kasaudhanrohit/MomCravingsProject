import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express, { Request } from 'express';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SEED_FOODS } from './app/core/data/foods.data';
import { FoodItem } from './app/core/models';
import { environment } from './environments/environment';

// Menus depend on "today" (lunch/dinner specials, order cut-offs): always render in Indian time,
// whatever timezone the host machine uses. Override with the TZ environment variable if needed.
process.env['TZ'] ??= 'Asia/Kolkata';

const browserDistFolder = join(import.meta.dirname, '../browser');
/** The app's <base href> (e.g. "/" or "/MomCravings/"), read from the built index file. */
const basePath = readBaseHref();

const app = express();
// Behind nginx/a load balancer: honour X-Forwarded-Proto/Host from local proxies only.
app.set('trust proxy', 'loopback, linklocal, uniquelocal');
app.disable('x-powered-by');

const angularApp = new AngularNodeAppEngine();

/** Public paths that should appear in search results (dish pages are added dynamically). */
const SITEMAP_PATHS = ['', 'menu', 'lunch', 'dinner', 'about', 'contact'];
/** Private/session screens. They also send `noindex`; this just saves crawl budget. */
const DISALLOWED_PATHS = ['admin', 'cart', 'checkout', 'login', 'register', 'forgot-password', 'profile', 'my-orders', 'my-subscriptions'];

app.get('/robots.txt', (req, res) => {
  const site = siteRoot(req);
  res.type('text/plain').set('Cache-Control', 'public, max-age=86400');
  res.send(
    ['User-agent: *', 'Allow: /', ...DISALLOWED_PATHS.map((p) => `Disallow: ${basePath}${p}`), '', `Sitemap: ${site}sitemap.xml`, ''].join('\n'),
  );
});

app.get(`${basePath}sitemap.xml`, async (req, res, next) => {
  try {
    const site = siteRoot(req);
    const foods = (await loadFoods()).filter((f) => f.available);
    const urls = [
      ...SITEMAP_PATHS.map((p) => ({ loc: site + p, lastmod: undefined as string | undefined })),
      ...foods.map((f) => ({ loc: `${site}menu/${encodeURIComponent(f.slug)}`, lastmod: f.updatedAt?.slice(0, 10) })),
    ];
    const body = urls
      .map((u) => `  <url><loc>${escapeXml(u.loc)}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}</url>`)
      .join('\n');
    res.type('application/xml').set('Cache-Control', 'public, max-age=3600');
    res.send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`);
  } catch (error) {
    next(error);
  }
});

/**
 * Static assets. Hashed bundles are cached for a year; everything else (images, prerendered
 * HTML) is revalidated so content updates show up without a hard refresh.
 */
app.use(
  basePath,
  express.static(browserDistFolder, {
    index: false,
    redirect: false,
    setHeaders: (res, filePath) => {
      // Angular's output hashes look like "main-DeJgnnL-.js" / "styles-AB12cd34.css".
      const hashed = /-[\w-]{8}\.(js|css)$/.test(filePath);
      res.setHeader('Cache-Control', hashed ? 'public, max-age=31536000, immutable' : 'public, max-age=3600');
    },
  }),
);

/** Everything else is rendered by Angular (SSR, prerendered HTML or the CSR shell per app.routes.server.ts). */
app.use((req, res, next) => {
  angularApp
    .handle(req)
    .then((response) => (response ? writeResponseToNodeResponse(response, res) : next()))
    .catch(next);
});

/**
 * Start the server if this module is the main entry point, or it is ran via PM2.
 * The server listens on the port defined by the `PORT` environment variable, or defaults to 4000.
 */
if (isMainModule(import.meta.url) || process.env['pm_id']) {
  const port = process.env['PORT'] || 4000;
  app.listen(port, (error) => {
    if (error) {
      throw error;
    }

    console.log(`Node Express server listening on http://localhost:${port}${basePath}`);
  });
}

/**
 * Request handler used by the Angular CLI (for dev-server and during build) or Firebase Cloud Functions.
 */
export const reqHandler = createNodeRequestHandler(app);

/**
 * Absolute site root ending in "/", e.g. "https://momcravings.in/". Set SITE_URL (or
 * environment.siteUrl) in production so the Host header is never trusted for these URLs.
 */
function siteRoot(req: Request): string {
  const configured = process.env['SITE_URL'] || environment.siteUrl;
  if (configured) {
    return configured.replace(/\/?$/, '/');
  }
  return `${req.protocol}://${req.get('host')}${basePath}`;
}

/** Dishes for the sitemap: seed data while the mock API is on, otherwise the live API. */
async function loadFoods(): Promise<FoodItem[]> {
  if (environment.useMockApi) {
    return SEED_FOODS;
  }
  // A relative apiBaseUrl is resolved against API_ORIGIN (never the client's Host header).
  const apiUrl = new URL(`${environment.apiBaseUrl}/foods`, process.env['API_ORIGIN'] || 'http://localhost:8080');
  // A sleeping Render instance can take a minute to wake; fail the sitemap request instead of hanging.
  const response = await fetch(apiUrl, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(20_000) });
  if (!response.ok) {
    throw new Error(`Sitemap: food API returned ${response.status}`);
  }
  return (await response.json()) as FoodItem[];
}

function readBaseHref(): string {
  for (const file of ['index.csr.html', 'index.html']) {
    const path = join(browserDistFolder, file);
    if (existsSync(path)) {
      const match = /<base href="([^"]*)"/.exec(readFileSync(path, 'utf-8'));
      if (match) {
        return match[1].endsWith('/') ? match[1] : `${match[1]}/`;
      }
    }
  }
  return '/';
}

function escapeXml(value: string): string {
  return value.replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c]!);
}
