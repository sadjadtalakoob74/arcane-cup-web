/* Shared football runtime: settings, match state, input, and HUD. */
'use strict';


// ---------------------------------------------------------------- settings
const Shared = (typeof window !== 'undefined' && window.ArcaneShared) || null;
const HOOPS_ENABLED = !!(Shared && Shared.HOOPS_ENABLED);
const CLUB_KITS_ENABLED = Shared ? Shared.CLUB_KITS_ENABLED === true : true;
const CROWN_BADGE_ENABLED = Shared ? Shared.CROWN_BADGE_ENABLED === true : true;
function trackEvent(name, props, category, screen) {
  try {
    if (typeof window !== 'undefined' && window.ArcaneSupabase && typeof window.ArcaneSupabase.track === 'function') {
      window.ArcaneSupabase.track(name, props, category, screen);
    }
  } catch (_) {}
}
function trackScreen(name, props) {
  try {
    if (typeof window !== 'undefined' && window.ArcaneSupabase && typeof window.ArcaneSupabase.setScreen === 'function') {
      window.ArcaneSupabase.setScreen(name, props);
    }
  } catch (_) {}
}
const SETTINGS_KEY = Shared ? Shared.SETTINGS_KEY : 'arcaneCup.settings.v2';
const CLUB_KIT_PRICE = 950;
const CLUB_KITS = new Map([
  ['none', { name: 'Default', short: 'Default', base: '#766784', trim: '#ded0e9' }],
  ['barcelona', { name: 'FC Barcelona', short: 'Barcelona', base: '#004d98', trim: '#ffcb57', pattern: 'stripes', accent: '#a50044' }],
  ['realmadrid', { name: 'Real Madrid', short: 'Madrid', base: '#f8f8f6', trim: '#febe10', accent: '#00529f' }],
  ['liverpool', { name: 'Liverpool', short: 'Liverpool', base: '#c8102e', trim: '#fff2df', accent: '#efc065' }],
  ['manutd', { name: 'Manchester United', short: 'Man Utd', base: '#da291c', trim: '#1e1520', accent: '#fff5e3' }],
  ['chelsea', { name: 'Chelsea', short: 'Chelsea', base: '#034694', trim: '#fff', accent: '#d8b962' }],
  ['bayern', { name: 'Bayern Munich', short: 'Bayern', base: '#dc052d', trim: '#fff', pattern: 'shoulders', accent: '#fff' }],
  ['psg', { name: 'Paris Saint-Germain', short: 'PSG', base: '#004170', trim: '#fff', pattern: 'center', accent: '#da291c' }],
]);
function hasClubKits() { return CLUB_KITS_ENABLED && settings.ownedClubKits === true; }
function selectedClubKit() {
  return hasClubKits() && CLUB_KITS.has(settings.clubKit) ? settings.clubKit : 'none';
}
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
  sound: true, music: true, vibrate: true, difficulty: 'normal', minutes: 2, goalTarget: 5, stickSide: 'left', ctrlSize: 'medium',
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
  gems: 1200,
  ownedGoldenBall: false,
  ownedEclipseBall: false,
  ownedCrownBadge: false,
  ownedClubKits: false,
  clubKit: 'none',
  bundleBought: false,
  processedPurchaseTokens: {},
};
// Google Play / Poolakey formatted prices by product id (filled by window.__arcaneBillingResult).
let playPrices = {};
const PLAY_DEFAULT_PRICES = {
  gems_1200: '$0.99',
  gems_2200: '$1.99',
  gems_5000: '$4.99',
  gems_11000: '$9.99',
  gems_30000: '$19.99',
  gems_70000: '$49.99',
  starter_bundle: '$2.99',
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
let settings = { ...DEFAULT_SETTINGS };
let teamSizeProvided = false;
try {
  const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null');
  if (saved && typeof saved === 'object') {
    for (const k in DEFAULT_SETTINGS) {
      if (typeof saved[k] === typeof DEFAULT_SETTINGS[k]) settings[k] = saved[k];
    }
    if (typeof saved.music !== 'boolean' && saved.sound === false) settings.music = false;
    if (saved.teamSizeSet === true) teamSizeProvided = true;
    for (const k of TEAM_SIZE_KEYS) {
      if (k === 'teamSize') continue;
      if (typeof saved[k] === 'number' && [2, 3, 5].includes(saved[k])) { settings.teamSize = saved[k]; teamSizeProvided = true; break; }
    }
  }
} catch (_) {}
if (!['easy', 'normal', 'hard'].includes(settings.difficulty)) settings.difficulty = 'normal';
if (![1, 2, 3].includes(settings.minutes)) settings.minutes = 2;
if (![3, 5, 9].includes(settings.goalTarget)) settings.goalTarget = 5;
normalizeTeamSize(settings, teamSizeProvided);
if (!['left', 'right'].includes(settings.stickSide)) settings.stickSide = 'left';
settings.matchView = 'horizontal';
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
if (!['small', 'medium', 'large'].includes(settings.ctrlSize)) settings.ctrlSize = 'medium';
if (!FACTIONS[settings.homeTeam]) settings.homeTeam = 'wizards';
if (!FACTIONS[settings.awayTeam]) settings.awayTeam = 'necromancers';
if (!STAGES[settings.stage]) settings.stage = 'emerald';
if (!['football', 'basketball'].includes(settings.sport)) settings.sport = 'football';
if (!HOOPS_ENABLED) {
  settings.sport = 'football';
  if (settings.arcadeMod === 'shootout_3pt') settings.arcadeMod = 'none';
  try { document.body.classList.add('hoopsOff'); } catch (_) {}
} else {
  try { document.body.classList.remove('hoopsOff'); } catch (_) {}
}
if (!CLUB_KITS_ENABLED) {
  try { document.body.classList.add('kitsOff'); } catch (_) {}
} else {
  try { document.body.classList.remove('kitsOff'); } catch (_) {}
}
if (!CROWN_BADGE_ENABLED) {
  try { document.body.classList.add('crownOff'); } catch (_) {}
} else {
  try { document.body.classList.remove('crownOff'); } catch (_) {}
}
if (!['classic', 'golden', 'inferno', 'frost', 'void', 'eclipse'].includes(settings.ballSkin)) settings.ballSkin = 'classic';
if (!['en', 'fa'].includes(settings.language)) settings.language = arcaneDefaultLanguage();
try {
  const savedLang = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null');
  if (settings.language === 'fa' && arcaneDefaultLanguage() === 'en' && !(savedLang && savedLang.languageChosen === true)) {
    settings.language = 'en';
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  }
} catch (_) {}
try {
  if (window.AbrakAdsHost && typeof AbrakAdsHost.setLanguage === 'function') {
    AbrakAdsHost.setLanguage(settings.language);
  }
} catch (_) {}
if (settings.bundleBought && !settings.ownedEclipseBall) settings.ownedEclipseBall = true;

// Ensure landscape orientation on main menu hub
try { if (window.AndroidOrientation && window.AndroidOrientation.setLandscape) window.AndroidOrientation.setLandscape(); } catch (_) {}

function aiStyle(team) { return AI_STYLE[teamFaction(team).id] || AI_STYLE.hogwarts; }
const CTRL_SCALE = { small: 0.86, medium: 1, large: 1.16 };
const DIFF_NAMES = { easy: 'Easy', normal: 'Normal', hard: 'Hard' };
const DIFF_RANK = { '': 0, easy: 1, normal: 2, hard: 3 };

// ---------------------------------------------------------------- career stats
const CAREER_KEY = 'arcaneCup.career.v1';
const CUP_KEY = 'arcaneCup.cup.v1';
const DEFAULT_CAREER = {
  matches: 0, wins: 0, goals: 0, streak: 0, bestStreak: 0, lossStreak: 0, cupsWon: 0,
  hoopsMatches: 0, hoopsWins: 0, hoopsPoints: 0, hoopsThrees: 0, hoopsCupsWon: 0,
  dualCupsWon: 0, bestDiff: '',
  factionPlays: { wizards: 0, necromancers: 0, elves: 0, barbarians: 0 },
};
let career = { ...DEFAULT_CAREER, factionPlays: { ...DEFAULT_CAREER.factionPlays } };
let careerTab = 'all'; // all | football | hoops
try {
  const savedC = JSON.parse(localStorage.getItem(CAREER_KEY) || 'null');
  if (savedC && typeof savedC === 'object') {
    for (const k of ['matches', 'wins', 'goals', 'streak', 'bestStreak', 'lossStreak', 'cupsWon', 'hoopsMatches', 'hoopsWins', 'hoopsPoints', 'hoopsThrees', 'hoopsCupsWon', 'dualCupsWon']) {
      if (typeof savedC[k] === 'number' && Number.isFinite(savedC[k])) career[k] = savedC[k];
    }
    if (typeof savedC.bestDiff === 'string' && savedC.bestDiff in DIFF_RANK) career.bestDiff = savedC.bestDiff;
    if (savedC.factionPlays && typeof savedC.factionPlays === 'object') {
      for (const id of FACTION_LIST) {
        if (typeof savedC.factionPlays[id] === 'number') career.factionPlays[id] = savedC.factionPlays[id];
      }
    }
  }
} catch (_) {}

function saveCareer() {
  if (Shared) { Shared.saveCareer(career); return; }
  try { localStorage.setItem(CAREER_KEY, JSON.stringify(career)); } catch (_) {}
}

function favoriteFactionName() {
  let best = null, max = 0;
  for (const id of FACTION_LIST) {
    const n = career.factionPlays[id] || 0;
    if (n > max) { max = n; best = id; }
  }
  return best ? FACTIONS[best].short : 'None yet';
}

function hasGoldenBall() {
  return !!settings.ownedGoldenBall || (career.cupsWon + career.hoopsCupsWon + career.dualCupsWon) >= 1;
}
function hasEclipseBall() {
  return !!settings.ownedEclipseBall || !!(meta && Array.isArray(meta.unlockedBalls) && meta.unlockedBalls.includes('eclipse'));
}
function hasChampionCrown() {
  return CROWN_BADGE_ENABLED && (!!settings.ownedCrownBadge || career.goals >= 25);
}
function renderCareerCard() {
  const el = document.getElementById('careerCard');
  if (!el) return;
  const bestDiffLabel = career.bestDiff ? DIFF_NAMES[career.bestDiff] : '—';
  const footballOnly = !HOOPS_ENABLED;
  if (footballOnly) careerTab = 'football';
  const totalCups = footballOnly ? career.cupsWon : (career.cupsWon + career.hoopsCupsWon + career.dualCupsWon);
  const totalWins = footballOnly ? career.wins : (career.wins + career.hoopsWins);
  let cells = '';
  if (careerTab === 'football' || footballOnly) {
    cells = `
      <div class="careerCell"><span class="careerVal">🏆 ${career.cupsWon}</span><span class="careerLbl">Cups</span></div>
      <div class="careerCell"><span class="careerVal">${career.wins}</span><span class="careerLbl">Wins</span></div>
      <div class="careerCell"><span class="careerVal">⚽ ${career.goals}</span><span class="careerLbl">Goals</span></div>
      <div class="careerCell"><span class="careerVal">🔥 ${career.bestStreak}</span><span class="careerLbl">Streak</span></div>
    `;
  } else if (careerTab === 'hoops') {
    cells = `
      <div class="careerCell"><span class="careerVal">🏆 ${career.hoopsCupsWon}</span><span class="careerLbl">Cups</span></div>
      <div class="careerCell"><span class="careerVal">${career.hoopsWins}</span><span class="careerLbl">Wins</span></div>
      <div class="careerCell"><span class="careerVal">🏀 ${career.hoopsPoints}</span><span class="careerLbl">Points</span></div>
      <div class="careerCell"><span class="careerVal">${career.hoopsThrees}</span><span class="careerLbl">3-Pts</span></div>
    `;
  } else {
    cells = `
      <div class="careerCell"><span class="careerVal">🏆 ${totalCups}</span><span class="careerLbl">Cups</span></div>
      <div class="careerCell"><span class="careerVal">${totalWins}</span><span class="careerLbl">Wins</span></div>
      <div class="careerCell"><span class="careerVal">🔥 ${career.bestStreak}</span><span class="careerLbl">Streak</span></div>
      <div class="careerCell"><span class="careerVal">⚔ ${career.dualCupsWon}</span><span class="careerLbl">Dual</span></div>
    `;
  }
  const gmHtml = Shared?.isGrandmaster?.(rankedTrophies()) ? '<div class="gmTitle">👑 GRANDMASTER</div>' : '';
  const tabsHtml = footballOnly ? '' : `
    <div class="careerTabs">
      <button type="button" class="careerTab${careerTab === 'all' ? ' on' : ''}" data-ctab="all">🏆 All</button>
      <button type="button" class="careerTab${careerTab === 'football' ? ' on' : ''}" data-ctab="football">⚽ Football</button>
      <button type="button" class="careerTab${careerTab === 'hoops' ? ' on' : ''}" data-ctab="hoops">🏀 Hoops</button>
    </div>`;
  el.innerHTML = `
    ${gmHtml}
    ${tabsHtml}
    ${cells}
    <div class="careerFoot"><span>Fav: <b>${favoriteFactionName()}</b></span><span>Best Diff: <b>${bestDiffLabel}</b></span></div>
  `;
  const btnCupEl = document.getElementById('btnCup');
  if (btnCupEl) {
    const lbl = btnCupEl.querySelector ? btnCupEl.querySelector('.dockLbl') : null;
    if (cup && cup.active && cup.status === 'active' && cup.round > 0 && CUP_ROUNDS[cup.round]) {
      if (lbl) lbl.textContent = `RESUME (${CUP_ROUNDS[cup.round].tag})`;
      else btnCupEl.textContent = `🏆 RESUME CUP (${CUP_ROUNDS[cup.round].tag})`;
    } else {
      if (lbl) lbl.textContent = 'ARCANE CUP';
      else btnCupEl.textContent = '🏆 ARCANE CUP';
    }
  }
}
// After two losses in a row the rival eases off a little, up to three steps. A win resets it.
function lossEase() { return mpIsLive() ? 0 : clamp((career.lossStreak || 0) - 1, 0, 3); }
function diff() {
  const base = DIFF[settings.difficulty];
  // Ramp AI intensity slightly across Quarterfinal -> Semifinal -> Grand Final
  const mult = !cup || !cup.active ? 1 : cup.round >= 2 ? 1.06 : cup.round === 1 ? 1.03 : 1;
  const ease = lossEase();
  if (mult === 1 && !ease) return base;
  return {
    ...base,
    aiSpeed: base.aiSpeed * mult * (1 - 0.025 * ease),
    aiSteal: base.aiSteal / mult * (1 + 0.08 * ease),
    aiShoot: base.aiShoot * mult * (1 - 0.03 * ease),
    gkSpeed: base.gkSpeed * mult * (1 - 0.04 * ease),
    hexCd: base.hexCd / mult * (1 + 0.1 * ease),
    hexRange: base.hexRange * mult,
    pressDist: base.pressDist * mult * (1 - 0.1 * ease),
  };
}
function homeFaction() { return FACTIONS[settings.homeTeam]; }
function awayFaction() { return FACTIONS[settings.awayTeam]; }
function curStage() { return STAGES[settings.stage]; }
function teamFaction(t) { return t === 0 ? homeFaction() : awayFaction(); }

// ---------------------------------------------------------------- sound
let audioCtx = null;
function ac() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) { audioCtx = null; }
  }
  return audioCtx;
}
function beep(freq, dur, type, vol, slide, delay) {
  const a = ac(); if (!a) return;
  try {
    const t0 = a.currentTime + (delay || 0);
    const o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, slide), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.08, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(a.destination);
    o.start(t0); o.stop(t0 + dur + 0.04);
  } catch (_) {}
}
function jitter(pct = 0.08) {
  return 1 + (Math.random() * 2 - 1) * pct;
}
function noiseBurst(dur, fStart, fEnd, vol, attack = 0.06, q = 1.4) {
  const a = ac(); if (!a) return;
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
    g.gain.exponentialRampToValueAtTime(vol || 0.04, t0 + Math.min(attack, dur * 0.5));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(flt); flt.connect(g); g.connect(a.destination);
    src.start(t0); src.stop(t0 + dur + 0.02);
  } catch (_) {}
}
function sfx(kind, arg) {
  if (!settings.sound) return;
  const a = ac(); if (!a) return;
  try { if (a.state === 'suspended') a.resume(); } catch (_) {}
  const j = jitter(0.08);
  switch (kind) {
    case 'ui': beep(560, 0.07, 'triangle', 0.07, 720); break;
    case 'kick': beep(160 * j, 0.13, 'square', 0.08, 62 * j); beep(340 * j, 0.06, 'triangle', 0.06, 190 * j); break;
    case 'pass': beep(280 * j, 0.07, 'triangle', 0.07, 210 * j); break;
    case 'dash': beep(220 * j, 0.12, 'sawtooth', 0.045, 430 * j); break;
    case 'steal': beep(420 * j, 0.09, 'sawtooth', 0.05, 230 * j); break;
    case 'cast_wizards':
      // Icy chime arpeggio
      beep(1175 * jitter(0.03), 0.22, 'sine', 0.075, 1320);
      beep(1568 * jitter(0.03), 0.24, 'triangle', 0.06, 1760, 0.045);
      beep(2093 * jitter(0.03), 0.30, 'sine', 0.055, 2637, 0.09);
      break;
    case 'cast_necromancers':
      // Deep wraith hum + eerie descending overtone
      beep(210 * jitter(0.04), 0.42, 'sawtooth', 0.055, 72);
      beep(110 * jitter(0.04), 0.46, 'sine', 0.075, 58, 0.03);
      beep(540 * jitter(0.04), 0.30, 'triangle', 0.035, 190, 0.05);
      break;
    case 'cast_elves':
      // Crisp wind whoosh + airy gale chirp
      noiseBurst(0.28, 700, 2400, 0.065, 0.04, 1.8);
      beep(680 * jitter(0.05), 0.18, 'sine', 0.055, 1480, 0.02);
      break;
    case 'cast_barbarians':
      // Heavy bass war-cry roar
      beep(135 * jitter(0.05), 0.34, 'sawtooth', 0.085, 48);
      beep(92 * jitter(0.05), 0.38, 'square', 0.055, 40, 0.02);
      noiseBurst(0.32, 320, 140, 0.07, 0.03, 1.1);
      break;
    case 'cast_avengers':
      // Thunder crack + heroic rising brass chord
      noiseBurst(0.22, 1600, 340, 0.07, 0.02, 1.4);
      beep(330 * jitter(0.03), 0.24, 'sawtooth', 0.06, 440);
      beep(440 * jitter(0.03), 0.28, 'triangle', 0.07, 659, 0.04);
      beep(659 * jitter(0.03), 0.32, 'sine', 0.065, 880, 0.08);
      break;
    case 'cast_hogwarts':
      // Shimmering wand chime + Patronus glow
      beep(784 * jitter(0.03), 0.22, 'sine', 0.07, 1046);
      beep(988 * jitter(0.03), 0.24, 'triangle', 0.06, 1318, 0.05);
      beep(1568 * jitter(0.03), 0.34, 'sine', 0.06, 2093, 0.10);
      break;
    case 'cast': beep(880, 0.26, 'sine', 0.08, 1760); beep(1320, 0.3, 'triangle', 0.05, 2200, 0.05); break;
    case 'hex': beep(520, 0.3, 'sawtooth', 0.045, 140); beep(300, 0.36, 'sine', 0.06, 90, 0.04); break;
    case 'swell':
      // Subtle stadium crowd swell
      noiseBurst(arg || 0.75, 460, 1150, 0.042, 0.22, 1.2);
      break;
    case 'tick': {
      const urgent = arg && arg <= 3;
      beep(urgent ? 1180 : 880, 0.055, 'triangle', urgent ? 0.085 : 0.055, urgent ? 960 : 720);
      break;
    }
    case 'rune': beep(660 * j, 0.12, 'sine', 0.08, 990 * j); beep(990 * j, 0.18, 'triangle', 0.07, 1320 * j, 0.07); break;
    case 'ot':
      [440, 554, 659].forEach((f, i) => beep(f, 0.28, 'sawtooth', 0.06, 0, i * 0.11));
      noiseBurst(1.0, 500, 1300, 0.05, 0.25, 1.1);
      break;
    case 'goal':
      [523, 659, 784, 1046].forEach((f, i) => beep(f, 0.24, 'triangle', 0.085, 0, i * 0.09));
      noiseBurst(1.1, 550, 1450, 0.055, 0.18, 1.0);
      break;
    case 'post': beep(1240 * j, 0.34, 'triangle', 0.09, 1180 * j); beep(2480 * j, 0.22, 'sine', 0.04, 2300 * j); beep(180, 0.09, 'square', 0.06, 90); break;
    case 'save': beep(150 * j, 0.12, 'square', 0.075, 70); noiseBurst(0.14, 900, 300, 0.06, 0.01, 1.2); break;
    case 'beat': beep(arg % 4 === 0 ? 74 : 62, 0.13, 'sine', 0.13, 40);
      if (arg % 2) noiseBurst(0.05, 5200, 4200, 0.018, 0.004, 0.9);
      if (arg % 2 === 0) beep([220, 262, 294, 262][arg / 2 % 4], 0.15, 'sawtooth', 0.022, 0, 0.01);
      break;
    case 'whistle': beep(1900, 0.16, 'square', 0.035, 2050); beep(1850, 0.32, 'square', 0.035, 1750, 0.2); break;
    case 'win': [523, 659, 784, 1046, 1318].forEach((f, i) => beep(f, 0.26, 'triangle', 0.085, 0, i * 0.1)); break;
    case 'lose': [440, 370, 294, 220].forEach((f, i) => beep(f, 0.32, 'sine', 0.08, 0, i * 0.13)); break;
  }
}
function buzz(pattern) {
  if (!settings.vibrate || !navigator.vibrate) return;
  try { navigator.vibrate(pattern); } catch (_) {}
}

