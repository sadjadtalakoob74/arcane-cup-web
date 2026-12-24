/* Ranked match flow, rank profile, and leaderboard rendering. */
let rankProfile = null;
let rankRequest = null;
let rankCheckedAt = 0;
let rankVersion = 0;

function championName(value) {
  return typeof value === 'string' ? value.trim().slice(0, 16) : '';
}

async function saveChampionName(name) {
  settings.displayName = name;
  saveSettings();
  const lbName = document.getElementById('lbNameInput');
  if (lbName) lbName.value = name;
  try {
    return !!(await window.ArcaneSupabase?.flushPlayerState?.());
  } catch (_) {
    return false;
  }
}

function cancelMpNamePrompt() {
  showOverlay('playMode');
  document.getElementById('btnModeMulti')?.focus?.();
  sfx('ui');
}

const mpNameForm = document.getElementById('mpNameForm');
const mpNameInput = document.getElementById('mpNameInput');
const mpNameError = document.getElementById('mpNameError');
document.getElementById('btnMpNameBack')?.addEventListener('click', cancelMpNamePrompt);
mpNameForm?.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  event.preventDefault();
  event.stopPropagation();
  cancelMpNamePrompt();
});
mpNameInput?.addEventListener('input', () => {
  mpNameError.textContent = '';
  mpNameInput.removeAttribute('aria-invalid');
});
mpNameForm?.addEventListener('submit', (event) => {
  event.preventDefault();
  const name = championName(mpNameInput.value);
  if (!name) {
    mpNameError.textContent = 'Enter a name to continue.';
    mpNameInput.setAttribute('aria-invalid', 'true');
    mpNameInput.focus();
    return;
  }
  void saveChampionName(name);
  mpNameInput.blur();
  openMpSetup();
  document.getElementById('btnMpSetupBack')?.focus?.();
});

function renderMpSetupUI() {
  renderClubKitChoices();
  const f = FACTIONS[settings.homeTeam] || FACTIONS.wizards;
  const showcase = document.getElementById('mpTeamShowcase');
  const grid = document.getElementById('mpTeamGrid');
  if (showcase) {
    showcase.innerHTML = `
      <img class="teamIntroImg" src="teams/${f.id}.jpg" alt="${f.short} team" draggable="false">
      <div class="showcaseTagFloat">${f.icon} ${f.name} · ${f.spellName}</div>
    `;
  }
  if (grid) {
    grid.innerHTML = FACTION_LIST.map((id) => {
      const fac = FACTIONS[id];
      const on = id === settings.homeTeam ? ' on' : '';
      return `<button type="button" class="selCard${on}" data-mp-team="${id}">
        <div class="selTop">
          <div class="selBadge">${factionPortrait(fac, fac.short)}</div>
          <div><div class="selName">${fac.short}</div><div class="selSub">${fac.spellName}</div></div>
        </div>
        <div class="statMini">
          <span>SPD<i><b style="width:${fac.stats.spd}%;background:${fac.colorB}"></b></i></span>
          <span>PWR<i><b style="width:${fac.stats.pwr}%;background:${fac.colorB}"></b></i></span>
          <span>MAG<i><b style="width:${fac.stats.mag}%;background:${fac.colorB}"></b></i></span>
        </div>
      </button>`;
    }).join('');
    grid.querySelectorAll('[data-mp-team]').forEach((btn) => {
      btn.addEventListener('click', () => {
        settings.homeTeam = btn.dataset.mpTeam;
        saveSettings();
        renderMpSetupUI();
        sfx('ui');
      });
    });
  }
}

function openMpSetup() {
  const name = championName(settings.displayName) || championName(Shared?.loadSettings?.()?.displayName);
  if (!name && mpNameForm) {
    mpNameInput.value = '';
    mpNameInput.removeAttribute('aria-invalid');
    mpNameError.textContent = '';
    showOverlay('mpName');
    mpNameInput.focus({ preventScroll: true });
    sfx('ui');
    return;
  }
  if (name) settings.displayName = name;
  renderMpSetupUI();
  showOverlay('mpSetup');
  sfx('ui');
}

