/* Menus, setup, shop, quests, and leaderboard UI. */
// ---------------------------------------------------------------- menu, setup, settings, pause
const bgm = (Shared && Shared.createMusicPlayer)
  ? Shared.createMusicPlayer({ main: 'bgm.mp3?v=3', victory: 'victory.mp3?v=2', defeat: 'defeat.mp3?v=1' })
  : null;
const stadiumAudio = (Shared && Shared.createStadiumAudio)
  ? Shared.createStadiumAudio()
  : null;
const commentator = (Shared && Shared.createCommentator)
  ? Shared.createCommentator(ac)
  : null;
if (bgm) bgm.sync(settings.music, false);

function showOverlay(name, musicTrack) {
  if (name !== 'end') closeGoalHighlight();
  for (const k in overlays) overlays[k].classList.toggle('hidden', k !== name);
  if (bgm) {
    if (name === 'end') bgm.setTrack(musicTrack || 'victory', true);
    else bgm.setTrack('main', false);
    bgm.sync(settings.music, false);
  }
  if (stadiumAudio) stadiumAudio.sync(settings.music || settings.sound, false);
  trackScreen(name);
  if (window.AbrakAdsHost) AbrakAdsHost.onScreen(name);
  if (name === 'menu' || name === 'playMode' || name === 'quests') refreshRankProfile();
  if (name === 'menu' || name === 'setup' || name === 'playMode' || name === 'mpName' || name === 'mpSetup' || name === 'mpSearch' || name === 'mpRoom' || name === 'cup' || name === 'settings' || name === 'info' || name === 'how') {
    document.body.classList.remove('match-horizontal');
    setAppOrientation('landscape');
    resize();
  }
}
function hideOverlays() {
  closeGoalHighlight();
  if (typeof hideEnergyOverlay === 'function') hideEnergyOverlay();
  for (const k in overlays) overlays[k].classList.add('hidden');
  if (bgm) bgm.sync(settings.music, true);
  if (stadiumAudio) stadiumAudio.sync(settings.music || settings.sound, true);
}

function renderSetupUI() {
  const homeGrid = document.getElementById('homeTeamGrid');
  const awayGrid = document.getElementById('awayTeamGrid');
  const stageGrid = document.getElementById('stageGrid');
  const hf = homeFaction(), af = awayFaction();

  document.getElementById('vsHomeAvatar').innerHTML = factionPortrait(hf);
  document.getElementById('vsAwayAvatar').innerHTML = factionPortrait(af);
  document.getElementById('vsHomeName').textContent = hf.name;
  document.getElementById('vsAwayName').textContent = af.name;

  homeGrid.innerHTML = FACTION_LIST.map((id) => {
    const f = FACTIONS[id];
    const on = settings.homeTeam === id ? ' on' : '';
    return `<button type="button" class="selCard${on}" data-home="${id}">
      <div class="selTop">
        <div class="selBadge">${factionPortrait(f)}</div>
        <div><div class="selName">${f.short}</div><div class="selSub">${f.spellName}</div></div>
      </div>
      <div class="statMini">
        <span>SPD<i><b style="width:${f.stats.spd}%;background:${f.colorB}"></b></i></span>
        <span>PWR<i><b style="width:${f.stats.pwr}%;background:${f.colorB}"></b></i></span>
        <span>MAG<i><b style="width:${f.stats.mag}%;background:${f.colorB}"></b></i></span>
      </div>
    </button>`;
  }).join('');

  awayGrid.innerHTML = FACTION_LIST.map((id) => {
    const f = FACTIONS[id];
    const on = settings.awayTeam === id ? ' on' : '';
    return `<button type="button" class="oppChip${on}" data-away="${id}">
      <span class="icoDot">${factionPortrait(f)}</span>
      <span>${f.short}</span>
    </button>`;
  }).join('');

  stageGrid.innerHTML = STAGE_LIST.map((id) => {
    const st = STAGES[id];
    const on = settings.stage === id ? ' on' : '';
    const sportFolder = settings.sport === 'basketball' ? 'basketball' : 'football';
    return `<button type="button" class="selCard${on}" data-stage="${id}">
      <div class="stageThumbWrap">
        <img class="stageThumb" src="arenas/${sportFolder}/${id}.jpg" alt="${st.name}" draggable="false" onerror="this.style.display='none'">
      </div>
      <div class="selTop">
        <div class="stageSwatch" style="background:${st.swatch}">${stageIcon(st)}</div>
        <div><div class="selName">${st.name}</div><div class="selSub">${st.perk}</div></div>
      </div>
    </button>`;
  }).join('');

  document.getElementById('homeTeamPerk').textContent = `${hf.tagline} · ${hf.spellName}`;
  document.getElementById('awayTeamPerk').textContent = `${af.tagline} · ${af.spellName}`;
  document.getElementById('stagePerk').textContent = curStage().perk;
  const isBball = settings.sport === 'basketball';
  const bballPts = { 3: 11, 5: 15, 9: 21 };
  document.querySelectorAll('#sportToggle .sportBtn').forEach((btn) => {
    btn.classList.toggle('on', btn.dataset.sport === settings.sport);
  });
  const elGoalLabel = document.getElementById('goalTargetLabel');
  if (elGoalLabel) elGoalLabel.textContent = isBball ? 'POINTS TO WIN' : 'GOALS TO WIN';
  const v3 = document.getElementById('goalVal3');
  const v5 = document.getElementById('goalVal5');
  const v9 = document.getElementById('goalVal9');
  if (v3) v3.textContent = isBball ? '11' : '3';
  if (v5) v5.textContent = isBball ? '15' : '5';
  if (v9) v9.textContent = isBball ? '21' : '9';
  document.getElementById('goalTargetMeta').textContent = isBball
    ? `First to ${bballPts[settings.goalTarget] || 15} pts`
    : `First to ${settings.goalTarget} goals`;
  document.getElementById('btnStartMatch').textContent = isBball ? 'TIP OFF!' : 'KICK OFF!';
  document.querySelectorAll('#goalTargetGrid .goalChip').forEach((btn) => {
    btn.classList.toggle('on', Number(btn.dataset.goals) === settings.goalTarget);
  });
  const diffMeta = document.getElementById('difficultyMeta');
  if (diffMeta) diffMeta.textContent = DIFF_NAMES[settings.difficulty] || 'Normal';
  document.querySelectorAll('#difficultyGrid .goalChip').forEach((btn) => {
    btn.classList.toggle('on', btn.dataset.diff === settings.difficulty);
  });
  const tsMeta = document.getElementById('teamSizeMeta');
  if (tsMeta) tsMeta.textContent = `${settings.teamSize} per side`;
  document.querySelectorAll('[data-teamsize]').forEach((btn) => {
    const v = Number(btn.dataset.teamsize || btn.dataset.players || btn.dataset.team || btn.dataset.size || btn.dataset.teams);
    btn.classList.toggle('on', v === settings.teamSize);
  });
  renderSetupShowcases(hf, af);
  renderClubKitChoices();
  setSetupStep(setupStep);
}

const elSportToggle = document.getElementById('sportToggle');
if (elSportToggle) {
  elSportToggle.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-sport]');
    if (!btn) return;
    settings.sport = (HOOPS_ENABLED && btn.dataset.sport === 'basketball') ? 'basketball' : 'football';
    if (!settings.teamSizeSet) settings.teamSize = 3;
    saveSettings();
    renderSetupUI();
    applySettings();
    sfx('ui');
  });
}

document.getElementById('btnRandomSetup').addEventListener('click', () => {
  const sports = HOOPS_ENABLED ? ['football', 'basketball'] : ['football'];
  const sizes = [2, 3, 5];
  const goals = [3, 5, 9];
  const prevSport = settings.sport;
  const prevSize = settings.teamSize;
  const prevGoal = settings.goalTarget;
  let nextSport = sports[(Math.random() * sports.length) | 0];
  let nextSize = sizes[(Math.random() * sizes.length) | 0];
  let nextGoal = goals[(Math.random() * goals.length) | 0];
  if (nextSport === prevSport && nextSize === prevSize && nextGoal === prevGoal) {
    nextSize = sizes.filter((v) => v !== prevSize)[(Math.random() * 2) | 0];
  }
  settings.sport = nextSport;
  settings.teamSize = nextSize;
  settings.teamSizeSet = true;
  teamSizeProvided = true;
  settings.goalTarget = nextGoal;

  const h = FACTION_LIST[(Math.random() * FACTION_LIST.length) | 0];
  const others = FACTION_LIST.filter((id) => id !== h);
  const a = others[(Math.random() * others.length) | 0];
  const s = STAGE_LIST[(Math.random() * STAGE_LIST.length) | 0];
  settings.homeTeam = h;
  settings.awayTeam = a;
  settings.stage = s;
  saveSettings();
  applyMatchTheme();
  createPlayers();
  resetKickoff(0);
  renderSetupUI();
  applySettings();
  sfx('rune');
});

let setupStep = 0;

function setSetupStep(step) {
  setupStep = clamp(step, 0, 3);
  document.querySelectorAll('#setupStepTabs .stepTab').forEach((btn) => {
    btn.classList.toggle('on', Number(btn.dataset.step) === setupStep);
  });
  document.querySelectorAll('.setupStepPane').forEach((pane) => {
    pane.classList.toggle('hidden', Number(pane.dataset.step) !== setupStep);
  });
  const vsBanner = document.getElementById('vsBanner');
  if (vsBanner) vsBanner.classList.toggle('hidden', setupStep < 2);
  const counter = document.getElementById('stepCounter');
  if (counter) counter.textContent = `Step ${setupStep + 1} of 4`;
  const prevBtn = document.getElementById('btnStepPrev');
  const nextBtn = document.getElementById('btnStepNext');
  if (prevBtn) prevBtn.disabled = setupStep === 0;
  if (nextBtn) nextBtn.disabled = setupStep === 3;
  const startBtn = document.getElementById('btnStartMatch');
  if (startBtn) {
    const isBball = settings.sport === 'basketball';
    startBtn.textContent = setupStep < 3
      ? (isBball ? 'SKIP & TIP OFF' : 'SKIP & KICK OFF')
      : (isBball ? 'TIP OFF!' : 'KICK OFF!');
  }
}

function renderSetupShowcases(hf, af) {
  const st = curStage();
  const homeBox = document.getElementById('stepHomeShowcase');
  if (homeBox) {
    homeBox.innerHTML = `
      <img class="teamIntroImg" src="teams/${hf.id}.jpg" alt="${hf.short} team" draggable="false">
      <div class="showcaseTagFloat">YOUR TEAM · ${hf.spellName}</div>
    `;
  }
  const vsBox = document.getElementById('stepVsShowcase');
  if (vsBox) {
    vsBox.innerHTML = `
      <img class="vsPairImg" src="vs/${hf.id}_vs_${af.id}.jpg?v=4" alt="${hf.short} vs ${af.short}" draggable="false">
    `;
  }
  const stageBox = document.getElementById('stepStageShowcase');
  if (stageBox) {
    stageBox.style.setProperty('--stage-swatch', st.swatch);
    const sportFolder = settings.sport === 'basketball' ? 'basketball' : 'football';
    const sportLabel = settings.sport === 'basketball' ? '🏀 Arcane Hoops Court' : '⚽ Arcane Cup Pitch';
    stageBox.innerHTML = `
      <img class="stageShowcaseImg" src="arenas/${sportFolder}/${settings.stage}.jpg" alt="${st.name}" draggable="false" onerror="this.style.display='none'">
      <div class="stageShowcaseText">
        <div class="showcaseTag">${sportLabel}</div>
        <div class="showcaseTitle">${st.name}</div>
        <div class="showcaseDesc">${st.perk}</div>
      </div>
      ${stageIcon(st, 'stageShowcaseIcon')}
    `;
  }
}

const elSetupTabs = document.getElementById('setupStepTabs');
if (elSetupTabs) {
  elSetupTabs.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-step]');
    if (!btn) return;
    setSetupStep(Number(btn.dataset.step));
    sfx('ui');
  });
}
const elStepPrev = document.getElementById('btnStepPrev');
if (elStepPrev) elStepPrev.addEventListener('click', () => { setSetupStep(setupStep - 1); sfx('ui'); });
const elStepNext = document.getElementById('btnStepNext');
if (elStepNext) elStepNext.addEventListener('click', () => { setSetupStep(setupStep + 1); sfx('ui'); });

function openSetup() {
  setupStep = 0;
  renderSetupUI();
  setSetupStep(0);
  showOverlay('setup');
  sfx('ui');
}

document.getElementById('homeTeamGrid').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-home]');
  if (!btn) return;
  settings.homeTeam = btn.dataset.home;
  if (settings.awayTeam === settings.homeTeam) {
    const alt = FACTION_LIST.find((id) => id !== settings.homeTeam);
    if (alt) settings.awayTeam = alt;
  }
  saveSettings();
  trackEvent('team_select', { side: 'home', team: settings.homeTeam, awayTeam: settings.awayTeam }, 'selection', 'setup');
  applyMatchTheme();
  createPlayers();
  resetKickoff(0);
  renderSetupUI();
  sfx('ui');
});

document.getElementById('awayTeamGrid').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-away]');
  if (!btn) return;
  settings.awayTeam = btn.dataset.away;
  saveSettings();
  trackEvent('team_select', { side: 'away', team: settings.awayTeam, homeTeam: settings.homeTeam }, 'selection', 'setup');
  applyMatchTheme();
  createPlayers();
  resetKickoff(0);
  renderSetupUI();
  sfx('ui');
});

document.getElementById('stageGrid').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-stage]');
  if (!btn) return;
  settings.stage = btn.dataset.stage;
  saveSettings();
  trackEvent('stage_select', { stage: settings.stage, sport: settings.sport }, 'selection', 'setup');
  applyMatchTheme();
  renderSetupUI();
  sfx('ui');
});

document.getElementById('goalTargetGrid').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-goals]');
  if (!btn) return;
  settings.goalTarget = Number(btn.dataset.goals);
  saveSettings();
  trackEvent('goal_target_select', { goalTarget: settings.goalTarget, sport: settings.sport }, 'selection', 'setup');
  renderSetupUI();
  applySettings();
  sfx('ui');
});

const elDifficultyGrid = document.getElementById('difficultyGrid');
if (elDifficultyGrid) {
  elDifficultyGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-diff]');
    if (!btn || !['easy', 'normal', 'hard'].includes(btn.dataset.diff)) return;
    settings.difficulty = btn.dataset.diff;
    if (state !== 'menu' && state !== 'ended' && DIFF_RANK[settings.difficulty] < DIFF_RANK[aiRewardDifficulty]) {
      aiRewardDifficulty = settings.difficulty;
    }
    saveSettings();
    trackEvent('difficulty_select', { difficulty: settings.difficulty }, 'selection', 'setup');
    renderSetupUI();
    applySettings();
    sfx('ui');
  });
}

if (typeof document.addEventListener === 'function') document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-teamsize],[data-players],[data-team],[data-size],[data-teams]');
  if (!btn) return;
  const v = Number(btn.dataset.teamsize || btn.dataset.players || btn.dataset.team || btn.dataset.size || btn.dataset.teams);
  if (![2, 3, 5].includes(v)) return;
  settings.teamSize = v;
  settings.teamSizeSet = true;
  teamSizeProvided = true;
  for (const k of TEAM_SIZE_KEYS) settings[k] = v;
  saveSettings();
  applyMatchTheme();
  createPlayers();
  resetKickoff(0);
  renderSetupUI();
  applySettings();
  sfx('ui');
});

