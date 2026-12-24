/* Match simulation, AI, shootout, and update flow. */
// ---------------------------------------------------------------- ball logic
function triggerOnFire(teamIdx, reason, fromGoal = false) {
  const dur = activePerk(teamIdx) === 'rune' ? 13.0 : 10.0;
  momentum.onFire[teamIdx] = dur;
  if (teamIdx === localTeam()) matchOnFireCount++;
  crowdCheer = Math.max(crowdCheer, 2.2);
  const label = teamIdx === localTeam() ? `🔥 ON FIRE! (${reason})` : `🔥 RIVAL ON FIRE!`;
  const h = isHorizontalMatch();
  spawnText(h ? 228 : 180, h ? CY : CY - 82, label, '#ff9d3b', 1.5, 17);
  spawnRing(180, CY, '#ff7722', 18, 120, 0.55);
  sfx('swell', 0.9);
  if (teamIdx === localTeam()) {
    buzz([20, 20, 40]);
    if (!fromGoal) announce('onFire', 'hype');
  } else if (!fromGoal && commentator) commentator.say('hype', settings.sound !== false);
}

function giveBall(p, grace) {
  const incomingSp = Math.hypot(ball.vx, ball.vy);
  if (exhibitionMove(p) && p.role === 'gk' && incomingSp > 100 && players[ball.lastTouchIdx]?.team !== p.team) {
    p.saveAnim = 0.32;
    spawnRing(p.x, p.y, TEAMS[p.team].light, 7, 27, 0.28);
  }
  const wasTeamPass = ball.lastPassTeam === p.team && ball.lastTouchIdx !== p.idx;
  ball.owner = p.idx;
  ball.vx = 0; ball.vy = 0; ball.lock = 0;
  clearFlight(ball);
  ball.releasePoint = null;
  ball.lastTouchIdx = p.idx;
  ball.tint = TEAMS[p.team].light;
  ball.trail.length = 0;
  p.grace = grace; p.stealProg = 0; p.kickLock = 0;
  p.receiveT = incomingSp > 75 ? 0.34 : 0;
  if (p.team === 1 && p.role !== 'gk') p.shootCd = Math.max(p.shootCd, 0.5);
  if (state === 'playing' && !tutorial.active) {
    if (wasTeamPass) {
      momentum.passChain[p.team]++;
      momentum.passChain[1 - p.team] = 0;
      if (momentum.passChain[p.team] === 3 && momentum.onFire[p.team] <= 0) {
        triggerOnFire(p.team, '3x PASS COMBO');
      } else if (momentum.passChain[p.team] >= 2 && p.team === 0) {
        spawnText(p.x, p.y - 34, `${momentum.passChain[0]}x COMBO`, '#7affb8', 0.75, 12);
      }
    } else {
      momentum.passChain[1 - p.team] = 0;
    }
    spawnRing(p.x, p.y + 4, TEAMS[p.team].light, 8, 22, 0.28);
  }
}

function releaseBall(p, vx, vy, lock = 0.07) {
  const sp = Math.hypot(vx, vy) || 1;
  ball.owner = null;
  ball.lastTouchIdx = p.idx;
  clearFlight(ball);
  ball.x = clamp(p.x + (vx / sp) * 13, P.x0 + 6, P.x1 - 6);
  ball.y = clamp(p.y + (vy / sp) * 13, P.y0 + 5, P.y1 - 5);
  ball.releasePoint = { x: ball.x, y: ball.y };
  ball.vx = vx; ball.vy = vy; ball.lock = lock;
  ball.tint = TEAMS[p.team].light;
  p.grace = 0; p.stealProg = 0;
}

function stealBall(q, o) {
  ball.owner = q.idx;
  ball.releasePoint = null;
  q.grace = 0.45; q.stealProg = 0; q.kickLock = 0;
  o.stun = Math.max(o.stun, 0.4 * teamFaction(o.team).stunRes * ROLE_STATS[o.role].stunRes); o.stealProg = 0;
  o.hitFlash = 0.24;
  q.mTackles = (q.mTackles || 0) + 1;
  ball.tint = TEAMS[q.team].light;
  stats.tackles[q.team]++;
  hitStop = Math.max(hitStop, 0.048);
  shake = Math.max(shake, 0.22);
  if (o.idx === controlled && charging) { charging = false; charge = 0; }
  if (q.team === 1) spawnText(q.x, q.y - 36, 'TACKLE!', TEAMS[1].light, 0.8, 13);
  else spawnText(q.x, q.y - 36, 'STEAL!', TEAMS[0].light, 0.8, 13);
  spawnBurst(ball.x, ball.y, TEAMS[q.team].light, 6, 100);
  sfx('steal'); buzz(12);
  if (commentator) commentator.say('tackle', settings.sound !== false);
}

function addTrail(x, y) {
  const tr = ball.trail;
  if (tr.length && dist(tr[tr.length - 1].x, tr[tr.length - 1].y, x, y) < 7) return;
  tr.push({ x, y, life: 0.34 });
  if (tr.length > 14) tr.shift();
}

// ---- Loose-ball physics. The live match, the host's replay of an online guest's kick
// and the guest's own prediction all use these steps, so a shot ends the same way on
// every screen. Outcomes depend only on the ball and the players, never on chance.
const POST_R = 3;
const BLOCK_SPEED = 230;   // faster shots bounce off a body instead of sticking to it
const OVERHIT = 0.94;      // charging past this lifts the ball toward the crossbar
const BAR_HEIGHT = 0.85;

function clearFlight(b) {
  b.curve = 0; b.superShot = 0; b.lastPassTeam = -1;
  b.lift = 0; b.air = 0; b.z = 0; b.noTouch = -1; b.noTouchT = 0;
}

function moveLoose(b, dt) {
  if (b.curve) {
    const len = Math.hypot(b.vx, b.vy) || 1, vx = b.vx, vy = b.vy;
    if (b.superShot > 0 || factionMovesActive()) {
      b.vx -= (vy / len) * b.curve * dt;
      b.vy += (vx / len) * b.curve * dt;
    }
    if (factionMovesActive() && b.superShot <= 0) b.curve *= Math.exp(-3.2 * dt);
  }
  b.superShot = Math.max(0, b.superShot - dt);
  b.noTouchT = Math.max(0, b.noTouchT - dt);
  b.air += dt;
  b.z = b.lift > 0 ? b.lift * Math.max(0, Math.sin(Math.PI * Math.min(1, b.air / 0.64))) : 0;
  b.x += b.vx * dt;
  b.y += b.vy * dt;
}

function dragLoose(b, dt) {
  let rate = curStage().id === 'frost' ? 0.85 : 1.45;
  const patch = stageEvent.active;
  if (patch && patch.type === 'frost' && dist(b.x, b.y, patch.x, patch.y) < patch.r) rate = 0.25;
  const drag = Math.exp(-rate * dt);
  b.vx *= drag; b.vy *= drag;
}

// Sweep the step against the four posts so a fast ball cannot pass through one.
function hitPost(b, px, py, br) {
  const reach = POST_R + br;
  for (const gy of [P.y0, P.y1]) {
    if (Math.min(Math.abs(py - gy), Math.abs(b.y - gy)) > reach + 30) continue;
    for (const gx of [GX0, GX1]) {
      const dx = b.x - px, dy = b.y - py, fx = px - gx, fy = py - gy;
      const a = dx * dx + dy * dy, half = fx * dx + fy * dy, c = fx * fx + fy * fy - reach * reach;
      if (a < 1e-6 || half >= 0) continue;
      const root = half * half - a * c;
      if (root < 0) continue;
      const t = c <= 0 ? 0 : (-half - Math.sqrt(root)) / a;
      if (t > 1) continue;
      const x = px + dx * t, y = py + dy * t, d = Math.hypot(x - gx, y - gy) || 1;
      const nx = (x - gx) / d, ny = (y - gy) / d, into = b.vx * nx + b.vy * ny;
      if (into >= 0) continue;
      b.x = gx + nx * (reach + 0.1); b.y = gy + ny * (reach + 0.1);
      b.vx = (b.vx - 2 * into * nx) * 0.72; b.vy = (b.vy - 2 * into * ny) * 0.72;
      b.curve = 0; b.lastPassTeam = -1;
      return -into > 60 ? { hit: 'post', by: -1, x: gx, y: gy } : null;
    }
  }
  return null;
}

// A keeper holds a comfortable shot. A fast or well-placed one is pushed wide with
// the fingertips, or spilled in front of goal when it comes straight at the body.
function keeperTouch(b, i, q) {
  const p = players[i], speed = Math.hypot(b.vx, b.vy) || 1;
  const rx = b.x - q.x, ry = b.y - q.y;
  if (tutorial.active || b.lastPassTeam >= 0 || players[b.lastTouchIdx]?.team === p.team || rx * b.vx + ry * b.vy > 0) return { caught: i };
  const miss = Math.abs(rx * b.vy - ry * b.vx) / speed;
  const hard = (speed - 130) / 230 + 0.4 * miss / 14.5 + (b.superShot > 0 ? 0.3 : 0);
  if (hard < 0.5) return { caught: i };
  const passX = rx + (Math.abs(b.vy) > 1 ? b.vx / Math.abs(b.vy) * Math.abs(ry) : 0);
  const side = Math.sign(passX) || 1, out = TEAMS[p.team].dir;
  const wide = miss > 5, ev = { hit: wide ? 'parry' : 'fumble', by: i, x: b.x, y: b.y };
  clearFlight(b);
  b.vx = side * (wide ? clamp(speed * 0.45, 110, 190) : clamp(speed * 0.12, 18, 50));
  b.vy = out * (wide ? clamp(speed * 0.22, 45, 95) : clamp(speed * 0.3, 70, 120));
  b.lastTouchIdx = i; b.lock = 0.06;
  b.noTouch = i; b.noTouchT = 0.5; // the keeper is on the ground for a moment
  return ev;
}

