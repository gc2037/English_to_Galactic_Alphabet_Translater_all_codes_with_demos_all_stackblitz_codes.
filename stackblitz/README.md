# StackBlitz project

This folder is a complete, dependency-free StackBlitz starter. It includes the translator source (`index.html`, `styles.css`, and `app.js`), a small Node static server, and three runnable translation examples in `demos.html`.

## Open in StackBlitz

Import this folder into a new StackBlitz **Node.js** project. The project has no npm dependencies; `npm start` serves the files on port `3000`. Open the detected port to use the translator. Open `/demos.html` for the greeting, punctuation, and number examples.

The root `index.html` has the full alphabet reference, live two-way translation, image/video text recognition where the browser supports `TextDetector`, an offline help guide, developer diagnostics, and local or online accounts.

The **World languages** mode calls the server-side LibreTranslate-compatible proxy. Configure `LIBRETRANSLATE_URL` and, when needed, `LIBRETRANSLATE_API_KEY` before starting the server. Translation text is sent to the configured provider; only provider-enabled languages can be translated.

Online accounts, friend codes, and messages use the shared Node server. Accounts are stored in `~/.galactic-translator/accounts.json` by default; set `ACCOUNT_DATA_FILE` to a persistent path outside the served directory when deploying. Set `COOKIE_SECURE=true` behind HTTPS. Sessions are held in memory, so users sign in again after a server restart. Local demo profiles are browser-only. The guide is not connected to an AI model, and developer mode (`6712`) is a convenience feature, not security. OCR depends on native browser support; media is not uploaded for OCR.
