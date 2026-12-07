// Running From Responsibilities — ModiJi Edition (satire)
// An endless runner: a pixel-art ModiJi caricature flees the responsibilities he runs from.

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const W = canvas.width;
const H = canvas.height;
const GROUND_Y = 340;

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
function noise(dur, vol = 0.2, delay = 0) {
  if (muted) return;
  const a = audio();
  const t = a.currentTime + delay;
  const buf = a.createBuffer(1, Math.floor(a.sampleRate * dur), a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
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
if (window.speechSynthesis) speechSynthesis.onvoiceschanged = () => {};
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

const PIX = 3; // size of a sprite pixel
function drawSprite(frame, x, y, squashY = 1, flash = false) {
  const rows = FRAMES[frame];
  const ph = PIX * squashY;
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      if (ch === ".") continue;
      ctx.fillStyle = flash ? "#fff" : PAL[ch];
      ctx.fillRect(Math.round(x + c * PIX), Math.round(y + r * ph), PIX, Math.ceil(ph));
    }
  }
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
const FATES = [
  "hold a press conference",
  "answer questions in Parliament",
  "explain the GDP numbers",
  "take an unscripted interview",
  "reply to that RTI",
];

// ---------- State ----------
let state, best = +(localStorage.getItem("rfr-best") || 0);

function reset() {
  state = {
    mode: "title",      // title | play | paused | over
    t: 0,
    speed: 6,
    dist: 0,
    points: 0,
    player: { x: 300, y: GROUND_Y - 48, vy: 0, jumps: 0, duck: false, anim: 0, hurt: 0, boost: 0, shield: 0 },
    targetX: 300,
    chaserX: 40,        // right edge of the responsibility blob
    obstacles: [],
    pickups: [],
    particles: [],
    popups: [],
    spawnIn: 60,
    pickIn: 120,
    shake: 0,
    papers: Array.from({ length: 14 }, () => ({ a: Math.random() * 6.28, r: 30 + Math.random() * 60, s: 0.02 + Math.random() * 0.04 })),
  };
}
reset();

// ---------- Input ----------
const keys = {};
const isTouch = matchMedia("(pointer: coarse)").matches || "ontouchstart" in window;
function jump() {
  if (state.mode === "title") { startGame(); return; }
  if (state.mode === "over") {
    if (performance.now() - state.overAt > 700) startGame(); // avoid instant accidental restarts
    return;
  }
  if (state.mode !== "play") return;
  const p = state.player;
  if (p.jumps < 2) {
    p.vy = p.jumps === 0 ? -13 : -11;
    p.jumps++;
    p.jumps === 1 ? SFX.jump() : SFX.jump2();
    burst(p.x + 18, p.y + 48, "#fff", 6);
  }
}
function startGame() {
  reset();
  state.mode = "play";
  SFX.start();
}
addEventListener("keydown", (e) => {
  if (["Space", "ArrowUp", "ArrowDown", "KeyW", "KeyS"].includes(e.code)) e.preventDefault();
  if (keys[e.code]) return;
  keys[e.code] = true;
  if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") jump();
  if (e.code === "KeyP") togglePause();
  if (e.code === "KeyM") toggleMute();
});
function togglePause(force) {
  if (state.mode !== "play" && state.mode !== "paused") return;
  const next = force || (state.mode === "play" ? "paused" : "play");
  if (next === state.mode) return;
  state.mode = next;
  SFX.pause();
}
// Auto-pause when the phone locks, the tab is hidden, or a call comes in
document.addEventListener("visibilitychange", () => { if (document.hidden) togglePause("paused"); });
addEventListener("blur", () => togglePause("paused"));
addEventListener("keyup", (e) => { keys[e.code] = false; });

// Touch: tap anywhere on the game to jump (or resume if paused);
// the on-screen DUCK button (index.html) sets touchDuck while held.
let touchDuck = false;
canvas.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  if (state.mode === "paused") { togglePause("play"); return; }
  jump();
});
function setTouchDuck(on) { touchDuck = on; }
addEventListener("pointerup", () => { touchDuck = false; });
addEventListener("pointercancel", () => { touchDuck = false; });