function applySettings() {
  const b = document.body;
  b.classList.toggle('stick-right', settings.stickSide === 'right');
  b.classList.remove('size-small', 'size-medium', 'size-large');
  b.classList.add('size-' + settings.ctrlSize);
  const teamSeg = document.getElementById('setHomeTeamSeg');
  if (teamSeg && teamSeg.children && !teamSeg.children.length) {
    teamSeg.innerHTML = Object.values(FACTIONS).map((f) => `<button type="button" data-val="${f.id}">${f.short}</button>`).join('');
  }
  const stageSeg = document.getElementById('setStageSeg');
  if (stageSeg && stageSeg.children && !stageSeg.children.length) {
    stageSeg.innerHTML = Object.values(STAGES).map((s) => `<button type="button" data-val="${s.id}">${s.name.split(' ')[0]}</button>`).join('');
  }
  document.querySelectorAll('.seg').forEach((seg) => {
    const key = seg.dataset.key;
    const isBool = (key === 'sound' || key === 'music' || key === 'vibrate' || key === 'crownBadge' || key === 'floatingJoy' || key === 'dragAim' || key === 'announcer');
    const val = isBool ? (settings[key] ? 'on' : 'off') : String(settings[key]);
    seg.querySelectorAll('button').forEach((btn) => btn.classList.toggle('on', btn.dataset.val === val));
  });
  const goldenUnlocked = hasGoldenBall();
  const crownUnlocked = hasChampionCrown();
  const bHint = document.getElementById('ballUnlockHint');
  const cHint = document.getElementById('crownUnlockHint');
  const bBtn = document.getElementById('btnGoldenBall');
  const cBtn = document.getElementById('btnCrownBadge');
  if (bHint) bHint.textContent = goldenUnlocked ? 'Unlocked!' : 'Win 1 Cup to unlock';
  if (cHint) cHint.textContent = crownUnlocked ? 'Unlocked!' : `Score 25 goals (${career.goals}/25)`;
  if (bBtn) bBtn.classList.toggle('locked', !goldenUnlocked);
  if (cBtn) cBtn.classList.toggle('locked', !crownUnlocked);
  const mg = document.getElementById('menuGemsVal');
  if (mg) mg.textContent = String(Number(settings.gems || 0));
  const sportTag = settings.sport === 'basketball' ? '🏀 Basketball' : '⚽ Football';
  const targetStr = settings.sport === 'basketball'
    ? `First to ${{ 3: 11, 5: 15, 9: 21 }[settings.goalTarget] || 15} pts`
    : `First to ${settings.goalTarget}`;
  elMenuHint.textContent = `${sportTag} · ${homeFaction().short} vs ${awayFaction().short} · ${curStage().name} · ${targetStr} · ${settings.minutes}m ${DIFF_NAMES[settings.difficulty]}`;
  if (typeof updateHubMetaUI === 'function') updateHubMetaUI();
}
function saveSettings() {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...settings, ...exhibitionSettings })); } catch (_) {}
}

let settingsReturn = 'menu';
function openSettings(from) {
  settingsReturn = from;
  applySettings();
  showOverlay('settings');
  sfx('ui');
}
function closeSettings() {
  saveSettings();
  showOverlay(settingsReturn === 'pause' ? 'pause' : 'menu');
  sfx('ui');
}
function openGameInfo() {
  const ver = document.getElementById('infoVersion');
  const appVer = (typeof window !== 'undefined' && window.ARCANE_APP_VERSION) || '1.0.20';
  if (ver) ver.textContent = `Version ${appVer}`;
  showOverlay('info');
  sfx('ui');
}
function closeGameInfo() {
  showOverlay('settings');
  sfx('ui');
}

let pausedFrom = 'playing';
function pauseMatch() {
  if (!controlsLive()) return;
  pausedFrom = state;
  if (!mpIsLive()) state = 'paused';
  charging = false; charge = 0;
  endJoy({ pointerId: joyId });
  input.x = 0; input.y = 0; input.mag = 0;
  elPauseScore.textContent = `${homeFaction().short} ${scores[0]} - ${scores[1]} ${awayFaction().short}`;
  showOverlay('pause');
  sfx('ui');
}
function resumeMatch() {
  if (state !== 'paused' && !mpIsLive()) return;
  hideOverlays();
  if (state === 'paused') state = pausedFrom;
  const horiz = settings.matchView === 'horizontal';
  document.body.classList.toggle('match-horizontal', horiz);
  setAppOrientation(horiz ? 'landscape' : 'portrait');
  resize();
  sfx('ui');
}
function goMenu() {
  leaveExhibition();
  if (mp.active || mp.savedSettings) leaveMpSession();
  tutorial.active = false;
  clearFtuePulse();
  if (elFtueBar) elFtueBar.classList.add('hidden');
  charging = false; charge = 0;
  scores = [0, 0];
  overtime = false;
  shootout = null;
  stopFinale();
  elClock.classList.remove('ot');
  elStagePill.classList.add('hidden');
  kickoffTimer = 0; kickoffStep = 0; kickoffGoTimer = 0;
  setKickoffCountdownUI(0);
  timeLeft = settings.minutes * 60;
  elScore.textContent = '0 - 0';
  hideOverlays();
  applyMatchTheme();
  createPlayers();
  resetKickoff(0);
  state = 'menu';
  applySettings();
  renderCareerCard();
  showOverlay('menu');
  updateHUD();
}

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}

function startNewCup(mode = cup.mode || 'football') {
  const requested = HOOPS_ENABLED ? mode : 'football';
  const m = ['football', 'hoops', 'dual'].includes(requested) ? requested : 'football';
  const opps = shuffle(FACTION_LIST.filter((id) => id !== settings.homeTeam)).slice(0, CUP_ROUNDS.length);
  const stgs = shuffle(STAGE_LIST).slice(0, 3);
  const sports = m === 'hoops'
    ? ['basketball', 'basketball', 'basketball']
    : m === 'dual'
      ? ['football', 'basketball', 'football']
      : ['football', 'football', 'football'];
  cup = { active: true, mode: m, round: 0, opponents: opps, stages: stgs, sports, results: [], status: 'active' };
  saveCup();
}

function renderCupUI() {
  const bracket = document.getElementById('cupBracket');
  const title = document.getElementById('cupTitle');
  const sub = document.getElementById('cupSub');
  const crest = document.getElementById('cupCrest');
  const btn = document.getElementById('btnCupPlay');
  if (!bracket) return;

  document.querySelectorAll('#cupModeTabs .cupModeBtn').forEach((b) => {
    b.classList.toggle('on', b.dataset.mode === cup.mode);
  });

  const hf = homeFaction();
  const modeTitle = cup.mode === 'hoops' ? 'HOOPS CUP' : cup.mode === 'dual' ? 'DUAL ARCANE CUP' : 'ARCANE CUP';
  if (cup.status === 'won') {
    crest.innerHTML = '🏆';
    title.textContent = `${modeTitle} CHAMPION!`;
    sub.textContent = `${hf.name} conquered all 3 knockout rounds!`;
    btn.textContent = 'NEW TOURNAMENT';
  } else if (cup.status === 'lost') {
    crest.innerHTML = factionPortrait(hf);
    title.textContent = 'ELIMINATED';
    sub.textContent = `Knocked out in the ${CUP_ROUNDS[cup.round]?.title || 'Cup'}.`;
    btn.textContent = 'RETRY TOURNAMENT';
  } else {
    const rSport = cup.sports[cup.round] === 'basketball' ? '🏀' : '⚽';
    crest.innerHTML = '🏆';
    title.textContent = modeTitle;
    sub.textContent = `${hf.name} · Round ${cup.round + 1} of 3 (${rSport} ${CUP_ROUNDS[cup.round].title})`;
    btn.textContent = `PLAY ${rSport} ${CUP_ROUNDS[cup.round].title.toUpperCase()}`;
  }

  bracket.innerHTML = CUP_ROUNDS.map((r, i) => {
    const opp = FACTIONS[cup.opponents[i]];
    const st = STAGES[cup.stages[i]];
    const spIcon = cup.sports[i] === 'basketball' ? '🏀' : '⚽';
    const res = cup.results[i];
    const cls = res ? (res.won ? 'won' : 'lost') : (cup.status === 'active' && i === cup.round ? 'current' : '');
    const statusTxt = res ? (res.won ? `WON ${res.score}` : `LOST ${res.score}`) : (cup.status === 'active' && i === cup.round ? 'NEXT' : 'LOCKED');
    return `<div class="cupRound ${cls}">
      <span class="cupTag">${spIcon} ${r.tag}</span>
      <div class="cupInfo">
        <div class="cupAvatar">${factionPortrait(opp)}</div>
        <div class="cupNames">
          <div class="cupOpp">vs ${opp.short}</div>
          <div class="cupStage">${stageIcon(st)} ${st.name}</div>
        </div>
      </div>
      <span class="cupStatus">${statusTxt}</span>
    </div>`;
  }).join('');
}

function openCup(forceNew = false) {
  loadCup();
  keepFootballCup();
  if (forceNew || !cup.active || cup.status === 'idle') startNewCup(cup.mode);
  renderCupUI();
  showOverlay('cup');
  sfx('ui');
}

function playCupRound() {
  if (!requireMatchEnergy()) return;
  if (cup.status !== 'active') {
    startNewCup(cup.mode);
    renderCupUI();
  }
  keepFootballCup();
  const roundSport = HOOPS_ENABLED ? (cup.sports[cup.round] || 'football') : 'football';
  settings.awayTeam = cup.opponents[cup.round];
  settings.stage = cup.stages[cup.round];
  settings.sport = roundSport;
  saveSettings();
  saveCup();
  if (HOOPS_ENABLED && roundSport === 'basketball' && typeof window !== 'undefined' && window.location) {
    window.location.href = 'basketball.html?cup=1';
    return;
  }
  startMatch();
}

document.querySelectorAll('.seg').forEach((seg) => {
  seg.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-val]');
    if (!btn) return;
    const key = seg.dataset.key, val = btn.dataset.val;
    if (key === 'ballSkin' && val === 'golden' && !hasGoldenBall()) {
      trackEvent('locked_feature_click', { feature: 'golden_ball' }, 'monetization', 'settings');
      return;
    }
    if (key === 'crownBadge' && val === 'on' && (!CROWN_BADGE_ENABLED || !hasChampionCrown())) {
      trackEvent('locked_feature_click', { feature: 'champion_crown' }, 'monetization', 'settings');
      return;
    }
    if (key === 'sound' || key === 'music' || key === 'vibrate' || key === 'crownBadge' || key === 'floatingJoy' || key === 'dragAim' || key === 'announcer') settings[key] = val === 'on';
    else if (key === 'minutes') settings.minutes = Number(val);
    else settings[key] = val;
    if (key === 'language') settings.languageChosen = true;
    saveSettings();
    trackEvent('setting_change', { key, value: settings[key] }, 'settings', 'settings');
    applySettings();
    if (key === 'homeTeam' || key === 'stage') {
      applyMatchTheme();
      if (state === 'menu') renderCareerCard();
    }
    if (key === 'music') {
      if (bgm) bgm.sync(settings.music);
      if (stadiumAudio) stadiumAudio.sync(settings.music || settings.sound);
      if (settings.music && settings.sound) sfx('ui');
    }
    else if (key === 'sound') { if (settings.sound) sfx('ui'); }
    else if (key === 'vibrate') { if (settings.vibrate) buzz(30); sfx('ui'); }
    else sfx('ui');
    if (key === 'language' && window.AbrakAdsHost && typeof AbrakAdsHost.setLanguage === 'function') {
      AbrakAdsHost.setLanguage(settings.language);
    }
  });
});

function launchSelectedSport(fromModeSelect) {
  if (!HOOPS_ENABLED) settings.sport = 'football';
  if (HOOPS_ENABLED && settings.sport === 'basketball' && typeof window !== 'undefined' && window.location) {
    const hoopsFtue = fromModeSelect && !settings.hoopsFtueDone;
    if (!hoopsFtue && !requireMatchEnergy()) return;
    saveSettings();
    const ftueParam = hoopsFtue ? '&ftue=1' : '';
    window.location.href = 'basketball.html?autostart=1' + ftueParam;
    return;
  }
  if (fromModeSelect && !settings.ftueDone) {
    startTutorial();
    return;
  }
  if (!requireMatchEnergy()) return;
  startMatch();
}

const careerCardEl = document.getElementById('careerCard');
if (careerCardEl) {
  careerCardEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-ctab]');
    if (!btn) return;
    careerTab = btn.dataset.ctab;
    trackEvent('career_tab_switch', { tab: careerTab }, 'navigation', 'menu');
    renderCareerCard();
    sfx('ui');
  });
}
const cupModeTabsEl = document.getElementById('cupModeTabs');
if (cupModeTabsEl) {
  cupModeTabsEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-mode]');
    if (!btn) return;
    if (!HOOPS_ENABLED && btn.dataset.mode !== 'football') return;
    startNewCup(btn.dataset.mode);
    trackEvent('cup_mode_select', { mode: btn.dataset.mode }, 'selection', 'cup');
    renderCupUI();
    sfx('ui');
  });
}

const btnCupEl = document.getElementById('btnCup');
if (btnCupEl) btnCupEl.addEventListener('click', () => openCup(cup.status !== 'active'));
const btnCupPlayEl = document.getElementById('btnCupPlay');
if (btnCupPlayEl) btnCupPlayEl.addEventListener('click', playCupRound);
const btnCupBackEl = document.getElementById('btnCupBack');
if (btnCupBackEl) btnCupBackEl.addEventListener('click', () => { renderCareerCard(); showOverlay('menu'); sfx('ui'); });

document.getElementById('btnPlay').addEventListener('click', () => {
  cup.active = false;
  showOverlay('playMode');
  sfx('ui');
});

// ---------------- Online Multiplayer UI & Realtime Sync (Phase 1 & Phase 2) ----------------
function ensureGuestControlledValid() {
  const n = teamN();
  const minIdx = n + 1; // skip team 1 GK
  const maxIdx = 2 * n - 1;
  if (ball.owner !== null && players[ball.owner] && players[ball.owner].team === 1 && ball.owner >= minIdx) {
    mp.guestControlled = ball.owner;
    return;
  }
  if (mp.guestControlled < minIdx || mp.guestControlled > maxIdx) {
    mp.guestControlled = minIdx;
  }
}

// ---- Lag compensation for the guest's kicks. The guest aims at what is on their
// screen, which is a few hundred ms old by the time the kick arrives. The host
// therefore replays the start of the flight against the positions the guest was
// seeing; otherwise the keeper gets extra time and saves balls that went in.
const MAX_REWIND_MS = 450;

function recordPast() {
  const now = mpNow();
  mp.past.push({ t: now, spots: players.map((p) => ({ x: p.x, y: p.y, free: p.stun <= 0 && p.kickLock <= 0, guard: guardOf(p) })) });
  while (mp.past.length && now - mp.past[0].t > MAX_REWIND_MS + 100) mp.past.shift();
}

// One step of a loose ball, with the same rules as updateBall. Returns what it met.
function flyBall(b, dt, spots, kickerIdx) {
  b.lock = Math.max(0, b.lock - dt);
  const px = b.x, py = b.y;
  moveLoose(b, dt);
  for (let i = 0; i < spots.length; i++) {
    const a = spots[i].guard;
    if (!a || players[b.lastTouchIdx]?.team === players[i].team) continue;
    const ev = guardBlock(b, px, py, spots[i], a, i);
    if (ev) return ev;
  }
  dragLoose(b, dt);
  return resolveLoose(b, px, py, spots, b.air < 0.4 ? kickerIdx : -1);
}

