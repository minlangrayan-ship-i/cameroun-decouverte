/* Serveur de développement uniquement, avec les modules standard de Node.js.
   GitHub Pages sert directement les fichiers : ce serveur n'est pas déployé. */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const port = Number(process.env.PORT || 4189);
const mime = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
};
http
  .createServer((request, response) => {
    try {
      const url = new URL(request.url, "http://localhost");
      const pathname = decodeURIComponent(url.pathname);
      const file = path.resolve(
        root,
        "." + pathname + (pathname.endsWith("/") ? "index.html" : ""),
      );
      // Interdire une sortie du projet ou un accès à des dossiers de travail privés.
      const relative = path.relative(root, file);
      if (
        relative.startsWith("..") ||
        relative.split(path.sep).some((part) => part.startsWith("."))
      ) {
        response.writeHead(403);
        response.end("Accès interdit");
        return;
      }
      const body = fs.readFileSync(file);
      response.writeHead(200, {
        "Content-Type": mime[path.extname(file)] || "application/octet-stream",
        "Content-Length": body.length,
        "Cache-Control": "no-cache",
        "X-Content-Type-Options": "nosniff",
      });
      response.end(request.method === "HEAD" ? undefined : body);
    } catch {
      response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      response.end("Page non trouvée");
    }
  })
  .listen(port, "127.0.0.1", () =>
    console.log(`Cameroun Découverte : http://127.0.0.1:${port}`),
  );