// team 0 = Human (attacks up, dir -1). team 1 = AI (attacks down, dir +1).
const TEAMS = [
  { dir: -1, light: '#7fd6ff', ownGoalY: P.y1, foil: P.y0 },
  { dir: 1, light: '#e37bff', ownGoalY: P.y0, foil: P.y1 },
];

// home spots for team 0 (attacking up): gk, def, def, mid, st
const FORM = [
  { role: 'gk', x: 180, y: 584 },
  { role: 'def', x: 100, y: 500 },
  { role: 'def', x: 260, y: 500 },
  { role: 'mid', x: 180, y: 420 },
  { role: 'st', x: 180, y: 352 },
];
const EXHIBITION_FORM = [FORM[0], { role: 'def', x: 130, y: 493 }, { role: 'st', x: 180, y: 368 }];
const EXHIBITION_MOVES = {
  wizard: { shotWindup: 0.145, shotSpeed: 0.96, bend: 175, brake: 30, defense: 'ward', windup: 0.09, active: 0.26, recovery: 0.16, cooldown: 1.3, reach: 27 },
  necro: { shotWindup: 0.065, shotSpeed: 1.07, bend: 0, brake: 13, defense: 'hook', windup: 0.16, active: 0.12, recovery: 0.26, cooldown: 1.45, reach: 48 },
  elf: { shotWindup: 0.095, shotSpeed: 1.02, bend: 110, brake: 42, stride: 0.1, shotLabel: 'GALE SHOT!', defense: 'intercept', defenseLabel: 'CUT PASS', windup: 0.09, active: 0.17, recovery: 0.17, cooldown: 1.25, reach: 16, dashSpeed: 205, accent: '#a4ffac' },
  barbarian: { shotWindup: 0.225, shotSpeed: 1.19, bend: 0, brake: 10, stop: 25, stride: 0.06, shotLabel: 'HAMMER SHOT!', defense: 'brace', defenseLabel: 'BLOCK', windup: 0.18, active: 0.20, recovery: 0.34, cooldown: 1.65, reach: 31, accent: '#ffcb83' },
  // Avengers: each hero keeps a personal shot and defense.
  hulk: { shotWindup: 0.215, shotSpeed: 1.18, bend: 0, brake: 10, stop: 24, stride: 0.055, bob: 1.1, load: 0.16, shotLabel: 'GAMMA SMASH!', defense: 'brace', defenseLabel: 'BLOCK', windup: 0.18, active: 0.20, recovery: 0.34, cooldown: 1.65, reach: 31, accent: '#b6f26a', height: 72 },
  cap: { shotWindup: 0.125, shotSpeed: 1.04, bend: 60, brake: 24, stride: 0.07, bob: 1.5, shotLabel: 'SHIELD STRIKE!', defense: 'ward', defenseLabel: 'SHIELD', windup: 0.08, active: 0.24, recovery: 0.18, cooldown: 1.3, reach: 25, round: true, accent: '#a8d4ff' },
  spidey: { shotWindup: 0.085, shotSpeed: 1.0, bend: 125, brake: 40, stride: 0.095, bob: 2.6, shotLabel: 'WEB SLINGER!', defense: 'hook', defenseLabel: 'WEB PULL', windup: 0.18, active: 0.11, recovery: 0.28, cooldown: 1.55, reach: 58, hookSpeed: 35, beam: 'web', accent: '#f4f8ff', trail: true },
  thor: { shotWindup: 0.195, shotSpeed: 1.15, bend: 0, brake: 14, stop: 24, stride: 0.06, bob: 1.2, load: 0.14, shotLabel: 'THUNDER STRIKE!', defense: 'brace', defenseLabel: 'HAMMER', windup: 0.16, active: 0.20, recovery: 0.31, cooldown: 1.6, reach: 29, accent: '#8fe0ff', height: 69 },
  // Hogwarts: wand work, with Harry reading passes like a Seeker.
  ron: { shotWindup: 0.155, shotSpeed: 1.06, bend: 70, brake: 22, stride: 0.07, bob: 1.6, shotLabel: 'WEASLEY WONDER!', defense: 'ward', defenseLabel: 'PROTEGO', windup: 0.10, active: 0.25, recovery: 0.18, cooldown: 1.35, reach: 27, round: true, accent: '#ffc27a' },
  hermione: { shotWindup: 0.135, shotSpeed: 0.97, bend: 165, brake: 32, stride: 0.08, bob: 1.8, shotLabel: 'CHARMED CURVE!', defense: 'ward', defenseLabel: 'PROTEGO', windup: 0.08, active: 0.25, recovery: 0.16, cooldown: 1.3, reach: 27, round: true, accent: '#ffd0e6' },
  harry: { shotWindup: 0.095, shotSpeed: 1.04, bend: 90, brake: 38, stride: 0.09, bob: 2.2, shotLabel: 'SEEKER SHOT!', defense: 'intercept', defenseLabel: 'SEEKER', windup: 0.09, active: 0.17, recovery: 0.18, cooldown: 1.3, reach: 16, dashSpeed: 200, accent: '#ffe07a', trail: true },
  dumbledore: { shotWindup: 0.165, shotSpeed: 1.0, bend: 185, brake: 20, stride: 0.065, bob: 1.2, shotLabel: 'PHOENIX CURVE!', defense: 'ward', defenseLabel: 'PROTEGO', windup: 0.12, active: 0.28, recovery: 0.20, cooldown: 1.5, reach: 30, round: true, accent: '#ffb46a', height: 69 },
  snape: { shotWindup: 0.07, shotSpeed: 1.07, bend: 0, brake: 16, stride: 0.06, bob: 1.0, shotLabel: 'HALF-BLOOD SHOT!', defense: 'hook', defenseLabel: 'ACCIO', windup: 0.17, active: 0.12, recovery: 0.27, cooldown: 1.5, reach: 52, hookSpeed: 60, beam: 'spell', accent: '#a9f0c0' },
};
const EXHIBITION_RIVALS = new Map([
  ['wizards', 'necromancers'], ['necromancers', 'wizards'],
  ['elves', 'barbarians'], ['barbarians', 'elves'],
  ['avengers', 'hogwarts'], ['hogwarts', 'avengers'],
]);
let exhibitionSettings = null;
// Faction moves run in every match, online too. Only the tutorial keeps the basic
// controls it teaches.
function factionMovesActive() { return !!exhibitionSettings || !tutorial.active; }
function exhibitionMove(p) { return p && factionMovesActive() ? EXHIBITION_MOVES[p.kind] : null; }

function startEmeraldExhibition(faction) {
  const rival = EXHIBITION_RIVALS.get(faction);
  if (exhibitionSettings || !rival) return;
  if (!requireMatchEnergy()) return;
  if (mp.active || mp.savedSettings) leaveMpSession();
  window.ArcaneSupabase?.leavePvpRoom?.();
  const overrides = {
    homeTeam: faction, awayTeam: rival,
    stage: 'emerald', teamSize: 3, matchView: 'horizontal', sport: 'football', arcadeMod: 'none',
  };
  exhibitionSettings = Object.fromEntries(Object.keys(overrides).map((key) => [key, settings[key]]));
  Object.assign(settings, overrides);
  startMatch();
}

function leaveExhibition() {
  if (!exhibitionSettings) return;
  Object.assign(settings, exhibitionSettings);
  exhibitionSettings = null;
  document.body.classList.remove('emerald-exhibition');
}

const ROLE_STATS = {
  gk:  { label: 'GK',   color: '#ffe588', speed: 1.00, shot: 0.96, stunRes: 0.85, tackleRad: 15.0 },
  def: { label: 'TANK', color: '#6ec8ff', speed: 0.94, shot: 0.96, stunRes: 0.68, tackleRad: 21.0 },
  mid: { label: 'PLAY', color: '#7affb8', speed: 1.04, shot: 1.00, stunRes: 0.92, tackleRad: 17.0 },
  st:  { label: 'STR',  color: '#ff8a5b', speed: 1.10, shot: 1.12, stunRes: 1.00, tackleRad: 15.5 },
};

// ---------------------------------------------------------------- static decoration
const CROWD = [];
(() => {
  let s = 20261216;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const shirts = ['#3f6fd6', '#4f62c9', '#2f4fae', '#c94a3a', '#b5452f', '#4fa04a', '#6fae3f', '#c9973a', '#8a5a3a', '#7a3fb0', '#5f2f8f', '#d94f6a'];
  const skins = ['#f2c9a0', '#e0b184', '#c99468', '#f7d7b5'];
  for (let band = 0; band < 2; band++) {
    const rows = band === 0
      ? [{ y: 8, r: 2.6, off: 0 }, { y: 23, r: 3.4, off: 9 }]
      : [{ y: 632, r: 2.6, off: 0 }, { y: 617, r: 3.4, off: 9 }];
    for (const row of rows) {
      for (let i = 0; i < 19; i++) {
        const x = 6 + i * 19.3 + row.off + rnd() * 3;
        if (x > W - 6) continue;
        CROWD.push({
          x, y: row.y, r: row.r,
          shirt: shirts[(rnd() * shirts.length) | 0],
          skin: skins[(rnd() * skins.length) | 0],
          ph: rnd() * 6.28, band,
        });
      }
    }
  }
})();

const PATCHES = [
  { x: 180, y: 74, rx: 36, ry: 15 },
  { x: 180, y: 566, rx: 36, ry: 15 },
  { x: 180, y: CY, rx: 44, ry: 30 },
  { x: 108, y: 205, rx: 20, ry: 9 },
  { x: 272, y: 455, rx: 22, ry: 10 },
];

// ---------------------------------------------------------------- state
let players = [];
const ball = { x: 180, y: CY, vx: 0, vy: 0, owner: null, lock: 0, trail: [], tint: '#ffffff', curve: 0, superShot: 0, lastTouchIdx: -1, lastPassTeam: -1, releasePoint: null, lift: 0, air: 0, z: 0, noTouch: -1, noTouchT: 0 };

let state = 'menu';            // menu | countdown | playing | goal | shootout | paused | ended
let scores = [0, 0];
let timeLeft = MATCH_TIME;
let lastCountdownSec = 11;
let overtime = false;
let controlled = 4;
let manualControlLock = 0;
let tGlobal = 0;
let castCd = 0, aiCastCd = 0;
let charging = false, charge = 0;
let lastConceded = 0;
let lastScoringTeam = 0;
let goalTimer = 0;
let kickoffTimer = 0;
let kickoffStep = 0;
let kickoffGoTimer = 0;
const KICKOFF_STEP_DUR = 0.78;
const highlight = { history: [], nextSampleAt: 0, best: null, elapsed: 0, frameIndex: 0, lastRemoteGoal: 0 };
let lastShareText = '';
let stagePillTimer = 0;
let hitStop = 0;
let goalCam = { x: 180, y: CY, zoom: 1 };
let crowdCheer = 0;
let shake = 0, flash = 0;
let particles = [];
let texts = [];
let runes = [];
let zones = [];
let summons = [];
let lightningArcs = [];
let aiTelegraph = null;
let momentum = { passChain: [0, 0], streakGoals: [0, 0], onFire: [0, 0] };
let tutorial = { active: false, step: 0, startX: 180, startY: CY + 70, targetX: 180, targetY: CY - 30, doneTimer: 0 };
let stageEvent = { timer: 16, active: null };
let runeSpawnT = 9;
const CUP_ROUNDS = [
  { tag: 'QF', title: 'Quarterfinal' },
  { tag: 'SF', title: 'Semifinal' },
  { tag: 'FINAL', title: 'Grand Final' },
];
let cup = { active: false, mode: 'football', round: 0, opponents: [], stages: [], sports: ['football', 'football', 'football'], results: [], status: 'idle' }; // idle | active | won | lost

