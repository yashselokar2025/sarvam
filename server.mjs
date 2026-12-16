import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Load .env if present
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq > 0) {
      const k = trimmed.slice(0, eq).trim();
      const v = trimmed.slice(eq + 1).trim();
      if (!process.env[k]) process.env[k] = v;
    }
  }
}

const PORT = Number(process.env.PORT || 8080);
const DEFAULT_KEY = process.env.SARVAM_API_KEY || '';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webm': 'video/webm',
};

function readRawBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

function getApiKey(req) {
  return req.headers['x-sarvam-key'] || DEFAULT_KEY;
}

const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  // Health / config status (never exposes the raw key)
  if (req.method === 'GET' && urlPath === '/api/health') {
    return sendJson(res, 200, {
      ok: true,
      hasServerKey: Boolean(DEFAULT_KEY),
    });
  }

  // Proxy: Sarvam Speech-to-Text (multipart/form-data passthrough)
  if (req.method === 'POST' && urlPath === '/api/stt') {
    const apiKey = getApiKey(req);
    if (!apiKey) return sendJson(res, 400, { error: 'Missing Sarvam API key.' });

    try {
      const body = await readRawBody(req);
      const upstream = await fetch('https://api.sarvam.ai/speech-to-text', {
        method: 'POST',
        headers: {
          'api-subscription-key': apiKey,
          'content-type': req.headers['content-type'] || 'multipart/form-data',
        },
        body,
      });
      const text = await upstream.text();
      res.writeHead(upstream.status, {
        'Content-Type': upstream.headers.get('content-type') || 'application/json',
      });
      return res.end(text);
    } catch (err) {
      return sendJson(res, 502, { error: `STT proxy error: ${err.message}` });
    }
  }

  // Proxy: Sarvam Text-to-Speech
  if (req.method === 'POST' && urlPath === '/api/tts') {
    const apiKey = getApiKey(req);
    if (!apiKey) return sendJson(res, 400, { error: 'Missing Sarvam API key.' });

    try {
      const raw = await readRawBody(req);
      const upstream = await fetch('https://api.sarvam.ai/text-to-speech', {
        method: 'POST',
        headers: {
          'api-subscription-key': apiKey,
          'Content-Type': 'application/json',
        },
        body: raw,
      });
      const text = await upstream.text();
      res.writeHead(upstream.status, {
        'Content-Type': upstream.headers.get('content-type') || 'application/json',
      });
      return res.end(text);
    } catch (err) {
      return sendJson(res, 502, { error: `TTS proxy error: ${err.message}` });
    }
  }

  // Proxy: Sarvam Chat Completions (for in-character voice replies)
  if (req.method === 'POST' && urlPath === '/api/chat') {
    const apiKey = getApiKey(req);
    if (!apiKey) return sendJson(res, 400, { error: 'Missing Sarvam API key.' });

    try {
      const raw = await readRawBody(req);
      const upstream = await fetch('https://api.sarvam.ai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'api-subscription-key': apiKey,
          'Content-Type': 'application/json',
        },
        body: raw,
      });
      const text = await upstream.text();
      res.writeHead(upstream.status, {
        'Content-Type': upstream.headers.get('content-type') || 'application/json',
      });
      return res.end(text);
    } catch (err) {
      return sendJson(res, 502, { error: `Chat proxy error: ${err.message}` });
    }
  }

  // Static file server
  const safePath = urlPath === '/' ? '/index.html' : urlPath;
  const fullPath = path.normalize(path.join(__dirname, safePath));
  if (!fullPath.startsWith(__dirname) || safePath.includes('.env')) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  fs.readFile(fullPath, (err, data) => {
    if (err) {
      res.writeHead(404);
      return res.end('Not Found');
    }
    const ext = path.extname(fullPath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    res.end(data);
  });
});

server.listen(PORT, () => {
  console.log(`Chess Studio + Sarvam Speech Server running at http://localhost:${PORT}`);
});
