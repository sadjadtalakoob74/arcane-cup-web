/* Arcane Cup — Shared Core Module (Settings, Career, Cup Persistence, Audio) */
(() => {
'use strict';

const SETTINGS_KEY = 'arcaneCup.settings.v2';
const CAREER_KEY = 'arcaneCup.career.v1';
const CUP_KEY = 'arcaneCup.cup.v1';
const META_KEY = 'arcaneCup.meta.v1';
// Flip to true later to restore Basketball / Hoops across the game.
const HOOPS_ENABLED = false;
// Flip to true later to restore Club Kits in the shop and team screens.
const CLUB_KITS_ENABLED = false;
// Flip to true later to restore the Crown Badge in the shop and matches.
const CROWN_BADGE_ENABLED = false;

const FACTION_LIST = ['wizards', 'necromancers', 'elves', 'barbarians', 'avengers', 'hogwarts'];
const STAGE_LIST = ['emerald', 'frost', 'crypt', 'volcano'];
const DIFF_NAMES = { easy: 'Easy', normal: 'Normal', hard: 'Hard' };
const DIFF_RANK = { '': 0, easy: 1, normal: 2, hard: 3 };
const CUP_ROUNDS = [
  { tag: 'QF', title: 'Quarterfinal' },
  { tag: 'SF', title: 'Semifinal' },
  { tag: 'FINAL', title: 'Grand Final' },
];

function arcaneDefaultLanguage() {
  try {
    if (typeof navigator !== 'undefined') {
      const primary = (navigator.languages && navigator.languages[0]) || navigator.language || 'en';
      const lang = String(primary || '').toLowerCase().replace(/_/g, '-');
      if (lang === 'fa' || lang.indexOf('fa-') === 0) return 'fa';
    }
  } catch (_) {}
  return 'en';
}
const DEFAULT_SETTINGS = {
  sound: true, music: true, vibrate: true, difficulty: 'normal', minutes: 2, goalTarget: 5,
  stickSide: 'left', ctrlSize: 'medium',
  homeTeam: 'wizards', awayTeam: 'necromancers', stage: 'emerald', sport: 'football',
  ballSkin: 'classic', goalFx: 'classic', crownBadge: false,
  teamSize: 3, teamSizeSet: false,
  matchView: 'horizontal',
  ftueDone: false,
  hoopsFtueDone: false,
  floatingJoy: false,
  dragAim: true,
  announcer: true,
  arcadeMod: 'none',
  displayName: '',
  language: arcaneDefaultLanguage(),
  factionPerks: { wizards: 'mana', necromancers: 'mana', elves: 'mana', barbarians: 'mana', avengers: 'mana', hogwarts: 'mana' },
};
const TEAM_SIZE_KEYS = ['teamSize', 'players', 'playersPerTeam', 'numPlayers', 'rosterSize', 'teamPlayers', 'playersPerSide', 'teamCount', 'numTeam', 'teams', 'squadSize'];
function normalizeTeamSize(s, provided) {
  if (!provided) {
    s.teamSize = 3;
    return s;
  }
  if (![2, 3, 5].includes(s.teamSize)) s.teamSize = 3;
  return s;
}

const DEFAULT_CAREER = {
  matches: 0, wins: 0, goals: 0, streak: 0, bestStreak: 0, lossStreak: 0, cupsWon: 0,
  hoopsMatches: 0, hoopsWins: 0, hoopsPoints: 0, hoopsThrees: 0, hoopsCupsWon: 0,
  dualCupsWon: 0, bestDiff: '',
  factionPlays: { wizards: 0, necromancers: 0, elves: 0, barbarians: 0, avengers: 0, hogwarts: 0 },
};

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}

function loadSettings(overrides) {
  const s = { ...DEFAULT_SETTINGS, ...(overrides || {}) };
  let teamSizeProvided = false;
  if (overrides) {
    for (const k of TEAM_SIZE_KEYS) {
      if (k === 'teamSize') continue;
      if (typeof overrides[k] === 'number' && [2, 3, 5].includes(overrides[k])) { s.teamSize = overrides[k]; teamSizeProvided = true; break; }
    }
    if (overrides.teamSizeSet === true) teamSizeProvided = true;
  }
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null');
    if (saved && typeof saved === 'object') {
      for (const k in DEFAULT_SETTINGS) {
        if (typeof saved[k] === typeof DEFAULT_SETTINGS[k]) s[k] = saved[k];
      }
      // Older saves used Sound for the soundtrack too. Keep that silence until Music is chosen.
      if (typeof saved.music !== 'boolean' && saved.sound === false) s.music = false;
      if (saved.teamSizeSet === true) teamSizeProvided = true;
      for (const k of TEAM_SIZE_KEYS) {
        if (k === 'teamSize') continue;
        if (typeof saved[k] === 'number' && [2, 3, 5].includes(saved[k])) { s.teamSize = saved[k]; teamSizeProvided = true; break; }
      }
    }
  } catch (_) {}
  if (!['easy', 'normal', 'hard'].includes(s.difficulty)) s.difficulty = 'normal';
  if (![1, 2, 3].includes(s.minutes)) s.minutes = 2;
  if (![3, 5, 9].includes(s.goalTarget)) s.goalTarget = 5;
  normalizeTeamSize(s, teamSizeProvided);
  if (!['left', 'right'].includes(s.stickSide)) s.stickSide = 'left';
  s.matchView = 'horizontal';
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      if (saved && typeof saved === 'object' && saved.matchView !== 'horizontal') {
        saved.matchView = 'horizontal';
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(saved));
      }
    }
  } catch (_) {}
  if (!['small', 'medium', 'large'].includes(s.ctrlSize)) s.ctrlSize = 'medium';
  if (!FACTION_LIST.includes(s.homeTeam)) s.homeTeam = 'wizards';
  if (!FACTION_LIST.includes(s.awayTeam)) s.awayTeam = 'necromancers';
  if (!STAGE_LIST.includes(s.stage)) s.stage = 'emerald';
  if (!['football', 'basketball'].includes(s.sport)) s.sport = 'football';
  if (!['classic', 'golden', 'inferno', 'frost', 'void', 'eclipse'].includes(s.ballSkin)) s.ballSkin = 'classic';
  if (!['classic', 'lightning', 'meteor', 'confetti'].includes(s.goalFx)) s.goalFx = 'classic';
  if (!['none', 'golden_goal', 'chaos_cd', 'giant_ball', 'no_gk', 'shootout_3pt'].includes(s.arcadeMod)) s.arcadeMod = 'none';
  if (!['en', 'fa'].includes(s.language)) s.language = arcaneDefaultLanguage();
  try {
    const savedLang = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null');
    if (s.language === 'fa' && arcaneDefaultLanguage() === 'en' && !(savedLang && savedLang.languageChosen === true)) {
      s.language = 'en';
    }
  } catch (_) {}
  if (!s.factionPerks || typeof s.factionPerks !== 'object') s.factionPerks = { ...DEFAULT_SETTINGS.factionPerks };
  return s;
}

function saveSettings(s) {
  // Hoops only loads its known settings. Keep football's wallet and cosmetics.
  let saved;
  try { saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null'); } catch (_) {}
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...saved, ...s })); } catch (_) {}
}

function loadCareer() {
  const c = { ...DEFAULT_CAREER, factionPlays: { ...DEFAULT_CAREER.factionPlays } };
  try {
    const saved = JSON.parse(localStorage.getItem(CAREER_KEY) || 'null');
    if (saved && typeof saved === 'object') {
      for (const k of ['matches', 'wins', 'goals', 'streak', 'bestStreak', 'lossStreak', 'cupsWon', 'hoopsMatches', 'hoopsWins', 'hoopsPoints', 'hoopsThrees', 'hoopsCupsWon', 'dualCupsWon']) {
        if (typeof saved[k] === 'number' && Number.isFinite(saved[k])) c[k] = saved[k];
      }
      if (typeof saved.bestDiff === 'string' && saved.bestDiff in DIFF_RANK) c.bestDiff = saved.bestDiff;
      if (saved.factionPlays && typeof saved.factionPlays === 'object') {
        for (const id of FACTION_LIST) {
          if (typeof saved.factionPlays[id] === 'number') c.factionPlays[id] = saved.factionPlays[id];
        }
      }
    }
  } catch (_) {}
  return c;
}

