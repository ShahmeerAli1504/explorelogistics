/* npm run dev — serves public/ and /api/submit locally the way Vercel does in production */
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { POST } from '../api/submit.js';

const ROOT = path.resolve(import.meta.dirname, '../public');
const PORT = Number(process.env.PORT) || 3000;
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.pdf': 'application/pdf', '.txt': 'text/plain', '.xml': 'application/xml' };

async function api(req, res) {
  if (req.method !== 'POST') return res.writeHead(405, { Allow: 'POST' }).end();
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const headers = new Headers({ ...req.headers, 'x-real-ip': req.socket.remoteAddress });
  const out = await POST(new Request(`http://${req.headers.host}${req.url}`, { method: 'POST', headers, body: Buffer.concat(chunks) }));
  res.writeHead(out.status, Object.fromEntries(out.headers)).end(await out.text());
}

async function page(url, res) {
  const name = decodeURIComponent(url.pathname);
  if (name.endsWith('.html')) return res.writeHead(308, { Location: (name.slice(0, -5).replace(/\/index$/, '/')) + url.search }).end();
  const file = path.join(ROOT, name === '/' ? 'index.html' : path.extname(name) ? name : `${name}.html`);
  try {
    if (!file.startsWith(ROOT + path.sep)) throw new Error('outside public/');
    const data = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' }).end(data);
  } catch {
    res.writeHead(404, { 'Content-Type': TYPES['.html'] }).end(await readFile(path.join(ROOT, '404.html')));
  }
}

http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    await (url.pathname === '/api/submit' ? api(req, res) : page(url, res));
  } catch (err) {
    console.error(err);
    if (!res.headersSent) res.writeHead(500);
    res.end();
  }
}).listen(PORT, '127.0.0.1', () => console.log(`http://localhost:${PORT}`));
