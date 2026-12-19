# Mimo: English ⇄ Galactic Translator

This version is deliberately split into the three files used by Mimo's HTML, CSS, and JavaScript editor panes. Copy each file into its matching pane:

1. Open `index.html` in the HTML pane.
2. Open `styles.css` in the CSS pane.
3. Open `app.js` in the JavaScript pane.
4. Run the preview and try the example phrases, conversion modes, media text recognition, and copy button.

`code.html` is a detailed code handoff page. It loads the three files, provides a **Copy** button for each pane, and a **Copy all code** button that combines all three with clear file separators. Serve this folder over HTTP before opening the code page so the browser can read the files. For example, run `npm start` from this folder; it uses only Node.js built-ins and serves on port `3000`.

## Combinations file

`Combinations.html` is the single-file build: the page markup, stylesheet, and application JavaScript are combined into one runnable HTML document. Rebuild it after changing any of the three source files with `npm run build:combination`. The code handoff page includes **Open file** and **Copy combination** controls for this build.

## Accounts and shared messages

The app supports online account registration and login, friend codes, and cross-device messages through its Node server. Run `npm start` from this folder, then sign in on each device using the same publicly reachable HTTPS deployment. Accounts are stored in `~/.galactic-translator/accounts.json` by default; configure `ACCOUNT_DATA_FILE` for persistent deployment storage and set `COOKIE_SECURE=true` behind HTTPS. If a trusted reverse proxy overwrites `X-Forwarded-For`, set `TRUST_PROXY=true` for per-client sign-in limits. Server sessions are memory-only and users must log in again after a restart. Local demo profiles are browser-only.

The generated `Combinations.html` includes the same features and remains self-contained. It still needs the server for online accounts and world-language translations. OCR uses the browser's built-in `TextDetector` when available; the assistant is an offline help guide, not a connected AI model. Developer mode (`6712`) is a client-side convenience feature, not security.

## What the app demonstrates

- A 26-letter substitution map and reverse lookup
- English-to-Morse encoding with letter, word, number, and common punctuation codes
- Binary, hexadecimal, and Unicode-safe Base64 conversion modes
- Latin accent and full-width character normalization
- Live input events and a character counter
- Preserving spaces, punctuation, and numbers
- Swapping direction without losing the current message
- Copying the translated result with clipboard feedback
- Building the alphabet key from JavaScript data
- Recognizing image text and sampled video frames in supported browsers
- Online account registration, shared friend codes, and message sync

The Galactic alphabet is a playful cipher, not encryption. Classic conversions are local; World languages mode sends text to its configured translation provider. Run `npm start` for the translation API proxy, and set `LIBRETRANSLATE_URL` and (if required) `LIBRETRANSLATE_API_KEY` to configure the provider.
