const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const root = __dirname;
const libreTranslateUrl = (process.env.LIBRETRANSLATE_URL || "https://libretranslate.com").replace(/\/$/, "");
const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
};
const fallbackLanguages = [
  ["af","Afrikaans"],["am","Amharic"],["ar","Arabic"],["az","Azerbaijani"],["be","Belarusian"],["bg","Bulgarian"],["bn","Bengali"],["bs","Bosnian"],["ca","Catalan"],["ceb","Cebuano"],["cs","Czech"],["cy","Welsh"],["da","Danish"],["de","German"],["el","Greek"],["en","English"],["eo","Esperanto"],["es","Spanish"],["et","Estonian"],["eu","Basque"],["fa","Persian"],["fi","Finnish"],["fil","Filipino"],["fr","French"],["ga","Irish"],["gd","Scottish Gaelic"],["gl","Galician"],["gu","Gujarati"],["ha","Hausa"],["he","Hebrew"],["hi","Hindi"],["hr","Croatian"],["ht","Haitian Creole"],["hu","Hungarian"],["hy","Armenian"],["id","Indonesian"],["ig","Igbo"],["is","Icelandic"],["it","Italian"],["ja","Japanese"],["jv","Javanese"],["ka","Georgian"],["kk","Kazakh"],["km","Khmer"],["kn","Kannada"],["ko","Korean"],["ku","Kurdish"],["ky","Kyrgyz"],["la","Latin"],["lb","Luxembourgish"],["lo","Lao"],["lt","Lithuanian"],["lv","Latvian"],["mg","Malagasy"],["mi","Maori"],["mk","Macedonian"],["ml","Malayalam"],["mn","Mongolian"],["mr","Marathi"],["ms","Malay"],["mt","Maltese"],["my","Myanmar"],["ne","Nepali"],["nl","Dutch"],["no","Norwegian"],["ny","Chichewa"],["pa","Punjabi"],["pl","Polish"],["ps","Pashto"],["pt","Portuguese"],["ro","Romanian"],["ru","Russian"],["rw","Kinyarwanda"],["si","Sinhala"],["sk","Slovak"],["sl","Slovenian"],["sm","Samoan"],["sn","Shona"],["so","Somali"],["sq","Albanian"],["sr","Serbian"],["st","Sesotho"],["su","Sundanese"],["sv","Swedish"],["sw","Swahili"],["ta","Tamil"],["te","Telugu"],["tg","Tajik"],["th","Thai"],["tk","Turkmen"],["tl","Tagalog"],["tr","Turkish"],["tt","Tatar"],["ug","Uyghur"],["uk","Ukrainian"],["ur","Urdu"],["uz","Uzbek"],["vi","Vietnamese"],["xh","Xhosa"],["yi","Yiddish"],["yo","Yoruba"],["zh","Chinese"],["zu","Zulu"]
].map(([code, name]) => ({ code, name }));

async function handleApi(request, response, url) {
  if (url.pathname === "/api/languages") {
    try {
      const upstream = await fetch(`${libreTranslateUrl}/languages`);
      if (upstream.ok) {
        response.writeHead(200, { "Content-Type": "application/json" });
        response.end(await upstream.text());
        return true;
      }
    } catch {}
    response.writeHead(200, { "Content-Type": "application/json" });
    response.end(JSON.stringify(fallbackLanguages));
    return true;
  }
  if (url.pathname === "/api/translate" && request.method === "POST") {
    let raw = "";
    for await (const chunk of request) raw += chunk;
    if (raw.length > 20000) {
      response.writeHead(413, { "Content-Type": "application/json" });
      response.end(JSON.stringify({ error: "Text is too long" }));
      return true;
    }
    let payload;
    try {
      payload = JSON.parse(raw);
    } catch {
      response.writeHead(400, { "Content-Type": "application/json" });
      response.end(JSON.stringify({ error: "Invalid JSON request body" }));
      return true;
    }
    if (typeof payload.q !== "string" || !payload.q.trim() || payload.q.length > 2000) {
      response.writeHead(400, { "Content-Type": "application/json" });
      response.end(JSON.stringify({ error: "Provide text up to 2,000 characters" }));
      return true;
    }
    if (
      (payload.source !== undefined && typeof payload.source !== "string") ||
      (payload.target !== undefined && typeof payload.target !== "string")
    ) {
      response.writeHead(400, { "Content-Type": "application/json" });
      response.end(JSON.stringify({ error: "Language codes must be strings" }));
      return true;
    }
    try {
      const upstream = await fetch(`${libreTranslateUrl}/translate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          q: payload.q,
          source: payload.source || "auto",
          target: payload.target || "en",
          format: "text",
          ...(process.env.LIBRETRANSLATE_API_KEY ? { api_key: process.env.LIBRETRANSLATE_API_KEY } : {}),
        }),
      });
      if (upstream.ok) {
        response.writeHead(upstream.status, { "Content-Type": "application/json" });
        response.end(await upstream.text());
        return true;
      }
    } catch {}
    if (payload.source !== "auto") {
      try {
        const fallbackUrl = new URL("https://api.mymemory.translated.net/get");
        fallbackUrl.searchParams.set("q", payload.q);
        fallbackUrl.searchParams.set("langpair", `${payload.source || "en"}|${payload.target || "en"}`);
        const fallback = await fetch(fallbackUrl);
        if (fallback.ok) {
          const data = await fallback.json();
          response.writeHead(200, { "Content-Type": "application/json" });
          response.end(JSON.stringify({ translatedText: data.responseData?.translatedText || "" }));
          return true;
        }
      } catch {}
    }
    response.writeHead(502, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ error: "Translation service unavailable" }));
    return true;
  }
  return false;
}

http.createServer(async (request, response) => {
  let url;
  try {
    url = new URL(request.url, "http://localhost");
  } catch {
    response.writeHead(400);
    response.end("Bad request");
    return;
  }
  if (await handleApi(request, response, url)) return;
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { Allow: "GET, HEAD" });
    response.end("Method not allowed");
    return;
  }
  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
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
  fs.stat(requestedPath, (error, stats) => {
    const target = !error && stats.isDirectory() ? path.join(requestedPath, "index.html") : requestedPath;
    fs.readFile(target, (readError, content) => {
      if (readError) {
        response.writeHead(readError.code === "ENOENT" ? 404 : 500);
        response.end(readError.code === "ENOENT" ? "Not found" : "Unable to read file");
        return;
      }
      response.writeHead(200, { "Content-Type": contentTypes[path.extname(target)] || "application/octet-stream" });
      response.end(request.method === "HEAD" ? undefined : content);
    });
  });
}).listen(Number(process.env.PORT) || 3000, "0.0.0.0");
