// Static server for the Black Seat site on Railway (no dependencies).
// Serves dist-prototype/: HTML revalidates on every visit, hashed assets and images are cached for a year,
// text files are Brotli/gzip-compressed once and kept in memory.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { brotliCompressSync, gzipSync, constants } from 'node:zlib';

const root = resolve('dist-prototype');
const port = Number(process.env.PORT) || 8080;

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
};
const compressible = new Set(['.html', '.js', '.css', '.json', '.webmanifest', '.svg', '.txt']);
const cache = new Map();

async function load(file) {
  if (cache.has(file)) return cache.get(file);
  const body = await readFile(file);
  const ext = extname(file);
  const entry = { body, ext };
  if (compressible.has(ext)) {
    entry.br = brotliCompressSync(body, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } });
    entry.gz = gzipSync(body, { level: 9 });
  }
  cache.set(file, entry);
  return entry;
}

async function resolveFile(urlPath) {
  let p = decodeURIComponent(urlPath.split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  const file = normalize(join(root, p));
  if (file !== root && !file.startsWith(root + sep)) return null; // path traversal
  try {
    const s = await stat(file);
    if (s.isFile()) return file;
    if (s.isDirectory()) return join(file, 'index.html');
  } catch {
    // Clean URLs: /towing -> /towing.html
    if (!extname(file)) {
      try {
        await stat(`${file}.html`);
        return `${file}.html`;
      } catch {}
    }
  }
  return null;
}

const security = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'SAMEORIGIN',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

createServer(async (req, res) => {
  try {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { Allow: 'GET, HEAD' }).end();
      return;
    }
    if (req.url === '/healthz') {
      res.writeHead(200, { 'Content-Type': 'text/plain' }).end('ok');
      return;
    }
    const file = (await resolveFile(req.url || '/')) ?? join(root, '404.html');
    let entry;
    let status = 200;
    try {
      entry = await load(file);
    } catch {
      entry = await load(join(root, 'index.html'));
      status = 404;
    }
    const immutable = /[\\/](assets|img)[\\/]/.test(file);
    const headers = {
      ...security,
      'Content-Type': types[entry.ext] ?? 'application/octet-stream',
      'Cache-Control': immutable ? 'public, max-age=31536000, immutable' : 'public, max-age=0, must-revalidate',
      Vary: 'Accept-Encoding',
    };
    const accept = String(req.headers['accept-encoding'] || '');
    let body = entry.body;
    if (entry.br && accept.includes('br')) {
      body = entry.br;
      headers['Content-Encoding'] = 'br';
    } else if (entry.gz && accept.includes('gzip')) {
      body = entry.gz;
      headers['Content-Encoding'] = 'gzip';
    }
    headers['Content-Length'] = body.length;
    res.writeHead(status, headers);
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch (err) {
    console.error(err);
    res.writeHead(500).end('Server error');
  }
}).listen(port, () => console.log(`Black Seat site on :${port}`));
