const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const crypto = require("node:crypto");

const root = path.resolve(process.env.APP_ROOT || __dirname);
const libreTranslateUrl = (process.env.LIBRETRANSLATE_URL || "https://libretranslate.com").replace(/\/$/, "");
const accountDataFile = path.resolve(
  process.env.ACCOUNT_DATA_FILE || path.join(os.homedir(), ".galactic-translator", "accounts.json"),
);
if (accountDataFile === root || accountDataFile.startsWith(`${root}${path.sep}`)) {
  throw new Error("ACCOUNT_DATA_FILE must be outside the publicly served app directory");
}
const sessionLifetimeMs = 7 * 24 * 60 * 60 * 1000;
const sessions = new Map();
const authAttempts = new Map();
const friendCodeAlphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
let accountStore = { users: [] };
try {
  accountStore = JSON.parse(fs.readFileSync(accountDataFile, "utf8"));
  if (!accountStore || !Array.isArray(accountStore.users)) throw new Error("Invalid account data format");
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
};
const fallbackLanguages = [
  ["af","Afrikaans"],["am","Amharic"],["ar","Arabic"],["az","Azerbaijani"],["be","Belarusian"],["bg","Bulgarian"],["bn","Bengali"],["bs","Bosnian"],["ca","Catalan"],["ceb","Cebuano"],["cs","Czech"],["cy","Welsh"],["da","Danish"],["de","German"],["el","Greek"],["en","English"],["eo","Esperanto"],["es","Spanish"],["et","Estonian"],["eu","Basque"],["fa","Persian"],["fi","Finnish"],["fil","Filipino"],["fr","French"],["ga","Irish"],["gd","Scottish Gaelic"],["gl","Galician"],["gu","Gujarati"],["ha","Hausa"],["he","Hebrew"],["hi","Hindi"],["hr","Croatian"],["ht","Haitian Creole"],["hu","Hungarian"],["hy","Armenian"],["id","Indonesian"],["ig","Igbo"],["is","Icelandic"],["it","Italian"],["ja","Japanese"],["jv","Javanese"],["ka","Georgian"],["kk","Kazakh"],["km","Khmer"],["kn","Kannada"],["ko","Korean"],["ku","Kurdish"],["ky","Kyrgyz"],["la","Latin"],["lb","Luxembourgish"],["lo","Lao"],["lt","Lithuanian"],["lv","Latvian"],["mg","Malagasy"],["mi","Maori"],["mk","Macedonian"],["ml","Malayalam"],["mn","Mongolian"],["mr","Marathi"],["ms","Malay"],["mt","Maltese"],["my","Myanmar"],["ne","Nepali"],["nl","Dutch"],["no","Norwegian"],["ny","Chichewa"],["pa","Punjabi"],["pl","Polish"],["ps","Pashto"],["pt","Portuguese"],["ro","Romanian"],["ru","Russian"],["rw","Kinyarwanda"],["si","Sinhala"],["sk","Slovak"],["sl","Slovenian"],["sm","Samoan"],["sn","Shona"],["so","Somali"],["sq","Albanian"],["sr","Serbian"],["st","Sesotho"],["su","Sundanese"],["sv","Swedish"],["sw","Swahili"],["ta","Tamil"],["te","Telugu"],["tg","Tajik"],["th","Thai"],["tk","Turkmen"],["tl","Tagalog"],["tr","Turkish"],["tt","Tatar"],["ug","Uyghur"],["uk","Ukrainian"],["ur","Urdu"],["uz","Uzbek"],["vi","Vietnamese"],["xh","Xhosa"],["yi","Yiddish"],["yo","Yoruba"],["zh","Chinese"],["zu","Zulu"]
].map(([code, name]) => ({ code, name }));

function sendJson(response, status, value, headers = {}) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    ...headers,
  });
  response.end(JSON.stringify(value));
}

async function readJsonBody(request, limit = 12000) {
  let raw = "";
  for await (const chunk of request) {
    raw += chunk;
    if (raw.length > limit) throw Object.assign(new Error("Request body is too large"), { status: 413 });
  }
  try {
    return JSON.parse(raw);
  } catch {
    throw Object.assign(new Error("Invalid JSON request body"), { status: 400 });
  }
}

function persistAccounts() {
  const directory = path.dirname(accountDataFile);
  fs.mkdirSync(directory, { recursive: true, mode: 0o700 });
  const temporaryFile = `${accountDataFile}.${process.pid}.tmp`;
  fs.writeFileSync(temporaryFile, JSON.stringify(accountStore), { mode: 0o600 });
  fs.renameSync(temporaryFile, accountDataFile);
}

function createFriendCode() {
  let code;
  do {
    const bytes = crypto.randomBytes(6);
    code = `GAL-${Array.from(bytes, (byte) => friendCodeAlphabet[byte % friendCodeAlphabet.length]).join("")}`;
  } while (accountStore.users.some((user) => user.code === code));
  return code;
}

