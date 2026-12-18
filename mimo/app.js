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
const sourceLanguage = document.querySelector("#source-language");
const targetLanguage = document.querySelector("#target-language");
const swapButton = document.querySelector("#swap-button");
let isReversed = false;
let copyResetTimer;
let translationTimer;
let translationRequest = 0;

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

function isCodeMode() {
  return ["languages", "binary", "hex", "base64", "url", "rot13"].includes(modeSelect.value);
}

const latinFallback = {
  Á: "A", À: "A", Â: "A", Ä: "A", Ã: "A", Å: "A", Æ: "AE", Ç: "C", É: "E", È: "E",
  Ê: "E", Ë: "E", Í: "I", Ì: "I", Î: "I", Ï: "I", Ñ: "N", Ó: "O", Ò: "O", Ô: "O",
  Ö: "O", Õ: "O", Ø: "O", Ú: "U", Ù: "U", Û: "U", Ü: "U", Ý: "Y", Ÿ: "Y", ß: "SS",
  Ā: "A", Ă: "A", Ą: "A", Ć: "C", Č: "C", Ď: "D", Đ: "D", Ė: "E", Ę: "E", Ě: "E",
  Ğ: "G", Ģ: "G", İ: "I", Ī: "I", Ķ: "K", Ĺ: "L", Ļ: "L", Ł: "L", Ń: "N", Ņ: "N",
  Ň: "N", Ō: "O", Ő: "O", Œ: "OE", ŕ: "R", ŗ: "R", Ś: "S", Š: "S", Ş: "S", Ť: "T",
  Ū: "U", Ŭ: "U", Ů: "U", Ű: "U", Ų: "U", Ŵ: "W", Ŷ: "Y", Ž: "Z",
};

function normalizeForGalactic(text) {
  return Array.from(text, (character) => {
    const fallback = latinFallback[character.toUpperCase()];
    if (fallback) return fallback;
    return character.normalize("NFKD").replace(/\p{M}+/gu, "");
  }).join("");
}

function toGalactic(text) {
  return Array.from(normalizeForGalactic(text), (character) =>
    alphabet[character.toUpperCase()] ?? character,
  ).join("");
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

function toBinary(text) {
  return Array.from(new TextEncoder().encode(text), (byte) =>
    byte.toString(2).padStart(8, "0"),
  ).join(" ");
}

function fromBinary(text) {
  const bytes = text
    .trim()
    .split(/[\s]+/)
    .filter(Boolean)
    .map((code) => {
      if (!/^[01]{8}$/.test(code)) return null;
      return Number.parseInt(code, 2);
    });
  if (bytes.some((byte) => byte === null)) return "Invalid 8-bit binary code";
  return new TextDecoder().decode(Uint8Array.from(bytes));
}

function toHex(text) {
  return Array.from(new TextEncoder().encode(text), (byte) =>
    byte.toString(16).padStart(2, "0").toUpperCase(),
  ).join(" ");
}

function fromHex(text) {
  const clean = text.trim().replace(/0x/gi, "").replace(/[\s,:-]/g, "");
  if (!/^(?:[0-9A-Fa-f]{2})+$/.test(clean)) return "Invalid hexadecimal code";
  const bytes = clean.match(/.{2}/g).map((code) => Number.parseInt(code, 16));
  return new TextDecoder().decode(Uint8Array.from(bytes));
}

function toBase64(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary);
}

function fromBase64(text) {
  try {
    const binary = atob(text.trim());
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  } catch {
    return "Invalid Base64 code";
  }
}

function toRot13(text) {
  return text.replace(/[A-Za-z]/g, (character) => {
    const base = character >= "a" ? 97 : 65;
    return String.fromCharCode(((character.charCodeAt(0) - base + 13) % 26) + base);
  });
}

function toUrl(text) {
  return encodeURIComponent(text);
}

function fromUrl(text) {
  try {
    return decodeURIComponent(text.trim());
  } catch {
    return "Invalid URL-encoded code";
  }
}

async function loadLanguages() {
  try {
    const response = await fetch("/api/languages");
    if (!response.ok) throw new Error("Language list unavailable");
    const languages = await response.json();
    const supported = languages
      .filter((language) => language.code)
      .sort((a, b) => a.name.localeCompare(b.name));
    for (const language of supported) {
      if (language.code !== "en") {
        targetLanguage.append(new Option(language.name, language.code));
      }
      sourceLanguage.append(new Option(language.name, language.code));
    }
  } catch {
    inputHint.textContent = "Run with npm start to load provider-supported languages";
  }
}

function updateLanguageLabels() {
  const sourceName = sourceLanguage.selectedOptions[0]?.text || "Detected language";
  const targetName = targetLanguage.selectedOptions[0]?.text || "English";
  directionTitle.textContent = `${sourceName} → ${targetName}`;
  sourceLabel.textContent = "TEXT TO TRANSLATE";
  resultLabel.textContent = "REAL-TIME TRANSLATION";
  source.placeholder = "Type text in any provider-supported language...";
  inputHint.textContent = "Text is sent to an external translation service";
  outputHint.textContent = "Source language can be detected automatically";
}

