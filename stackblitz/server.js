const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname);
const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
};

http
  .createServer((request, response) => {
    if (request.method !== "GET" && request.method !== "HEAD") {
      response.writeHead(405, { Allow: "GET, HEAD" });
      response.end("Method not allowed");
      return;
    }

    let pathname;
    try {
      pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
    } catch {
      response.writeHead(400);
      response.end("Bad request");
      return;
    }

    const requestedPath = path.resolve(root, `.${pathname}`);
    if (requestedPath !== root && !requestedPath.startsWith(`${root}${path.sep}`)) {
      response.writeHead(403);
      response.end("Forbidden");
      return;
    }

    const filePath = path.join(requestedPath, "index.html");
    fs.stat(requestedPath, (error, stats) => {
      const target = !error && stats.isDirectory() ? filePath : requestedPath;
      fs.readFile(target, (readError, content) => {
        if (readError) {
          response.writeHead(readError.code === "ENOENT" ? 404 : 500);
          response.end(readError.code === "ENOENT" ? "Not found" : "Unable to read file");
          return;
        }

        response.writeHead(200, {
          "Content-Type": contentTypes[path.extname(target)] || "application/octet-stream",
          "X-Content-Type-Options": "nosniff",
        });
        response.end(request.method === "HEAD" ? undefined : content);
      });
    });
  })
  .listen(Number(process.env.PORT) || 3000, "0.0.0.0");
