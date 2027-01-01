import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
const dir = fileURLToPath(new URL('./dist/', import.meta.url));
const types = { 'index.html': 'text/html', 'app.css': 'text/css', 'app.js': 'text/javascript',
  'worker.js': 'text/javascript', 'sw.js': 'text/javascript', 'icon.svg': 'image/svg+xml',
  'icon-192.png': 'image/png', 'icon-512.png': 'image/png', 'manifest.webmanifest': 'application/manifest+json' };
createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname;
  const name = path === '/' ? 'index.html' : path.slice(1);
  if (!Object.hasOwn(types, name)) { res.writeHead(404).end(); return; }
  try { res.writeHead(200, { 'content-type': types[name] }); res.end(await readFile(join(dir, name))); }
  catch { res.end(); }
}).listen(Number(process.env.PORT ?? 4173), '127.0.0.1', () => console.log('FRIDAY Mobile at http://localhost:' + (process.env.PORT ?? 4173)));
