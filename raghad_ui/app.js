// Raghad Organics voice client.
// Uses Pipecat's official browser client + SmallWebRTC transport (the same
// stack as the stock /client/ page), so the bot behaves exactly the same.
import { PipecatClient } from "https://esm.sh/@pipecat-ai/client-js@1.16.0";
import { SmallWebRTCTransport } from "https://esm.sh/@pipecat-ai/small-webrtc-transport@1.11.2?deps=@pipecat-ai/client-js@1.16.0";

import { startRouter } from "./router.js";
import { handleServerMessage } from "./ui-tools.js";
import { L, S, getLang, setLang, onLangChange, applyDocument } from "./i18n.js";

applyDocument();

const OFFER_ENDPOINT = "/api/offer";

const $ = (id) => document.getElementById(id);
const els = {
  status: $("status"),
  statusText: $("status-text"),
  call: $("call"),
  callLabel: $("call-label"),
  mic: $("mic"),
  micLabel: $("mic-label"),
  error: $("error"),
  transcript: $("transcript"),
  empty: $("empty"),
  clear: $("clear"),
  audio: $("bot-audio"),
  dropWrap: $("drop-wrap"),
  canvas: $("drop"),
  voiceState: $("voice-state"),
  timer: $("timer"),
  assistant: $("assistant"),
  park: $("assistant-park"),
  dock: $("dock"),
  dockOpen: $("dock-open"),
  dockCall: $("dock-call"),
  dockState: $("dock-state"),
  dockLine: $("dock-line"),
  dockTimer: $("dock-timer"),
  drawer: $("drawer"),
  drawerBody: $("drawer-body"),
  drawerClose: $("drawer-close"),
  backdrop: $("drawer-backdrop"),
};

// Short label for the header pill.
const STATUS_TEXT = () => ({
  idle: L("غير متصل", "Offline"),
  connecting: L("جاري الاتصال", "Connecting"),
  ready: L("متصل", "Connected"),
  listening: L("متصل", "Connected"),
  speaking: L("متصل", "Connected"),
  error: L("انقطع الاتصال", "Disconnected"),
});

// Larger line under the drop.
const VOICE_TEXT = () => ({
  idle: L('اضغطي "ابدأ المكالمة" وابدئي الحكي', 'Press "Start call" and start talking'),
  connecting: L("لحظة، عم نوصلك بالمساعدة…", "One moment, connecting you…"),
  ready: L("تفضّلي، عم بسمعك", "Go ahead, I'm listening"),
  listening: L("عم بسمعك…", "Listening…"),
  speaking: L("المساعدة بتحكي", "The assistant is speaking"),
  error: L("ما زبط الاتصال، جرّبي كمان مرة", "Couldn't connect, please try again"),
});

let client = null;
let inCall = false;
let busy = false;
let state = "idle";

// Audio levels feed the drop animation.
const level = { bot: 0, user: 0 };

// ---------------------------------------------------------------- UI state
function setState(next) {
  state = next;
  els.status.dataset.state = next;
  els.statusText.textContent = STATUS_TEXT()[next] ?? next;
  els.voiceState.textContent = VOICE_TEXT()[next] ?? "";
  els.dockState.textContent = next === "idle" ? S("dock.title") : VOICE_TEXT()[next] ?? "";
  els.dock.dataset.state = next;
}

