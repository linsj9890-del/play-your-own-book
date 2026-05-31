// ==========================================
// 玩出你的一本书！— 生产环境服务器
// 用法: node server.js
// 打开 http://localhost:8080
// ==========================================

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(__dirname, 'apps', 'web', 'dist');
const PORT = process.env.PORT || 8080;

const MIME = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.woff2': 'font/woff2',
};

const server = http.createServer(async (req, res) => {
  // CORS proxy endpoint
  if (req.method === 'POST' && req.url === '/api/proxy') {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const body = Buffer.concat(chunks).toString();

    try {
      const { url, method, headers, body: reqBody } = JSON.parse(body);
      const fetchHeaders = { ...(headers || {}) };
      delete fetchHeaders['host'];
      delete fetchHeaders['connection'];
      delete fetchHeaders['origin'];

      const proxyRes = await fetch(url, {
        method: method || 'POST',
        headers: { 'Content-Type': 'application/json', ...fetchHeaders },
        body: method !== 'GET' ? (reqBody || '') : undefined,
      });

      res.writeHead(proxyRes.status, {
        'Content-Type': proxyRes.headers.get('content-type') || 'application/octet-stream',
        'Access-Control-Allow-Origin': '*',
      });
      res.end(Buffer.from(await proxyRes.arrayBuffer()));
    } catch (e) {
      res.writeHead(502);
      res.end(JSON.stringify({ error: (e as Error).message }));
    }
    return;
  }

  // OPTIONS preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': '*' });
    res.end();
    return;
  }

  // Static file serving
  let filePath = path.join(DIST, req.url === '/' ? 'index.html' : req.url || '');
  const ext = path.extname(filePath);

  try {
    const content = fs.readFileSync(filePath);
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(content);
  } catch {
    // SPA fallback
    try {
      const html = fs.readFileSync(path.join(DIST, 'index.html'));
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end(html);
    } catch {
      res.writeHead(404);
      res.end('Not Found');
    }
  }
});

server.listen(PORT, () => {
  console.log(`\n  📖 玩出你的一本书！`);
  console.log(`  🚀 服务已启动: http://localhost:${PORT}\n`);
});
