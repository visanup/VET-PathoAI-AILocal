import fs from 'node:fs/promises';
import path from 'node:path';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const defaultPublicRoot = path.join(__dirname, 'public');

const contentTypes = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.js', 'application/javascript; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.svg', 'image/svg+xml'],
  ['.png', 'image/png'],
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.ico', 'image/x-icon'],
]);

const indexHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>VET PathoAI Inference Console</title>
  </head>
  <body>
    <div id="root">VET PathoAI Inference Console</div>
  </body>
</html>`;

function getContentType(filePath) {
  return contentTypes.get(path.extname(filePath).toLowerCase()) || 'application/octet-stream';
}

function resolvePublicPath(publicRoot, pathname) {
  const relative = pathname.replace(/^\/+/, '');
  const resolved = path.resolve(publicRoot, relative);
  const normalizedRoot = path.resolve(publicRoot);
  if (!resolved.startsWith(normalizedRoot)) {
    throw new Error('Resolved static path escapes configured public root');
  }
  return resolved;
}

async function readRequestBody(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

async function proxyApiRequest(req, res, apiBaseUrl) {
  const targetUrl = new URL(req.url || '/', apiBaseUrl);
  const body = ['GET', 'HEAD'].includes(req.method || 'GET') ? undefined : await readRequestBody(req);
  const headers = new Headers();

  for (const [name, value] of Object.entries(req.headers)) {
    if (typeof value === 'undefined') continue;
    if (['host', 'content-length', 'connection'].includes(name.toLowerCase())) continue;
    if (Array.isArray(value)) {
      for (const item of value) {
        headers.append(name, item);
      }
    } else {
      headers.set(name, value);
    }
  }

  const response = await fetch(targetUrl, {
    method: req.method,
    headers,
    body,
    duplex: body ? 'half' : undefined,
  });

  const responseBody = Buffer.from(await response.arrayBuffer());
  for (const [name, value] of response.headers.entries()) {
    if (['transfer-encoding', 'content-length', 'connection'].includes(name.toLowerCase())) continue;
    res.setHeader(name, value);
  }
  res.writeHead(response.status, {
    'content-length': responseBody.length,
  });
  res.end(responseBody);
}

async function serveStaticFile(req, res, publicRoot) {
  const url = new URL(req.url || '/', 'http://localhost');
  if (url.pathname === '/') {
    res.writeHead(200, {
      'content-type': 'text/html; charset=utf-8',
      'content-length': Buffer.byteLength(indexHtml),
    });
    res.end(indexHtml);
    return;
  }

  const filePath = resolvePublicPath(publicRoot, url.pathname);
  try {
    const stat = await fs.stat(filePath);
    if (!stat.isFile()) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }

    const body = await fs.readFile(filePath);
    res.writeHead(200, {
      'content-type': getContentType(filePath),
      'content-length': body.length,
    });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end('Not found');
  }
}

export async function startWebServer({
  port = 3000,
  host = '127.0.0.1',
  apiBaseUrl = 'http://127.0.0.1:3001',
  publicRoot = defaultPublicRoot,
} = {}) {
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url || '/', 'http://localhost');
      if (url.pathname.startsWith('/api/')) {
        await proxyApiRequest(req, res, apiBaseUrl);
        return;
      }

      await serveStaticFile(req, res, publicRoot);
    } catch (error) {
      res.writeHead(502, {
        'content-type': 'application/json; charset=utf-8',
      });
      res.end(
        JSON.stringify({
          success: false,
          error: {
            code: 'E_WEB_PROXY',
            message: error instanceof Error ? error.message : 'Unknown web proxy error',
          },
        }),
      );
    }
  });

  await new Promise((resolve) => server.listen(port, host, resolve));
  const address = server.address();
  const baseUrlHost = host === '0.0.0.0' ? '127.0.0.1' : host;

  return {
    server,
    baseUrl: `http://${baseUrlHost}:${typeof address === 'object' && address ? address.port : port}`,
    async close() {
      await new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
    },
  };
}

if (process.argv[1] === __filename) {
  const port = Number(process.env.WEB_PORT || 3000);
  const host = process.env.WEB_HOST || '127.0.0.1';
  const apiBaseUrl = process.env.API_BASE_URL || 'http://127.0.0.1:3001';
  const instance = await startWebServer({ port, host, apiBaseUrl });
  console.log(
    JSON.stringify({
      level: 'info',
      message: 'Web server started',
      host,
      port,
      api_base_url: apiBaseUrl,
      base_url: instance.baseUrl,
    }),
  );
}

