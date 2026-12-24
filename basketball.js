/* Arcane Cup — Fantasy Basketball (Landscape Arcane Hoops) */
(() => {
'use strict';

// Lock screen to landscape (horizontal) immediately for maximum court space
function lockLandscape() {
  try { if (window.AndroidOrientation && window.AndroidOrientation.setLandscape) window.AndroidOrientation.setLandscape(); } catch (_) {}
  try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); } catch (_) {}
}
function returnTo(url) {
  try { if (window.AndroidOrientation && window.AndroidOrientation.setPortrait) window.AndroidOrientation.setPortrait(); } catch (_) {}
  try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('portrait').catch(() => {}); } catch (_) {}
  window.location.href = url;
}
lockLandscape();

// ---------------------------------------------------------------- shared Arcane Cup settings
const Shared = (typeof window !== 'undefined' && window.ArcaneShared) || null;
function trackEvent(name, props, category, screen) {
  try {
    if (typeof window !== 'undefined' && window.ArcaneSupabase && typeof window.ArcaneSupabase.track === 'function') {
      window.ArcaneSupabase.track(name, props, category, screen);
    }
  } catch (_) {}
}
const SETTINGS_KEY = Shared ? Shared.SETTINGS_KEY : 'arcaneCup.settings.v2';
const DEFAULT_SETTINGS = Shared ? Shared.DEFAULT_SETTINGS : {
  sound: true, music: true, vibrate: true, difficulty: 'normal', minutes: 2, goalTarget: 5,
  stickSide: 'left', ctrlSize: 'medium',
  homeTeam: 'wizards', awayTeam: 'necromancers', stage: 'emerald', sport: 'basketball',
  teamSize: 3, teamSizeSet: false,
};
const TEAM_SIZE_KEYS = ['teamSize', 'players', 'playersPerTeam', 'numPlayers', 'rosterSize', 'teamPlayers', 'playersPerSide', 'teamCount', 'numTeam', 'teams', 'squadSize'];
const settings = Shared ? Shared.loadSettings({ sport: 'basketball' }) : { ...DEFAULT_SETTINGS };
  if (!Shared) {
  let teamSizeProvided = false;
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null');
    if (saved && typeof saved === 'object') {
      for (const k in DEFAULT_SETTINGS) {
        if (typeof saved[k] === typeof DEFAULT_SETTINGS[k]) settings[k] = saved[k];
      }
      if (saved.teamSizeSet === true) teamSizeProvided = true;
      for (const k of TEAM_SIZE_KEYS) {
        if (k === 'teamSize') continue;
        if (typeof saved[k] === 'number' && [2, 3, 5].includes(saved[k])) { settings.teamSize = saved[k]; teamSizeProvided = true; break; }
      }
    }
  } catch (_) {}
  if (!teamSizeProvided) settings.teamSize = 3;
  else if (![2, 3, 5].includes(settings.teamSize)) settings.teamSize = 3;
}

const TARGET_POINTS = { 3: 11, 5: 15, 9: 21 }[settings.goalTarget] || 15;

// ---------------------------------------------------------------- shared career & cup state
const CAREER_KEY = 'arcaneCup.career.v1';
const CUP_KEY = 'arcaneCup.cup.v1';
const DIFF_RANK = { '': 0, easy: 1, normal: 2, hard: 3 };
let aiRewardDifficulty = settings.difficulty;
const CUP_TAGS = ['QF', 'SF', 'FINAL'];
const isCupMatch = typeof window !== 'undefined' && window.location && window.location.search && window.location.search.includes('cup=1');
let cup = null;
try {
  const savedCup = JSON.parse(localStorage.getItem(CUP_KEY) || 'null');
  if (isCupMatch && savedCup && savedCup.active && savedCup.status === 'active') cup = savedCup;
} catch (_) {}

function recordHoopsCareer(won, pts, threes) {
  trackEvent('match_end', {
    sport: 'basketball',
    mode: cup && cup.active ? 'cup' : 'friendly',
    homeTeam: settings.homeTeam,
    awayTeam: settings.awayTeam,
    stage: settings.stage,
    difficulty: settings.difficulty,
    homeScore: hostScore,
    awayScore: awayScore,
    won,
    threes,
  }, 'gameplay', 'basketball_match');
  if (Shared) {
    const c = Shared.loadCareer();
    Shared.recordCareerMatch(c, {
      sport: 'basketball', won, score: pts, threes,
      homeTeam: settings.homeTeam, difficulty: settings.difficulty,
    });
    if (cup && cup.active) {
      Shared.advanceCupRound(cup, c, `${hostScore} - ${awayScore}`, won);
      Shared.saveCup(cup);
    }
    Shared.saveCareer(c);
    if (typeof Shared.loadMeta === 'function' && typeof Shared.awardMatchRewards === 'function') {
      const m = Shared.loadMeta();
      Shared.awardMatchRewards(m, {
        sport: 'basketball', won, draw: false,
        homeScore: hostScore, awayScore: awayScore,
        aiDifficulty: aiRewardDifficulty,
        cupWon: !!(cup && cup.active && cup.status === 'won'),
      });
    }
    return;
  }
  const def = {
    matches: 0, wins: 0, goals: 0, streak: 0, bestStreak: 0, cupsWon: 0,
    hoopsMatches: 0, hoopsWins: 0, hoopsPoints: 0, hoopsThrees: 0, hoopsCupsWon: 0,
    dualCupsWon: 0, bestDiff: '',
    factionPlays: { wizards: 0, necromancers: 0, elves: 0, barbarians: 0 },
  };
  let c = { ...def, factionPlays: { ...def.factionPlays } };
  try {
    const saved = JSON.parse(localStorage.getItem(CAREER_KEY) || 'null');
    if (saved && typeof saved === 'object') {
      c = { ...def, ...saved, factionPlays: { ...def.factionPlays, ...(saved.factionPlays || {}) } };
    }
  } catch (_) {}
  c.hoopsMatches = (c.hoopsMatches || 0) + 1;
  c.hoopsPoints = (c.hoopsPoints || 0) + pts;
  c.hoopsThrees = (c.hoopsThrees || 0) + threes;
  c.factionPlays[settings.homeTeam] = (c.factionPlays[settings.homeTeam] || 0) + 1;
  if (won) {
    c.hoopsWins = (c.hoopsWins || 0) + 1;
    c.streak = (c.streak || 0) + 1;
    if (c.streak > (c.bestStreak || 0)) c.bestStreak = c.streak;
    if (DIFF_RANK[settings.difficulty] > DIFF_RANK[c.bestDiff || '']) c.bestDiff = settings.difficulty;
  } else {
    c.streak = 0;
  }
  if (cup && cup.active) {
    cup.results[cup.round] = { score: `${hostScore} - ${awayScore}`, won };
    if (won) {
      cup.round++;
      if (cup.round >= 3) {
        cup.status = 'won';
        if (cup.mode === 'dual') c.dualCupsWon = (c.dualCupsWon || 0) + 1;
        else c.hoopsCupsWon = (c.hoopsCupsWon || 0) + 1;
      }
    } else {
      cup.status = 'lost';
    }
    try { localStorage.setItem(CUP_KEY, JSON.stringify(cup)); } catch (_) {}
  }
  try { localStorage.setItem(CAREER_KEY, JSON.stringify(c)); } catch (_) {}
}

// ---------------------------------------------------------------- factions & stages (matching Football!)
const FACTIONS = {
  wizards: {
    id: 'wizards', name: 'WIZARDS', short: 'Wizards', sprite: 'characters/wizard.png?v=sculpt2', spriteAnchor: 0.50,
    portrait: 'portraits/wizards.png', spellName: 'Arcane Nova',
    colorA: '#3b6cff', colorB: '#7fe3ff', bg1: 'rgba(47,84,190,.62)', bg2: 'rgba(20,32,86,.30)', text: '#cfe2ff',
    speed: 0.78, threePoint: 0.88, midRange: 0.92, dunk: 0.66, steal: 0.70, block: 0.74, rebound: 0.70, pass: 0.86,
    winLine: 'Arcane brilliance rules the court!',
  },
  necromancers: {
    id: 'necromancers', name: 'NECROMANCERS', short: 'Necromancers', sprite: 'characters/necro.png?v=sculpt2', spriteAnchor: 0.44,
    portrait: 'portraits/necromancers.png', spellName: 'Soul Hex',
    colorA: '#8a3bd6', colorB: '#e9a7ff', bg1: 'rgba(122,63,176,.62)', bg2: 'rgba(48,24,80,.30)', text: '#f0d5ff',
    speed: 0.92, threePoint: 0.78, midRange: 0.82, dunk: 0.62, steal: 0.96, block: 0.64, rebound: 0.62, pass: 0.94,
    winLine: 'Dark magic dominates the hardwood!',
  },
  elves: {
    id: 'elves', name: 'SYLVAN ELVES', short: 'Elves', sprite: 'characters/elf.png?v=sculpt2', spriteAnchor: 0.46,
    portrait: 'portraits/elves.png', spellName: 'Gale Step',
    colorA: '#22a06b', colorB: '#7affb8', bg1: 'rgba(32,148,96,.62)', bg2: 'rgba(14,58,40,.30)', text: '#d2ffe6',
    speed: 0.94, threePoint: 0.97, midRange: 0.92, dunk: 0.60, steal: 0.82, block: 0.58, rebound: 0.60, pass: 0.84,
    winLine: 'Swift as the wind — the Elves own the rim!',
  },
  barbarians: {
    id: 'barbarians', name: 'BARBARIANS', short: 'Barbarians', sprite: 'characters/barbarian.png?v=sculpt3', spriteAnchor: 0.44,
    portrait: 'portraits/barbarians.png', spellName: 'War Cry',
    colorA: '#d94b38', colorB: '#ffba6b', bg1: 'rgba(186,62,42,.62)', bg2: 'rgba(78,24,18,.30)', text: '#ffe0cc',
    speed: 0.72, threePoint: 0.44, midRange: 0.70, dunk: 0.98, steal: 0.62, block: 0.95, rebound: 0.96, pass: 0.60,
    winLine: 'Brute force shatters the backboard!',
  },
  avengers: {
    id: 'avengers', name: 'AVENGERS', short: 'Avengers', sprite: 'characters/cap.png',
    portrait: 'portraits/avengers.png', spellName: 'Assemble!',
    colorA: '#1f5cd1', colorB: '#ff4d4d', bg1: 'rgba(34,86,196,.62)', bg2: 'rgba(138,24,36,.32)', text: '#e3f0ff',
    speed: 0.88, threePoint: 0.82, midRange: 0.88, dunk: 0.92, steal: 0.86, block: 0.88, rebound: 0.84, pass: 0.90,
    winLine: "Earth's Mightiest Heroes rule the court!",
  },
  hogwarts: {
    id: 'hogwarts', name: 'HOGWARTS', short: 'Hogwarts', sprite: 'characters/harry.png',
    portrait: 'portraits/hogwarts.png', spellName: 'Expecto!',
    colorA: '#a61c2e', colorB: '#f5c542', bg1: 'rgba(156,28,46,.62)', bg2: 'rgba(92,58,18,.32)', text: '#fff0cc',
    speed: 0.86, threePoint: 0.92, midRange: 0.90, dunk: 0.72, steal: 0.84, block: 0.76, rebound: 0.74, pass: 0.92,
    winLine: 'Ten points to Gryffindor — Hogwarts rules the court!',
  },
};

const STAGES = {
  emerald: {
    id: 'emerald', name: 'Emerald Pitch', perk: 'Balanced Hardwood',
    bg: '#161b26', apron: '#22332a', floor: '#d49a56', plank: 'rgba(42,26,8,0.10)',
    paint: '#2c5e3b', line: 'rgba(255,255,255,0.92)', ambient: '#9cff9c',
    speedMult: 1.0, manaMult: 1.0, shotBonus: 0.0,
  },
  frost: {
    id: 'frost', name: 'Frostbite Glade', perk: 'Fast Ice Glide',
    bg: '#0f1b2e', apron: '#1b3554', floor: '#a8d5e5', plank: 'rgba(20,60,95,0.10)',
    paint: '#245885', line: 'rgba(240,252,255,0.95)', ambient: '#d9f6ff',
    speedMult: 1.10, manaMult: 1.0, shotBonus: 0.0,
  },
  crypt: {
    id: 'crypt', name: 'Obsidian Crypt', perk: '+20% Mana Regen',
    bg: '#110b1f', apron: '#241840', floor: '#564378', plank: 'rgba(10,4,22,0.16)',
    paint: '#2d1a4d', line: 'rgba(235,210,255,0.88)', ambient: '#d39bff',
    speedMult: 1.0, manaMult: 1.25, shotBonus: 0.0,
  },
  volcano: {
    id: 'volcano', name: 'Ember Caldera', perk: '+12% Shot Power',
    bg: '#1f0d0a', apron: '#401a12', floor: '#9c5434', plank: 'rgba(30,8,2,0.16)',
    paint: '#611d11', line: 'rgba(255,234,200,0.92)', ambient: '#ff9642',
    speedMult: 1.0, manaMult: 1.0, shotBonus: 0.10,
  },
};