function saveCup() {
  if (Shared) { Shared.saveCup(cup); return; }
  try { localStorage.setItem(CUP_KEY, JSON.stringify(cup)); } catch (_) {}
}
function loadCup() {
  if (Shared) { cup = Shared.loadCup(); return; }
  try {
    const saved = JSON.parse(localStorage.getItem(CUP_KEY) || 'null');
    if (saved && typeof saved === 'object' && Array.isArray(saved.opponents) && saved.opponents.length === 3) {
      cup = {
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
}
loadCup();
function keepFootballCup() {
  if (HOOPS_ENABLED || !cup) return;
  cup.mode = 'football';
  if (Array.isArray(cup.sports)) cup.sports = cup.sports.map(() => 'football');
}
keepFootballCup();
let ambients = [];
let refX = 90, refDir = 1;
let stats = { shots: [0, 0], passes: [0, 0], tackles: [0, 0], casts: [0, 0], poss: [0, 0] };

const input = { x: 0, y: 0, mag: 0 };
let joyId = null, joyBaseX = 0, joyBaseY = 0, joyX = 0, joyY = 0;

// ---------------------------------------------------------------- DOM
const cv = document.getElementById('cv');
let ctx = cv.getContext('2d');
const elScore = document.getElementById('score');
const elClock = document.getElementById('clock');
const barBlue = document.getElementById('barBlue');
const barPurple = document.getElementById('barPurple');
const btnKick = document.getElementById('btnKick');
const btnCast = document.getElementById('btnCast');
const btnPass = document.getElementById('btnPass');
const btnSwitch = document.getElementById('btnSwitch');
const kickRing = document.getElementById('kickRing');
const castCdEl = document.getElementById('castCd');
const joyBaseEl = document.getElementById('joyBase');
const joyKnobEl = document.getElementById('joyKnob');
const endOverlay = document.getElementById('endOverlay');
const elMenuHint = document.getElementById('menuHint');
const kickLabel = document.getElementById('kickLabel');
const joyGhostEl = document.getElementById('joyGhost');
const elPauseScore = document.getElementById('pauseScore');
const elStagePill = document.getElementById('stagePill');
const elKickoff = document.getElementById('kickoffCountdown');
const elKickoffNum = document.getElementById('kcNum');
const elKickoffMedallion = document.getElementById('kcMedallion');
const elBuffBar = document.getElementById('buffBar');
const elFtueBar = document.getElementById('ftueBar');
const elFtueTitle = document.getElementById('ftueTitle');
const elFtueMsg = document.getElementById('ftueMsg');
const elFtueDots = document.getElementById('ftueDots');
const btnFtueSkip = document.getElementById('btnFtueSkip');
let lastBuffKey = '';
const elNameHome = document.getElementById('nameHome');
const elNameAway = document.getElementById('nameAway');
const elPortraitHome = document.getElementById('portraitHome');
const elPortraitAway = document.getElementById('portraitAway');
const elPipsHome = document.getElementById('pipsHome');
const elPipsAway = document.getElementById('pipsAway');
const elMatchStats = document.getElementById('matchStats');
const btnBestGoal = document.getElementById('btnBestGoal');
const highlightDialog = document.getElementById('bestGoalDialog');
const highlightCanvas = document.getElementById('bestGoalCanvas');
const highlightCaption = document.getElementById('bestGoalCaption');
const btnReplayHighlight = document.getElementById('btnReplayHighlight');
const overlays = {
  menu: document.getElementById('menuOverlay'),
  cup: document.getElementById('cupOverlay'),
  setup: document.getElementById('setupOverlay'),
  playMode: document.getElementById('playModeOverlay'),
  mpName: document.getElementById('mpNameOverlay'),
  mpSetup: document.getElementById('mpSetupOverlay'),
  mpSearch: document.getElementById('mpSearchOverlay'),
  mpRoom: document.getElementById('mpRoomOverlay'),
  how: document.getElementById('howOverlay'),
  settings: document.getElementById('settingsOverlay'),
  info: document.getElementById('infoOverlay'),
  shop: document.getElementById('shopOverlay'),
  armory: document.getElementById('armoryOverlay'),
  quests: document.getElementById('questsOverlay'),
  modes: document.getElementById('modesOverlay'),
  leaderboard: document.getElementById('leaderboardOverlay'),
  pause: document.getElementById('pauseOverlay'),
  end: endOverlay,
};

let meta = Shared && typeof Shared.loadMeta === 'function' ? Shared.loadMeta() : null;

function energyWalletActive() {
  return !!(meta && Shared && typeof Shared.spendEnergy === 'function' && typeof Shared.canSpendEnergy === 'function');
}
function hasMatchEnergy() {
  if (!energyWalletActive()) return true;
  return Shared.canSpendEnergy(meta);
}
function requireMatchEnergy() {
  if (hasMatchEnergy()) return true;
  if (typeof showOutOfEnergy === 'function') showOutOfEnergy();
  return false;
}
function spendMatchEnergy() {
  if (!energyWalletActive()) return true;
  if (Shared.spendEnergy(meta)) {
    if (typeof updateHubMetaUI === 'function') updateHubMetaUI();
    return true;
  }
  if (typeof showOutOfEnergy === 'function') showOutOfEnergy();
  return false;
}
let aiRewardDifficulty = settings.difficulty;
let matchPerfectShots = 0;
let matchOnFireCount = 0;
let leagueMatchActive = false;
const kickAim = { active: false, id: null, sx: 0, sy: 0, x: 0, y: 0 };
function activePerk(teamIdx = 0) {
  const fid = teamIdx === 0 ? settings.homeTeam : settings.awayTeam;
  return (settings.factionPerks && settings.factionPerks[fid]) || 'mana';
}
function announce(cue, fallbackMood, onFire = false) {
  if (!commentator || !settings.sound) return;
  if (settings.announcer !== false && typeof commentator.callout === 'function') commentator.callout(cue, true, onFire);
  else if (fallbackMood) commentator.say(fallbackMood);
}

// ---------------- Online Multiplayer State (Phase 1 & Phase 2) ----------------
const mp = {
  active: false,
  role: 'host', // 'host' | 'guest'
  isBotFallback: false,
  roomId: null,
  rankedId: null,
  guestControlled: 4,
  guestCastCd: 0,
  remoteInput: { x: 0, y: 0, mag: 0 },
  remoteActionQueue: [],
  lastSnapshot: null,
  lastSnapSeq: 0,
  snapSeq: 0,
  sync: null,        // guest: snapshot buffer, prediction and input history
  inputAckSeq: 0,    // host: newest guest input applied, and when it arrived
  inputAckAt: 0,
  actionAck: 0,
  friendSync: false,
  round: 0,
  waitingForGuest: false,
  endPayload: null,
  endSendAt: -Infinity,
  endSendUntil: 0,
  rematchSendAt: -Infinity,
  goalPayload: null,
  past: [],          // host: where everyone was over the last moments
  savedSettings: null,
  peerConnected: false,
  rematchRequested: false,
  peerRematchRequested: false,
  searchTimerId: null,
  searchStartMs: 0,
  matchRevealTimer: null,
};

function mpIsLive() { return mp.active && !mp.isBotFallback; }
function mpIsHost() { return mpIsLive() && mp.role === 'host'; }
function mpIsGuest() { return mpIsLive() && mp.role === 'guest'; }
function localTeam() { return mpIsGuest() ? 1 : 0; }
function localFaction() { return localTeam() === 0 ? homeFaction() : awayFaction(); }
function isLocalSide(p) { return !!p && p.team === localTeam(); }

function showMpBanner(text, warn = false, autoHideMs = 0) {
  const el = document.getElementById('mpNetBanner');
  if (!el) return;
  if (!text) { el.classList.add('hidden'); return; }
  el.textContent = text;
  el.classList.toggle('warn', !!warn);
  el.classList.remove('hidden');
  clearTimeout(el._hideT);
  if (autoHideMs > 0) {
    el._hideT = setTimeout(() => el.classList.add('hidden'), autoHideMs);
  }
}

function restoreMpSettings() {
  if (!mp.savedSettings) return;
  settings.goalTarget = mp.savedSettings.goalTarget;
  settings.teamSize = mp.savedSettings.teamSize;
  settings.stage = mp.savedSettings.stage;
  settings.awayTeam = mp.savedSettings.awayTeam;
  settings.homeTeam = mp.savedSettings.homeTeam;
  settings.sport = mp.savedSettings.sport;
  settings.arcadeMod = mp.savedSettings.arcadeMod;
  mp.savedSettings = null;
  saveSettings();
}

function leaveMpSession() {
  if (mp.searchTimerId) { clearInterval(mp.searchTimerId); mp.searchTimerId = null; }
  if (mp.matchRevealTimer) { clearTimeout(mp.matchRevealTimer); mp.matchRevealTimer = null; }
  if (window.ArcaneMP) window.ArcaneMP.sendLeave();
  mp.active = false;
  mp.isBotFallback = false;
  mp.roomId = null;
  mp.rankedId = null;
  mp.peerConnected = false;
  mp.lastSnapshot = null;
  mp.remoteActionQueue = [];
  mp.remoteInput = { x: 0, y: 0, mag: 0 };
  mp.rematchRequested = false;
  mp.peerRematchRequested = false;
  showMpBanner('');
  restoreMpSettings();
}

let dpr = 1;
const view = { s: 1, sx: 1, sy: 1, ox: 0, oy: 0, cw: 360, ch: 640, hudBottom: 0 };
// In landscape, world x is screen height. A player at the upper touchline
// needs this much room (world units) for the tallest sprite and its arrow.
const SIDELINE_HEADROOM = 58;

function isHorizontalMatch() {
  return settings.matchView === 'horizontal' && state !== 'menu';
}

function setAppOrientation(mode) {
  try {
    if (mode === 'landscape') {
      if (window.AndroidOrientation && window.AndroidOrientation.setLandscape) window.AndroidOrientation.setLandscape();
      if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {});
    } else {
      if (window.AndroidOrientation && window.AndroidOrientation.setPortrait) window.AndroidOrientation.setPortrait();
      if (screen.orientation && screen.orientation.lock) screen.orientation.lock('portrait').catch(() => {});
    }
  } catch (_) {}
}

function hudBottomPx(ch) {
  const hudEl = typeof document !== 'undefined' && document.getElementById ? document.getElementById('hud') : null;
  const hudRect = hudEl && hudEl.getBoundingClientRect ? hudEl.getBoundingClientRect() : null;
  if (!hudRect || hudRect.height < 8 || hudRect.bottom < 8) return 0;
  return Math.min(ch * 0.28, hudRect.bottom + 6);
}

function fitLandscapePitch(cw, ch, hudBottom) {
  const scoreBottom = hudBottom > 10 ? hudBottom : Math.min(64, ch * 0.17);
  const topPad = scoreBottom + clamp(ch * 0.085, 20, 42);
  const bottom = Math.min(ch * 0.075, 38);
  const side = Math.min(cw * 0.065, 52);
  const width = Math.max(1, cw - side * 2);
  const s = Math.min(width / H, Math.max(1, ch - topPad - bottom) / W,
    Math.max(1, ch - scoreBottom - bottom) / (W + SIDELINE_HEADROOM));
  const top = Math.max(topPad, scoreBottom + SIDELINE_HEADROOM * s);
  // Give the pitch the old wide framing; the crowd adapts to the remaining space.
  const sx = Math.min(width / H, s * 1.34);
  const oy = top + Math.max(0, ch - top - bottom - W * s) / 2;
  Object.assign(view, { s, sx, sy: s, ox: (cw - H * sx) / 2, oy, cw, ch, hudBottom });
}

function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cw = window.innerWidth, ch = window.innerHeight;
  cv.width = Math.round(cw * dpr);
  cv.height = Math.round(ch * dpr);
  cv.style.width = cw + 'px';
  cv.style.height = ch + 'px';
  const horiz = isHorizontalMatch();
  const hudBottom = hudBottomPx(ch);
  if (horiz) {
    fitLandscapePitch(cw, ch, hudBottom);
    return;
  }
  const effW = W;
  const effH = H;
  let topPad = 0;
  const sidePad = Math.min(cw * 0.04, 18);
  const botPad = Math.min(ch * 0.08, 56);
  let availW = Math.max(120, cw - sidePad * 2);
  let availH = Math.max(120, ch - topPad - botPad);
  let s = Math.min(availW / effW, availH / effH);
  let oy = Math.max(0, (ch - botPad - effH * s) * 0.44);
  // On a wide screen the portrait pitch fills the window, and the scoreboard
  // covers the rival goal. Shrink the pitch into the space under the HUD.
  if (hudBottom > oy + P.y0 * s + 4) {
    topPad = hudBottom;
    availH = Math.max(120, ch - topPad - botPad);
    s = Math.min(availW / effW, availH / effH);
    oy = topPad + Math.max(0, availH - effH * s) * 0.5;
  }
  view.s = s;
  view.sx = s;
  view.sy = s;
  view.ox = (cw - effW * s) / 2;
  view.oy = oy;
  view.cw = cw;
  view.ch = ch;
}

// ---------------------------------------------------------------- theme & ambient
function initAmbients() {
  ambients = [];
  for (let i = 0; i < 24; i++) {
    ambients.push({
      x: rand(P.x0, P.x1),
      y: rand(P.y0, P.y1),
      r: rand(1.4, 3.2),
      vx: rand(-10, 10),
      vy: rand(10, 26),
      ph: rand(0, TAU),
    });
  }
}

function applyMatchTheme() {
  const hf = homeFaction(), af = awayFaction(), st = curStage();
  TEAMS[0].light = hf.light;
  TEAMS[1].light = af.light;
  const s = document.body.style;
  s.setProperty('--home-a', hf.colorA);
  s.setProperty('--home-b', hf.colorB);
  s.setProperty('--home-bg1', hf.bg1);
  s.setProperty('--home-bg2', hf.bg2);
  s.setProperty('--home-text', hf.text);
  s.setProperty('--away-a', af.colorA);
  s.setProperty('--away-b', af.colorB);
  s.setProperty('--away-bg1', af.bg1);
  s.setProperty('--away-bg2', af.bg2);
  s.setProperty('--away-text', af.text);

  elNameHome.textContent = hf.name;
  elNameAway.textContent = af.name;
  for (const [slot, faction] of [
    [elPortraitHome, hf], [elPortraitAway, af],
    [document.getElementById('pauseHomePortrait'), hf], [document.getElementById('pauseAwayPortrait'), af],
  ]) {
    if (slot) slot.innerHTML = factionPortrait(faction);
  }
  elPipsHome.innerHTML = hf.pips.map((p) => `<span>${p}</span>`).join('');
  elPipsAway.innerHTML = af.pips.map((p) => `<span>${p}</span>`).join('');
  const cupPrefix = cup.active && CUP_ROUNDS[cup.round] ? `${CUP_ROUNDS[cup.round].tag} · ` : '';
  elStagePill.innerHTML = `${stageIcon(st)} ${cupPrefix}${st.name}`;

  const mpHomeName = document.getElementById('mpHomeName');
  const mpAwayName = document.getElementById('mpAwayName');
  const mpStageName = document.getElementById('mpStageName');
  if (mpHomeName) mpHomeName.textContent = hf.short;
  if (mpAwayName) mpAwayName.textContent = af.short;
  if (mpStageName) mpStageName.innerHTML = `${stageIcon(st)} ${st.name}`;
  initAmbients();
}

// ---------------------------------------------------------------- setup
function teamN() { return [2, 3, 5].includes(settings.teamSize) ? settings.teamSize : 3; }
function createPlayers() {
  players = [];
  const N = teamN();
  for (let t = 0; t < 2; t++) {
    const fac = teamFaction(t);
    for (let s = 0; s < N; s++) {
      const f = (exhibitionSettings ? EXHIBITION_FORM : FORM)[s];
      const hy = t === 0 ? f.y : 2 * CY - f.y;
      players.push({
        idx: players.length, team: t, role: f.role, kind: fac.kinds[s],
        homeX: f.x, homeY: hy, x: f.x, y: hy, vx: 0, vy: 0,
        fx: 0, fy: TEAMS[t].dir, seed: Math.random() * 6.28,
        stun: 0, speedBoost: 0, powerBoost: 0, unstoppable: 0, receiveT: 0, stealProg: 0, grace: 0, kickLock: 0,
        dashCd: 0, dashTime: 0, shootCd: 0, moving: 0, holdT: 0,
        kickAnim: 0, hitFlash: 0, signature: null, saveAnim: 0, stride: 0, facing: -TEAMS[t].dir,
        mGoals: 0, mSuper: 0, mPasses: 0, mTackles: 0, mCasts: 0,
      });
    }
  }
}

function resetKickoff(kickTeam) {
  for (const p of players) {
    if (settings.arcadeMod === 'no_gk' && p.role === 'gk') {
      p.x = -999; p.y = -999; p.vx = 0; p.vy = 0;
    } else {
      p.x = p.homeX; p.y = p.homeY; p.vx = 0; p.vy = 0;
    }
    p.stun = 0; p.stealProg = 0; p.grace = 0; p.kickLock = 0; p.receiveT = 0;
    p.dashTime = 0; p.dashCd = 0; p.shootCd = 0; p.speedBoost = 0; p.powerBoost = 0; p.unstoppable = 0; p.holdT = 0;
    p.signature = null; p.saveAnim = 0;
    p.fx = 0; p.fy = TEAMS[p.team].dir;
    p.facing = -p.fy; p.awayT = 0; p.stride = 0;
  }
  zones = []; summons = []; lightningArcs = []; aiTelegraph = null;
  clearHighlightHistory();
  clearFlight(ball);
  goalCam.zoom = 1;
  ball.vx = 0; ball.vy = 0; ball.x = 180; ball.y = CY; ball.lock = 0; ball.trail.length = 0;
  const N = teamN();
  const kicker = players[kickTeam * N + (N - 1)];
  mp.past = [];
  ball.leadX = ball.leadY = 0;
  kicker.x = 180;
  kicker.y = CY + (kickTeam === 0 ? 14 : -14);
  const oppStriker = players[(1 - kickTeam) * N + (N - 1)];
  oppStriker.y = CY + (kickTeam === 0 ? -66 : 66);
  giveBall(kicker, 1.2);
  charging = false; charge = 0;
  castCd = 0; aiCastCd = Math.min(6, diff().hexCd * 0.7);
  controlled = mpIsGuest() ? mp.guestControlled : pickControlled();
}

function showStagePill(dur = 3.5) {
  elStagePill.classList.remove('hidden', 'faded');
  stagePillTimer = dur;
}

function setKickoffCountdownUI(step) {
  if (!elKickoff || !elKickoffNum) return;
  elKickoff.classList.remove('step-3', 'step-2', 'step-1', 'go');
  if (!step) {
    elKickoff.classList.add('hidden');
    return;
  }
  elKickoff.classList.remove('hidden');
  if (step === 'go') {
    elKickoff.classList.add('go');
    elKickoffNum.textContent = 'KICK OFF!';
    kickoffGoTimer = 0.72;
    spawnRing(180, CY, '#7affb8', 18, 92, 0.45);
    spawnBurst(180, CY, '#ffe9a8', 18, 150);
  } else {
    elKickoff.classList.add(`step-${step}`);
    elKickoffNum.textContent = String(step);
    const col = step === 1 ? '#6ae8ff' : step === 2 ? '#ff9c3b' : '#ffd44d';
    spawnRing(180, CY, col, 14, 68, 0.42);
    sfx('tick', step);
  }
  if (elKickoffMedallion && typeof elKickoffMedallion.querySelectorAll === 'function') {
    elKickoffMedallion.querySelectorAll('.kcNum, .kcPulse').forEach((node) => {
      node.style.animation = 'none';
      void node.offsetWidth;
      node.style.animation = '';
    });
  }
}

function beginLiveKickoff() {
  kickoffTimer = 0;
  kickoffStep = 0;
  state = 'playing';
  setKickoffCountdownUI('go');
  if (stadiumAudio) stadiumAudio.startMatchSequence(settings.music || settings.sound);
  else sfx('whistle');
  buzz(30);
}

// ---------------------------------------------------------------- Interactive FTUE (First-Time Onboarding)
const FTUE_STEPS = [
  { title: '1/5 · MOVE', msg: 'Drag the stick (or WASD) into the glowing ring!', pulse: 'joy' },
  { title: '2/5 · PASS', msg: 'Tap PASS (or F) to pass to your open teammate!', pulse: 'pass' },
  { title: '3/5 · CHARGE KICK', msg: 'Hold KICK (or Space) to fire a charged shot!', pulse: 'kick' },
  { title: '4/5 · ARCANE POWER', msg: 'Tap POWER (or E) to unleash your faction spell!', pulse: 'cast' },
  { title: '5/5 · SCORE!', msg: 'Blast the ball into the top net to enter the Cup!', pulse: 'kick' },
];

const elFtueBackdrop = document.getElementById('ftueBackdrop');

function clearFtuePulse() {
  [joyGhostEl, joyBaseEl, btnPass, btnKick, btnCast, btnSwitch].forEach((el) => {
    if (el) {
      el.classList.remove('ftue-pulse');
      el.classList.remove('ftue-locked');
    }
  });
  document.body.classList.remove('ftue-active');
  if (elFtueBackdrop) elFtueBackdrop.classList.add('hidden');
}

function renderFtueUI() {
  if (!elFtueBar) return;
  if (!tutorial.active) {
    elFtueBar.classList.add('hidden');
    clearFtuePulse();
    return;
  }
  elFtueBar.classList.remove('hidden');
  clearFtuePulse();
  document.body.classList.add('ftue-active');
  if (elFtueBackdrop) elFtueBackdrop.classList.remove('hidden');
  const s = FTUE_STEPS[Math.min(tutorial.step, FTUE_STEPS.length - 1)];
  if (tutorial.step >= FTUE_STEPS.length) {
    if (elFtueTitle) elFtueTitle.textContent = '🏆 TRAINING COMPLETE!';
    if (elFtueMsg) elFtueMsg.textContent = 'You are ready for the Arcane Cup!';
  } else {
    if (elFtueTitle) elFtueTitle.textContent = s.title;
    if (elFtueMsg) elFtueMsg.textContent = s.msg;
    let targetEl = null;
    if (s.pulse === 'joy') {
      if (joyGhostEl) joyGhostEl.classList.add('ftue-pulse');
      if (joyBaseEl) joyBaseEl.classList.add('ftue-pulse');
    } else if (s.pulse === 'pass' && btnPass) { btnPass.classList.add('ftue-pulse'); targetEl = btnPass; }
    else if (s.pulse === 'kick' && btnKick) { btnKick.classList.add('ftue-pulse'); targetEl = btnKick; }
    else if (s.pulse === 'cast' && btnCast) { btnCast.classList.add('ftue-pulse'); targetEl = btnCast; }
    // Lock all non-target action buttons so the player focuses on the requested action
    [btnPass, btnKick, btnCast, btnSwitch].forEach((el) => {
      if (el && el !== targetEl) el.classList.add('ftue-locked');
    });
  }
  if (elFtueDots) {
    const dots = elFtueDots.querySelectorAll('i');
    dots.forEach((d, idx) => {
      d.classList.toggle('done', idx < tutorial.step);
      d.classList.toggle('cur', idx === tutorial.step);
    });
  }
}

function setupTutorialStep(step) {
  tutorial.step = step;
  tutorial.doneTimer = 0;
  tutorial.passPending = false;
  tutorial.passTarget = -1;
  tutorial.passTimer = 0;
  tutorial.passHold = 0;
  charging = false; charge = 0;
  zones = []; summons = []; lightningArcs = []; aiTelegraph = null;
  clearHighlightHistory();
  clearFlight(ball);
  const n = teamN();
  // Park all enemy outfielders neatly along top sideline unless needed as spell dummy
  for (const p of players) {
    p.vx = 0; p.vy = 0; p.stun = 0; p.speedBoost = 0; p.powerBoost = 0; p.unstoppable = 0;
    p.dashTime = 0; p.kickLock = 0; p.grace = 0;
    if (p.team === 1 && p.role !== 'gk') {
      p.x = 40 + (p.idx % 3) * 32;
      p.y = P.y0 + 28;
    }
  }
  const hero = players[n - 1] || players[1];
  const mate = players[1] && players[1] !== hero ? players[1] : players[0];
  const oppDummy = players.find((p) => p.team === 1 && p.role !== 'gk');
  controlled = hero.idx;
  manualControlLock = 99;

  if (step === 0) {
    hero.x = 225; hero.y = CY + 80; hero.fx = 0; hero.fy = -1;
    tutorial.startX = hero.x; tutorial.startY = hero.y;
    tutorial.targetX = 225; tutorial.targetY = CY - 10;
    giveBall(hero, 0.2);
  } else if (step === 1) {
    hero.x = 235; hero.y = CY + 55; hero.fx = 0; hero.fy = -1;
    if (mate && mate !== hero) { mate.x = 235; mate.y = CY - 45; mate.fx = 0; mate.fy = 1; }
    giveBall(hero, 0.2);
  } else if (step === 2) {
    hero.x = 225; hero.y = CY - 24; hero.fx = 0; hero.fy = -1;
    giveBall(hero, 0.2);
  } else if (step === 3) {
    hero.x = 225; hero.y = CY + 10; hero.fx = 0; hero.fy = -1;
    if (oppDummy) { oppDummy.x = 225; oppDummy.y = CY - 40; oppDummy.fx = 0; oppDummy.fy = 1; }
    castCd = 0;
    giveBall(hero, 0.2);
  } else if (step === 4) {
    hero.x = 210; hero.y = P.y0 + 130; hero.fx = 0; hero.fy = -1;
    const oppGk = players.find((p) => p.team === 1 && p.role === 'gk');
    if (oppGk) { oppGk.x = 148; oppGk.y = P.y0 + 14; }
    giveBall(hero, 0.2);
  }
  renderFtueUI();
}

function advanceTutorialStep() {
  if (!tutorial.active) return;
  sfx('rune');
  buzz(18);
  const cp = players[controlled];
  if (cp) {
    spawnBurst(cp.x, cp.y - 8, '#ffe588', 16, 150);
    spawnText(cp.x, cp.y - 42, 'NICE!', '#7affb8', 0.9, 16);
  }
  const next = tutorial.step + 1;
  if (next < FTUE_STEPS.length) {
    setupTutorialStep(next);
  }
}

function updateTutorial(dt) {
  if (!tutorial.active || state !== 'playing') return;
  const cp = players[controlled];
  if (!cp) return;
  if (tutorial.step === 0) {
    if (dist(cp.x, cp.y, tutorial.targetX, tutorial.targetY) < 28 || dist(cp.x, cp.y, tutorial.startX, tutorial.startY) > 95) {
      advanceTutorialStep();
    }
  } else if (tutorial.step === 1 && tutorial.passPending) {
    const mate = players[tutorial.passTarget];
    if (!mate) {
      tutorial.passPending = false;
      advanceTutorialStep();
      return;
    }
    if (tutorial.passHold > 0) {
      tutorial.passHold -= dt;
      if (tutorial.passHold <= 0) {
        tutorial.passPending = false;
        advanceTutorialStep();
      }
      return;
    }
    tutorial.passTimer += dt;
    const dToMate = dist(ball.x, ball.y, mate.x, mate.y);
    if (ball.owner === mate.idx || dToMate < 22 || tutorial.passTimer > 1.4) {
      if (ball.owner !== mate.idx) giveBall(mate, 0.2);
      controlled = mate.idx;
      tutorial.passHold = 0.35;
    } else if (ball.owner < 0) {
      const dx = mate.x - ball.x;
      const dy = mate.y - ball.y;
      const m = Math.hypot(dx, dy) || 1;
      const sp = Math.max(240, Math.hypot(ball.vx, ball.vy));
      ball.vx = (dx / m) * sp;
      ball.vy = (dy / m) * sp;
    }
  } else if (tutorial.step === 4) {
    // If player loses the ball or shoots wide, gently reset after a brief moment so they never get stuck
    if (ball.owner !== cp.idx) {
      tutorial.doneTimer += dt;
      if (tutorial.doneTimer > 2.2) {
        tutorial.doneTimer = 0;
        cp.x = 180; cp.y = P.y0 + 130; cp.fx = 0; cp.fy = -1;
        giveBall(cp, 0.2);
        spawnText(cp.x, cp.y - 36, 'TRY AGAIN!', '#ffe588', 0.85, 14);
      }
    } else {
      tutorial.doneTimer = 0;
    }
  }
}

function startTutorial() {
  cup.active = false;
  applyMatchTheme();
  createPlayers();
  hideOverlays();
  scores = [0, 0];
  timeLeft = 99;
  overtime = false;
  elClock.classList.remove('ot');
  particles = []; texts = []; runes = []; zones = []; summons = []; lightningArcs = []; aiTelegraph = null;
  momentum = { passChain: [0, 0], streakGoals: [0, 0], onFire: [0, 0] };
  stageEvent = { timer: 99, active: null };
  crowdCheer = 0;
  shake = 0; flash = 0; goalTimer = 0;
  elScore.textContent = '0 - 0';
  elStagePill.classList.add('hidden');
  tutorial.active = true;
  state = 'playing';
  const horiz = settings.matchView === 'horizontal';
  document.body.classList.toggle('match-horizontal', horiz);
  setAppOrientation(horiz ? 'landscape' : 'portrait');
  resize();
  if (typeof setTimeout === 'function') setTimeout(resize, 120);
  setupTutorialStep(0);
  spawnText(180, CY - 40, 'ARCANE TRAINING', '#ffe588', 1.2, 18);
  sfx('whistle');
  buzz(25);
  updateHUD();
  trackScreen('ftue');
  trackEvent('ftue_start', { homeTeam: settings.homeTeam }, 'onboarding', 'ftue');
}

function skipTutorial() {
  if (!tutorial.active) return;
  settings.ftueDone = true;
  saveSettings();
  trackEvent('ftue_skip', { step: tutorial.step }, 'onboarding', 'ftue');
  sfx('ui');
  startMatch();
}

function startMatch() {
  if (!spendMatchEnergy()) return;
  highlight.best = null;
  highlight.lastRemoteGoal = 0;
  aiRewardDifficulty = settings.difficulty;
  if (mpIsGuest()) {
    mp.lastSnapshot = null;
    mp.lastSnapSeq = 0;
    resetGuestSync();
  }
  if (mpIsHost()) mp.snapSeq = 0;
  if (mpIsLive()) {
    mp.round++;
    mp.waitingForGuest = mp.friendSync && mpIsHost();
    mp.remoteActionQueue.length = 0;
    mp.remoteInput = { x: 0, y: 0, mag: 0 };
    mp.inputAckAt = 0;
    mp.guestCastCd = 0;
    mp.endPayload = mp.goalPayload = null;
    mp.endSendUntil = 0;
    mp.endSendAt = mp.rematchSendAt = -Infinity;
    mp.rematchRequested = mp.peerRematchRequested = false;
  }
  tutorial.active = false;
  clearFtuePulse();
  if (elFtueBar) elFtueBar.classList.add('hidden');
  applyMatchTheme();
  createPlayers();
  hideOverlays();
  scores = [0, 0];
  matchPerfectShots = 0;
  matchOnFireCount = 0;
  timeLeft = mpIsLive() ? MATCH_TIME : settings.minutes * 60;
  lastCountdownSec = 11;
  overtime = settings.arcadeMod === 'golden_goal';
  shootout = null;
  stopFinale();
  elClock.classList.toggle('ot', overtime);
  if (settings.arcadeMod === 'no_gk') {
    for (const p of players) {
      if (p.role === 'gk') { p.x = -999; p.y = -999; }
    }
  }
  particles = []; texts = []; runes = []; zones = []; summons = []; lightningArcs = []; aiTelegraph = null;
  momentum = { passChain: [0, 0], streakGoals: [0, 0], onFire: [0, 0] };
  stageEvent = { timer: 14, active: null };
  runeSpawnT = 8;
  crowdCheer = 0;
  stats = { shots: [0, 0], passes: [0, 0], tackles: [0, 0], casts: [0, 0], poss: [0, 0] };
  shake = 0; flash = 0; goalTimer = 0;
  kickoffTimer = 0; kickoffStep = 0; kickoffGoTimer = 0;
  setKickoffCountdownUI(0);
  elScore.textContent = '0 - 0';
  showStagePill(3.5);
  state = mpIsLive() ? 'playing' : 'countdown';
  document.body.classList.toggle('emerald-exhibition', !!exhibitionSettings);
  document.getElementById('btnRestart').classList.toggle('hidden', mpIsLive());
  document.getElementById('btnPauseSetup').classList.toggle('hidden', mpIsLive());
  document.getElementById('btnPauseSetup').textContent = exhibitionSettings ? 'CHANGE FACTION' : 'CHANGE TEAM / STAGE';
  const horiz = settings.matchView === 'horizontal';
  document.body.classList.toggle('match-horizontal', horiz);
  setAppOrientation(horiz ? 'landscape' : 'portrait');
  resize();
  if (typeof setTimeout === 'function') setTimeout(resize, 120);
  resetKickoff(0);
  if (commentator) commentator.reset();
  if (mpIsLive()) {
    spawnText(180, CY - 26, 'KICK OFF!', '#ffe9a8', 1.1, 17);
    if (stadiumAudio) stadiumAudio.startMatchSequence(settings.music || settings.sound);
    else sfx('whistle');
    buzz(30);
  } else {
    kickoffTimer = KICKOFF_STEP_DUR * 3;
    kickoffStep = 3;
    setKickoffCountdownUI(3);
  }
  updateHUD();
  trackScreen('football_match');
  trackEvent('match_start', {
    sport: 'football',
    mode: exhibitionSettings ? 'exhibition' : cup.active ? 'cup' : 'friendly',
    cupMode: !exhibitionSettings && cup.active ? cup.mode : null,
    cupRound: !exhibitionSettings && cup.active ? cup.round : null,
    homeTeam: settings.homeTeam,
    awayTeam: settings.awayTeam,
    stage: settings.stage,
    difficulty: settings.difficulty,
    minutes: settings.minutes,
    goalTarget: settings.goalTarget,
    teamSize: settings.teamSize,
    matchView: settings.matchView,
  }, 'gameplay', 'football_match');
}

function recordFootballResult(a, b, win, lose, isGuest, pens = null) {
  const btnAgain = document.getElementById('btnAgain');
  career.matches++;
  career.goals += isGuest ? b : a;
  const myTeamId = isGuest ? settings.awayTeam : settings.homeTeam;
  career.factionPlays[myTeamId] = (career.factionPlays[myTeamId] || 0) + 1;
  if (win) {
    career.wins++;
    career.streak++;
    if (career.streak > career.bestStreak) career.bestStreak = career.streak;
    if (!mpIsLive() && DIFF_RANK[aiRewardDifficulty] > DIFF_RANK[career.bestDiff || '']) {
      career.bestDiff = aiRewardDifficulty;
    }
  } else {
    career.streak = 0;
  }
  if (!mpIsLive() && (win || lose)) career.lossStreak = win ? 0 : (career.lossStreak || 0) + 1;

  // Advance Arcane Cup tournament bracket if active
  if (cup.active) {
    cup.results[cup.round] = { score: `${a} - ${b}${pens ? ` (${pens.join('-')} pens)` : ''}`, won: win };
    if (win) {
      cup.round++;
      if (cup.round >= CUP_ROUNDS.length) {
        cup.status = 'won';
        if (cup.mode === 'dual') career.dualCupsWon++;
        else career.cupsWon++;
        btnAgain.textContent = '🏆 CLAIM TROPHY';
      } else {
        btnAgain.textContent = `NEXT: ${CUP_ROUNDS[cup.round].title.toUpperCase()} →`;
      }
    } else {
      cup.status = 'lost';
      btnAgain.textContent = 'VIEW BRACKET';
    }
    saveCup();
  } else {
    btnAgain.textContent = mpIsLive() ? 'REMATCH' : 'PLAY AGAIN';
  }
  // Ranked trophies are settled separately by the server.
  if (meta && Shared && typeof Shared.awardMatchRewards === 'function') {
    const cupJustWon = !!(cup.active && cup.status === 'won');
    const reward = Shared.awardMatchRewards(meta, {
      sport: 'football', won: win, draw: !win && !lose,
      homeScore: isGuest ? b : a, awayScore: isGuest ? a : b, // rewards count our own goals
      casts: stats.casts[isGuest ? 1 : 0] || 0,
      perfectShots: matchPerfectShots,
      onFireCount: matchOnFireCount,
      cupWon: cupJustWon,
      aiDifficulty: mpIsLive() ? null : aiRewardDifficulty,
    });
    if (leagueMatchActive && typeof Shared.recordLeagueMatch === 'function') {
      Shared.recordLeagueMatch(meta, a, b);
      leagueMatchActive = false;
    }
    const endSubEl = document.getElementById('endSub');
    if (endSubEl && reward) {
      endSubEl.dataset.reward = `🪙 +${reward.gold} Gold${mpIsLive() ? '' : ` · ${DIFF_NAMES[aiRewardDifficulty]} AI`}`;
    }
  }
  saveCareer();
}

// The guest does not simulate the match, so the host sends the full-time stats too.
function matchEndEvent(finish) {
  return {
    type: 'end',
    r: mp.round,
    finish,
    scores: [scores[0], scores[1]],
    stats: { ...stats, poss: stats.poss.map((v) => Math.round(v * 10) / 10) },
    pm: players.map((p) => [p.mGoals || 0, p.mSuper || 0, p.mPasses || 0, p.mTackles || 0, p.mCasts || 0]),
  };
}

function applyMatchEndEvent(ev) {
  if (Array.isArray(ev.scores)) { scores[0] = ev.scores[0]; scores[1] = ev.scores[1]; }
  for (const key of Object.keys(stats)) {
    if (Array.isArray(ev.stats?.[key])) stats[key] = ev.stats[key].map(Number);
  }
  if (Array.isArray(ev.pm)) {
    ev.pm.forEach((m, i) => {
      if (players[i]) [players[i].mGoals, players[i].mSuper, players[i].mPasses, players[i].mTackles, players[i].mCasts] = m;
    });
  }
}

function endMatch(finish = null) {
  if (state === 'ended') return;
  state = 'ended';
  stopFinale();
  charging = false; charge = 0;
  if (mpIsHost() && window.ArcaneMP) {
    const room = mp.roomId;
    const endPayload = mp.endPayload = matchEndEvent(finish);
    mp.endSendUntil = mpNow() + 12000;
    window.ArcaneMP.sendEvent(endPayload);
    for (const delay of [300, 750]) {
      setTimeout(() => { if (mp.roomId === room && mp.endPayload === endPayload && state === 'ended') window.ArcaneMP?.sendEvent(endPayload); }, delay);
    }
  }
  elStagePill.classList.add('hidden');
  elClock.classList.remove('ot');
  const [a, b] = scores;
  const hf = homeFaction(), af = awayFaction();
  const isGuest = mpIsGuest();
  // win/lose are this player's result; the winner is a team, whichever side we are on.
  const pens = shootout?.winner != null ? shootout.taken.map((t) => t.filter(Boolean).length) : null;
  const winTeam = a > b ? 0 : b > a ? 1 : pens ? shootout.winner : -1;
  const win = winTeam === localTeam(), lose = winTeam === 1 - localTeam();
  const winner = winTeam < 0 ? null : teamFaction(winTeam);
  if (exhibitionSettings) document.getElementById('btnAgain').textContent = 'PLAY AGAIN';
  else recordFootballResult(a, b, win, lose, isGuest, pens);
  document.getElementById('btnEndSetup').textContent = exhibitionSettings || mp.rankedId ? 'CHANGE FACTION' : 'CHANGE TEAM / STAGE';
  const rankLine = document.getElementById('endRankedResult');
  if (rankLine) {
    rankLine.hidden = !mp.rankedId;
    rankLine.textContent = '';
  }
  if (mp.rankedId) reportRankedResult(mp.rankedId, [a, b], finish, rankLine);
  trackEvent('match_end', {
    sport: 'football',
    mode: exhibitionSettings ? 'exhibition' : cup.active ? 'cup' : 'friendly',
    cupMode: !exhibitionSettings && cup.active ? cup.mode : null,
    homeTeam: settings.homeTeam,
    awayTeam: settings.awayTeam,
    stage: settings.stage,
    difficulty: settings.difficulty,
    homeScore: a,
    awayScore: b,
    won: win,
    draw: !win && !lose,
    stats,
  }, 'gameplay', 'football_match');
  renderCareerCard();

  document.getElementById('endTitle').textContent = winner ? `${winner.name} WIN!` : 'DRAW!';
  document.getElementById('endScore').textContent = `${a} - ${b}`;
  const penLine = pens ? `${pens[0]} - ${pens[1]} on penalties. ` : '';
  const endSubEl2 = document.getElementById('endSub');
  const baseWinLine = penLine + (winner ? winner.winLine : 'Honors shared on the pitch.');
  const rewardText = endSubEl2 && endSubEl2.dataset && endSubEl2.dataset.reward ? endSubEl2.dataset.reward : '';
  if (endSubEl2) {
    endSubEl2.innerHTML = rewardText
      ? `<span class="endSubLine">${baseWinLine}</span><span class="endSubLine endSubReward">${rewardText}</span>`
      : `<span class="endSubLine">${baseWinLine}</span>`;
    if (endSubEl2.dataset) endSubEl2.dataset.reward = '';
  }
  const endCrest = document.getElementById('endCrest');
  if (winner) endCrest.innerHTML = factionPortrait(winner);
  else endCrest.textContent = '✦';
  const endVictoryImg = document.getElementById('endVictoryImg');
  if (endVictoryImg) {
    const shown = winner || hf;
    endVictoryImg.src = `victory/${shown.id}.jpg`;
    endVictoryImg.alt = `${shown.name} Victory`;
  }
  document.getElementById('endHomePortrait').innerHTML = factionPortrait(hf, hf.short);
  document.getElementById('endAwayPortrait').innerHTML = factionPortrait(af, af.short);

  // Compute Match MVP & Share Score text
  const mvpEl = document.getElementById('endMvpCard');
  let mvp = null, mvpScore = -1;
  for (const p of players) {
    const winBonus = winner && p.team === winTeam ? 2.5 : 0;
    const sc = (p.mGoals || 0) * 5 + (p.mSuper || 0) * 3 + (p.mTackles || 0) * 2 + (p.mCasts || 0) * 1.5 + (p.mPasses || 0) * 1.2 + winBonus;
    if (sc > mvpScore) { mvpScore = sc; mvp = p; }
  }
  const roleFull = (r) => r === 'st' ? 'Striker' : r === 'mid' ? 'Playmaker' : r === 'def' ? 'Defender' : 'Keeper';
  let mvpSummary = '';
  if (mvp) {
    const fac = teamFaction(mvp.team);
    const parts = [];
    if (mvp.mGoals > 0) parts.push(`${mvp.mGoals} Goal${mvp.mGoals > 1 ? 's' : ''}`);
    if (mvp.mSuper > 0) parts.push(`${mvp.mSuper} Super Shot${mvp.mSuper > 1 ? 's' : ''}`);
    if (mvp.mPasses > 0) parts.push(`${mvp.mPasses} Pass${mvp.mPasses > 1 ? 'es' : ''}`);
    if (mvp.mTackles > 0) parts.push(`${mvp.mTackles} Tackle${mvp.mTackles > 1 ? 's' : ''}`);
    if (!parts.length && mvp.mCasts > 0) parts.push(`${mvp.mCasts} Spell${mvp.mCasts > 1 ? 's' : ''}`);
    if (!parts.length) parts.push('Dominant Presence');
    mvpSummary = `${fac.short} ${roleFull(mvp.role)} (${parts.slice(0, 3).join(' · ')})`;
    if (mvpEl) {
      mvpEl.classList.remove('hidden');
      mvpEl.innerHTML = `<span class="mvpStar">⭐</span><div class="mvpBody"><div class="mvpLabel">MATCH MVP</div><div class="mvpName">${fac.icon} ${fac.short.toUpperCase()} ${roleFull(mvp.role).toUpperCase()}</div><div class="mvpStats">${parts.slice(0, 3).join(' · ')}</div></div>`;
    }
  } else if (mvpEl) {
    mvpEl.classList.add('hidden');
  }
  lastShareText = `🏆 Arcane Cup: ${hf.short} ${a} - ${b} ${af.short}${pens ? ` (${pens[0]}-${pens[1]} pens)` : ''} on ${curStage().name}!${mvpSummary ? ` ⭐ MVP: ${mvpSummary}` : ''} Play Arcane Cup!`;

  const totPoss = Math.max(0.01, stats.poss[0] + stats.poss[1]);
  const p0 = Math.round((stats.poss[0] / totPoss) * 100);
  const p1 = 100 - p0;
  elMatchStats.innerHTML = [
    [`${p0}%`, 'Possession', `${p1}%`, p0, p1],
    [stats.shots[0], 'Shots', stats.shots[1], stats.shots[0], stats.shots[1]],
    [stats.passes[0], 'Passes', stats.passes[1], stats.passes[0], stats.passes[1]],
    [stats.tackles[0], 'Tackles', stats.tackles[1], stats.tackles[0], stats.tackles[1]],
    [stats.casts[0], 'Spells', stats.casts[1], stats.casts[0], stats.casts[1]],
  ].map(([l, c, r, nL, nR]) => {
    const sum = nL + nR;
    const wL = sum > 0 ? Math.round((nL / sum) * 100) : 50;
    const wR = 100 - wL;
    return `<div class="statItem">
      <div class="statRow"><span class="vL">${l}</span><span class="vC">${c}</span><span class="vR">${r}</span></div>
      <div class="statBar"><i class="bL" style="width:${wL}%"></i><i class="bR" style="width:${wR}%"></i></div>
    </div>`;
  }).join('');

  if (tutorial.active) {
    tutorial.active = false;
    renderFtueUI();
  }
  if (btnBestGoal) btnBestGoal.hidden = !highlight.best || typeof highlightDialog?.showModal !== 'function';
  showOverlay('end', win ? 'victory' : 'defeat');
  endOverlay.classList.remove('win', 'lose');
  if (win) endOverlay.classList.add('win');
  if (lose) endOverlay.classList.add('lose');
  sfx(win ? 'win' : lose ? 'lose' : 'whistle');
  buzz(win ? [40, 40, 90] : 80);
}

// ---------------------------------------------------------------- control / input
function pickControlled() {
  // the player who owns the ball is always yours (the keeper clears on his own)
  if (ball.owner !== null) {
    const o = players[ball.owner];
    if (o.team === 0 && o.role !== 'gk') return o.idx;
  }
  if (manualControlLock > 0) {
    const cur = players[controlled];
    if (cur && cur.team === 0 && cur.role !== 'gk' && cur.stun <= 0) return controlled;
  }
  let best = -1, bd = 1e9, fb = 1, fd = 1e9;
  for (let s = 1; s < teamN(); s++) {
    const p = players[s];
    if (!p) continue;
    const d = dist(p.x, p.y, ball.x, ball.y);
    if (d < fd) { fd = d; fb = p.idx; }
    if (p.stun <= 0 && d < bd) { bd = d; best = p.idx; }
  }
  return best >= 0 ? best : fb;
}

function tryPass() {
  if (state !== 'playing') return;
  const p = players[controlled];
  if (!p || p.stun > 0 || p.signature || ball.owner !== p.idx) return;
  const mate = findPassTarget(p, input.mag > 0.25) || findPassTarget(p, false);
  if (!mate) return;
  if (charging) { charging = false; charge = 0; }
  passTo(p, mate);
  controlled = mate.idx;
  manualControlLock = 2.0;
  spawnRing(mate.x, mate.y + 4, TEAMS[0].light, 10, 26, 0.3);
  buzz(10);
}

function switchPlayer() {
  if (state !== 'playing') return;
  const cur = players[controlled];
  // If we currently hold the ball, quick-pass to the best positioned teammate!
  if (cur && ball.owner === cur.idx) {
    const mate = findPassTarget(cur, input.mag > 0.25);
    if (mate) {
      if (charging) { charging = false; charge = 0; }
      passTo(cur, mate);
      controlled = mate.idx;
      manualControlLock = 2.0;
      spawnRing(mate.x, mate.y + 4, TEAMS[0].light, 10, 26, 0.3);
      return;
    }
  }
  // Otherwise, cycle to the next closest non-GK teammate to the ball
  const candidates = [];
  for (let s = 1; s < teamN(); s++) {
    const p = players[s];
    if (!p || p.idx === controlled || p.stun > 0) continue;
    candidates.push({ idx: p.idx, d: dist(p.x, p.y, ball.x, ball.y) });
  }
  if (!candidates.length) return;
  candidates.sort((a, b) => a.d - b.d);
  // Pick the closest other teammate (or if we already locked onto someone, cycle smoothly)
  const next = players[candidates[0].idx];
  controlled = next.idx;
  manualControlLock = 3.5;
  spawnRing(next.x, next.y + 4, TEAMS[0].light, 8, 28, 0.32);
  sfx('ui'); buzz(8);
}

function readInput() {
  let x = 0, y = 0;
  if (joyId !== null) {
    // small dead zone so light touches do not drift
    const m0 = Math.hypot(joyX, joyY);
    if (m0 > 0.12) { const k = Math.min(1, (m0 - 0.12) / 0.83) / m0; x = joyX * k; y = joyY * k; }
  } else {
    if (keys['a'] || keys['arrowleft']) x -= 1;
    if (keys['d'] || keys['arrowright']) x += 1;
    if (keys['w'] || keys['arrowup']) y -= 1;
    if (keys['s'] || keys['arrowdown']) y += 1;
  }
  const m = Math.hypot(x, y);
  if (m > 1) { x /= m; y /= m; }
  if (isHorizontalMatch()) {
    // World is rotated 90° clockwise: screen right (+x) -> world up (-y), screen down (+y) -> world right (+x)
    input.x = y; input.y = -x;
  } else {
    input.x = x; input.y = y;
  }
  input.mag = Math.min(1, m);
}

function controlsLive() { return state === 'playing' || state === 'shootout'; }

function onlineControlsReady() {
  if (!mpIsLive()) return true;
  if (mpIsHost()) return !mp.waitingForGuest;
  return (!mp.friendSync || !!mp.lastSnapshot) && !mp.lastSnapshot?.w &&
    (!mp.lastSnapshot || (mp.lastSnapshot.st === 'playing' && mpNow() - mp.sync.heardAt <= MP_INPUT_STALE_MS));
}

function startKick() {
  if (state === 'shootout') { shootoutPress(); return; }
  if (state !== 'playing') return;
  const p = players[controlled];
  if (!p || p.stun > 0 || p.signature) return;
  if (ball.owner !== controlled) {
    // One-touch volley if a teammate pass is arriving right at our feet!
    if (ball.owner === null && ball.lastPassTeam === 0 && dist(p.x, p.y, ball.x, ball.y) < 34) {
      giveBall(p, 0.2);
      p.receiveT = 0.35;
      playerKick(0.62);
      return;
    }
    // Defensive Slide-Tackle / Dash when we don't have the ball
    if (p.dashCd > 0) return;
    if (exhibitionMove(p) && ball.owner === null) {
      startExhibitionDefense(p, input.mag > 0.2 ? input.x : ball.x - p.x, input.mag > 0.2 ? input.y : ball.y - p.y);
      manualControlLock = Math.max(manualControlLock, 0.6);
      return;
    }
    p.dashCd = 1.25;
    p.dashTime = 0.20;
    let ax, ay;
    if (input.mag > 0.2) { ax = input.x; ay = input.y; }
    else { ax = ball.x - p.x; ay = ball.y - p.y; }
    const m = Math.hypot(ax, ay) || 1;
    p.fx = ax / m; p.fy = ay / m;
    spawnRing(p.x, p.y + 4, ROLE_STATS[p.role].color || '#e6dcc8', 8, ROLE_STATS[p.role].tackleRad + 6, 0.24);
    spawnBurst(p.x - p.fx * 6, p.y + 5, '#e6dcc8', 7, 75);
    sfx('dash'); buzz(10);
    return;
  }
  if (charging) return;
  charging = true;
  charge = 0;
  // Subtle crowd swell when winding up a shot near the opponent's penalty box
  if (p.y < CY - 45) sfx('swell', 0.65);
}

function endKick() {
  if (!charging) return;
  charging = false;
  if (state === 'shootout') { strikePenalty(charge, shootout.aim); charge = 0; return; }
  playerKick(charge);
  charge = 0;
}

function findPassTarget(p, directional, aim = (mpIsHost() && p.team === 1) ? mp.remoteInput : input) {
  let best = null, bestScore = 1e9;
  for (const m of players) {
    if (m.team !== p.team || m.idx === p.idx || m.stun > 0) continue;
    if (!directional && m.role === 'gk') continue;
    const dx = m.x - p.x, dy = m.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d < 26) continue;
    let sc;
    if (directional) {
      const im = Math.hypot(aim.x, aim.y) || 1;
      const cosA = clamp((dx * aim.x + dy * aim.y) / (d * im), -1, 1);
      const ang = Math.acos(cosA);
      if (ang > 1.0) continue;
      sc = ang * 140 + d * 0.2;
    } else {
      sc = d;
    }
    if (sc < bestScore) { bestScore = sc; best = m; }
  }
  return best;
}

