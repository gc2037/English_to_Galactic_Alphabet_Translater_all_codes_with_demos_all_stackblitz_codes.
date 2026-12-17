const alphabet = {
  A: "ᔑ",
  B: "ʖ",
  C: "ᓵ",
  D: "↸",
  E: "ᒷ",
  F: "⎓",
  G: "⊣",
  H: "⍑",
  I: "╎",
  J: "⋮",
  K: "ꖌ",
  L: "ꖎ",
  M: "ᒲ",
  N: "リ",
  O: "𝙹",
  P: "!¡",
  Q: "ᑑ",
  R: "∷",
  S: "ᓭ",
  T: "ℸ",
  U: "⚍",
  V: "⍊",
  W: "∴",
  X: "̇/",
  Y: "||",
  Z: "ᔭ",
};

const source = document.querySelector("#source-text");
const result = document.querySelector("#result-text");
const count = document.querySelector("#char-count");
const copyButton = document.querySelector("#copy-button");
const copyLabel = document.querySelector("#copy-label");
const directionTitle = document.querySelector("#direction-title");
const sourceLabel = document.querySelector("#source-label");
const resultLabel = document.querySelector("#result-label");
const inputHint = document.querySelector("#input-hint");
const outputHint = document.querySelector("#output-hint");
const alphabetGrid = document.querySelector("#alphabet-grid");
let isReversed = false;
let copyResetTimer;

const reverseAlphabet = Object.fromEntries(
  Object.entries(alphabet).map(([letter, glyph]) => [glyph, letter]),
);
const reverseTokens = Object.keys(reverseAlphabet).sort((a, b) => b.length - a.length);

function toGalactic(text) {
  const normalized = text.normalize("NFKD").replace(/\p{M}+/gu, "");
  return Array.from(normalized, (character) => alphabet[character.toUpperCase()] ?? character).join("");
}

function toEnglish(text) {
  let decoded = "";

  for (let index = 0; index < text.length; ) {
    const token = reverseTokens.find((glyph) => text.startsWith(glyph, index));

    if (token) {
      decoded += reverseAlphabet[token];
      index += token.length;
      continue;
    }

    const character = String.fromCodePoint(text.codePointAt(index));
    decoded += character;
    index += character.length;
  }

  return decoded;
}

function updateTranslation() {
  const text = source.value;
  const translated = isReversed ? toEnglish(text) : toGalactic(text);
  count.textContent = text.length.toLocaleString();
  copyButton.disabled = translated.length === 0;
  copyLabel.textContent = "COPY";
  window.clearTimeout(copyResetTimer);

  if (!text) {
    result.classList.remove("is-galactic");
    result.innerHTML = '<span class="output-placeholder">Your translation will appear here...</span>';
    return;
  }

  result.textContent = translated;
  result.classList.toggle("is-galactic", !isReversed);
}

function setDirection(reversed) {
  isReversed = reversed;
  directionTitle.innerHTML = reversed
    ? 'GALACTIC <span class="arrow">→</span> ENGLISH'
    : 'ENGLISH <span class="arrow">→</span> GALACTIC';
  sourceLabel.textContent = reversed ? "GALACTIC MESSAGE" : "YOUR MESSAGE";
  resultLabel.textContent = reversed ? "ENGLISH TRANSLATION" : "GALACTIC TRANSLATION";
  source.placeholder = reversed ? "Paste Galactic symbols to decode..." : "Type something to translate...";
  inputHint.textContent = reversed
    ? "Paste Galactic symbols to decode"
    : "Letters, numbers & punctuation are welcome";
  outputHint.innerHTML = reversed
    ? "ᔑ = A &nbsp;·&nbsp; ʖ = B &nbsp;·&nbsp; ᓵ = C"
    : "A = ᔑ &nbsp;·&nbsp; B = ʖ &nbsp;·&nbsp; C = ᓵ";
  updateTranslation();
}

function renderAlphabet() {
  const fragment = document.createDocumentFragment();
  for (const [letter, glyph] of Object.entries(alphabet)) {
    const card = document.createElement("div");
    card.className = "letter-card";
    card.setAttribute("aria-label", `${letter} translates to ${glyph}`);
    const symbol = document.createElement("span");
    symbol.textContent = glyph;
    const label = document.createElement("span");
    label.textContent = letter;
    card.append(symbol, label);
    fragment.append(card);
  }
  alphabetGrid.append(fragment);
}

document.querySelector("#swap-button").addEventListener("click", () => {
  const currentText = source.value ? result.textContent : "";
  setDirection(!isReversed);
  source.value = currentText;
  updateTranslation();
  source.focus();
});

document.querySelector("#clear-button").addEventListener("click", () => {
  source.value = "";
  updateTranslation();
  source.focus();
});

source.addEventListener("input", updateTranslation);

document.querySelectorAll(".example-chip").forEach((button) => {
  button.addEventListener("click", () => {
    source.value = button.dataset.example;
    setDirection(false);
    source.focus();
  });
});

copyButton.addEventListener("click", async () => {
  if (!result.textContent || copyButton.disabled) return;

  try {
    await navigator.clipboard.writeText(result.textContent);
    copyLabel.textContent = "COPIED!";
    copyResetTimer = window.setTimeout(() => {
      copyLabel.textContent = "COPY";
    }, 1400);
  } catch (error) {
    copyLabel.textContent = "COPY FAILED";
    copyResetTimer = window.setTimeout(() => {
      copyLabel.textContent = "COPY";
    }, 1800);
  }
});

renderAlphabet();
updateTranslation();