const DIFFICULTIES = {
  easy:   { aiSpeed: 0.74, aiSteal: 0.22, aiBlock: 0.28, aiShot: -0.18, aiDec: 1.55 },
  normal: { aiSpeed: 0.92, aiSteal: 0.55, aiBlock: 0.58, aiShot: -0.04, aiDec: 1.12 },
  hard:   { aiSpeed: 1.06, aiSteal: 0.95, aiBlock: 0.92, aiShot:  0.08, aiDec: 0.85 },
};

const homeFac = FACTIONS[settings.homeTeam] || FACTIONS.wizards;
const awayFac = FACTIONS[settings.awayTeam] || FACTIONS.necromancers;
const stage = STAGES[settings.stage] || STAGES.emerald;
const baseDiffCfg = DIFFICULTIES[settings.difficulty] || DIFFICULTIES.normal;
const cupMult = (cup && cup.active) ? (cup.round >= 2 ? 1.06 : cup.round === 1 ? 1.03 : 1.0) : 1.0;
const diffCfg = cupMult === 1.0 ? baseDiffCfg : {
  aiSpeed: baseDiffCfg.aiSpeed * cupMult,
  aiSteal: baseDiffCfg.aiSteal * cupMult,
  aiBlock: baseDiffCfg.aiBlock * cupMult,
  aiShot: baseDiffCfg.aiShot + (cupMult - 1) * 0.8,
  aiDec: baseDiffCfg.aiDec / cupMult,
};

// ---------------------------------------------------------------- court dimensions (16:9 Landscape!)
const WORLD_W = 1280;
const WORLD_H = 720;
const COURT = {
  left: 118, right: 1162, top: 158, bottom: 696,
  hoopX: WORLD_W / 2, hoopY: 214,
  rimHeight: 74, rimRadius: 19,
  backboardY: 174, backboardHalfW: 66,
  threePtRadius: 318,
  paintLeft: 516, paintRight: 764, paintBottom: 378,
  freeThrowRadius: 72,
  matchDuration: settings.minutes * 60,
  otDuration: 30,
  shotClock: 20,
};

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
const isOutside3pt = (x, y) => dist(x, y, COURT.hoopX, COURT.hoopY) >= COURT.threePtRadius;
const clampCourt = (p) => {
  p.x = clamp(p.x, COURT.left + 28, COURT.right - 28);
  p.y = clamp(p.y, COURT.top + 30, COURT.bottom - 26);
};

// ---------------------------------------------------------------- audio & haptics
let audioCtx = null;
const bgm = (Shared && Shared.createMusicPlayer)
  ? Shared.createMusicPlayer({ main: 'bgm.mp3?v=3', victory: 'victory.mp3?v=2', defeat: 'defeat.mp3?v=1' })
  : null;
const hoopsGroove = (Shared && Shared.createHoopsMusic)
  ? Shared.createHoopsMusic(() => settings)
  : null;
if (hoopsGroove && settings.music !== false) {
  window.addEventListener('pointerdown', () => hoopsGroove.start(), { once: true });
}
const stadiumAudio = (Shared && Shared.createStadiumAudio)
  ? Shared.createStadiumAudio()
  : null;
const commentator = (Shared && Shared.createCommentator)
  ? Shared.createCommentator(ensureAudio)
  : null;
if (bgm) bgm.sync(settings.music !== false, true);
function jitter(pct = 0.08) {
  return 1 + (Math.random() * 2 - 1) * pct;
}
function ensureAudio() {
  if (!settings.sound) return null;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  } catch (_) { return null; }
}
function playTone(freq, dur = 0.1, type = 'triangle', vol = 0.12, vary = true, slide = 0, delay = 0) {
  const a = ensureAudio(); if (!a) return;
  try {
    const f = vary ? freq * jitter(0.08) : freq;
    const t0 = a.currentTime + delay;
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, vary ? slide * jitter(0.05) : slide), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g); g.connect(a.destination);
    o.start(t0); o.stop(t0 + dur + 0.03);
  } catch (_) {}
}
function noiseBurst(dur, fStart, fEnd, vol = 0.045, attack = 0.08, q = 1.3) {
  const a = ensureAudio(); if (!a) return;
  try {
    const len = Math.max(1, Math.floor(a.sampleRate * dur));
    const buf = a.createBuffer(1, len, a.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = a.createBufferSource();
    src.buffer = buf;
    const flt = a.createBiquadFilter();
    flt.type = 'bandpass';
    flt.Q.value = q;
    const t0 = a.currentTime;
    flt.frequency.setValueAtTime(fStart, t0);
    if (fEnd && fEnd !== fStart) flt.frequency.exponentialRampToValueAtTime(Math.max(40, fEnd), t0 + dur);
    const g = a.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(attack, dur * 0.5));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(flt); flt.connect(g); g.connect(a.destination);
    src.start(t0); src.stop(t0 + dur + 0.02);
  } catch (_) {}
}
function playCrowdSwell(dur = 0.8) {
  noiseBurst(dur, 480, 1250, 0.045, 0.2, 1.15);
}
function playCountdownTick(sec) {
  const urgent = sec <= 3;
  playTone(urgent ? 1180 : 880, 0.055, 'triangle', urgent ? 0.095 : 0.06, false, urgent ? 960 : 720);
}
function playFactionSpellSfx(fid) {
  if (fid === 'wizards') {
    playTone(1175, 0.22, 'sine', 0.08, true, 1320, 0);
    playTone(1568, 0.24, 'triangle', 0.065, true, 1760, 0.045);
    playTone(2093, 0.30, 'sine', 0.06, true, 2637, 0.09);
  } else if (fid === 'necromancers') {
    playTone(210, 0.42, 'sawtooth', 0.06, true, 72, 0);
    playTone(110, 0.46, 'sine', 0.08, true, 58, 0.03);
    playTone(540, 0.30, 'triangle', 0.04, true, 190, 0.05);
  } else if (fid === 'elves') {
    noiseBurst(0.28, 700, 2400, 0.07, 0.04, 1.8);
    playTone(680, 0.18, 'sine', 0.06, true, 1480, 0.02);
  } else if (fid === 'barbarians') {
    playTone(135, 0.34, 'sawtooth', 0.09, true, 48, 0);
    playTone(92, 0.38, 'square', 0.06, true, 40, 0.02);
    noiseBurst(0.32, 320, 140, 0.075, 0.03, 1.1);
  } else {
    playTone(760, 0.18, 'sawtooth', 0.12);
  }
}
const buzz = (ms) => {
  if (!settings.vibrate) return;
  try { if (navigator.vibrate) navigator.vibrate(ms); } catch (_) {}
};

// ---------------------------------------------------------------- sprites
const sprites = {};
for (const k of Object.keys(FACTIONS)) {
  const img = new Image();
  img.src = FACTIONS[k].sprite;
  sprites[k] = img;
}

// ---------------------------------------------------------------- DOM & theme
const $ = (id) => document.getElementById(id);
const cv = $('cv');
const ctx = cv.getContext('2d');
const shotMeterWrap = $('shotMeterWrap');
const shotMeterFill = $('shotMeterFill');
const pauseOverlay = $('pauseOverlay');
const endOverlay = $('endOverlay');

function applyThemeAndPrefs() {
  const b = document.body;
  b.classList.toggle('stick-right', settings.stickSide === 'right');
  b.classList.remove('size-small', 'size-medium', 'size-large');
  b.classList.add('size-' + settings.ctrlSize);

  const s = b.style;
  s.setProperty('--home-a', homeFac.colorA);
  s.setProperty('--home-b', homeFac.colorB);
  s.setProperty('--home-bg1', homeFac.bg1);
  s.setProperty('--home-bg2', homeFac.bg2);
  s.setProperty('--home-text', homeFac.text);
  s.setProperty('--away-a', awayFac.colorA);
  s.setProperty('--away-b', awayFac.colorB);
  s.setProperty('--away-bg1', awayFac.bg1);
  s.setProperty('--away-bg2', awayFac.bg2);
  s.setProperty('--away-text', awayFac.text);

  $('nameHome').textContent = homeFac.name;
  $('nameAway').textContent = awayFac.name;
  const cupPrefix = cup && CUP_TAGS[cup.round] ? `${CUP_TAGS[cup.round]} · ` : '';
  $('stagePill').textContent = `${cupPrefix}${stage.name}`;
  const hPort = `<img src="${homeFac.portrait}" alt="${homeFac.short}" draggable="false">`;
  const aPort = `<img src="${awayFac.portrait}" alt="${awayFac.short}" draggable="false">`;
  $('portraitHome').innerHTML = hPort;
  $('portraitAway').innerHTML = aPort;
  $('pauseHomePortrait').innerHTML = hPort;
  $('pauseAwayPortrait').innerHTML = aPort;
  $('endHomePortrait').innerHTML = hPort;
  $('endAwayPortrait').innerHTML = aPort;
}
applyThemeAndPrefs();

// ---------------------------------------------------------------- game state
let running = false;
let paused = false;
let phase = 'jumpBall';
let phaseTimer = 0;
let hostScore = 0;
let awayScore = 0;
let matchTime = COURT.matchDuration;
let shotClock = COURT.shotClock;
let isOvertime = false;
let lastCountdownSec = 11;
let offenseTeam = null;
let needsBallClear = false;
let bannerText = 'JUMP BALL!';
let hitStop = 0;
let stagePillTimer = 0;
let tGlobal = 0;
let shake = 0;

function showStagePill(dur = 3.5) {
  const el = $('stagePill');
  if (el) el.classList.remove('faded');
  stagePillTimer = dur;
}
let netSwish = 0;
let runeSpawnTimer = 8;

let players = [];
let callouts = [];
let particles = [];
let runes = [];
let ambient = Array.from({ length: 24 }, () => ({
  x: Math.random() * WORLD_W,
  y: Math.random() * WORLD_H,
  r: 1.5 + Math.random() * 2.5,
  vx: (Math.random() - 0.5) * 18,
  vy: stage.id === 'volcano' ? -(12 + Math.random() * 22) : (10 + Math.random() * 18),
  a: 0.25 + Math.random() * 0.45,
}));

const ball = {
  x: WORLD_W / 2, y: 360, vx: 0, vy: 0, z: 28, vz: 0,
  state: 'loose', holder: null, shooter: null, passTarget: null,
  sx: 0, sy: 0, tx: 0, ty: 0,
  flightTime: 0, flightDur: 0.6, peakZ: 140,
  willScore: false, points: 2, isDunk: false, dribblePhase: 0,
  trail: [],
};

// Input
const keys = new Set();
const touchMove = { x: 0, y: 0 };
let touchShootHeld = false;
let touchDriveHeld = false;

const getHuman = () => players.find((p) => p.isHuman) || null;
function setHumanControl(target) {
  if (!target || target.team !== 'host') return;
  for (const p of players) p.isHuman = (p.id === target.id);
}

function addCallout(text, color, x, y) {
  callouts.push({ text, color, x, y: y - 48, ttl: 1.35, maxTtl: 1.35 });
}

function spawnBurst(x, y, color, count = 16, speed = 150) {
  for (let i = 0; i < count; i++) {
    const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const sp = speed * (0.4 + Math.random() * 0.8);
    particles.push({
      x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
      r: 2.5 + Math.random() * 3.5, color, ttl: 0.45 + Math.random() * 0.35, maxTtl: 0.8,
    });
  }
}

function addSpecialEnergy(p, amount) {
  if (p.specialCharges >= 3) return;
  p.specialEnergy += amount * stage.manaMult;
  while (p.specialEnergy >= 1000 && p.specialCharges < 3) {
    p.specialEnergy -= 1000;
    p.specialCharges++;
    if (p.isHuman) {
      addCallout(`${p.faction.spellName.toUpperCase()} READY!`, '#ffd54f', p.x, p.y);
      playTone(680, 0.14, 'sine', 0.14);
    }
  }
  if (p.specialCharges >= 3) p.specialEnergy = 0;
}

// ---------------------------------------------------------------- squad & match init
const ROLES = [
  { pos: 'PG', label: 'Captain', spdM: 1.04, shtM: 1.03, dnkM: 1.02 },
  { pos: 'SG', label: 'Sniper',  spdM: 1.02, shtM: 1.08, dnkM: 0.94 },
  { pos: 'C',  label: 'Anchor',  spdM: 0.95, shtM: 0.92, dnkM: 1.08 },
];