function getAim(p) {
  if (kickAim.active) return { ax: kickAim.x, ay: kickAim.y };
  if (input.mag > 0.25) {
    const m = Math.hypot(input.x, input.y) || 1;
    return { ax: input.x / m, ay: input.y / m };
  }
  // auto-aim at the open corner, away from the opponent keeper
  const gk = players.find((q) => q.team !== p.team && q.role === 'gk');
  let aimX;
  if (!gk || Math.abs(gk.x - 180) < 8) aimX = 180 + (p.x < 180 ? 1 : -1) * GOAL_W * 0.34;
  else aimX = 180 + (gk.x <= 180 ? 1 : -1) * GOAL_W * 0.34;
  const dx = aimX - ball.x;
  const dy = (p.team === 0 ? P.y0 : P.y1) - ball.y;
  const m = Math.hypot(dx, dy) || 1;
  return { ax: dx / m, ay: dy / m };
}

function passTo(p, mate, isGk = false, passAim = (mpIsHost() && p.team === 1) ? mp.remoteInput : input) {
  const d = dist(p.x, p.y, mate.x, mate.y);
  const sp = clamp(d / (isGk ? 0.38 : 0.42), isGk ? 190 : 155, isGk ? 310 : 285);
  const tt = (d / sp) * 0.9;
  // Lead the pass ahead of the receiver's movement (through-ball into space when moving)
  let leadX = mate.vx * tt;
  let leadY = mate.vy * tt;
  const movingPass = p.idx === (p.team === 1 && mpIsHost() ? mp.guestControlled : controlled) && passAim.mag > 0.25;
  if (movingPass && !isGk) {
    leadX += passAim.x * 16;
    leadY += passAim.y * 16;
  }
  const tx = clamp(mate.x + leadX, P.x0 + 16, P.x1 - 16);
  const ty = clamp(mate.y + leadY, P.y0 + 18, P.y1 - 18);
  const dx = tx - ball.x;
  const dy = ty - ball.y;
  const m = Math.hypot(dx, dy) || 1;
  p.fx = dx / m; p.fy = dy / m;
  releaseBall(p, (dx / m) * sp, (dy / m) * sp, isGk ? 0.14 : 0.05);
  ball.lastPassTeam = p.team;
  p.kickLock = 0.35;
  p.kickAnim = 0.20;
  p.mPasses = (p.mPasses || 0) + 1;
  stats.passes[p.team]++;
  spawnBurst(ball.x, ball.y, TEAMS[p.team].light, 4, 80);
  sfx('pass');
  if (commentator) commentator.say('pass', settings.sound !== false);
  if (tutorial.active && tutorial.step === 1 && p.team === 0 && !isGk) {
    tutorial.passPending = true;
    tutorial.passTarget = mate.idx;
    tutorial.passTimer = 0;
    tutorial.passHold = 0;
  }
}

