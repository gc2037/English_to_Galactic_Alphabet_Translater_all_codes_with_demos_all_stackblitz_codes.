# StackBlitz project

This folder is a complete, dependency-free StackBlitz starter. It includes the translator source (`index.html`, `styles.css`, and `app.js`), a small Node static server, and three runnable translation examples in `demos.html`.

## Open in StackBlitz

Import this folder into a new StackBlitz **Node.js** project. The project has no npm dependencies; `npm start` serves the files on port `3000`. Open the detected port to use the translator. Open `/demos.html` for the greeting, punctuation, and number examples.

The root `index.html` has the full alphabet reference, live two-way translation, sample prompts, and copy/clear controls.

The **World languages** mode calls the server-side LibreTranslate-compatible proxy. Configure `LIBRETRANSLATE_URL` and, when needed, `LIBRETRANSLATE_API_KEY` before starting the server. Translation text is sent to the configured provider; only provider-enabled languages can be translated.