function replayGuestKick(p, act) {
  const now = mpNow();
  if (typeof act.vt !== 'number' || !mp.past.length) return;
  const seen = clamp(act.vt, now - MAX_REWIND_MS, now);
  const fromX = ball.x, fromY = ball.y;
  // Start where the guest saw the ball leave, if that is believable.
  if (Number.isFinite(act.bx) && Number.isFinite(act.by) && dist(act.bx, act.by, ball.x, ball.y) < 40) {
    ball.x = clamp(act.bx, P.x0 + 4, P.x1 - 4);
    ball.y = clamp(act.by, P.y0 + 3, P.y1 - 3);
    ball.releasePoint = { x: ball.x, y: ball.y };
  }
  let end = null;
  for (let t = seen; t < now && !end;) {
    const step = Math.min(1000 / 60, now - t);
    t += step;
    const then = mp.past.find((h) => h.t >= t) || mp.past[mp.past.length - 1];
    end = flyBall(ball, step / 1000, then.spots, p.idx);
    if (end?.hit) { // a post, save or block: the ball plays on
      const guard = players[end.by]?.signature;
      if (guard && guard.kind === end.hit) guard.connected = true;
      ballFx(end.hit, end.by, end.x, end.y);
      end = null;
    }
    // Shields are resolved by the live simulation; don't jump through one.
    if (zones.some((z) => z.kind === 'shield' && z.team !== p.team && dist(ball.x, ball.y, z.x, z.y) < z.r + 12)) break;
  }
  p.kickLock = Math.max(0.05, p.kickLock - (now - seen) / 1000);
  // Glide there on the host's screen instead of popping ahead.
  ball.leadX = fromX - ball.x; ball.leadY = fromY - ball.y;
  if (!end) return;
  if (end.goal !== undefined) { mp.remoteActionQueue.length = 0; scoreGoal(end.goal); }
  else giveBall(players[end.caught], 0.4);
}

// The guest winds up on their own screen and sends the kick as the ball leaves, so the
// wait costs nothing on top of the connection. `windup` only shows the pose here.
function hostGuestKick(p, act) {
  const now = mpNow();
  const readAim = () => {
    const ax = Number(act.ax), ay = Number(act.ay), m = Math.hypot(ax, ay);
    return Number.isFinite(m) && m >= 0.2 ? { ax: ax / m, ay: ay / m } : getAim(p);
  };
  if (act.def) {
    if (p.dashCd < 0.2) p.dashCd = 0; // the guest's clock may run slightly ahead
    if (ball.owner === p.idx || p.signature || p.dashCd > 0) return;
    startExhibitionDefense(p, Number(act.ax) || 0, Number(act.ay) || 0);
    // It has been up on the guest's screen since they pressed.
    if (p.signature && typeof act.vt === 'number') p.signature.time = clamp((now - act.vt) / 1000, 0, p.signature.windup * 0.95);
    return;
  }
  if (act.vol && ball.owner === null && ball.lastPassTeam === 1 && dist(p.x, p.y, ball.x, ball.y) < 80) giveBall(p, 0.2);
  if (ball.owner !== p.idx) {
    if (!act.sh && p.dashCd <= 0) { p.dashTime = 0.24; p.dashCd = 1.1; }
    return;
  }
  const chargeAmt = Number.isFinite(Number(act.charge)) ? clamp(Number(act.charge), 0, 1) : 0.62;
  if (chargeAmt < 0.16 && hostGuestPass(p, act)) return;
  const aim = readAim();
  if (p.signature?.kind === 'shot') p.signature.time = p.signature.windup;
  launchShot(p, chargeAmt, aim.ax, aim.ay, !!act.vol);
  if (window.ArcaneMP) window.ArcaneMP.sendEvent({ type: 'kick', superShot: ball.superShot > 0, own: 1 });
  replayGuestKick(p, act);
}

function hostGuestPass(p, act) {
  const aim = Number.isFinite(act.mag) ? act : mp.remoteInput;
  const target = players[act.to];
  const chosen = target && target.team === p.team && target !== p && target.stun <= 0 &&
    (target.role !== 'gk' || aim.mag > 0.25);
  const mate = chosen ? target : findPassTarget(p, aim.mag > 0.25, aim) || findPassTarget(p, false);
  if (!mate) return false;
  p.signature = null;
  passTo(p, mate, false, aim);
  if (mate.role !== 'gk') mp.guestControlled = mate.idx;
  if (window.ArcaneMP) window.ArcaneMP.sendEvent({ type: 'pass', own: 1 });
  replayGuestKick(p, act);
  return true;
}

function drainGuestActions() {
  ensureGuestControlledValid();
  while (mp.remoteActionQueue.length) {
    const act = mp.remoteActionQueue.shift();
    const p = players[mp.guestControlled];
    if (act.player !== undefined && act.player !== mp.guestControlled) continue;
    if (!p || p.stun > 0) continue;
    if (act.action === 'switch') {
      const n = teamN();
      const next = mp.guestControlled + 1;
      mp.guestControlled = next >= 2 * n ? n + 1 : next;
    } else if (act.action === 'power') {
      if (mp.guestCastCd <= 0) {
        const fac = awayFaction();
        mp.guestCastCd = fac.castCd;
        executeFactionCast(p, fac, false);
        if (window.ArcaneMP) window.ArcaneMP.sendEvent({ type: 'power', team: 1 });
      }
    } else if (act.action === 'pass') {
      if (ball.owner === p.idx) hostGuestPass(p, act);
      else p.dashTime = 0.22;
    } else if (act.action === 'windup') {
      const ax = Number(act.ax), ay = Number(act.ay);
      if (ball.owner === p.idx && !p.signature && exhibitionMove(p) && Number.isFinite(ax) && Number.isFinite(ay)) {
        windupExhibitionShot(p, { ax, ay }, null);
      }
    } else if (act.action === 'kick') hostGuestKick(p, act);
    if (state !== 'playing') return; // the replayed shot went in
  }
}

// Movement is replaceable; button presses are replayed until the host sees
// their sequence number. Never apply a stale press after a goal or a rematch.
const MP_INPUT_STALE_MS = 450;
const MP_ACTION_TTL_MS = 650;
function receiveGuestInput(pkt) {
  if (mp.friendSync && pkt.r !== mp.round) return;
  const q = Number.isSafeInteger(pkt.q) ? pkt.q : 0;
  if (q && q <= mp.inputAckSeq) return;
  mp.waitingForGuest = false;
  mp.remoteInput.x = clamp(Number(pkt.x) || 0, -1, 1);
  mp.remoteInput.y = clamp(Number(pkt.y) || 0, -1, 1);
  mp.remoteInput.mag = clamp(Number(pkt.mag) || 0, 0, 1);
  mp.inputAckAt = mpNow();
  if (q) mp.inputAckSeq = q;
  if (!Array.isArray(pkt.actions)) {
    if (state === 'playing' && pkt.action && mp.remoteActionQueue.length < 24) mp.remoteActionQueue.push(pkt);
    return;
  }
  for (const act of pkt.actions.slice(0, 24)) {
    if (!Number.isSafeInteger(act?.id) || act.id <= mp.actionAck || act.id > q) continue;
    mp.actionAck = act.id;
    if (state !== 'playing' || act.goal !== scores[0] + scores[1] ||
        (Number.isFinite(act.vt) && mp.inputAckAt - act.vt > 1000)) continue;
    if (mp.remoteActionQueue.length < 24) mp.remoteActionQueue.push(act);
  }
}

function runeKindById(id) {
  if (id === 'ember') return { id: 'ember', icon: '🔥', color: '#ff6b2b', label: 'INFERNO SHOT!' };
  return RUNE_TYPES.find((kind) => kind.id === id) || RUNE_TYPES[0];
}

// Shot and defense poses travel as [kind, time, x, y]; both sides know the timings.
const SIGNATURE_KINDS = ['shot', 'ward', 'hook', 'intercept', 'brace'];
function packSignature(a) {
  return a ? [SIGNATURE_KINDS.indexOf(a.kind), Math.round(a.time * 1000) / 1000, Math.round(a.ax * 100) / 100, Math.round(a.ay * 100) / 100] : 0;
}
function unpackSignature(p, row) {
  const kind = Array.isArray(row) ? SIGNATURE_KINDS[row[0]] : null, move = EXHIBITION_MOVES[p.kind];
  if (!kind || !move) return null;
  const base = { kind, time: Number(row[1]) || 0, ax: Number(row[2]) || 0, ay: Number(row[3]) || 0 };
  return kind === 'shot'
    ? { ...base, windup: move.shotWindup, active: 0.08, recovery: 0.14, release: null }
    : { ...base, windup: move.windup, active: move.active, recovery: move.recovery, reach: move.reach + (p.role === 'def' ? 4 : 0) };
}

function sendHostSnapshot() {
  if (!window.ArcaneMP) return;
  // Skip building snapshots that would only be dropped by the rate cap.
  if (window.ArcaneMP.stateReady && !window.ArcaneMP.stateReady()) return;
  mp.snapSeq = (mp.snapSeq || 0) + 1;
  const now = mpNow();
  const ev = stageEvent.active;
  const snap = {
    n: mp.snapSeq,
    r: mp.round,
    w: mp.waitingForGuest ? 1 : 0,
    ts: Math.round(now),
    ia: mp.inputAckSeq,
    aa: mp.actionAck,
    ih: Math.round(now - mp.inputAckAt),
    of: momentum.onFire.map((v) => Math.round(v * 10) / 10),
    ot: overtime ? 1 : 0,
    s: [scores[0], scores[1]],
    t: Math.round(timeLeft * 10) / 10,
    st: state,
    gc: mp.guestControlled,
    gcd: Math.round(mp.guestCastCd * 10) / 10,
    hcd: Math.round(castCd * 10) / 10,
    b: [
      Math.round(ball.x * 10) / 10,
      Math.round(ball.y * 10) / 10,
      Math.round(ball.vx),
      Math.round(ball.vy),
      ball.owner === null ? -1 : ball.owner,
      ball.superShot ? 1 : 0,
      ball.lastPassTeam,
      Math.round(ball.z * 100) / 100,
    ],
    p: players.map((pl) => [
      Math.round(pl.x * 10) / 10,
      Math.round(pl.y * 10) / 10,
      Math.round(pl.fx * 100) / 100,
      Math.round(pl.fy * 100) / 100,
      pl.stun > 0 ? 1 : 0,
      Math.round((pl.powerBoost || 0) * 10) / 10,
      Math.round((pl.speedBoost || 0) * 10) / 10,
      (pl.dashTime > 0 ? 1 : 0) | (pl.unstoppable > 0 ? 2 : 0),
      Math.round((pl.kickAnim || 0) * 100) / 100,
      packSignature(pl.signature),
      Math.round((pl.saveAnim || 0) * 100) / 100,
    ]),
    ru: runes.map((r) => [
      Math.round(r.x * 10) / 10,
      Math.round(r.y * 10) / 10,
      Math.round(r.life * 10) / 10,
      Math.round((r.ph || 0) * 100) / 100,
      r.kind.id,
    ]),
    zn: zones.map((z) => [
      z.kind,
      Math.round(z.x * 10) / 10,
      Math.round(z.y * 10) / 10,
      Math.round((z.r || 0) * 10) / 10,
      z.team,
      Math.round((z.life || 0) * 10) / 10,
      z.max || z.life || 1,
      z.color || '',
      z.accent || '',
    ]),
    su: summons.map((s) => [
      s.kind,
      Math.round(s.x * 10) / 10,
      Math.round(s.y * 10) / 10,
      s.team,
      Math.round((s.r || 0) * 10) / 10,
      Math.round((s.life || 0) * 10) / 10,
      s.max || s.life || 1,
      s.color || '',
      Math.round(s.vx || 0),
      Math.round(s.vy || 0),
    ]),
    se: ev ? [ev.type, Math.round(ev.life * 10) / 10, ev.max || ev.life, ev.x || 0, ev.y || 0, ev.r || 0] : null,
  };
  if (state === 'ended') snap.end = mp.endPayload;
  if (state === 'goal') snap.goal = mp.goalPayload;
  window.ArcaneMP.sendState(snap);
}

// ---- Guest netcode. The host is ~150 ms away each way, so the guest:
//  1. runs its own player (and its own kicks) immediately, then corrects them
//     against the host's answer for the same moment in time;
//  2. shows everyone else slightly in the past, between two received snapshots.
function mpNow() { return typeof performance !== 'undefined' ? performance.now() : lastT; }

function resetGuestSync(newRoom = false) {
  const old = mp.sync;
  mp.sync = {
    buf: [], applied: null, renderT: null, lastNow: null, clockOff: null, jitter: 0,
    inputs: [], actions: [],           // sent input samples and unacknowledged button presses
    heardAt: -Infinity,
    // The host keeps the last acknowledged number across rematches.
    seq: newRoom || !old ? 0 : old.seq, sentAt: 0, sentX: 0, sentY: 0,
    self: -1, x: 0, y: 0, trail: [],  // predicted player and where it has been
    pick: null,                       // predicted player switch: { idx, q, until }
    shot: null,                       // predicted ball: { x, y, vx, vy, q, until }
    fxAt: {},                         // ball effects our own prediction already played
    ballMode: '', ballOx: 0, ballOy: 0, ballTau: 0.12,
    predicts: false,
  };
}
resetGuestSync();

function sendGuestInput(extra = null) {
  const net = mp.sync;
  if (!window.ArcaneMP) return 0;
  const now = mpNow();
  const latest = mp.lastSnapshot;
  const supportsActions = typeof latest?.aa === 'number';
  net.actions = net.actions.filter(({ id, at, goal }) =>
    id > (latest?.aa ?? 0) && now - at <= MP_ACTION_TTL_MS && goal === scores[0] + scores[1]);
  const changed = Math.hypot(input.x - net.sentX, input.y - net.sentY) > 0.02;
  if (!extra && !changed && now - net.sentAt < (net.actions.length ? 50 : 100)) return 0;
  const q = net.seq + 1;
  const movement = { x: input.x, y: input.y, mag: input.mag };
  if (extra && supportsActions) {
    if (net.actions.length >= 24) return 0;
    net.seq = q;
    net.actions.push({ vt: net.renderT ?? undefined, ...extra, ...movement,
      id: q, at: now, goal: scores[0] + scores[1], player: controlled });
  }
  const pkt = { ...movement, q, r: mp.round, ...extra };
  if (supportsActions) pkt.actions = net.actions;
  if (window.ArcaneMP.sendInput(pkt, !!extra) === false) return extra && supportsActions ? q : 0;
  net.seq = q;
  net.sentAt = now; net.sentX = input.x; net.sentY = input.y;
  net.inputs.push({ q, at: now });
  if (net.inputs.length > 90) net.inputs.shift();
  return q;
}

// Our own ball in flight, followed with the host's rules until the host answers.
function predictFlight(p, q) {
  const { x, y, vx, vy, curve, superShot, lastPassTeam, lastTouchIdx, lock, lift, air, z } = ball;
  mp.sync.predicts = true;
  mp.sync.shot = { x, y, vx, vy, curve, superShot, lastPassTeam, lastTouchIdx, lock, lift, air, z,
    noTouch: -1, noTouchT: 0, q, until: mpNow() + 1200, by: p.idx, end: null };
}

function fireGuestKick(p, chargeAmt, aim, volley) {
  launchShot(p, chargeAmt, aim.ax, aim.ay, volley);
  const q = sendGuestInput({ action: 'kick', sh: 1, vol: volley ? 1 : 0, charge: chargeAmt, ax: aim.ax, ay: aim.ay,
    vt: mp.sync.renderT ?? undefined, bx: ball.x, by: ball.y });
  if (q) predictFlight(p, q);
}