// One shot for either team. The online guest's prediction and the host both call it.
function launchShot(p, c, ax, ay, isVolley) {
  const move = exhibitionMove(p), fac = teamFaction(p.team), st = curStage();
  p.receiveT = 0;
  const isPerfect = c >= 0.72 && c <= 0.90;
  const fireMult = momentum.onFire[p.team] > 0 ? 1.12 : 1;
  const pwrMult = fac.shot * ROLE_STATS[p.role].shot * st.shotMult * fireMult * (p.powerBoost > 0 ? 1.24 : 1) * (isVolley ? 1.15 : 1) * (isPerfect ? 1.22 : 1);
  const speed = (215 + 260 * c) * pwrMult * (move?.shotSpeed ?? 1);
  p.fx = ax; p.fy = ay;
  releaseBall(p, ax * speed, ay * speed, 0.08);
  if (c > OVERHIT && !tutorial.active) ball.lift = 1;
  if (isPerfect || (move?.bend && c >= 0.37)) {
    // Bend the shot laterally around the keeper using stick X or away from keeper position
    const oppGk = players.find((q) => q.team !== p.team && q.role === 'gk');
    const bendDir = move ? (ax * -ay >= 0 ? -1 : 1) : Math.abs(input.x) > 0.2 ? Math.sign(input.x) : (oppGk ? (oppGk.x >= ball.x ? -1 : 1) : (ball.x < 180 ? 1 : -1));
    if (!move || move.bend) ball.curve = bendDir * (move ? move.bend * (isPerfect ? 1.35 : 1) : 240);
    if (isPerfect) ball.superShot = 1.15;
  }
  ball.tint = move ? fac.light : isPerfect ? '#ff6a1a' : (isVolley ? '#ffd36b' : (p.powerBoost > 0 ? '#ffaa44' : (st.id === 'volcano' && c > 0.4 ? '#ff7733' : fac.light)));
  p.kickLock = 0.4;
  p.kickAnim = 0.22;
  stats.shots[p.team]++;
  const mine = isLocalSide(p);
  spawnBurst(ball.x, ball.y, ball.tint, (isPerfect ? 24 : isVolley ? 16 : 8) + Math.round(c * 12), 120 + c * 150);
  sfx('kick');
  if (mine) buzz(isPerfect ? [18, 18, 30] : (isVolley || c > 0.5 ? 20 : 8));
  if (isPerfect) announce('superShot', 'shoot');
  else if (commentator) commentator.say('shoot', settings.sound !== false);
  if (isPerfect) {
    p.mSuper = (p.mSuper || 0) + 1;
    if (mine) matchPerfectShots++;
    spawnRing(p.x, p.y + 4, '#ff7722', 12, 48, 0.4);
    spawnRing(p.x, p.y + 4, '#ffe588', 6, 30, 0.3);
    const shotLabel = move?.shotLabel ?? (move?.defense === 'hook' ? 'SHADOW STRIKE!' : 'PERFECT CURVE!');
    spawnText(p.x, p.y - 44, isVolley ? 'SUPER VOLLEY!' : shotLabel, move ? fac.light : '#ff9d3b', 1.1, 16);
    hitStop = Math.max(hitStop, 0.052);
    shake = Math.max(shake, 0.42);
    sfx('swell', 0.65);
  } else if (isVolley) {
    spawnRing(p.x, p.y + 4, '#ffd36b', 10, 38, 0.34);
    spawnText(p.x, p.y - 40, c > 0.35 ? 'VOLLEY!' : 'ONE-TIMER!', '#ffd36b', 1.0, 15);
    hitStop = Math.max(hitStop, 0.038);
    shake = Math.max(shake, 0.32);
  } else if (c > 0.5 || p.powerBoost > 0) {
    spawnRing(p.x, p.y + 4, ball.tint, 12, 32, 0.3);
    shake = Math.max(shake, 0.15 + c * 0.22);
  }
}

