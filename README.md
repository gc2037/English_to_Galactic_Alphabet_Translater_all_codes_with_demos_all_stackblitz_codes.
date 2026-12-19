# Galactic Translator

A responsive English ⇄ Galactic alphabet converter inspired by the Minecraft enchanting-table alphabet, with an optional real-world translation mode.

## Run the main demo

Run `npm start` and open `http://localhost:3000`. The Node server is dependency-free and serves both the app and the translation API proxy. A static file server is also fine for the cipher modes, but real language translation requires this server.

## Platform-ready code

- **StackBlitz:** Import [`stackblitz/`](stackblitz/README.md) as a Node.js project. It includes all app files, a zero-dependency `npm start` server, and three demos in `demos.html`.
- **Mimo:** Use the separate [`mimo/`](mimo/README.md) HTML, CSS, and JavaScript files in their matching editor panes. Run `npm start` from that folder and open `code.html` for individual **Copy** buttons and **Copy all code**.

The translator includes live two-way conversion, copy/clear controls, example messages, and the complete A–Z key. Latin text with accents and full-width characters is normalized before Galactic conversion, while other Unicode characters are preserved rather than deleted. The Galactic alphabet is a playful substitution cipher, not encryption. Galactic conversion runs locally; World languages mode sends text to the configured translation provider.

## Media, assistant, accounts, and messaging

The main app and Mimo combination include local text recognition for images and sampled video frames when the browser exposes `TextDetector`; browser support is limited, and the selected media is not uploaded for OCR. The built-in guide provides offline help but is not connected to an AI model.

Online account registration, login, friend-code lookup, and messaging use the Node server. Accounts require a unique display name and an 8–128 character password; password hashes are stored server-side. Sign in on each device using the same server URL to sync friends and messages. The server stores its account data at `~/.galactic-translator/accounts.json` by default; set `ACCOUNT_DATA_FILE` to use a persistent disk location when deploying. Set `COOKIE_SECURE=true` when serving behind HTTPS. If a trusted reverse proxy sits in front of the server and overwrites `X-Forwarded-For`, set `TRUST_PROXY=true` so sign-in rate limits use client addresses. Sessions are held in memory, so users need to sign in again after a server restart. The local demo option stores profiles only in the current browser and cannot message across devices.

Developer mode is a client-side demo feature (`6712`), not a security boundary. It raises the local input limit and displays Unicode code-point diagnostics. Do not use it to protect privileged functionality.

## Real-world language translation

The **World languages** mode uses LibreTranslate for actual translation instead of a substitution cipher. Run `npm start`, choose source and target languages, and the app loads the provider's language list when available. A common-language list is shown if that endpoint is unavailable; the configured translator may support fewer languages. Set `LIBRETRANSLATE_URL` to use another LibreTranslate-compatible instance, and set `LIBRETRANSLATE_API_KEY` when that instance requires an API key. For explicitly selected source languages, MyMemory is tried as a fallback; automatic source detection requires a working LibreTranslate-compatible service.
