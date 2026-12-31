import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { networkInterfaces } from 'node:os';

const root = import.meta.dirname;
const phone = process.argv.includes('--phone');
const port = Number(process.env.PORT) || 4173;
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
// Only the app's own files are served, never the rest of the folder.
const allowed = /^\/(index\.html|styles\.css|sw\.js|manifest\.webmanifest|src\/[\w-]+\.js|assets\/(fonts\/)?[\w-]+\.(svg|png|woff2))$/;

createServer(async (req, res) => {
  let path = req.url.split('?')[0];
  if (path === '/') path = '/index.html';
  if (!allowed.test(path)) return res.writeHead(404).end('Not found');
  try {
    const body = await readFile(join(root, path));
    res.writeHead(200, { 'Content-Type': mime[extname(path)], 'Cache-Control': 'no-cache' }).end(body);
  } catch {
    res.writeHead(404).end('Not found');
  }
}).listen(port, phone ? '0.0.0.0' : '127.0.0.1', () => {
  console.log(`Labesny is running: http://localhost:${port}`);
  if (phone) for (const a of Object.values(networkInterfaces()).flat()) {
    if (a.family === 'IPv4' && !a.internal) console.log(`On your phone (same Wi-Fi): http://${a.address}:${port}`);
  }
});