// Send a button press and show its result now instead of after a round trip.
function guestAction(action, extra = {}) {
  if (state !== 'playing' || !onlineControlsReady()) return;
  const net = mp.sync, p = players[controlled];
  if (!p || p.stun > 0) return;
  if (p.signature && action !== 'switch') return; // committed to a shot or a defense
  const vt = net.renderT ?? undefined, until = mpNow() + 1200;
  const hasBall = ball.owner === p.idx;
  if (action === 'switch') {
    const q = sendGuestInput({ action });
    if (!q || (ball.owner !== null && players[ball.owner].team === 1 && players[ball.owner].role !== 'gk')) return;
    const n = teamN();
    net.pick = { idx: controlled + 1 >= 2 * n ? n + 1 : controlled + 1, q, until };
    controlled = net.pick.idx;
  } else if (hasBall && (action === 'pass' || action === 'kick')) {
    const mate = action === 'pass' || extra.charge < 0.16
      ? findPassTarget(p, input.mag > 0.25) || findPassTarget(p, false) : null;
    if (mate) {
      const q = sendGuestInput({ action, vt, bx: ball.x, by: ball.y, to: mate.idx, ...extra });
      if (!q) return;
      passTo(p, mate, false);
      if (mate.role !== 'gk') {
        net.pick = { idx: mate.idx, q, until };
        controlled = mate.idx;
      }
      predictFlight(p, q);
    } else if (action === 'kick') {
      const aim = Number.isFinite(extra.ax) ? { ax: extra.ax, ay: extra.ay } : getAim(p);
      const volley = p.receiveT > 0;
      if (volley || !exhibitionMove(p)) { fireGuestKick(p, extra.charge, aim, volley); return; }
      if (sendGuestInput({ action: 'windup', ...aim })) windupExhibitionShot(p, aim, () => fireGuestKick(p, extra.charge, aim, false));
    }
  } else if (action === 'kick') {
    if (ball.owner === null && ball.lastPassTeam === 1 && dist(p.x, p.y, ball.x, ball.y) < 34) {
      ball.owner = p.idx;
      fireGuestKick(p, 0.62, getAim(p), true);
      return;
    }
    if (p.dashCd > 0) return;
    if (ball.owner === null && exhibitionMove(p)) {
      const ax = input.mag > 0.2 ? input.x : ball.x - p.x, ay = input.mag > 0.2 ? input.y : ball.y - p.y;
      if (sendGuestInput({ action, def: 1, vt, ax, ay })) startExhibitionDefense(p, ax, ay);
      return;
    }
    if (!sendGuestInput({ action, charge: 0 })) return;
    p.dashTime = 0.24;
    p.dashCd = 1.1;
    sfx('dash'); buzz(10);
  } else if (sendGuestInput({ action, vt }) && action === 'pass') p.dashTime = 0.22;
}

function receiveSnapshot(snap) {
  if (!snap) return;
  const net = mp.sync;
  if (typeof snap.n === 'number') {
    if (mp.lastSnapSeq && snap.n <= mp.lastSnapSeq) return;
    mp.lastSnapSeq = snap.n;
  }
  const now = mpNow();
  net.heardAt = now;
  const at = typeof snap.ts === 'number' ? snap.ts : now;
  // The fastest delivery seen gives the clock difference; the rest is jitter.
  const offset = now - at;
  if (net.clockOff === null || offset < net.clockOff) net.clockOff = offset;
  const late = offset - net.clockOff;
  net.clockOff += late * 0.01;
  net.jitter += (late - net.jitter) * (late > net.jitter ? 0.3 : 0.02);
  net.buf.push({ at, snap });
  if (net.buf.length > 60) net.buf.shift();
  mp.lastSnapshot = snap;
  reconcileGuest(snap);
}

// Compare the host's position with where we predicted we were after the same input.
function reconcileGuest(snap) {
  const net = mp.sync, p = players[net.self], row = snap.p?.[net.self];
  if (!p || !row || row[4] || snap.gc !== net.self || snap.st !== 'playing') return;
  let was = null;
  if (typeof snap.ia === 'number') {
    const sent = net.inputs.find((i) => i.q === snap.ia);
    if (!sent) return;
    const t = sent.at + snap.ih, trail = net.trail;
    const i = trail.findIndex((h) => h.t >= t);
    if (i < 1) return;
    const a = trail[i - 1], b = trail[i], f = (t - a.t) / (b.t - a.t || 1);
    was = { x: lerp(a.x, b.x, f), y: lerp(a.y, b.y, f) };
  } else was = { x: lerp(row[0], net.x, 0.8), y: lerp(row[1], net.y, 0.8) }; // host on an older version
  const ex = row[0] - was.x, ey = row[1] - was.y;
  net.x += ex; net.y += ey;
  for (const h of net.trail) { h.x += ex; h.y += ey; }
  // Keep the sprite where it is and let the correction fade in.
  if (Math.hypot(ex, ey) < 90) { p.netOx -= ex; p.netOy -= ey; }
}

function applySnapshotState(snap) {
  // A goal event can overtake the buffered snapshots; never step back before it.
  const total = Array.isArray(snap.s) ? snap.s[0] + snap.s[1] : 0;
  if (Array.isArray(snap.s) && snap.s.every((s, i) => s >= scores[i])) {
    if (snap.st === 'ended' && snap.end) { handleMpEvent(snap.end); return; }
    if (snap.st === 'goal' && snap.goal) handleMpEvent(snap.goal);
    if (Array.isArray(snap.s) && (scores[0] !== snap.s[0] || scores[1] !== snap.s[1])) {
      const teamIdx = snap.s[1] > scores[1] ? 1 : 0;
      scores[0] = snap.s[0];
      scores[1] = snap.s[1];
      elScore.textContent = `${scores[0]} - ${scores[1]}`;
      if (snap.st === 'goal' && state === 'playing') { // the goal event was lost
        highlight.lastRemoteGoal = total;
        mp.sync.shot = null;
        celebrateGoal(teamIdx, clamp(snap.b?.[0] ?? 180, GX0 + 12, GX1 - 12), teamIdx === 0 ? P.y0 : P.y1, false, !!snap.ot);
      } else if (snap.st === 'playing' && state !== 'goal') {
        // The entire celebration was missed. Rebase at the new kickoff.
        startGuestKickoff();
      }
    }
    if (typeof snap.t === 'number') timeLeft = snap.t;
    if (snap.st === 'ended') { endMatch(); return; }
    if (snap.st === 'playing' && state === 'goal') startGuestKickoff();
    if (snap.st === 'goal' || snap.st === 'playing') state = snap.st;
  }
  if (snap.ot && !overtime) {
    overtime = true;
    elClock.classList.add('ot');
    showStagePill(2.8);
    spawnText(180, CY - 40, 'GOLDEN GOAL!', '#ffe08a', 1.8, 22);
    sfx('ot'); buzz([30, 30, 60]);
    announce('overtime');
  }
  if (typeof snap.gcd === 'number') castCd = snap.gcd;
  if (Array.isArray(snap.of)) momentum.onFire = [...snap.of];
  if (Array.isArray(snap.p)) {
    for (let i = 0; i < Math.min(players.length, snap.p.length); i++) {
      const row = snap.p[i], pl = players[i];
      if (row[4] && pl.stun <= 0) pl.hitFlash = 0.24;
      pl.stun = row[4] ? 0.2 : 0;
      pl.saveAnim = Math.max(pl.saveAnim || 0, Number(row[10]) || 0);
      pl.powerBoost = Number(row[5]) || 0;
      pl.speedBoost = Number(row[6]) || 0;
      pl.unstoppable = row[7] & 2 ? 0.2 : 0;
      if (i !== mp.sync.self) {
        pl.dashTime = row[7] & 1 ? 0.1 : 0;
        pl.kickAnim = Math.max(pl.kickAnim || 0, Number(row[8]) || 0);
        pl.signature = unpackSignature(pl, row[9]);
      }
    }
  }
  if (Array.isArray(snap.ru)) {
    runes = snap.ru.map((r) => ({
      x: r[0], y: r[1], life: r[2], ph: r[3] || 0, kind: runeKindById(r[4]),
    }));
  }
  if (snap.se) {
    stageEvent.active = { type: snap.se[0], life: snap.se[1], max: snap.se[2], x: snap.se[3], y: snap.se[4], r: snap.se[5] };
  } else if (snap.se === null) {
    stageEvent.active = null;
  }
  if (Array.isArray(snap.zn)) {
    zones = snap.zn.map((z) => ({
      kind: z[0], x: z[1], y: z[2], r: z[3], team: z[4], life: z[5], max: z[6], color: z[7], accent: z[8],
    }));
  }
  if (Array.isArray(snap.su)) {
    summons = snap.su.map((s) => ({
      kind: s[0], x: s[1], y: s[2], team: s[3], r: s[4], life: s[5], max: s[6], color: s[7], vx: s[8], vy: s[9], hitIds: {},
    }));
  }
}

function startGuestKickoff() {
  const net = mp.sync;
  net.self = -1; net.shot = null; net.pick = null; net.ballMode = '';
  for (const p of players) {
    p.netMode = ''; p.signature = null; p.saveAnim = 0; p.receiveT = 0; p.dashTime = 0; p.dashCd = 0; p.kickAnim = 0; p.awayT = 0;
    p.fx = 0; p.fy = TEAMS[p.team].dir; p.facing = -p.fy;
  }
  ball.trail.length = 0;
  charging = false; charge = 0;
  goalTimer = 0; goalCam.zoom = 1;
  spawnText(180, CY - 26, 'KICK OFF!', '#ffe9a8', 1.1, 17);
}

function updateGuest() {
  const net = mp.sync, now = mpNow();
  const ms = net.lastNow === null ? 16 : clamp(now - net.lastNow, 0, 250);
  const dt = Math.min(ms / 1000, 0.033);
  net.lastNow = now;
  if (!net.buf.length) return;

  // Playback clock: just far enough behind the host to ride out the jitter.
  const target = now - net.clockOff - clamp(36 + net.jitter * 1.5, 45, 170);
  if (net.renderT === null || Math.abs(target - net.renderT) > 300) net.renderT = target;
  else {
    net.renderT += ms;
    net.renderT += clamp(target - net.renderT, -ms * 0.1, ms * 0.1);
  }
  while (net.buf.length > 1 && net.buf[1].at <= net.renderT) net.buf.shift();
  const cur = net.buf[0], next = net.buf[1];
  if (net.applied !== cur) {
    net.applied = cur;
    applySnapshotState(cur.snap);
    if (state === 'ended') return;
  } else {
    for (const s of summons) { s.x += (s.vx || 0) * dt; s.y += (s.vy || 0) * dt; }
  }
  const a = cur.snap, b = next?.snap;
  const gap = next ? Math.max(1, next.at - cur.at) : 0;
  const f = next ? clamp((net.renderT - cur.at) / gap, 0, 1) : 0;
  // If the next snapshot is late, coast briefly instead of freezing.
  const coast = !next && a.st === 'playing' ? clamp((net.renderT - cur.at) / 1000, 0, 0.09) : 0;
  const between = (from, to, vx, vy) => {
    if (!to) return { x: from[0] + vx * coast, y: from[1] + vy * coast, vx, vy };
    const dx = to[0] - from[0], dy = to[1] - from[1];
    // Kickoff teleports: cut, never slide across the pitch.
    if (Math.hypot(dx, dy) > 30 + gap * 0.9) return { x: from[0], y: from[1], vx: 0, vy: 0, cut: true };
    return { x: from[0] + dx * f, y: from[1] + dy * f, vx: dx / gap * 1000, vy: dy / gap * 1000 };
  };

  const latest = mp.lastSnapshot;
  const unanswered = (guess) => guess && now < guess.until && !(latest.ia >= guess.q);
  if (!unanswered(net.pick)) net.pick = null;
  if (net.pick) controlled = net.pick.idx;
  else if (typeof latest.gc === 'number') controlled = latest.gc;
  mp.guestControlled = controlled;

  if (Array.isArray(a.p)) {
    const me = players[controlled];
    const canPredict = state === 'playing' && a.st === 'playing' && !latest.w && now - net.heardAt <= MP_INPUT_STALE_MS &&
      me?.team === 1 && me.stun <= 0 && !latest.p?.[controlled]?.[4];
    if (!canPredict || net.self !== controlled) net.self = -1;
    for (let i = 0; i < Math.min(players.length, a.p.length); i++) {
      const pl = players[i], row = a.p[i];
      const fade = Math.exp(-dt / 0.12);
      pl.kickAnim = Math.max(0, (pl.kickAnim || 0) - dt);
      pl.hitFlash = Math.max(0, (pl.hitFlash || 0) - dt);
      pl.saveAnim = Math.max(0, (pl.saveAnim || 0) - dt);
      pl.receiveT = Math.max(0, pl.receiveT - dt);
      pl.dashCd = Math.max(0, pl.dashCd - dt);
      const spot = between(row, b?.p?.[i], pl.vx, pl.vy);
      if (!pl.netMode) { pl.x = spot.x; pl.y = spot.y; pl.netOx = pl.netOy = 0; }
      if (canPredict && i === controlled) {
        if (net.self !== i) {
          net.self = i; net.x = pl.x; net.y = pl.y; net.trail = [];
          pl.netOx = pl.netOy = 0;
        }
        pl.netMode = 'self';
        pl.dashTime = Math.max(0, pl.dashTime - dt);
        pl.netOx *= fade; pl.netOy *= fade;
        pl.x = net.x; pl.y = net.y;
        if (!updateExhibitionAction(pl, dt)) {
          const sp = guestRunSpeed(pl, chillMultiplier(pl));
          const still = input.mag <= 0.05 && pl.dashTime > 0;
          pl.vx = (still ? pl.fx : input.x) * sp;
          pl.vy = (still ? pl.fy : input.y) * sp;
          movePlayer(pl, dt);
        }
        net.x = pl.x; net.y = pl.y;
        net.trail.push({ t: now, x: net.x, y: net.y });
        while (net.trail.length > 2 && now - net.trail[0].t > 1500) net.trail.shift();
        pl.x += pl.netOx; pl.y += pl.netOy;
        continue;
      }
      if (pl.netMode === 'self') { pl.netOx = pl.x - spot.x; pl.netOy = pl.y - spot.y; }
      pl.netMode = 'net';
      if (spot.cut) pl.netOx = pl.netOy = 0;
      pl.netOx *= fade; pl.netOy *= fade;
      pl.x = spot.x + pl.netOx; pl.y = spot.y + pl.netOy;
      pl.vx = spot.vx; pl.vy = spot.vy;
      pl.fx = row[2]; pl.fy = row[3];
      pl.moving = Math.min(BASE_SPEED * 2.5, Math.hypot(pl.vx, pl.vy));
      updateRunPose(pl, dt);
    }
  }
  if (Array.isArray(a.b)) updateGuestBall(a, b, between, dt, now);
}

function updateGuestBall(a, b, between, dt, now) {
  const net = mp.sync;
  let mode, x, y;
  // Our own shot flies at once, until playback reaches the host's version of it.
  if (net.shot && (now > net.shot.until || a.ia >= net.shot.q)) net.shot = null;
  if (net.shot) {
    const s = net.shot;
    mode = 'shot';
    // Same rules as the host, against the players as drawn here, so a save
    // looks like a save and only a real goal reaches the net.
    if (!s.end) {
      const spots = players.map((p) => ({ x: p.x, y: p.y, free: p.stun <= 0, guard: guardOf(p) }));
      s.end = flyBall(s, dt, spots, s.by);
      if (s.end?.hit) { ballFx(s.end.hit, s.end.by, s.end.x, s.end.y); s.end = null; }
      if (s.end) s.vx = s.vy = 0;
    } else if (s.end.caught !== undefined) {
      const c = players[s.end.caught];
      s.x = lerp(s.x, c.x + c.fx * 12, 0.4); s.y = lerp(s.y, c.y + c.fy * 12, 0.4);
    }
    x = s.x; y = s.y;
    ball.vx = s.vx; ball.vy = s.vy; ball.z = s.z;
    ball.superShot = s.superShot; ball.lastPassTeam = s.lastPassTeam;
    ball.owner = null;
  } else {
    const owner = a.b[4] < 0 ? null : a.b[4];
    if (owner !== null && owner !== ball.owner && players[owner]) {
      ball.tint = TEAMS[players[owner].team].light;
      if (Math.hypot(ball.vx, ball.vy) > 75) players[owner].receiveT = 0.34; // first-time shot window
    }
    ball.owner = owner;
    ball.vx = a.b[2]; ball.vy = a.b[3];
    ball.superShot = a.b[5] ? 1 : 0;
    ball.lastPassTeam = a.b[6] ?? -1;
    ball.z = Number(a.b[7]) || 0;
    if (owner !== null && owner === net.self) {
      const p = players[owner];
      mode = 'self';
      x = clamp(p.x + p.fx * 12, P.x0 + 4, P.x1 - 4);
      y = clamp(p.y + p.fy * 12, P.y0 + 3, P.y1 - 3);
    } else {
      const spot = between(a.b, b?.b, ball.vx, ball.vy);
      mode = owner === null ? 'loose' : 'held';
      x = spot.x; y = spot.y;
      if (spot.cut) { net.ballOx = net.ballOy = 0; }
    }
  }
  if (mode !== net.ballMode) {
    const first = !net.ballMode;
    // The target already includes this frame's travel, so a loose ball needs it too.
    const carry = mode === 'loose' ? dt : 0;
    net.ballOx = first ? 0 : ball.x + ball.vx * carry - x;
    net.ballOy = first ? 0 : ball.y + ball.vy * carry - y;
    // Our shot is ahead of the host's: ease back slowly so it never reverses.
    net.ballTau = mode === 'self' ? 0.06 : mode === 'loose' && net.ballMode === 'shot' ? 0.3 : 0.1;
    net.ballMode = mode;
  }
  const fade = Math.exp(-dt / net.ballTau);
  net.ballOx *= fade; net.ballOy *= fade;
  ball.x = x + net.ballOx;
  ball.y = clamp(y + net.ballOy, P.y0 - 12, P.y1 + 12);
  superSparks(dt);
  if (ball.owner !== null || Math.hypot(ball.vx, ball.vy) > 45) addTrail(ball.x, ball.y);
  else ball.trail.length = 0;
}

