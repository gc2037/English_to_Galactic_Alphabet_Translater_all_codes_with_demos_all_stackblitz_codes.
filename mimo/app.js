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

const morseAlphabet = {
  A: ".-",
  B: "-...",
  C: "-.-.",
  D: "-..",
  E: ".",
  F: "..-.",
  G: "--.",
  H: "....",
  I: "..",
  J: ".---",
  K: "-.-",
  L: ".-..",
  M: "--",
  N: "-.",
  O: "---",
  P: ".--.",
  Q: "--.-",
  R: ".-.",
  S: "...",
  T: "-",
  U: "..-",
  V: "...-",
  W: ".--",
  X: "-..-",
  Y: "-.--",
  Z: "--..",
  0: "-----",
  1: ".----",
  2: "..---",
  3: "...--",
  4: "....-",
  5: ".....",
  6: "-....",
  7: "--...",
  8: "---..",
  9: "----.",
  ".": ".-.-.-",
  ",": "--..--",
  "?": "..--..",
  "'": ".----.",
  "!": "-.-.--",
  "/": "-..-.",
  "(": "-.--.",
  ")": "-.--.-",
  "&": ".-...",
  ":": "---...",
  ";": "-.-.-.",
  "=": "-...-",
  "+": ".-.-.",
  "-": "-....-",
  _: "..--.-",
  '"': ".-..-.",
  $: "...-..-",
  "@": ".--.-.",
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
const modeSelect = document.querySelector("#mode-select");
let isReversed = false;
let copyResetTimer;

const reverseAlphabet = Object.fromEntries(
  Object.entries(alphabet).map(([letter, glyph]) => [glyph, letter]),
);
const reverseTokens = Object.keys(reverseAlphabet).sort((a, b) => b.length - a.length);
const reverseMorse = Object.fromEntries(
  Object.entries(morseAlphabet).map(([character, code]) => [code, character]),
);

function isMorseMode() {
  return modeSelect.value === "morse";
}

function toGalactic(text) {
  return Array.from(text, (character) => alphabet[character.toUpperCase()] ?? character).join("");
}

function toMorse(text) {
  return text
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) =>
      Array.from(word.toUpperCase(), (character) => morseAlphabet[character] ?? character).join(" "),
    )
    .join(" / ");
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

function fromMorse(text) {
  return text
    .trim()
    .split(/\s+\/\s+/)
    .filter(Boolean)
    .map((word) =>
      word
        .split(/\s+/)
        .map((code) => reverseMorse[code] ?? code)
        .join(""),
    )
    .join(" ");
}

function updateTranslation() {
  const text = source.value;
  const translated = isReversed
    ? isMorseMode()
      ? fromMorse(text)
      : toEnglish(text)
    : isMorseMode()
      ? toMorse(text)
      : toGalactic(text);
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
  result.classList.toggle("is-galactic", !isReversed && !isMorseMode());
}

function updateModeLabels() {
  const modeName = isMorseMode() ? "MORSE" : "GALACTIC";
  directionTitle.innerHTML = isReversed
    ? `${modeName} <span class="arrow">→</span> ENGLISH`
    : `ENGLISH <span class="arrow">→</span> ${modeName}`;
  sourceLabel.textContent = isReversed ? `${modeName} MESSAGE` : "YOUR MESSAGE";
  resultLabel.textContent = isReversed ? "ENGLISH TRANSLATION" : `${modeName} TRANSLATION`;

  if (isMorseMode()) {
    source.placeholder = isReversed ? "Paste Morse code to decode..." : "Type English to encode...";
    inputHint.textContent = isReversed
      ? "Separate letters with spaces and words with /"
      : "Letters, numbers, and common punctuation are supported";
    outputHint.textContent = isReversed
      ? ".- = A   ·   -... = B   ·   -.-. = C"
      : "A = .-   ·   B = -...   ·   C = -.-.";
  } else {
    source.placeholder = isReversed ? "Paste Galactic symbols to decode..." : "Type something to translate...";
    inputHint.textContent = isReversed
      ? "Paste Galactic symbols to decode"
      : "Letters, numbers & punctuation are welcome";
    outputHint.textContent = isReversed
      ? "ᔑ = A   ·   ʖ = B   ·   ᓵ = C"
      : "A = ᔑ   ·   B = ʖ   ·   C = ᓵ";
  }
  alphabetGrid.classList.toggle("is-morse", isMorseMode());
}

function setDirection(reversed) {
  isReversed = reversed;
  updateModeLabels();
  updateTranslation();
}

function renderAlphabet() {
  const fragment = document.createDocumentFragment();
  const currentAlphabet = isMorseMode() ? morseAlphabet : alphabet;
  for (const [letter, glyph] of Object.entries(currentAlphabet).filter(([letter]) =>
    /^[A-Z]$/.test(letter),
  )) {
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
  alphabetGrid.replaceChildren(fragment);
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

modeSelect.addEventListener("change", () => {
  updateModeLabels();
  renderAlphabet();
  updateTranslation();
});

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

updateModeLabels();
renderAlphabet();
updateTranslation();