function publicUser(user) {
  return { id: user.id, name: user.name, code: user.code };
}

function getSessionUser(request) {
  const token = (request.headers.cookie || "")
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith("galactic_session="))
    ?.slice("galactic_session=".length);
  const session = token && sessions.get(token);
  if (!session) return null;
  if (session.expiresAt <= Date.now()) {
    sessions.delete(token);
    return null;
  }
  return accountStore.users.find((user) => user.id === session.userId) || null;
}

function authRateLimited(request) {
  const now = Date.now();
  const forwardedAddress = process.env.TRUST_PROXY === "true"
    ? request.headers["x-forwarded-for"]?.split(",")[0].trim()
    : null;
  const address = forwardedAddress || request.socket.remoteAddress || "unknown";
  let attempts = authAttempts.get(address);
  if (!attempts || now - attempts.startedAt >= 60_000) {
    attempts = { startedAt: now, count: 0 };
    authAttempts.set(address, attempts);
  }
  if (attempts.count >= 10) return true;
  attempts.count += 1;
  if (authAttempts.size > 1000) {
    for (const [key, record] of authAttempts) {
      if (now - record.startedAt >= 60_000) authAttempts.delete(key);
    }
  }
  return false;
}

function startSession(response, user) {
  const token = crypto.randomBytes(32).toString("hex");
  sessions.set(token, { userId: user.id, expiresAt: Date.now() + sessionLifetimeMs });
  const secure = process.env.COOKIE_SECURE === "true" ? "; Secure" : "";
  response.setHeader(
    "Set-Cookie",
    `galactic_session=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${sessionLifetimeMs / 1000}${secure}`,
  );
}

function findFriend(user, friendId) {
  return accountStore.users.find((candidate) => candidate.id === friendId && user.friends.includes(candidate.id));
}

