// Running From Responsibilities — ModiJi Edition (satire)
// An endless runner: a pixel-art ModiJi caricature flees the responsibilities he runs from.
"use strict";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d", { alpha: false });
const W = canvas.width;
const H = canvas.height;
const GROUND_Y = 340;
const isTouch = matchMedia("(pointer: coarse)").matches || "ontouchstart" in window;
const now = () => performance.now();
const UI_FONT = '"Courier New", monospace';
const EMOJI_FONT = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';

function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = Math.ceil(w);
  c.height = Math.ceil(h);
  return c;
}

// ---------- Pixel-art hero ----------
const PAL = {
  W: "#f4f4f4", // white hair & beard
  w: "#c9c9c9", // beard shade / mustache
  S: "#c98b55", // skin
  K: "#1a1a1a", // glasses frame
  G: "#bfe3ff", // glasses lens
  C: "#fbf1d6", // cream kurta
  V: "#ff9933", // saffron vest ("Modi jacket")
  v: "#d9771a", // vest shade
  P: "#ffffff", // churidar pyjama
  B: "#6b3b1c", // shoes
};

const FRAMES = {
  run1: [
    "....WWWWW....",
    "...WWWWWWW...",
    "...WSSSSSS...",
    "..WKGKSKGK...",
    "..WSSSSSSSS..",
    "...WwwwwwS...",
    "...WWWWWWW...",
    "....WWWWW....",
    "...CVVCVVC...",
    "..CCVvCvVCC..",
    ".SCCVVCVVCCS.",
    ".S.CVVCVVC.S.",
    "...CCCCCCC...",
    "..PPP..PPP...",
    ".PPP....PPP..",
    "BBB......BBB.",
  ],
  run2: [
    "....WWWWW....",
    "...WWWWWWW...",
    "...WSSSSSS...",
    "..WKGKSKGK...",
    "..WSSSSSSSS..",
    "...WwwwwwS...",
    "...WWWWWWW...",
    "....WWWWW....",
    "...CVVCVVC...",
    "...CVvCvVC...",
    "..SCVVCVVCS..",
    "..SCVVCVVCS..",
    "...CCCCCCC...",
    "....PP.PP....",
    "....PP.PP....",
    "...BBB.BBB...",
  ],
  jump: [
    "S...WWWWW...S",
    "S..WWWWWWW..S",
    "C..WSSSSSS..C",
    "C.WKGKSKGK..C",
    "C.WSSSSSSSS.C",
    "C..WwwwwwS..C",
    "CC.WWWWWWW.CC",
    ".CC.WWWWW.CC.",
    "..CCVVCVVCC..",
    "...CVvCvVC...",
    "...CVVCVVC...",
    "...CCCCCCC...",
    "..PPPPPPPPP..",
    ".PPP....PPP..",
    ".BBB....BBB..",
    "........BBBB.",
  ],
};

// Pre-render each frame once (instead of ~150 fillRects per frame)
const PIX = 3;
const SPRITE_W = 13 * PIX;
const SPRITE_H = 16 * PIX;
const SPRITES = {};
for (const name in FRAMES) {
  const c = makeCanvas(SPRITE_W, SPRITE_H);
  const g = c.getContext("2d");
  FRAMES[name].forEach((row, r) => {
    for (let col = 0; col < row.length; col++) {
      const ch = row[col];
      if (ch === ".") continue;
      g.fillStyle = PAL[ch];
      g.fillRect(col * PIX, r * PIX, PIX, PIX);
    }
  });
  SPRITES[name] = c;
}
function drawSprite(name, x, y, h = SPRITE_H) {
  ctx.drawImage(SPRITES[name], Math.round(x), Math.round(y), SPRITE_W, Math.round(h));
}