function handleMpEvent(ev) {
  if (!ev || !ev.type) return;
  if (mp.friendSync && ev.r !== undefined && ev.r !== mp.round) return;
  if (ev.own && mp.sync.predicts) return; // already heard when the button was pressed
  if (ev.type === 'kick') { sfx('kick'); }
  else if (ev.type === 'hit') {
    if (!Number.isFinite(ev.x) || !Number.isFinite(ev.y) || mpNow() - (mp.sync.fxAt[fxGroup(ev.k)] ?? -1e9) < 900) return;
    ballFx(ev.k, players[ev.by] ? ev.by : -1, ev.x, ev.y);
  }
  else if (ev.type === 'pass') { sfx('pass'); }
  else if (ev.type === 'power') { sfx('cast'); }
  else if (ev.type === 'rune') {
    const kind = runeKindById(ev.id);
    spawnRing(ev.x, ev.y, kind.color, 6, 34, 0.4);
    spawnBurst(ev.x, ev.y, kind.color, 14, 130);
    spawnText((ev.px || ev.x), (ev.py || ev.y) - 36, kind.label, kind.color, 1.0, 13);
    sfx('rune');
    if (ev.team === localTeam()) buzz(15);
  }
  else if (ev.type === 'goal') {
    if (ev.teamIdx !== 0 && ev.teamIdx !== 1) return;
    if (Array.isArray(ev.scores) && ev.scores.some((s, i) => s < scores[i])) return;
    if (Array.isArray(ev.scores)) { scores[0] = ev.scores[0]; scores[1] = ev.scores[1]; }
    const total = scores[0] + scores[1];
    if (state !== 'playing' || total <= highlight.lastRemoteGoal) return;
    highlight.lastRemoteGoal = total;
    saveGoalHighlight(ev.teamIdx, ev.overtime, ev.wasSuper, ev.shotDistance, ev.gx, ev.gy);
    mp.sync.shot = null;
    celebrateGoal(ev.teamIdx, ev.gx ?? 180, ev.gy ?? (ev.teamIdx === 0 ? P.y0 : P.y1), !!ev.wasSuper, !!ev.overtime);
  } else if (ev.type === 'end') {
    if (state === 'ended') return; // the host repeats this message
    // Don't confirm a score based solely on the result packet. Compare it to
    // live goals/snapshots received before full time.
    const liveScore = mp.lastSnapshot?.s;
    const sameScore = (pair) => Array.isArray(ev.scores) && ev.scores.length === 2 && pair?.length === 2
      && ev.scores[0] === pair[0] && ev.scores[1] === pair[1];
    const corroborated = sameScore(scores)
      || (sameScore(liveScore) && liveScore.every((s, i) => s >= scores[i]));
    const finish = mp.rankedId && corroborated && (
      (ev.finish === 'target' && Math.max(...ev.scores) === 3)
      || (ev.finish === 'clock' && (mp.lastSnapshot?.t ?? timeLeft) <= 1)
      || (ev.finish === 'golden' && (mp.lastSnapshot?.ot || overtime))
    ) ? ev.finish : null;
    applyMatchEndEvent(ev);
    endMatch(finish);
  }
}

const btnModeSingleEl = document.getElementById('btnModeSingle');
if (btnModeSingleEl) btnModeSingleEl.addEventListener('click', () => { cup.active = false; openSetup(); });
const btnModeMultiEl = document.getElementById('btnModeMulti');
if (btnModeMultiEl) btnModeMultiEl.addEventListener('click', () => { cup.active = false; openMpSetup(); });
const btnPlayModeCloseEl = document.getElementById('btnPlayModeClose');
if (btnPlayModeCloseEl) btnPlayModeCloseEl.addEventListener('click', () => { showOverlay('menu'); sfx('ui'); });

const btnQuickPlayEl = document.getElementById('btnQuickPlay');
if (btnQuickPlayEl) btnQuickPlayEl.addEventListener('click', () => {
  cup.active = false;
  trackEvent('quick_play_click', { sport: settings.sport, homeTeam: settings.homeTeam, awayTeam: settings.awayTeam, stage: settings.stage }, 'gameplay', 'menu');
  launchSelectedSport(false);
});
document.getElementById('btnStartMatch').addEventListener('click', () => { cup.active = false; launchSelectedSport(true); });
document.getElementById('btnSetupBack').addEventListener('click', () => { applySettings(); renderCareerCard(); showOverlay('menu'); sfx('ui'); });
document.getElementById('btnSettings').addEventListener('click', () => openSettings('menu'));
const btnTopSettingsEl = document.getElementById('btnTopSettings');
if (btnTopSettingsEl) btnTopSettingsEl.addEventListener('click', () => openSettings('menu'));
const btnMatchSettingsEl = document.getElementById('btnMatchSettings');
if (btnMatchSettingsEl) btnMatchSettingsEl.addEventListener('click', () => {
  if (controlsLive()) { pauseMatch(); openSettings('pause'); }
});
document.getElementById('btnHow').addEventListener('click', () => { showOverlay('how'); sfx('ui'); });
const btnHowTutEl = document.getElementById('btnHowTutorial');
if (btnHowTutEl) btnHowTutEl.addEventListener('click', () => { sfx('ui'); startTutorial(); });
if (btnFtueSkip) btnFtueSkip.addEventListener('click', skipTutorial);
document.getElementById('btnHowBack').addEventListener('click', () => { showOverlay('menu'); sfx('ui'); });
const btnSettingsInfoEl = document.getElementById('btnSettingsInfo');
if (btnSettingsInfoEl) btnSettingsInfoEl.addEventListener('click', openGameInfo);
const btnSettingsBackEl = document.getElementById('btnSettingsBack');
if (btnSettingsBackEl) btnSettingsBackEl.addEventListener('click', closeSettings);
const btnInfoBackEl = document.getElementById('btnInfoBack');
if (btnInfoBackEl) btnInfoBackEl.addEventListener('click', closeGameInfo);

// Kingdom-Style Fantasy Shop Flow
let shopToastTimer = null;
let shopReturn = 'menu';
function showShopToast(msg) {
  const el = document.getElementById('shopToast');
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(shopToastTimer);
  shopToastTimer = setTimeout(() => el.classList.add('hidden'), 2200);
}

function renderShopUI() {
  const shopKits = typeof document.querySelector === 'function' ? document.querySelector('[data-shopitem="clubKits"]') : null;
  if (shopKits) shopKits.classList.toggle('hidden', !CLUB_KITS_ENABLED);
  const shopCrown = typeof document.querySelector === 'function' ? document.querySelector('[data-shopitem="crownBadge"]') : null;
  if (shopCrown) shopCrown.classList.toggle('hidden', !CROWN_BADGE_ENABLED);
  const gems = Number(settings.gems || 0);
  const sg = document.getElementById('shopGemsVal');
  if (sg) sg.textContent = String(gems);
  const mg = document.getElementById('menuGemsVal');
  if (mg) mg.textContent = String(gems);

  const btnBundle = document.getElementById('btnBuyBundle');
  if (btnBundle) {
    const ownedAll = hasGoldenBall() && hasEclipseBall() && settings.bundleBought;
    btnBundle.textContent = ownedAll ? '✓ CLAIMED' : (playPrices[PLAY_BUNDLE_ID] || PLAY_DEFAULT_PRICES[PLAY_BUNDLE_ID]);
    btnBundle.classList.toggle('owned', ownedAll);
  }
  document.querySelectorAll('.gemPackCard[data-gempack]').forEach((card) => {
    const pid = `gems_${card.dataset.gempack}`;
    const price = playPrices[pid] || PLAY_DEFAULT_PRICES[pid];
    const el = card.querySelector('.gpPrice');
    if (el && price) el.textContent = price;
  });

  const btnBall = document.getElementById('btnBuyGoldenBall');
  const badgeBall = document.getElementById('shopBadgeBall');
  if (btnBall) {
    const owned = hasGoldenBall();
    const equipped = owned && settings.ballSkin === 'golden';
    btnBall.classList.toggle('owned', owned && !equipped);
    btnBall.classList.toggle('equipped', equipped);
    btnBall.innerHTML = equipped ? '✓ EQUIPPED' : (owned ? 'EQUIP' : '<span class="gemIco">💎</span> 400');
    if (badgeBall) badgeBall.textContent = equipped ? 'ON' : (owned ? 'OWNED' : 'NEW');
  }

  const btnEclipse = document.getElementById('btnBuyEclipseBall');
  const badgeEclipse = document.getElementById('shopBadgeEclipse');
  if (btnEclipse) {
    const owned = hasEclipseBall();
    const equipped = owned && settings.ballSkin === 'eclipse';
    btnEclipse.classList.toggle('owned', owned && !equipped);
    btnEclipse.classList.toggle('equipped', equipped);
    btnEclipse.innerHTML = equipped ? '✓ EQUIPPED' : (owned ? 'EQUIP' : '<span class="gemIco">💎</span> 650');
    if (badgeEclipse) badgeEclipse.textContent = equipped ? 'ON' : (owned ? 'OWNED' : 'EPIC');
  }

  const btnCrown = document.getElementById('btnBuyCrownBadge');
  const badgeCrown = document.getElementById('shopBadgeCrown');
  if (btnCrown) {
    const owned = hasChampionCrown();
    const equipped = owned && !!settings.crownBadge;
    btnCrown.classList.toggle('owned', owned && !equipped);
    btnCrown.classList.toggle('equipped', equipped);
    btnCrown.innerHTML = equipped ? '✓ EQUIPPED' : (owned ? 'EQUIP' : '<span class="gemIco">💎</span> 750');
    if (badgeCrown) badgeCrown.textContent = equipped ? 'ON' : (owned ? 'OWNED' : 'VIP');
  }
  const btnKits = document.getElementById('btnBuyClubKits');
  if (btnKits) {
    const active = selectedClubKit();
    const owned = hasClubKits();
    btnKits.classList.toggle('owned', owned);
    if (owned) btnKits.textContent = active === 'none' ? 'CHOOSE KIT' : CLUB_KITS.get(active).name;
    else btnKits.innerHTML = `<span class="gemIco">💎</span> ${CLUB_KIT_PRICE}`;
    btnKits.setAttribute('aria-label', owned ? `Choose club kit. Current: ${CLUB_KITS.get(active).name}` : `Unlock all seven club kits for ${CLUB_KIT_PRICE} gems`);
    const badge = document.getElementById('shopBadgeKits');
    if (badge) badge.textContent = owned ? 'OWNED' : '7 KITS';
    document.getElementById('shopClubKitArt')?.classList.toggle('owned', owned);
  }
  document.querySelectorAll('.energyPackCard[data-energypack]').forEach((card) => {
    const amount = Number(card.dataset.energypack);
    const pack = (Shared && Shared.ENERGY_PACKS || []).find((p) => p.amount === amount);
    if (!pack) return;
    const price = card.querySelector('.epPrice');
    if (price) price.innerHTML = `<span class="gemIco">💎</span> ${pack.gems}`;
    card.disabled = gems < pack.gems;
  });
}

function clubKitSwatch(kit) {
  const background = kit.pattern === 'stripes'
    ? `repeating-linear-gradient(90deg,${kit.base} 0 20%,${kit.accent} 20% 40%)`
    : kit.pattern === 'center'
      ? `linear-gradient(90deg,${kit.base} 34%,${kit.trim} 34% 39%,${kit.accent} 39% 61%,${kit.trim} 61% 66%,${kit.base} 66%)`
      : `linear-gradient(${kit.trim} 22%,${kit.base} 22% 90%,${kit.accent || kit.trim} 90%)`;
  return `<span class="clubKitSwatch" aria-hidden="true" style="background:${background}"></span>`;
}

function renderClubKitChoices() {
  const owned = hasClubKits();
  const shopCard = typeof document.querySelector === 'function' ? document.querySelector('[data-shopitem="clubKits"]') : null;
  if (shopCard) shopCard.classList.toggle('hidden', !CLUB_KITS_ENABLED);
  for (const id of ['shopClubKitOptions', 'setupClubKitRow', 'mpClubKitRow']) {
    const row = document.getElementById(id);
    if (!row) continue;
    if (!row.dataset) row.dataset = {};
    const setupRow = id === 'setupClubKitRow' || id === 'mpClubKitRow';
    row.classList.toggle('hidden', !CLUB_KITS_ENABLED || (setupRow && (!owned || (id === 'setupClubKitRow' && settings.sport === 'basketball'))));
    if (row.dataset.owned !== String(owned)) {
      row.dataset.owned = String(owned);
      row.innerHTML = owned
        ? Array.from(CLUB_KITS, ([key, kit]) => {
            const label = setupRow ? (kit.short || kit.name) : kit.name;
            return `<button type="button" class="clubKitOption" data-club-kit="${key}" aria-label="${kit.name}">${clubKitSwatch(kit)}${label}</button>`;
          }).join('')
        : '';
    }
    const active = selectedClubKit();
    for (const option of row.querySelectorAll('[data-club-kit]')) {
      option.setAttribute('aria-pressed', String(option.dataset.clubKit === active));
    }
  }
}

function openClubKitPicker() {
  if (!CLUB_KITS_ENABLED) return;
  renderClubKitChoices();
  const modal = document.getElementById('clubKitModal');
  if (modal && !modal.open) modal.showModal();
}

function openShop(returnTo = 'menu') {
  shopReturn = returnTo === 'setup' || returnTo === 'mpSetup' ? returnTo : 'menu';
  if (hasPlayBilling() && Object.keys(playPrices).length === 0) {
    try { AndroidBilling.restorePurchases(); } catch (_) {}
  }
  renderShopUI();
  showOverlay('shop');
  sfx('ui');
}

function closeShop() {
  applySettings();
  renderClubKitChoices();
  showOverlay(shopReturn);
  if (shopReturn !== 'menu') document.querySelector(`#${shopReturn === 'setup' ? 'setup' : 'mp'}ClubKitRow button`)?.focus();
  shopReturn = 'menu';
  sfx('ui');
}

