# Galactic Translator

A responsive English ⇄ Galactic alphabet translator inspired by the Minecraft enchanting-table alphabet. Translation runs in the browser; entered text is not sent to a server.

## Run the main demo

Open `index.html` in a modern browser, or serve the repository with any static web server. No build step or app dependencies are required.

## Platform-ready code

- **StackBlitz:** Import [`stackblitz/`](stackblitz/README.md) as a Node.js project. It includes all app files, a zero-dependency `npm start` server, and three demos in `demos.html`.
- **Mimo:** Use the separate [`mimo/`](mimo/README.md) HTML, CSS, and JavaScript files in their matching editor panes. Run `npm start` from that folder and open `code.html` for individual **Copy** buttons and **Copy all code**.

The translator includes live two-way conversion, copy/clear controls, example messages, and the complete A–Z key. Latin text with accents and full-width characters is normalized before translation, while other Unicode characters are preserved rather than deleted. The Galactic alphabet is a playful substitution cipher, not encryption.