// ---------- Helpers ----------
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[(Math.random() * arr.length) | 0];
function weighted(list) {
  const total = list.reduce((s, i) => s + i.weight, 0);
  let r = Math.random() * total;
  for (const i of list) { if ((r -= i.weight) < 0) return i; }
  return list[0];
}
function popup(text, x, y, color = "#fff", size = 18) {
  state.popups.push({ text, x, y, color, size, life: 80 });
}
function burst(x, y, color, n = 12) {
  for (let i = 0; i < n; i++) {
    state.particles.push({ x, y, vx: rand(-3, 3), vy: rand(-4, 1), life: rand(20, 40), color });
  }
}
function playerBox() {
  const p = state.player;
  if (p.duck && p.y >= GROUND_Y - 48) return { x: p.x + 6, y: GROUND_Y - 26, w: 28, h: 26 };
  return { x: p.x + 6, y: p.y + 4, w: 28, h: 44 };
}
const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

// ---------- Update ----------
function update() {
  state.t++;
  const s = state;
  const p = s.player;

  if (s.mode !== "play") {
    p.anim += 0.15;
    return;
  }

  s.speed = Math.min(15, 6 + s.t / 900);
  const spd = s.speed * (p.boost > 0 ? 1.35 : 1);
  s.dist += spd;

  // Player physics
  p.duck = !!(keys.ArrowDown || keys.KeyS || touchDuck);
  p.vy += p.duck && p.y < GROUND_Y - 48 ? 1.6 : 0.65; // fast-fall when ducking midair
  p.y += p.vy;
  if (p.y >= GROUND_Y - 48) { p.y = GROUND_Y - 48; p.vy = 0; p.jumps = 0; }
  p.anim += spd * 0.03;
  if (p.hurt > 0) p.hurt--;
  if (p.boost > 0) p.boost--;
  if (p.shield > 0) p.shield--;

  // Player drifts toward target x; coffee pushes target right
  s.targetX = Math.min(420, s.targetX + (p.boost > 0 ? 1.2 : 0.08));
  p.x += (s.targetX - p.x) * 0.06;

  // Responsibilities creep forward, faster as time goes on
  s.chaserX += 0.05 + s.t / 60000;
  if (p.boost > 0) s.chaserX -= 0.6;
  s.chaserX = Math.max(30, s.chaserX);
  if (p.x - s.chaserX < 75 && s.t % 30 === 0) SFX.warn();

  if (p.x + 8 < s.chaserX) {
    s.mode = "over";
    s.overAt = performance.now();
    if (navigator.vibrate) navigator.vibrate([80, 60, 160]);
    SFX.over();
    setTimeout(() => voice("gameover"), 350);
    s.shake = 25;
    const days = Math.floor(s.dist / 400);
    const score = days + s.points;
    if (score > best) { best = score; localStorage.setItem("rfr-best", best); s.newBest = true; setTimeout(SFX.best, 1000); }
    return;
  }

  // Spawn obstacles
  if (--s.spawnIn <= 0) {
    const air = s.t > 400 && Math.random() < 0.35;
    if (air) {
      const o = pick(AIR_OBS);
      s.obstacles.push({ ...o, air: true, x: W + 40, y: GROUND_Y - 78, w: 40, h: 36, bob: Math.random() * 6 });
    } else {
      const o = pick(GROUND_OBS);
      const big = Math.random() < 0.25 && s.t > 900;
      s.obstacles.push({ ...o, air: false, x: W + 40, y: GROUND_Y - (big ? 62 : 42), w: big ? 52 : 40, h: big ? 62 : 42, big });
    }
    s.spawnIn = Math.max(38, rand(70, 120) - s.t / 120);
  }
  if (--s.pickIn <= 0) {
    const k = weighted(PICKUPS);
    s.pickups.push({ ...k, x: W + 40, y: rand(GROUND_Y - 170, GROUND_Y - 40), w: 30, h: 30 });
    s.pickIn = rand(90, 200);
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
      } else if (p.hurt <= 0) {
        p.hurt = 60;
        voice("hit", SFX.hit);
        s.targetX -= 70;
        p.x -= 30;
        s.chaserX += 25;
        s.shake = 12;
        if (navigator.vibrate) navigator.vibrate(60);
        popup(pick(HIT_QUIPS), Math.max(20, p.x - 60), p.y - 30, "#ff6b6b", 16);
        burst(p.x + 18, p.y + 24, "#ff6b6b", 14);
      }
    }
    if (!o.hit && !o.passed && o.x + o.w < p.x) {
      o.passed = true;
      s.points += 1;
      SFX.dodge();
      if (Math.random() < 0.3) popup(pick(DODGE_QUIPS), p.x, p.y - 30, "#ffe066", 15);
    }
  }
  s.obstacles = s.obstacles.filter((o) => o.x > -80 && !o.gone);

  for (const k of s.pickups) {
    k.x -= spd;
    if (overlap(box, k)) {
      k.gone = true;
      burst(k.x + 15, k.y + 15, "#ffe066", 10);
      voice("powerup");
      if (k.kind === "chai") { p.boost = 150; popup("CHAI POWER SPRINT!", k.x - 30, k.y - 10, "#ffb347"); SFX.chai(); }
      if (k.kind === "melody") { s.points += 5; popup("+5 MELODI! 🍬", k.x - 30, k.y - 10, "#ff8fd1", 15); SFX.coin(); }
      if (k.kind === "evm") { p.shield = 300; popup("EVM POWER: UNBEATABLE!", k.x - 60, k.y - 10, "#7dff7d"); SFX.shield(); }
      if (k.kind === "jhola") {
        for (const o of s.obstacles) { if (o.x < W && o.x > p.x) { o.gone = true; burst(o.x + 20, o.y + 20, "#ff9933", 12); s.points += 2; } }
        s.chaserX = Math.max(30, s.chaserX - 60);
        s.shake = 8;
        popup("JHOLA UTHA KE CHAL DIYA!", k.x - 90, k.y - 10, "#ff9933", 17);
        SFX.chai();
      }
    }
  }
  s.pickups = s.pickups.filter((k) => k.x > -50 && !k.gone);

  // Dust while running
  if (p.y >= GROUND_Y - 48 && s.t % 6 === 0) {
    s.particles.push({ x: p.x + 4, y: GROUND_Y - 2, vx: -2, vy: -0.5, life: 18, color: "#c9a877" });
  }
}

