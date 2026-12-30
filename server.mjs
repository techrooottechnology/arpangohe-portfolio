import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(fileURLToPath(new URL(".", import.meta.url)));
const PORT = Number(process.env.PORT ?? 3000);
const HOST = process.env.HOST ?? "0.0.0.0";

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".ico": "image/x-icon",
  ".gif": "image/gif",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".pdf": "application/pdf",
};

function send(response, status, body, headers = {}) {
  response.writeHead(status, headers);
  response.end(body);
}

async function resolveFile(requestPath) {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(requestPath, "http://localhost").pathname);
  } catch {
    return null;
  }

  let relative = normalize(pathname).replace(/^(\.\.[/\\])+/, "").replace(/^[/\\]+/, "");
  let target = resolve(join(ROOT, relative));
  if (target !== ROOT && !target.startsWith(ROOT + sep)) {
    return null;
  }

  try {
    const info = await stat(target);
    if (info.isDirectory()) {
      target = join(target, "index.html");
      await stat(target);
    }
    return target;
  } catch {
    return null;
  }
}

const server = createServer(async (request, response) => {
  if (request.method !== "GET" && request.method !== "HEAD") {
    send(response, 405, "Method Not Allowed", { Allow: "GET, HEAD" });
    return;
  }

  const file = await resolveFile(request.url ?? "/");
  if (!file) {
    send(response, 404, "Not Found", { "Content-Type": "text/plain; charset=utf-8" });
    return;
  }

  try {
    const body = await readFile(file);
    const type = MIME_TYPES[extname(file).toLowerCase()] ?? "application/octet-stream";
    send(response, 200, request.method === "HEAD" ? undefined : body, {
      "Content-Type": type,
      "Content-Length": body.byteLength,
      "Cache-Control": "no-cache",
    });
  } catch {
    send(response, 500, "Internal Server Error", { "Content-Type": "text/plain; charset=utf-8" });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`[v0] Static server listening on http://${HOST}:${PORT}`);
});