// Walls, goal frame and players. `spots` says where everybody is for this flight.
function resolveLoose(b, px, py, spots, skip = -1) {
  const br = settings.arcadeMod === 'giant_ball' ? 9.5 : 5;
  const post = tutorial.active ? null : hitPost(b, px, py, br);
  if (post) return post;
  if (b.x < P.x0 + br) { b.x = P.x0 + br; b.vx = Math.abs(b.vx) * 0.62; }
  if (b.x > P.x1 - br) { b.x = P.x1 - br; b.vx = -Math.abs(b.vx) * 0.62; }
  const inMouth = b.x > GX0 + 4 && b.x < GX1 - 4;
  for (const side of [0, 1]) {
    const line = side ? P.y1 : P.y0, out = side ? 1 : -1;
    const past = (b.y - line) * out;
    if (past <= -br) continue;
    if (!inMouth) { b.y = line - out * br; b.vy = -out * Math.abs(b.vy) * 0.62; continue; }
    if (past > 0 && (py - line) * out <= 0 && b.z > BAR_HEIGHT) {
      const x = b.x;
      clearFlight(b);
      b.y = line - out * br; b.vy = -out * Math.abs(b.vy) * 0.5; b.vx *= 0.7;
      return { hit: 'bar', by: -1, x, y: line };
    }
    if (past > 4) return { goal: side };
  }
  if (b.lock > 0) return null;
  const speed = Math.hypot(b.vx, b.vy);
  const shot = speed > BLOCK_SPEED && b.lastPassTeam < 0 && !tutorial.active;
  let best = -1, near = 1e9;
  spots.forEach((q, i) => {
    if (!q.free || i === skip || (i === b.noTouch && b.noTouchT > 0)) return;
    const d = dist(q.x, q.y, b.x, b.y);
    if (shot && players[i].role !== 'gk') {
      // Team-mates let a shot through; opponents only stop it with their body.
      if (d >= 11 || players[b.lastTouchIdx]?.team === players[i].team) return;
      if ((b.x - q.x) * b.vx + (b.y - q.y) * b.vy >= 0) return;
    }
    if (d < 14.5 && d < near) { near = d; best = i; }
  });
  if (best < 0) return null;
  if (players[best].role === 'gk') return keeperTouch(b, best, spots[best]);
  if (!shot) return { caught: best };
  const q = spots[best], nx = (b.x - q.x) / (near || 1), ny = (b.y - q.y) / (near || 1);
  const into = b.vx * nx + b.vy * ny, ev = { hit: 'block', by: best, x: b.x, y: b.y };
  clearFlight(b);
  b.vx = (b.vx - 1.7 * into * nx) * 0.45; b.vy = (b.vy - 1.7 * into * ny) * 0.45;
  b.lastTouchIdx = best; b.lock = 0.05;
  b.noTouch = best; b.noTouchT = 0.2;
  return ev;
}

const BALL_FX = {
  post: ['OFF THE POST!', '#ffe9a8'], bar: ['CROSSBAR!', '#ffe9a8'],
  parry: ['WHAT A SAVE!', null], fumble: ['SPILLED!', '#ffb27a'], block: ['BLOCKED!', null],
  ward: ['', null], brace: ['BLOCK!', null], intercept: ['INTERCEPT!', null],
};
// The two screens may differ on how a keeper stopped it; either way it is one save.
function fxGroup(kind) { return kind === 'parry' || kind === 'fumble' ? 'save' : kind; }
// Text, sound and pose for something the ball just hit. The host also tells the
// guest, who skips anything their own predicted shot has already shown.
function ballFx(kind, by, x, y) {
  const fx = BALL_FX[kind];
  if (!fx) return;
  const p = players[by], keeper = kind === 'parry' || kind === 'fumble', frame = kind === 'post' || kind === 'bar';
  const color = fx[1] ?? EXHIBITION_MOVES[p?.kind]?.accent ?? TEAMS[p?.team ?? 0].light;
  if (keeper && p) p.saveAnim = 0.42;
  if (fx[0]) {
    // Keep the callout on the pitch, clear of the goal and the buttons beside it.
    const h = isHorizontalMatch(), tx = p ? p.x : x, ty = p ? p.y : y;
    spawnText(tx - (h ? 34 : 0), clamp(ty - (h ? 0 : 36), P.y0 + 78, P.y1 - 78), fx[0], color, frame || keeper ? 1 : 0.65, frame || keeper ? 15 : 12);
  }
  spawnRing(x, y, color, 6, frame ? 34 : 26, 0.33);
  if (frame || keeper) {
    spawnBurst(x, y, color, 10, 150);
    crowdCheer = Math.max(crowdCheer, 0.9);
    shake = Math.max(shake, frame ? 0.34 : 0.2);
    hitStop = Math.max(hitStop, 0.035);
    sfx(frame ? 'post' : 'save');
    sfx('swell', 0.6);
    if (commentator) commentator.say('hype', settings.sound !== false);
  } else sfx('steal');
  if (mpIsHost() && window.ArcaneMP) window.ArcaneMP.sendEvent({ type: 'hit', k: kind, by, x: Math.round(x), y: Math.round(y) });
  if (mpIsGuest()) mp.sync.fxAt[fxGroup(kind)] = mpNow();
}

function liveSpots() {
  return players.map((p) => ({ x: p.x, y: p.y, free: p.stun <= 0 && p.kickLock <= 0, guard: guardOf(p) }));
}

function superSparks(dt) {
  if (!(ball.superShot > 0) || Math.random() >= dt * 48) return;
  particles.push({ ring: false, x: ball.x + rand(-4, 4), y: ball.y + rand(-4, 4), vx: -ball.vx * 0.14 + rand(-24, 24), vy: -ball.vy * 0.14 + rand(-24, 24), life: 0.32, max: 0.32, size: 2.6, color: Math.random() < 0.5 ? '#ff7722' : '#ffe588' });
}

function updateBall(dt) {
  ball.lock = Math.max(0, ball.lock - dt);

  if (ball.owner !== null) {
    const o = players[ball.owner];
    stats.poss[o.team] += dt;
    o.grace = Math.max(0, o.grace - dt);
    const bx = clamp(o.x + o.fx * 12, P.x0 + 4, P.x1 - 4);
    const by = clamp(o.y + o.fy * 12, P.y0 + 3, P.y1 - 3);
    ball.x = lerp(ball.x, bx, 0.65);
    ball.y = lerp(ball.y, by, 0.65);
    ball.vx = ball.vy = 0;
    addTrail(o.x, o.y);

    // steal attempts by opponents in reach (unstoppable charge is immune to steals)
    if (o.unstoppable <= 0) {
      for (const q of players) {
        if (q.team === o.team || q.stun > 0) continue;
        const d = dist(q.x, q.y, ball.x, ball.y);
        const reach = ROLE_STATS[q.role].tackleRad || (q.role === 'gk' ? 14.5 : 16);
        if (d < reach && o.grace <= 0) {
          q.stealProg += dt;
          const need = q.role === 'gk' ? 0.2 : q.team === 1 ? diff().aiSteal : 0.32;
          if (q.stealProg >= need) { stealBall(q, o); break; }
        } else {
          q.stealProg = Math.max(0, q.stealProg - dt * 2.5);
        }
      }
    }
    return;
  }

  // free ball
  superSparks(dt);
  if (Math.hypot(ball.vx, ball.vy) > 45) addTrail(ball.x, ball.y); else ball.trail.length = 0;
  const prevX = ball.x, prevY = ball.y;
  moveLoose(ball, dt);
  if (factionMovesActive() && checkExhibitionBallDefense(prevX, prevY)) return;
  dragLoose(ball, dt);
  const ev = resolveLoose(ball, prevX, prevY, liveSpots());
  if (!ev) return;
  if (ev.goal !== undefined) scoreGoal(ev.goal);
  else if (ev.caught !== undefined) giveBall(players[ev.caught], 0.4);
  else ballFx(ev.hit, ev.by, ev.x, ev.y);
}

function scoreGoal(teamIdx) {
  if (tutorial.active) {
    if (teamIdx !== 0) {
      // Never let tutorial end on an own-goal; reset ball for player
      setupTutorialStep(tutorial.step);
      return;
    }
    scores[0]++;
    state = 'goal';
    goalTimer = 1.85;
    hitStop = 0.065;
    crowdCheer = 2.4;
    shake = 1; flash = 0.8;
    charging = false; charge = 0;
    const gx = clamp(ball.x, GX0 + 12, GX1 - 12);
    const gy = clamp(ball.y, P.y0 - 8, P.y1 + 8);
    goalCam.x = clamp(gx, 90, W - 90);
    goalCam.y = clamp(gy, 110, H - 110);
    goalCam.zoom = 1;
    spawnBurst(gx, gy, '#ffe588', 36, 260);
    spawnBurst(gx, gy, TEAMS[0].light, 22, 200);
    spawnText(180, CY - 46, 'TRAINING COMPLETE!', '#ffe588', 1.8, 22);
    sfx('win');
    buzz([35, 35, 80]);
    elScore.textContent = `${scores[0]} - ${scores[1]}`;
    tutorial.step = 5;
    renderFtueUI();
    settings.ftueDone = true;
    saveSettings();
    trackEvent('ftue_complete', { homeTeam: settings.homeTeam }, 'onboarding', 'ftue');
    updateHUD();
    return;
  }
  scores[teamIdx]++;
  aiTelegraph = null;
  const wasSuper = ball.superShot > 0;
  const scorer = ball.lastTouchIdx >= 0 ? players[ball.lastTouchIdx] : null;
  if (scorer && scorer.team === teamIdx) scorer.mGoals = (scorer.mGoals || 0) + 1;
  momentum.passChain[0] = 0; momentum.passChain[1] = 0;
  const shotDistance = ball.releasePoint ? dist(ball.releasePoint.x, ball.releasePoint.y, ball.x, ball.y) : 0;
  saveGoalHighlight(teamIdx, overtime, wasSuper, shotDistance);
  const gx = clamp(ball.x, GX0 + 12, GX1 - 12);
  const gy = clamp(ball.y, P.y0 - 8, P.y1 + 8);
  hitStop = wasSuper ? 0.085 : 0.065;
  if (mpIsHost() && window.ArcaneMP) {
    mp.goalPayload = {
      type: 'goal',
      r: mp.round,
      teamIdx,
      scores: [scores[0], scores[1]],
      overtime,
      wasSuper,
      shotDistance,
      gx,
      gy,
    };
    window.ArcaneMP.sendEvent(mp.goalPayload);
  }
  celebrateGoal(teamIdx, gx, gy, wasSuper, overtime);
}