function saveCareer(c) {
  try { localStorage.setItem(CAREER_KEY, JSON.stringify(c)); } catch (_) {}
}

function recordCareerMatch(c, opts) {
  const { sport, won, score = 0, threes = 0, homeTeam = 'wizards', difficulty = 'normal' } = opts;
  c.factionPlays[homeTeam] = (c.factionPlays[homeTeam] || 0) + 1;
  if (sport === 'basketball') {
    c.hoopsMatches = (c.hoopsMatches || 0) + 1;
    c.hoopsPoints = (c.hoopsPoints || 0) + score;
    c.hoopsThrees = (c.hoopsThrees || 0) + threes;
    if (won) c.hoopsWins = (c.hoopsWins || 0) + 1;
  } else {
    c.matches = (c.matches || 0) + 1;
    c.goals = (c.goals || 0) + score;
    if (won) c.wins = (c.wins || 0) + 1;
  }
  if (won) {
    c.streak = (c.streak || 0) + 1;
    if (c.streak > (c.bestStreak || 0)) c.bestStreak = c.streak;
    if (DIFF_RANK[difficulty] > DIFF_RANK[c.bestDiff || '']) c.bestDiff = difficulty;
  } else {
    c.streak = 0;
  }
  return c;
}

function hasGoldenBall(c) {
  return ((c.cupsWon || 0) + (c.hoopsCupsWon || 0) + (c.dualCupsWon || 0)) >= 1;
}
function hasChampionCrown(c) {
  return (c.goals || 0) >= 25;
}
function isGrandmaster(trophies) {
  return Number.isSafeInteger(trophies) && getRankInfo(trophies).cur.id === 'grandmaster';
}

function createCupBracket(mode, homeTeam) {
  const m = ['football', 'hoops', 'dual'].includes(mode) ? mode : 'football';
  const opps = shuffle(FACTION_LIST.filter((id) => id !== homeTeam)).slice(0, CUP_ROUNDS.length);
  const stgs = shuffle(STAGE_LIST).slice(0, 3);
  const sports = m === 'hoops'
    ? ['basketball', 'basketball', 'basketball']
    : m === 'dual'
      ? ['football', 'basketball', 'football']
      : ['football', 'football', 'football'];
  return { active: true, mode: m, round: 0, opponents: opps, stages: stgs, sports, results: [], status: 'active' };
}

function loadCup() {
  try {
    const saved = JSON.parse(localStorage.getItem(CUP_KEY) || 'null');
    if (saved && typeof saved === 'object' && Array.isArray(saved.opponents) && saved.opponents.length === 3) {
      return {
        active: !!saved.active,
        mode: ['football', 'hoops', 'dual'].includes(saved.mode) ? saved.mode : 'football',
        round: Number(saved.round) || 0,
        opponents: saved.opponents,
        stages: saved.stages,
        sports: Array.isArray(saved.sports) && saved.sports.length === 3 ? saved.sports : ['football', 'football', 'football'],
        results: Array.isArray(saved.results) ? saved.results : [],
        status: saved.status || 'idle',
      };
    }
  } catch (_) {}
  return { active: false, mode: 'football', round: 0, opponents: [], stages: [], sports: ['football', 'football', 'football'], results: [], status: 'idle' };
}

function saveCup(cup) {
  try { localStorage.setItem(CUP_KEY, JSON.stringify(cup)); } catch (_) {}
}

function advanceCupRound(cup, career, scoreStr, won) {
  if (!cup || !cup.active) return cup;
  cup.results[cup.round] = { score: scoreStr, won };
  if (won) {
    cup.round++;
    if (cup.round >= CUP_ROUNDS.length) {
      cup.status = 'won';
      if (cup.mode === 'dual') career.dualCupsWon = (career.dualCupsWon || 0) + 1;
      else if (cup.mode === 'hoops') career.hoopsCupsWon = (career.hoopsCupsWon || 0) + 1;
      else career.cupsWon = (career.cupsWon || 0) + 1;
    }
  } else {
    cup.status = 'lost';
  }
  return cup;
}

function jitter(pct = 0.08) {
  return 1 + (Math.random() * 2 - 1) * pct;
}

function createAudioTools(getSettings) {
  let ctx = null;
  function ensure() {
    const s = getSettings();
    if (!s || !s.sound) return null;
    try {
      if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    } catch (_) { return null; }
  }
  function beep(freq, dur = 0.1, type = 'triangle', vol = 0.08, slide = 0, delay = 0) {
    const a = ensure(); if (!a) return;
    try {
      const t0 = a.currentTime + delay;
      const o = a.createOscillator(), g = a.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t0);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, slide), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(a.destination);
      o.start(t0); o.stop(t0 + dur + 0.04);
    } catch (_) {}
  }
  function noiseBurst(dur, fStart, fEnd, vol = 0.045, attack = 0.08, q = 1.3) {
    const a = ensure(); if (!a) return;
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
  function playFactionSpell(fid) {
    if (fid === 'wizards') {
      beep(1175 * jitter(0.03), 0.22, 'sine', 0.075, 1320, 0);
      beep(1568 * jitter(0.03), 0.24, 'triangle', 0.06, 1760, 0.045);
      beep(2093 * jitter(0.03), 0.30, 'sine', 0.055, 2637, 0.09);
    } else if (fid === 'necromancers') {
      beep(210 * jitter(0.04), 0.42, 'sawtooth', 0.055, 72, 0);
      beep(110 * jitter(0.04), 0.46, 'sine', 0.075, 58, 0.03);
      beep(540 * jitter(0.04), 0.30, 'triangle', 0.035, 190, 0.05);
    } else if (fid === 'elves') {
      noiseBurst(0.28, 700, 2400, 0.065, 0.04, 1.8);
      beep(680 * jitter(0.05), 0.18, 'sine', 0.055, 1480, 0.02);
    } else if (fid === 'barbarians') {
      beep(135 * jitter(0.05), 0.34, 'sawtooth', 0.085, 48, 0);
      beep(92 * jitter(0.05), 0.38, 'square', 0.055, 40, 0.02);
      noiseBurst(0.32, 320, 140, 0.07, 0.03, 1.1);
    }
  }
  function buzz(pattern) {
    const s = getSettings();
    if (!s || !s.vibrate || typeof navigator === 'undefined' || !navigator.vibrate) return;
    try { navigator.vibrate(pattern); } catch (_) {}
  }
  return { ensure, beep, noiseBurst, playFactionSpell, buzz };
}

function createMusicPlayer(srcOrTracks) {
  const trackMap = (typeof srcOrTracks === 'string')
    ? { main: srcOrTracks }
    : Object.assign({}, srcOrTracks || {});
  const audios = {};
  let currentTrack = trackMap.main ? 'main' : Object.keys(trackMap)[0];
  let enabled = false;
  let inMatch = false;
  let unlocked = false;

  function ensureAudio(name) {
    const key = name || currentTrack;
    if (!key || !trackMap[key] || typeof Audio === 'undefined') return null;
    if (audios[key]) return audios[key];
    try {
      const a = new Audio(trackMap[key]);
      a.loop = true;
      a.preload = 'auto';
      a.volume = key === 'victory' ? 0.38 : 0.34;
      audios[key] = a;
    } catch (_) {
      audios[key] = null;
    }
    return audios[key];
  }

  function pauseAll(exceptKey) {
    for (const k in audios) {
      if (k === exceptKey) continue;
      try { if (audios[k]) audios[k].pause(); } catch (_) {}
    }
  }

  function tryPlay() {
    if (!enabled || inMatch) return;
    const a = ensureAudio(currentTrack);
    if (!a) return;
    a.volume = currentTrack === 'victory' ? 0.38 : 0.34;
    try {
      const p = a.play();
      if (p && typeof p.then === 'function') {
        p.then(() => { unlocked = true; }).catch(() => {});
      } else {
        unlocked = true;
      }
    } catch (_) {}
  }

  function setTrack(name, restart) {
    const next = (name && trackMap[name]) ? name : (trackMap.main ? 'main' : currentTrack);
    const changed = next !== currentTrack;
    if (changed) pauseAll(next);
    currentTrack = next;
    const a = ensureAudio(currentTrack);
    if (a && restart) {
      try { a.currentTime = 0; } catch (_) {}
    }
    if (enabled && !inMatch) tryPlay();
  }

  function sync(isEnabled, playingMatch) {
    enabled = !!isEnabled;
    if (typeof playingMatch === 'boolean') inMatch = playingMatch;
    if (!enabled || inMatch) {
      pauseAll(null);
      return;
    }
    pauseAll(currentTrack);
    tryPlay();
  }

  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    const unlock = () => {
      const a = audios[currentTrack];
      if (enabled && !inMatch && (!unlocked || (a && a.paused))) tryPlay();
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('touchstart', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
  }
  if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    document.addEventListener('visibilitychange', () => {
      try {
        if (document.hidden) pauseAll(null);
        else if (enabled && !inMatch) tryPlay();
      } catch (_) {}
    });
  }

  return { sync, tryPlay, setTrack };
}