function updateFx() {
  const s = state;
  for (const q of s.particles) { q.x += q.vx; q.y += q.vy; q.vy += 0.2; q.life--; }
  s.particles = s.particles.filter((q) => q.life > 0);
  for (const q of s.popups) { q.y -= 0.6; q.life--; }
  s.popups = s.popups.filter((q) => q.life > 0);
  if (s.shake > 0) s.shake--;
  for (const pp of s.papers) pp.a += pp.s;
}

// ---------- Drawing ----------
function drawBackground() {
  const s = state;
  const g = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  g.addColorStop(0, "#5c94fc");
  g.addColorStop(1, "#a8d8ff");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, GROUND_Y);

  // Sun that looks a bit too cheerful
  ctx.fillStyle = "#fff3a0";
  ctx.beginPath(); ctx.arc(820, 70, 34, 0, Math.PI * 2); ctx.fill();

  // Clouds
  const cOff = (s.dist * 0.1) % (W + 200);
  ctx.fillStyle = "#fff";
  for (let i = 0; i < 4; i++) {
    const x = ((i * 300 - cOff) % (W + 200) + W + 200) % (W + 200) - 100;
    const y = 50 + (i % 2) * 40;
    cloud(x, y);
  }

  // Distant office buildings (the enemy's home)
  const bOff = (s.dist * 0.25) % 160;
  for (let i = -1; i < 8; i++) {
    const x = i * 160 - bOff;
    const h = 90 + ((i * 53 + Math.floor(s.dist * 0.25 / 160) * 37) % 70 + 70) % 70;
    ctx.fillStyle = "#7f9cc4";
    ctx.fillRect(x, GROUND_Y - h, 90, h);
    ctx.fillStyle = "#c7dbf5";
    for (let wy = GROUND_Y - h + 10; wy < GROUND_Y - 14; wy += 18)
      for (let wx = x + 10; wx < x + 80; wx += 22) ctx.fillRect(wx, wy, 10, 9);
  }

  // Green hills
  const hOff = (s.dist * 0.5) % 400;
  ctx.fillStyle = "#3fae49";
  for (let i = -1; i < 4; i++) {
    const x = i * 400 - hOff;
    ctx.beginPath();
    ctx.ellipse(x + 150, GROUND_Y, 140, 60, 0, Math.PI, 0);
    ctx.fill();
  }

  // Ground: brick tiles
  ctx.fillStyle = "#c8662b";
  ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
  ctx.fillStyle = "#6fcf3a";
  ctx.fillRect(0, GROUND_Y, W, 8);
  const tOff = s.dist % 40;
  ctx.strokeStyle = "#7a3510";
  ctx.lineWidth = 2;
  for (let row = 0; row < 4; row++) {
    const y = GROUND_Y + 8 + row * 20;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    for (let x = -tOff + (row % 2) * 20; x < W; x += 40) {
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 20); ctx.stroke();
    }
  }
}