function launchMpMatch(info) {
  if (!requireMatchEnergy()) return;
  if (mp.searchTimerId) { clearInterval(mp.searchTimerId); mp.searchTimerId = null; }
  if (!mp.savedSettings) {
    mp.savedSettings = {
      goalTarget: settings.goalTarget,
      teamSize: settings.teamSize,
      stage: settings.stage,
      awayTeam: settings.awayTeam,
      homeTeam: settings.homeTeam,
      sport: settings.sport,
      arcadeMod: settings.arcadeMod,
    };
  }
  mp.active = true;
  mp.role = info.role || 'host';
  mp.isBotFallback = !!info.isBotFallback;
  mp.roomId = info.roomId || null;
  mp.rankedId = info.matchId || null;
  mp.friendSync = info.sync === 1 && !mp.rankedId && !mp.isBotFallback;
  mp.round = 0;
  mp.actionAck = 0;
  mp.peerConnected = !info.isBotFallback;
  mp.rematchRequested = false;
  mp.peerRematchRequested = false;
  mp.lastSnapshot = null;
  mp.lastSnapSeq = 0;
  mp.snapSeq = 0;
  mp.inputAckSeq = 0;
  mp.inputAckAt = 0;
  mp.remoteInput = { x: 0, y: 0, mag: 0 };
  resetGuestSync(true);
  mp.remoteActionQueue = [];
  mp.guestCastCd = 0;

  settings.sport = 'football';
  if (!mp.isBotFallback) settings.arcadeMod = 'none';
  settings.goalTarget = info.winGoals || 3;
  settings.teamSize = info.teamSize || 3;
  settings.stage = STAGES[info.stageId] ? info.stageId : 'emerald';
  settings.homeTeam = FACTIONS[info.hostFaction] ? info.hostFaction : settings.homeTeam;
  settings.awayTeam = FACTIONS[info.guestFaction] ? info.guestFaction : 'necromancers';
  if (!mp.rankedId && !mp.friendSync && settings.awayTeam === settings.homeTeam) {
    const others = FACTION_LIST.filter((k) => k !== settings.homeTeam);
    settings.awayTeam = others[0] || 'necromancers';
  }
  mp.guestControlled = teamN() + 1;

  if (!mp.isBotFallback && window.ArcaneMP) {
    window.ArcaneMP.setMatchHandlers({
      onInput: (pkt) => {
        if (!mpIsHost()) return;
        receiveGuestInput(pkt);
      },
      onState: (snap) => {
        if (!mpIsGuest()) return;
        if (mp.friendSync && snap.r !== mp.round) {
          if (snap.r !== mp.round + 1 || state !== 'ended' || !mp.rematchRequested || !requireMatchEnergy()) return;
          startMatch();
        }
        receiveSnapshot(snap);
      },
      onEvent: (ev) => {
        if (!mpIsGuest()) return;
        handleMpEvent(ev);
      },
      onRematch: (request) => {
        if (mp.rankedId || state !== 'ended' || (mp.friendSync && request?.round !== mp.round)) return;
        if (mp.peerRematchRequested) return;
        mp.peerRematchRequested = true;
        if (mp.rematchRequested) {
          if (!mp.friendSync || mpIsHost()) startMpRematch();
        } else {
          showMpBanner('Opponent wants a REMATCH! Tap PLAY AGAIN.', false, 5000);
        }
      },
      onPeerStatus: (st) => {
        if (!mpIsLive()) return;
        if (st === 'reconnecting') {
          showMpBanner('Connection unstable — reconnecting...', true, 0);
        } else if (st === 'connected') {
          mp.peerConnected = true;
          showMpBanner('Reconnected!', false, 1800);
        }
      },
      onPeerLeft: (info) => {
        if (!mpIsLive()) return;
        mp.peerConnected = false;
        const msg = info && info.reason === 'left' ? 'Opponent left the match' : 'Opponent disconnected';
        showMpBanner(msg, true, 4000);
        if (state === 'playing' || state === 'goal') {
          const room = mp.roomId;
          setTimeout(() => { if (mp.roomId === room && mpIsLive() && !mp.peerConnected && state !== 'ended') endMatch(); }, 1200);
        }
      },
    });
  }

  startMatch();
  if (mpIsLive()) {
    showMpBanner(mp.role === 'host' ? 'ONLINE MATCH · HOST (TOP/HOME)' : 'ONLINE MATCH · GUEST (AWAY)', false, 2800);
  }
}