// Goal camera, shake, effects and sound. The host and the online guest both run
// this, so a goal looks the same on either screen.
function celebrateGoal(teamIdx, gx, gy, wasSuper, golden) {
  lastScoringTeam = teamIdx;
  momentum.streakGoals[teamIdx]++;
  momentum.streakGoals[1 - teamIdx] = 0;
  state = 'goal';
  goalTimer = 0.85;
  showStagePill(2.8);
  crowdCheer = 2.6;
  shake = 1; flash = 0.8;
  lastConceded = 1 - teamIdx;
  charging = false; charge = 0;
  goalCam.x = clamp(gx, 90, W - 90);
  goalCam.y = clamp(gy, 110, H - 110);
  goalCam.zoom = 1;
  spawnBurst(gx, gy, TEAMS[teamIdx].light, 32, 260);
  spawnBurst(gx, gy, '#ffe9a8', 18, 190);
  spawnBurst(gx, gy, '#ffffff', 12, 140);
  const fx = (teamIdx === localTeam() && meta && meta.unlockedGoalFx.includes(settings.goalFx)) ? settings.goalFx : 'classic';
  if (fx === 'lightning') {
    for (let i = 0; i < 4; i++) {
      lightningArcs.push({ x1: gx + rand(-55, 55), y1: gy - 120, x2: gx + rand(-18, 18), y2: gy, color: '#7ec8ff', life: 0.65, max: 0.65 });
    }
    spawnRing(gx, gy, '#7ec8ff', 14, 130, 0.55);
  } else if (fx === 'meteor') {
    spawnRing(gx, gy, '#ff6a1a', 10, 140, 0.6);
    spawnBurst(gx, gy, '#ff6a1a', 38, 310);
    spawnBurst(gx, gy, '#ffe066', 24, 240);
  } else if (fx === 'confetti') {
    const cols = ['#ff5252', '#ffe588', '#7affb8', '#7ec8ff', '#e37bff'];
    for (const c of cols) spawnBurst(gx + rand(-24, 24), gy, c, 12, 250);
  }
  const banner = golden ? 'GOLDEN GOAL!' : (wasSuper ? 'SUPER GOAL!' : 'GOAL!');
  const h = isHorizontalMatch();
  spawnText(h ? 156 : 180, h ? CY : CY - 46, banner, wasSuper ? '#ffaa44' : TEAMS[teamIdx].light, 1.85, golden ? 25 : 30);
  const isStreakGoal = momentum.streakGoals[teamIdx] >= 2;
  announce(golden ? 'goldenGoal' : wasSuper ? 'superGoal' : 'goal', 'goal', isStreakGoal && teamIdx === localTeam());
  if (isStreakGoal) {
    triggerOnFire(teamIdx, `${momentum.streakGoals[teamIdx]} GOAL STREAK`, true);
  }
  sfx('goal');
  if (stadiumAudio) stadiumAudio.cheerGoal();
  buzz([35, 35, 80]);
  elScore.textContent = `${scores[0]} - ${scores[1]}`;
  elScore.classList.remove('pop');
  void elScore.offsetWidth;
  elScore.classList.add('pop');
  updateHUD();
}


// ---------------------------------------------------------------- Exhibition moves
function windupExhibitionShot(p, aim, release) {
  const { shotWindup } = exhibitionMove(p);
  p.signature = { kind: 'shot', time: 0, windup: shotWindup, active: 0.08, recovery: 0.14, ...aim, release };
  p.fx = aim.ax; p.fy = aim.ay;
}

function startExhibitionDefense(p, dx, dy) {
  const move = exhibitionMove(p);
  if (!move || p.signature || p.dashCd > 0 || p.stun > 0 || p.role === 'gk') return;
  const d = Math.hypot(dx, dy);
  const ax = d > 0.01 ? dx / d : 0, ay = d > 0.01 ? dy / d : TEAMS[p.team].dir;
  const reach = move.reach + (p.role === 'def' ? 4 : 0);
  p.signature = { kind: move.defense, time: 0, windup: move.windup, active: move.active, recovery: move.recovery, ax, ay, reach };
  p.fx = ax; p.fy = ay;
  p.dashCd = move.cooldown;
  spawnRing(p.x + ax * 14, p.y + ay * 14, move.accent ?? TEAMS[p.team].light, 5, reach * 0.65, move.windup);
  sfx('dash');
  if (isLocalSide(p)) buzz(10);
}

function signatureActive(action) {
  return action.time >= action.windup && action.time < action.windup + action.active;
}

function updateExhibitionAction(p, dt) {
  const action = p.signature;
  if (!action) return false;
  if (p.stun > 0 || (action.kind === 'shot' && action.release && ball.owner !== p.idx)) {
    p.signature = null;
    return false;
  }
  action.time += dt;
  if (action.time >= action.windup + action.active + action.recovery) {
    p.signature = null;
    return false;
  }
  if (action.kind === 'shot' && action.release && action.time >= action.windup) {
    const release = action.release;
    action.release = null;
    release();
  }
  const active = signatureActive(action);
  const move = exhibitionMove(p);
  // Online, only the host decides who wins the ball.
  if (action.kind === 'hook' && !mpIsGuest() && active && !action.connected && ball.owner === null && ball.lock <= 0) {
    const dx = ball.x - p.x, dy = ball.y - p.y, distance = Math.hypot(dx, dy);
    if (distance <= action.reach && dx * action.ax + dy * action.ay >= distance * 0.7) {
      action.connected = true;
      spawnRing(ball.x, ball.y, move?.accent ?? '#e37bff', 5, 23, 0.3);
      giveBall(p, 0.38);
      // Bring the ball to the hook's visible contact point rather than letting it slide across the pitch.
      ball.x = p.x + action.ax * 10; ball.y = p.y + action.ay * 10;
      p.receiveT = 0;
      sfx('steal');
    }
  }
  const speed = !active ? 0 : action.kind === 'hook' ? (move?.hookSpeed ?? 128) : (move?.dashSpeed ?? 0);
  if (action.kind === 'intercept') {
    action.fromX = p.x;
    action.fromY = p.y;
  }
  p.vx = action.ax * speed; p.vy = action.ay * speed;
  movePlayer(p, dt);
  return true;
}

function guardOf(p) {
  const a = p.signature;
  return a && !a.connected && p.stun <= 0 && (a.kind === 'ward' || a.kind === 'brace') && signatureActive(a) ? a : null;
}

// Turn the ball away from a raised ward or braced body, if this step crossed its face.
function guardBlock(b, prevX, prevY, q, a, by) {
  const before = (prevX - q.x) * a.ax + (prevY - q.y) * a.ay;
  const after = (b.x - q.x) * a.ax + (b.y - q.y) * a.ay;
  const face = 19;
  if (before < face || after >= face) return null;
  const t = (before - face) / (before - after);
  const x = lerp(prevX, b.x, t), y = lerp(prevY, b.y, t);
  const side = (y - q.y) * a.ax - (x - q.x) * a.ay;
  if (Math.abs(side) > a.reach) return null;
  const approach = b.vx * a.ax + b.vy * a.ay;
  b.x = x + a.ax * 2; b.y = y + a.ay * 2;
  if (a.kind === 'brace') {
    // A body block absorbs the shot and spills a loose ball to the side.
    const lateral = a.ax * b.vy - a.ay * b.vx;
    const spill = clamp(Math.abs(approach) * 0.24, 35, 92) * (Math.sign(side) || Math.sign(lateral) || 1);
    b.vx = -a.ay * spill - a.ax * approach * 0.16;
    b.vy = a.ax * spill - a.ay * approach * 0.16;
  } else {
    b.vx = (b.vx - 2 * approach * a.ax) * 0.6;
    b.vy = (b.vy - 2 * approach * a.ay) * 0.6;
  }
  clearFlight(b);
  b.lastTouchIdx = by; b.releasePoint = { x, y };
  return { hit: a.kind, by, x, y };
}

function checkExhibitionBallDefense(prevX, prevY) {
  for (const p of players) {
    const a = p.signature;
    if (p.stun > 0 || !a || a.connected || !signatureActive(a) || players[ball.lastTouchIdx]?.team === p.team) continue;
    if (a.kind === 'intercept') {
      if (ball.lock > 0 || ball.lastPassTeam !== 1 - p.team) continue;
      // Sweep in player-relative coordinates so an incoming pass can't tunnel
      // through the Elf when both the player and ball move on the same tick.
      const rx = prevX - (a.fromX ?? p.x), ry = prevY - (a.fromY ?? p.y);
      const dx = ball.x - p.x - rx, dy = ball.y - p.y - ry;
      const t = clamp(-(rx * dx + ry * dy) / (dx * dx + dy * dy || 1), 0, 1);
      const x = rx + dx * t, y = ry + dy * t;
      if (x * x + y * y > a.reach * a.reach || x * a.ax + y * a.ay < -5) continue;
      a.connected = true;
      giveBall(p, 0.34);
      ball.x = p.x + a.ax * 10; ball.y = p.y + a.ay * 10;
      p.receiveT = 0;
      p.mTackles = (p.mTackles || 0) + 1;
      stats.tackles[p.team]++;
      ballFx('intercept', p.idx, p.x, p.y);
      return true;
    }
    if (!guardOf(p)) continue;
    const ev = guardBlock(ball, prevX, prevY, p, a, p.idx);
    if (!ev) continue;
    ball.tint = TEAMS[p.team].light;
    a.connected = true;
    ballFx(ev.hit, p.idx, ev.x, ev.y);
    return;
  }
}