function createStadiumAudio() {
  let ctx = null;
  let running = false;
  let enabled = false;
  let inMatch = false;
  let masterGain = null;
  let lowFlt = null;
  let midFlt = null;
  let nodes = [];
  let startTimer = null;

  const CALM_GAIN = 0.065, TENSE_GAIN = 0.125;
  let BASE_GAIN = CALM_GAIN;
  const GOAL_GAIN = 0.23;

  function ensureCtx() {
    if (typeof window === 'undefined') return null;
    try {
      if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    } catch (_) {
      return null;
    }
  }

  function playRefWhistle(duration = 0.46) {
    const a = ensureCtx();
    if (!a) return;
    try {
      const t0 = a.currentTime;
      // Pea-whistle carrier + harmonic
      const osc = a.createOscillator();
      const osc2 = a.createOscillator();
      osc.type = 'sine';
      osc2.type = 'triangle';
      osc.frequency.setValueAtTime(2820, t0);
      osc.frequency.linearRampToValueAtTime(2940, t0 + 0.06);
      osc.frequency.setValueAtTime(2900, t0 + duration - 0.06);
      osc.frequency.linearRampToValueAtTime(2680, t0 + duration);
      osc2.frequency.setValueAtTime(5640, t0);
      osc2.frequency.linearRampToValueAtTime(5820, t0 + 0.06);

      // Pea trill LFO (fast warble)
      const lfo = a.createOscillator();
      const lfoFreqGain = a.createGain();
      const lfoAmpGain = a.createGain();
      lfo.type = 'sine';
      lfo.frequency.value = 34;
      lfoFreqGain.gain.value = 75;
      lfoAmpGain.gain.value = 0.025;
      lfo.connect(lfoFreqGain);
      lfoFreqGain.connect(osc.frequency);

      const g = a.createGain();
      const g2 = a.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.11, t0 + 0.025);
      g.gain.setValueAtTime(0.105, t0 + Math.max(0.04, duration - 0.06));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
      g2.gain.setValueAtTime(0.0001, t0);
      g2.gain.exponentialRampToValueAtTime(0.028, t0 + 0.025);
      g2.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

      lfo.connect(lfoAmpGain);
      lfoAmpGain.connect(g.gain);

      osc.connect(g);
      osc2.connect(g2);
      g.connect(a.destination);
      g2.connect(a.destination);

      // Subtle breath air around whistle frequency
      const nLen = Math.max(1, Math.floor(a.sampleRate * duration));
      const nBuf = a.createBuffer(1, nLen, a.sampleRate);
      const nData = nBuf.getChannelData(0);
      for (let i = 0; i < nLen; i++) nData[i] = Math.random() * 2 - 1;
      const nSrc = a.createBufferSource();
      nSrc.buffer = nBuf;
      const nFlt = a.createBiquadFilter();
      nFlt.type = 'bandpass';
      nFlt.frequency.value = 3000;
      nFlt.Q.value = 3.2;
      const nGain = a.createGain();
      nGain.gain.setValueAtTime(0.0001, t0);
      nGain.gain.exponentialRampToValueAtTime(0.032, t0 + 0.02);
      nGain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
      nSrc.connect(nFlt);
      nFlt.connect(nGain);
      nGain.connect(a.destination);

      osc.start(t0); osc.stop(t0 + duration + 0.04);
      osc2.start(t0); osc2.stop(t0 + duration + 0.04);
      lfo.start(t0); lfo.stop(t0 + duration + 0.04);
      nSrc.start(t0); nSrc.stop(t0 + duration + 0.04);
    } catch (_) {}
  }

  function stopLoop() {
    if (startTimer) { clearTimeout(startTimer); startTimer = null; }
    if (!running) return;
    running = false;
    try {
      if (masterGain && ctx) {
        const now = ctx.currentTime;
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setTargetAtTime(0.0001, now, 0.08);
      }
    } catch (_) {}
    const toStop = nodes.slice();
    nodes = [];
    masterGain = null;
    lowFlt = null;
    midFlt = null;
    setTimeout(() => {
      toStop.forEach((n) => {
        try { if (typeof n.stop === 'function') n.stop(); } catch (_) {}
        try { if (typeof n.disconnect === 'function') n.disconnect(); } catch (_) {}
      });
    }, 260);
  }

  function startLoop(fadeSec = 0.7) {
    if (!enabled || !inMatch || running) return;
    const a = ensureCtx();
    if (!a) return;
    try {
      const sr = a.sampleRate;
      const len = Math.floor(sr * 4);
      const buf = a.createBuffer(1, len, sr);
      const data = buf.getChannelData(0);
      // Pink-ish noise for natural stadium murmur
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
        b6 = white * 0.115926;
      }

      const src = a.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      lowFlt = a.createBiquadFilter();
      lowFlt.type = 'bandpass';
      lowFlt.frequency.value = 340;
      lowFlt.Q.value = 0.9;

      midFlt = a.createBiquadFilter();
      midFlt.type = 'bandpass';
      midFlt.frequency.value = 980;
      midFlt.Q.value = 1.1;

      const lowGain = a.createGain();
      lowGain.gain.value = 0.65;
      const midGain = a.createGain();
      midGain.gain.value = 0.55;

      // Gentle organic crowd breathing LFOs
      const lfo1 = a.createOscillator();
      const lfo1G = a.createGain();
      lfo1.frequency.value = 0.19;
      lfo1G.gain.value = 90;
      lfo1.connect(lfo1G);
      lfo1G.connect(midFlt.frequency);

      const lfo2 = a.createOscillator();
      const lfo2G = a.createGain();
      lfo2.frequency.value = 0.31;
      lfo2G.gain.value = 0.012;

      masterGain = a.createGain();
      const now = a.currentTime;
      masterGain.gain.setValueAtTime(0.0001, now);
      masterGain.gain.exponentialRampToValueAtTime(BASE_GAIN, now + fadeSec);

      lfo2.connect(lfo2G);
      lfo2G.connect(masterGain.gain);

      src.connect(lowFlt);
      src.connect(midFlt);
      lowFlt.connect(lowGain);
      midFlt.connect(midGain);
      lowGain.connect(masterGain);
      midGain.connect(masterGain);
      masterGain.connect(a.destination);

      src.start(now);
      lfo1.start(now);
      lfo2.start(now);

      nodes = [src, lfo1, lfo2, lowFlt, midFlt, lowGain, midGain, lfo1G, lfo2G, masterGain];
      running = true;
    } catch (_) {}
  }

  function startMatchSequence(isEnabled) {
    enabled = !!isEnabled;
    inMatch = true;
    stopLoop();
    if (!enabled) return;
    playRefWhistle(0.46);
    startTimer = setTimeout(() => {
      startTimer = null;
      if (enabled && inMatch) startLoop(0.8);
    }, 420);
  }

  function cheerGoal() {
    if (!enabled || !inMatch) return;
    const a = ensureCtx();
    if (!a) return;
    if (!running) startLoop(0.15);
    try {
      const now = a.currentTime;
      // Swell continuous crowd roar loudly, then ease back to low background murmur
      if (masterGain) {
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setValueAtTime(Math.max(0.01, masterGain.gain.value), now);
        masterGain.gain.linearRampToValueAtTime(GOAL_GAIN, now + 0.16);
        masterGain.gain.setValueAtTime(GOAL_GAIN * 0.92, now + 1.45);
        masterGain.gain.exponentialRampToValueAtTime(BASE_GAIN, now + 3.0);
      }
      if (midFlt) {
        midFlt.frequency.cancelScheduledValues(now);
        midFlt.frequency.setValueAtTime(midFlt.frequency.value, now);
        midFlt.frequency.linearRampToValueAtTime(1650, now + 0.2);
        midFlt.frequency.exponentialRampToValueAtTime(980, now + 2.8);
      }

      // Layer celebratory fan cheers / screams (high-mid resonant burst)
      const cDur = 2.2;
      const cLen = Math.max(1, Math.floor(a.sampleRate * cDur));
      const cBuf = a.createBuffer(1, cLen, a.sampleRate);
      const cData = cBuf.getChannelData(0);
      for (let i = 0; i < cLen; i++) cData[i] = Math.random() * 2 - 1;
      const cSrc = a.createBufferSource();
      cSrc.buffer = cBuf;
      const cFlt = a.createBiquadFilter();
      cFlt.type = 'bandpass';
      cFlt.Q.value = 1.6;
      cFlt.frequency.setValueAtTime(1250, now);
      cFlt.frequency.exponentialRampToValueAtTime(2200, now + 0.5);
      cFlt.frequency.exponentialRampToValueAtTime(1100, now + cDur);
      const cGain = a.createGain();
      cGain.gain.setValueAtTime(0.0001, now);
      cGain.gain.exponentialRampToValueAtTime(0.11, now + 0.18);
      cGain.gain.exponentialRampToValueAtTime(0.0001, now + cDur);
      cSrc.connect(cFlt);
      cFlt.connect(cGain);
      cGain.connect(a.destination);
      cSrc.start(now);
      cSrc.stop(now + cDur + 0.05);

      // Layer celebratory fan whistles (staggered high-pitched cheers/whistles)
      const whistles = [
        { delay: 0.08, f0: 2350, f1: 3150, dur: 0.26, vol: 0.032 },
        { delay: 0.28, f0: 2680, f1: 2250, dur: 0.34, vol: 0.028 },
        { delay: 0.55, f0: 2450, f1: 3320, dur: 0.30, vol: 0.026 },
        { delay: 0.92, f0: 2900, f1: 2400, dur: 0.28, vol: 0.022 },
      ];
      whistles.forEach((w) => {
        const t = now + w.delay;
        const o = a.createOscillator();
        const g = a.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(w.f0, t);
        o.frequency.exponentialRampToValueAtTime(w.f1, t + w.dur);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(w.vol, t + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, t + w.dur);
        o.connect(g);
        g.connect(a.destination);
        o.start(t);
        o.stop(t + w.dur + 0.04);
      });
    } catch (_) {}
  }

  function sync(isEnabled, playingMatch) {
    enabled = !!isEnabled;
    if (typeof playingMatch === 'boolean') inMatch = playingMatch;
    if (!enabled || !inMatch) {
      stopLoop();
      return;
    }
    if (!running && !startTimer) startLoop(0.5);
  }

  if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopLoop();
      else if (enabled && inMatch) startLoop(0.5);
    });
  }

  // 0 is normal play, 1 is the closing stretch. The crowd settles at this level.
  function setIntensity(level) {
    const next = level > 0 ? TENSE_GAIN : CALM_GAIN;
    if (next === BASE_GAIN) return;
    BASE_GAIN = next;
    if (!running || !masterGain || !ctx) return;
    try {
      const now = ctx.currentTime;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setTargetAtTime(BASE_GAIN, now, 0.6);
    } catch (_) {}
  }

  return { sync, startMatchSequence, cheerGoal, playRefWhistle, setIntensity };
}