function updateWorldTranslation(text) {
  count.textContent = text.length.toLocaleString();
  window.clearTimeout(translationTimer);
  translationRequest += 1;
  const requestId = translationRequest;
  copyButton.disabled = true;
  swapButton.disabled = true;
  if (!text) {
    swapButton.disabled = false;
    result.classList.remove("is-galactic");
    result.innerHTML = '<span class="output-placeholder">Your translation will appear here...</span>';
    return;
  }
  result.classList.remove("is-galactic");
  result.textContent = "Translating...";
  translationTimer = window.setTimeout(async () => {
    try {
      const response = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ q: text, source: sourceLanguage.value, target: targetLanguage.value }),
      });
      const data = await response.json();
      if (requestId !== translationRequest) return;
      if (!response.ok) throw new Error(data.error || "Translation failed");
      result.textContent = data.translatedText || "";
      copyButton.disabled = result.textContent.length === 0;
      swapButton.disabled = false;
    } catch (error) {
      if (requestId !== translationRequest) return;
      result.textContent = error.message === "Failed to fetch"
        ? "Translation service unavailable. Run this app with npm start."
        : error.message;
      copyButton.disabled = true;
      swapButton.disabled = false;
    }
  }, 350);
}

function updateTranslation() {
  const text = source.value;
  let translated;
  if (modeSelect.value === "languages") {
    updateWorldTranslation(text);
    return;
  } else if (isReversed) {
    if (isMorseMode()) translated = fromMorse(text);
    else if (modeSelect.value === "binary") translated = fromBinary(text);
    else if (modeSelect.value === "hex") translated = fromHex(text);
    else if (modeSelect.value === "base64") translated = fromBase64(text);
    else if (modeSelect.value === "url") translated = fromUrl(text);
    else if (modeSelect.value === "rot13") translated = toRot13(text);
    else translated = toEnglish(text);
  } else if (isMorseMode()) {
    translated = toMorse(text);
  } else if (modeSelect.value === "binary") {
    translated = toBinary(text);
  } else if (modeSelect.value === "hex") {
    translated = toHex(text);
  } else if (modeSelect.value === "base64") {
    translated = toBase64(text);
  } else if (modeSelect.value === "url") {
    translated = toUrl(text);
  } else if (modeSelect.value === "rot13") {
    translated = toRot13(text);
  } else {
    translated = toGalactic(text);
  }
  window.clearTimeout(translationTimer);
  translationRequest += 1;
  swapButton.disabled = false;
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
  result.classList.toggle(
    "is-galactic",
    !isReversed && modeSelect.value === "galactic",
  );
}

function updateModeLabels() {
  if (modeSelect.value === "languages") {
    updateLanguageLabels();
    alphabetGrid.classList.remove("is-morse");
    return;
  }
  const codeModeNames = {
    binary: "BINARY",
    hex: "HEX",
    base64: "BASE64",
    url: "URL",
    rot13: "ROT13",
  };
  const modeName = isMorseMode() ? "MORSE" : codeModeNames[modeSelect.value] ?? "GALACTIC";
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
  } else if (modeSelect.value === "binary") {
    source.placeholder = isReversed ? "Paste 8-bit binary code..." : "Type any Unicode text...";
    inputHint.textContent = "UTF-8 binary · 8 bits per character";
    outputHint.textContent = isReversed ? "01100001 = a" : "A = 01000001";
  } else if (modeSelect.value === "hex") {
    source.placeholder = isReversed ? "Paste hexadecimal code..." : "Type any Unicode text...";
    inputHint.textContent = "UTF-8 hexadecimal · spaces optional";
    outputHint.textContent = isReversed ? "61 = a" : "A = 41";
  } else if (modeSelect.value === "base64") {
    source.placeholder = isReversed ? "Paste Base64 code..." : "Type any Unicode text...";
    inputHint.textContent = "Unicode-safe Base64";
    outputHint.textContent = isReversed ? "QQ== = A" : "A = QQ==";
  } else if (modeSelect.value === "url") {
    source.placeholder = isReversed ? "Paste URL-encoded text..." : "Type text or a URL...";
    inputHint.textContent = "Percent-encoded UTF-8";
    outputHint.textContent = isReversed ? "%20 = space" : "A = A";
  } else if (modeSelect.value === "rot13") {
    source.placeholder = isReversed ? "Paste ROT13 text..." : "Type text to rotate...";
    inputHint.textContent = "Latin letters shift 13 places";
    outputHint.textContent = "A ⇄ N · ROT13 is reversible";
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
  if (isCodeMode()) {
    alphabetGrid.replaceChildren();
    return;
  }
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
  if (modeSelect.value === "languages") {
    const currentSource = sourceLanguage.value;
    sourceLanguage.value = targetLanguage.value;
    targetLanguage.value = currentSource === "auto" ? "en" : currentSource;
    updateLanguageLabels();
  } else {
    setDirection(!isReversed);
  }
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
  const languageMode = modeSelect.value === "languages";
  sourceLanguage.hidden = !languageMode;
  targetLanguage.hidden = !languageMode;
  document.querySelector("#source-language-label").hidden = !languageMode;
  document.querySelector("#target-language-label").hidden = !languageMode;
  if (languageMode) {
    isReversed = false;
    updateLanguageLabels();
  }
  updateModeLabels();
  renderAlphabet();
  updateTranslation();
});

sourceLanguage.addEventListener("change", () => {
  updateLanguageLabels();
  updateTranslation();
});
targetLanguage.addEventListener("change", () => {
  updateLanguageLabels();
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
loadLanguages();
updateTranslation();
