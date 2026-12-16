const sourceFiles = [
  { file: "index.html", target: "html-code", label: "html-status" },
  { file: "styles.css", target: "css-code", label: "css-status" },
  { file: "app.js", target: "js-code", label: "js-status" },
];

const copyStatus = document.querySelector("#copy-all-status");
const copyAllButton = document.querySelector("#copy-all");

async function loadSourceFiles() {
  try {
    const [contents, combination] = await Promise.all([
      Promise.all(
        sourceFiles.map(async ({ file }) => {
          const response = await fetch(file);
          if (!response.ok) throw new Error(`Could not load ${file} (${response.status}).`);
          return response.text();
        }),
      ),
      fetch("Combinations.html").then((response) => {
        if (!response.ok) throw new Error(`Could not load Combinations.html (${response.status}).`);
        return response.text();
      }),
    ]);

    sourceFiles.forEach(({ target }, index) => {
      document.querySelector(`#${target}`).value = contents[index];
    });
    document.querySelector("#combination-code").value = combination;
    copyAllButton.disabled = false;
  } catch (error) {
    copyStatus.textContent = `${error.message} Open this page through a local web server.`;
    copyAllButton.disabled = true;
  }
}

async function copyText(text) {
  if (!text) throw new Error("There is no code to copy yet.");

  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }

  const temporary = document.createElement("textarea");
  temporary.value = text;
  temporary.setAttribute("readonly", "");
  temporary.style.position = "fixed";
  temporary.style.opacity = "0";
  document.body.append(temporary);
  temporary.select();
  const copied = document.execCommand("copy");
  temporary.remove();
  if (!copied) throw new Error("Clipboard access is unavailable. Select the code and copy it manually.");
}

document.querySelectorAll("[data-copy]").forEach((button) => {
  button.addEventListener("click", async () => {
    const code = document.querySelector(`#${button.dataset.copy}`).value;
    const status = document.querySelector(`#${button.dataset.copy.replace("-code", "-status")}`);
    try {
      await copyText(code);
      status.textContent = "Copied to clipboard.";
    } catch (error) {
      status.textContent = error.message;
    }
  });
});

copyAllButton.addEventListener("click", async () => {
  const bundle = sourceFiles
    .map(({ file, target }) => `/* ===== ${file} ===== */\n${document.querySelector(`#${target}`).value}`)
    .join("\n\n");
  try {
    await copyText(bundle);
    copyStatus.textContent = "All three files copied to clipboard.";
  } catch (error) {
    copyStatus.textContent = error.message;
  }
});

loadSourceFiles();
