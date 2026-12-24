import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';

const variant = process.env.SHOP_VARIANT || 'healthy';
if (!['healthy', 'quantity', 'remove', 'discount', 'checkout'].includes(variant)) {
  throw new Error(`Unknown shop variant: ${variant}`);
}

const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
const js = readFileSync(new URL('./shop.js', import.meta.url), 'utf8');

createServer((request, response) => {
  if (request.url === '/') {
    response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    response.end(html);
  } else if (request.url === '/shop.js') {
    response.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8' });
    response.end(`const variant = ${JSON.stringify(variant)};\n${js}`);
  } else {
    response.writeHead(404).end();
  }
}).listen(4173, '127.0.0.1', () => console.log('Shop: http://127.0.0.1:4173'));