function showMpVsRevealAndStart(info) {
  const titleEl = document.getElementById('mpSearchTitle');
  const statusEl = document.getElementById('mpSearchStatus');
  const homePort = document.getElementById('mpSearchHomePortrait');
  const homeName = document.getElementById('mpSearchHomeName');
  const awayPort = document.getElementById('mpSearchAwayPortrait');
  const awayName = document.getElementById('mpSearchAwayName');
  const arenaBadge = document.getElementById('mpSearchArenaBadge');
  const countEl = document.getElementById('mpCountdown');
  const cancelBtn = document.getElementById('btnMpSearchCancel');

  const myId = info.role === 'guest' ? info.guestFaction : info.hostFaction;
  const oppId = info.role === 'guest' ? info.hostFaction : info.guestFaction;
  const myFac = FACTIONS[myId] || FACTIONS[settings.homeTeam] || FACTIONS.wizards;
  const oppFac = FACTIONS[oppId] || FACTIONS.necromancers;
  const st = STAGES[info.stageId] || STAGES.emerald;

  showOverlay('mpSearch');
  if (homePort) homePort.innerHTML = factionPortrait(myFac, myFac.name);
  if (homeName) homeName.textContent = myFac.short;
  if (titleEl) titleEl.textContent = 'OPPONENT FOUND!';
  if (statusEl) statusEl.textContent = info.isBotFallback ? 'Unranked AI challenger · no online trophies'
    : info.matchId ? 'Ranked opponent · online trophies on the line' : 'Friend match · unranked';
  if (awayPort) {
    awayPort.classList.remove('mystery');
    awayPort.innerHTML = factionPortrait(oppFac, oppFac.name);
  }
  if (awayName) awayName.textContent = oppFac.short;
  if (arenaBadge) {
    arenaBadge.innerHTML = `${stageIcon(st)} ${st.name} · 3v3 · First to 3`;
    arenaBadge.classList.remove('hidden');
  }
  if (cancelBtn) cancelBtn.classList.add('hidden');
  sfx('rune');

  if (mp.matchRevealTimer) { clearTimeout(mp.matchRevealTimer); mp.matchRevealTimer = null; }
  const steps = ['3', '2', '1', 'KICK OFF!'];
  let idx = 0;
  const runStep = () => {
    const label = steps[idx];
    if (countEl) {
      countEl.classList.remove('hidden', 'go');
      if (idx === steps.length - 1) countEl.classList.add('go');
      countEl.textContent = label;
      countEl.style.animation = 'none';
      void countEl.offsetWidth;
      countEl.style.animation = '';
    }
    if (idx < 3) {
      sfx('tick', 3 - idx);
      idx++;
      mp.matchRevealTimer = setTimeout(runStep, 750);
    } else {
      sfx('whistle');
      mp.matchRevealTimer = setTimeout(() => {
        if (countEl) countEl.classList.add('hidden');
        if (cancelBtn) cancelBtn.classList.remove('hidden');
        launchMpMatch(info);
      }, 450);
    }
  };
  runStep();
}

function startMpQuickSearch() {
  if (!requireMatchEnergy()) return;
  const myFac = FACTIONS[settings.homeTeam] || FACTIONS.wizards;
  const homePort = document.getElementById('mpSearchHomePortrait');
  const homeName = document.getElementById('mpSearchHomeName');
  const awayPort = document.getElementById('mpSearchAwayPortrait');
  const awayName = document.getElementById('mpSearchAwayName');
  const titleEl = document.getElementById('mpSearchTitle');
  const statusEl = document.getElementById('mpSearchStatus');
  const timerEl = document.getElementById('mpSearchTimer');
  const arenaBadge = document.getElementById('mpSearchArenaBadge');

  if (homePort) homePort.innerHTML = factionPortrait(myFac, myFac.name);
  if (homeName) homeName.textContent = myFac.short;
  if (awayPort) { awayPort.classList.add('mystery'); awayPort.innerHTML = '<span>?</span>'; }
  if (awayName) awayName.textContent = 'Searching...';
  if (titleEl) titleEl.textContent = 'FINDING OPPONENT';
  if (statusEl) statusEl.textContent = 'Scanning the realm...';
  if (timerEl) timerEl.textContent = '00:00';
  if (arenaBadge) arenaBadge.classList.add('hidden');
  const countEl = document.getElementById('mpCountdown');
  if (countEl) countEl.classList.add('hidden');
  const cancelBtn = document.getElementById('btnMpSearchCancel');
  if (cancelBtn) cancelBtn.classList.remove('hidden');

  showOverlay('mpSearch');
  sfx('ui');

  mp.searchStartMs = Date.now();
  if (mp.searchTimerId) clearInterval(mp.searchTimerId);
  mp.searchTimerId = setInterval(() => {
    const sec = Math.floor((Date.now() - mp.searchStartMs) / 1000);
    if (timerEl) timerEl.textContent = `00:${String(sec).padStart(2, '0')}`;
  }, 400);

  if (window.ArcaneMP) {
    window.ArcaneMP.startQuickMatch({
      factionId: settings.homeTeam,
      onStatus: (msg) => { if (statusEl) statusEl.textContent = msg; },
      onMatched: (info) => {
        if (mp.searchTimerId) { clearInterval(mp.searchTimerId); mp.searchTimerId = null; }
        showMpVsRevealAndStart(info);
      },
      onError: (err) => { if (statusEl) statusEl.textContent = err; },
    });
  }
}

