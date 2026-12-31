// Plays the game locally: `node serve.ts`, then open http://localhost:8080. Serves game/ and nothing else.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const folder = join(import.meta.dirname, 'game');
const port = Number(process.env.PORT ?? 8080);
const types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

createServer(async (request, reply) => {
  const asked = normalize(decodeURIComponent(new URL(request.url ?? '/', 'http://rink').pathname));
  const file = join(folder, asked.endsWith('/') ? `${asked}index.html` : asked);
  try {
    if (!file.startsWith(folder)) throw new Error('outside the rink');
    const body = await readFile(file);
    reply.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' }).end(body);
  } catch {
    reply.writeHead(404).end('nothing on this sheet');
  }
}).listen(port, '127.0.0.1', () => console.log(`Keen Ice is lit at http://localhost:${port}`));