function makePlayer(id, team, faction, roleIdx, isHuman) {
  const r = ROLES[roleIdx];
  return {
    id, team, faction, posTag: r.pos, roleLabel: `${faction.short} ${r.pos}`, isHuman,
    x: WORLD_W / 2, y: 380, vx: 0, vy: 0, z: 0, vz: 0,
    facingRight: team === 'host',
    stamina: 1, animTimer: 0, actionCd: 0, stunTimer: 0,
    blockTimer: 0, stealTimer: 0, turboTimer: 0, powerTimer: 0,
    isGuarding: false, isSprinting: false, isAutoContesting: false,
    specialEnergy: 0, specialCharges: 0,
    isChargingShot: false, shotCharge: 0,
    aiTimer: 0, aiTx: WORLD_W / 2, aiTy: 380,
    pts: 0, tpm: 0, stl: 0, blk: 0, reb: 0,
    baseSpeed: (178 + faction.speed * 116) * r.spdM * stage.speedMult,
    threePoint: clamp(faction.threePoint * r.shtM, 0.35, 0.99),
    midRange: clamp(faction.midRange * r.shtM, 0.50, 0.99),
    dunk: clamp(faction.dunk * r.dnkM, 0.50, 0.99),
    steal: faction.steal, block: faction.block, rebound: faction.rebound, pass: faction.pass,
  };
}

function hoopsFtueFreeMatch() {
  const fromModeSelect = typeof window !== 'undefined' && window.location && window.location.search && window.location.search.includes('ftue=1');
  return !!(fromModeSelect && !settings.hoopsFtueDone);
}

function showHoopsOutOfEnergy() {
  const overlay = document.getElementById('energyOverlay');
  if (overlay) overlay.classList.remove('hidden');
  else if (typeof window !== 'undefined' && window.location) window.location.href = 'index.html';
}

function spendHoopsMatchEnergy() {
  if (!Shared || typeof Shared.spendEnergy !== 'function' || typeof Shared.loadMeta !== 'function') return true;
  if (hoopsFtueFreeMatch()) return true;
  const wallet = Shared.loadMeta();
  if (Shared.spendEnergy(wallet)) return true;
  showHoopsOutOfEnergy();
  return false;
}

function startMatch() {
  if (!spendHoopsMatchEnergy()) return;
  aiRewardDifficulty = settings.difficulty;
  players = [];
  let id = 0;
  const n = [2, 3, 5].includes(settings.teamSize) ? settings.teamSize : 3;
  for (let i = 0; i < n; i++) players.push(makePlayer(id++, 'host', homeFac, i % ROLES.length, i === 0));
  for (let i = 0; i < n; i++) players.push(makePlayer(id++, 'away', awayFac, i % ROLES.length, false));

  hostScore = 0;
  awayScore = 0;
  matchTime = COURT.matchDuration;
  shotClock = COURT.shotClock;
  isOvertime = false;
  lastCountdownSec = 11;
  callouts = [];
  particles = [];
  runes = [];
  runeSpawnTimer = 7;
  hitStop = 0;
  shake = 0;
  netSwish = 0;
  paused = false;
  running = true;
  if (bgm) {
    bgm.setTrack('main', false);
    bgm.sync(settings.music !== false, true);
  }
  if (stadiumAudio) stadiumAudio.startMatchSequence(settings.music !== false || settings.sound !== false);
  if (commentator) commentator.reset();
  if (typeof maybeStartHoopsFtue === 'function') maybeStartHoopsFtue();

  pauseOverlay.classList.add('hidden');
  endOverlay.classList.add('hidden');
  showStagePill(3.5);
  setupJumpBall();
  syncHud();
  trackEvent('match_start', {
    sport: 'basketball',
    mode: cup && cup.active ? 'cup' : 'friendly',
    homeTeam: settings.homeTeam,
    awayTeam: settings.awayTeam,
    stage: settings.stage,
    difficulty: settings.difficulty,
    teamSize: settings.teamSize,
    targetPoints: TARGET_POINTS,
  }, 'gameplay', 'basketball_match');
}

function setupJumpBall() {
  phase = 'jumpBall';
  phaseTimer = 1.15;
  offenseTeam = null;
  needsBallClear = false;
  shotClock = COURT.shotClock;
  bannerText = 'JUMP BALL!';

  const hosts = players.filter((p) => p.team === 'host');
  const aways = players.filter((p) => p.team === 'away');
  const cx = WORLD_W / 2;

  hosts.forEach((p, i) => {
    p.x = cx - 76 - i * 115; p.y = 375 + i * 44;
    p.vx = p.vy = p.z = p.vz = 0; p.isChargingShot = false; p.facingRight = true;
  });
  aways.forEach((p, i) => {
    p.x = cx + 76 + i * 115; p.y = 375 + i * 44;
    p.vx = p.vy = p.z = p.vz = 0; p.isChargingShot = false; p.facingRight = false;
  });

  ball.x = cx; ball.y = 375; ball.vx = 0; ball.vy = 0;
  ball.z = 110; ball.vz = 180; ball.state = 'loose'; ball.holder = null; ball.trail = [];
  playTone(520, 0.16, 'sine', 0.12);
}

function setupCheckBall(offense) {
  phase = 'playing';
  offenseTeam = offense;
  needsBallClear = false;
  shotClock = COURT.shotClock;
  bannerText = offense === 'host' ? 'YOUR BALL!' : 'DEFENSE!';

  const offP = players.filter((p) => p.team === offense);
  const defP = players.filter((p) => p.team !== offense);
  const cx = WORLD_W / 2;
  const offSpawns = [[cx, 530], [cx - 280, 445], [cx + 280, 445]];
  const defSpawns = [[cx, 400], [cx - 205, 345], [cx + 205, 345]];

  offP.forEach((p, i) => {
    p.x = offSpawns[i][0]; p.y = offSpawns[i][1];
    p.vx = p.vy = p.z = p.vz = 0; p.isChargingShot = false; p.stunTimer = 0;
  });
  defP.forEach((p, i) => {
    p.x = defSpawns[i][0]; p.y = defSpawns[i][1];
    p.vx = p.vy = p.z = p.vz = 0; p.isChargingShot = false; p.stunTimer = 0;
  });

  giveBallTo(offP[0], false);
  if (offense === 'host') setHumanControl(offP[0]);
}

function giveBallTo(player, switched) {
  const wasPass = ball.state === 'pass' && ball.passTarget === player;
  ball.state = 'held';
  ball.holder = player;
  ball.passTarget = null;
  ball.shooter = null;
  ball.vx = ball.vy = 0;
  ball.trail = [];
  player.alleyOopT = wasPass ? 0.45 : 0;

  if (switched || offenseTeam !== player.team) {
    offenseTeam = player.team;
    shotClock = COURT.shotClock;
    if (!isOutside3pt(player.x, player.y)) {
      needsBallClear = true;
      addCallout('CLEAR PAST 3PT!', '#ffd54f', player.x, player.y);
      bannerText = 'CLEAR PAST 3PT LINE!';
    } else {
      needsBallClear = false;
      bannerText = player.team === 'host' ? 'OFFENSE' : 'DEFENSE';
    }
  }
  if (player.team === 'host') setHumanControl(player);
}

// ---------------------------------------------------------------- actions
function triggerSwitchTeammate() {
  if (phase !== 'playing') return;
  const hosts = players.filter((p) => p.team === 'host');
  const curIdx = hosts.findIndex((p) => p.isHuman);
  const next = hosts[(curIdx + 1) % hosts.length];
  if (next) {
    setHumanControl(next);
    playTone(460, 0.05, 'sine', 0.08);
  }
}

function triggerShootOrBlockStart() {
  if (phase !== 'playing') return;
  const human = getHuman();
  if (!human || human.stunTimer > 0) return;

  // Alley-Oop Dunk: tap SHOOT as a pass arrives near the hoop (or while flying to your player in the paint!)
  const hoopDist = dist(human.x, human.y, COURT.hoopX, COURT.hoopY);
  if (!needsBallClear && hoopDist < 170) {
    if (ball.state === 'pass' && ball.passTarget && ball.passTarget.team === 'host' && dist(ball.x, ball.y, ball.passTarget.x, ball.passTarget.y) < 110) {
      const catcher = ball.passTarget;
      giveBallTo(catcher, false);
      addCallout('ALLEY-OOP!', '#ff8c2b', catcher.x, catcher.y);
      if (commentator?.callout && settings.announcer !== false) commentator.callout('alleyOop', settings.sound);
      bannerText = 'ALLEY-OOP DUNK!';
      spawnBurst(catcher.x, catcher.y - 24, '#ffaa44', 20, 180);
      shake = Math.max(shake, 8);
      launchShot(catcher, 0.78, true, true);
      return;
    }
    if (ball.state === 'held' && ball.holder === human && (human.alleyOopT || 0) > 0) {
      human.alleyOopT = 0;
      addCallout('ALLEY-OOP!', '#ff8c2b', human.x, human.y);
      if (commentator?.callout && settings.announcer !== false) commentator.callout('alleyOop', settings.sound);
      bannerText = 'ALLEY-OOP DUNK!';
      spawnBurst(human.x, human.y - 24, '#ffaa44', 20, 180);
      shake = Math.max(shake, 8);
      launchShot(human, 0.78, true, true);
      return;
    }
  }

  if (ball.state === 'held' && ball.holder === human) {
    if (needsBallClear) {
      addCallout('CLEAR 3PT FIRST!', '#ffd54f', human.x, human.y);
      return;
    }
    human.isChargingShot = true;
    human.shotCharge = 0;
  } else {
    attemptJumpBlock(human);
  }
}

function triggerShootRelease() {
  const human = getHuman();
  if (!human || !human.isChargingShot) return;
  human.isChargingShot = false;
  if (ball.state === 'held' && ball.holder === human) {
    launchShot(human, human.shotCharge);
  }
  human.shotCharge = 0;
}

function triggerPassOrSteal() {
  if (phase !== 'playing') return;
  const human = getHuman();
  if (!human || human.stunTimer > 0) return;

  if (ball.state === 'held' && ball.holder === human) {
    attemptPass(human);
  } else if (ball.state === 'held' && ball.holder && ball.holder.team === human.team) {
    attemptPass(ball.holder, human);
  } else if (ball.state === 'held' && ball.holder && ball.holder.team !== human.team) {
    attemptSteal(human);
  } else if (ball.state === 'loose') {
    const closest = closestPlayerTo(ball.x, ball.y, 'host');
    if (closest) setHumanControl(closest);
  }
}

