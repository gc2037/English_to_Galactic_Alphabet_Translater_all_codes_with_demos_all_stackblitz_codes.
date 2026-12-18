# Mimo: English ⇄ Galactic Translator

This version is deliberately split into the three files used by Mimo's HTML, CSS, and JavaScript editor panes. Copy each file into its matching pane:

1. Open `index.html` in the HTML pane.
2. Open `styles.css` in the CSS pane.
3. Open `app.js` in the JavaScript pane.
4. Run the preview and try the example phrases, live translator, reverse direction, and copy button.

`code.html` is a detailed code handoff page. It loads the three files, provides a **Copy** button for each pane, and a **Copy all code** button that combines all three with clear file separators. Serve this folder over HTTP before opening the code page so the browser can read the files. For example, run `npm start` from this folder; it uses only Node.js built-ins and serves on port `3000`.

## Combinations file

`Combinations.html` is the single-file build: the page markup, stylesheet, and application JavaScript are combined into one runnable HTML document. Rebuild it after changing any of the three source files with `npm run build:combination`. The code handoff page includes **Open file** and **Copy combination** controls for this build.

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

The Galactic alphabet is a playful cipher, not encryption. Classic conversions are local; World languages mode sends text to its configured translation provider. Run `npm start` for the translation API proxy, and set `LIBRETRANSLATE_URL` and (if required) `LIBRETRANSLATE_API_KEY` to configure the provider.