function cloud(x, y) {
  ctx.beginPath();
  ctx.arc(x, y, 20, 0, Math.PI * 2);
  ctx.arc(x + 24, y - 10, 26, 0, Math.PI * 2);
  ctx.arc(x + 52, y, 20, 0, Math.PI * 2);
  ctx.fill();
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
    ctx.fillStyle = "#f4f4f4";
    ctx.fillRect(-7, -9, 14, 18);
    ctx.fillStyle = "#999";
    ctx.fillRect(-5, -5, 10, 1.5);
    ctx.fillRect(-5, -1, 10, 1.5);
    ctx.fillRect(-5, 3, 7, 1.5);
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
  // Mouth
  ctx.strokeStyle = "#ff3b3b";
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < 5; i++) ctx.lineTo(ex - 34 + i * 9, cy + 10 + (i % 2 ? 8 : 0));
  ctx.stroke();

  // Label
  ctx.save();
  ctx.translate(Math.max(28, edge - 70), GROUND_Y - 30);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = "#ff6b6b";
  ctx.font = "bold 15px Courier New";
  ctx.fillText("RESPONSIBILITIES", 0, -18);
  ctx.fillText("MODIJI RUNS FROM", 0, 0);
  ctx.restore();
}

function drawPlayer() {
  const p = state.player;
  if (p.hurt > 0 && Math.floor(p.hurt / 4) % 2 === 0) return; // blink
  const onGround = p.y >= GROUND_Y - 48;
  let frame = !onGround ? "jump" : Math.floor(p.anim) % 2 ? "run1" : "run2";
  if (state.mode === "title") frame = Math.floor(p.anim) % 2 ? "run1" : "run2";

  if (p.boost > 0) {
    for (let i = 1; i <= 3; i++) {
      ctx.globalAlpha = 0.15 * (4 - i);
      drawSprite(frame, p.x - i * 12, p.y);
    }
    ctx.globalAlpha = 1;
  }
  if (p.duck && onGround) drawSprite("run2", p.x, GROUND_Y - 30, 30 / 48);
  else drawSprite(frame, p.x, p.y);

  if (p.shield > 0) {
    ctx.strokeStyle = `rgba(125,255,125,${p.shield < 60 && state.t % 10 < 5 ? 0.2 : 0.8})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x + 20, (p.duck && onGround ? GROUND_Y - 15 : p.y + 24), 34, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawObstacles() {
  ctx.textAlign = "center";
  for (const o of state.obstacles) {
    ctx.font = `${o.big ? 50 : 36}px serif`;
    ctx.textBaseline = "middle";
    ctx.fillText(o.icon, o.x + o.w / 2, o.y + o.h / 2 + 2);
    ctx.font = "bold 11px Courier New";
    ctx.textBaseline = "alphabetic";
    const label = o.label;
    const lw = ctx.measureText(label).width + 8;
    ctx.fillStyle = o.air ? "#2b2140" : "#000";
    ctx.fillRect(o.x + o.w / 2 - lw / 2, o.y - 16, lw, 14);
    ctx.fillStyle = "#fff";
    ctx.fillText(label, o.x + o.w / 2, o.y - 5);
  }
  for (const k of state.pickups) {
    ctx.font = "28px serif";
    ctx.textBaseline = "middle";
    const bob = Math.sin(state.t * 0.12 + k.x * 0.05) * 4;
    ctx.fillText(k.icon, k.x + 15, k.y + 15 + bob);
  }
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
}

function drawFx() {
  for (const q of state.particles) {
    ctx.fillStyle = q.color;
    ctx.globalAlpha = Math.min(1, q.life / 20);
    ctx.fillRect(q.x, q.y, 4, 4);
  }
  ctx.globalAlpha = 1;
  for (const q of state.popups) {
    ctx.globalAlpha = Math.min(1, q.life / 30);
    ctx.font = `bold ${q.size}px Courier New`;
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#000";
    ctx.strokeText(q.text, q.x, q.y);
    ctx.fillStyle = q.color;
    ctx.fillText(q.text, q.x, q.y);
  }
  ctx.globalAlpha = 1;
}

function text(str, x, y, size = 20, color = "#fff", align = "left") {
  ctx.font = `bold ${size}px Courier New`;
  ctx.textAlign = align;
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#000";
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
  ctx.textAlign = "left";
}

function drawHUD() {
  const s = state;
  const days = Math.floor(s.dist / 400);
  text(`DAYS AVOIDED: ${days}`, W - 20, 32, 18, "#fff", "right");
  text(`MELODY POINTS: ${s.points}`, W - 20, 56, 18, "#9be7ff", "right");
  text(`BEST: ${best}`, W - 20, 80, 14, "#ffe066", "right");

  // Danger meter: gap between you and your responsibilities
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

function drawOverlay() {
  const s = state;
  if (s.mode === "title") {
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fillRect(0, 0, W, H);
    text("RUNNING FROM", W / 2, 120, 40, "#fff", "center");
    text("RESPONSIBILITIES", W / 2, 162, 48, "#ff9933", "center");
    text("— ModiJi Edition —", W / 2, 192, 18, "#7dff7d", "center");
    text("Jump over press conferences. Duck journalists' questions.", W / 2, 225, 16, "#fff", "center");
    if (Math.floor(s.t / 30) % 2) text(isTouch ? "TAP TO START" : "PRESS SPACE OR TAP TO START", W / 2, 275, 22, "#ffe066", "center");
    if (best) text(`BEST: ${best}`, W / 2, 305, 16, "#9be7ff", "center");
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
    if (performance.now() - s.overAt > 700 && Math.floor(s.t / 30) % 2)
      text(isTouch ? "TAP TO RUN AWAY AGAIN" : "PRESS SPACE TO RUN AWAY AGAIN", W / 2, 340, 20, "#ffe066", "center");
  }
}

function render() {
  const s = state;
  ctx.save();
  if (s.shake > 0) ctx.translate(rand(-s.shake, s.shake) * 0.5, rand(-s.shake, s.shake) * 0.5);
  drawBackground();
  drawObstacles();
  drawPlayer();
  drawChaser();
  drawFx();
  ctx.restore();
  if (s.mode !== "title") drawHUD();
  drawOverlay();
}

// ---------- Loop (fixed 60 updates/sec) ----------
let last = performance.now(), acc = 0;
function loop(now) {
  acc += Math.min(100, now - last);
  last = now;
  while (acc >= 1000 / 60) {
    if (state.mode !== "paused") { update(); updateFx(); } else state.t++;
    acc -= 1000 / 60;
  }
  render();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