function exhibitionAIDefense(p) {
  if (p.signature || p.dashCd > 0 || aiTelegraph?.caster === p || ball.owner !== null || players[ball.lastTouchIdx]?.team === p.team) return;
  const move = exhibitionMove(p);
  if (!move) return;
  const dx = ball.x - p.x, dy = ball.y - p.y;
  const d = Math.hypot(dx, dy);
  const speed = Math.hypot(ball.vx, ball.vy);
  if (move.defense === 'ward' && d >= 32 && d <= 82 && speed > 115 && dx * ball.vx + dy * ball.vy < -d * speed * 0.84) {
    startExhibitionDefense(p, dx, dy);
  } else if (move.defense === 'hook' && d >= 19 && d <= move.reach - 5 && speed < 145 && ball.lock <= 0) {
    startExhibitionDefense(p, dx + ball.vx * move.windup, dy + ball.vy * move.windup);
  } else if (move.defense === 'intercept' && ball.lastPassTeam === 1 - p.team && speed > 105 && d >= 32 && d <= 82) {
    const t = move.windup + move.active * 0.6;
    const x = dx + ball.vx * t, y = dy + ball.vy * t;
    const range = move.reach + move.dashSpeed * (t - move.windup);
    if (Math.hypot(x, y) <= range && dx * ball.vx + dy * ball.vy < 0) startExhibitionDefense(p, x, y);
  } else if (move.defense === 'brace' && speed > 170 && d <= 130 && dx * ball.vx + dy * ball.vy < -d * speed * 0.85) {
    const timeToFace = (d - 19) / speed;
    if (timeToFace >= move.windup && timeToFace < move.windup + move.active * 0.65) startExhibitionDefense(p, dx, dy);
  }
}

function setRunVelocity(p, vx, vy, dt) {
  const move = mpIsLive() ? null : exhibitionMove(p); // online, both players run with the same response
  const rate = vx === 0 && vy === 0 ? (move?.stop ?? move?.brake) : move?.brake;
  const blend = rate && p.dashTime <= 0 ? 1 - Math.exp(-rate * dt) : 1;
  p.vx = lerp(p.vx, vx, blend);
  p.vy = lerp(p.vy, vy, blend);
}

// ---------------------------------------------------------------- AI
function aiShoot(p, boost = 1, windupAim = null) {
  const goalY = TEAMS[p.team].foil;
  const spread = boost < 1 ? 0.55 : 0.42;
  const move = exhibitionMove(p);
  if (move && !windupAim && aiTelegraph?.caster === p) return;
  const aimX = windupAim?.target ?? (180 + (Math.random() * 2 - 1) * GOAL_W * spread);
  const dx = aimX - ball.x, dy = goalY - ball.y;
  const d = Math.hypot(dx, dy) || 1;
  if (move && !windupAim) {
    windupExhibitionShot(p, { ax: dx / d, ay: dy / d }, () => aiShoot(p, boost, { target: aimX }));
    return;
  }
  stats.shots[p.team]++;
  const aiMul = p.team === 1 ? diff().aiShoot : 1;
  const sp = clamp(200 + d * 0.5, 215, 335) * boost * aiMul * ROLE_STATS[p.role].shot * (move?.shotSpeed ?? 1);
  p.fx = dx / d; p.fy = dy / d;
  releaseBall(p, dx / d * sp, dy / d * sp, 0.08);
  if (move) {
    if (move.bend) ball.curve = move.bend * (dx * -dy >= 0 ? -0.65 : 0.65);
    if (move.accent) ball.tint = teamFaction(p.team).light;
    p.kickAnim = 0.22;
  }
  if (!tutorial.active && Math.random() < 0.07) ball.lift = 1; // now and then one is overhit
  p.kickLock = 0.45;
  p.shootCd = Math.max(p.shootCd, 0.9);
  spawnBurst(ball.x, ball.y, TEAMS[p.team].light, 7, 130);
}

function gkBrain(p, dt) {
  const team = TEAMS[p.team];
  const lineY = team.ownGoalY;
  const inY = p.team === 0 ? -1 : 1;
  const homeY = lineY + inY * 12;
  let tx = clamp(ball.x, GX0 + 8, GX1 - 8);
  let ty = homeY;

  const inBox = Math.abs(ball.x - 180) < 92 && Math.abs(ball.y - lineY) < 80;
  if (ball.owner !== p.idx && inBox) {
    const mine = ball.owner !== null && players[ball.owner].team === p.team;
    if (!mine && dist(p.x, p.y, ball.x, ball.y) < 64) {
      tx = ball.x;
      ty = clamp(ball.y + ball.vy * 0.1, Math.min(homeY, lineY + inY * 58), Math.max(homeY, lineY + inY * 58));
    }
  }
  const dx = tx - p.x, dy = ty - p.y, dd = Math.hypot(dx, dy);
  const sp = p.team === 1 ? diff().gkSpeed : 78;
  if (dd > 2) {
    const k = Math.min(sp, dd * 6);
    p.vx = dx / dd * k; p.vy = dy / dd * k;
  } else { p.vx = 0; p.vy = 0; }

  if (ball.owner === p.idx) {
    p.holdT += dt;
    if (p.holdT > 0.45) {
      p.holdT = 0;
      // Pick the most open teammate (and let the human steer GK distribution with the stick)
      let bestMate = null, bestScore = -1e9;
      const steer = p.team === 0 && input.mag > 0.25;
      const im = Math.hypot(input.x, input.y) || 1;
      for (const m of players) {
        if (m.team !== p.team || m.role === 'gk' || m.stun > 0) continue;
        let minOpp = 1e9;
        for (const o of players) {
          if (o.team === p.team || o.stun > 0) continue;
          const od = dist(m.x, m.y, o.x, o.y);
          if (od < minOpp) minOpp = od;
        }
        let sc = Math.min(minOpp, 110) * 1.4 + (m.y - p.y) * team.dir * 0.22;
        if (steer) {
          const dx = m.x - p.x, dy = m.y - p.y, dm = Math.hypot(dx, dy) || 1;
          const align = (dx * input.x + dy * input.y) / (dm * im);
          sc += align * 130;
        }
        if (sc > bestScore) { bestScore = sc; bestMate = m; }
      }
      if (bestMate) {
        passTo(p, bestMate, true);
        p.kickLock = 0.5;
        if (p.team === 0) {
          controlled = bestMate.idx;
          manualControlLock = 1.5;
          spawnRing(bestMate.x, bestMate.y + 4, TEAMS[0].light, 8, 26, 0.3);
        }
      } else {
        p.fy = team.dir; p.fx = 0;
        releaseBall(p, rand(-70, 70), team.dir * 285, 0.35);
        p.kickLock = 0.5;
        spawnBurst(ball.x, ball.y, TEAMS[p.team].light, 6, 110);
        sfx('kick');
      }
    }
  } else {
    p.holdT = 0;
  }
}

function movePlayer(p, dt) {
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.x = clamp(p.x, P.x0 + R, P.x1 - R);
  p.y = clamp(p.y, P.y0 + R, P.y1 - R);
  const sp = Math.hypot(p.vx, p.vy);
  p.moving = sp;
  if (sp > 12) { p.fx = p.vx / sp; p.fy = p.vy / sp; }
  updateRunPose(p, dt);
}

function updateRunPose(p, dt) {
  p.stride += p.moving * dt * (EXHIBITION_MOVES[p.kind]?.stride ?? (p.kind === 'wizard' ? 0.085 : 0.054));
  updateFacing(p, dt);
}

// Which way the sprite looks (+1 = toward team 1's goal). Off the ball, short
// shuffles back into position are backpedals facing the play; only a sustained
// run may turn a player away from the ball.
function updateFacing(p, dt) {
  if (p.role === 'gk') { p.facing = -TEAMS[p.team].dir; return; }
  const human = p.idx === controlled || (mpIsHost() && p.idx === mp.guestControlled);
  const runFacing = Math.abs(p.fy) > 0.24 ? -Math.sign(p.fy) : p.facing;
  const ballFacing = Math.abs(ball.y - p.y) > 10 ? -Math.sign(ball.y - p.y) : p.facing;
  const committed = ball.owner === p.idx || p.dashTime > 0 || p.signature || (human && p.moving > 12);
  p.awayT = runFacing !== ballFacing && p.moving > 45 ? (p.awayT || 0) + dt : 0;
  p.facing = committed || p.awayT > 0.45 ? runFacing : ballFacing;
}

function separatePlayers() {
  for (let i = 0; i < players.length; i++) {
    for (let j = i + 1; j < players.length; j++) {
      const a = players[i], b = players[j];
      let dx = b.x - a.x, dy = b.y - a.y;
      let d = Math.hypot(dx, dy);
      const min = 15;
      if (d < min) {
        if (d < 0.001) { dx = 1; dy = 0; d = 1; }
        const push = (min - d) * 0.3;
        dx /= d; dy /= d;
        a.x -= dx * push; a.y -= dy * push;
        b.x += dx * push; b.y += dy * push;
      }
    }
  }
  for (const p of players) {
    if (settings.arcadeMod === 'no_gk' && p.role === 'gk') continue;
    p.x = clamp(p.x, P.x0 + R, P.x1 - R);
    p.y = clamp(p.y, P.y0 + R, P.y1 - R);
  }
}

// Shared by the host's simulation and the guest's prediction; they must agree.
function guestRunSpeed(p, chillMul) {
  let sp = BASE_SPEED * teamFaction(1).speed * ROLE_STATS[p.role].speed * curStage().playerGlide * chillMul;
  if (ball.owner === p.idx) sp *= 1.05;
  if (p.speedBoost > 0) sp *= 1.3;
  if (momentum.onFire[1] > 0) sp *= 1.10;
  if (p.unstoppable > 0) sp *= 1.2;
  if (p.dashTime > 0) sp *= 2.05;
  return sp;
}