async function handleApi(request, response, url) {
  if (request.method === "POST" && (url.pathname === "/api/register" || url.pathname === "/api/login")) {
    if (authRateLimited(request)) {
      sendJson(response, 429, { error: "Too many sign-in attempts. Try again in one minute." }, { "Retry-After": "60" });
      return true;
    }
    let payload;
    try {
      payload = await readJsonBody(request);
    } catch (error) {
      sendJson(response, error.status || 400, { error: error.message });
      return true;
    }
    if (typeof payload.name !== "string" || payload.name.trim().length < 1 || payload.name.trim().length > 24) {
      sendJson(response, 400, { error: "Display name must be 1–24 characters" });
      return true;
    }
    if (typeof payload.password !== "string" || payload.password.length < 8 || payload.password.length > 128) {
      sendJson(response, 400, { error: "Password must be 8–128 characters" });
      return true;
    }
    const name = payload.name.trim();
    const normalizedName = name.toLocaleLowerCase("en");
    let user;
    if (url.pathname === "/api/register") {
      if (accountStore.users.some((candidate) => candidate.name.toLocaleLowerCase("en") === normalizedName)) {
        sendJson(response, 409, { error: "That display name is already in use" });
        return true;
      }
      const salt = crypto.randomBytes(16);
      user = {
        id: crypto.randomUUID(),
        name,
        code: createFriendCode(),
        salt: salt.toString("hex"),
        passwordHash: crypto.scryptSync(payload.password, salt, 64).toString("hex"),
        friends: [],
        messages: {},
      };
      accountStore.users.push(user);
      try {
        persistAccounts();
      } catch {
        accountStore.users.pop();
        sendJson(response, 500, { error: "Could not save the account on this server" });
        return true;
      }
    } else {
      user = accountStore.users.find((candidate) => candidate.name.toLocaleLowerCase("en") === normalizedName);
      if (!user || typeof user.salt !== "string" || typeof user.passwordHash !== "string") {
        sendJson(response, 401, { error: "Display name or password is incorrect" });
        return true;
      }
      const suppliedHash = crypto.scryptSync(payload.password, Buffer.from(user.salt, "hex"), 64);
      const storedHash = Buffer.from(user.passwordHash, "hex");
      if (suppliedHash.length !== storedHash.length || !crypto.timingSafeEqual(suppliedHash, storedHash)) {
        sendJson(response, 401, { error: "Display name or password is incorrect" });
        return true;
      }
    }
    startSession(response, user);
    sendJson(response, url.pathname === "/api/register" ? 201 : 200, { user: publicUser(user) });
    return true;
  }

  if (url.pathname === "/api/logout" && request.method === "POST") {
    const token = (request.headers.cookie || "")
      .split(";")
      .map((part) => part.trim())
      .find((part) => part.startsWith("galactic_session="))
      ?.slice("galactic_session=".length);
    if (token) sessions.delete(token);
    const secure = process.env.COOKIE_SECURE === "true" ? "; Secure" : "";
    sendJson(response, 200, { ok: true }, { "Set-Cookie": `galactic_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}` });
    return true;
  }

  if (url.pathname === "/api/session" || url.pathname === "/api/friends" || url.pathname === "/api/messages") {
    const user = getSessionUser(request);
    if (!user) {
      if (url.pathname === "/api/session" && request.method === "GET") {
        sendJson(response, 200, { user: null });
        return true;
      }
      sendJson(response, 401, { error: "Sign in to use online accounts" });
      return true;
    }
    if (url.pathname === "/api/session" && request.method === "GET") {
      sendJson(response, 200, { user: publicUser(user) });
      return true;
    }
    if (url.pathname === "/api/friends" && request.method === "GET") {
      const friends = user.friends.map((id) => accountStore.users.find((candidate) => candidate.id === id)).filter(Boolean);
      sendJson(response, 200, { friends: friends.map(publicUser) });
      return true;
    }
    if (url.pathname === "/api/friends" && request.method === "POST") {
      let payload;
      try {
        payload = await readJsonBody(request);
      } catch (error) {
        sendJson(response, error.status || 400, { error: error.message });
        return true;
      }
      if (typeof payload.code !== "string" || payload.code.length > 12) {
        sendJson(response, 400, { error: "Provide a valid friend code" });
        return true;
      }
      const friend = accountStore.users.find((candidate) => candidate.code === payload.code.trim().toUpperCase());
      if (!friend) {
        sendJson(response, 404, { error: "No account has that friend code" });
        return true;
      }
      if (friend.id === user.id) {
        sendJson(response, 400, { error: "You cannot add your own friend code" });
        return true;
      }
      const userHadFriend = user.friends.includes(friend.id);
      if (!userHadFriend) user.friends.push(friend.id);
      const friendHadUser = friend.friends.includes(user.id);
      if (!friendHadUser) friend.friends.push(user.id);
      try {
        persistAccounts();
      } catch {
        if (!userHadFriend) user.friends = user.friends.filter((id) => id !== friend.id);
        if (!friendHadUser) friend.friends = friend.friends.filter((id) => id !== user.id);
        sendJson(response, 500, { error: "Could not save this friend link" });
        return true;
      }
      sendJson(response, 200, { friend: publicUser(friend) });
      return true;
    }
    if (url.pathname === "/api/messages" && request.method === "GET") {
      const friend = findFriend(user, url.searchParams.get("friendId"));
      if (!friend) {
        sendJson(response, 404, { error: "Friend not found" });
        return true;
      }
      const messages = Array.isArray(user.messages[friend.id]) ? user.messages[friend.id] : [];
      sendJson(response, 200, { messages: messages.slice(-100) });
      return true;
    }
    if (url.pathname === "/api/messages" && request.method === "POST") {
      let payload;
      try {
        payload = await readJsonBody(request);
      } catch (error) {
        sendJson(response, error.status || 400, { error: error.message });
        return true;
      }
      const friend = findFriend(user, payload.friendId);
      const text = typeof payload.text === "string" ? payload.text.trim() : "";
      if (!friend || !text || text.length > 500) {
        sendJson(response, 400, { error: "Choose a friend and provide a message up to 500 characters" });
        return true;
      }
      const message = { from: user.id, text, at: Date.now() };
      const previousUserMessages = Array.isArray(user.messages[friend.id]) ? user.messages[friend.id].slice() : null;
      const previousFriendMessages = Array.isArray(friend.messages[user.id]) ? friend.messages[user.id].slice() : null;
      user.messages[friend.id] = previousUserMessages ? previousUserMessages.slice() : [];
      friend.messages[user.id] = previousFriendMessages ? previousFriendMessages.slice() : [];
      user.messages[friend.id].push(message);
      friend.messages[user.id].push(message);
      user.messages[friend.id] = user.messages[friend.id].slice(-500);
      friend.messages[user.id] = friend.messages[user.id].slice(-500);
      try {
        persistAccounts();
      } catch {
        if (previousUserMessages) user.messages[friend.id] = previousUserMessages;
        else delete user.messages[friend.id];
        if (previousFriendMessages) friend.messages[user.id] = previousFriendMessages;
        else delete friend.messages[user.id];
        sendJson(response, 500, { error: "Could not save this message" });
        return true;
      }
      sendJson(response, 201, { message });
      return true;
    }
    sendJson(response, 405, { error: "Method not allowed" }, { Allow: "GET, POST" });
    return true;
  }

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
    let payload;
    try {
      payload = await readJsonBody(request, 20000);
    } catch (error) {
      sendJson(response, error.status || 400, { error: error.message });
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
