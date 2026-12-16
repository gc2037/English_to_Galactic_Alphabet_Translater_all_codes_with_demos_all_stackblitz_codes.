const fs = require("node:fs");
const path = require("node:path");

const projectDirectory = __dirname;
const htmlPath = path.join(projectDirectory, "index.html");
const cssPath = path.join(projectDirectory, "styles.css");
const jsPath = path.join(projectDirectory, "app.js");
const outputPath = path.join(projectDirectory, "Combinations.html");

let html = fs.readFileSync(htmlPath, "utf8");
const css = fs.readFileSync(cssPath, "utf8");
const javascript = fs.readFileSync(jsPath, "utf8");
const stylesheetLink = '<link rel="stylesheet" href="styles.css" />';
const scriptLink = '    <script src="app.js" defer></script>\n';
const closingBody = "</body>";

if (!html.includes(stylesheetLink) || !html.includes(scriptLink) || !html.includes(closingBody)) {
  throw new Error("Could not find the HTML, CSS, and JavaScript insertion points.");
}

html = html
  .replace(stylesheetLink, `<style>\n${css}\n</style>`)
  .replace(scriptLink, "")
  .replace(closingBody, `<script>\n${javascript}\n</script>\n${closingBody}`);

fs.writeFileSync(outputPath, html);
console.log(`Created ${path.basename(outputPath)} from index.html, styles.css, and app.js.`);