function playerKick(c, pending = null) {
  const p = pending?.player || players[controlled];
  if (!p || ball.owner !== p.idx) return;
  const aim = pending?.aim || getAim(p);
  const ax = aim.ax, ay = aim.ay;

  // short tap = pass
  if (!pending && c < 0.16) {
    const mate = findPassTarget(p, input.mag > 0.25);
    if (mate) { passTo(p, mate); return; }
  }

  const move = exhibitionMove(p);
  const isVolley = pending?.volley ?? p.receiveT > 0;
  if (move && !pending && !isVolley) {
    windupExhibitionShot(p, aim, () => playerKick(c, { player: p, aim, volley: isVolley }));
    return;
  }
  launchShot(p, c, ax, ay, isVolley);
  if (tutorial.active && tutorial.step === 2 && c >= 0.22) {
    advanceTutorialStep();
  }
}

function executeFactionCast(p, fac, isHuman) {
  const oppTeam = 1 - p.team;
  const oppFac = teamFaction(oppTeam);
  const rad = isHuman ? fac.castRad : Math.min(fac.castRad, diff().hexRad + 12);
  const stunBase = isHuman ? fac.castStun : Math.min(fac.castStun, 1.25);

  p.speedBoost = Math.max(p.speedBoost, fac.castBoost);
  p.kickAnim = 0.22;
  p.mCasts = (p.mCasts || 0) + 1;
  stats.casts[p.team]++;
  spawnText(p.x, p.y - 42, fac.spellName.toUpperCase() + '!', fac.light, 0.95, 14);
  sfx(`cast_${fac.id}`);
  if (isHuman) buzz(25);
  shake = Math.max(shake, fac.id === 'barbarians' ? 0.45 : 0.3);

  if (fac.id === 'elves') {
    // GALE STEP: Wind blink forward with afterimage trail + speed surge + light stun around landing
    const ox = p.x, oy = p.y;
    let dx = isHuman && input.mag > 0.2 ? input.x : p.fx;
    let dy = isHuman && input.mag > 0.2 ? input.y : p.fy;
    const m = Math.hypot(dx, dy) || 1;
    dx /= m; dy /= m;
    p.fx = dx; p.fy = dy;
    spawnRing(ox, oy + 4, fac.light, 10, 38, 0.35);
    spawnBurst(ox, oy - 4, fac.light, 14, 140);
    p.x = clamp(p.x + dx * 72, P.x0 + 16, P.x1 - 16);
    p.y = clamp(p.y + dy * 72, P.y0 + 16, P.y1 - 16);
    // Wind afterimage rings along blink path
    for (let i = 1; i <= 3; i++) {
      const k = i / 4;
      spawnRing(lerp(ox, p.x, k), lerp(oy, p.y, k) + 4, fac.light, 6, 22, 0.26);
    }
    if (ball.owner === p.idx) {
      ball.x = clamp(p.x + dx * 12, P.x0 + 4, P.x1 - 4);
      ball.y = clamp(p.y + dy * 12, P.y0 + 3, P.y1 - 3);
    }
    spawnRing(p.x, p.y + 4, '#ffffff', 8, 44, 0.32);
    spawnBurst(p.x, p.y - 4, fac.light, 18, 160);
    let hits = 0;
    for (const q of players) {
      if (q.team !== oppTeam || q.unstoppable > 0) continue;
      if (dist(p.x, p.y, q.x, q.y) < rad) {
        q.stun = Math.max(q.stun, stunBase * oppFac.stunRes * ROLE_STATS[q.role].stunRes);
      q.hitFlash = 0.26;
        if (ball.owner === q.idx) giveBall(p, 0.45);
        hits++;
      }
    }
    if (hits > 0) hitStop = Math.max(hitStop, 0.045);
    return;
  }

  if (fac.id === 'necromancers') {
    // SOUL HEX: Dark vortex pulls the ball, curses nearby enemies & summons a Spectral Blocker
    spawnRing(p.x, p.y + 4, fac.light, rad, 10, 0.48);
    spawnRing(p.x, p.y + 4, '#ffffff', 8, 38, 0.3);
    spawnBurst(p.x, p.y - 6, fac.light, 22, 160);
    // Summon temporary spectral blocker ahead of caster
    const sx = clamp(p.x + p.fx * 26, P.x0 + 22, P.x1 - 22);
    const sy = clamp(p.y + p.fy * 26, P.y0 + 26, P.y1 - 26);
    summons.push({ kind: 'wraith', x: sx, y: sy, team: p.team, r: 14, life: 4.5, max: 4.5, color: fac.light });
    spawnRing(sx, sy + 4, fac.light, 6, 26, 0.35);
    // Pull free ball or enemy-held ball within extended vortex range
    const dBall = dist(p.x, p.y, ball.x, ball.y);
    if (dBall < rad + 45 && (ball.owner === null || (players[ball.owner].team === oppTeam && players[ball.owner].unstoppable <= 0))) {
      if (ball.owner !== null) {
        const o = players[ball.owner];
        if (o.idx === controlled && charging) { charging = false; charge = 0; }
        releaseBall(o, 0, 0, 0.04);
      }
      const dx = p.x - ball.x, dy = p.y - ball.y, m = Math.hypot(dx, dy) || 1;
      ball.vx = (dx / m) * 240;
      ball.vy = (dy / m) * 240;
      ball.tint = fac.light;
      spawnBurst(ball.x, ball.y, fac.light, 10, 110);
    }
    let hits = 0;
    for (const q of players) {
      if (q.team !== oppTeam || q.unstoppable > 0 || dist(p.x, p.y, q.x, q.y) >= rad) continue;
      q.stun = Math.max(q.stun, stunBase * oppFac.stunRes * ROLE_STATS[q.role].stunRes);
      q.hitFlash = 0.26;
      spawnBurst(q.x, q.y - 8, fac.light, 7, 90);
      hits++;
    }
    if (hits > 0) hitStop = Math.max(hitStop, 0.048);
    return;
  }

  if (fac.id === 'barbarians') {
    // WAR CRY: Heavy knockback slam + POWER SHOT buff + UNSTOPPABLE CHARGE for 2.6s
    p.powerBoost = Math.max(p.powerBoost, 6.0);
    p.unstoppable = Math.max(p.unstoppable, 2.6);
    spawnRing(p.x, p.y + 4, '#ff6b35', 14, rad, 0.42);
    spawnRing(p.x, p.y + 4, '#ffe08a', 8, rad * 0.65, 0.32);
    spawnBurst(p.x, p.y - 4, '#ffaa5a', 24, 210);
    let hits = 0;
    for (const q of players) {
      if (q.team !== oppTeam || q.unstoppable > 0) continue;
      const d = dist(p.x, p.y, q.x, q.y);
      if (d >= rad) continue;
      q.stun = Math.max(q.stun, stunBase * oppFac.stunRes * ROLE_STATS[q.role].stunRes);
      q.hitFlash = 0.26;
      const dx = q.x - p.x, dy = q.y - p.y, m = Math.hypot(dx, dy) || 1;
      q.x = clamp(q.x + (dx / m) * 34, P.x0 + 12, P.x1 - 12);
      q.y = clamp(q.y + (dy / m) * 34, P.y0 + 12, P.y1 - 12);
      spawnBurst(q.x, q.y - 8, '#ff8844', 8, 120);
      if (ball.owner === q.idx) {
        if (q.idx === controlled && charging) { charging = false; charge = 0; }
        releaseBall(q, (dx / m) * 230, (dy / m) * 230, 0.06);
      }
      hits++;
    }
    if (hits > 0) hitStop = Math.max(hitStop, 0.055);
    return;
  }

  if (fac.id === 'avengers') {
    // ASSEMBLE!: Chain-Lightning Surge across up to 3 foes + Reflective Vibranium Shield Dome
    p.unstoppable = Math.max(p.unstoppable, 1.6);
    zones.push({ kind: 'shield', x: p.x, y: p.y, r: 46, team: p.team, life: 4.2, max: 4.2, color: '#6ec8ff', accent: '#ff5252', reflectCd: 0 });
    spawnRing(p.x, p.y + 4, '#6ec8ff', 10, 48, 0.42);
    spawnRing(p.x, p.y + 4, '#ff5252', 6, 36, 0.34);
    spawnBurst(p.x, p.y - 6, '#7ec8ff', 22, 185);
    // Find up to 3 nearest opponents within extended chain range
    const targets = players
      .filter((q) => q.team === oppTeam && q.unstoppable <= 0 && dist(p.x, p.y, q.x, q.y) < rad + 60)
      .sort((a, b) => dist(p.x, p.y, a.x, a.y) - dist(p.x, p.y, b.x, b.y))
      .slice(0, 3);
    let prevX = p.x, prevY = p.y - 8;
    for (const q of targets) {
      lightningArcs.push({ x1: prevX, y1: prevY, x2: q.x, y2: q.y - 8, color: '#7ec8ff', life: 0.42, max: 0.42 });
      prevX = q.x; prevY = q.y - 8;
      q.stun = Math.max(q.stun, stunBase * oppFac.stunRes * ROLE_STATS[q.role].stunRes);
      q.hitFlash = 0.26;
      spawnBurst(q.x, q.y - 8, '#aee6ff', 10, 130);
      if (ball.owner === q.idx) {
        if (q.idx === controlled && charging) { charging = false; charge = 0; }
        const dx = p.x - q.x, dy = p.y - q.y, m = Math.hypot(dx, dy) || 1;
        releaseBall(q, (dx / m) * 210, (dy / m) * 210, 0.05);
        ball.tint = '#7ec8ff';
      }
    }
    if (targets.length > 0) hitStop = Math.max(hitStop, 0.048);
    return;
  }

  if (fac.id === 'hogwarts') {
    // EXPECTO!: Summons a charging Patronus Guardian + cleanses/boosts allies + power charm
    let dx = isHuman && input.mag > 0.2 ? input.x : p.fx;
    let dy = isHuman && input.mag > 0.2 ? input.y : p.fy;
    if (Math.hypot(dx, dy) < 0.1) { dx = 0; dy = TEAMS[p.team].dir; }
    const m = Math.hypot(dx, dy) || 1;
    dx /= m; dy /= m;
    p.fx = dx; p.fy = dy;
    p.powerBoost = Math.max(p.powerBoost, 4.5);
    const sx = clamp(p.x + dx * 20, P.x0 + 18, P.x1 - 18);
    const sy = clamp(p.y + dy * 20, P.y0 + 20, P.y1 - 20);
    summons.push({ kind: 'patronus', x: sx, y: sy, vx: dx * 195, vy: dy * 195, team: p.team, r: 19, life: 2.3, max: 2.3, color: '#ffe699', hitIds: {} });
    spawnRing(p.x, p.y + 4, '#fff4cc', 10, 56, 0.42);
    spawnRing(sx, sy + 4, '#ffd966', 6, 36, 0.36);
    spawnBurst(sx, sy - 6, '#fff6d6', 24, 175);
    // Patronus Charm: cleanse stun & haste nearby allies
    for (const ally of players) {
      if (ally.team !== p.team || dist(p.x, p.y, ally.x, ally.y) >= rad) continue;
      ally.stun = 0;
      ally.speedBoost = Math.max(ally.speedBoost, 1.9);
      spawnRing(ally.x, ally.y + 4, '#ffd966', 6, 24, 0.32);
    }
    hitStop = Math.max(hitStop, 0.04);
    return;
  }

  // WIZARDS — ARCANE NOVA: Wide freeze shockwave + lingering Frost Zone that slows enemies
  zones.push({ kind: 'frost', x: p.x, y: p.y, r: rad * 0.72, team: p.team, life: 3.6, max: 3.6, color: fac.light });
  spawnRing(p.x, p.y + 4, fac.light, 16, rad, 0.48);
  spawnRing(p.x, p.y + 4, '#ffffff', 8, rad * 0.6, 0.32);
  spawnBurst(p.x, p.y - 6, fac.light, 22, 190);
  let hits = 0;
  for (const q of players) {
    if (q.team !== oppTeam || q.unstoppable > 0) continue;
    const d = dist(p.x, p.y, q.x, q.y);
    if (d >= rad) continue;
    q.stun = Math.max(q.stun, stunBase * oppFac.stunRes * ROLE_STATS[q.role].stunRes);
      q.hitFlash = 0.26;
    spawnBurst(q.x, q.y - 8, '#c8f4ff', 8, 100);
    if (ball.owner === q.idx) {
      if (q.idx === controlled && charging) { charging = false; charge = 0; }
      const dx = q.x - p.x, dy = q.y - p.y, m = Math.hypot(dx, dy) || 1;
      releaseBall(q, (dx / m) * 190 + rand(-40, 40), (dy / m) * 140 + TEAMS[p.team].dir * 150, 0.06);
    }
    hits++;
  }
  if (hits > 0) hitStop = Math.max(hitStop, 0.05);
}

