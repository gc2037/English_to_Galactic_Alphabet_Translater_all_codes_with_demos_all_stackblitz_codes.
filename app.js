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

async function loadLanguages() {
  try {
    const response = await fetch("/api/languages");
    if (!response.ok) throw new Error("Language list unavailable");
    const languages = await response.json();
    const targetOptions = languages
      .filter((language) => language.code)
      .sort((a, b) => a.name.localeCompare(b.name));
    for (const language of targetOptions) {
      const sourceOption = new Option(language.name, language.code);
      sourceLanguage.append(sourceOption);
      if (language.code !== "en") {
        targetLanguage.append(new Option(language.name, language.code));
      }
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
    result.textContent = `World-language mode accepts up to ${DEFAULT_CHAR_LIMIT.toLocaleString()} characters. Your longer text is still available for local Galactic translation.`;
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
        body: JSON.stringify({
          q: text,
          source: sourceLanguage.value,
          target: targetLanguage.value,
        }),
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
  if (modeSelect.value === "languages") {
    updateWorldTranslation(text);
    return;
  }
  window.clearTimeout(translationTimer);
  translationRequest += 1;
  swapButton.disabled = false;
  const translated = isReversed ? toEnglish(text) : toGalactic(text);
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
  result.classList.toggle("is-galactic", !isReversed);
}

function setDirection(reversed) {
  isReversed = reversed;
  if (modeSelect.value !== "languages") {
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
  }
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
  } else {
    setDirection(false);
  }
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
    if (window.crypto?.getRandomValues) {
      window.crypto.getRandomValues(bytes);
    } else {
      for (let index = 0; index < bytes.length; index += 1) bytes[index] = Math.floor(Math.random() * 256);
    }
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
      ? "No friends yet. Add an online account by friend code, or create a second local demo profile."
      : "Sign up online to add friends across devices, or create a local demo profile.";
    return;
  }

  const messages = Array.isArray(profile.messages?.[friend.id]) ? profile.messages[friend.id] : [];
  if (messages.length === 0) {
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
  for (const candidate of profiles) {
    if (!remoteSession) accountSelect.append(new Option(`${candidate.name} · ${candidate.code}`, candidate.id));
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
  const submit = document.querySelector("#account-submit-button");
  const toggle = document.querySelector("#account-mode-toggle");
  const register = remoteAuthMode === "register";
  password.minLength = register ? 8 : 1;
  password.autocomplete = register ? "new-password" : "current-password";
  password.placeholder = register ? "Password (8+ characters)" : "Password";
  submit.textContent = register ? "CREATE ACCOUNT" : "LOG IN ONLINE";
  toggle.textContent = register ? "Already have an account? Log in" : "Need an account? Sign up";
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
    friendStatus.textContent = "Create a local account before adding friends.";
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
    friendStatus.textContent = "No profile with that code exists in this browser. Remote accounts need a server.";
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
    friendStatus.textContent = `Added ${friend.name}. Messages are only visible in local profiles on this browser.`;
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
});

document.querySelector("#message-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const profile = activeProfile();
  const friend = profile && knownProfiles().find((candidate) => candidate.id === activeChatId && profile.friends.includes(candidate.id));
  const text = messageInput.value.trim();
  if (!profile || !friend || !text) return;
  if (remoteSession) {
    apiRequest("/api/messages", {
      method: "POST",
      body: JSON.stringify({ friendId: friend.id, text }),
    }).then(async () => {
      messageInput.value = "";
      await loadOnlineMessages();
    }).catch((error) => {
      friendStatus.textContent = error.message;
    });
    return;
  }
  const message = { from: profile.id, text, at: Date.now() };
  profile.messages[friend.id] = Array.isArray(profile.messages[friend.id]) ? profile.messages[friend.id] : [];
  friend.messages[profile.id] = Array.isArray(friend.messages[profile.id]) ? friend.messages[profile.id] : [];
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
    answer.textContent = "Create an online account and share its GAL friend code to message across devices using the same server. For a local demo, create two profiles in this browser and switch between them.";
  } else if (/image|picture|photo|video|ocr|media/.test(question)) {
    answer.textContent = "Choose an image or video in the media panel. Text detection runs locally when your browser supports its built-in TextDetector API; otherwise, paste the words into the translator.";
  } else if (/account|profile|sign.?up/.test(question)) {
    answer.textContent = "Enter a display name in Your account to create a profile and receive a friend code. Profiles are stored only in this browser.";
  } else if (/decode|reverse|galactic|symbol/.test(question)) {
    answer.textContent = "Use Swap to switch between English → Galactic and Galactic → English. Galactic is a substitution alphabet, not encryption.";
  } else if (/translate|language|world/.test(question)) {
    answer.textContent = "Choose Galactic for private, local symbol conversion, or World languages for an external translation service. Avoid sending sensitive text to that service.";
  } else {
    answer.textContent = "I can help with Galactic translation, media text recognition, local accounts, and friend codes. This offline guide uses built-in answers; no AI service is connected.";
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
    const onSuccess = () => {
      cleanup();
      resolve();
    };
    const onError = () => {
      cleanup();
      reject(new Error("This media file could not be opened."));
    };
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
    const context = canvas.getContext("2d", { willReadFrequently: false });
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
      const detections = await detector.detect(canvas);
      foundText.push(...detections.map((detection) => detection.rawValue).filter(Boolean));
    }
    video.removeAttribute("src");
    video.load();
  } else {
    throw new Error("Choose a supported image or video file.");
  }
  const uniqueLines = [];
  const seen = new Set();
  for (const line of foundText) {
    const key = line.trim().toLowerCase();
    if (key && !seen.has(key)) {
      uniqueLines.push(line.trim());
      seen.add(key);
    }
  }
  return uniqueLines.join("\n");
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
  status.textContent = "Developer tools unlocked for this page session: 20,000 local characters and Unicode symbol diagnostics.";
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

renderAlphabet();
loadLanguages();
updateTranslation();
profiles = loadProfiles();
activeProfileId = profiles[0]?.id || null;
renderProfiles();
restoreOnlineSession();
