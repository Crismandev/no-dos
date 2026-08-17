/**
 * Microservicio del Mapa Mental 3D — Nodos
 * ----------------------------------------
 * Servicio independiente (sin dependencias) que:
 *   - POST /graph      → recibe el grafo desde la app principal y lo persiste
 *                        en data/graph.json (el .json "se genera" desde el árbol)
 *   - GET  /graph.json → sirve el grafo actual (lo consume la pestaña del mapa)
 *   - GET  /           → página del mapa 3D (estáticos desde /public)
 *
 * Uso:  npm run map   (o  MAP_PORT=4174 node services/map-service/server.mjs)
 */
import { createServer } from 'node:http';
import { statSync } from 'node:fs';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSync } from 'esbuild';

/**
 * Empaqueta public/app.js (three + 3d-force-graph y sus dependencias) en un
 * único bundle.js para el navegador. Se re-empaqueta solo si app.js cambió.
 */
function bundleAppIfNeeded() {
  const src = fileURLToPath(new URL('./public/app.js', import.meta.url));
  const out = fileURLToPath(new URL('./public/bundle.js', import.meta.url));
  try {
    if (statSync(out).mtimeMs >= statSync(src).mtimeMs) return;
  } catch {
    // aún no existe bundle.js: lo generamos
  }
  buildSync({
    entryPoints: [src],
    bundle: true,
    format: 'esm',
    minify: true,
    outfile: out,
    logLevel: 'warning'
  });
  console.log('[mapa] bundle.js regenerado');
}

// Nota: se usa MAP_PORT (no PORT) para no chocar con un PORT exportado por el entorno.
const PORT = Number(process.env.MAP_PORT || 4174);
const PUBLIC_DIR = fileURLToPath(new URL('./public', import.meta.url));
const DATA_DIR = fileURLToPath(new URL('./data', import.meta.url));
const GRAPH_FILE = join(DATA_DIR, 'graph.json');

/** Copia en memoria del grafo (fuente de verdad en runtime) */
let graphData = null;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2'
};

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type'
};

async function loadFromDisk() {
  try {
    graphData = JSON.parse(await readFile(GRAPH_FILE, 'utf8'));
  } catch {
    graphData = null; // primera ejecución: aún no hay datos
  }
}

function send(res, status, body, extra = {}) {
  const payload = typeof body === 'string' ? body : JSON.stringify(body);
  res.writeHead(status, { 'Content-Type': MIME['.json'], ...CORS, ...extra });
  res.end(payload);
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

  // Preflight CORS (la app principal hace POST con Content-Type: application/json)
  if (req.method === 'OPTIONS') {
    res.writeHead(204, CORS);
    res.end();
    return;
  }

  // ---- Recibir el grafo desde la app principal ----
  if (req.method === 'POST' && url.pathname === '/graph') {
    let body = '';
    try {
      for await (const chunk of req) body += chunk;
    } catch {
      send(res, 400, { error: 'No se pudo leer el cuerpo de la petición' });
      return;
    }

    let parsed;
    try {
      parsed = JSON.parse(body);
    } catch {
      send(res, 400, { error: 'JSON inválido' });
      return;
    }

    if (!parsed || !Array.isArray(parsed.nodes) || !Array.isArray(parsed.links)) {
      send(res, 400, { error: 'Formato esperado: { nodes: [], links: [] }' });
      return;
    }

    graphData = parsed;
    try {
      await mkdir(DATA_DIR, { recursive: true });
      await writeFile(GRAPH_FILE, JSON.stringify(parsed, null, 2), 'utf8');
    } catch (err) {
      // El archivo es auxiliar; si no se puede escribir, seguimos sirviendo desde memoria.
      console.error('[mapa] no se pudo escribir data/graph.json:', err.message);
    }
    send(res, 200, { ok: true, nodes: parsed.nodes.length, links: parsed.links.length });
    return;
  }

  // ---- Servir el grafo (lo consume la pestaña del mapa) ----
  if (url.pathname === '/graph.json') {
    if (!graphData) {
      send(res, 404, { error: 'Aún no hay datos. Abre la app principal (npm run dev) para generar el mapa.' });
      return;
    }
    res.writeHead(200, { 'Content-Type': MIME['.json'], 'Cache-Control': 'no-store', ...CORS });
    res.end(JSON.stringify(graphData));
    return;
  }

  // ---- Estáticos (index.html, app.js, …) ----
  let pathname = decodeURIComponent(url.pathname);
  if (pathname === '/') pathname = '/index.html';

  const filePath = normalize(join(PUBLIC_DIR, pathname));
  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    res.end();
    return;
  }

  try {
    const data = await readFile(filePath);
    res.writeHead(200, { 'Content-Type': MIME[extname(filePath)] || 'application/octet-stream', ...CORS });
    res.end(data);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', ...CORS });
    res.end('No encontrado');
  }
});

await loadFromDisk();
bundleAppIfNeeded();

server.listen(PORT, () => {
  console.log(`🌐 Microservicio del Mapa Mental 3D → http://localhost:${PORT}`);
  console.log(`   POST /graph  ·  GET /graph.json  ·  GET /`);
});