function openMpRoom() {
  if (!requireMatchEnergy()) return;
  const codeEl = document.getElementById('mpMyRoomCode');
  const hostStatusEl = document.getElementById('mpRoomHostStatus');
  const joinInput = document.getElementById('mpJoinCodeInput');
  const joinMsg = document.getElementById('mpRoomJoinMsg');
  const savedId = (window.ArcaneSupabase && typeof window.ArcaneSupabase.getFriendCode === 'function')
    ? window.ArcaneSupabase.getFriendCode()
    : '';
  if (codeEl) codeEl.textContent = savedId || '------';
  if (hostStatusEl) hostStatusEl.textContent = savedId ? 'Waiting for friend to join...' : 'Loading your ID...';
  if (joinInput) joinInput.value = '';
  if (joinMsg) { joinMsg.textContent = ''; joinMsg.classList.remove('err'); }
  showOverlay('mpRoom');
  sfx('ui');

  if (window.ArcaneMP) {
    window.ArcaneMP.createPrivateRoom({
      factionId: settings.homeTeam,
      onReady: (code) => {
        if (codeEl) codeEl.textContent = code;
        if (hostStatusEl) hostStatusEl.textContent = 'Waiting for friend to join...';
      },
      onMatched: (info) => {
        if (hostStatusEl) hostStatusEl.textContent = 'Friend joined! Starting match...';
        showMpVsRevealAndStart(info);
      },
      onError: (err) => {
        if (hostStatusEl) hostStatusEl.textContent = err;
      },
    });
  }
}


const btnMpSetupBackEl = document.getElementById('btnMpSetupBack');
if (btnMpSetupBackEl) btnMpSetupBackEl.addEventListener('click', () => { showOverlay('playMode'); sfx('ui'); });
const btnMpFindMatchEl = document.getElementById('btnMpFindMatch');
if (btnMpFindMatchEl) btnMpFindMatchEl.addEventListener('click', startMpQuickSearch);
const btnMpFriendEl = document.getElementById('btnMpFriend');
if (btnMpFriendEl) btnMpFriendEl.addEventListener('click', openMpRoom);

const btnMpSearchCancelEl = document.getElementById('btnMpSearchCancel');
if (btnMpSearchCancelEl) btnMpSearchCancelEl.addEventListener('click', () => {
  if (mp.searchTimerId) { clearInterval(mp.searchTimerId); mp.searchTimerId = null; }
  if (mp.matchRevealTimer) { clearTimeout(mp.matchRevealTimer); mp.matchRevealTimer = null; }
  if (window.ArcaneMP) window.ArcaneMP.leave();
  openMpSetup();
});

const btnMpRoomBackEl = document.getElementById('btnMpRoomBack');
if (btnMpRoomBackEl) btnMpRoomBackEl.addEventListener('click', () => {
  if (window.ArcaneMP) window.ArcaneMP.leave();
  openMpSetup();
});

const btnMpCopyCodeEl = document.getElementById('btnMpCopyCode');
if (btnMpCopyCodeEl) btnMpCopyCodeEl.addEventListener('click', async () => {
  const code = (document.getElementById('mpMyRoomCode')?.textContent || '').trim();
  if (!code || code.includes('-')) return;
  try { await navigator.clipboard.writeText(code); } catch (_) {}
  const st = document.getElementById('mpRoomHostStatus');
  if (st) st.textContent = `Copied ${code}! Waiting for friend...`;
  sfx('ui');
});