function tryCast() {
  if (state !== 'playing' || castCd > 0) return;
  const p = players[controlled];
  if (!p || p.stun > 0 || p.signature) return;
  const fac = homeFaction();
  castCd = fac.castCd;
  if (commentator) commentator.say('power', settings.sound !== false);
  executeFactionCast(p, fac, true);
  if (tutorial.active && tutorial.step === 3) {
    advanceTutorialStep();
  }
}

function updateAICast(dt) {
  if (aiTelegraph) {
    const c = aiTelegraph.caster;
    if (!c || c.stun > 0) {
      if (c) spawnText(c.x, c.y - 38, 'INTERRUPTED!', '#7affb8', 0.9, 13);
      aiTelegraph = null;
      aiCastCd = diff().hexCd * 0.6;
      return;
    }
    aiTelegraph.timer -= dt;
    if (aiTelegraph.timer <= 0) {
      const caster = aiTelegraph.caster;
      aiTelegraph = null;
      aiCastCd = diff().hexCd;
      executeFactionCast(caster, awayFaction(), false);
    }
    return;
  }
  if (aiCastCd > 0) return;
  if (ball.owner === null || players[ball.owner].team !== 0) return;
  let caster = null, cd = diff().hexRange;
  for (let s = 1; s < teamN(); s++) {
    const q = players[teamN() + s];
    if (q.stun > 0 || q.signature) continue;
    const d = dist(q.x, q.y, ball.x, ball.y);
    if (d < cd) { cd = d; caster = q; }
  }
  if (!caster) return;
  // 0.38s visual telegraph before AI spell lands so players can dodge or counter-cast
  aiTelegraph = { caster, timer: 0.38, max: 0.38, rad: Math.min(awayFaction().castRad, diff().hexRad + 12) };
  spawnRing(caster.x, caster.y + 4, '#ff5b6e', 10, 34, 0.38);
  sfx('hex');
}

// ---------------------------------------------------------------- effects
function spawnBurst(x, y, color, n, speed = 140) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU, s = speed * (0.35 + Math.random() * 0.65);
    particles.push({ ring: false, x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 20, life: 0.45 + Math.random() * 0.5, max: 0.95, size: 1.5 + Math.random() * 2.5, color });
  }
}
function spawnRing(x, y, color, r0, r1, life) {
  particles.push({ ring: true, x, y, r0, r1, color, life, max: life, size: 2 });
}
function spawnText(x, y, text, color, life = 0.9, size = 15) {
  texts.push({ x, y, text, color, life, max: life, size });
}

function updateEffects(dt) {
  shake = Math.max(0, shake - dt * 2.2);
  flash = Math.max(0, flash - dt * 2.4);

  const tr = ball.trail;
  for (const t of tr) t.life -= dt;
  while (tr.length && tr[0].life <= 0) tr.shift();

  for (const p of particles) {
    p.life -= dt;
    if (p.ring) continue;
    p.x += p.vx * dt; p.y += p.vy * dt;
    const k = Math.exp(-2.6 * dt);
    p.vx *= k; p.vy = p.vy * k + 60 * dt;
  }
  if (particles.length > 220) particles.splice(0, particles.length - 220);
  particles = particles.filter(p => p.life > 0);

  for (const tx of texts) { tx.life -= dt; tx.y -= 24 * dt; }
  texts = texts.filter(tx => tx.life > 0);
}

function updateRef(dt) {
  refX += refDir * 50 * dt;
  if (refX > 318) { refX = 318; refDir = -1; }
  if (refX < 42) { refX = 42; refDir = 1; }
}

const RUNE_TYPES = [
  { id: 'haste', icon: '⚡', label: 'HASTE!', color: '#7affb8' },
  { id: 'mana',  icon: '✦', label: 'MANA FULL!', color: '#7fd6ff' },
  { id: 'power', icon: '✹', label: 'POWER SHOT!', color: '#ffaa5a' },
];
const RUNE_ART = Object.fromEntries(['haste', 'mana', 'power', 'ember'].map((id) => {
  const img = new Image();
  img.src = `icons/runes/${id}.jpg`;
  return [id, img];
}));

function updateRunes(dt) {
  const isChaos = settings.arcadeMod === 'chaos_cd';
  runeSpawnT -= dt;
  if (runeSpawnT <= 0 && runes.length < (isChaos ? 4 : 2)) {
    runeSpawnT = isChaos ? rand(5, 7.5) : rand(11, 15);
    const kind = RUNE_TYPES[(Math.random() * RUNE_TYPES.length) | 0];
    runes.push({
      x: rand(P.x0 + 52, P.x1 - 52),
      y: rand(CY - 120, CY + 120),
      kind,
      life: 14,
      ph: Math.random() * TAU,
    });
  }
  for (let i = runes.length - 1; i >= 0; i--) {
    const r = runes[i];
    r.life -= dt;
    if (r.life <= 0) { runes.splice(i, 1); continue; }
    for (const p of players) {
      if (p.role === 'gk' || p.stun > 0) continue;
      if (dist(p.x, p.y, r.x, r.y) < 17) {
        const durMul = activePerk(p.team) === 'rune' ? 1.3 : 1.0;
        if (r.kind.id === 'haste') p.speedBoost = Math.max(p.speedBoost, 4.5 * durMul);
        else if (r.kind.id === 'mana') {
          if (p.team === 0) castCd = 0;
          else if (mpIsHost()) mp.guestCastCd = 0;
          else aiCastCd = 0;
        } else if (r.kind.id === 'power') {
          p.powerBoost = 7.0 * durMul;
        } else if (r.kind.id === 'ember') {
          p.powerBoost = 9.5 * durMul;
          p.speedBoost = Math.max(p.speedBoost, 3.0 * durMul);
          spawnRing(r.x, r.y, '#ffe08a', 10, 48, 0.45);
        }
        spawnRing(r.x, r.y, r.kind.color, 6, 34, 0.4);
        spawnBurst(r.x, r.y, r.kind.color, 14, 130);
        spawnText(p.x, p.y - 36, r.kind.label, r.kind.color, 1.0, 13);
        sfx('rune');
        if (p.team === localTeam()) buzz(15);
        if (mpIsHost() && window.ArcaneMP) {
          window.ArcaneMP.sendEvent({ type: 'rune', id: r.kind.id, x: r.x, y: r.y, px: p.x, py: p.y, team: p.team });
        }
        runes.splice(i, 1);
        break;
      }
    }
  }
}

function updateStageEvent(dt) {
  if (stageEvent.active) {
    stageEvent.active.life -= dt;
    if (stageEvent.active.life <= 0) stageEvent.active = null;
    return;
  }
  stageEvent.timer -= dt;
  if (stageEvent.timer > 0) return;
  stageEvent.timer = rand(18, 23);
  const stId = curStage().id;
  if (stId === 'frost') {
    const x = 180 + rand(-38, 38), y = CY + rand(-36, 36);
    stageEvent.active = { type: 'frost', x, y, r: 56, life: 8.5, max: 8.5 };
    spawnRing(x, y, '#bfefff', 10, 62, 0.5);
    spawnText(180, CY - 42, '❄ ICY PATCH!', '#bfefff', 1.4, 17);
    sfx('rune');
  } else if (stId === 'volcano') {
    const x = 180 + rand(-48, 48), y = CY + rand(-48, 48);
    runes.push({
      x, y, life: 12, ph: 0,
      kind: { id: 'ember', icon: '🔥', color: '#ff6b2b', label: 'INFERNO SHOT!' },
    });
    spawnRing(x, y, '#ff6b2b', 8, 44, 0.45);
    spawnText(180, CY - 42, '🔥 EMBER SURGE!', '#ffaa5a', 1.4, 17);
    sfx('rune');
  } else if (stId === 'crypt') {
    stageEvent.active = { type: 'crypt', life: 7.5, max: 7.5 };
    spawnRing(180, CY, '#d49bff', 16, 130, 0.6);
    spawnText(180, CY - 42, '☽ ARCANE ECLIPSE! 2x MANA', '#e9a7ff', 1.5, 16);
    sfx('hex');
  } else {
    stageEvent.active = { type: 'emerald', life: 6.0, max: 6.0 };
    const x = 180 + rand(-46, 46), y = CY + rand(-44, 44);
    runes.push({ x, y, life: 11, ph: 0, kind: RUNE_TYPES[0] });
    spawnText(180, CY - 42, '🌿 TAILWIND GUST!', '#a6ff9e', 1.3, 16);
    sfx('rune');
  }
}