function triggerSpecialSkill() {
  if (phase !== 'playing') return;
  const human = getHuman();
  if (!human || human.stunTimer > 0) return;
  if (human.specialCharges <= 0) {
    addCallout('CHARGE CAST BAR!', '#ffffffbb', human.x, human.y);
    return;
  }

  human.specialCharges--;
  const spell = human.faction.spellName.toUpperCase();
  addCallout(`${spell}!`, human.faction.colorB, human.x, human.y);
  bannerText = spell;
  spawnBurst(human.x, human.y - 24, human.faction.colorB, 22, 190);
  shake = 7;
  playFactionSpellSfx(human.faction.id);
  buzz(40);

  const hasBall = ball.state === 'held' && ball.holder === human;
  const fid = human.faction.id;

  if (fid === 'barbarians') {
    if (hasBall && !needsBallClear) {
      const dx = COURT.hoopX - human.x, dy = COURT.hoopY - human.y, d = Math.hypot(dx, dy) || 1;
      if (d > 85) { human.x = COURT.hoopX - (dx / d) * 78; human.y = COURT.hoopY - (dy / d) * 78; clampCourt(human); }
      launchShot(human, 0.76, true, true);
    } else {
      for (const opp of players.filter((p) => p.team !== human.team)) {
        const dx = opp.x - human.x, dy = opp.y - human.y, d = Math.hypot(dx, dy);
        if (d < 175) {
          opp.stunTimer = 1.0;
          opp.x += d > 1 ? (dx / d) * 85 : 0; opp.y += d > 1 ? (dy / d) * 85 : 85;
          clampCourt(opp);
        }
      }
    }
  } else if (fid === 'wizards') {
    for (const opp of players.filter((p) => p.team !== human.team)) {
      if (dist(opp.x, opp.y, human.x, human.y) < 165) opp.stunTimer = 1.05;
    }
    if (hasBall && !needsBallClear) launchShot(human, 0.76, true, false);
    else human.turboTimer = 3.2;
  } else if (fid === 'elves') {
    human.turboTimer = 4.0;
    human.stamina = 1;
    if (hasBall && !needsBallClear) launchShot(human, 0.76, true, false);
    else attemptSteal(human);
  } else if (fid === 'necromancers') {
    if (!hasBall && ball.state === 'held' && ball.holder && ball.holder.team !== human.team) {
      const carrier = ball.holder;
      if (dist(human.x, human.y, carrier.x, carrier.y) < 175) {
        carrier.stunTimer = 1.0;
        carrier.isChargingShot = false;
        human.stl++;
        giveBallTo(human, true);
        addCallout('SOUL STEAL!', '#e9a7ff', human.x, human.y);
      } else {
        human.turboTimer = 3.5;
      }
    } else {
      human.turboTimer = 3.5;
      for (const opp of players.filter((p) => p.team !== human.team)) {
        if (dist(opp.x, opp.y, human.x, human.y) < 150) opp.stunTimer = 0.95;
      }
    }
  } else if (fid === 'avengers') {
    // ASSEMBLE!: Chain-lightning stun across defenders + shield surge
    human.turboTimer = 3.6;
    human.stamina = 1;
    for (const opp of players.filter((p) => p.team !== human.team)) {
      if (dist(opp.x, opp.y, human.x, human.y) < 185) {
        opp.stunTimer = 1.15;
        spawnBurst(opp.x, opp.y - 20, '#7ec8ff', 10, 140);
      }
    }
    if (hasBall && !needsBallClear) {
      launchShot(human, 0.78, true, false);
    } else if (ball.state === 'held' && ball.holder && ball.holder.team !== human.team && dist(human.x, human.y, ball.holder.x, ball.holder.y) < 165) {
      ball.holder.stunTimer = 1.1;
      ball.holder.isChargingShot = false;
      human.stl++;
      giveBallTo(human, true);
      addCallout('SHIELD STRIP!', '#7ec8ff', human.x, human.y);
    }
  } else if (fid === 'hogwarts') {
    // EXPECTO!: Patronus burst pushes defenders back & empowers all teammates
    for (const ally of players.filter((p) => p.team === human.team)) {
      ally.stunTimer = 0;
      ally.turboTimer = Math.max(ally.turboTimer || 0, 3.2);
      ally.stamina = 1;
      spawnBurst(ally.x, ally.y - 18, '#ffd966', 10, 130);
    }
    for (const opp of players.filter((p) => p.team !== human.team)) {
      const dx = opp.x - human.x, dy = opp.y - human.y, d = Math.hypot(dx, dy);
      if (d < 175) {
        opp.stunTimer = 1.05;
        opp.x += d > 1 ? (dx / d) * 65 : 0;
        opp.y += d > 1 ? (dy / d) * 65 : 65;
        clampCourt(opp);
      }
    }
    if (hasBall && !needsBallClear) launchShot(human, 0.78, true, false);
  }
}

function findPassTarget(passer) {
  const mates = players.filter((p) => p.team === passer.team && p.id !== passer.id);
  if (!mates.length) return null;
  if (mates.length > 1) {
    mates.sort((a, b) => dist(a.x, a.y, COURT.hoopX, COURT.hoopY) - dist(b.x, b.y, COURT.hoopX, COURT.hoopY));
  }
  return mates[0];
}

function attemptPass(passer, forcedTarget = null) {
  const target = forcedTarget || findPassTarget(passer);
  if (!target) return;
  ball.state = 'passing';
  ball.holder = null;
  ball.passTarget = target;
  ball.sx = passer.x; ball.sy = passer.y;
  ball.tx = target.x; ball.ty = target.y;
  ball.flightTime = 0;
  const d = dist(ball.sx, ball.sy, ball.tx, ball.ty);
  ball.flightDur = clamp(d / (500 + passer.pass * 220), 0.16, 0.52);
  ball.peakZ = 56;
  passer.actionCd = 0.22;
  addSpecialEnergy(passer, 90);
  playTone(350, 0.06, 'triangle', 0.09);
}

function attemptSteal(defender) {
  if (defender.actionCd > 0) return;
  const carrier = ball.holder;
  if (!carrier || carrier.team === defender.team) return;
  defender.actionCd = 0.6;
  defender.stealTimer = 0.25;

  if (dist(defender.x, defender.y, carrier.x, carrier.y) <= 68) {
    const chance = clamp(0.24 + defender.steal * 0.42 - carrier.pass * 0.15, 0.14, 0.72);
    if (Math.random() < chance) {
      carrier.stunTimer = 0.75;
      carrier.isChargingShot = false;
      defender.stl++;
      addSpecialEnergy(defender, 240);
      addCallout('STEAL!', '#4fc3f7', defender.x, defender.y);
      spawnBurst(defender.x, defender.y - 20, '#7fe3ff', 12, 130);
      hitStop = Math.max(hitStop, 0.048);
      shake = Math.max(shake, 5);
      playTone(560, 0.1, 'triangle', 0.12);
      buzz(25);
      giveBallTo(defender, true);
    } else {
      addCallout('REACH!', '#ffffffbb', defender.x, defender.y);
    }
  }
}

function attemptJumpBlock(player) {
  if (player.z > 2 || player.actionCd > 0) return;
  player.vz = 270 + player.block * 85;
  player.blockTimer = 0.48;
  player.actionCd = 0.55;

  if (ball.state === 'shooting' && ball.flightTime < 0.30) {
    if (dist(player.x, player.y, ball.x, ball.y) < 76) {
      const chance = clamp(0.38 + player.block * 0.50, 0.32, 0.92);
      if (Math.random() < chance) {
        ball.state = 'loose';
        ball.vx = (Math.random() - 0.5) * 280;
        ball.vy = 170 + Math.random() * 140;
        ball.vz = 150;
        player.blk++;
        addSpecialEnergy(player, 280);
        addCallout('REJECTED!', '#ff5252', player.x, player.y);
        bannerText = 'REJECTED!';
        spawnBurst(ball.x, ball.y - 40, '#ff5252', 18, 170);
        shake = 9; hitStop = 0.05;
        playTone(170, 0.16, 'sawtooth', 0.15);
        buzz(40);
      }
    }
  }
}

function launchShot(shooter, charge, forceMake = false, forceDunk = false) {
  const dHoop = dist(shooter.x, shooter.y, COURT.hoopX, COURT.hoopY);
  const isThree = !forceDunk && isOutside3pt(shooter.x, shooter.y);
  const isDunk = forceDunk || (dHoop < 120 && shooter.dunk >= 0.60);

  const timingErr = Math.abs(charge - 0.76);
  const timingBonus = clamp(1 - timingErr * 2.2, -0.24, 0.30);

  let contest = 0;
  for (const def of players.filter((p) => p.team !== shooter.team)) {
    if (dist(def.x, def.y, shooter.x, shooter.y) < 74) {
      contest += def.blockTimer > 0 ? 0.32 : (def.isAutoContesting ? 0.24 : (def.isGuarding ? 0.18 : 0.10));
    }
  }

  const baseAcc = isDunk
    ? (0.58 + shooter.dunk * 0.40)
    : isThree
      ? (0.30 + shooter.threePoint * 0.52)
      : (0.40 + shooter.midRange * 0.46);

  const powerBoost = shooter.powerTimer > 0 ? 0.22 : 0;
  const diffMod = shooter.team === 'away' ? diffCfg.aiShot : (settings.difficulty === 'easy' ? 0.12 : 0);
  const prob = clamp(baseAcc + timingBonus - contest + diffMod + stage.shotBonus + powerBoost, 0.12, 0.96);
  const willScore = forceMake || Math.random() < prob;

  shooter.vz = isDunk ? 300 : 215;
  shooter.actionCd = 0.52;

  ball.state = 'shooting';
  if (isThree) playCrowdSwell(0.75);
  ball.holder = null;
  ball.shooter = shooter;
  ball.sx = shooter.x; ball.sy = shooter.y;
  ball.tx = COURT.hoopX; ball.ty = COURT.hoopY;
  ball.flightTime = 0;
  ball.flightDur = isDunk ? 0.40 : clamp(0.54 + (dHoop / 650) * 0.44, 0.54, 0.92);
  ball.peakZ = isDunk ? 135 : (148 + dHoop * 0.22);
  ball.willScore = willScore;
  ball.points = isThree ? (settings.arcadeMod === 'shootout_3pt' ? 6 : 3) : 2;
  ball.isDunk = isDunk;
  ball.trail = [];

  if (isDunk) {
    addCallout(`${shooter.faction.spellName.toUpperCase()} DUNK!`, shooter.faction.colorB, shooter.x, shooter.y);
  } else if (timingErr < 0.09) {
    addCallout('PERFECT!', '#69f0ae', shooter.x, shooter.y);
  }
  playTone(isDunk ? 230 : 440, 0.09, 'triangle', 0.1);
}

// ---------------------------------------------------------------- Arcane Runes
const RUNE_TYPES = [
  { id: 'haste', label: 'HASTE!', color: '#7affb8', icon: '⚡' },
  { id: 'mana',  label: '+MANA!', color: '#7fe3ff', icon: '✦' },
  { id: 'power', label: 'HOT HAND!', color: '#ffba6b', icon: '✹' },
];

function updateRunes(dt) {
  runeSpawnTimer -= dt;
  if (runeSpawnTimer <= 0 && runes.length < 2) {
    runeSpawnTimer = 9 + Math.random() * 6;
    const rt = RUNE_TYPES[(Math.random() * RUNE_TYPES.length) | 0];
    runes.push({
      ...rt,
      x: COURT.left + 120 + Math.random() * (COURT.right - COURT.left - 240),
      y: COURT.top + 170 + Math.random() * (COURT.bottom - COURT.top - 240),
      pulse: 0, ttl: 14,
    });
  }
  for (const r of runes) {
    r.pulse += dt * 4;
    r.ttl -= dt;
    for (const p of players) {
      if (dist(p.x, p.y, r.x, r.y) < 38) {
        r.ttl = 0;
        if (r.id === 'haste') p.turboTimer = 4.5;
        else if (r.id === 'mana') addSpecialEnergy(p, 550);
        else if (r.id === 'power') p.powerTimer = 8.0;
        addCallout(r.label, r.color, p.x, p.y);
        spawnBurst(r.x, r.y, r.color, 14, 140);
        playTone(620, 0.12, 'sine', 0.11);
        break;
      }
    }
  }
  runes = runes.filter((r) => r.ttl > 0);
}

// ---------------------------------------------------------------- update loop
function update(dt) {
  shake = Math.max(0, shake - dt * 28);
  tGlobal += dt;
  if (stagePillTimer > 0) {
    stagePillTimer -= dt;
    if (stagePillTimer <= 0) {
      stagePillTimer = 0;
      const el = $('stagePill');
      if (el) el.classList.add('faded');
    }
  }
  netSwish = Math.max(0, netSwish - dt * 3.2);

  for (const a of ambient) {
    a.x += a.vx * dt; a.y += a.vy * dt;
    if (a.y > WORLD_H + 10) { a.y = -10; a.x = Math.random() * WORLD_W; }
    if (a.y < -10) { a.y = WORLD_H + 10; a.x = Math.random() * WORLD_W; }
    if (a.x < -10) a.x = WORLD_W + 10;
    if (a.x > WORLD_W + 10) a.x = -10;
  }
  for (const pt of particles) { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vx *= 0.94; pt.vy *= 0.94; pt.ttl -= dt; }
  particles = particles.filter((pt) => pt.ttl > 0);
  for (const c of callouts) { c.ttl -= dt; c.y -= 30 * dt; }
  callouts = callouts.filter((c) => c.ttl > 0);

  if (phase === 'jumpBall') {
    phaseTimer -= dt;
    ball.vz -= 420 * dt;
    ball.z = Math.max(24, ball.z + ball.vz * dt);
    if (phaseTimer <= 0) {
      const hC = players.find((p) => p.team === 'host');
      const aC = players.find((p) => p.team === 'away');
      const hostWins = Math.random() < (0.5 + (hC.rebound - aC.rebound) * 0.4);
      const winner = hostWins ? hC : aC;
      phase = 'playing';
      giveBallTo(winner, false);
      offenseTeam = winner.team;
      needsBallClear = false;
      addCallout(hostWins ? `${homeFac.short.toUpperCase()} BALL!` : `${awayFac.short.toUpperCase()} BALL!`, winner.faction.colorB, winner.x, winner.y);
      bannerText = hostWins ? 'OFFENSE' : 'DEFENSE';
    }
    return;
  }

  if (phase === 'scored' || phase === 'violation') {
    phaseTimer -= dt;
    if (phaseTimer <= 0) {
      if (hostScore >= TARGET_POINTS || awayScore >= TARGET_POINTS) {
        finishMatch();
      } else {
        setupCheckBall(offenseTeam === 'host' ? 'away' : 'host');
      }
    }
    return;
  }

  if (phase !== 'playing') return;

  matchTime = Math.max(0, matchTime - dt);
  if (matchTime > 0 && matchTime <= 10) {
    const sec = Math.ceil(matchTime);
    if (sec < lastCountdownSec) {
      lastCountdownSec = sec;
      playCountdownTick(sec);
    }
  }
  if (matchTime <= 0) {
    if (hostScore === awayScore) {
      isOvertime = true;
      matchTime = COURT.otDuration;
      lastCountdownSec = 11;
      showStagePill(2.8);
      addCallout('OVERTIME!', '#ffd54f', WORLD_W / 2, 310);
      bannerText = 'OVERTIME!';
      playTone(440, 0.35, 'sawtooth', 0.14, false);
      playCrowdSwell(1.0);
    } else {
      finishMatch();
      return;
    }
  }

  if (ball.state === 'held' || ball.state === 'passing') {
    shotClock = Math.max(0, shotClock - dt);
    if (shotClock <= 0) {
      phase = 'violation';
      phaseTimer = 1.4;
      bannerText = 'SHOT CLOCK VIOLATION!';
      addCallout('SHOT CLOCK!', '#ffab40', ball.x, ball.y);
      playTone(160, 0.28, 'sawtooth', 0.14);
      return;
    }
  }

  updateRunes(dt);
  for (const p of players) updatePlayer(p, dt);
  updateBall(dt);

  if (needsBallClear && ball.state === 'held' && ball.holder && isOutside3pt(ball.holder.x, ball.holder.y)) {
    needsBallClear = false;
    addCallout('CLEARED!', '#69f0ae', ball.holder.x, ball.holder.y);
    bannerText = ball.holder.team === 'host' ? 'OFFENSE' : 'DEFENSE';
  }
}