const btnMpShareCodeEl = document.getElementById('btnMpShareCode');
if (btnMpShareCodeEl) btnMpShareCodeEl.addEventListener('click', async () => {
  const code = (document.getElementById('mpMyRoomCode')?.textContent || '').trim();
  if (!code || code.includes('-')) return;
  const title = 'Arcane Cup Match';
  const text = `Join my Arcane Cup Football match! My ID: ${code}`;
  sfx('ui');
  if (window.AndroidShare && typeof window.AndroidShare.share === 'function') {
    window.AndroidShare.share(title, text);
    return;
  }
  if (navigator.share) {
    try { await navigator.share({ title, text }); return; } catch (_) {}
  }
  try { await navigator.clipboard.writeText(text); } catch (_) {}
  const st = document.getElementById('mpRoomHostStatus');
  if (st) st.textContent = `Invite copied! Share ID: ${code}`;
});

const mpJoinCodeInputEl = document.getElementById('mpJoinCodeInput');
if (mpJoinCodeInputEl) mpJoinCodeInputEl.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.keyCode === 13) {
    e.preventDefault();
    mpJoinCodeInputEl.blur();
  }
});

const btnMpJoinRoomEl = document.getElementById('btnMpJoinRoom');
if (btnMpJoinRoomEl) btnMpJoinRoomEl.addEventListener('click', () => {
  const inputEl = document.getElementById('mpJoinCodeInput');
  if (inputEl && typeof inputEl.blur === 'function') inputEl.blur();
  const msgEl = document.getElementById('mpRoomJoinMsg');
  if (!requireMatchEnergy()) return;
  const code = (inputEl?.value || '').trim().toUpperCase();
  if (code.length < 4) {
    if (msgEl) { msgEl.textContent = 'Enter a valid 6-character ID.'; msgEl.classList.add('err'); }
    return;
  }
  if (msgEl) { msgEl.textContent = `Connecting to ${code}...`; msgEl.classList.remove('err'); }
  sfx('ui');
  if (window.ArcaneMP) {
    window.ArcaneMP.joinPrivateRoom({
      code,
      factionId: settings.homeTeam,
      onMatched: (info) => {
        if (msgEl) { msgEl.textContent = 'Connected! Launching match...'; msgEl.classList.remove('err'); }
        showMpVsRevealAndStart(info);
      },
      onError: (err) => {
        if (msgEl) { msgEl.textContent = err; msgEl.classList.add('err'); }
      },
    });
  }
});


let lbScope = 'global';
let lbMetric = 'trophies';
function rankedTrophies() {
  return rankProfile?.rated ? rankProfile.trophies : null;
}

function applyRankProfile(profile) {
  if (typeof profile?.rated !== 'boolean' || !Number.isSafeInteger(profile.trophies) || profile.trophies < 0) return;
  rankProfile = profile;
  rankVersion++;
  rankCheckedAt = Date.now();
  renderCareerCard();
  if (questsTab === 'road' && !overlays.quests.classList.contains('hidden')) renderQuestsUI();
  else updateHubMetaUI();
}

function refreshRankProfile(force = false) {
  const sb = window.ArcaneSupabase;
  if (!sb?.fetchRankedProfile) return;
  if (rankRequest) {
    if (force) rankRequest.then(() => refreshRankProfile(true));
    return;
  }
  if (!force && Date.now() - rankCheckedAt < 15000) return;
  const version = rankVersion;
  rankCheckedAt = Date.now();
  rankRequest = sb.fetchRankedProfile().then((profile) => {
    if (rankVersion === version) applyRankProfile(profile);
  }).catch(() => {
    // Keep the last server-confirmed rating in memory while offline.
  }).finally(() => { rankRequest = null; });
}


let lbReqSeq = 0;

const lbNameForm = document.getElementById('lbNameForm');
lbNameForm?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const input = document.getElementById('lbNameInput');
  const status = document.getElementById('lbNameStatus');
  const name = championName(input.value);
  if (!name) { status.textContent = 'Enter a champion name.'; return; }
  status.textContent = 'Saving…';
  const saved = await saveChampionName(name);
  if (settings.displayName !== name) return;
  status.textContent = saved ? '' : 'Saved on this device. Rankings will update when the name syncs.';
  sfx('rune');
  if (saved) renderLeaderboardUI();
});

