/* Football constants, factions, stages, difficulty, and AI styles. */
// ---------------------------------------------------------------- helpers
const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.lineTo(x + w - r, y);
  c.quadraticCurveTo(x + w, y, x + w, y + r);
  c.lineTo(x + w, y + h - r);
  c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  c.lineTo(x + r, y + h);
  c.quadraticCurveTo(x, y + h, x, y + h - r);
  c.lineTo(x, y + r);
  c.quadraticCurveTo(x, y, x + r, y);
  c.closePath();
}

// ---------------------------------------------------------------- world
const W = 360, H = 640;
const P = { x0: 14, y0: 34, x1: 346, y1: 606 };   // pitch bounds (goal lines at y0 / y1)
const CY = (P.y0 + P.y1) / 2;                       // halfway line
const GOAL_W = 104;
const GX0 = 180 - GOAL_W / 2, GX1 = 180 + GOAL_W / 2;
const NET_D = 14;
const BASE_SPEED = 134;
const R = 10;
const MATCH_TIME = 120;
const CAST_CD = 7;
const HEX_CD = 9;

// ---------------------------------------------------------------- factions & stages
const FACTIONS = {
  wizards: {
    id: 'wizards', name: 'WIZARDS', short: 'Wizards', icon: '✦',
    tagline: 'Freeze Shockwave', spellName: 'Arcane Nova',
    colorA: '#3b6cff', colorB: '#7fe3ff', light: '#7fd6ff',
    bg1: 'rgba(47,84,190,.58)', bg2: 'rgba(20,32,86,.28)', text: '#cfe2ff',
    pips: ['✦', '❄', '✹', '☄', '✧'],
    kinds: ['wizard', 'wizard', 'wizard', 'wizard', 'wizard'],
    speed: 1.0, shot: 1.0, castCd: 6.5, castRad: 88, castStun: 1.9, castBoost: 1.5, stunRes: 1.0,
    stats: { spd: 78, pwr: 80, mag: 95 },
    winLine: 'Arcane brilliance claims the Cup!',
  },
  necromancers: {
    id: 'necromancers', name: 'NECROMANCERS', short: 'Necromancers', icon: '☠',
    tagline: 'Pulls Ball & Curses', spellName: 'Soul Hex',
    colorA: '#8a3bd6', colorB: '#e9a7ff', light: '#e37bff',
    bg1: 'rgba(122,63,176,.58)', bg2: 'rgba(48,24,80,.28)', text: '#f0d5ff',
    pips: ['☠', '✦', '☽', '✹', '✧'],
    kinds: ['necro', 'necro', 'necro', 'necro', 'necro'],
    speed: 0.98, shot: 1.06, castCd: 7.2, castRad: 82, castStun: 2.2, castBoost: 1.3, stunRes: 1.0,
    stats: { spd: 74, pwr: 88, mag: 92 },
    winLine: 'Dark magic claims the Arcane Cup!',
  },
  elves: {
    id: 'elves', name: 'SYLVAN ELVES', short: 'Elves', icon: '➶',
    tagline: 'Wind Blink & Speed', spellName: 'Gale Step',
    colorA: '#22a06b', colorB: '#7affb8', light: '#7affb8',
    bg1: 'rgba(32,148,96,.58)', bg2: 'rgba(14,58,40,.28)', text: '#d2ffe6',
    pips: ['➶', '🍃', '✦', '⚡', '✧'],
    kinds: ['elf', 'elf', 'elf', 'elf', 'elf'],
    speed: 1.09, shot: 0.96, castCd: 5.8, castRad: 58, castStun: 1.1, castBoost: 2.8, stunRes: 0.95,
    stats: { spd: 96, pwr: 72, mag: 82 },
    winLine: 'Swift as the wind — the Elves triumph!',
  },
  barbarians: {
    id: 'barbarians', name: 'BARBARIANS', short: 'Barbarians', icon: '⚔',
    tagline: 'Knockback & Power', spellName: 'War Cry',
    colorA: '#d94b38', colorB: '#ffba6b', light: '#ffaa5a',
    bg1: 'rgba(186,62,42,.58)', bg2: 'rgba(78,24,18,.28)', text: '#ffe0cc',
    pips: ['⚔', '✹', '🛡', '⚡', '★'],
    kinds: ['barbarian', 'barbarian', 'barbarian', 'barbarian', 'barbarian'],
    speed: 0.96, shot: 1.13, castCd: 7.4, castRad: 76, castStun: 1.6, castBoost: 1.6, stunRes: 0.72,
    stats: { spd: 72, pwr: 98, mag: 70 },
    winLine: 'Brute force smashes the competition!',
  },
  avengers: {
    id: 'avengers', name: 'AVENGERS', short: 'Avengers', icon: '★',
    tagline: 'Lightning Surge & Shield', spellName: 'Assemble!',
    colorA: '#1f5cd1', colorB: '#ff4d4d', light: '#7ec8ff',
    bg1: 'rgba(34,86,196,.58)', bg2: 'rgba(138,24,36,.32)', text: '#e3f0ff',
    pips: ['★', '⚡', '🛡', '🕸', '✦'],
    kinds: ['hulk', 'cap', 'spidey', 'thor', 'cap'],
    speed: 1.05, shot: 1.08, castCd: 6.4, castRad: 86, castStun: 1.7, castBoost: 2.0, stunRes: 0.85,
    stats: { spd: 88, pwr: 92, mag: 86 },
    winLine: "Earth's Mightiest Heroes claim the Cup!",
  },
  hogwarts: {
    id: 'hogwarts', name: 'HOGWARTS', short: 'Hogwarts', icon: '⚡',
    tagline: 'Patronus Surge & Charm', spellName: 'Expecto!',
    colorA: '#a61c2e', colorB: '#f5c542', light: '#ffd966',
    bg1: 'rgba(156,28,46,.58)', bg2: 'rgba(92,58,18,.32)', text: '#fff0cc',
    pips: ['⚡', '✦', '🦉', '🪄', '★'],
    kinds: ['ron', 'hermione', 'harry', 'dumbledore', 'snape'],
    speed: 1.03, shot: 1.04, castCd: 6.0, castRad: 90, castStun: 1.85, castBoost: 1.9, stunRes: 0.92,
    stats: { spd: 86, pwr: 84, mag: 96 },
    winLine: 'Ten points to Gryffindor — Hogwarts wins the Cup!',
  },
};
const FACTION_LIST = ['wizards', 'necromancers', 'elves', 'barbarians', 'avengers', 'hogwarts'];