function chillMultiplier(p) {
  let chillMul = 1;
  if (p.unstoppable <= 0) {
    for (const z of zones) {
      if (z.kind !== 'shield' && z.team !== p.team && dist(p.x, p.y, z.x, z.y) < z.r) { chillMul = 0.58; break; }
    }
  }
  if (stageEvent.active && stageEvent.active.type === 'frost' && dist(p.x, p.y, stageEvent.active.x, stageEvent.active.y) < stageEvent.active.r) {
    chillMul *= 1.22;
  }
  return chillMul;
}

function updatePlayers(dt) {
  if (manualControlLock > 0) manualControlLock = Math.max(0, manualControlLock - dt);
  controlled = pickControlled();

  // chaser per team (team that does not own the ball)
  const chaser = [-1, -1];
  const presser = [-1, -1]; // a second player joins the hunt when the faction presses
  for (let t = 0; t < 2; t++) {
    if (ball.owner !== null && players[ball.owner].team === t) continue;
    let best = -1, bd = 1e9, second = -1, sd = 1e9;
    for (let s = 1; s < teamN(); s++) {
      const p = players[t * teamN() + s];
      if (p.stun > 0) continue;
      const d = dist(p.x, p.y, ball.x, ball.y) + Math.abs(p.homeX - 180) * 0.04;
      if (d < bd) { sd = bd; second = best; bd = d; best = p.idx; }
      else if (d < sd) { sd = d; second = p.idx; }
    }
    chaser[t] = best;
    const range = (t === 1 && !mpIsLive() ? diff().pressDist : DIFF.normal.pressDist) * aiStyle(t).press;
    if (ball.owner !== null && !tutorial.active && sd < range) presser[t] = second;
  }

  for (const p of players) {
    p.dashCd = Math.max(0, p.dashCd - dt);
    p.dashTime = Math.max(0, p.dashTime - dt);
    p.kickLock = Math.max(0, p.kickLock - dt);
    p.speedBoost = Math.max(0, p.speedBoost - dt);
    p.powerBoost = Math.max(0, p.powerBoost - dt);
    p.unstoppable = Math.max(0, p.unstoppable - dt);
    p.receiveT = Math.max(0, p.receiveT - dt);
    p.shootCd = Math.max(0, p.shootCd - dt);
    p.kickAnim = Math.max(0, (p.kickAnim || 0) - dt);
    p.hitFlash = Math.max(0, (p.hitFlash || 0) - dt);
    if (factionMovesActive()) {
      p.saveAnim = Math.max(0, p.saveAnim - dt);
      const human = p.idx === controlled || (mpIsHost() && p.idx === mp.guestControlled);
      if (p.role !== 'gk' && !human && p.idx === chaser[p.team] && p.stun <= 0) {
        exhibitionAIDefense(p);
      }
      if (updateExhibitionAction(p, dt)) continue;
    }

    if (p.stun > 0) {
      p.stun -= dt;
      p.vx *= 0.8; p.vy *= 0.8;
      movePlayer(p, dt);
      continue;
    }

    // Check if slowed by an enemy Wizard Frost Zone or gliding on a Frostbite Icy Patch
    const chillMul = chillMultiplier(p);

    const team = TEAMS[p.team];

    if (p.team === 0 && p.idx === controlled) {
      let sp = BASE_SPEED * teamFaction(0).speed * ROLE_STATS[p.role].speed * curStage().playerGlide * chillMul;
      if (ball.owner === p.idx) sp *= 1.05;        // dribbling is a bit quicker
      if (p.speedBoost > 0) sp *= 1.3;
      if (momentum.onFire[0] > 0) sp *= 1.10;
      if (p.unstoppable > 0) sp *= 1.2;
      if (charging) sp *= 0.8;
      if (p.dashTime > 0) sp *= 2.05;
      let ix = input.x, iy = input.y;
      if (input.mag <= 0.05 && p.dashTime > 0) { ix = p.fx; iy = p.fy; }
      setRunVelocity(p, ix * sp, iy * sp, dt);
      movePlayer(p, dt);
      if (momentum.onFire[0] > 0 && Math.random() < dt * 16) {
        particles.push({ ring: false, x: p.x + rand(-6, 6), y: p.y + 4, vx: rand(-12, 12), vy: -28 - rand(0, 18), life: 0.28, max: 0.28, size: 2.2, color: '#ff8a3b' });
      }
      continue;
    }

    if (mpIsHost() && p.team === 1 && p.idx === mp.guestControlled) {
      const sp = guestRunSpeed(p, chillMul);
      let ix = mp.remoteInput.x || 0, iy = mp.remoteInput.y || 0;
      if ((mp.remoteInput.mag || 0) <= 0.05 && p.dashTime > 0) { ix = p.fx; iy = p.fy; }
      p.vx = ix * sp; p.vy = iy * sp;
      movePlayer(p, dt);
      continue;
    }

    if (p.role === 'gk') {
      if (settings.arcadeMod === 'no_gk') {
        p.x = -999; p.y = -999; p.vx = 0; p.vy = 0;
        continue;
      }
      if (tutorial.active && p.team === 1 && tutorial.step < 4) {
        p.vx = 0; p.vy = 0;
        continue;
      }
      gkBrain(p, dt);
      if (tutorial.active && p.team === 1 && tutorial.step === 4) {
        p.vx *= 0.45; p.vy *= 0.45;
      }
      movePlayer(p, dt);
      continue;
    }

    if (tutorial.active && p.team === 1) {
      // Keep tutorial opponents out of the way (or standing as spell dummy on step 3)
      p.vx = 0; p.vy = 0;
      continue;
    }

    let tx = p.x, ty = p.y;
    const style = aiStyle(p.team);

    if (ball.owner === p.idx) {
      // AI ball carrier
      const goalY = team.foil;
      tx = 180 + (p.homeX - 180) * 0.35;
      ty = goalY - team.dir * 46;
      const dGoal = Math.abs(p.y - goalY);
      let acted = false;
      // a wizard teammate lays the ball off to the player you control
      const human = players[controlled];
      if (p.team === 0 && p.shootCd <= 0 && human && human.idx !== p.idx && human.team === 0 && human.stun <= 0) {
        const dH = dist(p.x, p.y, human.x, human.y);
        let pressured = false;
        for (const q of players) {
          if (q.team === 1 && q.stun <= 0 && dist(q.x, q.y, p.x, p.y) < 30) { pressured = true; break; }
        }
        if (dH > 40 && dH < 230 && (pressured || (dGoal > 150 && Math.random() < dt * 0.5))) {
          passTo(p, human);
          acted = true;
        }
      } else if (p.team === 1 && p.shootCd <= 0) {
        // AI difficulty behavior: Hard passes around pressure & sets up 1-2s; Easy leaves lanes
        let pressured = false;
        for (const q of players) {
          if (q.team === 0 && q.stun <= 0 && dist(q.x, q.y, p.x, p.y) < 36) { pressured = true; break; }
        }
        const passRate = diff().passRate * style.pass;
        const wantsPass = (pressured && Math.random() < dt * 12 * passRate) || (dGoal > 135 && Math.random() < dt * 0.8 * passRate);
        if (wantsPass) {
          let bestMate = null, bestSc = -1e9;
          for (const m of players) {
            if (m.team !== 1 || m.idx === p.idx || m.role === 'gk' || m.stun > 0) continue;
            const dM = dist(p.x, p.y, m.x, m.y);
            if (dM < 44 || dM > 220) continue;
            let minOpp = 1e9;
            for (const o of players) {
              if (o.team !== 0 || o.stun > 0) continue;
              const od = dist(m.x, m.y, o.x, o.y);
              if (od < minOpp) minOpp = od;
            }
            const adv = (m.y - p.y) * team.dir;
            const sc = Math.min(minOpp, 100) + adv * 0.65;
            if (minOpp > 32 && adv > -15 && sc > bestSc) { bestSc = sc; bestMate = m; }
          }
          if (bestMate) {
            passTo(p, bestMate);
            p.shootCd = 0.7;
            acted = true;
          }
        }
      }
      if (!acted && p.shootCd <= 0 && dGoal < 172 * style.range) {
        aiShoot(p);
      } else if (!acted && p.shootCd <= 0 && dGoal < 280 && Math.random() < dt * 0.22 * style.longShot) {
        aiShoot(p, 0.72);
      }
    } else if (p.idx === chaser[p.team]) {
      tx = ball.x + ball.vx * 0.12;
      ty = ball.y + ball.vy * 0.12;
      // Aggressive factions go to ground for the ball. Never online, where it would favor one side.
      if (p.team === 1 && style.tackle && !mpIsLive() && ball.owner !== null && p.dashCd <= 0 &&
          dist(p.x, p.y, ball.x, ball.y) < 34 && Math.random() < dt * style.tackle * (diff().pressDist / 62) ** 2) {
        p.dashTime = 0.18; p.dashCd = 2.6;
        spawnBurst(p.x, p.y + 5, '#e6dcc8', 7, 75);
        sfx('dash');
      }
    } else if (p.idx === presser[p.team]) {
      // Close the lane to goal rather than crowding the first defender.
      tx = ball.x + (p.x < ball.x ? -14 : 14);
      ty = ball.y - team.dir * 24;
    } else {
      const own = ball.owner !== null && players[ball.owner].team === p.team;
      const opp = ball.owner !== null && players[ball.owner].team !== p.team;
      const rolePush = p.role === 'st' ? 1.15 : p.role === 'mid' ? 0.9 : 0.65;
      tx = 180 + (p.homeX - 180) * style.width + (ball.x - 180) * 0.36;
      ty = p.homeY + team.dir * style.line + (ball.y - CY) * 0.30 + team.dir * (own ? 34 : opp ? -14 : 0) * rolePush;
      // strikers make a run toward the goal when their team has the ball
      if (own && p.role === 'st') {
        tx = 180 + (p.homeX - 180) * 0.5 + (ball.x - 180) * 0.25 + (style.width - 1) * (ball.x < 180 ? 110 : -110);
        ty = clamp(ball.y + team.dir * 64, P.y0 + 56, P.y1 - 56);
      }
      // Normal/Hard AI actively contests nearby Arcane Runes when off the ball
      if (p.team === 1 && runes.length > 0 && diff().runeChase > 0) {
        let nearR = null, nearD = diff().runeChase;
        for (const r of runes) {
          const rd = dist(p.x, p.y, r.x, r.y);
          if (rd < nearD) { nearD = rd; nearR = r; }
        }
        if (nearR) { tx = nearR.x; ty = nearR.y; }
      }
      tx = clamp(tx, P.x0 + 26, P.x1 - 26);
      ty = clamp(ty, P.y0 + 44, P.y1 - 44);
    }

    let sp = BASE_SPEED * teamFaction(p.team).speed * ROLE_STATS[p.role].speed * curStage().playerGlide * chillMul * (p.role === 'st' ? 0.96 : p.role === 'mid' ? 0.93 : 0.9);
    if (p.team === 1) sp *= diff().aiSpeed;
    if (ball.owner === p.idx) sp *= 0.86;   // dribbling slows the carrier
    if (p.speedBoost > 0) sp *= 1.25;
    if (momentum.onFire[p.team] > 0) sp *= 1.10;
    if (p.unstoppable > 0) sp *= 1.18;

    // Smarter AI hazard avoidance: step around enemy Frost Zones & dodge Unstoppable Charges
    if (p.unstoppable <= 0) {
      for (const z of zones) {
        if (z.kind === 'shield' || z.team === p.team) continue;
        const dZ = dist(p.x, p.y, z.x, z.y);
        if (dZ < z.r + 20 && dZ > 0.1) {
          const push = (1 - dZ / (z.r + 20)) * 55;
          tx += ((p.x - z.x) / dZ) * push;
          ty += ((p.y - z.y) / dZ) * push;
        }
      }
      for (const q of players) {
        if (q.team === p.team || q.unstoppable <= 0) continue;
        const dU = dist(p.x, p.y, q.x, q.y);
        if (dU < 54 && dU > 0.1) {
          const push = (1 - dU / 54) * 70;
          tx += ((p.x - q.x) / dU) * push;
          ty += ((p.y - q.y) / dU) * push;
        }
      }
      tx = clamp(tx, P.x0 + 18, P.x1 - 18);
      ty = clamp(ty, P.y0 + 20, P.y1 - 20);
    }

    const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy);
    if (d > 4) {
      const k = Math.min(1, d / 28) * sp;
      setRunVelocity(p, dx / d * k, dy / d * k, dt);
    } else {
      p.vx *= 0.75; p.vy *= 0.75;
    }
    if (p.dashTime > 0) { p.vx *= 2; p.vy *= 2; }
    movePlayer(p, dt);
  }

  separatePlayers();

  // Slide-Tackle active hitbox: dashing defenders instantly steal on contact!
  if (ball.owner !== null) {
    const carrier = players[ball.owner];
    if (carrier && carrier.unstoppable <= 0) {
      for (const p of players) {
        if (p.team === carrier.team || p.dashTime <= 0 || p.stun > 0) continue;
        const rad = ROLE_STATS[p.role].tackleRad || 17;
        if (dist(p.x, p.y, carrier.x, carrier.y) < rad + 4) {
          stealBall(p, carrier);
          p.dashTime = 0;
          spawnRing(p.x, p.y + 4, ROLE_STATS[p.role].color || '#ffe588', 10, rad + 10, 0.3);
          if (p.team === 0) spawnText(p.x, p.y - 44, 'SLIDE TACKLE!', '#7affb8', 0.9, 13);
          break;
        }
      }
    }
  }

  // Unstoppable charge (Barbarian War Cry) knocks aside opponents on contact
  for (const p of players) {
    if (p.unstoppable <= 0 || p.stun > 0) continue;
    for (const q of players) {
      if (q.team === p.team || q.stun > 0 || q.unstoppable > 0) continue;
      const d = dist(p.x, p.y, q.x, q.y);
      if (d < 19) {
        const dx = q.x - p.x, dy = q.y - p.y, m = Math.hypot(dx, dy) || 1;
        q.stun = Math.max(q.stun, 0.55 * teamFaction(q.team).stunRes * ROLE_STATS[q.role].stunRes);
        q.x = clamp(q.x + (dx / m) * 20, P.x0 + 12, P.x1 - 12);
        q.y = clamp(q.y + (dy / m) * 20, P.y0 + 12, P.y1 - 12);
        spawnBurst(q.x, q.y - 6, '#ffaa5a', 7, 130);
        hitStop = Math.max(hitStop, 0.042);
        shake = Math.max(shake, 0.24);
        sfx('steal');
      }
    }
  }
}