// Funny unintelligible English/Persian-style sports commentator (Web Audio formant gibberish)
function createCommentator(getAudioContext) {
  let ac = null;
  let noiseBuf = null;
  let nextChatterIn = 3.2;
  let busyUntil = 0;
  let chatterBus = null;
  let cueBus = null;
  let cueUntil = 0;
  let cuePriority = 0;

  const VOWELS = [
    [730, 1090], // ah
    [530, 1840], // eh
    [270, 2290], // ee
    [570, 840],  // oh
    [300, 870],  // oo
    [490, 1350], // uh / Persian schwa
    [660, 1720], // ae
  ];

  // Rough phonetic shapes, not speech samples. The same buzzy voice, pitch
  // curves and gibberish lead-in make these sound like bits of the commentary.
  // Each beat is [vowel, duration, optional end vowel, optional onset color].
  const goal = [3, 0.39, [360, 1050], 1050]; // guh-oh(l)
  const superPrefix = [[4, 0.13, null, 3600], [5, 0.09, null, 1500]];
  const cues = {
    goal: { mood: 'goal', priority: 3, beats: [goal] },
    superGoal: { mood: 'goal', priority: 3, beats: [...superPrefix, goal] },
    goldenGoal: { mood: 'goal', priority: 3, beats: [[3, 0.16, [370, 1080], 1050], [5, 0.10, null, 1600], goal] },
    superShot: { mood: 'shoot', priority: 1, beats: [...superPrefix, [0, 0.25, null, 2800]] },
    onFire: { mood: 'hype', priority: 1, beats: [[0, 0.15, [470, 1150]], [0, 0.25, VOWELS[2], 2600], [5, 0.09]] },
    alleyOop: { mood: 'goal', priority: 2, beats: [[6, 0.13], [2, 0.11, null, 1200], [4, 0.25]] },
    overtime: { mood: 'hype', priority: 2, beats: [[3, 0.15], [5, 0.11, null, 2300], [0, 0.26, VOWELS[2], 1700]] },
  };

  function getCtx() {
    if (typeof window === 'undefined') return null;
    if (!ac) {
      if (getAudioContext) {
        ac = getAudioContext();
      } else {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) ac = new AC();
      }
    }
    if (!ac) return null;
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    if (!noiseBuf && ac) {
      const len = Math.floor(ac.sampleRate * 0.25);
      noiseBuf = ac.createBuffer(1, len, ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    return ac;
  }

  function say(mood = 'play', enabled = true, cue = null) {
    if (!enabled) return;
    try {
      const a = getCtx();
      if (!a || a.state !== 'running') return;
      const now = a.currentTime;
      const priority = mood === 'goal' ? 3 : (mood === 'power' || mood === 'shoot' || mood === 'hype') ? 2 : 1;
      if (now < cueUntil && (!cue || cue.priority <= cuePriority)) return;
      if (!cue && priority === 1 && now < busyUntil) return;
      if (!cue && priority === 2 && now < busyUntil - 0.35) return;

      const isGoal = mood === 'goal';
      const isHype = mood === 'hype';
      const isMiss = mood === 'miss';
      const isPass = mood === 'pass';
      const isShoot = mood === 'shoot';
      const isPower = mood === 'power';
      const isRun = mood === 'run';
      const isTackle = mood === 'tackle';

      // Funny expressive sports-announcer base pitch (randomized per phrase)
      const basePitch = isGoal ? (215 + Math.random() * 35)
        : isPower ? (205 + Math.random() * 45)
        : isShoot ? (198 + Math.random() * 38)
        : isHype ? (190 + Math.random() * 35)
        : isRun ? (172 + Math.random() * 34)
        : isPass ? (168 + Math.random() * 36)
        : isTackle ? (150 + Math.random() * 28)
        : isMiss ? (155 + Math.random() * 20)
        : (152 + Math.random() * 32);

      const leadIn = cue ? (cue.priority === 3 ? 2 : 1) : 0;
      const sylCount = cue ? leadIn + cue.beats.length
        : isGoal ? 7
        : isPower ? (4 + Math.floor(Math.random() * 3))
        : isShoot ? (3 + Math.floor(Math.random() * 3))
        : isRun ? (5 + Math.floor(Math.random() * 3))
        : isPass ? (3 + Math.floor(Math.random() * 2))
        : isTackle ? (2 + Math.floor(Math.random() * 2))
        : isHype ? (5 + Math.floor(Math.random() * 4))
        : isMiss ? 4
        : (4 + Math.floor(Math.random() * 4));

      let t = now + 0.015;
      const master = a.createGain();
      master.gain.value = isGoal ? 0.30
        : (isShoot || isPower || isHype) ? 0.25
        : (isPass || isRun || isTackle) ? 0.22
        : 0.20;
      if (!chatterBus) {
        chatterBus = a.createGain();
        chatterBus.connect(a.destination);
      }
      master.connect(cue ? a.destination : chatterBus);

      for (let i = 0; i < sylCount; i++) {
        const beat = cue && i >= leadIn ? cue.beats[i - leadIn] : null;
        const isLast = i === sylCount - 1;
        const dur = beat ? beat[1] : isGoal && isLast ? 0.48
          : isShoot && isLast ? 0.26
          : isPower && isLast ? 0.24
          : isMiss && isLast ? 0.24
          : isRun ? (0.048 + Math.random() * 0.032)
          : isPass ? (0.052 + Math.random() * 0.036)
          : (0.064 + Math.random() * 0.048);
        const gap = beat === goal && !isLast ? 0.075
          : (isGoal || isShoot) && isLast ? 0.016
          : (isRun || isPass) ? (0.010 + Math.random() * 0.020)
          : (0.014 + Math.random() * 0.028);

        // Occasional consonant plosive/fricative burst before syllable
        if (noiseBuf && (beat ? beat[3] : Math.random() < 0.72)) {
          const ns = a.createBufferSource();
          ns.buffer = noiseBuf;
          const nf = a.createBiquadFilter();
          nf.type = 'bandpass';
          nf.frequency.value = beat ? beat[3] : 1800 + Math.random() * 2500;
          nf.Q.value = 2.2;
          const ng = a.createGain();
          ng.gain.setValueAtTime(0.0001, t);
          ng.gain.exponentialRampToValueAtTime(0.32, t + 0.008);
          ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.026);
          ns.connect(nf); nf.connect(ng); ng.connect(master);
          ns.start(t);
          ns.stop(t + 0.03);
        }

        // Vocal cord source (sawtooth) + formant pair (F1 & F2)
        const osc = a.createOscillator();
        osc.type = 'sawtooth';

        // Expressive pitch inflection per syllable
        const progress = i / Math.max(1, sylCount - 1);
        let p0 = basePitch * (0.9 + Math.random() * 0.22);
        let p1 = p0 * (0.92 + Math.random() * 0.2);
        if (isGoal) {
          p0 = basePitch * (0.95 + progress * 0.35);
          p1 = isLast ? p0 * 1.12 : p0 * 1.06;
        } else if (isShoot) {
          p0 = basePitch * (0.92 + progress * 0.32);
          p1 = isLast ? p0 * 1.16 : p0 * 1.08;
        } else if (isPower) {
          p0 = basePitch * (0.85 + Math.sin(progress * Math.PI * 2.5) * 0.25 + progress * 0.22);
          p1 = p0 * (isLast ? 1.22 : 1.08);
        } else if (isRun) {
          p0 = basePitch * (0.94 + progress * 0.22 + (i % 2 ? 0.08 : -0.04));
          p1 = p0 * 1.05;
        } else if (isPass) {
          p0 = basePitch * (i % 2 === 0 ? 1.08 : 0.92);
          p1 = p0 * (isLast ? 1.14 : 0.96);
        } else if (isTackle) {
          p0 = basePitch * (1.15 - progress * 0.22);
          p1 = p0 * 0.85;
        } else if (isHype) {
          p0 = basePitch * (0.95 + progress * 0.25);
          p1 = p0 * 1.08;
        } else if (isMiss) {
          p0 = basePitch * (1.12 - progress * 0.28);
          p1 = p0 * 0.82;
        }

        osc.frequency.setValueAtTime(p0, t);
        osc.frequency.exponentialRampToValueAtTime(Math.max(70, p1), t + dur);

        // Add funny sports-announcer vibrato on sustained goal / shoot / power shout
        if (beat === goal || ((isGoal || isShoot || isPower) && isLast && dur >= 0.15)) {
          const lfo = a.createOscillator();
          const lfoGain = a.createGain();
          lfo.frequency.value = isPower ? 14.5 : 11.5;
          lfoGain.gain.value = isGoal ? 16 : 11;
          lfo.connect(lfoGain);
          lfoGain.connect(osc.frequency);
          lfo.start(t);
          lfo.stop(t + dur + 0.04);
        }

        const v = beat ? VOWELS[beat[0]] : VOWELS[Math.floor(Math.random() * VOWELS.length)];
        const f1 = a.createBiquadFilter();
        f1.type = 'bandpass';
        const vowelJitter = 0.92 + Math.random() * 0.16;
        f1.frequency.setValueAtTime(v[0] * vowelJitter, t);
        f1.Q.value = 5.2;

        const f2 = a.createBiquadFilter();
        f2.type = 'bandpass';
        f2.frequency.setValueAtTime(v[1] * (0.92 + Math.random() * 0.16), t);
        f2.Q.value = 6.6;
        if (beat && beat[2]) {
          f1.frequency.setValueAtTime(v[0] * vowelJitter, t + dur * 0.46);
          f2.frequency.setValueAtTime(v[1], t + dur * 0.46);
          f1.frequency.linearRampToValueAtTime(beat[2][0], t + dur * 0.92);
          f2.frequency.linearRampToValueAtTime(beat[2][1], t + dur * 0.92);
        }

        const env = a.createGain();
        env.gain.setValueAtTime(0.0001, t);
        env.gain.exponentialRampToValueAtTime(0.92, t + 0.015);
        env.gain.exponentialRampToValueAtTime(0.62, t + dur * 0.72);
        env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

        osc.connect(f1);
        osc.connect(f2);
        f1.connect(env);
        f2.connect(env);
        env.connect(master);

        osc.start(t);
        osc.stop(t + dur + 0.03);
        if (isLast) {
          osc.onended = () => {
            master.disconnect();
            if (cueBus === master) cueBus = null;
          };
        }
        t += dur + gap;
      }

      if (cue) {
        if (cueBus) cueBus.gain.setTargetAtTime(0, now, 0.006);
        cueBus = master;
        cueUntil = t + 0.10;
        cuePriority = cue.priority;
        const gain = chatterBus.gain;
        gain.cancelScheduledValues(now);
        gain.setTargetAtTime(0, now, 0.006);
        gain.setTargetAtTime(1, cueUntil, 0.02);
      }
      busyUntil = t + 0.18;
      nextChatterIn = 2.8 + Math.random() * 2.4;
    } catch (_) {}
  }

  function callout(id, enabled = true, onFire = false) {
    if (!Object.prototype.hasOwnProperty.call(cues, id)) return;
    const cue = cues[id];
    // A streak goal gets one continuous line, with no second voice competing
    // for the score callout. Keep the goal beat plosive and sustained.
    const phrase = onFire && cue.priority === 3 ? { ...cue, beats: [...cue.beats, ...cues.onFire.beats] } : cue;
    say(cue.mood, enabled, phrase);
  }

  function tick(dt, enabled, active) {
    if (!enabled || !active) return;
    nextChatterIn -= dt;
    if (nextChatterIn <= 0) {
      say('play', enabled);
      nextChatterIn = 3.0 + Math.random() * 2.6;
    }
  }

  function reset() {
    nextChatterIn = 1.4 + Math.random() * 1.2;
    busyUntil = 0;
    cueUntil = 0;
    cuePriority = 0;
    if (cueBus) {
      cueBus.gain.setTargetAtTime(0, ac.currentTime, 0.006);
      cueBus = null;
    }
    if (chatterBus) {
      chatterBus.gain.cancelScheduledValues(ac.currentTime);
      chatterBus.gain.setTargetAtTime(1, ac.currentTime, 0.02);
    }
  }

  return { say, callout, tick, reset };
}