async function renderLeaderboardUI() {
  const body = document.getElementById('leaderboardBody');
  const nameIn = document.getElementById('lbNameInput');
  if (!body) return;
  const reqId = ++lbReqSeq;
  if (nameIn && !nameIn.value && settings.displayName) nameIn.value = settings.displayName;
  document.querySelectorAll('#lbScopeSeg button').forEach((b) => b.classList.toggle('on', b.dataset.scope === lbScope));
  document.querySelectorAll('#lbMetricTabs .metaTab').forEach((b) => b.classList.toggle('on', b.dataset.metric === lbMetric));
  body.innerHTML = '<div class="qSub" style="text-align:center;padding:22px">Loading champions...</div>';

  let rows = [];
  let unavailable = false;
  let timer;
  try {
    if (window.ArcaneSupabase?.enabled && typeof window.ArcaneSupabase.fetchLeaderboard === 'function') {
      const fetchP = window.ArcaneSupabase.fetchLeaderboard(lbMetric, lbScope);
      const timeoutP = new Promise((resolve) => { timer = setTimeout(() => { unavailable = true; resolve([]); }, 3800); });
      const res = await Promise.race([fetchP, timeoutP]);
      if (Array.isArray(res)) rows = res;
    } else unavailable = true;
  } catch (_) {
    unavailable = true;
  } finally { clearTimeout(timer); }
  if (reqId !== lbReqSeq) return; // Ignore stale response if user switched tabs

  if (!rows.length) {
    body.innerHTML = `<div class="pvpBox" style="text-align:center;align-items:center;padding:20px 14px">
      <div style="font-size:28px;line-height:1">🏆</div>
      <div class="qTitle">${unavailable ? 'Unable to Reach Leaderboard' : 'No Champions Ranked Yet'}</div>
      <div class="qSub" style="max-width:340px">${unavailable
        ? 'Could not load rankings right now. Check your connection and try again.'
        : 'Finish a ranked Quick Match to claim your spot. AI, friend and Cup matches are unranked.'}</div>
      <button type="button" class="mcBtn equip" style="width:auto;padding:7px 18px;margin-top:4px" id="btnLbRetry">🔄 RETRY</button>
    </div>`;
    const retryBtn = document.getElementById('btnLbRetry');
    if (retryBtn) retryBtn.addEventListener('click', () => { sfx('ui'); renderLeaderboardUI(); });
    return;
  }

  const unit = lbMetric === 'trophies' ? '🏆' : '🔥';
  body.innerHTML = rows.map((r, idx) => {
    const f = Object.hasOwn(FACTIONS, r.faction) ? FACTIONS[r.faction] : FACTIONS.wizards;
    const value = Number(r[lbMetric]) || 0;
    const sign = lbMetric === 'trophies' && lbScope === 'weekly' && value > 0 ? '+' : '';
    return `<div class="lbRow ${r.isMe ? 'me' : ''}">
      <span class="lbRank">#${idx + 1}</span>
      <div class="qInfo">
        <div class="qTitle">${f.icon} <span class="lbPlayerName"></span></div>
        <div class="qSub">${f.short}</div>
      </div>
      <span class="lbVal">${unit} ${sign}${value}</span>
    </div>`;
  }).join('');
  body.querySelectorAll('.lbPlayerName').forEach((el, i) => {
    el.textContent = `${rows[i].name}${rows[i].isMe ? ' (YOU)' : ''}`;
  });
}


function reportRankedResult(matchId, score, finish, rankLine) {
  document.getElementById('btnAgain').textContent = 'FIND NEXT RIVAL';
  window.ArcaneMP?.settleRankedRoom?.(!!finish);
  if (!finish) {
    if (rankLine) rankLine.textContent = 'Ranked result not confirmed · no online trophies awarded';
  } else {
    if (rankLine) rankLine.textContent = 'Confirming ranked result with server…';
    window.ArcaneSupabase?.submitRankedResult?.(matchId, score, finish)?.then((result) => {
      if (result?.status === 'verified') {
        if (mp.rankedId === matchId) applyRankProfile({ rated: true, trophies: result.trophies });
        else refreshRankProfile(true);
      }
      if (!rankLine || mp.rankedId !== matchId || state !== 'ended') return;
      if (result?.status === 'verified') {
        const sign = result.delta >= 0 ? '+' : '';
        rankLine.textContent = `🏆 ${sign}${result.delta} online trophies · ${result.trophies} total`;
      } else if (result?.status === 'pending') rankLine.textContent = 'Result submitted · waiting for your rival to confirm';
      else if (result?.status === 'offline') rankLine.textContent = 'Offline · ranked result will retry when you reconnect';
      else rankLine.textContent = 'Ranked result not confirmed · no online trophies awarded';
    }).catch(() => {
      if (rankLine && mp.rankedId === matchId) rankLine.textContent = 'Unable to confirm ranked result';
    });
  }
}