function updateSpellEntities(dt) {
  for (let i = lightningArcs.length - 1; i >= 0; i--) {
    lightningArcs[i].life -= dt;
    if (lightningArcs[i].life <= 0) lightningArcs.splice(i, 1);
  }
  for (let i = zones.length - 1; i >= 0; i--) {
    const z = zones[i];
    z.life -= dt;
    if (z.reflectCd > 0) z.reflectCd = Math.max(0, z.reflectCd - dt);
    if (z.life <= 0) { zones.splice(i, 1); continue; }
    if (z.kind === 'shield') {
      // Avengers Reflective Shield Dome: grants allies brief immunity & reflects enemy shots!
      for (const ally of players) {
        if (ally.team !== z.team) continue;
        if (dist(ally.x, ally.y, z.x, z.y) < z.r) {
          ally.stun = 0;
          ally.unstoppable = Math.max(ally.unstoppable, 0.25);
        }
      }
      if (ball.owner === null && z.reflectCd <= 0) {
        const d = dist(ball.x, ball.y, z.x, z.y);
        const dir = TEAMS[z.team].dir;
        if (d < z.r + 6 && ball.vy * dir < -25) {
          const sp = clamp(Math.hypot(ball.vx, ball.vy) * 1.25, 230, 440);
          const gx = 180 + rand(-GOAL_W * 0.25, GOAL_W * 0.25);
          const gy = TEAMS[z.team].foil;
          const dx = gx - ball.x, dy = gy - ball.y, m = Math.hypot(dx, dy) || 1;
          ball.vx = (dx / m) * sp;
          ball.vy = (dy / m) * sp;
          ball.tint = '#7ec8ff';
          z.reflectCd = 0.35;
          spawnRing(ball.x, ball.y, '#7ec8ff', 8, 36, 0.34);
          spawnBurst(ball.x, ball.y, '#ffffff', 12, 160);
          spawnText(ball.x, ball.y - 22, 'DEFLECT!', '#7ec8ff', 0.85, 13);
          sfx('kick');
          shake = Math.max(shake, 0.22);
        }
      }
    }
  }
  for (let i = summons.length - 1; i >= 0; i--) {
    const s = summons[i];
    s.life -= dt;
    if (s.life <= 0) { summons.splice(i, 1); continue; }
    if (s.kind === 'patronus') {
      // Hogwarts Charging Patronus Guardian
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.x < P.x0 + 10 || s.x > P.x1 - 10 || s.y < P.y0 + 10 || s.y > P.y1 - 10) {
        spawnBurst(s.x, s.y, '#fff4cc', 14, 130);
        summons.splice(i, 1);
        continue;
      }
      if (Math.random() < dt * 28) {
        particles.push({ ring: false, x: s.x + rand(-6, 6), y: s.y + rand(-6, 6), vx: -s.vx * 0.12 + rand(-18, 18), vy: -s.vy * 0.12 + rand(-18, 18), life: 0.32, max: 0.32, size: 2.2, color: '#fff4cc' });
      }
      // Clear enemy frost zones touched by Patronus
      for (let zi = zones.length - 1; zi >= 0; zi--) {
        if (zones[zi].team !== s.team && zones[zi].kind !== 'shield' && dist(s.x, s.y, zones[zi].x, zones[zi].y) < zones[zi].r + s.r) {
          spawnRing(zones[zi].x, zones[zi].y, '#ffe699', 10, zones[zi].r, 0.35);
          zones.splice(zi, 1);
        }
      }
      // Escort loose ball forward
      if (ball.owner === null && dist(ball.x, ball.y, s.x, s.y) < s.r + 12) {
        const m = Math.hypot(s.vx, s.vy) || 1;
        ball.vx = (s.vx / m) * 280;
        ball.vy = (s.vy / m) * 280;
        ball.tint = '#ffd966';
      }
      // Stun & push aside opponents in its path
      const oppFac = teamFaction(1 - s.team);
      for (const q of players) {
        if (q.team === s.team || q.unstoppable > 0) continue;
        const d = dist(q.x, q.y, s.x, s.y);
        if (d < s.r + 12) {
          const dx = q.x - s.x, dy = q.y - s.y, m = Math.hypot(dx, dy) || 1;
          q.x = clamp(q.x + (dx / m) * 18, P.x0 + 12, P.x1 - 12);
          q.y = clamp(q.y + (dy / m) * 18, P.y0 + 12, P.y1 - 12);
          if (!s.hitIds[q.idx]) {
            s.hitIds[q.idx] = true;
            q.stun = Math.max(q.stun, 1.55 * oppFac.stunRes * ROLE_STATS[q.role].stunRes);
            spawnBurst(q.x, q.y - 8, '#fff4cc', 10, 130);
            if (ball.owner === q.idx) {
              if (q.idx === controlled && charging) { charging = false; charge = 0; }
              const pm = Math.hypot(s.vx, s.vy) || 1;
              releaseBall(q, (s.vx / pm) * 220, (s.vy / pm) * 220, 0.06);
              ball.tint = '#ffd966';
            }
          }
        }
      }
      continue;
    }
    // Spectral blocker deflects free balls and bumps enemies back
    if (ball.owner === null) {
      const d = dist(ball.x, ball.y, s.x, s.y);
      if (d < s.r + 6) {
        const dx = ball.x - s.x, dy = ball.y - s.y, m = Math.hypot(dx, dy) || 1;
        const sp = Math.max(150, Math.hypot(ball.vx, ball.vy) * 0.9);
        ball.x = s.x + (dx / m) * (s.r + 7);
        ball.y = s.y + (dy / m) * (s.r + 7);
        ball.vx = (dx / m) * sp;
        ball.vy = (dy / m) * sp;
        ball.tint = s.color;
        spawnBurst(ball.x, ball.y, s.color, 8, 120);
        sfx('pass');
      }
    }
    for (const q of players) {
      if (q.team === s.team || q.unstoppable > 0) continue;
      const d = dist(q.x, q.y, s.x, s.y);
      if (d < s.r + 10) {
        const dx = q.x - s.x, dy = q.y - s.y, m = Math.hypot(dx, dy) || 1;
        q.x = clamp(s.x + (dx / m) * (s.r + 11), P.x0 + 12, P.x1 - 12);
        q.y = clamp(s.y + (dy / m) * (s.r + 11), P.y0 + 12, P.y1 - 12);
      }
    }
  }
}


