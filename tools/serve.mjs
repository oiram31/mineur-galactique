// Petit serveur statique, accessible depuis le téléphone sur le même wifi.
// Usage : node tools/serve.mjs [port]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const port = Number(process.argv[2]) || 8000;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.md': 'text/plain; charset=utf-8' };
// Seuls les fichiers du jeu sont servis
const allowed = /^(index\.html|style\.css|manifest\.json|sw\.js|icons\/[\w-]+\.png|images\/[\w/-]+\.(png|webp)|js\/[\w/-]+\.js)$/;

createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html';
  const file = normalize(join(root, path));
  if (!allowed.test(path) || !file.startsWith(normalize(root + sep))) { res.writeHead(404); return res.end('Introuvable'); }
  try {
    const data = await readFile(file);
    res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  } catch { res.writeHead(404); res.end('Introuvable'); }
}).listen(port, '0.0.0.0', () => {
  console.log(`Mineur Galactique : http://localhost:${port}`);
  for (const list of Object.values(networkInterfaces())) for (const n of list) if (n.family === 'IPv4' && !n.internal) console.log(`Sur le téléphone (même wifi) : http://${n.address}:${port}`);
});