const btnShopEl = document.getElementById('btnShop');
if (btnShopEl) btnShopEl.addEventListener('click', openShop);
const btnTopGemsEl = document.getElementById('btnTopGems');
if (btnTopGemsEl) btnTopGemsEl.addEventListener('click', openShop);
const btnShopBackEl = document.getElementById('btnShopBack');
if (btnShopBackEl) btnShopBackEl.addEventListener('click', closeShop);
document.querySelectorAll('.energyPackCard[data-energypack]').forEach((btn) => {
  btn.addEventListener('click', () => buyEnergyPack(Number(btn.dataset.energypack)));
});
const btnEnergyShopEl = document.getElementById('btnEnergyShop');
if (btnEnergyShopEl) btnEnergyShopEl.addEventListener('click', () => {
  hideEnergyOverlay();
  if (state !== 'menu') goMenu();
  openShop('menu');
});
const btnEnergyCloseEl = document.getElementById('btnEnergyClose');
if (btnEnergyCloseEl) btnEnergyCloseEl.addEventListener('click', () => { hideEnergyOverlay(); sfx('ui'); });
const btnEnergyAdEl = document.getElementById('btnEnergyAd');
if (btnEnergyAdEl) btnEnergyAdEl.addEventListener('click', async () => {
  sfx('ui');
  if (window.AbrakAdsHost) await AbrakAdsHost.rewarded('energy');
});
const btnShopAbrakRewardEl = document.getElementById('btnShopAbrakReward');
if (btnShopAbrakRewardEl) btnShopAbrakRewardEl.addEventListener('click', async () => {
  sfx('ui');
  if (window.AbrakAdsHost) await AbrakAdsHost.rewarded('gems');
});
const btnHubEnergyEl = document.getElementById('hubEnergyPill');
if (btnHubEnergyEl) btnHubEnergyEl.addEventListener('click', () => showOutOfEnergy());

// ---- Google Play Billing (Google flavor only; AndroidBilling is absent elsewhere) ----
const PLAY_GEM_PACKS = { gems_1200: 1200, gems_2200: 2200, gems_5000: 5000, gems_11000: 11000, gems_30000: 30000, gems_70000: 70000 };
const PLAY_BUNDLE_ID = 'starter_bundle';
function isNativeAndroid() {
  try { return !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()); } catch (_) { return false; }
}
function hasPlayBilling() {
  try { return !!(window.AndroidBilling && AndroidBilling.isAvailable()); } catch (_) { return false; }
}
function isBazaarNoBilling() {
  try { return !!(window.AndroidBilling && !AndroidBilling.isAvailable()); } catch (_) { return false; }
}
function grantGemPack(amt) {
  settings.gems = Number(settings.gems || 0) + amt;
  saveSettings();
  applySettings();
  renderShopUI();
  sfx('rune');
  showShopToast(`💎 +${amt.toLocaleString()} Gems Added!`);
}
function grantBundle(silent) {
  settings.ownedGoldenBall = true;
  settings.ownedEclipseBall = true;
  if (CROWN_BADGE_ENABLED) {
    settings.ownedCrownBadge = true;
    settings.crownBadge = true;
  }
  settings.ballSkin = 'eclipse';
  settings.gems = Number(settings.gems || 0) + 2200;
  settings.bundleBought = true;
  saveSettings();
  applySettings();
  renderShopUI();
  if (silent) return;
  sfx('rune');
  showShopToast(CROWN_BADGE_ENABLED
    ? '🎉 Bundle Unlocked! +2200 Gems, Golden Ball & Crown!'
    : '🎉 Bundle Unlocked! +2200 Gems, Golden Ball & Eclipse Orb!');
}
function startPlayPurchase(productId) {
  try {
    AndroidBilling.purchase(productId);
  } catch (_) {
    showShopToast('Purchases are not available right now.');
  }
}
// Called by MainActivity (StoreBilling) for every Play Billing event.
window.__arcaneBillingResult = function (productId, status, value) {
  if (status === 'prices') {
    try { playPrices = JSON.parse(value) || {}; } catch (_) { playPrices = {}; }
    renderShopUI();
    return;
  }
  if (status === 'cancelled') return;
  if (status === 'error') {
    if (value === 'billing_not_ready') {
      showShopToast('Connecting to Google Play... Please try again.');
    } else {
      showShopToast('Purchase failed. Please try again.');
    }
    return;
  }
  if (status !== 'purchased') return;
  const token = String(value || '');
  if (!token) return;
  settings.processedPurchaseTokens = settings.processedPurchaseTokens || {};
  const isBundle = productId === PLAY_BUNDLE_ID;
  if (!settings.processedPurchaseTokens[token]) {
    settings.processedPurchaseTokens[token] = true;
    if (isBundle) grantBundle(false);
    else if (PLAY_GEM_PACKS[productId]) grantGemPack(PLAY_GEM_PACKS[productId]);
  }
  // Gem packs are consumable: consume after granting so they can be bought again.
  // Repeat calls are harmless, so restored-but-unconsumed purchases are cleaned up too.
  if (!isBundle) {
    try { AndroidBilling.consume(token); } catch (_) {}
  }
};

const btnBuyBundleEl = document.getElementById('btnBuyBundle');
if (btnBuyBundleEl) {
  btnBuyBundleEl.addEventListener('click', () => {
    if (hasPlayBilling()) {
      startPlayPurchase(PLAY_BUNDLE_ID);
      return;
    }
    if (isNativeAndroid() && !isBazaarNoBilling()) {
      showShopToast('Google Play Billing is not ready. Please restart the app.');
      return;
    }
    grantBundle(false);
  });
}

document.querySelectorAll('.gemPackCard[data-gempack]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const amt = Number(btn.dataset.gempack || 0);
    if (!amt) return;
    if (hasPlayBilling()) {
      startPlayPurchase(`gems_${amt}`);
      return;
    }
    if (isNativeAndroid() && !isBazaarNoBilling()) {
      showShopToast('Google Play Billing is not ready. Please restart the app.');
      return;
    }
    grantGemPack(amt);
  });
});

if (hasPlayBilling()) {
  // Asks Play for prices and re-delivers any owned, unprocessed purchases.
  try { AndroidBilling.restorePurchases(); } catch (_) {}
}

const btnBuyBallEl = document.getElementById('btnBuyGoldenBall');
if (btnBuyBallEl) {
  btnBuyBallEl.addEventListener('click', () => {
    if (hasGoldenBall()) {
      settings.ballSkin = settings.ballSkin === 'golden' ? 'classic' : 'golden';
      saveSettings(); applySettings(); renderShopUI(); sfx('ui');
      showShopToast(settings.ballSkin === 'golden' ? '⚽ Golden Ball Equipped!' : '⚽ Classic Ball Equipped');
      return;
    }
    const price = 400;
    if (Number(settings.gems || 0) < price) {
      sfx('ui');
      showShopToast('Need 400 💎 — grab a Gem Pack!');
      return;
    }
    settings.gems = Number(settings.gems || 0) - price;
    settings.ownedGoldenBall = true;
    settings.ballSkin = 'golden';
    saveSettings(); applySettings(); renderShopUI(); sfx('rune');
    showShopToast('✨ Golden Ball Unlocked & Equipped!');
  });
}

const btnBuyEclipseEl = document.getElementById('btnBuyEclipseBall');
if (btnBuyEclipseEl) {
  btnBuyEclipseEl.addEventListener('click', () => {
    if (hasEclipseBall()) {
      settings.ballSkin = settings.ballSkin === 'eclipse' ? 'classic' : 'eclipse';
      saveSettings(); applySettings(); renderShopUI(); sfx('ui');
      showShopToast(settings.ballSkin === 'eclipse' ? '🔮 Eclipse Orb Equipped!' : '⚽ Classic Ball Equipped');
      return;
    }
    const price = 650;
    if (Number(settings.gems || 0) < price) {
      sfx('ui');
      showShopToast('Need 650 💎 — grab a Gem Pack!');
      return;
    }
    settings.gems = Number(settings.gems || 0) - price;
    settings.ownedEclipseBall = true;
    settings.ballSkin = 'eclipse';
    saveSettings(); applySettings(); renderShopUI(); sfx('rune');
    showShopToast('✨ Eclipse Orb Unlocked & Equipped!');
  });
}

const btnBuyCrownEl = document.getElementById('btnBuyCrownBadge');
if (btnBuyCrownEl) {
  btnBuyCrownEl.addEventListener('click', () => {
    if (!CROWN_BADGE_ENABLED) return;
    if (hasChampionCrown()) {
      settings.crownBadge = !settings.crownBadge;
      saveSettings(); applySettings(); renderShopUI(); sfx('ui');
      showShopToast(settings.crownBadge ? '👑 Crown Badge Equipped!' : 'Crown Badge Hidden');
      return;
    }
    const price = 750;
    if (Number(settings.gems || 0) < price) {
      sfx('ui');
      showShopToast('Need 750 💎 — grab a Gem Pack!');
      return;
    }
    settings.gems = Number(settings.gems || 0) - price;
    settings.ownedCrownBadge = true;
    settings.crownBadge = true;
    saveSettings(); applySettings(); renderShopUI(); sfx('rune');
    showShopToast('👑 Champion Crown Unlocked & Equipped!');
  });
}

document.getElementById('btnBuyClubKits')?.addEventListener('click', () => {
  if (!CLUB_KITS_ENABLED) return;
  if (!hasClubKits()) {
    const balance = Number(settings.gems);
    if (!Number.isFinite(balance) || balance < CLUB_KIT_PRICE) {
      showShopToast(`Need ${CLUB_KIT_PRICE} gems — grab a Gem Pack!`);
      sfx('ui');
      return;
    }
    settings.gems = balance - CLUB_KIT_PRICE;
    settings.ownedClubKits = true;
    settings.clubKit = 'none';
    saveSettings();
    applySettings();
    renderShopUI();
    sfx('rune');
  } else sfx('ui');
  openClubKitPicker();
});
document.getElementById('shopClubKitArt')?.addEventListener('click', () => {
  if (hasClubKits()) { sfx('ui'); openClubKitPicker(); }
});

for (const id of ['shopClubKitOptions', 'setupClubKitRow', 'mpClubKitRow']) {
  document.getElementById(id)?.addEventListener('click', (e) => {
    const selection = e.target.closest('[data-club-kit]')?.dataset.clubKit;
    if (!hasClubKits() || !CLUB_KITS.has(selection)) return;
    settings.clubKit = selection;
    saveSettings();
    renderClubKitChoices();
    renderShopUI();
    sfx('ui');
  });
}

// Android hardware / OS back button handler (invoked by MainActivity.java)
window.__arcaneHandleBack = function () {
  if (highlightDialog?.open) { closeGoalHighlight(); return true; }
  const kitModal = document.getElementById('clubKitModal');
  if (kitModal?.open) { kitModal.close(); return true; }
  const isOpen = (id) => {
    const el = document.getElementById(id);
    return el && !el.classList.contains('hidden');
  };
  if (isOpen('moreGamesOverlay')) {
    if (typeof window.__closeMoreGames === 'function') window.__closeMoreGames();
    return true;
  }
  if (isOpen('mpSearchOverlay')) {
    if (mp.searchTimerId) { clearInterval(mp.searchTimerId); mp.searchTimerId = null; }
    if (mp.matchRevealTimer) { clearTimeout(mp.matchRevealTimer); mp.matchRevealTimer = null; }
    if (window.ArcaneMP) window.ArcaneMP.leave();
    openMpSetup();
    return true;
  }
  if (isOpen('mpRoomOverlay')) {
    if (window.ArcaneMP) window.ArcaneMP.leave();
    openMpSetup();
    return true;
  }
  if (isOpen('mpNameOverlay')) { cancelMpNamePrompt(); return true; }
  if (isOpen('mpSetupOverlay')) { showOverlay('playMode'); sfx('ui'); return true; }
  if (isOpen('playModeOverlay')) { showOverlay('menu'); sfx('ui'); return true; }
  if (isOpen('energyOverlay')) { hideEnergyOverlay(); sfx('ui'); return true; }
  if (isOpen('shopOverlay')) { closeShop(); return true; }
  if (isOpen('armoryOverlay') || isOpen('questsOverlay') || isOpen('modesOverlay') || isOpen('leaderboardOverlay')) {
    if (window.ArcaneSupabase && window.ArcaneSupabase.leavePvpRoom) window.ArcaneSupabase.leavePvpRoom();
    showOverlay(hubSubReturn || 'menu'); sfx('ui'); return true;
  }
  if (isOpen('infoOverlay')) { closeGameInfo(); return true; }
  if (isOpen('settingsOverlay')) { closeSettings(); return true; }
  if (isOpen('setupOverlay')) { applySettings(); renderCareerCard(); showOverlay('menu'); sfx('ui'); return true; }
  if (isOpen('cupOverlay')) { renderCareerCard(); showOverlay('menu'); sfx('ui'); return true; }
  if (isOpen('howOverlay')) { showOverlay('menu'); sfx('ui'); return true; }
  if (isOpen('pauseOverlay')) { resumeMatch(); return true; }
  if (isOpen('endOverlay')) { goMenu(); sfx('ui'); return true; }
  if (controlsLive()) { pauseMatch(); return true; }
  return false;
};
function sendMpRematchRequest() {
  const now = mpNow();
  if (now - mp.rematchSendAt < 500) return;
  mp.rematchSendAt = now;
  window.ArcaneMP?.sendRematch(mp.friendSync ? mp.round : undefined);
}

function startMpRematch() {
  if (!requireMatchEnergy()) return;
  showMpBanner('Rematch starting!', false, 2000);
  startMatch();
}

document.getElementById('btnAgain').addEventListener('click', () => {
  if (!requireMatchEnergy()) return;
  if (mp.rankedId) {
    goMenu();
    startMpQuickSearch();
    return;
  }
  if (mpIsLive()) {
    if (state !== 'ended' || !mp.peerConnected) return;
    mp.rematchRequested = true;
    sendMpRematchRequest();
    if (mp.peerRematchRequested && (!mp.friendSync || mpIsHost())) {
      startMpRematch();
    } else {
      showMpBanner('Rematch requested — waiting for opponent...', false, 5000);
    }
    return;
  }
  if (!exhibitionSettings && cup.active) openCup(false);
  else startMatch();
});
function changeMatchSetup() {
  if (mpIsLive()) {
    if (state === 'ended') { goMenu(); openMpSetup(); }
    return;
  }
  if (!exhibitionSettings) { cup.active = false; openSetup(); return; }
  goMenu();
  hubSubReturn = 'playMode';
  modesTab = 'exhibition';
  renderModesUI();
  showOverlay('modes');
}
document.getElementById('btnEndSetup').addEventListener('click', changeMatchSetup);
btnBestGoal?.addEventListener('click', openGoalHighlight);
btnReplayHighlight?.addEventListener('click', restartGoalHighlight);
document.getElementById('btnCloseHighlight')?.addEventListener('click', closeGoalHighlight);
const btnShareScoreEl = document.getElementById('btnShareScore');
if (btnShareScoreEl) {
  btnShareScoreEl.addEventListener('click', async () => {
    sfx('ui');
    const text = lastShareText || `🏆 Arcane Cup: ${homeFaction().short} ${scores[0]} - ${scores[1]} ${awayFaction().short}!`;
    try {
      if (window.AndroidShare && typeof window.AndroidShare.share === 'function') {
        window.AndroidShare.share('Arcane Cup Match Result', text);
        return;
      }
      if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Share && typeof window.Capacitor.Plugins.Share.share === 'function') {
        await window.Capacitor.Plugins.Share.share({ title: 'Arcane Cup Match Result', text, dialogTitle: 'Share Match Result' });
        return;
      }
      if (navigator.share) {
        await navigator.share({ title: 'Arcane Cup Match Result', text });
        return;
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        const orig = btnShareScoreEl.textContent;
        btnShareScoreEl.textContent = '✓ SCORE COPIED!';
        setTimeout(() => { btnShareScoreEl.textContent = orig; }, 1600);
      }
    } catch (_) {}
  });
}
document.getElementById('btnEndMenu').addEventListener('click', () => { goMenu(); sfx('ui'); });
document.getElementById('btnResume').addEventListener('click', resumeMatch);
document.getElementById('btnRestart').addEventListener('click', () => { if (!mpIsLive() && requireMatchEnergy()) startMatch(); });
document.getElementById('btnPauseSetup').addEventListener('click', changeMatchSetup);
document.getElementById('btnPauseSettings').addEventListener('click', () => openSettings('pause'));
document.getElementById('btnPauseMenu').addEventListener('click', () => { goMenu(); sfx('ui'); });