// ---------------------------------------------------------------- big finish
// The last 20 seconds (and golden goal after them): double mana for both teams, a
// louder crowd and a drum line that speeds up. Online, both sides follow the same clock.
const FINALE_SECONDS = 20;
let finale = { on: false, beatIn: 0, beat: 0 };
function finalStretch() { return !tutorial.active && timeLeft <= FINALE_SECONDS; }
function manaRush() { return finalStretch() ? 2 : 1; }
function stopFinale() {
  finale = { on: false, beatIn: 0, beat: 0 };
  elClock.classList.remove('final');
  stadiumAudio?.setIntensity?.(0);
}
function updateFinale(dt) {
  if (state !== 'playing' && state !== 'shootout') return;
  if (!finalStretch()) return;
  if (!finale.on) {
    finale.on = true;
    elClock.classList.add('final');
    stadiumAudio?.setIntensity?.(1);
    crowdCheer = Math.max(crowdCheer, 1.6);
    sfx('swell', 1.1);
    if (timeLeft > 0) {
      const h = isHorizontalMatch();
      spawnText(h ? 156 : 180, h ? CY : CY - 46, `FINAL ${Math.ceil(timeLeft)} SECONDS!`, '#ffd34d', 1.6, 22);
      buzz([20, 30, 20]);
      if (commentator) commentator.say('hype', settings.sound !== false);
    }
  }
  finale.beatIn -= dt;
  if (finale.beatIn > 0) return;
  finale.beatIn = state === 'shootout' ? 0.42 : timeLeft > 10 ? 0.235 : 0.2;
  if (settings.music) sfx('beat', finale.beat++);
}

// ---------------------------------------------------------------- penalty shootout
// Cup matches cannot end level. Three kicks each, then sudden death. The stick places
// the shot or picks the dive, and KICK charges it, exactly like open play.
const PENALTY_ROUNDS = 3, PENALTY_SPOT = 92;
let shootout = null;

function shootoutWinner(taken, rounds = PENALTY_ROUNDS) {
  const [a, b] = taken.map((t) => t.filter(Boolean).length), [la, lb] = taken.map((t) => t.length);
  if (la >= rounds && la === lb) return a === b ? null : a > b ? 0 : 1;
  if (la > rounds || lb > rounds) return null;
  if (a > b + rounds - lb) return 0;
  if (b > a + rounds - la) return 1;
  return null;
}

function startShootout() {
  resetKickoff(0);
  runes = []; stageEvent.active = null; momentum.onFire = [0, 0];
  state = 'shootout';
  shootout = { taken: [[], []], team: 0, phase: 'ready', timer: 0, aim: 0, winner: null, cheer: -1 };
  elClock.classList.add('ot');
  showStagePill(2.8);
  sfx('ot'); buzz([30, 30, 60]);
  announce('overtime');
  setupPenalty();
  spawnText(180, CY, 'PENALTY SHOOTOUT!', '#ffe08a', 1.8, 22);
}

function setupPenalty() {
  const S = shootout, n = teamN(), dir = TEAMS[S.team].dir;
  const lineY = dir < 0 ? P.y0 : P.y1;
  const shooter = players[S.team * n + n - 1 - S.taken[S.team].length % (n - 1)];
  const keeper = players[(1 - S.team) * n];
  const waiting = [0, 0];
  for (const p of players) {
    Object.assign(p, { vx: 0, vy: 0, moving: 0, stun: 0, kickLock: 0, dashTime: 0, dashCd: 0, kickAnim: 0, saveAnim: 0,
      signature: null, speedBoost: 0, powerBoost: 0, unstoppable: 0, fx: 0, fy: dir, facing: -dir });
    if (p === shooter) { p.x = 180; p.y = lineY - dir * (PENALTY_SPOT + 17); }
    else if (p === keeper) { p.x = 180; p.y = lineY - dir * 10; p.fy = -dir; p.facing = dir; }
    else { p.x = 180 + (waiting[p.team]++ - (n - 2) / 2) * 46; p.y = CY - TEAMS[p.team].dir * 24; }
  }
  clearFlight(ball);
  Object.assign(ball, { x: 180, y: lineY - dir * PENALTY_SPOT, vx: 0, vy: 0, owner: null, lock: 0, lastTouchIdx: shooter.idx, tint: '#ffffff' });
  ball.trail.length = 0;
  charging = false; charge = 0;
  controlled = S.team === 0 ? shooter.idx : keeper.idx;
  Object.assign(S, { phase: 'ready', shooter, keeper, dir, lineY, aim: 0, dive: null, cheer: -1, timer: S.team === 0 ? 7 : rand(1.5, 2.1) });
  if (S.team === 1) {
    S.plan = (Math.random() < 0.5 ? -1 : 1) * rand(17, 42);
    // The run-up usually gives the corner away; a sharper rival disguises it more often.
    S.tell = Math.random() < { easy: 0.85, normal: 0.7, hard: 0.55 }[settings.difficulty] ? Math.sign(S.plan) : -Math.sign(S.plan);
  }
}

function strikePenalty(c, aim) {
  const S = shootout, perfect = c >= 0.72 && c <= 0.90;
  const dx = aim, dy = S.lineY - ball.y, m = Math.hypot(dx, dy);
  const speed = (230 + 200 * c) * (perfect ? 1.14 : 1);
  ball.vx = dx / m * speed; ball.vy = dy / m * speed;
  ball.superShot = perfect ? 1 : 0;
  if (c > OVERHIT) { ball.lift = 1; ball.air = 0.08; }
  ball.tint = teamFaction(S.team).light;
  S.shooter.signature = null;
  S.shooter.kickAnim = 0.24;
  S.shooter.y += S.dir * 6;
  S.phase = 'flight'; S.timer = 1.4;
  sfx('kick');
  spawnBurst(ball.x, ball.y, ball.tint, perfect ? 22 : 10, 150);
  if (S.team === 0) {
    buzz(18);
    const reads = Math.random() < ({ easy: 0.2, normal: 0.32, hard: 0.44 }[settings.difficulty] - 0.05 * lossEase());
    const side = reads ? Math.sign(aim) : Math.random() < 0.25 ? 0 : -Math.sign(aim);
    S.dive = { x: 180 + side * (reads ? Math.min(40, Math.abs(aim)) : 38), speed: 95 + diff().gkSpeed, wait: 0.06 };
  }
}

function divePenalty() {
  const S = shootout, side = Math.abs(input.x) > 0.25 ? Math.sign(input.x) : 0;
  if (S.dive) return;
  S.dive = { x: 180 + side * 31, speed: 185, wait: 0 }; // full stretch covers from mid-goal to the post
  sfx('dash'); buzz(10);
}

function shootoutPress() {
  const S = shootout;
  if (S.team === 0 && S.phase === 'ready' && !charging) { charging = true; charge = 0; }
  else if (S.team === 1 && (S.phase === 'ready' ? S.timer < 0.5 : S.phase === 'flight')) divePenalty();
}

function finishPenalty(scored, label) {
  const S = shootout;
  S.taken[S.team].push(scored);
  S.phase = 'result'; S.timer = 1.5; S.cheer = scored ? S.team : -1;
  charging = false; charge = 0;
  const good = scored === (S.team === 0);
  if (label) spawnText(180, S.lineY - S.dir * 44, label, scored ? TEAMS[S.team].light : '#ffe9a8', 1.2, 20);
  crowdCheer = scored ? 1.6 : 0.8;
  if (scored) {
    spawnBurst(ball.x, S.lineY, TEAMS[S.team].light, 26, 230);
    shake = Math.max(shake, 0.6);
    sfx('goal');
    stadiumAudio?.cheerGoal();
    announce('goal', 'goal');
  } else sfx('swell', 0.9);
  buzz(good ? [30, 30, 60] : 14);
}

