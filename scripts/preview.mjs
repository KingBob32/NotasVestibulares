// Servidor estático mínimo para conferir o resultado de `npm run build`.
// Uso: npm run preview [porta]
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';

const root = resolve('out');
const port = Number(process.argv[2]) || 4173;

const types = {
  '.html': 'text/html; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

if (!existsSync(root)) {
  console.error('Pasta out/ não encontrada. Rode `npm run build` antes.');
  process.exit(1);
}

const server = createServer((request, response) => {
  const url = decodeURIComponent((request.url || '/').split('?')[0]);
  let target = normalize(join(root, url));

  if (target !== root && !target.startsWith(root + sep)) {
    response.writeHead(403).end('Forbidden');
    return;
  }

  if (existsSync(target) && statSync(target).isDirectory()) {
    target = join(target, 'index.html');
  }

  if (!existsSync(target)) {
    const fallback = join(root, '404.html');
    response.writeHead(404, { 'content-type': types['.html'] });
    createReadStream(fallback).pipe(response);
    return;
  }

  response.writeHead(200, {
    'content-type': types[extname(target)] || 'application/octet-stream',
  });
  createReadStream(target).pipe(response);
});

server.listen(port, () => {
  console.log(`Prévia em http://localhost:${port}`);
});
