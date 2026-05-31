import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import http from 'node:http';

const PROXY_PORT = 3001;
let proxyStarted = false;

// Tiny CORS proxy — only starts during dev, not build
function corsProxyPlugin() {
  return {
    name: 'cors-proxy',
    configureServer() {
      if (proxyStarted) return;
      const proxyServer = http.createServer(async (req, res) => {
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', '*');

        if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }
        if (req.method !== 'POST' || req.url !== '/') { res.writeHead(404); res.end('Not Found'); return; }

        const chunks: Buffer[] = [];
        for await (const chunk of req) chunks.push(chunk as Buffer);
        const body = Buffer.concat(chunks).toString();

        try {
          const { url, method, headers, body: reqBody } = JSON.parse(body);
          const fetchHeaders: Record<string, string> = { ...(headers || {}) };
          delete fetchHeaders['host']; delete fetchHeaders['connection']; delete fetchHeaders['origin'];

          const proxyRes = await fetch(url, {
            method: method || 'POST',
            headers: { 'Content-Type': 'application/json', ...fetchHeaders },
            body: method !== 'GET' ? (reqBody || '') : undefined,
          });

          res.writeHead(proxyRes.status, { 'Content-Type': proxyRes.headers.get('content-type') || 'application/octet-stream' });
          res.end(Buffer.from(await proxyRes.arrayBuffer()));
        } catch (e) {
          res.writeHead(502);
          res.end(JSON.stringify({ error: (e as Error).message }));
        }
      });

      proxyServer.listen(PROXY_PORT, () => {
        proxyStarted = true;
        console.log(`  🔄 CORS Proxy: http://localhost:${PROXY_PORT}`);
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), corsProxyPlugin()],
  server: {
    port: 3000,
    watch: { ignored: ['**/src-tauri/**'] },
  },
});