// Entry splash screen (Loading bar -> Tap to start)
const elSplash = document.getElementById('splashOverlay');
const elSplashFill = document.getElementById('splashLoadFill');
const elSplashLoadWrap = document.getElementById('splashLoadWrap');
const elSplashTap = document.getElementById('splashTap');
const elSplashOpt = document.getElementById('btnSplashOptions');
if (elSplash) {
  const skipSplash = typeof window !== 'undefined' && window.location && window.location.search && window.location.search.includes('cup=1');
  if (skipSplash) {
    elSplash.classList.add('hidden');
  } else {
    let splashReady = false;
    if (typeof setTimeout === 'function') {
      setTimeout(() => { if (elSplashFill) elSplashFill.style.width = '100%'; }, 40);
      setTimeout(() => {
        splashReady = true;
        if (elSplashLoadWrap) elSplashLoadWrap.classList.add('hidden');
        if (elSplashTap) elSplashTap.classList.remove('hidden');
      }, 920);
    }
    const dismissSplash = () => {
      if (!splashReady) {
        splashReady = true;
        if (elSplashLoadWrap) elSplashLoadWrap.classList.add('hidden');
        if (elSplashTap) elSplashTap.classList.remove('hidden');
      }
      elSplash.classList.add('fading');
      trackEvent('splash_dismiss', { ready: splashReady }, 'lifecycle', 'splash');
      sfx('ui');
      trackScreen('menu');
      setTimeout(() => elSplash.classList.add('hidden'), 380);
    };
    elSplash.addEventListener('click', (e) => {
      if (e.target && e.target.closest && e.target.closest('#btnSplashOptions')) return;
      dismissSplash();
    });
    if (elSplashOpt) {
      elSplashOpt.addEventListener('click', (e) => {
        e.stopPropagation();
        elSplash.classList.add('hidden');
        openSettings('menu');
      });
    }
  }
}

// ---------------------------------------------------------------- Meta Hub, Armory, Quests, Arena Modes & Leaderboards
let armoryTab = 'balls';
let questsTab = 'daily';
let modesTab = 'exhibition';
let pvpRoomCode = '';
let pvpStatusText = 'Create a 4-letter room code or join a friend!';

function updateHubMetaUI() {
  const rankPill = document.getElementById('hubRankPill');
  const goldPill = document.getElementById('hubGoldPill');
  const qDot = document.getElementById('questsDot');
  const rmMatch = document.getElementById('rmMatchText');
  const rmSub = document.getElementById('rmSubText');
  const modesMod = document.getElementById('modesActiveMod');

  if (rmMatch) rmMatch.textContent = `${homeFaction().short} vs ${awayFaction().short}`;
  if (rmSub) {
    const modObj = Shared && Shared.ARCADE_MODS ? Shared.ARCADE_MODS.find((m) => m.id === settings.arcadeMod) : null;
    const modStr = modObj && modObj.id !== 'none' ? ` · ${modObj.icon} ${modObj.name}` : '';
    rmSub.textContent = `${curStage().name} · ${settings.sport === 'basketball' ? '🏀 Hoops' : '⚽ Football'}${modStr}`;
  }
  if (modesMod && Shared && Shared.ARCADE_MODS) {
    const modObj = Shared.ARCADE_MODS.find((m) => m.id === settings.arcadeMod) || Shared.ARCADE_MODS[0];
    modesMod.textContent = `${modObj.icon} ${modObj.name}`;
  }
  if (!meta || !Shared) return;
  const trophies = rankedTrophies();
  if (rankPill) {
    const rInfo = trophies === null ? null : Shared.getRankInfo(trophies);
    rankPill.textContent = rInfo ? `${rInfo.cur.icon} ${rInfo.cur.name} · ${rInfo.trophies}` : `🏆 ${rankProfile ? 'Unranked' : 'Online Rank'}`;
  }
  if (goldPill) goldPill.textContent = `🪙 ${meta.gold}`;
  const energyPill = document.getElementById('hubEnergyPill');
  if (energyPill && typeof Shared.refreshEnergy === 'function') {
    const energy = Shared.refreshEnergy(meta);
    const daily = Shared.ENERGY_DAILY || 4;
    const energyLabel = energy.current > daily ? String(energy.current) : `${energy.current}/${daily}`;
    const energyVal = document.getElementById('hubEnergyVal');
    if (energyVal) energyVal.textContent = energyLabel;
    else energyPill.textContent = `⚡ ${energyLabel}`;
    energyPill.classList.toggle('empty', energy.current < 1);
  }
  const aGold = document.getElementById('armoryGoldPill');
  const qGold = document.getElementById('questsGoldPill');
  if (aGold) aGold.textContent = `🪙 ${meta.gold}`;
  if (qGold) qGold.textContent = `🪙 ${meta.gold}`;
  if (qDot) {
    const hasStreak = meta.loginStreak && !meta.loginStreak.claimedToday;
    const hasQuest = meta.dailyQuests && meta.dailyQuests.list.some((q) => !q.claimed && q.progress >= q.target);
    const hasMilestone = Shared.LEAGUE_RANKS.some((r) => Shared.canClaimTrophyMilestone(meta, r, trophies));
    qDot.classList.toggle('hidden', !(hasStreak || hasQuest || hasMilestone));
  }
}