// ---------------------------------------------------------------- Meta-Game Progression, Shop, Daily Quests, Trophy Road & League Season
const BALL_SKINS = [
  { id: 'classic', name: 'Classic Orb', icon: '⚽', price: 0, desc: 'Standard arcane leather ball', colorA: '#ffffff', colorB: '#7fd6ff' },
  { id: 'inferno', name: 'Inferno Orb', icon: '🔥', price: 200, desc: 'Blazing ember core & fiery trail', colorA: '#ff6a1a', colorB: '#ffe066' },
  { id: 'frost',   name: 'Frost Crystal', icon: '❄', price: 250, desc: 'Crystalline glacial core & ice sparks', colorA: '#7fe3ff', colorB: '#e8fbff' },
  { id: 'void',    name: 'Void Sphere', icon: '🌌', price: 350, desc: 'Swirling cosmic shadow energy', colorA: '#a84cff', colorB: '#ff92ff' },
  { id: 'golden',  name: 'Golden Ball', icon: '🏆', price: 500, desc: 'Champion gold orb (or win 1 Cup)', colorA: '#ffd84d', colorB: '#fff6c2' },
  { id: 'eclipse', name: 'Eclipse Orb', icon: '🔮', price: 800, desc: 'Midnight rune core with cyan-violet starlight', colorA: '#5b2bd6', colorB: '#7af0ff' },
];