function readHumanMove() {
  if (Math.hypot(touchMove.x, touchMove.y) > 0.05) return { x: touchMove.x, y: touchMove.y };
  let x = 0, y = 0;
  if (keys.has('ArrowLeft') || keys.has('KeyA')) x -= 1;
  if (keys.has('ArrowRight') || keys.has('KeyD')) x += 1;
  if (keys.has('ArrowUp') || keys.has('KeyW')) y -= 1;
  if (keys.has('ArrowDown') || keys.has('KeyS')) y += 1;
  const len = Math.hypot(x, y);
  return len > 1 ? { x: x / len, y: y / len } : { x, y };
}

function updatePlayer(p, dt) {
  p.actionCd = Math.max(0, p.actionCd - dt);
  p.stunTimer = Math.max(0, p.stunTimer - dt);
  p.blockTimer = Math.max(0, p.blockTimer - dt);
  p.stealTimer = Math.max(0, p.stealTimer - dt);
  p.turboTimer = Math.max(0, p.turboTimer - dt);
  p.alleyOopT = Math.max(0, (p.alleyOopT || 0) - dt);
  p.powerTimer = Math.max(0, p.powerTimer - dt);
  p.isAutoContesting = false;
  addSpecialEnergy(p, dt * 32);

  if (p.z > 0 || p.vz > 0) {
    p.vz -= 780 * dt;
    p.z += p.vz * dt;
    if (p.z <= 0) { p.z = 0; p.vz = 0; }
  }
  if (p.stunTimer > 0) { p.vx *= 0.85; p.vy *= 0.85; return; }

  if (p.isChargingShot) {
    p.shotCharge += dt * 1.15;
    if (p.shotCharge >= 1) {
      p.isChargingShot = false;
      if (ball.state === 'held' && ball.holder === p) launchShot(p, 1);
      p.shotCharge = 0;
    }
  }

  let mx = 0, my = 0;
  if (p.isHuman) {
    const driveHeld = touchDriveHeld || keys.has('ShiftLeft') || keys.has('ShiftRight');
    const onDef = offenseTeam && offenseTeam !== p.team;
    if (onDef && driveHeld) {
      p.isAutoContesting = true; p.isGuarding = true;
      const target = ball.holder || closestPlayerTo(ball.x, ball.y, 'away');
      if (target) {
        const dx = COURT.hoopX - target.x, dy = COURT.hoopY - target.y, d = Math.hypot(dx, dy) || 1;
        const cx = target.x + (dx / d) * 38, cy = target.y + (dy / d) * 38;
        const rx = cx - p.x, ry = cy - p.y, rd = Math.hypot(rx, ry);
        if (rd > 8) { mx = rx / rd; my = ry / rd; }
      }
      p.isSprinting = true;
    } else {
      const m = readHumanMove();
      mx = m.x; my = m.y;
      p.isSprinting = driveHeld;
    }
  } else {
    const m = computeAiMove(p, dt);
    mx = m.x; my = m.y;
  }

  let speedMult = 1;
  if (p.turboTimer > 0) speedMult = 1.44;
  else if (p.isSprinting && p.stamina > 0.08 && (mx * mx + my * my) > 0.01) {
    speedMult = 1.32; p.stamina = Math.max(0, p.stamina - dt * 0.34);
  } else {
    p.stamina = Math.min(1, p.stamina + dt * 0.24);
  }
  if (p.isChargingShot) speedMult *= 0.25;
  if (!p.isHuman && p.team === 'away') speedMult *= diffCfg.aiSpeed;

  p.vx = mx * p.baseSpeed * speedMult;
  p.vy = my * p.baseSpeed * speedMult;
  p.x += p.vx * dt; p.y += p.vy * dt;

  const minSep = 50;
  for (const o of players) {
    if (o.id === p.id) continue;
    const dx = p.x - o.x, dy = p.y - o.y, d = Math.hypot(dx, dy);
    if (d > 0.01 && d < minSep) {
      const push = (minSep - d) * 0.45;
      p.x += (dx / d) * push; p.y += (dy / d) * push;
    }
  }
  clampCourt(p);

  if (Math.abs(p.vx) > 8) p.facingRight = p.vx > 0;
  if (Math.hypot(p.vx, p.vy) > 10) p.animTimer += dt * 9.5;
}

function computeAiMove(p, dt) {
  p.aiTimer -= dt; p.isSprinting = false; p.isGuarding = false;

  if (ball.state === 'loose') {
    const dx = ball.x - p.x, dy = ball.y - p.y, d = Math.hypot(dx, dy);
    if (d > 8) { p.isSprinting = true; return { x: dx / d, y: dy / d }; }
    return { x: 0, y: 0 };
  }
  if (ball.state === 'held' && ball.holder === p) {
    if (needsBallClear) {
      const dx = p.x - COURT.hoopX, dy = p.y - COURT.hoopY, d = Math.hypot(dx, dy) || 1;
      p.isSprinting = true; return { x: dx / d, y: dy / d };
    }
    const dHoop = dist(p.x, p.y, COURT.hoopX, COURT.hoopY);
    if (p.aiTimer <= 0) {
      p.aiTimer = (0.55 + Math.random() * 0.65) * (p.team === 'away' ? diffCfg.aiDec : 1);
      const pref3 = p.threePoint >= 0.82;
      const inRange = pref3 ? (dHoop > COURT.threePtRadius && dHoop < 380) : (dHoop < 180);
      if (inRange || shotClock < 4) { launchShot(p, 0.68 + Math.random() * 0.16); return { x: 0, y: 0 }; }
      if (Math.random() < 0.32) { attemptPass(p); return { x: 0, y: 0 }; }
    }
    const desired = p.threePoint >= 0.85 ? 345 : 95;
    const dx = COURT.hoopX - p.x, dy = COURT.hoopY - p.y, d = dHoop || 1;
    if (dHoop > desired + 20) { p.isSprinting = dHoop > 220; return { x: dx / d, y: dy / d }; }
    if (dHoop < desired - 25) return { x: -dx / d, y: -dy / d };
    return { x: 0, y: 0 };
  }
  if (offenseTeam === p.team) {
    if (p.aiTimer <= 0) {
      p.aiTimer = 1.2 + Math.random();
      const ang = Math.PI * (0.18 + Math.random() * 0.64);
      const rad = p.threePoint >= 0.82 ? 350 : 200;
      p.aiTx = clamp(COURT.hoopX + Math.cos(ang) * rad, COURT.left + 36, COURT.right - 36);
      p.aiTy = clamp(COURT.hoopY + Math.sin(ang) * rad, COURT.top + 36, COURT.bottom - 36);
    }
    const dx = p.aiTx - p.x, dy = p.aiTy - p.y, d = Math.hypot(dx, dy);
    return d > 18 ? { x: dx / d, y: dy / d } : { x: 0, y: 0 };
  }

  const opps = players.filter((o) => o.team !== p.team);
  const same = players.filter((o) => o.team === p.team);
  const assign = opps[same.indexOf(p) % opps.length];
  const hx = COURT.hoopX - assign.x, hy = COURT.hoopY - assign.y, hd = Math.hypot(hx, hy) || 1;
  const gx = assign.x + (hx / hd) * 44, gy = assign.y + (hy / hd) * 44;
  const dx = gx - p.x, dy = gy - p.y, d = Math.hypot(dx, dy);
  p.isGuarding = d < 72;

  const stealC = p.team === 'away' ? 0.03 * diffCfg.aiSteal : 0.03;
  const blockC = p.team === 'away' ? diffCfg.aiBlock : 1;
  if (ball.state === 'held' && ball.holder === assign && dist(p.x, p.y, assign.x, assign.y) < 60 && p.actionCd <= 0 && Math.random() < stealC) {
    attemptSteal(p);
  } else if (ball.state === 'shooting' && ball.flightTime < 0.20 && dist(p.x, p.y, ball.x, ball.y) < 74 && p.actionCd <= 0 && Math.random() < blockC) {
    attemptJumpBlock(p);
  }
  return d > 10 ? { x: dx / d, y: dy / d } : { x: 0, y: 0 };
}

function updateBall(dt) {
  if (ball.state === 'held') {
    const h = ball.holder;
    if (h) {
      ball.dribblePhase += dt * (Math.hypot(h.vx, h.vy) > 12 ? 12.5 : 7);
      ball.x = h.x + (h.facingRight ? 22 : -22);
      ball.y = h.y + 6;
      ball.z = h.isChargingShot ? (44 + h.z) : (h.z + Math.abs(Math.sin(ball.dribblePhase)) * 26);
    }
  } else if (ball.state === 'passing') {
    ball.flightTime += dt;
    const t = clamp(ball.flightTime / ball.flightDur, 0, 1);
    if (ball.passTarget) { ball.tx = ball.passTarget.x; ball.ty = ball.passTarget.y; }
    ball.x = ball.sx + (ball.tx - ball.sx) * t;
    ball.y = ball.sy + (ball.ty - ball.sy) * t;
    ball.z = 30 + Math.sin(t * Math.PI) * ball.peakZ;
    if (t >= 1 && ball.passTarget) giveBallTo(ball.passTarget, false);
  } else if (ball.state === 'shooting') {
    ball.flightTime += dt;
    const t = clamp(ball.flightTime / ball.flightDur, 0, 1);
    ball.x = ball.sx + (ball.tx - ball.sx) * t;
    ball.y = ball.sy + (ball.ty - ball.sy) * t;
    ball.z = 38 * (1 - t) + COURT.rimHeight * t + Math.sin(t * Math.PI) * ball.peakZ;
    ball.trail.push({ x: ball.x, y: ball.y - ball.z * 0.65, a: 1 });
    if (ball.trail.length > 10) ball.trail.shift();
    if (t >= 1) {
      if (ball.willScore) onBasketScored(ball.shooter, ball.points, ball.isDunk);
      else {
        ball.state = 'loose';
        const ang = Math.PI * (0.2 + Math.random() * 0.6);
        const spd = 125 + Math.random() * 145;
        ball.vx = Math.cos(ang) * spd; ball.vy = Math.sin(ang) * spd; ball.vz = 155;
        addCallout('REBOUND!', '#ffffffcc', COURT.hoopX, COURT.hoopY);
        playTone(210, 0.08, 'triangle', 0.1);
      }
    }
  } else if (ball.state === 'loose') {
    ball.x += ball.vx * dt; ball.y += ball.vy * dt;
    clampCourt(ball);
    ball.vx *= 0.97; ball.vy *= 0.97;
    ball.vz -= 540 * dt; ball.z += ball.vz * dt;
    if (ball.z <= 12) {
      ball.z = 12; ball.vz = -ball.vz * 0.55;
      if (Math.abs(ball.vz) < 35) ball.vz = 0;
    }
    if (ball.z < 64) {
      let best = null, bestScore = -1;
      for (const p of players) {
        if (p.stunTimer > 0) continue;
        const d = dist(p.x, p.y, ball.x, ball.y);
        if (d < 44) {
          const s = p.rebound + (p.z > 5 ? 0.35 : 0) - d * 0.005;
          if (s > bestScore) { bestScore = s; best = p; }
        }
      }
      if (best) {
        const switched = offenseTeam !== best.team;
        best.reb++;
        addSpecialEnergy(best, 160);
        giveBallTo(best, switched);
        addCallout(switched ? 'DEF REBOUND!' : 'OFF REBOUND!', switched ? '#4fc3f7' : '#ffd54f', best.x, best.y);
      }
    }
  }
}

