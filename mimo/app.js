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
const charLimitLabel = document.querySelector("#char-limit");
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
const DEFAULT_CHAR_LIMIT = 2000;
const DEVELOPER_CHAR_LIMIT = 20000;
let developerMode = false;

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
  charLimitLabel.textContent = (developerMode ? DEVELOPER_CHAR_LIMIT : DEFAULT_CHAR_LIMIT).toLocaleString();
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
  if (text.length > DEFAULT_CHAR_LIMIT) {
    result.textContent = `World-language mode accepts up to ${DEFAULT_CHAR_LIMIT.toLocaleString()} characters. Your longer text is still available for local code conversion.`;
    swapButton.disabled = false;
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
  charLimitLabel.textContent = (developerMode ? DEVELOPER_CHAR_LIMIT : DEFAULT_CHAR_LIMIT).toLocaleString();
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

const accountStatus = document.querySelector("#account-status");
const friendStatus = document.querySelector("#friend-status");
const accountSelect = document.querySelector("#account-select");
const friendSelect = document.querySelector("#friend-select");
const chatLog = document.querySelector("#chat-log");
const messageInput = document.querySelector("#message-text");
const messageSendButton = document.querySelector("#message-form button");
const mediaInput = document.querySelector("#media-file");
const mediaStatus = document.querySelector("#media-status");
const mediaPreview = document.querySelector("#media-preview");
const imagePreview = document.querySelector("#image-preview");
const videoPreview = document.querySelector("#video-preview");
const profileStorageKey = "galactic-local-profiles-v1";
const friendCodeAlphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
let profiles = [];
let activeProfileId = null;
let activeChatId = null;
let remoteProfile = null;
let remoteFriends = [];
let remoteSession = false;
let remoteAuthMode = "register";
let remoteRefreshTimer;
let mediaObjectUrl = null;
let mediaRequest = 0;

function loadProfiles() {
  try {
    const stored = JSON.parse(localStorage.getItem(profileStorageKey) || "[]");
    if (!Array.isArray(stored)) return [];
    return stored
      .filter((profile) => profile && typeof profile.id === "string" && typeof profile.name === "string" && typeof profile.code === "string")
      .map((profile) => ({
        ...profile,
        friends: Array.isArray(profile.friends) ? profile.friends.filter((id) => typeof id === "string") : [],
        messages: profile.messages && typeof profile.messages === "object" ? profile.messages : {},
      }));
  } catch {
    accountStatus.textContent = "Local storage is unavailable or unreadable; account features may not work.";
    return [];
  }
}

function saveProfiles() {
  localStorage.setItem(profileStorageKey, JSON.stringify(profiles));
}

function activeProfile() {
  return remoteSession ? remoteProfile : profiles.find((profile) => profile.id === activeProfileId);
}

function knownProfiles() {
  return remoteSession ? [remoteProfile, ...remoteFriends].filter(Boolean) : profiles;
}

function createFriendCode() {
  let code;
  do {
    const bytes = new Uint8Array(6);
    if (window.crypto?.getRandomValues) window.crypto.getRandomValues(bytes);
    else for (let index = 0; index < bytes.length; index += 1) bytes[index] = Math.floor(Math.random() * 256);
    code = `GAL-${Array.from(bytes, (byte) => friendCodeAlphabet[byte % friendCodeAlphabet.length]).join("")}`;
  } while (profiles.some((profile) => profile.code === code));
  return code;
}

function renderChat() {
  const profile = activeProfile();
  const friend = profile && knownProfiles().find((candidate) => candidate.id === activeChatId && profile.friends.includes(candidate.id));
  friendSelect.hidden = !profile || profile.friends.length === 0;
  messageInput.disabled = !friend;
  messageSendButton.disabled = !friend;
  if (!friend) {
    chatLog.textContent = profile
      ? "No friends yet. Add another online account by friend code, or create a second local demo profile."
      : "Sign in to add friends across devices, or create local demo profiles.";
    return;
  }
  const messages = Array.isArray(profile.messages?.[friend.id]) ? profile.messages[friend.id] : [];
  if (!messages.length) {
    chatLog.textContent = `No messages with ${friend.name} yet.`;
    return;
  }
  const fragment = document.createDocumentFragment();
  for (const message of messages.slice(-50)) {
    const line = document.createElement("div");
    const sender = message.from === profile.id ? profile.name : friend.name;
    const time = Number.isFinite(message.at) ? new Date(message.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "";
    line.textContent = `${sender}${time ? ` · ${time}` : ""}: ${message.text}`;
    fragment.append(line);
  }
  chatLog.replaceChildren(fragment);
  chatLog.scrollTop = chatLog.scrollHeight;
}

function renderProfiles() {
  const profile = activeProfile();
  accountSelect.replaceChildren();
  if (!remoteSession) {
    for (const candidate of profiles) accountSelect.append(new Option(`${candidate.name} · ${candidate.code}`, candidate.id));
  }
  accountSelect.hidden = remoteSession || profiles.length < 2;
  document.querySelector("#account-form").hidden = remoteSession;
  document.querySelector("#account-mode-toggle").hidden = remoteSession;
  document.querySelector("#local-demo-button").hidden = remoteSession;
  document.querySelector("#logout-button").hidden = !remoteSession;
  if (profile) {
    if (!remoteSession) accountSelect.value = profile.id;
    accountStatus.textContent = remoteSession
      ? `Signed in online as ${profile.name}. Share friend code ${profile.code} across devices.`
      : `Signed in locally as ${profile.name}. Your friend code is ${profile.code}.`;
  } else {
    accountStatus.textContent = "Sign up online for a cross-device friend code, or use a local demo profile.";
  }
  const friends = profile
    ? (remoteSession ? remoteFriends : profiles).filter((candidate) => profile.friends.includes(candidate.id))
    : [];
  friendSelect.replaceChildren();
  for (const friend of friends) friendSelect.append(new Option(`${friend.name} · ${friend.code}`, friend.id));
  if (!friends.some((friend) => friend.id === activeChatId)) activeChatId = friends[0]?.id || null;
  if (activeChatId) friendSelect.value = activeChatId;
  renderChat();
}

async function apiRequest(path, options = {}) {
  let response;
  try {
    response = await fetch(path, {
      ...options,
      headers: { "Content-Type": "application/json", ...options.headers },
    });
  } catch {
    throw new Error("Online service unavailable. Open this page through the app's npm start server.");
  }
  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error(`The server returned an unexpected response (${response.status}).`);
  }
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status}).`);
  return data;
}

async function loadOnlineMessages() {
  if (!remoteSession || !activeChatId) return;
  const { messages } = await apiRequest(`/api/messages?friendId=${encodeURIComponent(activeChatId)}`);
  remoteProfile.messages[activeChatId] = messages;
  renderChat();
}

async function syncOnlineFriends() {
  if (!remoteSession) return;
  const { friends } = await apiRequest("/api/friends");
  remoteFriends = friends.map((friend) => ({ ...friend, messages: {} }));
  remoteProfile.friends = remoteFriends.map((friend) => friend.id);
  if (!remoteFriends.some((friend) => friend.id === activeChatId)) activeChatId = remoteFriends[0]?.id || null;
  renderProfiles();
  if (activeChatId) await loadOnlineMessages();
}

function startOnlinePolling() {
  window.clearInterval(remoteRefreshTimer);
  remoteRefreshTimer = window.setInterval(async () => {
    try {
      await syncOnlineFriends();
    } catch (error) {
      friendStatus.textContent = `Online sync paused: ${error.message}`;
    }
  }, 5000);
}

async function restoreOnlineSession() {
  try {
    const { user } = await apiRequest("/api/session");
    if (!user) return;
    remoteSession = true;
    remoteProfile = { ...user, friends: [], messages: {} };
    await syncOnlineFriends();
    renderProfiles();
    startOnlinePolling();
  } catch {
    // A missing session is expected when the visitor is signed out.
  }
}

function setCharacterLimit() {
  const limit = developerMode ? DEVELOPER_CHAR_LIMIT : DEFAULT_CHAR_LIMIT;
  source.maxLength = limit;
  charLimitLabel.textContent = limit.toLocaleString();
  if (source.value.length > limit) source.value = source.value.slice(0, limit);
  updateTranslation();
}

document.querySelector("#account-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const name = document.querySelector("#account-name").value.trim();
  const password = document.querySelector("#account-password").value;
  const register = remoteAuthMode === "register";
  accountStatus.textContent = register ? "Creating your online account..." : "Signing in...";
  apiRequest(`/api/${register ? "register" : "login"}`, {
    method: "POST",
    body: JSON.stringify({ name, password }),
  }).then(async ({ user }) => {
    remoteSession = true;
    remoteProfile = { ...user, friends: [], messages: {} };
    remoteFriends = [];
    activeProfileId = null;
    activeChatId = null;
    document.querySelector("#account-password").value = "";
    friendStatus.textContent = "";
    await syncOnlineFriends();
    renderProfiles();
    startOnlinePolling();
  }).catch((error) => {
    accountStatus.textContent = error.message;
  });
});

document.querySelector("#account-mode-toggle").addEventListener("click", () => {
  remoteAuthMode = remoteAuthMode === "register" ? "login" : "register";
  const password = document.querySelector("#account-password");
  const register = remoteAuthMode === "register";
  password.minLength = register ? 8 : 1;
  password.autocomplete = register ? "new-password" : "current-password";
  password.placeholder = register ? "Password (8+ characters)" : "Password";
  document.querySelector("#account-submit-button").textContent = register ? "CREATE ACCOUNT" : "LOG IN ONLINE";
  document.querySelector("#account-mode-toggle").textContent = register ? "Already have an account? Log in" : "Need an account? Sign up";
});

document.querySelector("#local-demo-button").addEventListener("click", () => {
  const nameInput = document.querySelector("#account-name");
  const name = nameInput.value.trim();
  if (!name) {
    accountStatus.textContent = "Enter a display name to create a local demo profile.";
    nameInput.focus();
    return;
  }
  const id = window.crypto?.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  profiles.push({ id, name, code: createFriendCode(), friends: [], messages: {} });
  activeProfileId = id;
  activeChatId = null;
  try {
    saveProfiles();
    renderProfiles();
    friendStatus.textContent = "Local demo profile created. This code only works in this browser; use online signup for cross-device friends.";
    nameInput.value = "";
  } catch {
    profiles = profiles.filter((profile) => profile.id !== id);
    activeProfileId = profiles[0]?.id || null;
    accountStatus.textContent = "Could not save this profile in browser storage.";
    renderProfiles();
  }
});

document.querySelector("#logout-button").addEventListener("click", async () => {
  try {
    await apiRequest("/api/logout", { method: "POST", body: "{}" });
    remoteSession = false;
    remoteProfile = null;
    remoteFriends = [];
    activeChatId = null;
    window.clearInterval(remoteRefreshTimer);
    renderProfiles();
    accountStatus.textContent = "Signed out of your online account.";
  } catch (error) {
    accountStatus.textContent = error.message;
  }
});

accountSelect.addEventListener("change", () => {
  activeProfileId = accountSelect.value;
  activeChatId = null;
  friendStatus.textContent = "";
  renderProfiles();
});

document.querySelector("#friend-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const profile = activeProfile();
  const codeInput = document.querySelector("#friend-code");
  const code = codeInput.value.trim().toUpperCase();
  if (!profile) {
    friendStatus.textContent = "Create or sign in to an account before adding friends.";
    return;
  }
  if (remoteSession) {
    apiRequest("/api/friends", { method: "POST", body: JSON.stringify({ code }) })
      .then(async ({ friend }) => {
        await syncOnlineFriends();
        activeChatId = friend.id;
        renderProfiles();
        friendStatus.textContent = `Added ${friend.name}. Messages sync through this server across signed-in devices.`;
        codeInput.value = "";
      })
      .catch((error) => {
        friendStatus.textContent = error.message;
      });
    return;
  }
  const friend = profiles.find((candidate) => candidate.code === code);
  if (!friend) {
    friendStatus.textContent = "No profile with that code exists in this browser. Sign up online for remote friends.";
    return;
  }
  if (friend.id === profile.id) {
    friendStatus.textContent = "That is your own friend code.";
    return;
  }
  if (profile.friends.includes(friend.id)) {
    friendStatus.textContent = `${friend.name} is already in your friends list.`;
    return;
  }
  profile.friends.push(friend.id);
  friend.friends.push(profile.id);
  try {
    saveProfiles();
    activeChatId = friend.id;
    renderProfiles();
    friendStatus.textContent = `Added ${friend.name}. Messages stay in local profiles on this browser.`;
    codeInput.value = "";
  } catch {
    profile.friends = profile.friends.filter((id) => id !== friend.id);
    friend.friends = friend.friends.filter((id) => id !== profile.id);
    friendStatus.textContent = "Could not save this friend link in browser storage.";
  }
});

friendSelect.addEventListener("change", () => {
  activeChatId = friendSelect.value;
  renderChat();
  if (remoteSession) loadOnlineMessages().catch((error) => { friendStatus.textContent = error.message; });
});

document.querySelector("#message-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const profile = activeProfile();
  const friend = profile && knownProfiles().find((candidate) => candidate.id === activeChatId && profile.friends.includes(candidate.id));
  const text = messageInput.value.trim();
  if (!profile || !friend || !text) return;
  if (remoteSession) {
    apiRequest("/api/messages", { method: "POST", body: JSON.stringify({ friendId: friend.id, text }) })
      .then(async () => {
        messageInput.value = "";
        await loadOnlineMessages();
      })
      .catch((error) => { friendStatus.textContent = error.message; });
    return;
  }
  const message = { from: profile.id, text, at: Date.now() };
  profile.messages[friend.id] ||= [];
  friend.messages[profile.id] ||= [];
  profile.messages[friend.id].push(message);
  friend.messages[profile.id].push(message);
  try {
    saveProfiles();
    messageInput.value = "";
    renderChat();
  } catch {
    profile.messages[friend.id].pop();
    friend.messages[profile.id].pop();
    friendStatus.textContent = "Could not save this message in browser storage.";
  }
});

document.querySelector("#assistant-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const question = document.querySelector("#assistant-question").value.trim().toLowerCase();
  const answer = document.querySelector("#assistant-answer");
  if (/friend|code|message|chat/.test(question)) {
    answer.textContent = "Create an online account, share its GAL friend code, then add the other person's code. Messages sync through the same reachable server. Local demo profiles only work in this browser.";
  } else if (/image|picture|photo|video|ocr|media/.test(question)) {
    answer.textContent = "Choose an image or video in the media panel. Text detection runs locally when your browser supports TextDetector; otherwise, paste the words into the translator.";
  } else if (/account|profile|sign.?up/.test(question)) {
    answer.textContent = "Create an online account with a password to use the same profile across devices. The local demo option stays in this browser.";
  } else if (/decode|reverse|galactic|symbol/.test(question)) {
    answer.textContent = "Choose a conversion mode, then use Swap to decode it in the reverse direction. Substitution ciphers are not encryption.";
  } else if (/translate|language|world/.test(question)) {
    answer.textContent = "Galactic and code modes run locally. World languages mode sends text to an external translation service; avoid sensitive text.";
  } else {
    answer.textContent = "I can help with conversion modes, media text recognition, online accounts, and friend codes. This offline guide uses built-in answers; no AI service is connected.";
  }
});

function waitForMediaEvent(element, eventName, timeoutMs = 10000) {
  return new Promise((resolve, reject) => {
    const timeout = window.setTimeout(() => {
      cleanup();
      reject(new Error("Timed out while loading media."));
    }, timeoutMs);
    const cleanup = () => {
      window.clearTimeout(timeout);
      element.removeEventListener(eventName, onSuccess);
      element.removeEventListener("error", onError);
    };
    const onSuccess = () => { cleanup(); resolve(); };
    const onError = () => { cleanup(); reject(new Error("This media file could not be opened.")); };
    element.addEventListener(eventName, onSuccess, { once: true });
    element.addEventListener("error", onError, { once: true });
  });
}

async function detectMediaText(file) {
  if (typeof window.TextDetector !== "function") {
    throw new Error("This browser does not provide built-in text recognition. Try a supported Chromium browser or paste the text manually.");
  }
  const detector = new window.TextDetector();
  const foundText = [];
  if (file.type.startsWith("image/")) {
    const image = new Image();
    image.src = mediaObjectUrl;
    await image.decode();
    const detections = await detector.detect(image);
    foundText.push(...detections.map((detection) => detection.rawValue).filter(Boolean));
  } else if (file.type.startsWith("video/")) {
    const video = document.createElement("video");
    video.muted = true;
    video.preload = "auto";
    video.src = mediaObjectUrl;
    video.load();
    await waitForMediaEvent(video, "loadedmetadata");
    if (video.readyState < 2) await waitForMediaEvent(video, "loadeddata");
    const duration = Number.isFinite(video.duration) ? video.duration : 0;
    const frameCount = Math.min(20, Math.max(1, Math.ceil(duration)));
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas is unavailable, so video text cannot be recognized.");
    for (let index = 0; index < frameCount; index += 1) {
      const timestamp = duration > 0 ? Math.min((duration * index) / frameCount, Math.max(0, duration - 0.05)) : 0;
      if (timestamp > 0 && Math.abs(video.currentTime - timestamp) > 0.05) {
        const seeked = waitForMediaEvent(video, "seeked");
        video.currentTime = timestamp;
        await seeked;
      }
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      foundText.push(...(await detector.detect(canvas)).map((detection) => detection.rawValue).filter(Boolean));
    }
    video.removeAttribute("src");
    video.load();
  } else {
    throw new Error("Choose a supported image or video file.");
  }
  const seen = new Set();
  return foundText.map((line) => line.trim()).filter((line) => {
    const key = line.toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  }).join("\n");
}

mediaInput.addEventListener("change", async () => {
  const file = mediaInput.files?.[0];
  if (!file) return;
  const requestId = ++mediaRequest;
  if (mediaObjectUrl) URL.revokeObjectURL(mediaObjectUrl);
  mediaObjectUrl = URL.createObjectURL(file);
  mediaPreview.hidden = false;
  imagePreview.hidden = !file.type.startsWith("image/");
  videoPreview.hidden = !file.type.startsWith("video/");
  if (imagePreview.hidden) imagePreview.removeAttribute("src");
  if (videoPreview.hidden) {
    videoPreview.pause();
    videoPreview.removeAttribute("src");
    videoPreview.load();
  }
  if (!imagePreview.hidden) imagePreview.src = mediaObjectUrl;
  if (!videoPreview.hidden) videoPreview.src = mediaObjectUrl;
  mediaStatus.textContent = "Checking this file for readable text locally...";
  try {
    const recognizedText = await detectMediaText(file);
    if (requestId !== mediaRequest) return;
    if (!recognizedText) {
      mediaStatus.textContent = "No readable text was detected. Try a clearer image or a video with visible captions.";
      return;
    }
    source.value = recognizedText.slice(0, source.maxLength);
    setDirection(false);
    source.focus();
    mediaStatus.textContent = recognizedText.length > source.maxLength
      ? `Recognized text loaded; it was shortened to ${source.maxLength.toLocaleString()} characters.`
      : "Recognized text loaded into the translator.";
  } catch (error) {
    if (requestId === mediaRequest) mediaStatus.textContent = error.message || "Text recognition failed.";
  }
});

document.querySelector("#developer-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const pin = document.querySelector("#developer-pin");
  const status = document.querySelector("#developer-status");
  if (pin.value !== "6712") {
    status.textContent = "That PIN did not match.";
    return;
  }
  developerMode = true;
  setCharacterLimit();
  document.querySelector("#developer-tools").hidden = false;
  status.textContent = "Developer tools unlocked for this page session: 20,000 characters and Unicode symbol diagnostics.";
  pin.value = "";
});

document.querySelector("#inspect-button").addEventListener("click", () => {
  const inspector = document.querySelector("#symbol-inspector");
  const symbols = Array.from(result.textContent).slice(0, 200);
  inspector.textContent = symbols.length
    ? `${symbols.map((character) => `${JSON.stringify(character)}  U+${character.codePointAt(0).toString(16).toUpperCase().padStart(4, "0")}`).join("\n")}${result.textContent.length > symbols.length ? "\n… output truncated to 200 symbols" : ""}`
    : "There is no output to inspect yet.";
  inspector.hidden = false;
});

updateModeLabels();
renderAlphabet();
loadLanguages();
updateTranslation();
profiles = loadProfiles();
activeProfileId = profiles[0]?.id || null;
renderProfiles();
restoreOnlineSession();
