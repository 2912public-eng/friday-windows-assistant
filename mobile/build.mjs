import { build } from 'esbuild';
import { cp, copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { makeIcons } from './icons.mjs';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('.', import.meta.url)));
await mkdir('dist', { recursive: true });
await cp('public', 'dist', { recursive: true });
await build({ entryPoints: { app: 'src/app.js', worker: 'src/worker.js' }, bundle: true,
  format: 'esm', platform: 'browser', target: 'es2022', outdir: 'dist', minify: true });
await makeIcons('dist');
await mkdir('dist/licenses', { recursive: true });
for (const [source, target] of [
  ['node_modules/@mlc-ai/web-llm/LICENSE', 'web-llm.txt'],
  ['node_modules/loglevel/LICENSE-MIT', 'loglevel.txt'],
  ['node_modules/tslib/LICENSE.txt', 'tslib.txt']
]) await copyFile(source, 'dist/licenses/' + target);
const files = ['./', 'index.html', 'app.css', 'app.js', 'worker.js', 'icon.svg', 'icon-192.png', 'icon-512.png', 'manifest.webmanifest'];
const hash = createHash('sha256');
for (const f of files.slice(1)) hash.update(await readFile('dist/' + f));
const version = 'friday-mobile-' + hash.digest('hex').slice(0, 12);
await writeFile('dist/sw.js', `
const CACHE = ${JSON.stringify(version)}, FILES = ${JSON.stringify(files)};
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('friday-mobile-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  e.respondWith(caches.open(CACHE).then(async cache => {
    const found = await cache.match(e.request, { ignoreSearch: true });
    return found || fetch(e.request);
  }));
});
`);
console.log('Built installable FRIDAY Mobile in mobile/dist');