function onBasketScored(scorer, points, isDunk) {
  addSpecialEnergy(scorer, points === 3 ? 280 : 220);
  scorer.pts += points;
  if (points === 3) scorer.tpm++;
  if (scorer.team === 'host') hostScore += points;
  else awayScore += points;

  offenseTeam = scorer.team;
  phase = 'scored';
  phaseTimer = 1.35;
  netSwish = 1;
  shake = isDunk ? 12 : (points === 3 ? 6 : 3);
  if (isDunk) hitStop = 0.06;
  else if (points === 3) hitStop = Math.max(hitStop, 0.035);
  showStagePill(2.6);

  const scEl = $('score');
  scEl.classList.remove('pop'); void scEl.offsetWidth; scEl.classList.add('pop');

  const label = isDunk ? `MONSTER DUNK! +${points}` : points === 3 ? '3-POINTER! +3' : 'SWISH! +2';
  bannerText = label;
  addCallout(label, scorer.faction.colorB, COURT.hoopX, COURT.hoopY + 35);
  spawnBurst(COURT.hoopX, COURT.hoopY - 26, scorer.faction.colorB, isDunk ? 28 : 18, isDunk ? 210 : 150);
  ball.state = 'loose'; ball.vx = 0; ball.vy = 45; ball.vz = -60;
  playTone(isDunk ? 135 : 640, 0.22, isDunk ? 'sawtooth' : 'sine', 0.14);
  if (stadiumAudio) stadiumAudio.cheerGoal();
  if (commentator) commentator.say(isDunk || points === 3 ? 'goal' : 'hype', settings.sound !== false);
  else if (isDunk || points === 3) playCrowdSwell(0.95);
  if (typeof onHoopsFtueScore === 'function' && scorer.team === 'host') onHoopsFtueScore();
  buzz(isDunk ? 55 : 25);
  syncHud();
}