const GOAL_FX = [
  { id: 'classic',   name: 'Arcane Burst', icon: '✦', price: 0, desc: 'Classic faction energy burst', color: '#7fd6ff' },
  { id: 'lightning', name: 'Lightning Strike', icon: '⚡', price: 220, desc: 'Crackling sky bolts slam the net', color: '#7ec8ff' },
  { id: 'meteor',    name: 'Meteor Slam', icon: '☄', price: 300, desc: 'Fiery shockwave & ember rain', color: '#ff7722' },
  { id: 'confetti',  name: 'Confetti Storm', icon: '🎉', price: 260, desc: 'Royal rainbow stadium celebration', color: '#ffe588' },
];

const FACTION_PERKS = [
  { id: 'mana', name: 'Arcane Haste', icon: '⚡', price: 0, desc: '+18% Faster Spell Recharge' },
  { id: 'rune', name: 'Rune Mastery', icon: '◈', price: 140, desc: '+30% Rune & On-Fire Duration' },
];

const ARCADE_MODS = [
  { id: 'none',         name: 'Standard',        icon: '⚽', sport: 'both', desc: 'Classic Arcane Cup rules' },
  { id: 'golden_goal',  name: 'Sudden Death',    icon: '💀', sport: 'football', desc: 'First goal wins instantly!' },
  { id: 'chaos_cd',     name: '2× Spell Chaos',  icon: '⚡', sport: 'football', desc: 'Half spell cooldowns, double runes!' },
  { id: 'giant_ball',   name: 'Giant Ball',      icon: '🔮', sport: 'football', desc: 'Oversized arcane ball with wild bounces!' },
  { id: 'no_gk',        name: 'No Goalkeepers',  icon: '🔥', sport: 'football', desc: 'Open nets — pure attacking mayhem!' },
  { id: 'shootout_3pt', name: '3-Pt Shootout',   icon: '🏀', sport: 'basketball', desc: 'All 3-pointers count double in Hoops!' },
];

const LEAGUE_RANKS = [
  { id: 'bronze',      name: 'Bronze',        icon: '🥉', minTrophies: 0,    legacyMin: 0,   reward: 0 },
  { id: 'silver',      name: 'Silver',        icon: '🥈', minTrophies: 1100, legacyMin: 100, reward: 150 },
  { id: 'gold',        name: 'Gold',          icon: '🥇', minTrophies: 1250, legacyMin: 250, reward: 250 },
  { id: 'master',      name: 'Arcane Master', icon: '💎', minTrophies: 1450, legacyMin: 500, reward: 400 },
  { id: 'grandmaster', name: 'Grandmaster',   icon: '👑', minTrophies: 1750, legacyMin: 850, reward: 750 },
];
const AI_GOLD_MULTIPLIERS = { easy: 0.65, normal: 1, hard: 1.4 };

const QUEST_POOL = [
  { id: 'score_goals',   type: 'goals',        icon: '⚽', title: 'Score 5 Goals in Football',     target: 5, reward: 100 },
  { id: 'win_matches',   type: 'wins',         icon: '🏆', title: 'Win 2 Matches',                 target: 2, reward: 120 },
  { id: 'perfect_curve', type: 'perfectShots', icon: '🔥', title: 'Land 2 Perfect Curve Shots',    target: 2, reward: 130 },
  { id: 'on_fire',       type: 'onFire',       icon: '⚡', title: 'Trigger On Fire in a Match',    target: 1, reward: 110 },
  { id: 'cast_spells',   type: 'casts',        icon: '✦',  title: 'Unleash 6 Arcane Spells',       target: 6, reward: 95 },
  { id: 'win_hoops',     type: 'hoopsWins',    icon: '🏀', title: 'Win a Hoops Match',             target: 1, reward: 125 },
  { id: 'play_matches',  type: 'matches',      icon: '🎮', title: 'Play 3 Matches Today',          target: 3, reward: 90 },
];

const ACHIEVEMENTS = [
  { id: 'first_win',    icon: '⭐', name: 'First Blood',       desc: 'Win your first match' },
  { id: 'hat_trick',    icon: '🎩', name: 'Hat-Trick Hero',    desc: 'Score 3+ goals in a single match' },
  { id: 'shutout',      icon: '🛡', name: 'Iron Wall',         desc: 'Win a Football match without conceding' },
  { id: 'curve_master', icon: '🌀', name: 'Curve Master',      desc: 'Land 5 Perfect Curve shots total' },
  { id: 'on_fire_pro',  icon: '🔥', name: 'Unstoppable Blaze', desc: 'Trigger On Fire 3 times' },
  { id: 'cup_champ',    icon: '🏆', name: 'Cup Champion',      desc: 'Win any Arcane Cup tournament' },
  { id: 'league_champ', icon: '👑', name: 'League Royalty',    desc: 'Win an Arcane League Season' },
];

function todayStr() {
  try {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  } catch (_) { return '2026-12-20'; }
}

function visibleQuestPool() {
  return HOOPS_ENABLED ? QUEST_POOL.slice() : QUEST_POOL.filter((q) => q.id !== 'win_hoops' && q.type !== 'hoopsWins');
}

function generateDailyQuests(dateStr) {
  let seed = 0;
  for (let i = 0; i < dateStr.length; i++) seed = (seed * 31 + dateStr.charCodeAt(i)) >>> 0;
  const pool = visibleQuestPool();
  const picked = [];
  for (let k = 0; k < 3 && pool.length; k++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const idx = seed % pool.length;
    const q = pool.splice(idx, 1)[0];
    picked.push({ ...q, progress: 0, claimed: false });
  }
  return { date: dateStr, list: picked };
}

function sanitizeDailyQuests(daily) {
  if (!daily || !Array.isArray(daily.list)) return daily;
  if (HOOPS_ENABLED) return daily;
  const used = new Set();
  const kept = [];
  for (const q of daily.list) {
    if (!q || q.id === 'win_hoops' || q.type === 'hoopsWins') continue;
    if (q.id === 'win_matches') q.title = 'Win 2 Matches';
    kept.push(q);
    used.add(q.id);
  }
  const pool = visibleQuestPool().filter((q) => !used.has(q.id));
  while (kept.length < 3 && pool.length) {
    const next = pool.shift();
    kept.push({ ...next, progress: 0, claimed: false });
  }
  daily.list = kept;
  return daily;
}

const ENERGY_DAILY = 4;
const ENERGY_RESET_MS = 24 * 60 * 60 * 1000;
const ENERGY_PACKS = [
  { id: 'energy1', amount: 1, gems: 80 },
  { id: 'energy2', amount: 2, gems: 150 },
  { id: 'energy4', amount: 4, gems: 280 },
  { id: 'energy8', amount: 8, gems: 500 },
  { id: 'energy12', amount: 12, gems: 720 },
];

function defaultEnergy(now = Date.now()) {
  return { current: ENERGY_DAILY, resetAt: now + ENERGY_RESET_MS };
}