// ---------------------------------------------------------------- Call timer
let timerId = null;
function startTimer() {
  stopTimer();
  const started = Date.now();
  els.timer.hidden = false;
  els.dockTimer.hidden = false;
  const tick = () => {
    const s = Math.floor((Date.now() - started) / 1000);
    els.timer.textContent = `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
    els.dockTimer.textContent = els.timer.textContent;
  };
  tick();
  timerId = setInterval(tick, 1000);
}
function stopTimer() {
  els.dockTimer.hidden = true;
  clearInterval(timerId);
  timerId = null;
}

function setInCall(on) {
  inCall = on;
  document.body.classList.toggle("in-call", on);
  els.call.setAttribute("aria-pressed", String(on));
  els.callLabel.textContent = on ? L("إنهاء المكالمة", "End call") : L("ابدأ المكالمة", "Start call");
  refreshHeroButton();
  els.dockCall.setAttribute("aria-pressed", String(on));
  els.dockCall.setAttribute("aria-label", on ? L("إنهاء المكالمة", "End call") : L("ابدأ المكالمة", "Start call"));
  if (!on) els.dockLine.textContent = S("dock.hint");
  els.mic.disabled = !on;
  if (!on) setMicUI(true);
}

// The hero button lives in the home page, which is re-rendered on every visit.
function refreshHeroButton() {
  document.querySelectorAll('[data-action="call"]').forEach((b) => b.classList.toggle("is-live", inCall));
  document.querySelectorAll('[data-call-label="hero"]').forEach((l) => (l.textContent = inCall ? L("إنهاء المكالمة", "End call") : L("احكي مع المساعدة الآن", "Talk to the assistant")));
}

function setMicUI(on) {
  els.mic.setAttribute("aria-checked", String(on));
  els.micLabel.textContent = on ? L("المايك شغّال", "Mic on") : L("المايك مسكّر", "Mic off");
}

function showError(text) {
  els.error.textContent = text;
  els.error.hidden = !text;
}

// ---------------------------------------------------------------- Transcript
let userEl = null; // current user bubble
let botEl = null; // current bot bubble
let interimEl = null; // live (not yet final) user text
const seenSegments = new Set();
let gotUserInput = false;
let gotBotOutput = false;

function addMessage(role, text, extraClass = "") {
  els.empty?.remove();
  const li = document.createElement("li");
  li.className = `msg ${role} ${extraClass}`.trim();
  if (role !== "system") {
    const who = document.createElement("span");
    who.className = "who";
    who.textContent = role === "user" ? L("أنتِ", "You") : L("مساعدة رغد", "Raghad assistant");
    li.appendChild(who);
  }
  const bubble = document.createElement("div");
  bubble.className = "bubble";
  bubble.textContent = text;
  li.appendChild(bubble);
  els.transcript.appendChild(li);
  scrollDown();
  return li;
}

function appendTo(li, text) {
  const b = li.querySelector(".bubble");
  b.textContent = (b.textContent + " " + text).trim();
  scrollDown();
}

function scrollDown() {
  els.transcript.scrollTop = els.transcript.scrollHeight;
}

function onUserText(text, final) {
  if (!text?.trim()) return;
  botEl = null; // a new bot reply starts after the user speaks
  if (!final) {
    if (!interimEl) interimEl = addMessage("user", text, "interim");
    else interimEl.querySelector(".bubble").textContent = text;
    return;
  }
  interimEl?.remove();
  interimEl = null;
  const last = els.transcript.lastElementChild;
  if (userEl && last === userEl) appendTo(userEl, text);
  else userEl = addMessage("user", text);
}

function onBotText(text) {
  if (!text?.trim()) return;
  userEl = null;
  if (botEl && els.transcript.lastElementChild === botEl) {
    // Some servers send a sentence and then the same text again; skip the repeat.
    if (botEl.querySelector(".bubble").textContent.trim().endsWith(text.trim())) return;
    appendTo(botEl, text);
  }
  else botEl = addMessage("bot", text);
  els.dockLine.textContent = botEl.querySelector(".bubble").textContent;
}

function resetTranscriptState() {
  userEl = botEl = interimEl = null;
  seenSegments.clear();
}

els.clear.addEventListener("click", () => {
  els.transcript.innerHTML = "";
  resetTranscriptState();
});

// ---------------------------------------------------------------- Microphones
els.mic.addEventListener("click", () => {
  if (!client) return;
  const enable = !client.isMicEnabled;
  client.enableMic(enable);
  setMicUI(enable);
});

// ---------------------------------------------------------------- Call flow
// TURN/STUN servers come from the bot (/raghad-config). On a cloud host like
// Railway there is no UDP, so the call is relayed through a TURN server.
// Locally the list is empty and the browser connects directly, as before.
async function loadIceServers() {
  try {
    const res = await fetch("/raghad-config", { cache: "no-store" });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data.iceServers) ? data.iceServers : [];
  } catch {
    return [];
  }
}

function buildClient(iceServers) {
  return new PipecatClient({
    transport: new SmallWebRTCTransport(iceServers.length ? { iceServers } : undefined),
    enableMic: true,
    enableCam: false,
    callbacks: {
      onTransportStateChanged: (s) => {
        if (["initializing", "initialized", "connecting", "connected", "authenticating"].includes(s)) {
          if (state === "idle" || state === "error") setState("connecting");
        }
        if (s === "ready") setState("ready");
      },
      onBotReady: () => {
        // Tell the bot which language the page shows, so it greets in it.
        try { client?.sendClientMessage("ui-lang", { lang: getLang() }); } catch { /* ignore */ }
        setState("ready");
        startTimer();
        addMessage("system", L("تم الاتصال", "Connected"));
      },
      onDisconnected: () => endCallUI(),
      onTrackStarted: (track, participant) => {
        if (participant?.local || track.kind !== "audio") return;
        els.audio.srcObject = new MediaStream([track]);
        els.audio.play().catch(() => {});
      },

      onUserStartedSpeaking: () => { if (inCall) setState("listening"); },
      onUserStoppedSpeaking: () => { if (inCall && state === "listening") setState("ready"); },
      onBotStartedSpeaking: () => { if (inCall) setState("speaking"); },
      onBotStoppedSpeaking: () => { if (inCall) setState("ready"); },

      onLocalAudioLevel: (l) => { level.user = Math.max(level.user, l); },
      onRemoteAudioLevel: (l) => { level.bot = Math.max(level.bot, l); },

      // What the user said (new API, with a fallback for older servers).
      onUserInput: (d) => {
        gotUserInput = true;
        if (d.input_type === "backchannel") return;
        onUserText(d.text, d.final);
      },
      onUserTranscript: (d) => {
        if (!gotUserInput) onUserText(d.text, d.final);
      },

      // What the bot said: one message per sentence segment.
      onBotOutput: (d) => {
        gotBotOutput = true;
        const kind = d.output_type ?? d.aggregated_by;
        if (kind === "word") return;
        if (d.segment_id != null) {
          if (seenSegments.has(d.segment_id)) return;
          seenSegments.add(d.segment_id);
        }
        onBotText(d.text);
      },
      onBotTranscript: (d) => {
        if (!gotBotOutput) onBotText(d.text);
      },

      // Screen commands from the voice tools (navigate, focus, spotlight, booking form).
      onServerMessage: (data) => handleServerMessage(data, client),

      onError: (msg) => {
        const text = msg?.data?.message || msg?.data?.error || "";
        showError(text ? `${L("خطأ من البوت:", "Bot error:")} ${text}` : L("صار خطأ من البوت. شوفي نافذة PowerShell للتفاصيل.", "The bot reported an error."));
      },
    },
  });
}

async function startCall() {
  busy = true;
  showError("");
  resetTranscriptState();
  gotUserInput = gotBotOutput = false;
  setState("connecting");
  els.call.disabled = true;
  els.call.classList.add("is-connecting");
  setInCall(true);

  try {
    client = buildClient(await loadIceServers());
    await client.connect({ webrtcRequestParams: { endpoint: OFFER_ENDPOINT } });
  } catch (err) {
    console.error(err);
    const name = err?.name || "";
    let text = L("ما قدرنا نتصل بالبوت. جرّبي كمان مرة.", "We couldn't reach the assistant. Please try again.");
    if (name === "NotAllowedError" || /permission/i.test(String(err))) {
      text = L("المتصفح منع الميكروفون. اسمحي للموقع يستخدم الميكروفون من أيقونة القفل جنب العنوان، وبعدين جرّبي كمان مرة.",
        "The browser blocked the microphone. Allow it from the lock icon next to the address, then try again.");
    } else if (name === "NotFoundError") {
      text = L("ما في ميكروفون موصول بالجهاز. وصّلي ميكروفون وجرّبي كمان مرة.", "No microphone found. Connect one and try again.");
    }
    showError(text);
    await safeDisconnect();
    endCallUI("error");
  } finally {
    els.call.disabled = false;
    els.call.classList.remove("is-connecting");
    busy = false;
  }
}

async function safeDisconnect() {
  try { await client?.disconnect(); } catch { /* already closed */ }
  client = null;
}

function endCallUI(nextState = "idle") {
  if (inCall) addMessage("system", L("انتهت المكالمة", "Call ended"));
  setInCall(false);
  stopTimer();
  setState(nextState);
  els.audio.srcObject = null;
  level.bot = level.user = 0;
}

async function toggleCall() {
  if (busy) return;
  if (inCall) {
    busy = true;
    await safeDisconnect();
    endCallUI();
    busy = false;
  } else {
    await startCall();
  }
}

els.call.addEventListener("click", toggleCall);
els.dropWrap.addEventListener("click", () => { if (!inCall) toggleCall(); });

// Hero button and topic cards (they live in the routed home page, so use
// delegation): bring the assistant into view, then call.
function goToAssistant() {
  if (els.assistant.parentElement === els.drawerBody) openDrawer();
  else els.assistant.scrollIntoView({ block: "start" });
}
document.addEventListener("click", (e) => {
  const btn = e.target.closest('[data-action="call"], [data-action="call-topic"]');
  if (!btn) return;
  if (btn.dataset.action === "call") {
    if (!inCall) goToAssistant();
    toggleCall();
  } else {
    goToAssistant();
    if (!inCall) toggleCall();
  }
});

// ---------------------------------------------------------------- Drawer + dock
function openDrawer() {
  els.drawer.hidden = els.backdrop.hidden = false;
  requestAnimationFrame(() => document.body.classList.add("drawer-open"));
  scrollDown();
}
function closeDrawer() {
  document.body.classList.remove("drawer-open");
  els.drawer.hidden = els.backdrop.hidden = true;
}
els.dockOpen.addEventListener("click", openDrawer);
els.dockCall.addEventListener("click", toggleCall);
els.drawerClose.addEventListener("click", closeDrawer);
els.backdrop.addEventListener("click", closeDrawer);
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeDrawer(); });

// Home shows the full assistant card in the page; every other page gets the
// compact dock, with the same card (same call, same transcript) in a drawer.
startRouter({
  viewEl: $("view"),
  onRouteChange(screen, view) {
    const slot = view.querySelector("#assistant-slot");
    if (screen === "home" && slot) {
      slot.appendChild(els.assistant);
      els.dock.hidden = true;
      closeDrawer();
    } else {
      els.drawerBody.appendChild(els.assistant);
      els.dock.hidden = false;
    }
    refreshHeroButton(); // the canvas re-measures itself via its ResizeObserver
  },
});

// ---------------------------------------------------------------- Language
// The toggle (and the voice tool set_screen_language) switch the whole site.
// If a call is live, tell the bot so it answers in the new language.
$("lang-btn").addEventListener("click", () => {
  setLang(getLang() === "en" ? "ar" : "en");
  if (inCall) {
    try { client?.sendClientMessage("ui-lang", { lang: getLang() }); } catch { /* ignore */ }
  }
});
onLangChange(() => {
  setState(state);
  setInCall(inCall);
  setMicUI(client ? client.isMicEnabled !== false : true);
});

// Test hook (only with ?debug in the URL): type to the bot instead of speaking.
if (new URLSearchParams(location.search).has("debug")) {
  window.raghadDebug = {
    say: (text) => client?.sendText(text, { run_immediately: true, audio_response: true }),
    get client() { return client; },
  };
}
window.addEventListener("beforeunload", () => { client?.disconnect(); });

// ---------------------------------------------------------------- The logo badge
// The Raghad logo on its own. It breathes when idle, ripples with the
// assistant's voice, and gets a leaf-green halo while it is listening to you.
const logoImg = new Image();
logoImg.src = "logo.png";
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const ctx = els.canvas.getContext("2d");
let W = 0, H = 0, DPR = 1;
const smooth = { bot: 0, user: 0, halo: 0, spin: 0 };
const ripples = [];
let lastRipple = 0;

function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  const r = els.canvas.getBoundingClientRect();
  W = r.width; H = r.height;
  els.canvas.width = Math.round(W * DPR);
  els.canvas.height = Math.round(H * DPR);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
}
new ResizeObserver(resize).observe(els.canvas);
resize();

function frame(now) {
  const t = reduceMotion ? 0 : now / 1000;

  // Ease levels toward their targets, then let the targets decay.
  smooth.bot += (level.bot - smooth.bot) * 0.18;
  smooth.user += (level.user - smooth.user) * 0.18;
  level.bot *= 0.86;
  level.user *= 0.86;
  const listening = state === "listening" || (inCall && smooth.user > 0.08 && state !== "speaking");
  smooth.halo += ((listening ? 1 : 0) - smooth.halo) * 0.08;
  smooth.spin += ((state === "connecting" ? 1 : 0) - smooth.spin) * 0.06;

  ctx.clearRect(0, 0, W, H);
  const cx = W / 2, cy = H / 2 - H * 0.03;
  const base = Math.min(W, H) * 0.3;
  const breathe = reduceMotion ? 0 : Math.sin(t * 1.2) * 0.012;
  const voice = Math.min(smooth.bot * 1.6, 1);
  const r = base * (1 + breathe + voice * 0.04);

  // Voice ripples.
  if (!reduceMotion && state === "speaking" && voice > 0.15 && now - lastRipple > 380) {
    ripples.push({ born: now, strength: voice });
    lastRipple = now;
  }
  for (let i = ripples.length - 1; i >= 0; i--) {
    const p = (now - ripples[i].born) / 1600;
    if (p >= 1) { ripples.splice(i, 1); continue; }
    ctx.beginPath();
    ctx.arc(cx, cy, r * (1.05 + p * 0.55), 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(158,125,102,${(1 - p) * 0.35 * ripples[i].strength})`;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // Soft glow behind the logo: leaf green while listening,
  // warm caramel while the assistant talks. No shape, just light.
  const glow = (rgb, alpha) => {
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * 1.5);
    g.addColorStop(0, `rgba(${rgb},${alpha})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.5, 0, Math.PI * 2);
    ctx.fill();
  };
  if (smooth.halo > 0.01) glow("44,117,66", 0.22 * smooth.halo);
  if (voice > 0.01) glow("214,170,120", 0.3 * voice);

  // The Raghad logo on its own, pulsing gently with the assistant's voice.
  if (logoImg.complete && logoImg.naturalWidth) {
    const lw = r * 2.3 * (1 + voice * 0.06);
    const lh = lw * (logoImg.naturalHeight / logoImg.naturalWidth);
    ctx.drawImage(logoImg, cx - lw / 2, cy - lh / 2 + r * 0.02, lw, lh);
  }

  // Connecting: a caramel arc orbiting the logo.
  if (smooth.spin > 0.02) {
    const a = t * 3;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.18, a, a + Math.PI * 0.6);
    ctx.strokeStyle = `rgba(158,125,102,${0.8 * smooth.spin})`;
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.stroke();
  }

  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

setState("idle");