// ---------- Image cache for emoji and text (drawing text every frame is slow on phones) ----------
const imgCache = new Map();
const scratch = makeCanvas(4, 4).getContext("2d");
function cached(key, build) {
  let c = imgCache.get(key);
  if (!c) {
    if (imgCache.size > 400) imgCache.clear();
    c = build();
    imgCache.set(key, c);
  }
  return c;
}
function emojiImg(ch, size) {
  return cached(`e|${size}|${ch}`, () => {
    const c = makeCanvas(size * 1.5, size * 1.5);
    const g = c.getContext("2d");
    g.font = `${size}px ${EMOJI_FONT}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(ch, c.width / 2, c.height / 2);
    return c;
  });
}
function drawEmoji(ch, size, cx, cy) {
  const c = emojiImg(ch, size);
  ctx.drawImage(c, Math.round(cx - c.width / 2), Math.round(cy - c.height / 2));
}
function textImg(str, size, color, stroke) {
  return cached(`t|${size}|${color}|${stroke}|${str}`, () => {
    const font = `bold ${size}px ${UI_FONT}`;
    scratch.font = font;
    const pad = stroke + 3;
    const c = makeCanvas(scratch.measureText(str).width + pad * 2, size * 1.5 + pad * 2);
    const g = c.getContext("2d");
    g.font = font;
    g.textBaseline = "middle";
    g.lineJoin = "round";
    if (stroke) {
      g.lineWidth = stroke;
      g.strokeStyle = "#000";
      g.strokeText(str, pad, c.height / 2);
    }
    g.fillStyle = color;
    g.fillText(str, pad, c.height / 2);
    return c;
  });
}
// y is the text baseline, like ctx.fillText
function text(str, x, y, size = 20, color = "#fff", align = "left", stroke = 5) {
  const c = textImg(str, size, color, stroke);
  const dx = align === "center" ? c.width / 2 : align === "right" ? c.width - stroke - 3 : stroke + 3;
  ctx.drawImage(c, Math.round(x - dx), Math.round(y - size * 0.35 - c.height / 2));
}
function labelImg(str, bg) {
  return cached(`l|${bg}|${str}`, () => {
    const font = `bold 11px ${UI_FONT}`;
    scratch.font = font;
    const w = scratch.measureText(str).width + 8;
    const c = makeCanvas(w, 14);
    const g = c.getContext("2d");
    g.fillStyle = bg;
    g.fillRect(0, 0, c.width, 14);
    g.font = font;
    g.fillStyle = "#fff";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(str, c.width / 2, 7.5);
    return c;
  });
}

// ---------- Pre-rendered background layers ----------
const BG = (() => {
  const sky = makeCanvas(W, GROUND_Y);
  let g = sky.getContext("2d");
  const grad = g.createLinearGradient(0, 0, 0, GROUND_Y);
  grad.addColorStop(0, "#5c94fc");
  grad.addColorStop(1, "#a8d8ff");
  g.fillStyle = grad;
  g.fillRect(0, 0, W, GROUND_Y);
  g.fillStyle = "#fff3a0";
  g.beginPath(); g.arc(820, 70, 34, 0, Math.PI * 2); g.fill();

  const cloud = makeCanvas(100, 64);
  g = cloud.getContext("2d");
  g.fillStyle = "#fff";
  g.beginPath();
  g.arc(20, 40, 20, 0, Math.PI * 2);
  g.arc(44, 30, 26, 0, Math.PI * 2);
  g.arc(72, 40, 20, 0, Math.PI * 2);
  g.fill();

  // Office-building skyline, one seamless 960px tile
  const city = makeCanvas(960, 170);
  g = city.getContext("2d");
  [120, 150, 100, 140, 165, 110].forEach((h, i) => {
    const x = i * 160;
    g.fillStyle = "#7f9cc4";
    g.fillRect(x, 170 - h, 90, h);
    g.fillStyle = "#c7dbf5";
    for (let wy = 180 - h; wy < 156; wy += 18)
      for (let wx = x + 10; wx < x + 80; wx += 22) g.fillRect(wx, wy, 10, 9);
  });

  const hills = makeCanvas(800, 60);
  g = hills.getContext("2d");
  g.fillStyle = "#3fae49";
  for (const cx of [150, 550]) {
    g.beginPath();
    g.ellipse(cx, 60, 140, 60, 0, Math.PI, 0);
    g.fill();
  }

  // Brick ground, 40px wider than the screen so it can scroll
  const ground = makeCanvas(W + 40, H - GROUND_Y);
  g = ground.getContext("2d");
  g.fillStyle = "#c8662b";
  g.fillRect(0, 0, ground.width, ground.height);
  g.fillStyle = "#6fcf3a";
  g.fillRect(0, 0, ground.width, 8);
  g.strokeStyle = "#7a3510";
  g.lineWidth = 2;
  g.beginPath();
  for (let row = 0; row < 4; row++) {
    const y = 8 + row * 20;
    g.moveTo(0, y); g.lineTo(ground.width, y);
    for (let x = (row % 2) * 20; x < ground.width; x += 40) { g.moveTo(x, y); g.lineTo(x, y + 20); }
  }
  g.stroke();

  const paper = makeCanvas(14, 18);
  g = paper.getContext("2d");
  g.fillStyle = "#f4f4f4";
  g.fillRect(0, 0, 14, 18);
  g.fillStyle = "#999";
  g.fillRect(2, 4, 10, 1.5);
  g.fillRect(2, 8, 10, 1.5);
  g.fillRect(2, 12, 7, 1.5);

  return { sky, cloud, city, hills, ground, paper };
})();

// ---------- Sound effects (Web Audio, no files needed) ----------
let actx = null;
let muted = localStorage.getItem("rfr-muted") === "1";
function audio() {
  if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
  if (actx.state === "suspended") actx.resume();
  return actx;
}
function tone(freq, dur, type = "square", vol = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const a = audio();
  const t = a.currentTime + delay;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}
const noiseBuffers = {};
function noise(dur, vol = 0.2, delay = 0) {
  if (muted) return;
  const a = audio();
  const t = a.currentTime + delay;
  let buf = noiseBuffers[dur];
  if (!buf) {
    buf = noiseBuffers[dur] = a.createBuffer(1, Math.floor(a.sampleRate * dur), a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const src = a.createBufferSource();
  src.buffer = buf;
  const f = a.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.value = 1200;
  const g = a.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(f).connect(g).connect(a.destination);
  src.start(t);
}
function arp(notes, step = 0.07, type = "square", vol = 0.1, last = 0.2) {
  notes.forEach((n, i) => tone(n, i === notes.length - 1 ? last : step, type, vol, null, i * step));
}
const SFX = {
  start: () => arp([392, 523, 659, 784], 0.08, "square", 0.1, 0.3),
  jump: () => tone(300, 0.15, "square", 0.1, 700),
  jump2: () => tone(480, 0.15, "square", 0.1, 1100),
  duck: () => tone(400, 0.1, "square", 0.07, 180),
  hit: () => { noise(0.3, 0.3); tone(220, 0.35, "sawtooth", 0.14, 55); },
  dodge: () => tone(1046, 0.05, "triangle", 0.05),
  coin: () => { tone(988, 0.08, "square", 0.09); tone(1319, 0.25, "square", 0.09, null, 0.08); },
  chai: () => arp([523, 659, 784, 1047, 1319], 0.06, "square", 0.09, 0.25),
  shield: () => arp([392, 523, 659, 784, 1047, 784, 1047], 0.07, "triangle", 0.14, 0.35),
  block: () => tone(500, 0.15, "triangle", 0.14, 1400),
  warn: () => tone(140, 0.12, "square", 0.07),
  pause: () => tone(660, 0.08, "square", 0.08),
  over: () => arp([523, 494, 466, 440, 392, 330, 262], 0.12, "sawtooth", 0.1, 0.6),
  best: () => arp([523, 659, 784, 1047, 784, 1047, 1319], 0.1, "square", 0.1, 0.5),
};

// ---------- Voice memes ----------
// Drop your own clips in sounds/ (powerup.mp3, hit.mp3, gameover.mp3) to use them.
// If a clip is missing: lines with `say` fall back to text-to-speech,
// and hit falls back to the built-in chiptune crash.
const VOICE = {
  hit: { file: "sounds/hit.mp3" },
  powerup: { file: "sounds/powerup.mp3", say: "मित्रों!", rate: 0.9, pitch: 0.8 },
  gameover: { file: "sounds/gameover.mp3", say: "लवडे भोज्यम!", rate: 0.85, pitch: 0.7 },
};
for (const v of Object.values(VOICE)) {
  v.audio = new Audio(v.file);
  v.audio.preload = "auto";
  v.audio.setAttribute("playsinline", "");
  v.failed = false;
  v.audio.addEventListener("error", () => { v.failed = true; }, { once: true });
}
// Mobile browsers (iOS Safari especially) only allow audio that was first
// started from a tap. On the first touch/key, play every clip silently once.
let audioUnlocked = false;
function unlockAudio() {
  if (audioUnlocked) return;
  audioUnlocked = true;
  audio();
  for (const v of Object.values(VOICE)) {
    if (v.failed) continue;
    v.audio.muted = true;
    v.audio.play().then(() => {
      v.audio.pause();
      v.audio.currentTime = 0;
      v.audio.muted = false;
    }).catch(() => { v.audio.muted = false; });
  }
  if (window.speechSynthesis) speechSynthesis.getVoices();
}
addEventListener("pointerdown", unlockAudio, { capture: true });
addEventListener("keydown", unlockAudio, { capture: true });

function hindiVoice() {
  const voices = window.speechSynthesis ? speechSynthesis.getVoices() : [];
  return voices.find((v) => v.lang === "hi-IN") || voices.find((v) => v.lang.startsWith("hi")) || voices.find((v) => v.lang === "en-IN") || null;
}
// Plays a clip; if it's missing or can't play, runs the fallback
// (text-to-speech for lines with `say`, or the given function).
function voice(name, fallback) {
  if (muted) return;
  const v = VOICE[name];
  const fb = () => (fallback ? fallback() : speak(v));
  if (v.failed) { fb(); return; }
  try {
    v.audio.currentTime = 0;
  } catch (e) { /* not loaded yet */ }
  v.audio.play().catch(() => { v.failed = true; fb(); });
}
function speak(v) {
  if (!v.say || !window.speechSynthesis) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(v.say);
  const hv = hindiVoice();
  if (hv) u.voice = hv;
  u.lang = hv ? hv.lang : "hi-IN";
  u.rate = v.rate;
  u.pitch = v.pitch;
  u.volume = 1;
  speechSynthesis.speak(u);
}

function updateMuteUI() {
  document.querySelectorAll("[data-mute]").forEach((el) => {
    el.textContent = muted ? el.dataset.off : el.dataset.on;
  });
}
function toggleMute() {
  muted = !muted;
  localStorage.setItem("rfr-muted", muted ? "1" : "0");
  updateMuteUI();
  if (!muted) tone(880, 0.08, "square", 0.08);
}

// ---------- Content ----------
const GROUND_OBS = [
  { icon: "🎤", label: "PRESS CONFERENCE" },
  { icon: "⛽", label: "FUEL PRICES" },
  { icon: "📉", label: "UNEMPLOYMENT" },
  { icon: "🧅", label: "ONION PRICES" },
  { icon: "🏛️", label: "PARLIAMENT DEBATE" },
  { icon: "📋", label: "RTI REQUEST" },
  { icon: "🌾", label: "FARMERS' DEMANDS" },
];
const AIR_OBS = [
  { icon: "❓", label: "JOURNALIST'S QUESTION" },
  { icon: "📢", label: "OPPOSITION" },
  { icon: "📊", label: "GDP DATA" },
  { icon: "💸", label: "INFLATION" },
  { icon: "🗞️", label: "TOUGH INTERVIEW" },
];
const HIT_QUIPS = [
  "A journalist asked a follow-up!",
  "The opposition demands a debate!",
  "Petrol crossed ₹100 again!",
  "Unscripted question incoming!",
  "Parliament session has started!",
  "Someone filed an RTI!",
  "Youth asking about jobs!",
  "Live interview, no teleprompter!",
];
const DODGE_QUIPS = [
  "Mitron... next question!",
  "Discuss in Mann Ki Baat!",
  "Achhe din aane wale hain!",
  "Previous government's fault!",
  "Main toh fakir aadmi hoon!",
  "Jhola utha ke chal dunga!",
  "No questions, only speeches!",
  "Foreign trip time! ✈️",
];
const PICKUPS = [
  { icon: "🍵", kind: "chai", weight: 3 },     // sprint
  { icon: "🍬", kind: "melody", weight: 5 },   // +5 points
  { icon: "🗳️", kind: "evm", weight: 1.3 },    // 5 s shield
  { icon: "👜", kind: "jhola", weight: 0.8 },  // clears the screen
];
const PICKUP_INFO = [
  ["🍵", "CHAI", "Sprint away from the cloud"],
  ["🍬", "MELODY", "+5 points"],
  ["🗳️", "EVM", "5-second shield"],
  ["👜", "JHOLA", "Clears the road (rare)"],
];
const FATES = [
  "hold a press conference",
  "answer questions in Parliament",
  "explain the GDP numbers",
  "take an unscripted interview",
  "reply to that RTI",
];

// ---------- Tutorial ----------
const TUT = [
  { title: isTouch ? "TAP anywhere to JUMP" : "Press SPACE (or ↑) to JUMP", hint: "tap", goal: "jump" },
  { title: isTouch ? "TAP again mid-air to DOUBLE JUMP" : "Press SPACE again mid-air to DOUBLE JUMP", hint: "tap2", goal: "double" },
  { title: isTouch ? "SWIPE DOWN to DUCK" : "Hold ↓ (or S) to DUCK", sub: isTouch ? "Keep your finger down to stay ducked" : "", hint: "swipe", goal: "duck" },
  { title: "Jump over chores on the ground!", sub: isTouch ? "Tap to jump" : "Space to jump", spawn: "ground", hint: "tap", goal: "pass" },
  { title: "Duck under flying questions!", sub: isTouch ? "Swipe down and hold" : "Hold ↓", spawn: "air", hint: "swipe", goal: "pass" },
  { title: "Grab power-ups! Try the chai", spawn: "pickup", goal: "pickup", panel: true },
  { title: "Hits push you back toward the cloud.", sub: "If it catches ModiJi, it's game over!", goal: "start", last: true },
];
const tutorialDone = () => localStorage.getItem("rfr-tutorial-done") === "1";

// ---------- State ----------
let state;
let best = +(localStorage.getItem("rfr-best") || 0);

function reset() {
  state = {
    mode: "title", // title | play | paused | over
    t: 0,
    speed: 6,
    dist: 0,
    points: 0,
    player: { x: 300, y: GROUND_Y - 48, vy: 0, jumps: 0, duck: false, anim: 0, hurt: 0, boost: 0, shield: 0 },
    targetX: 300,
    chaserX: 40, // right edge of the responsibility cloud
    obstacles: [],
    pickups: [],
    particles: [],
    popups: [],
    spawnIn: 60,
    pickIn: 120,
    shake: 0,
    tut: null,
    papers: Array.from({ length: 14 }, () => ({ a: Math.random() * 6.28, r: 30 + Math.random() * 60, s: 0.02 + Math.random() * 0.04 })),
  };
}
reset();

function syncBodyClass() {
  document.body.classList.toggle("in-tut", !!state.tut);
}
function startGame() {
  reset();
  state.mode = "play";
  SFX.start();
  syncBodyClass();
}
function startTutorial() {
  reset();
  state.mode = "play";
  state.tut = { step: 0, stepT: 0, doneT: 0, spawnT: 30 };
  SFX.start();
  syncBodyClass();
}
function finishTutorial() {
  localStorage.setItem("rfr-tutorial-done", "1");
  startGame();
}

// ---------- Helpers ----------
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[(Math.random() * arr.length) | 0];
function weighted(list) {
  const total = list.reduce((s, i) => s + i.weight, 0);
  let r = Math.random() * total;
  for (const i of list) { if ((r -= i.weight) < 0) return i; }
  return list[0];
}
function popup(str, x, y, color = "#fff", size = 18, align = "left") {
  state.popups.push({ text: str, x, y, color, size, align, life: 80 });
}
function burst(x, y, color, n = 12) {
  for (let i = 0; i < n && state.particles.length < 160; i++) {
    state.particles.push({ x, y, vx: rand(-3, 3), vy: rand(-4, 1), life: rand(20, 40), color });
  }
}
function vibrate(p) { if (navigator.vibrate) navigator.vibrate(p); }
function playerBox() {
  const p = state.player;
  if (p.duck && p.y >= GROUND_Y - 48) return { x: p.x + 6, y: GROUND_Y - 26, w: 28, h: 26 };
  return { x: p.x + 6, y: p.y + 4, w: 28, h: 44 };
}
const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

function spawnObstacle(air, def, big = false) {
  if (air) {
    state.obstacles.push({ ...def, air: true, x: W + 40, y: GROUND_Y - 78, w: 40, h: 36, bob: Math.random() * 6 });
  } else {
    state.obstacles.push({ ...def, air: false, x: W + 40, y: GROUND_Y - (big ? 62 : 42), w: big ? 52 : 40, h: big ? 62 : 42, big });
  }
}
function spawnPickup(def, y) {
  state.pickups.push({ ...def, x: W + 40, y, w: 30, h: 30 });
}

// ---------- Input: keyboard ----------
const keys = {};
function jump() {
  const s = state;
  if (s.mode === "title") { if (isTouch && !tutorialDone()) startTutorial(); else startGame(); return; }
  if (s.mode === "over") { if (now() - s.overAt > 700) startGame(); return; }
  if (s.mode === "paused") { togglePause("play"); return; }
  if (s.mode !== "play") return;
  if (s.tut && TUT[s.tut.step].last) { if (s.tut.stepT > 50) finishTutorial(); return; }
  const p = s.player;
  if (p.jumps < 2) {
    p.vy = p.jumps === 0 ? -13 : -11;
    p.jumps++;
    p.jumps === 1 ? SFX.jump() : SFX.jump2();
    burst(p.x + 18, p.y + 48, "#fff", 6);
    tutEvent(p.jumps === 1 ? "jump" : "double");
  }
}
function togglePause(force) {
  if (state.mode !== "play" && state.mode !== "paused") return;
  const next = force || (state.mode === "play" ? "paused" : "play");
  if (next === state.mode) return;
  state.mode = next;
  SFX.pause();
}
addEventListener("keydown", (e) => {
  if (["Space", "ArrowUp", "ArrowDown", "KeyW", "KeyS"].includes(e.code)) e.preventDefault();
  if (keys[e.code]) return;
  keys[e.code] = true;
  if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") jump();
  if (e.code === "KeyP") togglePause();
  if (e.code === "KeyM") toggleMute();
  if (e.code === "KeyT" && !state.tut && state.mode !== "play") startTutorial();
  if (e.code === "Escape" && state.tut) finishTutorial();
});
addEventListener("keyup", (e) => { keys[e.code] = false; });
// Auto-pause when the phone locks, the tab is hidden, or a call comes in
document.addEventListener("visibilitychange", () => { if (document.hidden) togglePause("paused"); });
addEventListener("blur", () => togglePause("paused"));

// ---------- Input: touch gestures (tap = jump, swipe down = duck) ----------
const SWIPE_PX = 24;   // finger travel that counts as a swipe
const HOLD_MS = 150;   // finger held still this long = jump (no need to lift)
let gesture = null;
let duckHold = false;
let duckUntil = 0;
addEventListener("pointerdown", (e) => {
  if (e.target.closest && e.target.closest("button, #rotate")) return;
  if (e.pointerType === "mouse") { if (e.target === canvas) jump(); return; }
  e.preventDefault();
  const s = state;
  if (s.mode !== "play" || (s.tut && TUT[s.tut.step].last)) { jump(); return; }
  if (gesture) { jump(); return; } // a second finger always jumps instantly
  gesture = { id: e.pointerId, x: e.clientX, y: e.clientY, t: now(), decided: false };
}, { passive: false });
addEventListener("pointermove", (e) => {
  if (!gesture || e.pointerId !== gesture.id || gesture.decided) return;
  const dx = e.clientX - gesture.x;
  const dy = e.clientY - gesture.y;
  if (dy > SWIPE_PX && dy > Math.abs(dx)) { gesture.decided = true; duckHold = true; }
  else if (dy < -SWIPE_PX && -dy > Math.abs(dx)) { gesture.decided = true; jump(); }
});
function endGesture(e) {
  if (!gesture || e.pointerId !== gesture.id) return;
  if (!gesture.decided && e.type === "pointerup") jump();
  if (duckHold) { duckHold = false; duckUntil = now() + 300; } // a quick flick still ducks briefly
  gesture = null;
}
addEventListener("pointerup", endGesture);
addEventListener("pointercancel", endGesture);
function checkHold() {
  if (gesture && !gesture.decided && now() - gesture.t > HOLD_MS) { gesture.decided = true; jump(); }
}

// ---------- Tutorial logic ----------
function tutEvent(ev) {
  const t = state.tut;
  if (!t || t.doneT) return;
  if (TUT[t.step].goal !== ev) return;
  t.doneT = 50;
  popup(pick(["NICE!", "SHABASH!", "PERFECT!", "BADHIYA!"]), W / 2, 200, "#7dff7d", 32, "center");
  SFX.coin();
}
function tutUpdate() {
  const s = state;
  const t = s.tut;
  t.stepT++;
  if (t.doneT && --t.doneT === 0) {
    t.step++;
    t.stepT = 0;
    t.spawnT = 20;
  }
  const step = TUT[t.step];
  if (step.spawn && !t.doneT && !s.obstacles.length && !s.pickups.length && --t.spawnT <= 0) {
    if (step.spawn === "ground") spawnObstacle(false, GROUND_OBS[0]);
    if (step.spawn === "air") spawnObstacle(true, AIR_OBS[0]);
    if (step.spawn === "pickup") spawnPickup(PICKUPS[0], GROUND_Y - 62);
    t.spawnT = 40;
  }
}

// ---------- Update ----------
function gameOver() {
  const s = state;
  s.mode = "over";
  s.overAt = now();
  vibrate([80, 60, 160]);
  SFX.over();
  setTimeout(() => voice("gameover"), 350);
  s.shake = 25;
  const score = Math.floor(s.dist / 400) + s.points;
  if (score > best) {
    best = score;
    localStorage.setItem("rfr-best", best);
    s.newBest = true;
    setTimeout(SFX.best, 1000);
  }
}

function update() {
  const s = state;
  const p = s.player;
  s.t++;
  updateFx();
  if (s.mode !== "play") { p.anim += 0.15; return; }

  const tut = s.tut;
  if (tut) tutUpdate();
  s.speed = tut ? 5.5 : Math.min(15, 6 + s.t / 900);
  const spd = s.speed * (p.boost > 0 ? 1.35 : 1);
  s.dist += spd;

  // Player physics
  const wasDuck = p.duck;
  p.duck = !!(keys.ArrowDown || keys.KeyS || duckHold || now() < duckUntil);
  if (p.duck && !wasDuck) { SFX.duck(); tutEvent("duck"); }
  const onGround = p.y >= GROUND_Y - 48;
  p.vy += p.duck && !onGround ? 1.6 : 0.65; // fast-fall when ducking mid-air
  p.y += p.vy;
  if (p.y >= GROUND_Y - 48) { p.y = GROUND_Y - 48; p.vy = 0; p.jumps = 0; }
  p.anim += spd * 0.03;
  if (p.hurt > 0) p.hurt--;
  if (p.boost > 0) p.boost--;
  if (p.shield > 0) p.shield--;

  // Player drifts toward target x; chai pushes target right
  s.targetX = Math.min(420, s.targetX + (p.boost > 0 ? 1.2 : 0.08));
  p.x += (s.targetX - p.x) * 0.06;

  if (!tut) {
    // Responsibilities creep forward, faster as time goes on
    s.chaserX += 0.05 + s.t / 60000;
    if (p.boost > 0) s.chaserX -= 0.6;
    s.chaserX = Math.max(30, s.chaserX);
    if (p.x - s.chaserX < 75 && s.t % 30 === 0) SFX.warn();
    if (p.x + 8 < s.chaserX) { gameOver(); return; }

    if (--s.spawnIn <= 0) {
      const air = s.t > 400 && Math.random() < 0.35;
      if (air) spawnObstacle(true, pick(AIR_OBS));
      else spawnObstacle(false, pick(GROUND_OBS), Math.random() < 0.25 && s.t > 900);
      s.spawnIn = Math.max(38, rand(70, 120) - s.t / 120);
    }
    if (--s.pickIn <= 0) {
      spawnPickup(weighted(PICKUPS), rand(GROUND_Y - 170, GROUND_Y - 40));
      s.pickIn = rand(90, 200);
    }
  }

  const box = playerBox();
  for (const o of s.obstacles) {
    o.x -= spd;
    if (o.air) o.y = GROUND_Y - 78 + Math.sin(s.t * 0.1 + o.bob) * 4;
    const ob = { x: o.x + 4, y: o.y + 4, w: o.w - 8, h: o.h - 8 };
    if (!o.hit && overlap(box, ob)) {
      o.hit = true;
      if (p.shield > 0) {
        popup("EVM SAYS: NO PROBLEM!", o.x - 50, o.y - 10, "#7dff7d");
        SFX.block();
        burst(o.x + 20, o.y + 20, "#7dff7d", 16);
        o.gone = true;
      } else if (tut) {
        p.hurt = 40;
        SFX.hit();
        vibrate(40);
        popup("Oops! Try again", W / 2, 200, "#ff6b6b", 26, "center");
        o.gone = true;
        tut.spawnT = 50;
      } else if (p.hurt <= 0) {
        p.hurt = 60;
        voice("hit", SFX.hit);
        s.targetX -= 70;
        p.x -= 30;
        s.chaserX += 25;
        s.shake = 12;
        vibrate(60);
        popup(pick(HIT_QUIPS), Math.max(20, p.x - 60), p.y - 30, "#ff6b6b", 16);
        burst(p.x + 18, p.y + 24, "#ff6b6b", 14);
      }
    }
    if (!o.hit && !o.passed && o.x + o.w < p.x) {
      o.passed = true;
      s.points += 1;
      SFX.dodge();
      tutEvent("pass");
      if (!tut && Math.random() < 0.3) popup(pick(DODGE_QUIPS), p.x, p.y - 30, "#ffe066", 15);
    }
  }
  s.obstacles = s.obstacles.filter((o) => o.x > -80 && !o.gone);

  for (const k of s.pickups) {
    k.x -= spd;
    if (overlap(box, k)) {
      k.gone = true;
      burst(k.x + 15, k.y + 15, "#ffe066", 10);
      voice("powerup");
      tutEvent("pickup");
      if (k.kind === "chai") { p.boost = 150; popup("CHAI POWER SPRINT!", k.x - 30, k.y - 10, "#ffb347"); SFX.chai(); }
      if (k.kind === "melody") { s.points += 5; popup("+5 MELODI! 🍬", k.x - 30, k.y - 10, "#ff8fd1", 15); SFX.coin(); }
      if (k.kind === "evm") { p.shield = 300; popup("EVM POWER: UNBEATABLE!", k.x - 60, k.y - 10, "#7dff7d"); SFX.shield(); }
      if (k.kind === "jhola") {
        for (const o of s.obstacles) {
          if (o.x < W && o.x > p.x) { o.gone = true; burst(o.x + 20, o.y + 20, "#ff9933", 12); s.points += 2; }
        }
        s.chaserX = Math.max(30, s.chaserX - 60);
        s.shake = 8;
        popup("JHOLA UTHA KE CHAL DIYA!", k.x - 90, k.y - 10, "#ff9933", 17);
        SFX.chai();
      }
    }
  }
  s.pickups = s.pickups.filter((k) => k.x > -50 && !k.gone);

  // Dust while running
  if (p.y >= GROUND_Y - 48 && s.t % 6 === 0 && s.particles.length < 160) {
    s.particles.push({ x: p.x + 4, y: GROUND_Y - 2, vx: -2, vy: -0.5, life: 18, color: "#c9a877" });
  }
}

function updateFx() {
  const s = state;
  for (const q of s.particles) { q.x += q.vx; q.y += q.vy; q.vy += 0.2; q.life--; }
  if (s.particles.length) s.particles = s.particles.filter((q) => q.life > 0);
  for (const q of s.popups) { q.y -= 0.6; q.life--; }
  if (s.popups.length) s.popups = s.popups.filter((q) => q.life > 0);
  if (s.shake > 0) s.shake--;
  for (const pp of s.papers) pp.a += pp.s;
}

// ---------- Drawing ----------
function drawBackground() {
  const d = state.dist;
  ctx.drawImage(BG.sky, 0, 0);

  const cOff = (d * 0.1) % (W + 200);
  for (let i = 0; i < 4; i++) {
    const x = ((i * 300 - cOff) % (W + 200) + W + 200) % (W + 200) - 100;
    ctx.drawImage(BG.cloud, Math.round(x - 20), 50 + (i % 2) * 40 - 40);
  }

  const bOff = Math.round((d * 0.25) % 960);
  ctx.drawImage(BG.city, -bOff, GROUND_Y - 170);
  ctx.drawImage(BG.city, 960 - bOff, GROUND_Y - 170);

  const hOff = Math.round((d * 0.5) % 800);
  for (let x = -hOff; x < W; x += 800) ctx.drawImage(BG.hills, x, GROUND_Y - 60);

  ctx.drawImage(BG.ground, -Math.round(d % 40), GROUND_Y);
}

function drawChaser() {
  const s = state;
  const edge = s.chaserX;
  const cy = GROUND_Y - 110;
  const wob = Math.sin(s.t * 0.08) * 6;

  // Dark storm mass
  ctx.fillStyle = "#2b2140";
  ctx.beginPath();
  ctx.moveTo(-10, 0);
  for (let y = 0; y <= GROUND_Y; y += 20) {
    const bulge = Math.sin(y * 0.05 + s.t * 0.1) * 12 + (y > 80 && y < GROUND_Y - 20 ? 30 : 0);
    ctx.lineTo(edge + bulge + wob - 30, y);
  }
  ctx.lineTo(-10, GROUND_Y);
  ctx.closePath();
  ctx.fill();

  // Swirling paperwork
  for (const pp of s.papers) {
    const x = edge - 40 + Math.cos(pp.a) * pp.r * 0.6;
    const y = cy + Math.sin(pp.a) * pp.r;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(pp.a);
    ctx.drawImage(BG.paper, -7, -9);
    ctx.restore();
  }

  // Angry eyes
  const ex = edge - 20 + wob;
  ctx.fillStyle = "#ff3b3b";
  ctx.beginPath(); ctx.ellipse(ex - 26, cy - 20, 10, 7, 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(ex, cy - 20, 10, 7, -0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#000";
  ctx.fillRect(ex - 28, cy - 22, 5, 5);
  ctx.fillRect(ex - 2, cy - 22, 5, 5);
  ctx.strokeStyle = "#ff3b3b";
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < 5; i++) ctx.lineTo(ex - 34 + i * 9, cy + 10 + (i % 2 ? 8 : 0));
  ctx.stroke();

  // Label
  ctx.save();
  ctx.translate(Math.max(28, edge - 70), GROUND_Y - 30);
  ctx.rotate(-Math.PI / 2);
  text("RESPONSIBILITIES", 0, -18, 15, "#ff6b6b", "left", 0);
  text("MODIJI RUNS FROM", 0, 0, 15, "#ff6b6b", "left", 0);
  ctx.restore();
}

function drawPlayer() {
  const p = state.player;
  if (p.hurt > 0 && Math.floor(p.hurt / 4) % 2 === 0) return; // blink
  const onGround = p.y >= GROUND_Y - 48;
  let frame = !onGround ? "jump" : Math.floor(p.anim) % 2 ? "run1" : "run2";
  if (state.mode === "title") frame = Math.floor(p.anim) % 2 ? "run1" : "run2";
  const ducking = p.duck && onGround;

  if (p.boost > 0) {
    for (let i = 1; i <= 3; i++) {
      ctx.globalAlpha = 0.15 * (4 - i);
      drawSprite(frame, p.x - i * 12, p.y);
    }
    ctx.globalAlpha = 1;
  }
  if (ducking) drawSprite("run2", p.x, GROUND_Y - 30, 30);
  else drawSprite(frame, p.x, p.y);

  if (p.shield > 0) {
    ctx.strokeStyle = `rgba(125,255,125,${p.shield < 60 && state.t % 10 < 5 ? 0.2 : 0.8})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x + 20, ducking ? GROUND_Y - 15 : p.y + 24, 34, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawObstacles() {
  for (const o of state.obstacles) {
    drawEmoji(o.icon, o.big ? 50 : 36, o.x + o.w / 2, o.y + o.h / 2 + 2);
    const lbl = labelImg(o.label, o.air ? "#2b2140" : "#000");
    ctx.drawImage(lbl, Math.round(o.x + o.w / 2 - lbl.width / 2), Math.round(o.y - 16));
  }
  for (const k of state.pickups) {
    const bob = Math.sin(state.t * 0.12 + k.x * 0.05) * 4;
    drawEmoji(k.icon, 28, k.x + 15, k.y + 15 + bob);
  }
}

function drawFx() {
  for (const q of state.particles) {
    ctx.fillStyle = q.color;
    ctx.globalAlpha = Math.min(1, q.life / 20);
    ctx.fillRect(q.x, q.y, 4, 4);
  }
  for (const q of state.popups) {
    ctx.globalAlpha = Math.min(1, q.life / 30);
    text(q.text, q.x, q.y, q.size, q.color, q.align, 4);
  }
  ctx.globalAlpha = 1;
}

function drawHUD() {
  const s = state;
  const days = Math.floor(s.dist / 400);
  text(`DAYS AVOIDED: ${days}`, W - 20, 32, 18, "#fff", "right");
  text(`MELODY POINTS: ${s.points}`, W - 20, 56, 18, "#9be7ff", "right");
  text(`BEST: ${best}`, W - 20, 80, 14, "#ffe066", "right");

  // Danger meter: gap between ModiJi and his responsibilities
  const gap = Math.max(0, s.player.x - s.chaserX);
  const pct = Math.min(1, gap / 300);
  ctx.fillStyle = "#000";
  ctx.fillRect(W / 2 - 102, 14, 204, 18);
  ctx.fillStyle = pct > 0.5 ? "#5fd35f" : pct > 0.25 ? "#ffcc33" : "#ff4040";
  ctx.fillRect(W / 2 - 100, 16, 200 * pct, 14);
  text("FREEDOM", W / 2, 48, 12, "#fff", "center");

  if (s.player.boost > 0) text("🍵 CHAI SPRINT", W / 2 - 100, 70, 13, "#ffb347");
  if (s.player.shield > 0) text(`🗳️ EVM SHIELD ${Math.ceil(s.player.shield / 60)}s`, W / 2 + 10, 70, 13, "#7dff7d");
}

// Animated finger / key showing what to do
function drawGestureHint(kind) {
  const k = (state.t % 60) / 60;
  const cx = 640;
  const cy = 190;
  if (!isTouch) {
    const key = kind === "swipe" ? "↓" : "SPACE";
    const press = k < 0.25 ? 4 : 0;
    const w = key === "SPACE" ? 120 : 50;
    ctx.fillStyle = "#222";
    ctx.fillRect(cx - w / 2, cy - 18 + 6, w, 40);
    ctx.fillStyle = "#eee";
    ctx.fillRect(cx - w / 2, cy - 18 + press, w, 36);
    text(key, cx, cy + 6 + press, 18, "#222", "center", 0);
    if (kind === "tap2") text("×2", cx + w / 2 + 12, cy + 8, 20, "#ffe066", "left", 4);
    return;
  }
  if (kind === "swipe") {
    const y = cy - 30 + k * 80;
    ctx.globalAlpha = 1 - k * 0.6;
    ctx.strokeStyle = "rgba(255,255,255,.8)";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 40);
    ctx.lineTo(cx, y);
    ctx.stroke();
    drawEmoji("👆", 48, cx + 6, y + 26);
    ctx.globalAlpha = 1;
    text("SWIPE ↓", cx + 44, cy + 10, 20, "#ffe066", "left", 4);
    return;
  }
  // tap / double tap ripple
  const phase = kind === "tap2" ? (k * 2) % 1 : k;
  ctx.strokeStyle = `rgba(255,255,255,${1 - phase})`;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 10 + phase * 30, 0, Math.PI * 2);
  ctx.stroke();
  const lift = phase < 0.3 ? (0.3 - phase) * 30 : 0;
  drawEmoji("👆", 48, cx + 8, cy + 32 - lift);
  text(kind === "tap2" ? "TAP TAP" : "TAP", cx + 44, cy + 10, 20, "#ffe066", "left", 4);
}

function drawTutorial() {
  const t = state.tut;
  const step = TUT[t.step];

  // Banner (kept clear of the corner buttons on the left and SKIP on the right)
  const bx = isTouch ? 230 : 150;
  const bw = isTouch ? 610 : 660;
  const mid = bx + bw / 2;
  ctx.fillStyle = "rgba(0,0,0,.6)";
  ctx.fillRect(bx, 10, bw, step.sub ? 82 : 60);
  text(`HOW TO PLAY · ${t.step + 1}/${TUT.length}`, mid, 28, 13, "#ff9933", "center", 3);
  text(step.title, mid, 56, 20, "#fff", "center", 4);
  if (step.sub) text(step.sub, mid, 80, 15, "#ffe066", "center", 3);

  if (step.hint && !t.doneT) drawGestureHint(step.hint);

  if (step.panel) {
    const x = W / 2 - 200;
    const y = 112;
    ctx.fillStyle = "rgba(0,0,0,.55)";
    ctx.fillRect(x, y, 400, 136);
    PICKUP_INFO.forEach(([icon, name, desc], i) => {
      const ry = y + 22 + i * 30;
      drawEmoji(icon, 22, x + 26, ry);
      text(name, x + 48, ry + 6, 15, "#ffe066", "left", 3);
      text(desc, x + 140, ry + 6, 14, "#fff", "left", 3);
    });
  }

  if (step.last && t.stepT > 50 && Math.floor(state.t / 30) % 2) {
    text(isTouch ? "TAP TO START FOR REAL!" : "PRESS SPACE TO START FOR REAL!", W / 2, 190, 28, "#7dff7d", "center");
  }
}

function drawOverlay() {
  const s = state;
  if (s.mode === "title") {
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fillRect(0, 0, W, H);
    text("RUNNING FROM", W / 2, 120, 40, "#fff", "center");
    text("RESPONSIBILITIES", W / 2, 162, 48, "#ff9933", "center");
    text("— ModiJi Edition —", W / 2, 192, 18, "#7dff7d", "center");
    text("Jump over press conferences. Duck journalists' questions.", W / 2, 225, 16, "#fff", "center");
    if (Math.floor(s.t / 30) % 2) text(isTouch ? "TAP TO START" : "PRESS SPACE OR CLICK TO START", W / 2, 275, 22, "#ffe066", "center");
    if (isTouch) {
      text(tutorialDone() ? "Tap = jump  ·  Swipe down = duck  ·  ? = tutorial" : "A quick tutorial will show you how to play", W / 2, 308, 14, "#9be7ff", "center", 4);
    } else {
      text("Press T for a quick tutorial", W / 2, 308, 14, "#9be7ff", "center", 4);
    }
    if (best) text(`BEST: ${best}`, W / 2, 334, 16, "#9be7ff", "center");
  } else if (s.mode === "paused") {
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.fillRect(0, 0, W, H);
    text("PAUSED", W / 2, 180, 44, "#fff", "center");
    text("(Another foreign trip, probably.)", W / 2, 220, 16, "#ccc", "center");
    text(isTouch ? "TAP TO RESUME" : "PRESS P TO RESUME", W / 2, 270, 20, "#ffe066", "center");
  } else if (s.mode === "over") {
    const days = Math.floor(s.dist / 400);
    ctx.fillStyle = "rgba(20,10,30,0.75)";
    ctx.fillRect(0, 0, W, H);
    text("CAUGHT!", W / 2, 105, 54, "#ff4040", "center");
    text(`ModiJi dodged accountability for ${days} days`, W / 2, 150, 20, "#fff", "center");
    text(`and collected ${s.points} melody points.`, W / 2, 176, 20, "#fff", "center");
    text(`SCORE: ${days + s.points}`, W / 2, 220, 28, "#ffe066", "center");
    if (s.newBest) text("NEW RECORD! 56-INCH PERFORMANCE!", W / 2, 252, 16, "#7dff7d", "center");
    text(`Now he has to ${s.fate || (s.fate = pick(FATES))}!`, W / 2, 290, 18, "#ccc", "center");
    if (now() - s.overAt > 700 && Math.floor(s.t / 30) % 2)
      text(isTouch ? "TAP TO RUN AWAY AGAIN" : "PRESS SPACE TO RUN AWAY AGAIN", W / 2, 340, 20, "#ffe066", "center");
  }
}

function render() {
  const s = state;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (s.shake > 0) ctx.translate(Math.round(rand(-s.shake, s.shake) * 0.5), Math.round(rand(-s.shake, s.shake) * 0.5));
  drawBackground();
  drawObstacles();
  drawPlayer();
  drawChaser();
  drawFx();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (s.mode !== "title") s.tut ? drawTutorial() : drawHUD();
  drawOverlay();
}

// ---------- Loop: fixed 60 updates/sec; only redraw when something updated ----------
const STEP = 1000 / 60;
let last = now();
let acc = 0;
function loop(t) {
  acc += Math.min(100, t - last);
  last = t;
  if (state.mode === "play") checkHold();
  let stepped = false;
  while (acc >= STEP) {
    if (state.mode !== "paused") update();
    else state.t++;
    acc -= STEP;
    stepped = true;
  }
  if (stepped) render();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