function finishMatch() {
  phase = 'gameOver';
  running = false;
  if (typeof finishHoopsFtue === 'function') finishHoopsFtue();
  if (window.AbrakAdsHost && typeof AbrakAdsHost.onScreen === 'function') {
    AbrakAdsHost.onScreen('end');
  }
  const won = hostScore > awayScore;
  const hostPlayers = players.filter((x) => x.team === 'host');
  const hostThrees = hostPlayers.reduce((sum, p) => sum + (p.tpm || 0), 0);
  recordHoopsCareer(won, hostScore, hostThrees);

  $('endTag').textContent = isOvertime ? 'FINAL · OVERTIME' : `FINAL · FIRST TO ${TARGET_POINTS}`;
  $('endTitle').textContent = won ? `${homeFac.name} WIN!` : `${awayFac.name} WIN!`;
  $('endScore').textContent = `${hostScore} - ${awayScore}`;
  $('endSub').textContent = won ? homeFac.winLine : awayFac.winLine;
  const endVictoryImg = $('endVictoryImg');
  if (endVictoryImg) {
    const winFac = won ? homeFac : awayFac;
    endVictoryImg.src = `victory/${winFac.id}.jpg`;
    endVictoryImg.alt = `${winFac.name} Victory`;
  }

  const btnAgain = $('btnPlayAgain');
  if (cup && cup.active) {
    if (cup.status === 'won') btnAgain.textContent = '🏆 CLAIM TROPHY';
    else if (cup.status === 'lost') btnAgain.textContent = 'VIEW BRACKET';
    else btnAgain.textContent = 'NEXT CUP ROUND →';
  } else {
    btnAgain.textContent = 'PLAY AGAIN';
  }

  const tbody = $('boxBody');
  tbody.innerHTML = '';
  for (const p of hostPlayers) {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${p.roleLabel}</td><td><b>${p.pts}</b></td><td>${p.tpm}</td><td>${p.stl}</td><td>${p.blk}</td><td>${p.reb}</td>`;
    tbody.appendChild(tr);
  }
  shotMeterWrap.classList.add('hidden');
  endOverlay.classList.remove('hidden');
  if (stadiumAudio) stadiumAudio.sync(settings.music !== false || settings.sound !== false, false);
  if (bgm) {
    bgm.setTrack(won ? 'victory' : 'defeat', true);
    bgm.sync(settings.music !== false, false);
  }
  if (hoopsGroove) hoopsGroove.stop();
  playTone(won ? 587 : 220, 0.35, 'triangle', 0.15);
}

function closestPlayerTo(x, y, team) {
  let best = null, bestD = Infinity;
  for (const p of players.filter((o) => o.team === team)) {
    const d = dist(p.x, p.y, x, y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

// ---------------------------------------------------------------- render
function render() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cw = cv.clientWidth || window.innerWidth;
  const ch = cv.clientHeight || window.innerHeight;
  if (cv.width !== Math.round(cw * dpr) || cv.height !== Math.round(ch * dpr)) {
    cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
  }

  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.fillStyle = stage.bg;
  ctx.fillRect(0, 0, cw, ch);

  const padX = Math.min(cw * 0.065, 52);
  const padTop = Math.min(ch * 0.055, 28);
  const padBot = Math.min(ch * 0.085, 40);
  const scale = Math.min((cw - padX * 2) / WORLD_W, (ch - padTop - padBot) / WORLD_H);
  const ox = (cw - WORLD_W * scale) / 2 + (shake ? (Math.random() - 0.5) * shake * 2 : 0);
  const oy = padTop + (ch - padTop - padBot - WORLD_H * scale) / 2 + (shake ? (Math.random() - 0.5) * shake * 2 : 0);
  ctx.translate(ox, oy);
  ctx.scale(scale, scale);

  drawCourt();
  drawRunes();
  drawEntities();
  drawHoopFront();
  drawParticles();
  drawAmbient();
  drawCallouts();

  ctx.restore();
}

function drawCourt() {
  const tNow = performance.now() * 0.003;
  ctx.fillStyle = stage.bg;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);

  // Tiered Fantasy Stadium Stands (top, left, right)
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.fillRect(0, 0, WORLD_W, COURT.top - 18);
  ctx.fillRect(0, 0, COURT.left - 24, WORLD_H);
  ctx.fillRect(COURT.right + 24, 0, WORLD_W - (COURT.right + 24), WORLD_H);

  // Subtle bleacher rows + crowd dots
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 2;
  for (let y = 26; y < COURT.top - 22; y += 22) {
    ctx.beginPath(); ctx.moveTo(20, y); ctx.lineTo(WORLD_W - 20, y); ctx.stroke();
  }
  for (let x = 22; x < COURT.left - 28; x += 22) {
    ctx.beginPath(); ctx.moveTo(x, COURT.top); ctx.lineTo(x, COURT.bottom); ctx.stroke();
  }
  for (let x = COURT.right + 32; x < WORLD_W - 14; x += 22) {
    ctx.beginPath(); ctx.moveTo(x, COURT.top); ctx.lineTo(x, COURT.bottom); ctx.stroke();
  }

  // Sideline apron with gold trim
  ctx.fillStyle = stage.apron;
  ctx.beginPath();
  ctx.roundRect(COURT.left - 26, COURT.top - 20, (COURT.right - COURT.left) + 52, (COURT.bottom - COURT.top) + 40, 20);
  ctx.fill();
  ctx.strokeStyle = 'rgba(224,184,97,0.45)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Hardwood floor with subtle vertical gradient sheen
  const floorGrad = ctx.createLinearGradient(0, COURT.top, 0, COURT.bottom);
  floorGrad.addColorStop(0, stage.floor);
  floorGrad.addColorStop(0.5, stage.floor);
  floorGrad.addColorStop(1, stage.apron);
  ctx.fillStyle = stage.floor;
  ctx.beginPath();
  ctx.roundRect(COURT.left, COURT.top, COURT.right - COURT.left, COURT.bottom - COURT.top, 12);
  ctx.fill();

  // Alternating wood-grain planks
  for (let y = COURT.top, idx = 0; y < COURT.bottom; y += 22, idx++) {
    if (idx % 2 === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.04)';
      ctx.fillRect(COURT.left + 2, y, (COURT.right - COURT.left) - 4, 22);
    }
    ctx.strokeStyle = stage.plank;
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(COURT.left, y); ctx.lineTo(COURT.right, y); ctx.stroke();
  }

  // Glossy arena spotlight reflection in center
  const spot = ctx.createRadialGradient(WORLD_W / 2, COURT.top + 180, 20, WORLD_W / 2, COURT.top + 220, 420);
  spot.addColorStop(0, 'rgba(255,250,220,0.16)');
  spot.addColorStop(1, 'rgba(255,250,220,0)');
  ctx.fillStyle = spot;
  ctx.fillRect(COURT.left, COURT.top, COURT.right - COURT.left, COURT.bottom - COURT.top);

  // Paint / Key area with border glow
  ctx.fillStyle = stage.paint;
  ctx.fillRect(COURT.paintLeft, COURT.top, COURT.paintRight - COURT.paintLeft, COURT.paintBottom - COURT.top);

  // Arcane Star Emblem inside the Paint
  ctx.save();
  ctx.translate(WORLD_W / 2, (COURT.top + COURT.paintBottom) / 2 + 12);
  ctx.strokeStyle = 'rgba(224,184,97,0.38)';
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(0, 0, 38, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = 'rgba(224,184,97,0.14)';
  ctx.fill();
  ctx.fillStyle = 'rgba(255,235,170,0.32)';
  ctx.font = '900 32px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('✦', 0, 11);
  ctx.restore();

  // Court lines
  ctx.strokeStyle = stage.line;
  ctx.lineWidth = 3.2;
  ctx.strokeRect(COURT.left, COURT.top, COURT.right - COURT.left, COURT.bottom - COURT.top);
  ctx.strokeRect(COURT.paintLeft, COURT.top, COURT.paintRight - COURT.paintLeft, COURT.paintBottom - COURT.top);

  // Key lane hash marks
  for (let i = 0; i < 4; i++) {
    const hy = COURT.top + 64 + i * 38;
    ctx.beginPath();
    ctx.moveTo(COURT.paintLeft - 10, hy); ctx.lineTo(COURT.paintLeft, hy);
    ctx.moveTo(COURT.paintRight, hy); ctx.lineTo(COURT.paintRight + 10, hy);
    ctx.stroke();
  }

  // Free throw circle
  ctx.beginPath();
  ctx.arc(WORLD_W / 2, COURT.paintBottom, COURT.freeThrowRadius, 0, Math.PI * 2);
  ctx.stroke();

  // 3-Point Arc (glows gold when Ball Clear is required!)
  ctx.strokeStyle = needsBallClear ? '#ffd54f' : stage.line;
  ctx.lineWidth = needsBallClear ? 6 : 3.6;
  ctx.beginPath();
  ctx.arc(COURT.hoopX, COURT.hoopY, COURT.threePtRadius, 0.06 * Math.PI, 0.94 * Math.PI);
  ctx.stroke();

  // 4 Corner Arcane Torches / Crystals
  const torchColor = stage.id === 'frost' ? '#7fe3ff' : stage.id === 'crypt' ? '#d382ff' : '#ff9c3b';
  const corners = [
    [COURT.left - 14, COURT.top - 10],
    [COURT.right + 14, COURT.top - 10],
    [COURT.left - 14, COURT.bottom + 10],
    [COURT.right + 14, COURT.bottom + 10],
  ];
  for (let i = 0; i < corners.length; i++) {
    const [tx, ty] = corners[i];
    const flick = 1 + Math.sin(tNow * 2.2 + i * 1.7) * 0.14;
    const tg = ctx.createRadialGradient(tx, ty, 3, tx, ty, 36 * flick);
    tg.addColorStop(0, torchColor);
    tg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = tg;
    ctx.beginPath(); ctx.arc(tx, ty, 36 * flick, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff5d6';
    ctx.beginPath(); ctx.arc(tx, ty, 5, 0, Math.PI * 2); ctx.fill();
  }

  // Backboard Stanchion & 3D Glass Backboard (clearly visible below HUD!)
  const bx = COURT.hoopX;
  const by = COURT.backboardY;
  // Stanchion base & support arm
  ctx.fillStyle = '#2a223b';
  ctx.fillRect(bx - 12, by - 46, 24, 34);
  ctx.strokeStyle = '#e0b861';
  ctx.lineWidth = 2;
  ctx.strokeRect(bx - 12, by - 46, 24, 34);

  // Glass Backboard panel
  ctx.fillStyle = 'rgba(225, 245, 255, 0.28)';
  ctx.fillRect(bx - COURT.backboardHalfW, by - 34, COURT.backboardHalfW * 2, 40);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.strokeRect(bx - COURT.backboardHalfW, by - 34, COURT.backboardHalfW * 2, 40);

  // Inner shooter's square on backboard
  ctx.strokeStyle = '#ff7043';
  ctx.lineWidth = 2.6;
  ctx.strokeRect(bx - 22, by - 18, 44, 22);
}

function drawRunes() {
  for (const r of runes) {
    const s = 1 + Math.sin(r.pulse) * 0.14;
    ctx.save();
    ctx.translate(r.x, r.y);
    ctx.fillStyle = 'rgba(12,8,24,0.55)';
    ctx.beginPath(); ctx.ellipse(0, 6, 18 * s, 8 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = r.color; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(0, -8, 16 * s, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = r.color;
    ctx.font = '900 16px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(r.icon, 0, -2);
    ctx.restore();
  }
}

function drawHoopFront() {
  const rx = COURT.hoopX;
  const ry = COURT.hoopY - COURT.rimHeight * 0.45;
  const sway = Math.sin(netSwish * Math.PI * 4) * netSwish * 6;

  // Rim support bracket
  ctx.fillStyle = '#d84315';
  ctx.fillRect(rx - 7, COURT.backboardY + 2, 14, ry - COURT.backboardY - 4);

  // Criss-cross diamond net
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 1.9;
  for (let i = -3; i <= 3; i++) {
    const topX = rx + i * 5.6;
    const botX = rx + i * 3.4 + sway;
    ctx.beginPath();
    ctx.moveTo(topX, ry + 3);
    ctx.lineTo(botX, ry + 30);
    ctx.stroke();
  }
  // Horizontal net weave rings
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(rx - 15 + sway * 0.4, ry + 13); ctx.lineTo(rx + 15 + sway * 0.4, ry + 13);
  ctx.moveTo(rx - 12 + sway * 0.8, ry + 23); ctx.lineTo(rx + 12 + sway * 0.8, ry + 23);
  ctx.stroke();

  // Bright Orange Rim (outer glow + crisp ring)
  ctx.strokeStyle = 'rgba(255,87,34,0.45)';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.ellipse(rx, ry, COURT.rimRadius * 1.18, COURT.rimRadius * 0.58, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#ff5722';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(rx, ry, COURT.rimRadius * 1.18, COURT.rimRadius * 0.58, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawPassTarget() {
  if (phase !== 'playing' || ball.state !== 'held' || !ball.holder || !ball.holder.isHuman) return;
  const passer = ball.holder;
  if (passer.isChargingShot || passer.stunTimer > 0) return;
  const target = findPassTarget(passer);
  if (!target) return;
  const pulse = 0.5 + 0.5 * Math.sin(tGlobal * 8);
  ctx.save();
  ctx.strokeStyle = '#7affb8';
  ctx.globalAlpha = 0.25 + pulse * 0.16;
  ctx.lineWidth = 2.4;
  ctx.setLineDash([8, 10]);
  ctx.beginPath();
  ctx.moveTo(passer.x, passer.y + 2);
  ctx.lineTo(target.x, target.y + 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 0.58 + pulse * 0.3;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(target.x, target.y + 2, 32 + pulse * 4, 13 + pulse * 1.8, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawEntities() {
  drawPassTarget();
  const sorted = [...players].sort((a, b) => a.y - b.y);
  let ballDrawn = false;
  for (const p of sorted) {
    if (!ballDrawn && ball.y < p.y) { drawBall(); ballDrawn = true; }
    drawPlayer(p);
  }
  if (!ballDrawn) drawBall();
}

function drawPlayer(p) {
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 4, 24, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Team ring
  ctx.strokeStyle = p.isHuman ? '#00e676' : p.faction.colorB;
  ctx.lineWidth = p.isHuman ? 4 : 2.4;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 2, 28, 11, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Hot-hand / turbo aura
  if (p.turboTimer > 0 || p.powerTimer > 0) {
    ctx.strokeStyle = p.powerTimer > 0 ? '#ffba6b' : '#7affb8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 2, 34, 14, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // On-player shot charge arc
  if (p.isChargingShot) {
    ctx.strokeStyle = Math.abs(p.shotCharge - 0.76) < 0.09 ? '#69f0ae' : '#ffd54f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(p.x, p.y - 34, 34, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p.shotCharge);
    ctx.stroke();
  }

  // Sprite
  const img = sprites[p.faction.id];
  const bob = Math.sin(p.animTimer) * 2.5;
  const drawY = p.y - p.z * 0.65 - 66 + bob;
  ctx.save();
  ctx.translate(p.x, drawY + 36);
  if (!p.facingRight) ctx.scale(-1, 1);
  if (img && img.complete && img.naturalWidth > 0) {
    // Keep sculpted sprites in proportion and centered beneath their feet.
    const height = 74;
    const { spriteAnchor } = p.faction;
    const width = spriteAnchor == null ? 70 : height * img.naturalWidth / img.naturalHeight;
    ctx.drawImage(img, -(spriteAnchor ?? 0.5) * width, -39, width, height);
  } else {
    ctx.fillStyle = p.faction.colorA;
    ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();

  // Active-player bobbing chevron
  if (p.isHuman && phase === 'playing') {
    const cBob = Math.sin(tGlobal * 6) * 3.5;
    const cy = drawY - 12 + cBob;
    ctx.save();
    ctx.fillStyle = '#69f0ae';
    ctx.strokeStyle = 'rgba(10,14,24,0.9)';
    ctx.lineWidth = 2.6;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(p.x, cy + 9);
    ctx.lineTo(p.x - 8, cy - 1);
    ctx.lineTo(p.x + 8, cy - 1);
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
    ctx.restore();
  }

  // Stun stars
  if (p.stunTimer > 0) {
    ctx.fillStyle = '#ffd54f';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    const a = p.stunTimer * 8;
    ctx.fillText('★', p.x + Math.cos(a) * 18, drawY - 4);
    ctx.fillText('★', p.x - Math.cos(a) * 18, drawY - 4);
  }

  // Role tag
  ctx.font = 'bold 11px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(14,10,26,0.82)';
  ctx.fillRect(p.x - 24, p.y + 13, 48, 15);
  ctx.fillStyle = p.isHuman ? '#69f0ae' : p.faction.colorB;
  ctx.fillText(p.posTag, p.x, p.y + 24);
}

function drawBall() {
  // Shot trail
  if (ball.state === 'shooting' && ball.trail.length > 1) {
    for (let i = 0; i < ball.trail.length; i++) {
      const tr = ball.trail[i];
      ctx.fillStyle = ball.isDunk ? `rgba(255,140,60,${(i / ball.trail.length) * 0.5})` : `rgba(255,215,100,${(i / ball.trail.length) * 0.4})`;
      ctx.beginPath();
      ctx.arc(tr.x, tr.y, 4 + (i / ball.trail.length) * 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const s = clamp(1 - ball.z / 300, 0.35, 1);
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 4, 12 * s, 5 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  const by = ball.y - ball.z * 0.65;
  const grad = ctx.createRadialGradient(ball.x - 4, by - 4, 2, ball.x, by, 13);
  grad.addColorStop(0, '#ffb74d');
  grad.addColorStop(0.6, '#e65100');
  grad.addColorStop(1, '#8d2a00');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(ball.x, by, 12.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#3e1200'; ctx.lineWidth = 1.4; ctx.stroke();
}

function drawParticles() {
  for (const pt of particles) {
    ctx.save();
    ctx.globalAlpha = clamp(pt.ttl / pt.maxTtl, 0, 1);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

function drawAmbient() {
  ctx.fillStyle = stage.ambient;
  for (const a of ambient) {
    ctx.globalAlpha = a.a;
    ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawCallouts() {
  ctx.textAlign = 'center';
  for (const c of callouts) {
    ctx.save();
    ctx.globalAlpha = clamp(c.ttl / c.maxTtl, 0, 1);
    ctx.font = '900 19px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#0d0917';
    ctx.fillText(c.text, c.x + 2, c.y + 2);
    ctx.fillStyle = c.color;
    ctx.fillText(c.text, c.x, c.y);
    ctx.restore();
  }
}

// ---------------------------------------------------------------- HUD sync
function syncHud() {
  $('score').textContent = `${hostScore} - ${awayScore}`;

  const mins = Math.floor(matchTime / 60);
  const secs = Math.floor(matchTime % 60).toString().padStart(2, '0');
  const clockEl = $('clock');
  clockEl.textContent = isOvertime ? `OT ${secs}s` : `${mins}:${secs}`;
  clockEl.classList.toggle('ot', isOvertime);

  const scEl = $('shotClock');
  scEl.textContent = Math.ceil(shotClock);
  scEl.classList.toggle('low', shotClock <= 5);

  const bp = $('bannerPill');
  bp.textContent = bannerText;
  bp.classList.toggle('clear', needsBallClear);

  const human = getHuman();
  const awayLead = players.find((p) => p.team === 'away');
  if (human) {
    const hPct = human.specialCharges > 0 ? 100 : Math.min(100, Math.round((human.specialEnergy / 1000) * 100));
    $('barHome').style.width = `${hPct}%`;
    $('subSkill').textContent = human.specialCharges > 0 ? `×${human.specialCharges} READY` : `${hPct}%`;
    $('btnSkill').classList.toggle('ready', human.specialCharges > 0);
  }
  if (awayLead) {
    const aPct = awayLead.specialCharges > 0 ? 100 : Math.min(100, Math.round((awayLead.specialEnergy / 1000) * 100));
    $('barAway').style.width = `${aPct}%`;
  }

  const hasBall = ball.state === 'held' && ball.holder === human;
  const onOffense = offenseTeam === 'host';
  $('lblShoot').textContent = hasBall ? 'SHOOT' : 'BLOCK';
  $('subShoot').textContent = hasBall ? 'HOLD' : 'JUMP';
  $('lblPass').textContent = hasBall ? 'PASS' : (onOffense ? 'CALL' : 'STEAL');
  $('lblDrive').textContent = onOffense ? 'DRIVE' : 'AUTO';

  if (human && human.isChargingShot) {
    shotMeterWrap.classList.remove('hidden');
    shotMeterFill.style.width = `${Math.round(human.shotCharge * 100)}%`;
  } else {
    shotMeterWrap.classList.add('hidden');
  }
}

// ---------------------------------------------------------------- UI & Touch Controls
$('btnPause').addEventListener('click', () => {
  if (!running) return;
  paused = true;
  $('pauseScoreText').textContent = `${homeFac.short} ${hostScore} - ${awayScore} ${awayFac.short}`;
  pauseOverlay.classList.remove('hidden');
});
$('btnResume').addEventListener('click', () => { paused = false; pauseOverlay.classList.add('hidden'); });
$('btnRestart').addEventListener('click', startMatch);
$('btnPlayAgain').addEventListener('click', () => {
  if (cup && cup.active) returnTo('index.html?cup=1');
  else startMatch();
});
$('btnPauseSetup').addEventListener('click', () => returnTo('index.html?setup=1'));
$('btnEndSetup').addEventListener('click', () => returnTo('index.html?setup=1'));
$('btnPauseMenu').addEventListener('click', () => returnTo('index.html'));
$('btnEndMenu').addEventListener('click', () => returnTo('index.html'));
const btnEnergyHubEl = document.getElementById('btnEnergyHub');
if (btnEnergyHubEl) btnEnergyHubEl.addEventListener('click', () => returnTo('index.html'));

// Top-corner Settings Overlay (Difficulty, Character/Team, Stage, Audio)
const settingsOverlay = $('settingsOverlay');
let settingsNeedsRestart = false;
function syncHoopsSettingsUI() {
  if (!settingsOverlay) return;
  const teamSeg = $('setHomeTeamSeg');
  if (teamSeg && !teamSeg.children.length) {
    teamSeg.innerHTML = Object.values(FACTIONS).map((f) => `<button type="button" data-val="${f.id}">${f.short}</button>`).join('');
  }
  const stageSeg = $('setStageSeg');
  if (stageSeg && !stageSeg.children.length) {
    stageSeg.innerHTML = Object.values(STAGES).map((s) => `<button type="button" data-val="${s.id}">${s.name.split(' ')[0]}</button>`).join('');
  }
  settingsOverlay.querySelectorAll('.seg').forEach((seg) => {
    const k = seg.dataset.key;
    const cur = (k === 'sound' || k === 'music') ? (settings[k] !== false ? 'on' : 'off') : String(settings[k] || '');
    seg.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.val === cur));
  });
}
if ($('btnSettings') && settingsOverlay) {
  $('btnSettings').addEventListener('click', () => {
    paused = true;
    settingsNeedsRestart = false;
    syncHoopsSettingsUI();
    settingsOverlay.classList.remove('hidden');
  });
  settingsOverlay.addEventListener('click', (e) => {
    const btn = e.target.closest('.seg button');
    if (!btn) return;
    const seg = btn.closest('.seg');
    const k = seg.dataset.key;
    const v = btn.dataset.val;
    if (k === 'sound' || k === 'music') {
      settings[k] = v === 'on';
      if (bgm) bgm.sync(settings.music !== false, false);
      if (stadiumAudio) stadiumAudio.sync(settings.music !== false || settings.sound !== false, running && !paused);
    } else if (k === 'difficulty') {
      settings.difficulty = v;
      Object.assign(diffCfg, DIFFS[v] || DIFFS.normal);
      if (DIFF_RANK[v] < DIFF_RANK[aiRewardDifficulty]) aiRewardDifficulty = v;
    } else if (k === 'homeTeam') {
      if (settings.homeTeam !== v) { settings.homeTeam = v; settingsNeedsRestart = true; }
    } else if (k === 'stage') {
      if (settings.stage !== v) { settings.stage = v; settingsNeedsRestart = true; }
    }
    if (Shared && Shared.saveSettings) Shared.saveSettings(settings);
    else try { localStorage.setItem('arcane_cup_settings_v1', JSON.stringify(settings)); } catch (_) {}
    syncHoopsSettingsUI();
  });
  const closeHoopsSettings = () => {
    settingsOverlay.classList.add('hidden');
    if (settingsNeedsRestart) {
      window.location.reload();
    } else {
      paused = false;
    }
  };
  $('btnSettingsDone').addEventListener('click', closeHoopsSettings);
  if ($('btnSettingsBack')) $('btnSettingsBack').addEventListener('click', closeHoopsSettings);
}

// Android hardware / OS back button handler (invoked by MainActivity.java)
window.__arcaneHandleBack = function () {
  if (settingsOverlay && !settingsOverlay.classList.contains('hidden')) {
    if ($('btnSettingsDone')) $('btnSettingsDone').click();
    return true;
  }
  if (pauseOverlay && !pauseOverlay.classList.contains('hidden')) {
    if ($('btnResume')) $('btnResume').click();
    return true;
  }
  if (endOverlay && !endOverlay.classList.contains('hidden')) {
    returnTo('index.html');
    return true;
  }
  if (running && !paused) {
    if ($('btnPause')) $('btnPause').click();
    return true;
  }
  returnTo('index.html');
  return true;
};

// Touch Joystick
const joyBase = $('joyBase');
const joyKnob = $('joyKnob');
let joyPid = null;
function updateJoy(cx, cy) {
  const rect = joyBase.getBoundingClientRect();
  const ox = rect.left + rect.width / 2, oy = rect.top + rect.height / 2;
  const maxR = rect.width * 0.4;
  let dx = cx - ox, dy = cy - oy, d = Math.hypot(dx, dy);
  if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; }
  touchMove.x = dx / maxR; touchMove.y = dy / maxR;
  joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
  if (typeof onHoopsFtueMove === 'function' && Math.hypot(touchMove.x, touchMove.y) > 0.35) onHoopsFtueMove();
}
joyBase.addEventListener('pointerdown', (e) => { joyPid = e.pointerId; joyBase.setPointerCapture(e.pointerId); updateJoy(e.clientX, e.clientY); });
joyBase.addEventListener('pointermove', (e) => { if (e.pointerId === joyPid) updateJoy(e.clientX, e.clientY); });
const resetJoy = (e) => { if (e.pointerId !== joyPid) return; joyPid = null; touchMove.x = touchMove.y = 0; joyKnob.style.transform = 'translate(0,0)'; };
joyBase.addEventListener('pointerup', resetJoy);
joyBase.addEventListener('pointercancel', resetJoy);

// Action buttons
const btnShoot = $('btnShoot');
btnShoot.addEventListener('pointerdown', (e) => { e.preventDefault(); touchShootHeld = true; btnShoot.classList.add('held'); triggerShootOrBlockStart(); });
const relShoot = () => { if (touchShootHeld) { touchShootHeld = false; btnShoot.classList.remove('held'); triggerShootRelease(); } };
btnShoot.addEventListener('pointerup', relShoot);
btnShoot.addEventListener('pointercancel', relShoot);

$('btnPass').addEventListener('pointerdown', (e) => { e.preventDefault(); triggerPassOrSteal(); if (typeof onHoopsFtueAction === 'function') onHoopsFtueAction('pass'); });
$('btnSwitch').addEventListener('pointerdown', (e) => { e.preventDefault(); triggerSwitchTeammate(); });
$('btnSkill').addEventListener('pointerdown', (e) => { e.preventDefault(); triggerSpecialSkill(); if (typeof onHoopsFtueAction === 'function') onHoopsFtueAction('skill'); });

const btnDrive = $('btnDrive');
btnDrive.addEventListener('pointerdown', (e) => { e.preventDefault(); touchDriveHeld = true; btnDrive.classList.add('held'); if (typeof onHoopsFtueAction === 'function') onHoopsFtueAction('drive'); });
const relDrive = () => { touchDriveHeld = false; btnDrive.classList.remove('held'); };
btnDrive.addEventListener('pointerup', relDrive);
btnDrive.addEventListener('pointercancel', relDrive);

// Keyboard
window.addEventListener('keydown', (e) => {
  if (keys.has(e.code)) return;
  keys.add(e.code);
  if (e.code === 'Space') triggerShootOrBlockStart();
  else if (e.code === 'KeyF') triggerPassOrSteal();
  else if (e.code === 'KeyQ') triggerSwitchTeammate();
  else if (e.code === 'KeyE') triggerSpecialSkill();
  else if (e.code === 'KeyP' || e.code === 'Escape') { if (running) $('btnPause').click(); }
});
window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
  if (e.code === 'Space') triggerShootRelease();
});

// ---------------------------------------------------------------- Interactive Basketball FTUE
const HOOPS_FTUE_STEPS = [
  { title: 'DRIBBLE & MOVE', msg: 'Drag the joystick to dribble around the court!', pulse: 'joy' },
  { title: 'PASS THE BALL', msg: 'Tap PASS to dish the ball to a teammate.', pulse: 'pass' },
  { title: 'DRIVE / DASH', msg: 'Hold DRIVE to burst past the defender!', pulse: 'drive' },
  { title: 'CAST POWER', msg: 'Tap POWER to unleash your team’s arcane ability!', pulse: 'skill' },
  { title: 'SCORE A BASKET!', msg: 'Hold SHOOT and release in the green zone to score!', pulse: 'shoot' },
];
const hoopsFtue = { active: false, step: 0, moveTicks: 0 };
const elHoopsFtueBackdrop = $('ftueBackdrop');
const elHoopsFtueBar = $('ftueBar');
const elHoopsFtueTitle = $('ftueTitle');
const elHoopsFtueMsg = $('ftueMsg');
const elHoopsFtueDots = $('ftueDots');
const btnHoopsFtueSkip = $('btnFtueSkip');

function clearHoopsFtuePulses() {
  [$('joyBase'), $('btnPass'), $('btnDrive'), $('btnSkill'), $('btnShoot'), $('btnSwitch')].forEach((el) => {
    if (el) {
      el.classList.remove('ftue-pulse');
      el.classList.remove('ftue-locked');
    }
  });
  document.body.classList.remove('ftue-active');
  if (elHoopsFtueBackdrop) elHoopsFtueBackdrop.classList.add('hidden');
}

function renderHoopsFtue() {
  clearHoopsFtuePulses();
  if (!elHoopsFtueBar) return;
  if (!hoopsFtue.active) {
    elHoopsFtueBar.classList.add('hidden');
    return;
  }
  document.body.classList.add('ftue-active');
  if (elHoopsFtueBackdrop) elHoopsFtueBackdrop.classList.remove('hidden');
  elHoopsFtueBar.classList.remove('hidden');
  const s = HOOPS_FTUE_STEPS[Math.min(hoopsFtue.step, HOOPS_FTUE_STEPS.length - 1)];
  if (elHoopsFtueTitle) elHoopsFtueTitle.textContent = s.title;
  if (elHoopsFtueMsg) elHoopsFtueMsg.textContent = s.msg;
  if (elHoopsFtueDots) {
    elHoopsFtueDots.querySelectorAll('i').forEach((d, idx) => {
      d.classList.toggle('done', idx < hoopsFtue.step);
      d.classList.toggle('cur', idx === hoopsFtue.step);
    });
  }
  const targetMap = {
    joy: $('joyBase'),
    pass: $('btnPass'),
    drive: $('btnDrive'),
    skill: $('btnSkill'),
    shoot: $('btnShoot'),
  };
  const targetEl = targetMap[s.pulse];
  if (targetEl) targetEl.classList.add('ftue-pulse');
  // Lock all other action buttons so the player focuses on the requested control
  [$('btnPass'), $('btnDrive'), $('btnSkill'), $('btnShoot'), $('btnSwitch')].forEach((el) => {
    if (el && el !== targetEl) el.classList.add('ftue-locked');
  });
}

function finishHoopsFtue() {
  if (!hoopsFtue.active) return;
  hoopsFtue.active = false;
  settings.hoopsFtueDone = true;
  if (Shared && Shared.saveSettings) Shared.saveSettings(settings);
  else try { localStorage.setItem('arcane_cup_settings_v1', JSON.stringify(settings)); } catch (_) {}
  renderHoopsFtue();
}

function advanceHoopsFtue() {
  if (!hoopsFtue.active) return;
  hoopsFtue.step += 1;
  if (hoopsFtue.step === 3) {
    // Give the player a full power charge so they can immediately test POWER
    const human = players.find((p) => p.team === 'host' && p.isHuman) || players[0];
    if (human) human.specialCharges = Math.max(1, human.specialCharges || 0);
  }
  if (hoopsFtue.step >= HOOPS_FTUE_STEPS.length) {
    finishHoopsFtue();
    return;
  }
  renderHoopsFtue();
}

function maybeStartHoopsFtue() {
  const fromModeSelect = typeof window !== 'undefined' && window.location && window.location.search && window.location.search.includes('ftue=1');
  if (!fromModeSelect || settings.hoopsFtueDone) {
    hoopsFtue.active = false;
    renderHoopsFtue();
    return;
  }
  hoopsFtue.active = true;
  hoopsFtue.step = 0;
  hoopsFtue.moveTicks = 0;
  renderHoopsFtue();
}

function onHoopsFtueMove() {
  if (!hoopsFtue.active || hoopsFtue.step !== 0) return;
  hoopsFtue.moveTicks += 1;
  if (hoopsFtue.moveTicks >= 12) advanceHoopsFtue();
}

function onHoopsFtueAction(action) {
  if (!hoopsFtue.active) return;
  if (hoopsFtue.step === 1 && action === 'pass') advanceHoopsFtue();
  else if (hoopsFtue.step === 2 && action === 'drive') advanceHoopsFtue();
  else if (hoopsFtue.step === 3 && action === 'skill') advanceHoopsFtue();
}

function onHoopsFtueScore() {
  if (!hoopsFtue.active) return;
  if (hoopsFtue.step === 4) finishHoopsFtue();
}

if (btnHoopsFtueSkip) btnHoopsFtueSkip.addEventListener('click', finishHoopsFtue);

// ---------------------------------------------------------------- loop
let lastTs = 0, hudAcc = 0;
function loop(ts) {
  const dt = Math.min(0.04, Math.max(0, (ts - lastTs) / 1000));
  lastTs = ts;
  if (running && !paused) {
    if (commentator) commentator.tick(dt, settings.sound !== false, running && !paused);
    if (hitStop > 0) hitStop = Math.max(0, hitStop - dt);
    else update(dt);
    hudAcc += dt;
    if (hudAcc >= 0.08) { hudAcc = 0; syncHud(); }
  }
  render();
  requestAnimationFrame(loop);
}

startMatch();
requestAnimationFrame((ts) => { lastTs = ts; loop(ts); });
})();