function factionPortrait(faction, alt = '') {
  return `<img class="factionPortrait" src="portraits/${faction.id}.png" alt="${alt}"
    style="--portrait-core:${faction.colorA};--portrait-glow:${faction.colorB}" draggable="false">`;
}

const STAGES = {
  emerald: {
    id: 'emerald', name: 'Emerald Pitch', perk: 'Balanced Grass',
    oceanA: '#29aae2', oceanB: '#157ab8', shore: '#eac87a', island: '#65b437',
    rim: '#5ca832', stands: '#b88346', wall: '#8f5d2a', stripeA: '#7dd13e', stripeB: '#6ec033',
    patch: 'rgba(135,198,64,0.28)', line: 'rgba(255,253,240,0.96)',
    ballDrag: 0.985, playerGlide: 1.0, manaMult: 1.0, shotMult: 1.0,
    ambient: 'petal', swatch: 'linear-gradient(135deg,#7dd13e,#3c8a28)',
  },
  frost: {
    id: 'frost', name: 'Frostbite Glade', perk: 'Fast Ice Glide',
    oceanA: '#2ca6e0', oceanB: '#166ca6', shore: '#e6f8ff', island: '#c2ecff',
    rim: '#a6def7', stands: '#7bb5d9', wall: '#558cb8', stripeA: '#8de0ff', stripeB: '#7ad1f4',
    patch: 'rgba(235,252,255,0.34)', line: 'rgba(255,255,255,0.96)',
    ballDrag: 0.992, playerGlide: 1.07, manaMult: 1.0, shotMult: 1.03,
    ambient: 'snow', swatch: 'linear-gradient(135deg,#8de0ff,#3a7ca5)',
  },
  crypt: {
    id: 'crypt', name: 'Obsidian Crypt', perk: '+20% Mana Regen',
    oceanA: '#2872a8', oceanB: '#173f6b', shore: '#73608f', island: '#4f3d73',
    rim: '#48356b', stands: '#5c4682', wall: '#3b2b59', stripeA: '#6c529e', stripeB: '#5e458c',
    patch: 'rgba(198,132,255,0.18)', line: 'rgba(245,230,255,0.92)',
    ballDrag: 0.985, playerGlide: 1.0, manaMult: 1.22, shotMult: 1.0,
    ambient: 'wisp', swatch: 'linear-gradient(135deg,#784cb5,#2d194f)',
  },
  volcano: {
    id: 'volcano', name: 'Ember Caldera', perk: '+12% Shot Power',
    oceanA: '#2489ba', oceanB: '#15547a', shore: '#9e623d', island: '#6b3b29',
    rim: '#693422', stands: '#87442a', wall: '#592616', stripeA: '#a85a3a', stripeB: '#964d30',
    patch: 'rgba(255,130,45,0.22)', line: 'rgba(255,242,208,0.94)',
    ballDrag: 0.986, playerGlide: 1.0, manaMult: 1.05, shotMult: 1.12,
    ambient: 'ember', swatch: 'linear-gradient(135deg,#e6642e,#5c1b0e)',
  },
};
const STAGE_LIST = ['emerald', 'frost', 'crypt', 'volcano'];