function updateAmbients(dt) {
  const amb = curStage().ambient;
  for (const a of ambients) {
    if (amb === 'ember') {
      a.y -= a.vy * 1.15 * dt;
      a.x += Math.sin(tGlobal * 2.5 + a.ph) * 14 * dt;
      if (a.y < P.y0) { a.y = P.y1; a.x = rand(P.x0, P.x1); }
    } else if (amb === 'wisp') {
      a.y -= a.vy * 0.45 * dt;
      a.x += Math.cos(tGlobal * 1.8 + a.ph) * 18 * dt;
      if (a.y < P.y0) { a.y = P.y1; a.x = rand(P.x0, P.x1); }
    } else {
      a.y += a.vy * (amb === 'snow' ? 1.1 : 0.55) * dt;
      a.x += Math.sin(tGlobal * 1.6 + a.ph) * 12 * dt;
      if (a.y > P.y1) { a.y = P.y0; a.x = rand(P.x0, P.x1); }
    }
  }
}

// Keep only the buildup to a possible goal and the best completed clip.
function clearHighlightHistory() {
  highlight.history = [];
  highlight.nextSampleAt = 0;
}

function captureHighlightFrame(x = ball.x, y = ball.y, tint = ball.tint) {
  return {
    time: tGlobal,
    ball: { x, y, z: ball.z, tint, trail: ball.trail.map((tr) => ({ ...tr })) },
    players: players.map(({ x, y, team, role, kind, seed, fx, fy, moving, kickAnim, dashTime, hitFlash, stun, unstoppable, stride, facing, saveAnim, signature }) => ({
      x, y, team, role, kind, seed, fx, fy, moving, kickAnim, dashTime, hitFlash, stun, unstoppable, stride, facing, saveAnim,
      signature: signature && { ...signature, release: undefined },
    })),
  };
}

function recordHighlightFrame() {
  if (tGlobal < highlight.nextSampleAt) return;
  highlight.nextSampleAt = Math.max(tGlobal - 1 / 60, highlight.nextSampleAt) + 1 / 30;
  const history = highlight.history;
  history.push(captureHighlightFrame());
  while (tGlobal - history[0].time > 2) history.shift();
}

function saveGoalHighlight(team, isGolden, isSuper, distance, gx, gy) {
  const history = highlight.history;
  clearHighlightHistory();
  if (history.length < 2 || tGlobal - history[history.length - 1].time > 0.25) return;
  const tier = isGolden ? 2 : isSuper ? 1 : 0;
  const lateLead = timeLeft <= 20 && scores[team] === scores[1 - team] + 1;
  const quality = (Number.isFinite(distance) ? distance : 0) + (lateLead ? 40 : 0);
  const previous = highlight.best;
  if (previous && (tier < previous.tier || (tier === previous.tier && quality <= previous.quality))) return;
  const finish = captureHighlightFrame(gx, gy, isSuper && !EXHIBITION_MOVES[teamFaction(team).kinds[0]] ? '#ff6a1a' : TEAMS[team].light);
  if (history[history.length - 1].time === finish.time) history.pop();
  history.push(finish);
  highlight.best = {
    frames: history, tier, quality, team, score: scores.join(' – '),
    label: isGolden ? 'Golden Goal' : isSuper ? 'Super Goal' : 'Goal',
  };
}

// ---------------------------------------------------------------- HUD
function updateHUD() {
  if (tutorial.active) {
    elClock.textContent = 'TRAIN';
  } else if (shootout) {
    elClock.textContent = 'PENS';
  } else if (overtime) {
    elClock.textContent = 'GOLDEN';
  } else {
    const sec = Math.max(0, Math.ceil(timeLeft));
    elClock.textContent = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
  }
  const homeCd = homeFaction().castCd;
  const awayCd = mpIsLive() ? awayFaction().castCd : diff().hexCd;
  const homeMana = mpIsGuest() ? (mp.lastSnapshot && typeof mp.lastSnapshot.hcd === 'number' ? mp.lastSnapshot.hcd : 0) : castCd;
  const awayMana = mpIsGuest() ? castCd : (mpIsHost() ? mp.guestCastCd : aiCastCd);
  barBlue.style.width = (100 * (1 - homeMana / homeCd)).toFixed(1) + '%';
  barPurple.style.width = (100 * (1 - awayMana / awayCd)).toFixed(1) + '%';
  if (charging) {
    const sweet = charge >= 0.72 && charge <= 0.90;
    const ringCol = sweet ? '#ff8a2b' : charge > OVERHIT ? '#ff3d4f' : '#fff7d0';
    kickRing.style.background = `conic-gradient(${ringCol} ${Math.round(charge * 360)}deg, rgba(255,255,255,0.16) 0deg)`;
    btnKick.classList.add('charging');
  } else if (btnKick.classList.contains('charging')) {
    kickRing.style.background = 'none';
    btnKick.classList.remove('charging');
  }
  const cooling = castCd > 0;
  btnCast.classList.toggle('cooling', cooling);
  btnCast.classList.toggle('ready', !cooling);
  castCdEl.textContent = cooling ? String(Math.ceil(castCd)) : '';

  // controller hints: the big button shows what it will do now
  const cp = players[controlled];
  const hasBall = state === 'playing' && isLocalSide(cp) && ball.owner === controlled;
  let label = 'TACKLE';
  if (state === 'playing' && hasBall) label = charging ? (charge < 0.16 ? 'PASS' : 'SHOOT') : 'KICK';
  const signature = exhibitionMove(cp);
  if (state === 'playing' && signature) {
    if (cp.signature?.kind === 'shot') {
      label = cp.signature.time < cp.signature.windup ? 'SHOOT' : 'RECOVER';
    } else if (cp.signature) {
      label = cp.dashCd > 0 ? `${cp.dashCd.toFixed(1)}s` : 'RECOVER';
    } else if (!hasBall && (ball.owner === null || cp.dashCd > 0)) {
      const receiving = ball.owner === null && ball.lastPassTeam === cp.team && dist(cp.x, cp.y, ball.x, ball.y) < 34;
      label = receiving ? 'VOLLEY' : cp.dashCd > 0 ? `${cp.dashCd.toFixed(1)}s` : (signature.defenseLabel ?? signature.defense.toUpperCase());
    }
  }
  if (state === 'shootout') label = shootout.team === 1 ? 'DIVE' : charging ? 'SHOOT' : 'KICK';
  const visibility = state === 'shootout' ? 'hidden' : ''; // penalties only use the stick and KICK
  if (btnCast.style.visibility !== visibility) for (const b of [btnCast, btnPass, btnSwitch]) b.style.visibility = visibility;
  if (kickLabel.textContent !== label) kickLabel.textContent = label;
  btnKick.classList.toggle('tackle', state === 'playing' && !hasBall);
  btnPass.classList.toggle('dim', !hasBall);
  joyGhostEl.classList.toggle('hidden', !controlsLive() || joyId !== null);

  // Active spell & stage-event status badges on HUD
  if (elBuffBar) {
    const buffs = [];
    if (shootout && state !== 'ended') {
      const rounds = Math.max(PENALTY_ROUNDS, shootout.taken[0].length, shootout.taken[1].length);
      shootout.taken.forEach((t, team) => buffs.push([`pens${team === shootout.team ? ' turn' : ''}`,
        `${teamFaction(team).short} ` + Array.from({ length: rounds }, (_, i) => `<i class="${t[i] === undefined ? '' : t[i] ? 'in' : 'out'}"></i>`).join('')]));
      if (shootout.phase === 'ready') buffs.push(['haste', shootout.team === 0 ? 'STICK AIMS · HOLD KICK' : 'STICK PICKS YOUR DIVE']);
    }
    if (state === 'playing' && finale.on) buffs.push(['inferno', '⏱ FINAL RUSH 2× MANA']);
    if (state === 'playing' || state === 'goal') {
      if (stageEvent.active) {
        if (stageEvent.active.type === 'crypt') buffs.push(['eclipse', '☽ ECLIPSE 2× MANA']);
        else if (stageEvent.active.type === 'frost') buffs.push(['frost', '❄ ICY PATCH']);
        else if (stageEvent.active.type === 'emerald') buffs.push(['haste', '🌿 TAILWIND']);
      }
      if (isLocalSide(cp)) {
        if (momentum.onFire[cp.team] > 0) buffs.push(['inferno', '🔥 ON FIRE']);
        if (cp.unstoppable > 0) buffs.push(['unstoppable', '⚔ UNSTOPPABLE']);
        if (cp.powerBoost > 0) buffs.push(['inferno', '🔥 INFERNO SHOT']);
        if (cp.speedBoost > 0) buffs.push(['haste', '⚡ HASTE']);
      }
    }
    const key = buffs.map((b) => b[1]).join('|');
    if (key !== lastBuffKey) {
      lastBuffKey = key;
      elBuffBar.classList.toggle('hidden', buffs.length === 0);
      elBuffBar.innerHTML = buffs.map(([cls, txt]) => `<span class="buffPill ${cls}">${txt}</span>`).join('');
    }
  }
}


// ---------------------------------------------------------------- input wiring
const keys = {};

window.addEventListener('keydown', (e) => {
  if (e.target?.closest?.('input, textarea, select, [contenteditable=true], #mpNameForm, #lbNameForm')) return;
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if (e.repeat) return;
  keys[k] = true;
  if (k === 'escape' || k === 'p') {
    if (controlsLive()) pauseMatch();
    else if (state === 'paused') resumeMatch();
    return;
  }
  if (!onlineControlsReady()) return;
  if (k === ' ') {
    if (mpIsGuest()) {
      const p = players[controlled];
      if (p && ball.owner === controlled) { charging = true; charge = 0; }
      else guestAction('kick', { charge: 0 });
    } else startKick();
  }
  if (k === 'e') {
    if (mpIsGuest()) {
      guestAction('power');
    } else tryCast();
  }
  if (k === 'q') {
    if (mpIsGuest()) {
      guestAction('switch');
    } else switchPlayer();
  }
  if (k === 'f') {
    if (mpIsGuest()) {
      guestAction('pass');
    } else tryPass();
  }
});
window.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  keys[k] = false;
  if (k === ' ') {
    if (mpIsGuest()) {
      if (charging) {
        const p = players[controlled];
        const aim = getAim(p || { x: ball.x, y: ball.y, team: 1 });
        guestAction('kick', { charge, ax: aim.ax, ay: aim.ay });
      }
      charging = false; charge = 0;
    } else endKick();
  }
});
window.addEventListener('blur', () => {
  for (const k in keys) keys[k] = false;
  if (mpIsLive()) {
    charging = false; charge = 0;
    kickAim.active = false; kickAim.id = null;
  } else endKick();
  endJoy({ pointerId: joyId });
});

// joystick (supports Fixed and Floating / Dynamic modes)
function updateJoy(cx, cy) {
  let dx = cx - joyBaseX, dy = cy - joyBaseY;
  const maxR = 46 * CTRL_SCALE[settings.ctrlSize];
  const d = Math.hypot(dx, dy);
  if (d > maxR) {
    if (settings.floatingJoy && d > maxR * 1.15) {
      joyBaseX = cx - (dx / d) * maxR;
      joyBaseY = cy - (dy / d) * maxR;
      joyBaseEl.style.left = joyBaseX + 'px';
      joyBaseEl.style.top = joyBaseY + 'px';
    }
    dx = dx / d * maxR; dy = dy / d * maxR;
  }
  joyKnobEl.style.transform = `translate(${dx}px, ${dy}px)`;
  joyX = dx / maxR; joyY = dy / maxR;
}
function endJoy(e) {
  if (joyId === null || (e && e.pointerId !== joyId)) return;
  joyId = null; joyX = 0; joyY = 0;
  joyBaseEl.classList.remove('active');
  joyKnobEl.style.transform = 'translate(0px, 0px)';
}
window.addEventListener('pointerdown', (e) => {
  if (!controlsLive()) return;
  if (e.target.closest && e.target.closest('button, .overlay, #hud')) return;
  // the stick works on its own side of the screen (left by default)
  const stickRight = settings.stickSide === 'right';
  if (stickRight ? e.clientX < window.innerWidth * 0.42 : e.clientX > window.innerWidth * 0.58) return;
  if (joyId !== null) return;
  joyId = e.pointerId;
  joyBaseX = e.clientX; joyBaseY = e.clientY;
  joyBaseEl.style.left = joyBaseX + 'px';
  joyBaseEl.style.top = joyBaseY + 'px';
  joyBaseEl.classList.add('active');
  updateJoy(e.clientX, e.clientY);
});
window.addEventListener('pointermove', (e) => {
  if (e.pointerId !== joyId) return;
  updateJoy(e.clientX, e.clientY);
});
window.addEventListener('pointerup', endJoy);
window.addEventListener('pointercancel', endJoy);

// buttons (with Brawl-Stars-style Drag-to-Aim on KICK)
btnKick.addEventListener('pointerdown', (e) => {
  e.preventDefault(); e.stopPropagation();
  if (!onlineControlsReady()) return;
  try { btnKick.setPointerCapture(e.pointerId); } catch (_) {}
  if (settings.dragAim !== false) {
    kickAim.active = false;
    kickAim.id = e.pointerId;
    kickAim.sx = e.clientX || 0;
    kickAim.sy = e.clientY || 0;
  }
  if (mpIsGuest()) {
    const p = players[controlled];
    if (p && ball.owner === controlled) {
      charging = true;
      charge = 0;
    } else guestAction('kick', { charge: 0 });
    return;
  }
  startKick();
});
btnKick.addEventListener('pointermove', (e) => {
  if (settings.dragAim === false || kickAim.id !== e.pointerId || !charging) return;
  let dx = (e.clientX || 0) - kickAim.sx;
  let dy = (e.clientY || 0) - kickAim.sy;
  if (isHorizontalMatch()) { const ox = dx; dx = dy; dy = -ox; }
  const m = Math.hypot(dx, dy);
  if (m > 12) {
    kickAim.active = true;
    kickAim.x = dx / m;
    kickAim.y = dy / m;
  }
});
btnKick.addEventListener('pointerup', (e) => {
  e.preventDefault(); e.stopPropagation();
  if (mpIsGuest()) {
    if (charging) {
      const p = players[controlled];
      const aim = getAim(p || { x: ball.x, y: ball.y, team: 1 });
      guestAction('kick', { charge, ax: aim.ax, ay: aim.ay });
    }
    charging = false; charge = 0;
    kickAim.active = false; kickAim.id = null;
    return;
  }
  endKick();
  kickAim.active = false; kickAim.id = null;
});
btnKick.addEventListener('pointercancel', (e) => {
  e.stopPropagation();
  if (mpIsGuest()) {
    charging = false; charge = 0;
    kickAim.active = false; kickAim.id = null;
    return;
  }
  endKick();
  kickAim.active = false; kickAim.id = null;
});
btnCast.addEventListener('pointerdown', (e) => {
  e.preventDefault(); e.stopPropagation();
  if (!onlineControlsReady()) return;
  if (mpIsGuest()) {
    guestAction('power');
    return;
  }
  tryCast();
});
btnSwitch.addEventListener('pointerdown', (e) => {
  e.preventDefault(); e.stopPropagation();
  if (!onlineControlsReady()) return;
  if (mpIsGuest()) {
    guestAction('switch');
    return;
  }
  switchPlayer();
});
btnPass.addEventListener('pointerdown', (e) => {
  e.preventDefault(); e.stopPropagation();
  if (!onlineControlsReady()) return;
  if (mpIsGuest()) {
    guestAction('pass');
    return;
  }
  tryPass();
});
btnKick.addEventListener('contextmenu', (e) => e.preventDefault());
btnCast.addEventListener('contextmenu', (e) => e.preventDefault());
btnSwitch.addEventListener('contextmenu', (e) => e.preventDefault());
btnPass.addEventListener('contextmenu', (e) => e.preventDefault());

document.getElementById('btnPause').addEventListener('pointerdown', (e) => {
  e.preventDefault(); e.stopPropagation();
  if (controlsLive()) pauseMatch();
});


