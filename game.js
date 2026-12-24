/* Arcane Cup football boot loop. */
'use strict';
// ---------------------------------------------------------------- boot
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 120));

let lastT = 0;
function frame(now) {
  const dt = Math.min(0.033, Math.max(0.001, (now - lastT) / 1000 || 0.016));
  lastT = now;
  readInput();
  if (hitStop > 0) {
    hitStop = Math.max(0, hitStop - dt);
  } else {
    // Brief slow-motion right after a goal is scored
    const slowGoal = state === 'goal' && goalTimer > (tutorial.active ? 1.35 : 0.67);
    const timeScale = slowGoal ? (tutorial.active ? 0.38 : 0.55) : 1;
    update(dt * timeScale);
  }
  const { leadX = 0, leadY = 0, x: ballX, y: ballY } = ball;
  if (leadX || leadY) {
    const left = Math.exp(-dt / 0.07);
    ball.leadX = Math.abs(leadX) > 0.5 ? leadX * left : 0;
    ball.leadY = Math.abs(leadY) > 0.5 ? leadY * left : 0;
    ball.x += leadX; ball.y += leadY;
    render();
    ball.x = ballX; ball.y = ballY;
  } else render();
  renderGoalHighlight(dt);
  requestAnimationFrame(frame);
}

resize();
applyMatchTheme();
createPlayers();
resetKickoff(0);
state = 'menu';
applySettings();
renderCareerCard();
showOverlay('menu');
window.addEventListener('online', () => refreshRankProfile(true));
try {
  if (typeof window !== 'undefined' && window.location && window.location.search) {
    if (window.location.search.includes('setup=1')) {
      renderSetupUI();
      showOverlay('setup');
    } else if (window.location.search.includes('cup=1')) {
      loadCup();
      renderCupUI();
      showOverlay('cup');
    }
  }
} catch (_) {}
updateHUD();
requestAnimationFrame((now) => { lastT = now; requestAnimationFrame(frame); });