let energyOverlayTimer = null;
function formatEnergyWait(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m`;
  return `${m}m ${String(s).padStart(2, '0')}s`;
}
function updateEnergyOverlay() {
  if (!meta || !Shared || typeof Shared.refreshEnergy !== 'function') return;
  const energy = Shared.refreshEnergy(meta);
  const daily = Shared.ENERGY_DAILY || 4;
  const status = document.getElementById('energyStatusText');
  const reset = document.getElementById('energyResetText');
  const title = document.getElementById('energyTitle');
  if (title) title.textContent = energy.current < 1 ? 'OUT OF ENERGY' : 'MATCH ENERGY';
  if (status) {
    status.textContent = energy.current < 1
      ? 'You need 1 energy to start a match. Tutorial stays free.'
      : `You have ${energy.current} energy. Daily refill restores up to ${daily}.`;
  }
  if (reset) reset.textContent = `Daily energy refills in ${formatEnergyWait(Shared.energyResetMs(meta))}`;
  const crest = document.getElementById('energyCrestImg');
  if (crest) crest.src = energy.current < 1 ? 'shop/energy_empty.jpg?v=1' : 'icons/energy_icon.jpg?v=1';
}
function showOutOfEnergy() {
  updateEnergyOverlay();
  updateHubMetaUI();
  const overlay = document.getElementById('energyOverlay');
  if (overlay) overlay.classList.remove('hidden');
  if (energyOverlayTimer && typeof clearInterval === 'function') clearInterval(energyOverlayTimer);
  energyOverlayTimer = typeof setInterval === 'function' ? setInterval(updateEnergyOverlay, 1000) : null;
  sfx('ui');
}
function hideEnergyOverlay() {
  const overlay = document.getElementById('energyOverlay');
  if (overlay) overlay.classList.add('hidden');
  if (energyOverlayTimer) {
    if (typeof clearInterval === 'function') clearInterval(energyOverlayTimer);
    energyOverlayTimer = null;
  }
}
function buyEnergyPack(amount) {
  if (!meta || !Shared || typeof Shared.addEnergy !== 'function') return;
  const packs = Shared.ENERGY_PACKS || [];
  const pack = packs.find((p) => p.amount === amount);
  if (!pack) return;
  const gems = Number(settings.gems || 0);
  if (gems < pack.gems) {
    sfx('ui');
    showShopToast(`Need ${pack.gems} 💎 — grab a Gem Pack!`);
    return;
  }
  settings.gems = gems - pack.gems;
  saveSettings();
  Shared.addEnergy(meta, pack.amount);
  applySettings();
  renderShopUI();
  updateHubMetaUI();
  updateEnergyOverlay();
  sfx('rune');
  showShopToast(`⚡ +${pack.amount} energy added!`);
}

function renderArmoryUI() {
  const body = document.getElementById('armoryBody');
  if (!body || !meta || !Shared) return;
  updateHubMetaUI();
  document.querySelectorAll('#armoryTabs .metaTab').forEach((b) => b.classList.toggle('on', b.dataset.tab === armoryTab));
  if (armoryTab === 'balls') {
    body.innerHTML = `<div class="metaGrid">${Shared.BALL_SKINS.map((b) => {
      const owned = meta.unlockedBalls.includes(b.id) || (b.id === 'golden' && hasGoldenBall()) || (b.id === 'eclipse' && hasEclipseBall());
      const eq = settings.ballSkin === b.id;
      const btnCls = eq ? 'on' : owned ? 'equip' : '';
      const btnLbl = eq ? '✓ EQUIPPED' : owned ? 'EQUIP' : `🪙 ${b.price}`;
      const dis = !owned && meta.gold < b.price ? 'disabled' : '';
      return `<div class="metaCard ${eq ? 'equipped' : ''}">
        <div class="mcTop"><span class="mcIcon">${b.icon}</span><span class="mcName">${b.name}</span></div>
        <div class="mcDesc">${b.desc}</div>
        <button type="button" class="mcBtn ${btnCls}" data-armory-kind="ball" data-armory-id="${b.id}" ${dis}>${btnLbl}</button>
      </div>`;
    }).join('')}</div>`;
  } else if (armoryTab === 'goalfx') {
    body.innerHTML = `<div class="metaGrid">${Shared.GOAL_FX.map((fx) => {
      const owned = meta.unlockedGoalFx.includes(fx.id);
      const eq = settings.goalFx === fx.id;
      const btnCls = eq ? 'on' : owned ? 'equip' : '';
      const btnLbl = eq ? '✓ EQUIPPED' : owned ? 'EQUIP' : `🪙 ${fx.price}`;
      const dis = !owned && meta.gold < fx.price ? 'disabled' : '';
      return `<div class="metaCard ${eq ? 'equipped' : ''}">
        <div class="mcTop"><span class="mcIcon">${fx.icon}</span><span class="mcName">${fx.name}</span></div>
        <div class="mcDesc">${fx.desc}</div>
        <button type="button" class="mcBtn ${btnCls}" data-armory-kind="goalFx" data-armory-id="${fx.id}" ${dis}>${btnLbl}</button>
      </div>`;
    }).join('')}</div>`;
  } else {
    const fid = settings.homeTeam;
    const fac = FACTIONS[fid] || FACTIONS.wizards;
    const curPerk = activePerk(0);
    body.innerHTML = `<div class="qSub" style="margin-bottom:4px">Active Faction: <b>${fac.name}</b> — choose passive perk:</div>
    <div class="metaGrid">${Shared.FACTION_PERKS.map((pk) => {
      const owned = meta.unlockedPerks.includes(pk.id);
      const eq = curPerk === pk.id;
      const btnCls = eq ? 'on' : owned ? 'equip' : '';
      const btnLbl = eq ? '✓ ACTIVE' : owned ? 'SELECT PERK' : `🪙 ${pk.price}`;
      const dis = !owned && meta.gold < pk.price ? 'disabled' : '';
      return `<div class="metaCard ${eq ? 'equipped' : ''}">
        <div class="mcTop"><span class="mcIcon">${pk.icon}</span><span class="mcName">${pk.name}</span></div>
        <div class="mcDesc">${pk.desc}</div>
        <button type="button" class="mcBtn ${btnCls}" data-armory-kind="perk" data-armory-id="${pk.id}" ${dis}>${btnLbl}</button>
      </div>`;
    }).join('')}</div>`;
  }
}

function renderQuestsUI() {
  const body = document.getElementById('questsBody');
  if (!body || !meta || !Shared) return;
  updateHubMetaUI();
  document.querySelectorAll('#questsTabs .metaTab').forEach((b) => b.classList.toggle('on', b.dataset.tab === questsTab));
  if (questsTab === 'daily') {
    const st = meta.loginStreak || { count: 1, claimedToday: false };
    const stReward = 40 + (st.count - 1) * 20;
    const streakHtml = `<div class="questRow streak">
      <div class="qInfo">
        <div class="qTitle">🔥 Day ${st.count} Login Streak</div>
        <div class="qSub">Log in daily for escalating Arcane Gold bonuses!</div>
      </div>
      <button type="button" class="mcBtn ${st.claimedToday ? 'on' : ''}" style="width:auto;padding:7px 12px" data-claim-streak="1" ${st.claimedToday ? 'disabled' : ''}>${st.claimedToday ? '✓ CLAIMED' : `CLAIM 🪙 ${stReward}`}</button>
    </div>`;
    const questList = (meta.dailyQuests && meta.dailyQuests.list ? meta.dailyQuests.list : []).filter((q) => HOOPS_ENABLED || (q.id !== 'win_hoops' && q.type !== 'hoopsWins'));
    const listHtml = questList.map((q) => {
      const pct = Math.min(100, Math.round((q.progress / q.target) * 100));
      const ready = q.progress >= q.target && !q.claimed;
      return `<div class="questRow">
        <div class="qInfo">
          <div class="qTitle">${q.icon} ${q.title}</div>
          <div class="qSub">${q.progress} / ${q.target} · Reward: 🪙 ${q.reward}</div>
          <div class="qBar"><i style="width:${pct}%"></i></div>
        </div>
        <button type="button" class="mcBtn ${q.claimed ? 'on' : ready ? '' : 'equip'}" style="width:auto;padding:7px 12px" data-claim-quest="${q.id}" ${ready ? '' : 'disabled'}>${q.claimed ? '✓ DONE' : ready ? 'CLAIM' : `${pct}%`}</button>
      </div>`;
    }).join('');
    body.innerHTML = streakHtml + listHtml;
  } else if (questsTab === 'road') {
    const trophies = rankedTrophies();
    const rInfo = trophies === null ? null : Shared.getRankInfo(trophies);
    const remaining = rInfo?.next ? rInfo.next.minTrophies - trophies : null;
    const header = `<div class="questRow streak">
      <div class="qInfo">
        <div class="qTitle">${rInfo ? `${rInfo.cur.icon} ${rInfo.cur.name} · ${rInfo.trophies} Online Trophies` : '🏆 Ranked Trophy Road'}</div>
        <div class="qSub">${rInfo ? (rInfo.next ? `${remaining} ${remaining === 1 ? 'trophy' : 'trophies'} to ${rInfo.next.icon} ${rInfo.next.name}` : 'Maximum rank achieved')
          : rankProfile ? 'Finish a ranked Quick Match to earn your first rank.' : 'Connect online to check your rank.'}</div>
        ${rInfo ? `<div class="qBar"><i style="width:${rInfo.pct}%"></i></div>` : ''}
      </div>
    </div>`;
    const rows = Shared.LEAGUE_RANKS.map((r) => {
      const claimed = meta.claimedMilestones.includes(r.id);
      const reached = trophies !== null && trophies >= r.minTrophies;
      const canClaim = Shared.canClaimTrophyMilestone(meta, r, trophies);
      return `<div class="roadRow">
        <div class="qInfo">
          <div class="qTitle">${r.icon} ${r.name}${r.minTrophies ? ` (${r.minTrophies} 🏆)` : ''}</div>
          <div class="qSub">${r.reward > 0 ? `${canClaim && !reached ? 'Legacy reward available' : 'Milestone reward'} · 🪙 ${r.reward} Gold` : 'Starting rank · 1,000 trophies before your first result'}</div>
        </div>
        <button type="button" class="mcBtn ${reached ? 'on' : ''}" style="width:auto;padding:6px 12px" data-claim-road="${r.id}" ${canClaim ? '' : 'disabled'}>${canClaim ? `CLAIM 🪙 ${r.reward}` : reached ? '✓ REACHED' : r.reward > 0 && claimed ? 'REWARD CLAIMED' : 'LOCKED'}</button>
      </div>`;
    }).join('');
    body.innerHTML = header + rows;
  } else {
    body.innerHTML = `<div class="metaGrid">${Shared.ACHIEVEMENTS.map((a) => {
      const unlocked = !!meta.achievements[a.id];
      return `<div class="metaCard ${unlocked ? 'equipped' : ''}">
        <div class="mcTop"><span class="mcIcon">${a.icon}</span><span class="mcName">${a.name}</span></div>
        <div class="mcDesc">${a.desc}</div>
        <span class="qSub" style="color:${unlocked ? '#7affb8' : '#9c8fb8'};font-weight:800">${unlocked ? '✓ UNLOCKED' : 'LOCKED'}</span>
      </div>`;
    }).join('')}</div>`;
  }
}

function renderModesUI() {
  const body = document.getElementById('modesBody');
  if (!body) return;
  updateHubMetaUI();
  document.querySelectorAll('#modesTabs .metaTab').forEach((b) => b.classList.toggle('on', b.dataset.tab === modesTab));
  if (modesTab === 'exhibition') {
    body.innerHTML = `<section class="exhibitionPicker">
      <header><h3>EMERALD EXHIBITION</h3><p>3v3 · Local vs AI · Choose a side in any rivalry</p></header>
      <div class="exhibitionTeams">
        <button type="button" class="exhibitionTeam wizardTeam" data-exhibition="wizards">${factionPortrait(FACTIONS.wizards)}<strong>Wizards</strong><span>Bend shots · Guard the lane</span></button>
        <button type="button" class="exhibitionTeam necroTeam" data-exhibition="necromancers">${factionPortrait(FACTIONS.necromancers)}<strong>Necromancers</strong><span>Quick strikes · Hook loose balls</span></button>
        <button type="button" class="exhibitionTeam elfTeam" data-exhibition="elves">${factionPortrait(FACTIONS.elves)}<strong>Sylvan Elves</strong><span>Gale shots · Cut enemy passes</span></button>
        <button type="button" class="exhibitionTeam barbarianTeam" data-exhibition="barbarians">${factionPortrait(FACTIONS.barbarians)}<strong>Barbarians</strong><span>Hammer shots · Body block</span></button>
        <button type="button" class="exhibitionTeam avengersTeam" data-exhibition="avengers">${factionPortrait(FACTIONS.avengers)}<strong>Avengers</strong><span>Shield guard · Web pull</span></button>
        <button type="button" class="exhibitionTeam hogwartsTeam" data-exhibition="hogwarts">${factionPortrait(FACTIONS.hogwarts)}<strong>Hogwarts</strong><span>Protego ward · Seeker steals</span></button>
      </div>
      <p class="exhibitionNote">Hold KICK to shoot. Without the ball, aim and tap it for your faction’s defensive move. Results don’t affect progression.</p>
    </section>`;
    return;
  }
  if (!meta || !Shared) return;
  if (modesTab === 'arcade') {
    const arcadeMods = Shared.ARCADE_MODS.filter((m) => HOOPS_ENABLED || m.sport !== 'basketball');
    body.innerHTML = `<div class="metaGrid">${arcadeMods.map((m) => {
      const active = settings.arcadeMod === m.id;
      return `<div class="metaCard ${active ? 'equipped' : ''}">
        <div class="mcTop"><span class="mcIcon">${m.icon}</span><span class="mcName">${m.name}</span></div>
        <div class="mcDesc">${m.desc}</div>
        <button type="button" class="mcBtn ${active ? 'on' : 'equip'}" data-arcade-mod="${m.id}">${active ? '✓ ACTIVE' : 'PLAY MODE'}</button>
      </div>`;
    }).join('')}</div>`;
  } else if (modesTab === 'league') {
    let lg = meta.league;
    if (!lg || !lg.active || !lg.schedule || !lg.schedule.length) {
      lg = Shared.createLeagueSeason(settings.homeTeam);
      meta.league = lg;
      Shared.saveMeta(meta);
    }
    const sorted = Object.entries(lg.table || {}).sort((a, b) => (b[1].pts - a[1].pts) || ((b[1].gf - b[1].ga) - (a[1].gf - a[1].ga)));
    const nextFix = lg.schedule[lg.round];
    const tableHtml = `<table class="leagueTable">
      <thead><tr><th>#</th><th>Faction</th><th>W</th><th>D</th><th>L</th><th>GD</th><th>PTS</th></tr></thead>
      <tbody>${sorted.map(([id, row], idx) => {
        const f = FACTIONS[id] || { short: id, icon: '✦' };
        const gd = row.gf - row.ga;
        return `<tr class="${id === lg.homeTeam ? 'me' : ''}"><td>${idx + 1}</td><td>${f.icon} ${f.short}</td><td>${row.w}</td><td>${row.d}</td><td>${row.l}</td><td>${gd >= 0 ? '+' + gd : gd}</td><td><b>${row.pts}</b></td></tr>`;
      }).join('')}</tbody>
    </table>`;
    const actionHtml = lg.status === 'active' && nextFix
      ? `<button type="button" class="mcBtn" data-league-action="play">⚽ PLAY ROUND ${nextFix.round}/${lg.schedule.length} vs ${(FACTIONS[nextFix.opponent] || {}).short || nextFix.opponent}</button>`
      : `<div class="qTitle" style="text-align:center">${lg.status === 'won' ? '👑 LEAGUE CHAMPION! (+250 Gold)' : 'Season Finished!'}</div>
         <button type="button" class="mcBtn equip" data-league-action="reset">🔄 START NEW SEASON</button>`;
    body.innerHTML = tableHtml + actionHtml;
  } else {
    body.innerHTML = `<div class="pvpBox">
      <div class="qTitle">🌐 Online 1v1 · Friend Room Code</div>
      <div class="qSub">${pvpStatusText}</div>
      ${pvpRoomCode ? `<div class="pvpCode">${pvpRoomCode}</div>` : ''}
      <div class="pvpRow">
        <button type="button" class="mcBtn" data-pvp-action="create">✨ CREATE ROOM</button>
        <button type="button" class="mcBtn equip" data-pvp-action="quick">⚡ QUICK MATCH</button>
      </div>
      <div class="pvpRow">
        <input id="pvpJoinInput" type="text" maxlength="6" placeholder="ENTER CODE">
        <button type="button" class="mcBtn on" style="width:auto;padding:8px 16px" data-pvp-action="join">JOIN</button>
      </div>
    </div>`;
  }
}

// Wire Hub Meta Buttons & Modal Event Listeners
const btnQuickRematchEl = document.getElementById('btnQuickRematch');
if (btnQuickRematchEl) btnQuickRematchEl.addEventListener('click', () => {
  cup.active = false; leagueMatchActive = false; sfx('ui'); launchSelectedSport();
});
let hubSubReturn = 'menu';
const btnArmoryEl = document.getElementById('btnArmory');
const btnHubGoldEl = document.getElementById('hubGoldPill');
const openArmory = (from = 'menu') => { hubSubReturn = from; renderArmoryUI(); showOverlay('armory'); sfx('ui'); };
if (btnArmoryEl) btnArmoryEl.addEventListener('click', () => openArmory('playMode'));
if (btnHubGoldEl) btnHubGoldEl.addEventListener('click', () => openArmory('menu'));
const btnArmoryBackEl = document.getElementById('btnArmoryBack');
if (btnArmoryBackEl) btnArmoryBackEl.addEventListener('click', () => { showOverlay(hubSubReturn || 'menu'); sfx('ui'); });
const elArmoryTabs = document.getElementById('armoryTabs');
if (elArmoryTabs) elArmoryTabs.addEventListener('click', (e) => {
  const b = e.target.closest('[data-tab]'); if (!b) return;
  armoryTab = b.dataset.tab; renderArmoryUI(); sfx('ui');
});
const elArmoryBody = document.getElementById('armoryBody');
if (elArmoryBody) elArmoryBody.addEventListener('click', (e) => {
  const b = e.target.closest('[data-armory-kind]'); if (!b || !meta || !Shared) return;
  const kind = b.dataset.armoryKind, id = b.dataset.armoryId;
  if (kind === 'ball') {
    const owned = meta.unlockedBalls.includes(id) || (id === 'golden' && hasGoldenBall()) || (id === 'eclipse' && hasEclipseBall());
    if (!owned && !Shared.buyShopItem(meta, 'ball', id)) return;
    settings.ballSkin = id; saveSettings(); sfx('rune');
  } else if (kind === 'goalFx') {
    if (!meta.unlockedGoalFx.includes(id) && !Shared.buyShopItem(meta, 'goalFx', id)) return;
    settings.goalFx = id; saveSettings(); sfx('rune');
  } else if (kind === 'perk') {
    if (!meta.unlockedPerks.includes(id) && !Shared.buyShopItem(meta, 'perk', id)) return;
    if (!settings.factionPerks) settings.factionPerks = {};
    settings.factionPerks[settings.homeTeam] = id; saveSettings(); sfx('rune');
  }
  renderArmoryUI();
});

const btnQuestsEl = document.getElementById('btnQuests');
const btnHubRankEl = document.getElementById('hubRankPill');
const openQuests = (tab = 'daily', from = 'menu') => { hubSubReturn = from; questsTab = tab; renderQuestsUI(); showOverlay('quests'); sfx('ui'); };
if (btnQuestsEl) btnQuestsEl.addEventListener('click', () => openQuests('daily', 'playMode'));
if (btnHubRankEl) btnHubRankEl.addEventListener('click', () => openQuests('road', 'menu'));
const btnQuestsBackEl = document.getElementById('btnQuestsBack');
if (btnQuestsBackEl) btnQuestsBackEl.addEventListener('click', () => { showOverlay(hubSubReturn || 'menu'); sfx('ui'); });
const elQuestsTabs = document.getElementById('questsTabs');
if (elQuestsTabs) elQuestsTabs.addEventListener('click', (e) => {
  const b = e.target.closest('[data-tab]'); if (!b) return;
  questsTab = b.dataset.tab; renderQuestsUI(); sfx('ui');
});
const elQuestsBody = document.getElementById('questsBody');
if (elQuestsBody) elQuestsBody.addEventListener('click', (e) => {
  if (!meta || !Shared) return;
  const sBtn = e.target.closest('[data-claim-streak]');
  if (sBtn) { if (Shared.claimLoginStreak(meta) > 0) sfx('win'); renderQuestsUI(); return; }
  const qBtn = e.target.closest('[data-claim-quest]');
  if (qBtn) { if (Shared.claimQuest(meta, qBtn.dataset.claimQuest) > 0) sfx('win'); renderQuestsUI(); return; }
  const rBtn = e.target.closest('[data-claim-road]');
  if (rBtn) { if (Shared.claimTrophyMilestone(meta, rBtn.dataset.claimRoad, rankedTrophies()) > 0) sfx('win'); renderQuestsUI(); return; }
});

const btnModesEl = document.getElementById('btnModes');
if (btnModesEl) btnModesEl.addEventListener('click', () => { hubSubReturn = 'playMode'; renderModesUI(); showOverlay('modes'); sfx('ui'); });
const btnModesBackEl = document.getElementById('btnModesBack');
if (btnModesBackEl) btnModesBackEl.addEventListener('click', () => {
  if (window.ArcaneSupabase && window.ArcaneSupabase.leavePvpRoom) window.ArcaneSupabase.leavePvpRoom();
  showOverlay(hubSubReturn || 'menu'); sfx('ui');
});
const elModesTabs = document.getElementById('modesTabs');
if (elModesTabs) elModesTabs.addEventListener('click', (e) => {
  const b = e.target.closest('[data-tab]'); if (!b) return;
  modesTab = b.dataset.tab; renderModesUI(); sfx('ui');
});
const elModesBody = document.getElementById('modesBody');
if (elModesBody) elModesBody.addEventListener('click', (e) => {
  const exhibition = e.target.closest('[data-exhibition]');
  if (exhibition) { startEmeraldExhibition(exhibition.dataset.exhibition); return; }
  const mBtn = e.target.closest('[data-arcade-mod]');
  if (mBtn) {
    settings.arcadeMod = mBtn.dataset.arcadeMod;
    if (HOOPS_ENABLED && settings.arcadeMod === 'shootout_3pt') settings.sport = 'basketball';
    else if (settings.arcadeMod !== 'none') settings.sport = 'football';
    if (!HOOPS_ENABLED) settings.sport = 'football';
    saveSettings(); applySettings(); sfx('rune');
    cup.active = false; leagueMatchActive = false;
    launchSelectedSport();
    return;
  }
  const lBtn = e.target.closest('[data-league-action]');
  if (lBtn && meta && Shared) {
    if (lBtn.dataset.leagueAction === 'reset') {
      meta.league = Shared.createLeagueSeason(settings.homeTeam);
      Shared.saveMeta(meta);
      renderModesUI(); sfx('ui');
    } else {
      const fix = meta.league && meta.league.schedule[meta.league.round];
      if (!fix) return;
      if (!requireMatchEnergy()) return;
      settings.sport = 'football';
      settings.arcadeMod = 'none';
      settings.homeTeam = meta.league.homeTeam;
      settings.awayTeam = fix.opponent;
      settings.stage = fix.stage;
      saveSettings();
      cup.active = false;
      leagueMatchActive = true;
      startMatch();
    }
    return;
  }
  const pBtn = e.target.closest('[data-pvp-action]');
  if (pBtn) {
    const act = pBtn.dataset.pvpAction;
    if (act === 'quick') {
      cup.active = false; leagueMatchActive = false;
      if (typeof openMpSetup === 'function') openMpSetup();
      else launchSelectedSport();
      return;
    }
    if (act === 'create') {
      if (!requireMatchEnergy()) return;
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      let code = '';
      for (let i = 0; i < 4; i++) code += chars[(Math.random() * chars.length) | 0];
      pvpRoomCode = code;
      pvpStatusText = `Room ${code} live! Share this code with your friend.`;
      if (window.ArcaneSupabase && window.ArcaneSupabase.joinPvpRoom) {
        window.ArcaneSupabase.joinPvpRoom(code, { team: settings.homeTeam, name: settings.displayName || 'Host' }, {
          onMessage: (msg) => {
            if (msg && msg.type === 'hello') {
              settings.awayTeam = FACTIONS[msg.team] ? msg.team : settings.awayTeam;
              pvpStatusText = `${msg.name || 'Friend'} joined! Starting match...`;
              renderModesUI();
              setTimeout(() => { cup.active = false; startMatch(); }, 650);
            }
          },
        });
      }
      sfx('rune'); renderModesUI();
    } else if (act === 'join') {
      if (!requireMatchEnergy()) return;
      const inp = document.getElementById('pvpJoinInput');
      const code = inp ? inp.value.trim().toUpperCase() : '';
      if (!code) return;
      pvpRoomCode = code;
      pvpStatusText = `Connecting to room ${code}...`;
      if (window.ArcaneSupabase && window.ArcaneSupabase.joinPvpRoom) {
        window.ArcaneSupabase.joinPvpRoom(code, { team: settings.homeTeam, name: settings.displayName || 'Challenger' }, {
          onStatus: (st) => {
            pvpStatusText = st === 'connected' ? `Connected to ${code}! Starting match...` : `Could not reach room ${code}.`;
            renderModesUI();
            if (st === 'connected') setTimeout(() => { cup.active = false; startMatch(); }, 650);
          },
        });
      }
      sfx('ui'); renderModesUI();
    }
  }
});

const btnLeaderboardEl = document.getElementById('btnLeaderboard');
if (btnLeaderboardEl) btnLeaderboardEl.addEventListener('click', () => { hubSubReturn = 'playMode'; renderLeaderboardUI(); showOverlay('leaderboard'); sfx('ui'); });
const btnLbBackEl = document.getElementById('btnLeaderboardBack');
if (btnLbBackEl) btnLbBackEl.addEventListener('click', () => { showOverlay(hubSubReturn || 'menu'); sfx('ui'); });
const elLbScope = document.getElementById('lbScopeSeg');
if (elLbScope) elLbScope.addEventListener('click', (e) => {
  const b = e.target.closest('[data-scope]'); if (!b) return;
  lbScope = b.dataset.scope; renderLeaderboardUI(); sfx('ui');
});
const elLbMetric = document.getElementById('lbMetricTabs');
if (elLbMetric) elLbMetric.addEventListener('click', (e) => {
  const b = e.target.closest('[data-metric]'); if (!b) return;
  lbMetric = b.dataset.metric; renderLeaderboardUI(); sfx('ui');
});