function updateShootout(dt) {
  const S = shootout, k = S.keeper;
  for (const p of players) {
    p.kickAnim = Math.max(0, p.kickAnim - dt);
    p.saveAnim = Math.max(0, p.saveAnim - dt);
  }
  S.timer -= dt;
  if (S.phase === 'ready') {
    if (S.team === 0) {
      const steer = kickAim.active ? kickAim.x * 1.6 : input.x;
      S.aim = lerp(S.aim, clamp(steer, -1, 1) * 50, 1 - Math.exp(-14 * dt));
      if (charging) {
        charge = Math.min(1, charge + dt / 0.65);
        S.shooter.signature = { kind: 'shot', time: 0, windup: 1, active: 0.08, recovery: 0.14, ax: 0, ay: S.dir, release: null };
      }
      if (S.timer <= 0 && (!charging || S.timer < -2)) { // never leave the match waiting
        const c = charging ? charge : 0.5;
        charging = false; charge = 0;
        strikePenalty(c, S.aim);
      }
    } else {
      k.x = clamp(k.x + input.x * 45 * dt, 166, 194);
      if (S.timer < 0.55) {
        S.shooter.signature ||= { kind: 'shot', time: 0, windup: 1, active: 0.08, recovery: 0.14, ax: 0, ay: S.dir, release: null };
        S.shooter.x = lerp(S.shooter.x, 180 - S.tell * 9, 1 - Math.exp(-9 * dt)); // runs up from the other side
      }
      if (S.timer <= 0) {
        const [lo, hi] = { easy: [0.1, 0.4], normal: [0.3, 0.62], hard: [0.45, 0.86] }[settings.difficulty];
        strikePenalty(Math.random() < 0.06 ? 1 : rand(lo, hi), S.plan);
      }
    }
  }
  if (S.team === 1 && S.phase === 'flight' && !S.dive && Math.abs(input.x) > 0.3) divePenalty();
  if (S.dive) {
    S.dive.wait -= dt;
    const gap = S.dive.x - k.x;
    if (S.dive.wait <= 0) {
      k.saveAnim = Math.max(k.saveAnim, 0.12);
      k.x += clamp(gap, -S.dive.speed * dt, S.dive.speed * dt);
    }
  }
  if (S.phase === 'flight') {
    const px = ball.x, py = ball.y;
    superSparks(dt);
    addTrail(px, py);
    moveLoose(ball, dt);
    dragLoose(ball, dt);
    const ev = resolveLoose(ball, px, py, players.map((p) => ({ x: p.x, y: p.y, free: p === k })));
    if (ev?.hit) ballFx(ev.hit, ev.by, ev.x, ev.y);
    if (ev?.goal !== undefined) finishPenalty(true, 'GOAL!');
    else if (ev?.caught !== undefined) {
      ball.vx = ball.vy = 0; k.saveAnim = 0.5; sfx('save');
      finishPenalty(false, 'SAVED!');
    } else if (ev?.hit && ev.hit !== 'post') finishPenalty(false);
    else if (ball.vy * S.dir <= 0 || S.timer <= 0) finishPenalty(false, ev ? '' : 'MISSED!');
  } else if (S.phase === 'result') {
    ball.vx *= Math.exp(-3 * dt); ball.vy *= Math.exp(-(S.cheer >= 0 ? 14 : 3) * dt);
    ball.x = clamp(ball.x + ball.vx * dt, P.x0 + 6, P.x1 - 6);
    ball.y = clamp(ball.y + ball.vy * dt, P.y0 - 12, P.y1 + 12);
    if (S.timer <= 0) {
      S.winner = shootoutWinner(S.taken);
      if (S.winner !== null) { endMatch(); return; }
      S.team = 1 - S.team;
      setupPenalty();
    }
  }
}

function drawPenaltyAim() {
  const S = shootout;
  if (!S || S.phase !== 'ready' || S.team !== 0) return;
  const x = 180 + S.aim, y = S.lineY, r = 7 + Math.sin(tGlobal * 7) * 1.2;
  const color = !charging ? '#8fe3ff' : charge > OVERHIT ? '#ff3d4f' : charge >= 0.72 && charge <= 0.9 ? '#ff8a2b' : '#ffe9a8';
  ctx.save();
  ctx.lineCap = 'round';
  for (const [stroke, width] of [['rgba(10,16,26,0.6)', 5], [color, 2.4]]) {
    ctx.strokeStyle = stroke; ctx.lineWidth = width;
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
    ctx.setLineDash([4, 7]);
    ctx.beginPath(); ctx.moveTo(ball.x, ball.y + S.dir * 12); ctx.lineTo(x, y - S.dir * (r + 3)); ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

// ---------------------------------------------------------------- main update
function update(dt) {
  tGlobal += dt;
  crowdCheer = Math.max(0, crowdCheer - dt);
  if (stagePillTimer > 0) {
    stagePillTimer -= dt;
    if (stagePillTimer <= 0) {
      stagePillTimer = 0;
      elStagePill.classList.add('faded');
    }
  }
  updateEffects(dt);
  updateAmbients(dt);
  updateFinale(dt);
  if (kickoffGoTimer > 0) {
    kickoffGoTimer -= dt;
    if (kickoffGoTimer <= 0) {
      kickoffGoTimer = 0;
      setKickoffCountdownUI(0);
    }
  }

  if (state === 'countdown') {
    kickoffTimer -= dt;
    if (kickoffTimer <= 0) {
      beginLiveKickoff();
    } else {
      const nextStep = Math.min(3, Math.ceil(kickoffTimer / KICKOFF_STEP_DUR));
      if (nextStep !== kickoffStep) {
        kickoffStep = nextStep;
        setKickoffCountdownUI(kickoffStep);
      }
    }
    updateHUD();
    return;
  }

  if (state === 'goal') {
    if (mpIsGuest()) {
      goalTimer = Math.max(0, goalTimer - dt);
      sendGuestInput();
      updateGuest();
      updateHUD();
      return;
    }
    goalTimer -= dt;
    mp.remoteActionQueue.length = 0; // presses during a celebration must not fire at kickoff
    if (mpIsHost()) sendHostSnapshot();
    updateHUD();
    if (goalTimer <= 0) {
      if (tutorial.active) {
        tutorial.active = false;
        clearFtuePulse();
        if (elFtueBar) elFtueBar.classList.add('hidden');
        startMatch();
        return;
      }
      if (overtime || timeLeft <= 0 || scores[0] >= settings.goalTarget || scores[1] >= settings.goalTarget) {
        endMatch(overtime ? 'golden' : Math.max(...scores) >= settings.goalTarget ? 'target' : 'clock');
      }
      else {
        state = 'playing';
        resetKickoff(lastConceded);
        spawnText(180, CY - 26, 'KICK OFF!', '#ffe9a8', 1.1, 17);
      }
    }
    return;
  }
  if (state === 'ended' && mpIsLive()) {
    const now = mpNow();
    if (mpIsHost() && mp.endPayload && now < mp.endSendUntil && now - mp.endSendAt >= 250) {
      mp.endSendAt = now;
      sendHostSnapshot();
    }
    if (mp.friendSync && mp.rematchRequested) sendMpRematchRequest();
  }
  if (state === 'shootout') { updateShootout(dt); updateHUD(); return; }
  if (state !== 'playing') { updateHUD(); return; }

  if (mpIsHost() && mp.waitingForGuest) {
    sendHostSnapshot();
    updateHUD();
    return;
  }
  if (!overtime && !tutorial.active && !mpIsGuest()) {
    timeLeft -= dt;
    if (timeLeft > 0 && timeLeft <= 10) {
      const sec = Math.ceil(timeLeft);
      if (sec < lastCountdownSec) {
        lastCountdownSec = sec;
        sfx('tick', sec);
      }
    }
    if (timeLeft <= 0) {
      timeLeft = 0;
      if (scores[0] === scores[1] && cup.active && !exhibitionSettings && !mp.active) {
        startShootout();
        updateHUD();
        return;
      } else if (scores[0] === scores[1]) {
        overtime = true;
        elClock.classList.add('ot');
        showStagePill(2.8);
        spawnText(180, CY - 40, 'GOLDEN GOAL!', '#ffe08a', 1.8, 22);
        spawnRing(180, CY, '#ffe08a', 20, 120, 0.7);
        sfx('ot'); buzz([30, 30, 60]);
        announce('overtime');
      } else {
        updateHUD();
        endMatch('clock');
        return;
      }
    }
  }

  if (charging) {
    const p = players[controlled];
    if (!p || ball.owner !== controlled) { charging = false; charge = 0; }
    else charge = Math.min(1, charge + dt / 0.65);
  }
  if (mpIsGuest()) {
    sendGuestInput();
    updateGuest();
    if (state === 'playing') recordHighlightFrame();
    updateHUD();
    return;
  }

  if (mpIsHost()) {
    if (mpNow() - mp.inputAckAt > MP_INPUT_STALE_MS) mp.remoteInput = { x: 0, y: 0, mag: 0 };
    drainGuestActions();
    if (state !== 'playing') { // a replayed shot went in
      sendHostSnapshot();
      updateHUD();
      return;
    }
    mp.guestCastCd = Math.max(0, mp.guestCastCd - dt * curStage().manaMult * manaRush());
  }

  updatePlayers(dt);
  if (mpIsHost()) recordPast();
  updateBall(dt);
  if (!tutorial.active && state === 'playing') recordHighlightFrame();
  if (commentator) {
    commentator.tick(dt, settings.sound !== false, state === 'playing' && !tutorial.active);
    if (state === 'playing' && !tutorial.active && input.mag > 0.45) {
      commentator._runT = (commentator._runT || 0) + dt;
      if (commentator._runT >= 2.1) {
        commentator._runT = 0;
        commentator.say('run', settings.sound !== false);
      }
    } else {
      commentator._runT = Math.max(0, (commentator._runT || 0) - dt * 0.7);
    }
  }
  if (tutorial.active) {
    updateSpellEntities(dt);
    updateTutorial(dt);
    const manaRate = curStage().manaMult;
    castCd = tutorial.step === 3 ? 0 : Math.max(0, castCd - dt * manaRate);
    updateHUD();
    return;
  }
  updateRunes(dt);
  updateSpellEntities(dt);
  updateStageEvent(dt);
  momentum.onFire[0] = Math.max(0, momentum.onFire[0] - dt);
  momentum.onFire[1] = Math.max(0, momentum.onFire[1] - dt);
  if (state === 'playing' && !mpIsHost()) updateAICast(dt);
  if (mpIsHost()) sendHostSnapshot();
  const eclipseMul = stageEvent.active && stageEvent.active.type === 'crypt' ? 2.0 : 1.0;
  const chaosMul = settings.arcadeMod === 'chaos_cd' ? 2.0 : 1.0;
  const perkManaMul = activePerk(0) === 'mana' ? 1.18 : 1.0;
  const manaRate = curStage().manaMult * eclipseMul * chaosMul * manaRush();
  castCd = Math.max(0, castCd - dt * manaRate * perkManaMul);
  aiCastCd = Math.max(0, aiCastCd - dt * manaRate);
  updateHUD();
}