// ---------------- Living World-Map Ambient Moments (Main Menu) ----------------
(function initMenuMapAmbient() {
  const cv = document.getElementById('menuAmbientCanvas');
  const menuEl = document.getElementById('menuOverlay');
  if (!cv || !menuEl) return;
  const c = cv.getContext('2d');
  if (!c) return;

  const IMG_W = 1280, IMG_H = 720;
  let cw = 1, ch = 1, dpr = 1;
  function fit() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cw = Math.max(1, menuEl.clientWidth || window.innerWidth);
    ch = Math.max(1, menuEl.clientHeight || window.innerHeight);
    cv.width = Math.round(cw * dpr);
    cv.height = Math.round(ch * dpr);
  }
  fit();
  window.addEventListener('resize', fit);

  // Convert normalized menu_map.jpg coords (0..1) into exact CSS-cover viewport pixels
  function mapPt(nx, ny) {
    const s = Math.max(cw / IMG_W, ch / IMG_H);
    const ox = (cw - IMG_W * s) * 0.5;
    const oy = (ch - IMG_H * s) * 0.5;
    return { x: ox + nx * IMG_W * s, y: oy + ny * IMG_H * s, s };
  }

  const EVENTS = ['volcano', 'pitch', 'ice', 'castle'];
  let eventBag = [];
  let lastEvent = null;
  let active = null; // { kind, t, dur, ... }
  let cooldown = 0.6; // start first ambient moment right away

  function nextEventFromBag() {
    if (!eventBag.length) {
      eventBag = EVENTS.slice();
      for (let i = eventBag.length - 1; i > 0; i--) {
        const j = (Math.random() * (i + 1)) | 0;
        const tmp = eventBag[i]; eventBag[i] = eventBag[j]; eventBag[j] = tmp;
      }
      if (lastEvent && eventBag[0] === lastEvent && eventBag.length > 1) {
        const swap = eventBag[0];
        eventBag[0] = eventBag[1];
        eventBag[1] = swap;
      }
    }
    return eventBag.shift();
  }

  function startEvent(kind) {
    lastEvent = kind;
    if (kind === 'volcano') {
      active = { kind, t: 0, dur: 9.5, puffs: [], spawnT: 0 };
    } else if (kind === 'castle') {
      active = { kind, t: 0, dur: 9.5, wisps: [], spawnT: 0 };
    } else if (kind === 'ice') {
      const floes = [
        { ang: 0.4, rad: 0.35, size: 7.5, phase: 0.0 },
        { ang: 2.3, rad: 0.48, size: 6.2, phase: 1.7 },
        { ang: 4.5, rad: 0.30, size: 5.5, phase: 3.1 },
      ];
      active = { kind, t: 0, dur: 9.0, floes, ripples: [], sparks: [], spawnT: 0 };
    } else if (kind === 'pitch') {
      // 4 tiny faceless humanoid figures emerging from the stone castle gate (0.354, 0.515)
      const playersMini = [
        { shirt: '#d8ecff', pants: '#2b5ea8', hair: '#2a1f2d', x: 0.354, y: 0.515, tx: 0.364, ty: 0.582, delay: 0.0, stride: 0.0 },
        { shirt: '#d8ecff', pants: '#2b5ea8', hair: '#4a3525', x: 0.354, y: 0.515, tx: 0.374, ty: 0.600, delay: 0.35, stride: 1.5 },
        { shirt: '#ffe0e4', pants: '#a82c3a', hair: '#1f1c24', x: 0.354, y: 0.515, tx: 0.388, ty: 0.572, delay: 0.70, stride: 3.1 },
        { shirt: '#ffe0e4', pants: '#a82c3a', hair: '#3b2b20', x: 0.354, y: 0.515, tx: 0.396, ty: 0.592, delay: 1.05, stride: 4.6 },
      ];
      active = {
        kind, t: 0, dur: 12.0,
        players: playersMini,
        ball: { x: 0.378, y: 0.585, tx: 0.388, ty: 0.578 },
        kickT: 1.8,
      };
    }
  }

  function drawMiniFigure(ctx, x, y, sc, pl, moving, phase) {
    const h = 7.8 * sc;
    const step = moving ? Math.sin(phase) : 0;
    const bob = moving ? Math.abs(Math.cos(phase)) * 0.9 * sc : 0;
    ctx.save();
    ctx.translate(x, y - bob);
    // ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 0.8 * sc, 2.3 * sc, 1.0 * sc, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineWidth = Math.max(0.75, 0.9 * sc);
    ctx.strokeStyle = '#1b1a22';
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // wide trousers / legs (sketched silhouette like reference)
    ctx.fillStyle = pl.pants;
    const legSpread = (0.9 + Math.abs(step) * 0.8) * sc;
    // left leg
    ctx.beginPath();
    ctx.moveTo(-1.1 * sc, -h * 0.48);
    ctx.lineTo(-legSpread - step * 0.9 * sc, 0);
    ctx.lineTo(-0.2 * sc, 0);
    ctx.lineTo(-0.1 * sc, -h * 0.45);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // right leg
    ctx.beginPath();
    ctx.moveTo(0.1 * sc, -h * 0.45);
    ctx.lineTo(0.2 * sc, 0);
    ctx.lineTo(legSpread + step * 0.9 * sc, 0);
    ctx.lineTo(1.1 * sc, -h * 0.48);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // relaxed tunic / shirt
    ctx.fillStyle = pl.shirt;
    ctx.beginPath();
    ctx.moveTo(-1.7 * sc, -h * 0.82);
    ctx.lineTo(1.7 * sc, -h * 0.82);
    ctx.lineTo(1.9 * sc, -h * 0.44);
    ctx.lineTo(-1.9 * sc, -h * 0.44);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // faceless oval head
    ctx.fillStyle = '#f8f2ea';
    ctx.beginPath();
    ctx.ellipse(0, -h * 0.98, 1.15 * sc, 1.35 * sc, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    // tiny hair cap
    ctx.fillStyle = pl.hair;
    ctx.beginPath();
    ctx.arc(0, -h * 1.03, 1.1 * sc, Math.PI, 0);
    ctx.fill();
    ctx.restore();
  }

  let prev = typeof performance !== 'undefined' ? performance.now() : Date.now();
  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min(0.05, Math.max(0.001, (now - prev) / 1000));
    prev = now;

    if (menuEl.classList.contains('hidden')) return;
    if (cw !== (menuEl.clientWidth || window.innerWidth) || ch !== (menuEl.clientHeight || window.innerHeight)) fit();

    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, cw, ch);

    if (!active) {
      cooldown -= dt;
      if (cooldown <= 0) {
        startEvent(nextEventFromBag());
      }
      return;
    }

    active.t += dt;
    const prog = active.t / active.dur;
    const env = Math.min(1, active.t / 1.2) * Math.min(1, (active.dur - active.t) / 1.4);

    if (active.kind === 'volcano') {
      const origin = mapPt(0.365, 0.215);
      const sc = origin.s;
      active.spawnT -= dt;
      if (active.spawnT <= 0 && prog < 0.80) {
        active.spawnT = 0.34;
        active.puffs.push({
          x: origin.x + (Math.random() - 0.5) * 14 * sc,
          y: origin.y + (Math.random() - 0.5) * 4 * sc,
          vx: (9 + Math.random() * 8) * sc,
          vy: -(14 + Math.random() * 9) * sc,
          r: (7 + Math.random() * 6) * sc,
          life: 0,
          max: 3.2 + Math.random() * 1.1,
          ember: Math.random() < 0.32,
        });
      }
      c.save();
      const grd = c.createRadialGradient(origin.x, origin.y, 2 * sc, origin.x, origin.y, 26 * sc);
      grd.addColorStop(0, `rgba(255, 140, 40, ${0.38 * env})`);
      grd.addColorStop(1, 'rgba(255, 90, 20, 0)');
      c.fillStyle = grd;
      c.beginPath();
      c.arc(origin.x, origin.y, 26 * sc, 0, Math.PI * 2);
      c.fill();
      for (let i = active.puffs.length - 1; i >= 0; i--) {
        const p = active.puffs[i];
        p.life += dt;
        if (p.life >= p.max) { active.puffs.splice(i, 1); continue; }
        const k = p.life / p.max;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const alpha = Math.sin(k * Math.PI) * (p.ember ? 0.9 : 0.38);
        if (p.ember) {
          c.fillStyle = `rgba(255, 178, 66, ${alpha})`;
          c.beginPath();
          c.arc(p.x, p.y, Math.max(1.3, 2.1 * sc * (1 - k * 0.5)), 0, Math.PI * 2);
          c.fill();
        } else {
          const rad = p.r * (0.85 + k * 1.45);
          c.fillStyle = `rgba(118, 102, 106, ${alpha})`;
          c.beginPath();
          c.arc(p.x, p.y, rad, 0, Math.PI * 2);
          c.fill();
        }
      }
      c.restore();
    } else if (active.kind === 'castle') {
      const towers = [mapPt(0.646, 0.432), mapPt(0.610, 0.482), mapPt(0.688, 0.478)];
      const sc = towers[0].s;
      active.spawnT -= dt;
      if (active.spawnT <= 0 && prog < 0.80) {
        active.spawnT = 0.28;
        const tw = towers[(Math.random() * towers.length) | 0];
        active.wisps.push({
          x: tw.x + (Math.random() - 0.5) * 10 * sc,
          y: tw.y,
          vx: (Math.random() - 0.5) * 9 * sc,
          vy: -(12 + Math.random() * 8) * sc,
          r: (5 + Math.random() * 6) * sc,
          phase: Math.random() * Math.PI * 2,
          life: 0,
          max: 3.0 + Math.random() * 1.0,
          spark: Math.random() < 0.38,
        });
      }
      c.save();
      for (const tw of towers) {
        const g = c.createRadialGradient(tw.x, tw.y, 1, tw.x, tw.y, 20 * sc);
        g.addColorStop(0, `rgba(198, 92, 255, ${0.34 * env})`);
        g.addColorStop(1, 'rgba(130, 40, 220, 0)');
        c.fillStyle = g;
        c.beginPath();
        c.arc(tw.x, tw.y, 20 * sc, 0, Math.PI * 2);
        c.fill();
      }
      for (let i = active.wisps.length - 1; i >= 0; i--) {
        const w = active.wisps[i];
        w.life += dt;
        if (w.life >= w.max) { active.wisps.splice(i, 1); continue; }
        const k = w.life / w.max;
        w.x += (w.vx + Math.sin(w.life * 2.4 + w.phase) * 7 * sc) * dt;
        w.y += w.vy * dt;
        const a = Math.sin(k * Math.PI) * (w.spark ? 0.88 : 0.40);
        if (w.spark) {
          c.fillStyle = `rgba(232, 165, 255, ${a})`;
          c.beginPath();
          c.arc(w.x, w.y, Math.max(1.2, 2.0 * sc), 0, Math.PI * 2);
          c.fill();
        } else {
          c.fillStyle = `rgba(162, 68, 240, ${a})`;
          c.beginPath();
          c.arc(w.x, w.y, w.r * (0.7 + k * 1.25), 0, Math.PI * 2);
          c.fill();
        }
      }
      c.restore();
    } else if (active.kind === 'ice') {
      const center = mapPt(0.622, 0.342);
      const sc = center.s;
      const rx = 34 * sc, ry = 17 * sc;
      active.spawnT -= dt;
      if (active.spawnT <= 0 && prog < 0.82) {
        active.spawnT = 0.75;
        active.ripples.push({
          x: center.x + (Math.random() - 0.5) * rx * 1.1,
          y: center.y + (Math.random() - 0.5) * ry * 1.1,
          life: 0, max: 2.2,
        });
        active.sparks.push({
          x: center.x + (Math.random() - 0.5) * rx * 1.3,
          y: center.y + (Math.random() - 0.5) * ry * 1.2,
          life: 0, max: 1.4,
        });
      }
      c.save();
      c.beginPath();
      c.ellipse(center.x, center.y, rx, ry, 0, 0, Math.PI * 2);
      c.clip();
      for (let i = active.ripples.length - 1; i >= 0; i--) {
        const rp = active.ripples[i];
        rp.life += dt;
        if (rp.life >= rp.max) { active.ripples.splice(i, 1); continue; }
        const k = rp.life / rp.max;
        c.strokeStyle = `rgba(215, 250, 255, ${(1 - k) * 0.50 * env})`;
        c.lineWidth = Math.max(1, 1.3 * sc);
        c.beginPath();
        c.ellipse(rp.x, rp.y, (4 + k * 15) * sc, (2 + k * 7.5) * sc, 0, 0, Math.PI * 2);
        c.stroke();
      }
      for (const fl of active.floes) {
        const wobble = Math.sin(active.t * 1.35 + fl.phase);
        const driftX = Math.cos(active.t * 0.65 + fl.phase) * 4.5 * sc;
        const driftY = wobble * 2.2 * sc;
        const fx = center.x + Math.cos(fl.ang) * rx * fl.rad + driftX;
        const fy = center.y + Math.sin(fl.ang) * ry * fl.rad + driftY;
        c.save();
        c.translate(fx, fy);
        c.rotate(wobble * 0.11);
        c.fillStyle = `rgba(225, 249, 255, ${0.76 * env})`;
        c.strokeStyle = `rgba(120, 215, 255, ${0.82 * env})`;
        c.lineWidth = Math.max(1, 1.1 * sc);
        c.beginPath();
        const sz = fl.size * sc;
        c.moveTo(-sz, -sz * 0.25);
        c.lineTo(-sz * 0.2, -sz * 0.55);
        c.lineTo(sz * 0.9, -sz * 0.2);
        c.lineTo(sz * 0.6, sz * 0.45);
        c.lineTo(-sz * 0.6, sz * 0.35);
        c.closePath();
        c.fill();
        c.stroke();
        c.restore();
      }
      for (let i = active.sparks.length - 1; i >= 0; i--) {
        const sp = active.sparks[i];
        sp.life += dt;
        if (sp.life >= sp.max) { active.sparks.splice(i, 1); continue; }
        const a = Math.sin((sp.life / sp.max) * Math.PI) * 0.9 * env;
        const sz = 3.0 * sc;
        c.strokeStyle = `rgba(255, 255, 255, ${a})`;
        c.lineWidth = Math.max(1, 1.2 * sc);
        c.beginPath();
        c.moveTo(sp.x - sz, sp.y); c.lineTo(sp.x + sz, sp.y);
        c.moveTo(sp.x, sp.y - sz); c.lineTo(sp.x, sp.y + sz);
        c.stroke();
      }
      c.restore();
    } else if (active.kind === 'pitch') {
      const gateNx = 0.354, gateNy = 0.515;
      const pitchCx = 0.378, pitchCy = 0.585;
      const playing = active.t > 2.2 && active.t < active.dur - 2.6;
      const returning = active.t >= active.dur - 2.6;

      if (playing) {
        active.kickT -= dt;
        if (active.kickT <= 0) {
          active.kickT = 1.35 + Math.random() * 0.7;
          const u = (Math.random() - 0.5) * 0.042;
          const v = (Math.random() - 0.5) * 0.028;
          active.ball.tx = pitchCx + u;
          active.ball.ty = pitchCy + v;
          for (const pl of active.players) {
            pl.tx = pitchCx + Math.max(-0.028, Math.min(0.028, u + (Math.random() - 0.5) * 0.028));
            pl.ty = pitchCy + Math.max(-0.020, Math.min(0.020, v + (Math.random() - 0.5) * 0.022));
          }
        }
      }

      const b = active.ball;
      b.x += (b.tx - b.x) * Math.min(1, dt * 2.4);
      b.y += (b.ty - b.y) * Math.min(1, dt * 2.4);

      const drawList = [];
      for (const pl of active.players) {
        if (active.t < pl.delay) continue;
        const gx = returning ? gateNx : pl.tx;
        const gy = returning ? gateNy : pl.ty;
        const dx = gx - pl.x, dy = gy - pl.y;
        const d = Math.hypot(dx, dy);
        const speed = returning ? 0.055 : 0.042;
        if (d > 0.0008) {
          const step = Math.min(d, speed * dt);
          pl.x += (dx / d) * step;
          pl.y += (dy / d) * step;
          pl.stride += dt * 7.5;
        }
        // Fade cleanly right at the stone castle doorway
        const gateDist = Math.hypot(pl.x - gateNx, pl.y - gateNy);
        const gateAlpha = Math.min(1, gateDist / 0.018);
        if (gateAlpha <= 0.04) continue;
        const pt = mapPt(pl.x, pl.y);
        drawList.push({ y: pt.y, pt, pl, moving: d > 0.0012, alpha: gateAlpha });
      }
      drawList.sort((a, b2) => a.y - b2.y);

      for (const item of drawList) {
        c.save();
        c.globalAlpha = item.alpha;
        drawMiniFigure(c, item.pt.x, item.pt.y, item.pt.s, item.pl, item.moving, item.pl.stride);
        c.restore();
      }
      if (playing) {
        const bp = mapPt(b.x, b.y);
        c.save();
        c.fillStyle = '#ffffff';
        c.strokeStyle = '#1b1b1b';
        c.lineWidth = Math.max(0.6, 0.8 * bp.s);
        c.beginPath();
        c.arc(bp.x, bp.y, Math.max(1.3, 1.7 * bp.s), 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.restore();
      }
    }

    if (active.t >= active.dur) {
      active = null;
      cooldown = 1.0 + Math.random() * 1.0;
    }
  }
  requestAnimationFrame(tick);
})();