function stageIcon(stage, extraClass = '') {
  return `<img class="stageEmblem${extraClass ? ` ${extraClass}` : ''}" src="arenas/emblem-${stage.id}.webp" alt="" draggable="false">`;
}

const DIFF = {
  easy:   { aiSpeed: 0.84, aiSteal: 1.05, aiShoot: 0.86, gkSpeed: 68, hexCd: 12.0, hexRange: 26, hexRad: 46, passRate: 0.15, runeChase: 0,   pressDist: 44 },
  normal: { aiSpeed: 0.94, aiSteal: 0.70, aiShoot: 1.00, gkSpeed: 78, hexCd: 9.0,  hexRange: 34, hexRad: 52, passRate: 0.55, runeChase: 95,  pressDist: 62 },
  hard:   { aiSpeed: 1.01, aiSteal: 0.46, aiShoot: 1.06, gkSpeed: 86, hexCd: 7.5,  hexRange: 40, hexRad: 56, passRate: 0.95, runeChase: 165, pressDist: 82 },
};
// How each faction likes to play. Multipliers on the difficulty settings, except
// `line` (how far up the pitch the team holds, in units) and `tackle` (slides per second).
const AI_STYLE = {
  wizards:      { pass: 1.1,  press: 0.7, range: 1.18, longShot: 2.2, width: 1.0,  line: 0,   tackle: 0 },    // patient, curls from distance
  necromancers: { pass: 0.8,  press: 0.6, range: 1.0,  longShot: 1.0, width: 0.8,  line: -20, tackle: 0 },    // sits deep, then breaks
  elves:        { pass: 1.9,  press: 0.5, range: 0.88, longShot: 0.4, width: 1.35, line: 6,   tackle: 0 },    // quick passing, wide
  barbarians:   { pass: 0.45, press: 2.1, range: 1.1,  longShot: 1.6, width: 0.85, line: 18,  tackle: 0.6 },  // hunts the ball in pairs
  avengers:     { pass: 0.7,  press: 1.0, range: 0.92, longShot: 0.7, width: 1.1,  line: 6,   tackle: 0.2 }, // runs straight at goal
  hogwarts:     { pass: 1.35, press: 0.9, range: 1.05, longShot: 1.2, width: 1.15, line: -4,  tackle: 0 },    // balanced, reads passes
};