function defaultMeta() {
  const today = todayStr();
  return {
    gold: 150,
    trophies: 0, // frozen legacy balance; used only to honor already-earned gold milestones
    unlockedBalls: ['classic'],
    unlockedGoalFx: ['classic'],
    unlockedPerks: ['mana'],
    loginStreak: { count: 1, lastDate: today, claimedToday: false },
    dailyQuests: generateDailyQuests(today),
    claimedMilestones: ['bronze'],
    achievements: {},
    totals: { perfectShots: 0, onFire: 0, leagueWins: 0 },
    league: { active: false, homeTeam: 'wizards', round: 0, schedule: [], table: {}, status: 'idle' },
    energy: defaultEnergy(),
  };
}

function refreshEnergy(meta, now = Date.now()) {
  if (!meta) return defaultEnergy(now);
  const stamp = Number.isFinite(now) ? now : Date.now();
  if (!meta.energy || typeof meta.energy !== 'object') meta.energy = defaultEnergy(stamp);
  let current = Math.max(0, Math.floor(Number(meta.energy.current) || 0));
  let resetAt = Number(meta.energy.resetAt);
  if (!Number.isFinite(resetAt) || resetAt <= 0) resetAt = stamp + ENERGY_RESET_MS;
  if (stamp >= resetAt) {
    current = Math.max(current, ENERGY_DAILY);
    while (stamp >= resetAt) resetAt += ENERGY_RESET_MS;
  }
  meta.energy.current = current;
  meta.energy.resetAt = resetAt;
  return meta.energy;
}

function canSpendEnergy(meta, now = Date.now()) {
  const energy = refreshEnergy(meta, now);
  return !!meta && energy.current >= 1;
}

function spendEnergy(meta, now = Date.now()) {
  if (!canSpendEnergy(meta, now)) return false;
  meta.energy.current -= 1;
  saveMeta(meta);
  return true;
}

function addEnergy(meta, amount, now = Date.now()) {
  if (!meta) return 0;
  refreshEnergy(meta, now);
  const add = Math.max(0, Math.floor(Number(amount) || 0));
  meta.energy.current += add;
  saveMeta(meta);
  return meta.energy.current;
}

function energyResetMs(meta, now = Date.now()) {
  const energy = refreshEnergy(meta, now);
  const stamp = Number.isFinite(now) ? now : Date.now();
  return Math.max(0, energy.resetAt - stamp);
}

function loadMeta() {
  const base = defaultMeta();
  try {
    const saved = JSON.parse(localStorage.getItem(META_KEY) || 'null');
    if (saved && typeof saved === 'object') {
      if (typeof saved.gold === 'number' && Number.isFinite(saved.gold)) base.gold = Math.max(0, Math.floor(saved.gold));
      if (typeof saved.trophies === 'number' && Number.isFinite(saved.trophies)) base.trophies = Math.max(0, Math.floor(saved.trophies));
      if (Array.isArray(saved.unlockedBalls)) base.unlockedBalls = Array.from(new Set(['classic', ...saved.unlockedBalls]));
      if (Array.isArray(saved.unlockedGoalFx)) base.unlockedGoalFx = Array.from(new Set(['classic', ...saved.unlockedGoalFx]));
      if (Array.isArray(saved.unlockedPerks)) base.unlockedPerks = Array.from(new Set(['mana', ...saved.unlockedPerks]));
      if (Array.isArray(saved.claimedMilestones)) base.claimedMilestones = Array.from(new Set(['bronze', ...saved.claimedMilestones]));
      if (saved.achievements && typeof saved.achievements === 'object') base.achievements = { ...saved.achievements };
      if (saved.totals && typeof saved.totals === 'object') base.totals = { ...base.totals, ...saved.totals };
      if (saved.loginStreak && typeof saved.loginStreak === 'object') {
        const today = todayStr();
        const prev = saved.loginStreak.lastDate || today;
        if (prev === today) {
          base.loginStreak = { count: Math.max(1, saved.loginStreak.count || 1), lastDate: today, claimedToday: !!saved.loginStreak.claimedToday };
        } else {
          // Check if yesterday -> increment streak, else reset to 1
          const diffDays = Math.round((new Date(today) - new Date(prev)) / 86400000);
          const nextCount = diffDays === 1 ? Math.min(7, (saved.loginStreak.count || 1) + 1) : 1;
          base.loginStreak = { count: nextCount, lastDate: today, claimedToday: false };
        }
      }
      const today = todayStr();
      if (saved.dailyQuests && saved.dailyQuests.date === today && Array.isArray(saved.dailyQuests.list)) {
        base.dailyQuests = sanitizeDailyQuests(saved.dailyQuests);
      } else {
        base.dailyQuests = generateDailyQuests(today);
      }
      if (saved.league && typeof saved.league === 'object' && Array.isArray(saved.league.schedule)) {
        base.league = saved.league;
      }
      if (saved.energy && typeof saved.energy === 'object') {
        base.energy = {
          current: Math.max(0, Math.floor(Number(saved.energy.current) || 0)),
          resetAt: Number(saved.energy.resetAt) || base.energy.resetAt,
        };
      }
    }
  } catch (_) {}
  refreshEnergy(base);
  return base;
}

function saveMeta(meta) {
  try { localStorage.setItem(META_KEY, JSON.stringify(meta)); } catch (_) {}
}

function getRankInfo(trophies) {
  const t = Math.max(0, Number(trophies) || 0);
  let cur = LEAGUE_RANKS[0];
  let next = LEAGUE_RANKS[1] || null;
  for (let i = 0; i < LEAGUE_RANKS.length; i++) {
    if (t >= LEAGUE_RANKS[i].minTrophies) {
      cur = LEAGUE_RANKS[i];
      next = LEAGUE_RANKS[i + 1] || null;
    }
  }
  const start = cur.id === 'bronze' ? 1000 : cur.minTrophies;
  const pct = next ? Math.max(0, Math.min(100, Math.round(((t - start) / (next.minTrophies - start)) * 100))) : 100;
  return { cur, next, pct, trophies: t };
}

function claimLoginStreak(meta) {
  if (!meta || !meta.loginStreak || meta.loginStreak.claimedToday) return 0;
  const reward = 40 + (meta.loginStreak.count - 1) * 20;
  meta.gold += reward;
  meta.loginStreak.claimedToday = true;
  saveMeta(meta);
  return reward;
}

function progressQuests(meta, delta) {
  if (!meta || !meta.dailyQuests || !Array.isArray(meta.dailyQuests.list)) return 0;
  let newlyCompleted = 0;
  for (const q of meta.dailyQuests.list) {
    if (q.claimed) continue;
    const add = Number(delta[q.type] || 0);
    if (add > 0) {
      const wasDone = q.progress >= q.target;
      q.progress = Math.min(q.target, q.progress + add);
      if (!wasDone && q.progress >= q.target) newlyCompleted++;
    }
  }
  return newlyCompleted;
}

function claimQuest(meta, questId) {
  if (!meta || !meta.dailyQuests) return 0;
  const q = meta.dailyQuests.list.find((x) => x.id === questId);
  if (!q || q.claimed || q.progress < q.target) return 0;
  q.claimed = true;
  meta.gold += q.reward;
  saveMeta(meta);
  return q.reward;
}

function canClaimTrophyMilestone(meta, rank, onlineTrophies) {
  return !!rank?.reward && !meta.claimedMilestones.includes(rank.id)
    && ((Number.isSafeInteger(onlineTrophies) && onlineTrophies >= rank.minTrophies)
      || meta.trophies >= rank.legacyMin);
}

function claimTrophyMilestone(meta, rankId, onlineTrophies) {
  const r = LEAGUE_RANKS.find((x) => x.id === rankId);
  if (!canClaimTrophyMilestone(meta, r, onlineTrophies)) return 0;
  meta.claimedMilestones.push(rankId);
  meta.gold += r.reward;
  saveMeta(meta);
  return r.reward;
}

function buyShopItem(meta, kind, id) {
  if (kind === 'ball') {
    const item = BALL_SKINS.find((x) => x.id === id);
    if (!item || meta.unlockedBalls.includes(id) || meta.gold < item.price) return false;
    meta.gold -= item.price;
    meta.unlockedBalls.push(id);
    saveMeta(meta);
    return true;
  }
  if (kind === 'goalFx') {
    const item = GOAL_FX.find((x) => x.id === id);
    if (!item || meta.unlockedGoalFx.includes(id) || meta.gold < item.price) return false;
    meta.gold -= item.price;
    meta.unlockedGoalFx.push(id);
    saveMeta(meta);
    return true;
  }
  if (kind === 'perk') {
    const item = FACTION_PERKS.find((x) => x.id === id);
    if (!item || meta.unlockedPerks.includes(id) || meta.gold < item.price) return false;
    meta.gold -= item.price;
    meta.unlockedPerks.push(id);
    saveMeta(meta);
    return true;
  }
  return false;
}

function awardMatchRewards(meta, summary) {
  const {
    sport = 'football', won = false, draw = false, homeScore = 0, awayScore = 0,
    casts = 0, perfectShots = 0, onFireCount = 0, cupWon = false, aiDifficulty = null,
  } = summary || {};
  let gold = 25; // base match completion
  if (won) gold += 45;
  else if (draw) gold += 20;
  gold += Math.min(40, (sport === 'football' ? homeScore * 8 : Math.floor(homeScore * 2)));
  if (sport === 'football' && won && awayScore === 0) gold += 25; // clean sheet
  if (onFireCount > 0) gold += onFireCount * 15;
  if (Object.hasOwn(AI_GOLD_MULTIPLIERS, aiDifficulty)) {
    gold = Math.round(gold * AI_GOLD_MULTIPLIERS[aiDifficulty]);
  }
  // The tournament bonus is for completing the bracket, separate from the match payout.
  if (cupWon) gold += 150;

  meta.gold += gold;
  meta.totals.perfectShots = (meta.totals.perfectShots || 0) + perfectShots;
  meta.totals.onFire = (meta.totals.onFire || 0) + onFireCount;

  // Unlock achievements
  if (won) meta.achievements.first_win = true;
  if (sport === 'football' && homeScore >= 3) meta.achievements.hat_trick = true;
  if (sport === 'football' && won && awayScore === 0) meta.achievements.shutout = true;
  if (meta.totals.perfectShots >= 5) meta.achievements.curve_master = true;
  if (meta.totals.onFire >= 3) meta.achievements.on_fire_pro = true;
  if (cupWon) meta.achievements.cup_champ = true;

  // Progress daily quests
  progressQuests(meta, {
    matches: 1,
    wins: won ? 1 : 0,
    goals: sport === 'football' ? homeScore : 0,
    casts,
    perfectShots,
    onFire: onFireCount,
    hoopsWins: sport === 'basketball' && won ? 1 : 0,
  });

  saveMeta(meta);
  return { gold };
}

function createLeagueSeason(homeTeam) {
  const opps = shuffle(FACTION_LIST.filter((id) => id !== homeTeam));
  const table = {};
  for (const id of FACTION_LIST) table[id] = { pts: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0 };
  const schedule = opps.map((opp, i) => ({
    round: i + 1,
    opponent: opp,
    stage: STAGE_LIST[i % STAGE_LIST.length],
    played: false,
    score: '',
  }));
  return { active: true, homeTeam, round: 0, schedule, table, status: 'active' };
}

function recordLeagueMatch(meta, homeGoals, awayGoals) {
  const lg = meta && meta.league;
  if (!lg || !lg.active || lg.status !== 'active') return null;
  const fixture = lg.schedule[lg.round];
  if (!fixture) return null;
  fixture.played = true;
  fixture.score = `${homeGoals} - ${awayGoals}`;
  const ht = lg.table[lg.homeTeam];
  const at = lg.table[fixture.opponent];
  ht.gf += homeGoals; ht.ga += awayGoals;
  at.gf += awayGoals; at.ga += homeGoals;
  if (homeGoals > awayGoals) { ht.pts += 3; ht.w++; at.l++; }
  else if (homeGoals < awayGoals) { at.pts += 3; at.w++; ht.l++; }
  else { ht.pts += 1; ht.d++; at.pts += 1; at.d++; }

  // Simulate the other 2 AI matches this round for a living league table
  const others = FACTION_LIST.filter((id) => id !== lg.homeTeam && id !== fixture.opponent);
  for (let i = 0; i + 1 < others.length; i += 2) {
    const a = lg.table[others[i]], b = lg.table[others[i + 1]];
    const ga = (Math.random() * 4) | 0, gb = (Math.random() * 4) | 0;
    a.gf += ga; a.ga += gb; b.gf += gb; b.ga += ga;
    if (ga > gb) { a.pts += 3; a.w++; b.l++; }
    else if (gb > ga) { b.pts += 3; b.w++; a.l++; }
    else { a.pts += 1; a.d++; b.pts += 1; b.d++; }
  }

  lg.round++;
  if (lg.round >= lg.schedule.length) {
    // Rank standings
    const sorted = Object.entries(lg.table).sort((x, y) => (y[1].pts - x[1].pts) || ((y[1].gf - y[1].ga) - (x[1].gf - x[1].ga)));
    const champion = sorted[0][0] === lg.homeTeam;
    lg.status = champion ? 'won' : 'finished';
    if (champion) {
      meta.gold += 250;
      meta.totals.leagueWins = (meta.totals.leagueWins || 0) + 1;
      meta.achievements.league_champ = true;
    }
  }
  saveMeta(meta);
  return lg;
}

// Distinct funky WebAudio synth beat for Basketball so Hoops and Football feel sonically distinct
function createHoopsMusic(getSettings) {
  let timer = null, step = 0, ctx = null;
  const bassNotes = [110, 110, 146.8, 130.8, 110, 110, 164.8, 146.8];
  const leadNotes = [440, 0, 523.2, 587.3, 659.2, 0, 587.3, 523.2];
  function tick() {
    const s = getSettings();
    if (!s || !s.music) return;
    try {
      if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
      const t0 = ctx.currentTime;
      const b = bassNotes[step % bassNotes.length];
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(b, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.045, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
      o.connect(g); g.connect(ctx.destination);
      o.start(t0); o.stop(t0 + 0.25);

      const l = leadNotes[step % leadNotes.length];
      if (l > 0) {
        const o2 = ctx.createOscillator(), g2 = ctx.createGain();
        o2.type = 'sine';
        o2.frequency.setValueAtTime(l, t0);
        g2.gain.setValueAtTime(0.0001, t0);
        g2.gain.exponentialRampToValueAtTime(0.022, t0 + 0.015);
        g2.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.16);
        o2.connect(g2); g2.connect(ctx.destination);
        o2.start(t0); o2.stop(t0 + 0.18);
      }
      step++;
    } catch (_) {}
  }
  return {
    start() { if (!timer) timer = setInterval(tick, 240); },
    stop() { if (timer) { clearInterval(timer); timer = null; } },
  };
}

const api = {
  SETTINGS_KEY, CAREER_KEY, CUP_KEY, META_KEY, HOOPS_ENABLED, CLUB_KITS_ENABLED, CROWN_BADGE_ENABLED,
  FACTION_LIST, STAGE_LIST, DIFF_NAMES, DIFF_RANK, CUP_ROUNDS,
  BALL_SKINS, GOAL_FX, FACTION_PERKS, ARCADE_MODS, LEAGUE_RANKS, QUEST_POOL, ACHIEVEMENTS,
  DEFAULT_SETTINGS, DEFAULT_CAREER,
  shuffle, loadSettings, saveSettings,
  loadCareer, saveCareer, recordCareerMatch,
  hasGoldenBall, hasChampionCrown, isGrandmaster,
  createCupBracket, loadCup, saveCup, advanceCupRound,
  loadMeta, saveMeta, getRankInfo, claimLoginStreak, progressQuests, claimQuest,
  ENERGY_DAILY, ENERGY_RESET_MS, ENERGY_PACKS,
  refreshEnergy, canSpendEnergy, spendEnergy, addEnergy, energyResetMs,
  canClaimTrophyMilestone, claimTrophyMilestone, buyShopItem, awardMatchRewards, createLeagueSeason, recordLeagueMatch,
  jitter, createAudioTools, createMusicPlayer, createStadiumAudio, createCommentator,
  createHoopsMusic,
};

if (typeof window !== 'undefined') window.ArcaneShared = api;
if (typeof globalThis !== 'undefined') globalThis.ArcaneShared = api;
})();
