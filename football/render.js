/* Canvas rendering and character drawing. */
// ---------------------------------------------------------------- rendering
function drawCartoonProp(st, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const ink = '#24140a';
  if (st.id === 'emerald') {
    // Fluffy menu_map-style cartoon tree
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath(); ctx.ellipse(0, 4, 9, 5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#3f8a22';
    ctx.strokeStyle = ink; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, 0, 8.2, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#6ec936';
    ctx.beginPath(); ctx.arc(-2, -2, 5.4, 0, TAU); ctx.fill();
    ctx.fillStyle = '#a4e85c';
    ctx.beginPath(); ctx.arc(-3.5, -3.5, 2.2, 0, TAU); ctx.fill();
  } else if (st.id === 'frost') {
    // Faceted cartoon ice crystal
    ctx.fillStyle = 'rgba(18,54,84,0.22)';
    ctx.beginPath(); ctx.ellipse(0, 5, 8, 4, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#53c3f5';
    ctx.strokeStyle = ink; ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -9); ctx.lineTo(6.5, -1); ctx.lineTo(4, 5); ctx.lineTo(-4, 5); ctx.lineTo(-6.5, -1);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#d6f5ff';
    ctx.beginPath(); ctx.moveTo(0, -7.5); ctx.lineTo(-4.2, -1); ctx.lineTo(0, 2); ctx.closePath(); ctx.fill();
  } else if (st.id === 'crypt') {
    // Glowing purple arcane crystal spire
    ctx.fillStyle = 'rgba(15,6,30,0.28)';
    ctx.beginPath(); ctx.ellipse(0, 5, 8, 4, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#9b4dff';
    ctx.strokeStyle = ink; ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -9); ctx.lineTo(5.8, -1); ctx.lineTo(3.6, 5); ctx.lineTo(-3.6, 5); ctx.lineTo(-5.8, -1);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e5b8ff';
    ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(-3.5, -1); ctx.lineTo(0, 2.5); ctx.closePath(); ctx.fill();
  } else {
    // Glowing cartoon lava boulder
    ctx.fillStyle = 'rgba(20,6,2,0.28)';
    ctx.beginPath(); ctx.ellipse(0, 4, 9, 4.5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#4a291f';
    ctx.strokeStyle = ink; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, 0, 7.6, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#ff9830'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(-4, -1); ctx.lineTo(0, 1); ctx.lineTo(4, -2); ctx.stroke();
  }
  ctx.restore();
}

const STADIUM_THEME = {
  emerald: { top: '#293623', mid: '#303b25', low: '#161b19', frame: '#492e20', apron: '#597239', line: '#e8e7c8' },
  frost:   { top: '#24507a', mid: '#2c5f8c', low: '#122a42', frame: '#34597c', apron: '#8fc4e2', line: '#ffffff' },
  crypt:   { top: '#1d1533', mid: '#271b42', low: '#100b1d', frame: '#1f1633', apron: '#4b3a6c', line: '#f1e4ff' },
  volcano: { top: '#33201a', mid: '#432519', low: '#1a0f0c', frame: '#2c1a16', apron: '#7c4028', line: '#fff0cd' },
};
const stadiumTurfs = {};
let stadiumPitchCache = null;
function getStadiumTurf() {
  const id = curStage().id;
  return stadiumTurfs[id] ||= (() => {
    const image = new Image();
    image.src = `arenas/football/${id}-turf.webp`;
    return image;
  })();
}

let backFans, frontFans, sideFans;
function getBackFans() {
  if (!backFans) { backFans = new Image(); backFans.src = 'arenas/football/fans-back.webp'; }
  return backFans;
}
function getFrontFans() {
  if (!frontFans) { frontFans = new Image(); frontFans.src = 'arenas/football/fans-front.webp'; }
  return frontFans;
}
function getSideFans() {
  if (!sideFans) { sideFans = new Image(); sideFans.src = 'arenas/football/fans-side.webp'; }
  return sideFans;
}

function isLoadedImage(image) { return image.complete && image.naturalWidth > 0; }

let stadiumSeatingCache;
function stadiumSeating() {
  const { cw, ch, ox, oy, sx, sy } = view;
  const width = H * sx, height = W * sy;
  const key = [cw, ch, ox, oy, width, height].join();
  if (stadiumSeatingCache?.key === key) return stadiumSeatingCache;
  const size = clamp(Math.min(ch * 0.088, cw * 0.06), 24, 58);
  const radius = Math.min(size * 0.35, width / 2, height / 2);
  const x0 = ox + radius, x1 = ox + width - radius;
  const y0 = oy + radius, y1 = oy + height - radius;
  const wide = x1 - x0, tall = y1 - y0;
  const sides = [wide, tall, wide, tall];
  const corners = [[x1, y0], [x1, y1], [x0, y1], [x0, y0]];
  const reach = Math.hypot(x0, Math.max(y0, ch - y1)) - radius;
  const seats = [], tiers = [];
  // Sample each closed row at equal intervals, including the corner arcs.
  // A corner belongs to the same row as both adjoining edges.
  for (let row = 0, offset = size * 0.58; offset < reach + size / 2; row++, offset += size * 0.65) {
    const r = radius + offset;
    const bend = r * Math.PI / 2;
    const loop = 2 * (wide + tall) + 4 * bend;
    const count = Math.max(1, Math.round(loop / (size * 0.79)));
    tiers.push(offset);
    for (let i = 0; i < count; i++) {
      let d = (i + (row % 2 ? 0.67 : 0.17)) * loop / count;
      let side = 0;
      while (side < 3 && d >= sides[side] + bend) d -= sides[side++] + bend;
      let x, y, facing = side;
      if (d < sides[side]) {
        if (side === 0) { x = x0 + d; y = y0 - r; }
        else if (side === 1) { x = x1 + r; y = y0 + d; }
        else if (side === 2) { x = x1 - d; y = y1 + r; }
        else { x = x0 - r; y = y1 - d; }
      } else {
        const turn = Math.min(Math.PI / 2, (d - sides[side]) / r);
        const angle = (side - 1) * Math.PI / 2 + turn;
        x = corners[side][0] + r * Math.cos(angle);
        y = corners[side][1] + r * Math.sin(angle);
        if (turn > Math.PI / 4) facing = (side + 1) % 4;
      }
      if (x < -size / 2 || x > cw + size / 2 || y < -size / 2 || y > ch + size / 2 + 5) continue;
      seats.push({ x, y, facing, row, cell: (i * 5 + row * 7) % 12, phase: i * 1.7 + row * 1.3 });
    }
  }
  seats.sort((a, b) => a.y - b.y);
  return stadiumSeatingCache = { key, seats, tiers, size, radius, width, height };
}

function drawExhibitionStands() {
  const { cw, ch, ox, oy } = view;
  const theme = STADIUM_THEME[curStage().id];
  const { seats, tiers, size, radius, width, height } = stadiumSeating();
  const backdrop = ctx.createLinearGradient(0, 0, 0, ch);
  backdrop.addColorStop(0, theme.top);
  backdrop.addColorStop(0.5, theme.mid);
  backdrop.addColorStop(1, theme.low);
  ctx.fillStyle = backdrop;
  ctx.fillRect(0, 0, cw, ch);

  ctx.strokeStyle = 'rgba(0,0,0,0.22)';
  ctx.lineWidth = size * 0.22;
  for (const tier of tiers) {
    const d = tier + size * 0.24;
    rr(ctx, ox - d, oy - d, width + 2 * d, height + 2 * d, radius + d);
    ctx.stroke();
  }

  const threat = ball.owner === null && Math.hypot(ball.vx, ball.vy) > 160 &&
    (ball.y < P.y0 + 130 || ball.y > P.y1 - 130);
  const wave = crowdCheer > 0 ? { amp: 3.4, speed: 11 } : threat || finale.on ? { amp: 2, speed: 8 } : { amp: 0.8, speed: 3 };
  const sideFans = getSideFans();
  const sheets = [getFrontFans(), sideFans, getBackFans(), sideFans];
  const loaded = sheets.map(isLoadedImage);
  const half = size / 2;
  for (const seat of seats) {
    if (!loaded[seat.facing]) continue;
    const fans = sheets[seat.facing], cell = fans.naturalWidth / 12;
    const y = seat.y - Math.max(0, Math.sin(tGlobal * wave.speed + seat.phase)) * wave.amp * 1.3;
    ctx.globalAlpha = Math.max(0.72, 1 - seat.row * 0.045);
    if (seat.facing === 1) {
      ctx.save();
      ctx.translate(seat.x, y);
      ctx.scale(-1, 1);
      ctx.drawImage(fans, seat.cell * cell, 0, cell, fans.naturalHeight, -half, -half, size, size);
      ctx.restore();
    } else {
      ctx.drawImage(fans, seat.cell * cell, 0, cell, fans.naturalHeight, seat.x - half, y - half, size, size);
    }
  }
  ctx.globalAlpha = 1;
}

function drawArenaBackdrop() {
  if (isHorizontalMatch()) {
    drawExhibitionStands();
    return;
  }
  const st = curStage();
  const cw = view.cw, ch = view.ch;
  const t = tGlobal;
  const ink = '#24140a';

  ctx.save();
  // Stage-matched cartoon terrain surround (no ocean water!)
  const bg = ctx.createLinearGradient(0, 0, 0, ch);
  if (st.id === 'frost') {
    bg.addColorStop(0, '#c8efff');
    bg.addColorStop(1, '#7ec4eb');
  } else if (st.id === 'crypt') {
    bg.addColorStop(0, '#2c1c4a');
    bg.addColorStop(1, '#160d29');
  } else if (st.id === 'volcano') {
    bg.addColorStop(0, '#442016');
    bg.addColorStop(1, '#210e0a');
  } else {
    // emerald meadow
    bg.addColorStop(0, '#58ab34');
    bg.addColorStop(1, '#347422');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, cw, ch);

  // Subtle cartoon terrain texture matching each arena
  const stepX = 72, stepY = 56;
  if (st.id === 'emerald') {
    ctx.strokeStyle = 'rgba(255,255,210,0.22)';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    for (let row = 0; row * stepY < ch + stepY; row++) {
      const offX = (row % 2) * 36;
      const gy = row * stepY + 24;
      for (let col = 0; col * stepX < cw + stepX; col++) {
        const gx = col * stepX + offX;
        ctx.beginPath();
        ctx.moveTo(gx - 4, gy + 3); ctx.lineTo(gx - 6, gy - 3);
        ctx.moveTo(gx, gy + 3); ctx.lineTo(gx, gy - 4);
        ctx.moveTo(gx + 4, gy + 3); ctx.lineTo(gx + 6, gy - 2);
        ctx.stroke();
      }
    }
  } else if (st.id === 'frost') {
    ctx.fillStyle = 'rgba(255,255,255,0.26)';
    for (let row = 0; row * stepY < ch + stepY; row++) {
      const offX = (row % 2) * 38;
      const sy = row * stepY + 24;
      for (let col = 0; col * stepX < cw + stepX; col++) {
        const sx = col * stepX + offX;
        ctx.beginPath();
        ctx.ellipse(sx, sy, 22, 8, 0, 0, TAU);
        ctx.fill();
      }
    }
  } else if (st.id === 'crypt') {
    ctx.strokeStyle = 'rgba(186,120,255,0.16)';
    ctx.lineWidth = 1.6;
    for (let x = 0; x < cw; x += 54) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, ch); ctx.stroke();
    }
    for (let y = 0; y < ch; y += 54) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(cw, y); ctx.stroke();
    }
  } else if (st.id === 'volcano') {
    const glow = 0.28 + 0.14 * Math.sin(t * 2.4);
    ctx.strokeStyle = `rgba(255,112,32,${glow})`;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    for (let row = 0; row * stepY < ch + stepY; row++) {
      const offX = (row % 2) * 36;
      const ly = row * stepY + 26;
      for (let col = 0; col * stepX < cw + stepX; col++) {
        const lx = col * stepX + offX;
        ctx.beginPath();
        ctx.moveTo(lx - 14, ly);
        ctx.lineTo(lx - 3, ly - 5);
        ctx.lineTo(lx + 10, ly + 4);
        ctx.stroke();
      }
    }
  }

  // Compute the pitch's screen bounding box to frame the cartoon stadium collar
  let bx, by, bw, bh;
  if (isHorizontalMatch()) {
    bx = view.ox; by = view.oy; bw = H * view.sx; bh = W * view.sy;
  } else {
    bx = view.ox; by = view.oy; bw = W * view.s; bh = H * view.s;
  }

  // Soft stadium ground shadow
  const pad = 16;
  ctx.fillStyle = 'rgba(0,0,0,0.24)';
  rr(ctx, bx - pad - 5, by - pad - 3, bw + (pad + 5) * 2, bh + (pad + 6) * 2, 30);
  ctx.fill();

  // Outer carved stadium rim with crisp cartoon ink outline
  ctx.fillStyle = st.shore || '#d9b56b';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3.5;
  rr(ctx, bx - pad, by - pad, bw + pad * 2, bh + pad * 2, 24);
  ctx.fill();
  ctx.stroke();

  // Inner turf / ice / stone collar
  const padIn = 8;
  ctx.fillStyle = st.island || st.rim;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.4;
  rr(ctx, bx - padIn, by - padIn, bw + padIn * 2, bh + padIn * 2, 16);
  ctx.fill();
  ctx.stroke();

  // Decorative arena-themed cartoon props on wide screen margins
  const sideMargin = bx - pad - 18;
  if (sideMargin > 16) {
    const spots = [
      [bx - pad - 34, by + bh * 0.22],
      [bx - pad - 28, by + bh * 0.76],
      [bx + bw + pad + 34, by + bh * 0.24],
      [bx + bw + pad + 30, by + bh * 0.74],
    ];
    for (const [px, py] of spots) {
      if (px < 16 || px > cw - 16) continue;
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath(); ctx.ellipse(px, py + 8, 15, 7, 0, 0, TAU); ctx.fill();
      if (st.id === 'emerald') {
        // Cartoon lush tree canopy
        ctx.fillStyle = '#2f8a28';
        ctx.strokeStyle = ink; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(px, py, 14, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#67cf3c';
        ctx.beginPath(); ctx.arc(px - 3, py - 3, 9, 0, TAU); ctx.fill();
      } else if (st.id === 'frost') {
        // Cartoon faceted ice crystal cluster
        ctx.fillStyle = '#9be8ff';
        ctx.strokeStyle = ink; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px, py - 14); ctx.lineTo(px + 10, py + 2);
        ctx.lineTo(px + 4, py + 9); ctx.lineTo(px - 8, py + 7);
        ctx.lineTo(px - 11, py - 2); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#e8fbff';
        ctx.beginPath();
        ctx.moveTo(px, py - 12); ctx.lineTo(px + 4, py - 1); ctx.lineTo(px - 4, py); ctx.closePath();
        ctx.fill();
      } else if (st.id === 'crypt') {
        // Glowing purple arcane crystal
        ctx.fillStyle = '#8f3be0';
        ctx.strokeStyle = ink; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px, py - 15); ctx.lineTo(px + 9, py);
        ctx.lineTo(px + 3, py + 9); ctx.lineTo(px - 7, py + 7);
        ctx.lineTo(px - 9, py - 2); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#e3a6ff';
        ctx.beginPath();
        ctx.moveTo(px, py - 12); ctx.lineTo(px + 3, py - 1); ctx.lineTo(px - 3, py); ctx.closePath();
        ctx.fill();
      } else {
        // Volcanic basalt rock with glowing magma crack
        ctx.fillStyle = '#5c3324';
        ctx.strokeStyle = ink; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.ellipse(px, py, 14, 9, 0, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#ff8c2b'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(px - 6, py - 1); ctx.lineTo(px, py + 2); ctx.lineTo(px + 6, py - 2); ctx.stroke();
      }
    }
  }
  ctx.restore();
}

function drawPitch(t, cheering) {
  if (isHorizontalMatch()) {
    const turf = getStadiumTurf();
    if (isLoadedImage(turf) && drawExhibitionPitch(turf)) return;
  }
  const st = curStage();
  const ink = '#24140a';

  // outer cartoon island rim
  ctx.fillStyle = st.rim;
  ctx.fillRect(0, 0, W, H);

  // cartoony wooden / stone stands (top & bottom bands)
  ctx.fillStyle = st.stands;
  ctx.fillRect(0, 0, W, P.y0);
  ctx.fillRect(0, P.y1, W, H - P.y1);
  // wooden / stone step planks
  ctx.strokeStyle = 'rgba(36,20,10,0.28)';
  ctx.lineWidth = 1.6;
  for (let y = 12; y < P.y0 - 4; y += 11) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  for (let y = P.y1 + 10; y < H; y += 11) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

  // chunky stadium parapet wall separating stands from pitch
  const wallH = 6;
  ctx.fillStyle = st.wall || '#7a4d22';
  ctx.fillRect(0, P.y0 - wallH, W, wallH);
  ctx.fillRect(0, P.y1, W, wallH);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, P.y0 - wallH); ctx.lineTo(W, P.y0 - wallH);
  ctx.moveTo(0, P.y1 + wallH); ctx.lineTo(W, P.y1 + wallH);
  ctx.stroke();

  // cel-shaded cartoon crowd with crisp dark outlines
  const cheerAmp = cheering ? 2.8 : 0.9;
  const cheerSpd = cheering ? 11.0 : 3.2;
  ctx.lineWidth = 1.25;
  ctx.strokeStyle = ink;
  for (const c of CROWD) {
    const bounce = Math.sin(t * cheerSpd + c.ph) * cheerAmp;
    const y = c.y + bounce;
    ctx.fillStyle = c.shirt;
    rr(ctx, c.x - c.r * 1.35, y - c.r * 0.4, c.r * 2.7, c.r * 2.5, c.r * 0.9);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = c.skin;
    ctx.beginPath(); ctx.arc(c.x, y - c.r * 2.05, c.r * 1.0, 0, TAU); ctx.fill(); ctx.stroke();
  }

  // waving castle pennants on the stadium wall
  const flagCols = [TEAMS[0].light, '#ffd84d', TEAMS[1].light, '#ff6b6b'];
  for (let i = 0; i < 6; i++) {
    const fx = 28 + i * 60;
    if (fx > GX0 - 12 && fx < GX1 + 12) continue;
    const wave = Math.sin(t * 4.5 + i) * 1.8;
    ctx.fillStyle = flagCols[i % flagCols.length];
    ctx.strokeStyle = ink; ctx.lineWidth = 1.3;
    // top banner
    ctx.beginPath();
    ctx.moveTo(fx - 5, P.y0 - wallH);
    ctx.lineTo(fx + 5, P.y0 - wallH);
    ctx.lineTo(fx + wave, P.y0 - wallH - 9);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // bottom banner
    ctx.beginPath();
    ctx.moveTo(fx - 5, P.y1 + wallH);
    ctx.lineTo(fx + 5, P.y1 + wallH);
    ctx.lineTo(fx + wave, P.y1 + wallH + 9);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }

  // pitch stripes (vibrant menu_map cel-shaded turf)
  const bandH = (P.y1 - P.y0) / 8;
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? st.stripeA : st.stripeB;
    ctx.fillRect(P.x0, P.y0 + i * bandH, P.x1 - P.x0, bandH + 0.6);
  }
  // volcano glowing lava rim
  if (st.id === 'volcano') {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,140,38,0.72)';
    ctx.lineWidth = 5;
    ctx.strokeRect(P.x0 - 2, P.y0 - 2, P.x1 - P.x0 + 4, P.y1 - P.y0 + 4);
    ctx.restore();
  }
  // warm sunlit cel-shading across the pitch
  const dg = ctx.createLinearGradient(0, P.y0, 0, P.y1);
  dg.addColorStop(0, 'rgba(255,250,210,0.08)');
  dg.addColorStop(0.5, 'rgba(0,0,0,0)');
  dg.addColorStop(1, 'rgba(18,10,4,0.11)');
  ctx.fillStyle = dg;
  ctx.fillRect(P.x0, P.y0, P.x1 - P.x0, P.y1 - P.y0);

  // thematic cartoon patches (tufts / ice glints / rune stones / embers)
  for (const pt of PATCHES) {
    ctx.fillStyle = st.patch;
    ctx.beginPath(); ctx.ellipse(pt.x, pt.y, pt.rx, pt.ry, 0, 0, TAU); ctx.fill();
  }

  // subtle center arcane crest ring
  ctx.save();
  ctx.fillStyle = st.id === 'crypt' ? 'rgba(190,130,255,0.12)' : 'rgba(255,255,255,0.07)';
  ctx.beginPath(); ctx.arc(180, CY, 44, 0, TAU); ctx.fill();
  ctx.restore();

  // crisp dark cartoon outline around the pitch turf + wooden corner posts
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3.2;
  ctx.strokeRect(P.x0 - 1.5, P.y0 - 1.5, P.x1 - P.x0 + 3, P.y1 - P.y0 + 3);

  drawPitchMarkings(st.line);

  // cute menu_map-style environmental props tucked into the four outer corners
  drawCartoonProp(st, 10, P.y0 - 16, 0.9);
  drawCartoonProp(st, W - 10, P.y0 - 16, 0.9);
  drawCartoonProp(st, 10, P.y1 + 16, 0.9);
  drawCartoonProp(st, W - 10, P.y1 + 16, 0.9);
  drawCartoonProp(st, 8, CY - 120, 0.72);
  drawCartoonProp(st, W - 8, CY - 120, 0.72);
  drawCartoonProp(st, 8, CY + 120, 0.72);
  drawCartoonProp(st, W - 8, CY + 120, 0.72);

  drawGoal(P.y0, -1, TEAMS[1].light);
  drawGoal(P.y1, 1, TEAMS[0].light);
}

function drawPitchMarkings(lineColor) {
  const drawPitchLines = () => {
    ctx.strokeRect(P.x0, P.y0, P.x1 - P.x0, P.y1 - P.y0);
    ctx.beginPath(); ctx.moveTo(P.x0, CY); ctx.lineTo(P.x1, CY); ctx.stroke();
    ctx.beginPath(); ctx.arc(180, CY, 46, 0, TAU); ctx.stroke();
    ctx.strokeRect(88, P.y0, 184, 88);
    ctx.strokeRect(88, P.y1 - 88, 184, 88);
    ctx.strokeRect(128, P.y0, 104, 34);
    ctx.strokeRect(128, P.y1 - 34, 104, 34);
    ctx.beginPath(); ctx.arc(180, P.y0 + 62, 42, 0.665, 2.476); ctx.stroke();
    ctx.beginPath(); ctx.arc(180, P.y1 - 62, 42, Math.PI + 0.665, Math.PI + 2.476); ctx.stroke();
    ctx.beginPath(); ctx.arc(P.x0, P.y0, 12, 0, Math.PI / 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(P.x1, P.y0, 12, Math.PI / 2, Math.PI); ctx.stroke();
    ctx.beginPath(); ctx.arc(P.x0, P.y1, 12, -Math.PI / 2, 0); ctx.stroke();
    ctx.beginPath(); ctx.arc(P.x1, P.y1, 12, Math.PI, Math.PI * 1.5); ctx.stroke();
  };
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.save();
  ctx.translate(0, 1.2);
  ctx.strokeStyle = 'rgba(20,12,6,0.22)';
  ctx.lineWidth = 3.1;
  drawPitchLines();
  ctx.restore();
  ctx.strokeStyle = lineColor;
  ctx.lineWidth = 2.6;
  drawPitchLines();
  // center & penalty spots
  ctx.fillStyle = lineColor;
  ctx.beginPath(); ctx.arc(180, CY, 3.4, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(180, P.y0 + 62, 2.4, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(180, P.y1 - 62, 2.4, 0, TAU); ctx.fill();

}

function drawExhibitionPitch(turf) {
  const st = curStage(), theme = STADIUM_THEME[st.id];
  const key = [st.id, TEAMS[0].light, TEAMS[1].light].join();
  if (stadiumPitchCache?.key !== key) {
    const surface = document.createElement?.('canvas');
    const paint = surface?.getContext?.('2d');
    if (!paint) return false;
    surface.width = W * 2; surface.height = H * 2;
    const liveContext = ctx;
    ctx = paint;
    try {
      ctx.setTransform(2, 0, 0, 2, 0, 0);
      ctx.fillStyle = theme.frame;
      rr(ctx, 0, 0, W, H, 16);
      ctx.fill();
      ctx.strokeStyle = theme.apron;
      ctx.lineWidth = 2.5;
      rr(ctx, 3, 3, W - 6, H - 6, 13);
      ctx.stroke();
      ctx.fillStyle = theme.apron;
      rr(ctx, 8, 8, W - 16, H - 16, 10);
      ctx.fill();
      ctx.save();
      ctx.translate(P.x0, P.y1);
      ctx.rotate(-Math.PI / 2);
      ctx.drawImage(turf, 0, 0, P.y1 - P.y0, P.x1 - P.x0);
      ctx.restore();
      const band = (P.y1 - P.y0) / 8;
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = i % 2 ? 'rgba(20,24,20,.12)' : 'rgba(255,246,205,.08)';
        ctx.fillRect(P.x0, P.y0 + i * band, P.x1 - P.x0, band);
      }
      ctx.fillStyle = 'rgba(251,241,192,.07)';
      ctx.beginPath(); ctx.arc(180, CY, 44, 0, TAU); ctx.fill();
      drawPitchMarkings(theme.line);
      drawGoal(P.y0, -1, TEAMS[1].light);
      drawGoal(P.y1, 1, TEAMS[0].light);
      for (const [goalY, side, color] of [[P.y0, -1, TEAMS[1].light], [P.y1, 1, TEAMS[0].light]]) {
        for (const x of [GX0, GX1]) {
          ctx.save();
          ctx.translate(x, goalY + side * 4);
          ctx.rotate(-Math.PI / 2);
          ctx.fillStyle = color;
          ctx.strokeStyle = '#40302b'; ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(0, -13); ctx.lineTo(5, -6); ctx.lineTo(1, 2); ctx.lineTo(-4, -5);
          ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#fff6db';
          ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(2, -6); ctx.lineTo(-1, -6); ctx.closePath(); ctx.fill();
          ctx.restore();
        }
      }
    } finally { ctx = liveContext; }
    stadiumPitchCache = { key, surface };
  }
  ctx.drawImage(stadiumPitchCache.surface, 0, 0, W, H);
  return true;
}

function drawMatchGround() {
  const t = tGlobal;
  const st = curStage();
  drawPitch(t, crowdCheer > 0);
  // arcane runes on the pitch
  for (const r of runes) {
    const bob = Math.sin(t * 4.5 + r.ph) * 2.6;
    const pulse = 0.65 + 0.35 * Math.sin(t * 6 + r.ph);
    const rad = 12.5;
    const img = RUNE_ART[r.kind.id];
    const hasImg = img && img.complete && img.naturalWidth > 0;
    ctx.save();
    ctx.globalAlpha = clamp(r.life, 0, 1) * 0.95;
    // Soft ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath(); ctx.ellipse(r.x, r.y + 8, 10, 4.2, 0, 0, TAU); ctx.fill();
    // Pulsing outer arcane ring
    ctx.strokeStyle = r.kind.color;
    ctx.lineWidth = 1.7;
    ctx.beginPath(); ctx.arc(r.x, r.y + bob, rad + 1.5 + pulse * 3, 0, TAU); ctx.stroke();
    // Medallion body (upright in horizontal mode)
    ctx.translate(r.x, r.y + bob);
    if (isHorizontalMatch()) ctx.rotate(-Math.PI / 2);
    if (hasImg) {
      ctx.save();
      ctx.beginPath(); ctx.arc(0, 0, rad, 0, TAU); ctx.clip();
      const drawSize = rad * 2.14;
      ctx.drawImage(img, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
      ctx.restore();
      ctx.strokeStyle = r.kind.color;
      ctx.lineWidth = 1.9;
      ctx.beginPath(); ctx.arc(0, 0, rad, 0, TAU); ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(18,12,34,0.82)';
      ctx.beginPath(); ctx.arc(0, 0, 9.5, 0, TAU); ctx.fill();
      ctx.strokeStyle = r.kind.color;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = r.kind.color;
      ctx.font = '900 11px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(r.kind.icon, 0, 0.5);
    }
    ctx.restore();
  }

  // dynamic stage event visuals (Frostbite icy patch)
  if (stageEvent.active && stageEvent.active.type === 'frost') {
    const ev = stageEvent.active;
    const fade = Math.min(1, ev.life * 2);
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.translate(ev.x, ev.y);
    if (isHorizontalMatch()) ctx.rotate(-Math.PI / 2);
    ctx.scale(1, 0.78);
    const g = ctx.createRadialGradient(0, 0, 6, 0, 0, ev.r);
    g.addColorStop(0, 'rgba(220,250,255,0.44)');
    g.addColorStop(0.65, 'rgba(135,215,250,0.28)');
    g.addColorStop(1, 'rgba(135,215,250,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, ev.r, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(235,252,255,0.68)';
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(0, 0, ev.r * 0.88, 0, TAU); ctx.stroke();
    ctx.restore();
  }

  // lingering spell zones (Wizard Frost Zones & Avengers Reflective Shield Domes)
  for (const z of zones) {
    const k = clamp(z.life / z.max, 0, 1);
    const fade = Math.min(1, z.life * 2.2);
    ctx.save();
    ctx.translate(z.x, z.y);
    if (isHorizontalMatch()) ctx.rotate(-Math.PI / 2);
    ctx.scale(1, 0.78);
    if (z.kind === 'shield') {
      const g = ctx.createRadialGradient(0, 0, 6, 0, 0, z.r);
      g.addColorStop(0, 'rgba(110,200,255,0.16)');
      g.addColorStop(0.72, 'rgba(55,140,255,0.24)');
      g.addColorStop(1, 'rgba(255,82,82,0.06)');
      ctx.globalAlpha = fade;
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, z.r, 0, TAU); ctx.fill();
      // Rotating shield rim
      ctx.strokeStyle = z.color;
      ctx.globalAlpha = fade * (0.72 + 0.2 * Math.sin(t * 7));
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(0, 0, z.r * (0.96 + 0.03 * Math.sin(t * 6)), 0, TAU); ctx.stroke();
      ctx.strokeStyle = z.accent || '#ff5252';
      ctx.globalAlpha = fade * 0.65;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([7, 5]);
      ctx.rotate(-t * 1.1);
      ctx.beginPath(); ctx.arc(0, 0, z.r * 0.78, 0, TAU); ctx.stroke();
      ctx.setLineDash([]);
    } else {
      const g = ctx.createRadialGradient(0, 0, 4, 0, 0, z.r);
      g.addColorStop(0, 'rgba(165,235,255,0.28)');
      g.addColorStop(0.7, 'rgba(100,195,255,0.16)');
      g.addColorStop(1, 'rgba(100,195,255,0)');
      ctx.globalAlpha = fade;
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, z.r, 0, TAU); ctx.fill();
      ctx.strokeStyle = z.color;
      ctx.globalAlpha = fade * (0.45 + 0.2 * Math.sin(t * 5));
      ctx.lineWidth = 1.8;
      ctx.setLineDash([5, 5]);
      ctx.rotate(t * 0.6);
      ctx.beginPath(); ctx.arc(0, 0, z.r * (0.94 + 0.04 * k), 0, TAU); ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  // Interactive tutorial pitch markers (move target ring / goal arrow)
  if (tutorial.active && state === 'playing') {
    if (tutorial.step === 0) {
      const pulse = 1 + 0.14 * Math.sin(t * 6);
      ctx.save();
      ctx.translate(tutorial.targetX, tutorial.targetY);
      ctx.strokeStyle = '#ffe588';
      ctx.lineWidth = 3;
      ctx.globalAlpha = 0.9;
      ctx.beginPath(); ctx.arc(0, 0, 22 * pulse, 0, TAU); ctx.stroke();
      ctx.fillStyle = 'rgba(255, 229, 136, 0.22)';
      ctx.beginPath(); ctx.arc(0, 0, 18, 0, TAU); ctx.fill();
      ctx.restore();
    } else if (tutorial.step === 4) {
      const bob = Math.sin(t * 6) * 5;
      ctx.save();
      ctx.translate(180, P.y0 + 36 + bob);
      ctx.fillStyle = '#ffe588';
      ctx.strokeStyle = '#241404';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, -16); ctx.lineTo(13, 4); ctx.lineTo(5, 4); ctx.lineTo(5, 16);
      ctx.lineTo(-5, 16); ctx.lineTo(-5, 4); ctx.lineTo(-13, 4);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  }

  // AI spell telegraph warning ring (0.38s windup so players can dodge or counter-cast)
  if (aiTelegraph && aiTelegraph.caster && state === 'playing') {
    const c = aiTelegraph.caster;
    const prog = 1 - clamp(aiTelegraph.timer / aiTelegraph.max, 0, 1);
    ctx.save();
    ctx.translate(c.x, c.y + 4);
    ctx.strokeStyle = '#ff4d6d';
    ctx.fillStyle = 'rgba(255, 65, 100, 0.14)';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, 0, aiTelegraph.rad, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#ffe588';
    ctx.lineWidth = 2.8;
    ctx.beginPath(); ctx.arc(0, 0, aiTelegraph.rad * prog, 0, TAU); ctx.stroke();
    ctx.restore();
  }

  // magic circle under controlled player & pass target indicator
  const cp = players[controlled];
  if (isLocalSide(cp)) {
    drawMagicCircle(cp.x, cp.y + 4, '#ffe08a', 1);
    drawPassTarget(cp);
  }

  // stage ambient particles
  const amb = st.ambient;
  ctx.save();
  for (const a of ambients) {
    ctx.globalAlpha = amb === 'snow' ? 0.65 : amb === 'ember' ? 0.72 : amb === 'wisp' ? 0.5 : 0.35;
    ctx.fillStyle = amb === 'snow' ? '#e8f8ff' : amb === 'ember' ? '#ff8b3d' : amb === 'wisp' ? '#d49bff' : '#e6ff9e';
    ctx.beginPath();
    ctx.arc(a.x, a.y, a.r, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function drawMatchActors() {
  const t = tGlobal;
  const cp = players[controlled];
  // Players sorted by y, ball on top so it is never hidden behind a robe.
  const list = players.slice().sort((a, b) => a.y - b.y);
  for (const p of list) drawPlayer(p);
  // Summons: Necromancer Spectral Blockers & Hogwarts Patronus Guardians
  for (const s of summons) {
    const fade = Math.min(1, s.life * 2);
    const bob = Math.sin(t * 6 + s.x) * 2.5;
    ctx.save();
    ctx.translate(s.x, s.y);
    if (s.kind === 'patronus') {
      ctx.globalAlpha = fade * 0.94;
      const g = ctx.createRadialGradient(0, -4, 3, 0, -4, s.r + 10);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.45, '#fff0b3');
      g.addColorStop(1, 'rgba(255,217,102,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, -4, s.r + 10, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(0, -4 + bob * 0.5, s.r * 0.72, 0, TAU); ctx.stroke();
      // Luminous stag antlers crest
      ctx.strokeStyle = '#fff9e0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-4, -10); ctx.lineTo(-10, -20); ctx.moveTo(-7, -15); ctx.lineTo(-13, -15);
      ctx.moveTo(4, -10); ctx.lineTo(10, -20); ctx.moveTo(7, -15); ctx.lineTo(13, -15);
      ctx.stroke();
      ctx.restore();
      continue;
    }
    if (isHorizontalMatch()) ctx.rotate(-Math.PI / 2);
    ctx.globalAlpha = fade * 0.88;
    // base shadow & sigil
    ctx.fillStyle = 'rgba(20,8,38,0.42)';
    ctx.beginPath(); ctx.ellipse(0, 7, 11, 4, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = s.color;
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.ellipse(0, 7, 13, 5, 0, 0, TAU); ctx.stroke();
    // ghostly wraith body
    const g = ctx.createRadialGradient(0, -8 + bob, 2, 0, -4 + bob, 15);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.45, s.color);
    g.addColorStop(1, 'rgba(72,20,120,0.08)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, -8 + bob, 11, Math.PI, 0);
    ctx.lineTo(11, 4 + bob);
    ctx.lineTo(5, 1 + bob);
    ctx.lineTo(0, 5 + bob);
    ctx.lineTo(-5, 1 + bob);
    ctx.lineTo(-11, 4 + bob);
    ctx.closePath();
    ctx.fill();
    // glowing eyes
    ctx.fillStyle = '#fff3ff';
    ctx.beginPath(); ctx.arc(-3.5, -9 + bob, 1.8, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(3.5, -9 + bob, 1.8, 0, TAU); ctx.fill();
    ctx.restore();
  }
  if (isLocalSide(cp) && controlsLive()) drawControlledIndicator(cp);
  if (state === 'shootout' || state === 'paused') drawPenaltyAim();
  drawBall(ball);
  if (charging) drawAimArrow();
}

function drawMatchEffects() {
  const t = tGlobal;
  // Avengers chain-lightning arcs
  for (const arc of lightningArcs) {
    const k = clamp(arc.life / arc.max, 0, 1);
    ctx.save();
    ctx.globalAlpha = k;
    ctx.strokeStyle = arc.color;
    ctx.shadowColor = '#7ec8ff';
    ctx.shadowBlur = 10;
    ctx.lineWidth = 3.2 * k + 1;
    ctx.beginPath();
    ctx.moveTo(arc.x1, arc.y1);
    const segs = 5;
    for (let i = 1; i < segs; i++) {
      const f = i / segs;
      const mx = lerp(arc.x1, arc.x2, f) + (Math.sin(t * 60 + i * 7) * 9);
      const my = lerp(arc.y1, arc.y2, f) + (Math.cos(t * 55 + i * 5) * 9);
      ctx.lineTo(mx, my);
    }
    ctx.lineTo(arc.x2, arc.y2);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4 * k + 0.5;
    ctx.stroke();
    ctx.restore();
  }

  // particles
  for (const pt of particles) {
    const k = clamp(pt.life / pt.max, 0, 1);
    if (pt.ring) {
      ctx.save();
      ctx.globalAlpha = k * 0.85;
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, lerp(pt.r1, pt.r0, k), 0, TAU); ctx.stroke();
      ctx.restore();
    } else {
      ctx.save();
      ctx.globalAlpha = k;
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size * (0.5 + k * 0.5), 0, TAU); ctx.fill();
      ctx.restore();
    }
  }

  // floating texts
  for (const tx of texts) {
    const k = clamp(tx.life / tx.max, 0, 1);
    ctx.save();
    ctx.globalAlpha = clamp(k * 2.2, 0, 1);
    ctx.translate(tx.x, tx.y);
    if (isHorizontalMatch()) ctx.rotate(-Math.PI / 2);
    ctx.font = `italic 900 ${tx.size}px "Trebuchet MS", "Segoe UI", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(3.5, tx.size * 0.28);
    ctx.strokeStyle = 'rgba(18,10,32,0.92)';
    ctx.strokeText(tx.text, 0, 0);
    ctx.fillStyle = tx.color;
    ctx.fillText(tx.text, 0, 0);
    ctx.restore();
  }

  // Obsidian Crypt Arcane Eclipse tint
  if (stageEvent.active && stageEvent.active.type === 'crypt') {
    const ev = stageEvent.active;
    const fade = Math.min(1, ev.life * 2);
    ctx.save();
    ctx.fillStyle = `rgba(38, 12, 68, ${(0.22 * fade + 0.05 * Math.sin(t * 6)).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  if (flash > 0) {
    ctx.fillStyle = `rgba(255,255,255,${(flash * 0.35).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
  }
}

function drawGoal(lineY, side, postColor) {
  // side -1 = top goal (net above line), 1 = bottom goal (net below line)
  const y0 = side < 0 ? lineY - NET_D : lineY;
  const ink = '#24140a';
  ctx.fillStyle = 'rgba(20,12,30,0.44)';
  rr(ctx, GX0, y0, GOAL_W, NET_D, 4);
  ctx.fill();
  // crisp net grid
  ctx.save();
  ctx.beginPath(); rr(ctx, GX0, y0, GOAL_W, NET_D, 4); ctx.clip();
  ctx.strokeStyle = 'rgba(255,252,240,0.68)';
  ctx.lineWidth = 1.0;
  for (let x = GX0; x <= GX1; x += 8) { ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y0 + NET_D); ctx.stroke(); }
  for (let y = y0; y <= y0 + NET_D; y += 5) { ctx.beginPath(); ctx.moveTo(GX0, y); ctx.lineTo(GX1, y); ctx.stroke(); }
  ctx.restore();
  // chunky cartoon golden-wood goal frame with dark ink outline
  ctx.save();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 4.2;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (side < 0) {
    ctx.moveTo(GX0, lineY); ctx.lineTo(GX0, y0); ctx.lineTo(GX1, y0); ctx.lineTo(GX1, lineY);
  } else {
    ctx.moveTo(GX0, lineY); ctx.lineTo(GX0, y0 + NET_D); ctx.lineTo(GX1, y0 + NET_D); ctx.lineTo(GX1, lineY);
  }
  ctx.stroke();
  ctx.strokeStyle = '#ffd966';
  ctx.lineWidth = 2.0;
  ctx.stroke();
  ctx.restore();
  // faceted arcane crystal posts with dark outline
  for (const px of [GX0, GX1]) {
    ctx.save();
    ctx.shadowColor = postColor; ctx.shadowBlur = 8;
    ctx.fillStyle = postColor;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(px, lineY - 7.5); ctx.lineTo(px + 4.8, lineY); ctx.lineTo(px, lineY + 7.5); ctx.lineTo(px - 4.8, lineY);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.moveTo(px, lineY - 4.2); ctx.lineTo(px + 1.8, lineY - 0.5); ctx.lineTo(px, lineY + 2); ctx.lineTo(px - 1.8, lineY - 0.5);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

function drawMagicCircle(x, y, color, strength) {
  ctx.save();
  ctx.translate(x, y);
  if (isHorizontalMatch()) ctx.rotate(-Math.PI / 2);
  ctx.scale(1, 0.52);
  ctx.rotate(tGlobal * 1.4);
  ctx.strokeStyle = color;
  ctx.globalAlpha = 0.7 * strength;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, 21, 0, TAU); ctx.stroke();
  ctx.globalAlpha = 0.5 * strength;
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(0, 0, 16, 0, TAU); ctx.stroke();
  ctx.setLineDash([4, 4]);
  ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(0, 0, 18.5, 0, TAU); ctx.stroke();
  ctx.setLineDash([]);
  for (let i = 0; i < 6; i++) {
    const a = i * TAU / 6;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 10.5, Math.sin(a) * 10.5);
    ctx.lineTo(Math.cos(a) * 14.5, Math.sin(a) * 14.5);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPassTarget(cp) {
  if (state !== 'playing' || ball.owner !== cp.idx || cp.stun > 0 || charging) return;
  const mate = findPassTarget(cp, input.mag > 0.25) || findPassTarget(cp, false);
  if (!mate) return;
  const pulse = 0.5 + 0.5 * Math.sin(tGlobal * 8);
  const col = '#7affb8';
  ctx.save();
  // subtle dashed pass line
  ctx.strokeStyle = col;
  ctx.globalAlpha = 0.26 + pulse * 0.14;
  ctx.lineWidth = 1.6;
  ctx.setLineDash([4, 6]);
  ctx.beginPath();
  ctx.moveTo(cp.x, cp.y + 2);
  ctx.lineTo(mate.x, mate.y + 2);
  ctx.stroke();
  ctx.setLineDash([]);
  // target ring under receiving teammate
  ctx.translate(mate.x, mate.y + 4);
  if (isHorizontalMatch()) ctx.rotate(-Math.PI / 2);
  ctx.scale(1, 0.52);
  ctx.globalAlpha = 0.55 + pulse * 0.3;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 0, 15 + pulse * 2.5, 0, TAU);
  ctx.stroke();
  ctx.restore();
}

function playerSpriteLift(p) {
  const t = tGlobal;
  const pilot = EXHIBITION_MOVES[p.kind];
  const candidate = pilot ? emeraldCharacterArt(p) : null;
  const posed = hasCharacterArt(candidate);
  const art = posed ? candidate : CHARACTER_ART[p.kind];
  if (!hasCharacterArt(art)) return { height: 50, bob: 0 };
  const movement = clamp(p.moving / BASE_SPEED, 0, 1);
  const stride = Math.sin(t * 13 + p.seed);
  const pilotBob = p.kind === 'necro' ? 2 + Math.sin((p.stride || 0) * 1.6) * 1.5
    : p.kind === 'elf' ? Math.abs(Math.sin((p.stride || 0) * Math.PI / 2)) * 2.5
      : p.kind === 'barbarian' ? Math.abs(Math.sin((p.stride || 0) * Math.PI / 2)) * 1.1
        : pilot?.bob ? Math.abs(Math.sin((p.stride || 0) * Math.PI / 2)) * pilot.bob : 0;
  const bob = posed ? (movement > 0.15 ? pilotBob : 0)
    : movement > 0.15 ? Math.abs(stride) * 2 * movement : Math.sin(t * 2 + p.seed) * 0.5;
  return { height: art.height, bob };
}

function controlledIndicatorLayout(cp) {
  const lift = playerSpriteLift(cp);
  const headTop = 8 - lift.bob - lift.height;
  const bob = Math.sin(tGlobal * 6) * 2.2;
  const y = headTop - 12 + bob;
  return { y, headTop, tip: y + 6 };
}

function drawControlledIndicator(cp) {
  const x = 0, y = controlledIndicatorLayout(cp).y;
  ctx.save();
  ctx.translate(cp.x, cp.y);
  if (isHorizontalMatch()) ctx.rotate(-Math.PI / 2);
  if (CROWN_BADGE_ENABLED && settings.crownBadge && hasChampionCrown()) {
    // Unlockable Champion Crown badge (25+ career goals)
    ctx.fillStyle = '#ffd754';
    ctx.strokeStyle = '#5c3606';
    ctx.lineWidth = 1.6;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 6.5, y + 4);
    ctx.lineTo(x - 7.5, y - 3.5);
    ctx.lineTo(x - 3, y);
    ctx.lineTo(x, y - 5.5);
    ctx.lineTo(x + 3, y);
    ctx.lineTo(x + 7.5, y - 3.5);
    ctx.lineTo(x + 6.5, y + 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }
  ctx.fillStyle = '#ffe08a';
  ctx.strokeStyle = 'rgba(10,14,24,0.88)';
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y + 6);
  ctx.lineTo(x - 5.5, y - 1);
  ctx.lineTo(x + 5.5, y - 1);
  ctx.closePath();
  ctx.stroke();
  ctx.fill();
  ctx.restore();
}

function drawAimArrow() {
  const p = players[controlled];
  if (!p || !isLocalSide(p) || ball.owner !== controlled || p.stun > 0) return;
  const aim = getAim(p);
  const ax = aim.ax, ay = aim.ay;
  const sx = p.x + ax * 15, sy = p.y - 14 + ay * 15;
  const len = 26 + charge * 64;
  const ex = sx + ax * len, ey = sy + ay * len;
  const strong = charge >= 0.16;
  const sweet = charge >= 0.72 && charge <= 0.90;
  const col = sweet ? '#ff7a22' : charge > OVERHIT ? '#ff3d4f' : (charge > 0.78 ? '#ffd36b' : '#8fe3ff');
  const ang = Math.atan2(ay, ax);
  const spread = lerp(0.32, 0.14, charge);
  ctx.save();
  // translucent aim cone scaling with charge
  const coneGrad = ctx.createLinearGradient(sx, sy, ex, ey);
  coneGrad.addColorStop(0, sweet ? 'rgba(255,122,34,0.44)' : (charge > 0.78 ? 'rgba(255,211,107,0.32)' : 'rgba(143,227,255,0.28)'));
  coneGrad.addColorStop(1, 'rgba(143,227,255,0.0)');
  ctx.fillStyle = coneGrad;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.arc(sx, sy, len + 10, ang - spread, ang + spread);
  ctx.closePath();
  ctx.fill();

  ctx.lineCap = 'round';
  ctx.globalAlpha = 0.9;
  ctx.strokeStyle = 'rgba(10,16,26,0.5)';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
  ctx.strokeStyle = col;
  ctx.lineWidth = 3;
  ctx.setLineDash(strong ? [] : [4, 6]);
  ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
  ctx.setLineDash([]);
  const ca = Math.cos(0.5), sa = Math.sin(0.5);
  const t1x = -(ax * ca - ay * sa), t1y = -(ax * sa + ay * ca);
  const t2x = -(ax * ca + ay * sa), t2y = ax * sa - ay * ca;
  ctx.beginPath();
  ctx.moveTo(ex + t1x * 9, ey + t1y * 9);
  ctx.lineTo(ex, ey);
  ctx.lineTo(ex + t2x * 9, ey + t2y * 9);
  ctx.stroke();
  ctx.restore();
}

function drawBall(ball) {
  const r = settings.arcadeMod === 'giant_ball' ? 12.2 : 7.8;
  // trail
  for (const tr of ball.trail) {
    const k = clamp(tr.life / 0.32, 0, 1);
    ctx.globalAlpha = k * 0.38;
    ctx.fillStyle = ball.tint;
    ctx.beginPath(); ctx.arc(tr.x, tr.y, (r * 0.3) + (r * 0.56) * k, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // soft outer ground shadow + core shadow
  ctx.fillStyle = 'rgba(10,15,8,0.16)';
  ctx.beginPath(); ctx.ellipse(ball.x, ball.y + r + 1.0, r * 1.23, 3.8, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(10,15,8,0.32)';
  ctx.beginPath(); ctx.ellipse(ball.x, ball.y + r + 0.6, 7.2, 2.8, 0, 0, TAU); ctx.fill();

  // An overhit shot rises off its shadow, toward the top of the screen.
  if (ball.z > 0) {
    const up = ball.z * 16, flat = isHorizontalMatch();
    ball = { ...ball, x: ball.x - (flat ? up : 0), y: ball.y - (flat ? 0 : up) };
  }

  // subtle pulsing glow ring so the ball stays readable in crowded tackles
  const pulse = 0.5 + 0.5 * Math.sin(tGlobal * 7);
  ctx.save();
  ctx.strokeStyle = ball.tint === '#ffffff' ? '#fff3c4' : ball.tint;
  ctx.globalAlpha = 0.28 + pulse * 0.24;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, r + 2.2 + pulse * 1.6, 0, TAU);
  ctx.stroke();
  ctx.restore();

  // base sphere with arcane glow (supports unlockable ball skins)
  const skin = settings.ballSkin || 'classic';
  const golden = skin === 'golden' && (hasGoldenBall() || (meta && meta.unlockedBalls.includes('golden')));
  const inferno = skin === 'inferno' && meta && meta.unlockedBalls.includes('inferno');
  const frost = skin === 'frost' && meta && meta.unlockedBalls.includes('frost');
  const voidOrb = skin === 'void' && meta && meta.unlockedBalls.includes('void');
  const eclipse = skin === 'eclipse' && hasEclipseBall();
  ctx.save();
  ctx.shadowColor = inferno ? '#ff6a1a' : frost ? '#7fe3ff' : voidOrb ? '#b85cff' : eclipse ? '#7af0ff' : golden ? '#ffd54f' : ball.tint;
  ctx.shadowBlur = eclipse ? 16 : (inferno || frost || voidOrb || golden) ? 13 : 8;
  const g = ctx.createRadialGradient(ball.x - 2.6, ball.y - 2.8, 0.8, ball.x, ball.y, r * 1.15);
  if (inferno) {
    g.addColorStop(0, '#fff3b0'); g.addColorStop(0.5, '#ff6a1a'); g.addColorStop(1, '#7a1204');
  } else if (frost) {
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#8ee8ff'); g.addColorStop(1, '#1d6fa3');
  } else if (voidOrb) {
    g.addColorStop(0, '#f3c6ff'); g.addColorStop(0.5, '#8b2be2'); g.addColorStop(1, '#1c0538');
  } else if (eclipse) {
    g.addColorStop(0, '#f4e8ff'); g.addColorStop(0.42, '#6a35e0'); g.addColorStop(1, '#120628');
  } else if (golden) {
    g.addColorStop(0, '#fff9d6'); g.addColorStop(0.55, '#f5c242'); g.addColorStop(1, '#9e6210');
  } else {
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.68, '#f0f3f8'); g.addColorStop(1, '#b8c2d4');
  }
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(ball.x, ball.y, r, 0, TAU); ctx.fill();
  ctx.restore();

  // classic spinning pentagon football panels clipped inside the ball
  ctx.save();
  ctx.beginPath(); ctx.arc(ball.x, ball.y, r - 0.3, 0, TAU); ctx.clip();
  ctx.translate(ball.x, ball.y);
  ctx.rotate((ball.x * 0.09 + ball.y * 0.09));

  const drawPoly = (cx, cy, rad, rot) => {
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = rot + i * (TAU / 5);
      const px = cx + Math.cos(a) * rad;
      const py = cy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  };

  // seam lines from center pentagon outward
  ctx.strokeStyle = eclipse ? 'rgba(122,240,255,0.72)' : golden ? 'rgba(120,72,8,0.55)' : 'rgba(40,48,66,0.55)';
  ctx.lineWidth = eclipse ? 1.05 : 0.85;
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + i * (TAU / 5);
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 2.8, Math.sin(a) * 2.8);
    ctx.lineTo(Math.cos(a) * (r + 1), Math.sin(a) * (r + 1));
    ctx.stroke();
  }

  // center pentagon + 5 edge pentagons
  ctx.fillStyle = eclipse ? '#3ef0ff' : golden ? '#b8860b' : '#1b2030';
  drawPoly(0, 0, 3.0, -Math.PI / 2);
  ctx.fillStyle = eclipse ? '#ff6ad5' : golden ? '#8a5a08' : '#1b2030';
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + i * (TAU / 5);
    drawPoly(Math.cos(a) * (r * 0.96), Math.sin(a) * (r * 0.96), 2.7, a + Math.PI);
  }

  if (eclipse) {
    const core = 0.55 + 0.45 * Math.sin(tGlobal * 9);
    ctx.fillStyle = `rgba(255,255,255,${0.55 + core * 0.35})`;
    ctx.beginPath(); ctx.arc(0, 0, 1.55 + core * 0.55, 0, TAU); ctx.fill();
    ctx.strokeStyle = `rgba(122,240,255,${0.35 + core * 0.4})`;
    ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.62, tGlobal * 2.4, tGlobal * 2.4 + Math.PI * 1.15); ctx.stroke();
  }

  // glossy top-left highlight
  ctx.fillStyle = eclipse ? 'rgba(210,245,255,0.55)' : 'rgba(255,255,255,0.38)';
  ctx.beginPath(); ctx.ellipse(-2.4, -2.8, 2.3, 1.3, -0.5, 0, TAU); ctx.fill();
  ctx.restore();

  // crisp outer outline
  ctx.strokeStyle = eclipse ? '#7af0ff' : golden ? '#8a5a08' : '#1b2030';
  ctx.lineWidth = 1.1;
  ctx.beginPath(); ctx.arc(ball.x, ball.y, r, 0, TAU); ctx.stroke();
}

// Transparent character sprites. Anchors are under the body,
// not the image center, so weapons and the floating skull don't shift players.
const CHARACTER_ART = Object.fromEntries([
  ['wizard', 46, 0.50],
  ['barbarian', 47, 0.44],
  ['elf', 45, 0.46],
  ['necro', 52, 0.44],
  ['goblin', 32, 0.44],
  ['cap', 47, 0.50],
  ['thor', 49, 0.50],
  ['spidey', 46, 0.50],
  ['hulk', 52, 0.50],
  ['harry', 46, 0.50],
  ['ron', 46, 0.50],
  ['hermione', 45, 0.50],
  ['dumbledore', 49, 0.50],
  ['snape', 48, 0.50],
].map(([kind, height, anchor]) => {
  const image = new Image();
  const version = kind === 'barbarian' ? '?v=sculpt3' : ['wizard', 'necro', 'elf'].includes(kind) ? '?v=sculpt2' : '';
  image.src = `characters/${kind}.png${version}`;
  return [kind, { image, height, anchor }];
}));

function hasCharacterArt(art) {
  return art?.image.complete && art.image.naturalWidth > 0;
}

// Twelve equally sized cells; the art is normalized to a common foot baseline.
const EMERALD_ATLASES = {};
const EMERALD_KIT_BOXES = {
  wizard: [[.31,.61,.20,.21],[.33,.63,.18,.19],[.32,.63,.19,.19],[.30,.63,.20,.18],
    [.29,.63,.19,.19],[.29,.62,.20,.17],[.36,.62,.18,.18],[.33,.62,.19,.18],
    [.29,.62,.20,.21],[.36,.73,.18,.15],[.29,.63,.22,.20],[.29,.60,.21,.22]],
  necro: [[.41,.63,.21,.18],[.40,.64,.20,.16],[.40,.66,.23,.15],[.34,.63,.19,.17],
    [.39,.64,.21,.18],[.34,.64,.23,.17],[.39,.69,.22,.14],[.35,.67,.21,.15],
    [.35,.66,.20,.17],[.37,.68,.22,.17],[.39,.63,.21,.20],[.37,.62,.21,.21]],
  elf: [[.40,.44,.28,.21],[.46,.45,.24,.20],[.48,.46,.24,.20],[.41,.45,.26,.20],
    [.40,.47,.23,.19],[.44,.45,.24,.18],[.42,.51,.25,.19],[.49,.50,.23,.18],
    [.39,.54,.27,.19],[.39,.52,.24,.18],[.39,.48,.27,.18],[.39,.51,.28,.19]],
  barbarian: [[.36,.51,.32,.20],[.42,.51,.27,.18],[.39,.51,.29,.19],[.40,.51,.27,.18],
    [.39,.51,.28,.18],[.39,.52,.24,.15],[.37,.53,.26,.16],[.37,.56,.27,.19],
    [.36,.64,.28,.11],[.36,.55,.31,.16],[.37,.51,.29,.19],[.36,.53,.26,.20]],
  hulk: [[.38,.52,.22,.17],[.41,.53,.22,.17],[.41,.54,.22,.17],[.40,.53,.22,.17],
    [.41,.54,.22,.17],[.42,.54,.22,.17],[.40,.57,.22,.17],[.41,.56,.22,.17],
    [.41,.50,.22,.17],[.43,.56,.22,.17],[.39,.54,.22,.17],[.38,.50,.22,.17]],
  cap: [[.41,.57,.22,.17],[.39,.57,.22,.17],[.40,.58,.22,.17],[.39,.57,.22,.17],
    [.38,.59,.22,.17],[.39,.61,.22,.17],[.25,.61,.22,.17],[.43,.62,.22,.17],
    [.42,.58,.22,.17],[.42,.60,.22,.17],[.41,.56,.22,.17],[.40,.58,.22,.17]],
  spidey: [[.36,.58,.22,.17],[.38,.58,.22,.17],[.39,.58,.22,.17],[.39,.58,.22,.17],
    [.40,.60,.22,.17],[.42,.60,.22,.17],[.41,.62,.22,.17],[.37,.63,.22,.17],
    [.34,.58,.22,.17],[.40,.59,.22,.17],[.44,.56,.22,.17],[.32,.58,.22,.17]],
  thor: [[.42,.57,.22,.17],[.37,.58,.22,.17],[.39,.58,.22,.17],[.37,.57,.22,.17],
    [.41,.59,.22,.17],[.41,.59,.22,.17],[.37,.59,.22,.17],[.35,.60,.22,.17],
    [.37,.59,.22,.17],[.38,.59,.22,.17],[.34,.56,.22,.17],[.40,.58,.22,.17]],
  ron: [[.40,.56,.22,.17],[.40,.56,.22,.17],[.42,.57,.22,.17],[.40,.56,.22,.17],
    [.43,.56,.22,.17],[.43,.57,.22,.17],[.41,.57,.22,.17],[.29,.55,.22,.17],
    [.36,.56,.22,.17],[.39,.59,.22,.17],[.36,.56,.22,.17],[.38,.56,.22,.17]],
  hermione: [[.41,.56,.22,.17],[.41,.56,.22,.17],[.41,.56,.22,.17],[.40,.56,.22,.17],
    [.41,.57,.22,.17],[.45,.57,.22,.17],[.41,.58,.22,.17],[.28,.56,.22,.17],
    [.41,.57,.22,.17],[.42,.57,.22,.17],[.45,.56,.22,.17],[.43,.57,.22,.17]],
  harry: [[.40,.56,.22,.17],[.38,.56,.22,.17],[.38,.56,.22,.17],[.38,.56,.22,.17],
    [.40,.56,.22,.17],[.41,.57,.22,.17],[.42,.57,.22,.17],[.35,.55,.22,.17],
    [.26,.56,.22,.17],[.41,.58,.22,.17],[.36,.56,.22,.17],[.40,.56,.22,.17]],
  dumbledore: [[.42,.56,.22,.17],[.42,.56,.22,.17],[.42,.56,.22,.17],[.42,.56,.22,.17],
    [.44,.58,.22,.17],[.43,.58,.22,.17],[.43,.58,.22,.17],[.41,.56,.22,.17],
    [.37,.56,.22,.17],[.40,.56,.22,.17],[.42,.56,.22,.17],[.39,.56,.22,.17]],
  snape: [[.37,.56,.22,.17],[.38,.56,.22,.17],[.38,.56,.22,.17],[.38,.56,.22,.17],
    [.40,.56,.22,.17],[.45,.57,.22,.17],[.43,.58,.22,.17],[.38,.56,.22,.17],
    [.34,.56,.22,.17],[.37,.58,.22,.17],[.42,.56,.22,.17],[.40,.56,.22,.17]],
};

function exhibitionPose(p) {
  const newPoseSet = p.kind !== 'wizard' && p.kind !== 'necro';
  if (shootout && shootout.cheer === p.team && p.role !== 'gk') return 10;
  if (state === 'goal' && p.team === lastScoringTeam) return newPoseSet || goalTimer > 0.32 ? 10 : 11;
  if (newPoseSet && p.stun > 0) return 11;
  if (p.saveAnim > 0) return 9;
  const action = p.signature;
  if (action) {
    if (action.kind === 'shot') return action.time < action.windup ? 4 : signatureActive(action) ? 5 : 6;
    return signatureActive(action) ? 8 : 7;
  }
  if (p.kickAnim > 0.13) return 5;
  if (p.kickAnim > 0) return 6;
  return p.moving > 18 ? [1, 2, 3, 2][Math.floor(p.stride || 0) % 4] : 0;
}

function emeraldCharacterArt(p) {
  const pose = exhibitionPose(p);
  const frames = EMERALD_ATLASES[p.kind] ||= (() => {
    const image = new Image();
    image.src = `characters/${p.kind}-emerald.png`;
    return EMERALD_KIT_BOXES[p.kind].map((kitBox, i) => ({
      image, height: EXHIBITION_MOVES[p.kind].height ?? 67, anchor: p.kind === 'wizard' ? 0.44 : 0.49, kitBox,
      source: [i % 4 * 120, Math.floor(i / 4) * 128, 120, 128],
    }));
  })();
  return frames[pose];
}

// Normalized image coordinates: left, top, width, height. Fit the exposed
// torso of each sprite, leaving foreground equipment and beards outside.
const TORSO_BOX = {
  wizard:     [.44, .72, .29, .22],
  barbarian:  [.27, .61, .44, .19],
  elf:        [.24, .65, .43, .23],
  necro:      [.35, .72, .38, .23],
  cap:        [.14, .43, .38, .22],
  thor:       [.23, .43, .38, .25],
  spidey:     [.20, .47, .61, .26],
  hulk:       [.28, .40, .46, .22],
  harry:      [.17, .46, .62, .28],
  ron:        [.21, .44, .69, .29],
  hermione:   [.22, .43, .54, .31],
  dumbledore: [.23, .58, .69, .32],
  snape:      [.25, .44, .62, .34],
};
const JERSEY_NUMBERS = { gk: '1', def: '4', mid: '8', st: '9' };

function drawClubJersey(player, kit, art, width) {
  const box = art.kitBox || TORSO_BOX[player.kind];
  if (!box) return;
  const [left, top, w, h] = box;
  ctx.save();
  ctx.translate((left - art.anchor) * width, (top - 1) * art.height);
  ctx.scale(w * width / 24, h * art.height / 20);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.lineTo(7, 0);
  ctx.quadraticCurveTo(12, 6, 17, 0);
  ctx.lineTo(24, 5);
  ctx.lineTo(21, 11);
  ctx.lineTo(18.5, 9.5);
  ctx.lineTo(18.5, 19);
  ctx.quadraticCurveTo(12, 21, 5.5, 19);
  ctx.lineTo(5.5, 9.5);
  ctx.lineTo(3, 11);
  ctx.closePath();
  ctx.fillStyle = kit.base;
  ctx.fill();
  ctx.strokeStyle = '#211728';
  ctx.lineWidth = 1.5;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.clip();
  ctx.fillStyle = kit.accent;
  if (kit.pattern === 'stripes') {
    for (let x = 1.5; x < 24; x += 6) ctx.fillRect(x, 0, 3, 20);
  } else if (kit.pattern === 'center') {
    ctx.fillStyle = kit.trim;
    ctx.fillRect(8.5, 0, 7, 20);
    ctx.fillStyle = kit.accent;
    ctx.fillRect(9.5, 0, 5, 20);
  } else if (kit.pattern === 'shoulders') ctx.fillRect(0, 0, 24, 5.5);
  else {
    ctx.fillRect(0, 7.5, 5.5, 3.5);
    ctx.fillRect(18.5, 7.5, 5.5, 3.5);
  }
  ctx.strokeStyle = kit.trim;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(6, -0.5);
  ctx.quadraticCurveTo(12, 7, 18, -0.5);
  ctx.moveTo(0, 7);
  ctx.lineTo(4.5, 11);
  ctx.moveTo(24, 7);
  ctx.lineTo(19.5, 11);
  ctx.stroke();
  ctx.fillStyle = 'rgba(0,0,0,.18)';
  ctx.fillRect(0, 16, 24, 4);
  ctx.fillStyle = kit.trim;
  ctx.beginPath();
  ctx.arc(15.7, 7.7, 1.25, 0, TAU);
  ctx.fill();
  ctx.fillStyle = kit.base === '#f8f8f6' ? '#213558' : '#fff8e6';
  ctx.font = 'bold 7px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(JERSEY_NUMBERS[player.role] || '10', 12, 16);
  ctx.restore();
}

function drawCharacterArt(art, x, footY, sway, facing = 1, sx = 1, sy = 1, flashAlpha = 0, player = null, kit = null) {
  const width = art.height * (art.source ? art.source[2] / art.source[3] : art.image.naturalWidth / art.image.naturalHeight);
  ctx.save();
  ctx.translate(x, footY);
  if (isHorizontalMatch()) ctx.rotate(-Math.PI / 2);
  ctx.rotate(sway);
  ctx.scale(facing * sx, sy);
  if (flashAlpha > 0) {
    try { ctx.filter = `brightness(${(1 + flashAlpha * 1.8).toFixed(2)})`; } catch (_) {}
  }
  if (art.source) ctx.drawImage(art.image, ...art.source, -width * art.anchor, -art.height, width, art.height);
  else ctx.drawImage(art.image, -width * art.anchor, -art.height, width, art.height);
  if (kit) drawClubJersey(player, kit, art, width);
  if (flashAlpha > 0) {
    try { ctx.filter = 'none'; } catch (_) {}
    ctx.globalAlpha = flashAlpha * 0.55;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(0, -art.height * 0.5, width * 0.34, art.height * 0.42, 0, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function drawRef() {
  const step = tGlobal * 9;
  const art = CHARACTER_ART.goblin;
  if (!hasCharacterArt(art)) {
    drawFallbackRef();
    return;
  }
  ctx.save();
  ctx.translate(refX, CY);
  if (isHorizontalMatch()) ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(0, 8, 11, 3.8, 0, 0, TAU); ctx.fill();
  ctx.restore();
  drawCharacterArt(art, refX, CY + 9 - Math.abs(Math.sin(step)) * 1.6,
    Math.sin(step) * 0.045, refDir);
}

function drawFallbackRef() {
  const t = tGlobal, x = refX, y = CY;
  const bob = Math.abs(Math.sin(t * 9)) * 1.6;
  const step = Math.sin(t * 9);
  const d = refDir;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(x, y + 8, 11, 3.8, 0, 0, TAU); ctx.fill();
  ctx.translate(x, y - bob);
  ctx.scale(1.1, 1.1);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';

  // engineer backpack + wrench
  ctx.fillStyle = '#7a4a22'; ctx.strokeStyle = '#33200f'; ctx.lineWidth = 0.9;
  rr(ctx, -10.2, -8.2, 6.6, 11.8, 1.8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#caa26a'; ctx.fillRect(-9.8, -3.6, 5.8, 1.6);
  ctx.strokeStyle = '#aab2be'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(-7.6, -7.8); ctx.lineTo(-8.8, -12.4); ctx.stroke();
  ctx.fillStyle = '#c9d0da'; ctx.strokeStyle = '#3a404c'; ctx.lineWidth = 0.7;
  ctx.beginPath(); ctx.arc(-9.0, -13.2, 2.3, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#7a4a22'; ctx.beginPath(); ctx.arc(-9.0, -13.2, 1.0, 0, TAU); ctx.fill();

  // boots
  ctx.fillStyle = '#4a3220'; ctx.strokeStyle = '#241608'; ctx.lineWidth = 0.9;
  ctx.beginPath(); ctx.ellipse(-3.4 + step * 1.8, 8.0, 3.2, 2.3, 0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(3.4 - step * 1.8, 8.0, 3.2, 2.3, 0, 0, TAU); ctx.fill(); ctx.stroke();

  // striped shirt
  ctx.fillStyle = '#f3efe4'; rr(ctx, -6.2, -6.2, 12.4, 12.8, 3.2); ctx.fill();
  ctx.save(); rr(ctx, -6.2, -6.2, 12.4, 12.8, 3.2); ctx.clip();
  ctx.strokeStyle = '#20202c'; ctx.lineWidth = 1.7;
  for (let sx = -5.0; sx <= 5.4; sx += 3.4) { ctx.beginPath(); ctx.moveTo(sx, -6.2); ctx.lineTo(sx, 6.6); ctx.stroke(); }
  ctx.restore();
  // leather vest sides
  ctx.fillStyle = '#8a5a2e'; ctx.strokeStyle = '#3a2410'; ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.moveTo(-6.6, -5.8); ctx.lineTo(-3.6, -5.8); ctx.lineTo(-4.4, 6.0); ctx.lineTo(-6.8, 5.4); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6.6, -5.8); ctx.lineTo(3.6, -5.8); ctx.lineTo(4.4, 6.0); ctx.lineTo(6.8, 5.4); ctx.closePath(); ctx.fill(); ctx.stroke();
  // tool belt
  ctx.fillStyle = '#5a3a1c'; ctx.fillRect(-6.8, 1.6, 13.6, 2.6);
  ctx.fillStyle = '#f0c14b'; ctx.strokeStyle = '#8a5f1c'; ctx.lineWidth = 0.5;
  rr(ctx, -1.8, 1.4, 3.6, 3.0, 0.7); ctx.fill(); ctx.stroke();

  // arms
  ctx.fillStyle = '#7cbc4e'; ctx.strokeStyle = '#3f6a22'; ctx.lineWidth = 0.9;
  ctx.beginPath(); ctx.arc(-7.8 - step * 0.6, -1.6, 2.6, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(7.8 + step * 0.6, -1.6, 2.6, 0, TAU); ctx.fill(); ctx.stroke();

  // big goblin ears
  ctx.fillStyle = '#7cbc4e'; ctx.strokeStyle = '#3f6a22'; ctx.lineWidth = 1.0;
  ctx.beginPath(); ctx.moveTo(-5.6, -14.6); ctx.quadraticCurveTo(-12.8, -19.4, -15.6, -16.0); ctx.quadraticCurveTo(-11.6, -12.0, -6.2, -11.2); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(5.6, -14.6); ctx.quadraticCurveTo(12.8, -19.4, 15.6, -16.0); ctx.quadraticCurveTo(11.6, -12.0, 6.2, -11.2); ctx.closePath(); ctx.fill(); ctx.stroke();

  // head
  ctx.fillStyle = '#7cbc4e'; ctx.strokeStyle = '#3f6a22'; ctx.lineWidth = 1.0;
  ctx.beginPath(); ctx.ellipse(0, -13.2, 7.0, 6.6, 0, 0, TAU); ctx.fill(); ctx.stroke();

  // yellow eyes, looking where he walks
  ctx.fillStyle = '#ffe9a0';
  ctx.beginPath(); ctx.ellipse(-2.4, -13.0, 2.0, 2.2, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(2.8, -13.0, 2.0, 2.2, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#1c1c24';
  ctx.beginPath(); ctx.arc(-2.2 + d * 0.7, -13.0, 0.95, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(3.0 + d * 0.7, -13.0, 0.95, 0, TAU); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(-2.5 + d * 0.7, -13.5, 0.34, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(2.7 + d * 0.7, -13.5, 0.34, 0, TAU); ctx.fill();
  // brows
  ctx.strokeStyle = '#2f5a1c'; ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.moveTo(-4.6, -16.4); ctx.lineTo(-1.0, -15.6); ctx.moveTo(5.0, -16.4); ctx.lineTo(1.4, -15.6); ctx.stroke();
  // nose
  ctx.fillStyle = '#6aa842'; ctx.strokeStyle = '#3f6a22'; ctx.lineWidth = 0.7;
  ctx.beginPath(); ctx.arc(d * 1.0, -10.8, 1.5, 0, TAU); ctx.fill(); ctx.stroke();
  // toothy grin
  ctx.fillStyle = '#3a1c1c';
  ctx.beginPath(); ctx.moveTo(-4.2, -8.6); ctx.quadraticCurveTo(0, -6.2, 4.2, -8.6); ctx.quadraticCurveTo(0, -7.8, -4.2, -8.6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff8e2';
  ctx.beginPath(); ctx.moveTo(-3.2, -8.2); ctx.lineTo(-2.2, -7.2); ctx.lineTo(-1.0, -7.9); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(3.2, -8.2); ctx.lineTo(2.2, -7.2); ctx.lineTo(1.0, -7.9); ctx.closePath(); ctx.fill();

  // goggles pushed up on the forehead
  ctx.fillStyle = '#5a3a1c'; ctx.fillRect(-6.4, -21.4, 12.8, 2.4);
  ctx.strokeStyle = '#f0c14b'; ctx.lineWidth = 1.6;
  ctx.fillStyle = '#ffb347';
  ctx.beginPath(); ctx.arc(-3.2, -20.8, 3.0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(3.2, -20.8, 3.0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.beginPath(); ctx.arc(-4.0, -21.8, 0.9, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(2.4, -21.8, 0.9, 0, TAU); ctx.fill();

  ctx.restore();
}

const CHAR_SCALE = 1.2;

function drawExhibitionAction(p, t, move) {
  if (p.kind === 'necro' && p.moving > 30 && !p.signature) {
    ctx.save();
    ctx.fillStyle = '#572281';
    for (let i = 3; i >= 1; i--) {
      ctx.globalAlpha = 0.2 / i;
      ctx.beginPath(); ctx.arc(p.x - p.fx * i * 6, p.y - p.fy * i * 6 + Math.sin(t * 11 + i) * 3, 4 + i, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
  const a = p.signature;
  if ((p.kind === 'elf' || move.trail) && (p.moving > 75 || (a?.kind === 'intercept' && signatureActive(a)))) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(Math.atan2(p.fy, p.fx));
    ctx.strokeStyle = move.accent;
    ctx.globalAlpha = a ? 0.72 : 0.36;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(-20, -3); ctx.quadraticCurveTo(-14, -5, -9, -5);
    ctx.moveTo(-24, 7); ctx.quadraticCurveTo(-16, 8, -11, 6);
    ctx.stroke();
    ctx.restore();
  }
  if (!a || a.time >= a.windup + a.active) return;
  const live = signatureActive(a);
  if (a.kind === 'shot') {
    if (!live && move.accent) {
      ctx.save();
      ctx.strokeStyle = move.accent;
      ctx.lineWidth = 1.7;
      const progress = a.time / a.windup;
      ctx.globalAlpha = 0.38 + progress * 0.38;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 13 + progress * 7, Math.atan2(a.ay, a.ax) - 0.65, Math.atan2(a.ay, a.ax) + 0.65);
      ctx.stroke();
      ctx.restore();
    }
    return;
  }
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(Math.atan2(a.ay, a.ax));
  ctx.strokeStyle = ctx.fillStyle = move.accent ?? TEAMS[p.team].light;
  ctx.globalAlpha = live ? 0.94 : 0.48;
  ctx.lineWidth = live ? 2.8 : 1.8;
  if (!live) ctx.setLineDash([4, 4]);
  ctx.beginPath();
  if (a.kind === 'ward' && move.round) {
    // Curved shield; its middle sits on the same blocking line as the flat ward.
    ctx.moveTo(12, -a.reach);
    ctx.quadraticCurveTo(26, 0, 12, a.reach);
    ctx.stroke();
    if (live) {
      ctx.globalAlpha = 0.22;
      ctx.fill();
    }
  } else if (a.kind === 'hook' && move.beam) {
    const reach = live ? a.reach : a.reach * (0.3 + a.time / a.windup * 0.7);
    ctx.moveTo(9, 0);
    if (move.beam === 'web') ctx.lineTo(reach, 0);
    else for (let x = 9, i = 1; x < reach; i++) ctx.lineTo(x = Math.min(reach, x + 7), i % 2 ? 3 : -3);
    ctx.stroke();
    ctx.beginPath();
    if (move.beam === 'web') {
      for (const y of [-7, 0, 7]) { ctx.moveTo(reach - 9, 0); ctx.lineTo(reach, y); }
      ctx.moveTo(reach - 3, -5); ctx.lineTo(reach - 3, 5);
    } else ctx.arc(reach, 0, 4, 0, TAU);
    ctx.stroke();
  } else if (a.kind === 'ward') {
    ctx.moveTo(19, -a.reach);
    ctx.lineTo(19, a.reach);
    ctx.stroke();
    if (live) {
      ctx.globalAlpha = 0.20;
      ctx.fillRect(15, -a.reach, 9, a.reach * 2);
      ctx.globalAlpha = 0.72;
      for (let y = -a.reach + 5; y < a.reach; y += 11) {
        ctx.beginPath(); ctx.moveTo(16, y + 3); ctx.lineTo(22, y - 3); ctx.stroke();
      }
    }
  } else if (a.kind === 'brace') {
    ctx.moveTo(11, -a.reach);
    ctx.lineTo(19, -a.reach);
    ctx.lineTo(19, a.reach);
    ctx.lineTo(11, a.reach);
    ctx.stroke();
    if (live) {
      ctx.globalAlpha = 0.21;
      ctx.fillRect(15, -a.reach, 5, a.reach * 2);
    }
  } else if (a.kind === 'intercept') {
    const tip = live ? a.reach : move.dashSpeed * move.active * 0.85;
    ctx.moveTo(8, -6);
    ctx.lineTo(tip, 0);
    ctx.lineTo(8, 6);
    ctx.stroke();
  } else {
    const reach = live ? a.reach : a.reach * (0.66 + a.time / a.windup * 0.34);
    ctx.moveTo(8, 0);
    ctx.quadraticCurveTo(reach * 0.7, -13, reach, 0);
    ctx.quadraticCurveTo(reach + 2, 9, reach - 8, 9);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPlayer(p, clipTime = null) {
  if (settings.arcadeMod === 'no_gk' && p.role === 'gk') return;
  const t = clipTime ?? tGlobal;
  const pilot = EXHIBITION_MOVES[p.kind];
  if (pilot) drawExhibitionAction(p, t, pilot);
  const candidate = pilot ? emeraldCharacterArt(p) : null;
  const posed = hasCharacterArt(candidate);
  const art = posed ? candidate : CHARACTER_ART[p.kind];
  if (hasCharacterArt(art)) {
    const movement = clamp(p.moving / BASE_SPEED, 0, 1);
    const stride = Math.sin(t * 13 + p.seed);
    const pilotBob = p.kind === 'necro' ? 2 + Math.sin((p.stride || 0) * 1.6) * 1.5
      : p.kind === 'elf' ? Math.abs(Math.sin((p.stride || 0) * Math.PI / 2)) * 2.5
        : p.kind === 'barbarian' ? Math.abs(Math.sin((p.stride || 0) * Math.PI / 2)) * 1.1
          : pilot?.bob ? Math.abs(Math.sin((p.stride || 0) * Math.PI / 2)) * pilot.bob : 0;
    const bob = posed ? (movement > 0.15 ? pilotBob : 0)
      : movement > 0.15 ? Math.abs(stride) * 2 * movement : Math.sin(t * 2 + p.seed) * 0.5;
    drawShadow(p);
    if (p.role === 'gk') {
      ctx.save();
      ctx.translate(p.x, p.y);
      if (isHorizontalMatch()) ctx.rotate(-Math.PI / 2);
      ctx.strokeStyle = p.team === 0 ? 'rgba(255,235,140,0.85)' : 'rgba(255,190,140,0.82)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, 8.5, 11.8, 4.1, 0, 0, TAU); ctx.stroke();
      ctx.restore();
    }
    if (p.unstoppable > 0) {
      ctx.save();
      ctx.translate(p.x, p.y);
      if (isHorizontalMatch()) ctx.rotate(-Math.PI / 2);
      ctx.strokeStyle = '#ff9d3b';
      ctx.globalAlpha = 0.7 + 0.25 * Math.sin(tGlobal * 18);
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.ellipse(0, 7.5, 13.5, 5.2, 0, 0, TAU); ctx.stroke();
      ctx.restore();
    }
    if (p.dashTime > 0) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.strokeStyle = ROLE_STATS[p.role].color || '#ffe588';
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(0, 4, ROLE_STATS[p.role].tackleRad * 0.85, 0, TAU); ctx.stroke();
      ctx.restore();
    }
    if (clipTime === null && momentum.onFire[p.team] > 0 && p.role !== 'gk') {
      ctx.save();
      ctx.translate(p.x, p.y);
      if (isHorizontalMatch()) ctx.rotate(-Math.PI / 2);
      ctx.strokeStyle = '#ff7722';
      ctx.globalAlpha = 0.55 + 0.3 * Math.sin(tGlobal * 16 + p.seed);
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, 8.2, 14.2, 5.4, 0, 0, TAU); ctx.stroke();
      ctx.restore();
    }
    if (homeFaction() === awayFaction()) {
      ctx.save();
      ctx.translate(p.x, p.y);
      if (isHorizontalMatch()) ctx.rotate(-Math.PI / 2);
      ctx.strokeStyle = p.team === 0 ? '#a7edff' : '#ffae73';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.ellipse(0, 8.5, 10.5, 3.5, 0, 0, TAU); ctx.stroke();
      ctx.restore();
    }
    // Animated character actions: squash-and-stretch on kicks/dashes, white hit-flash on stun, victory jumps on goals!
    let sx = 1, sy = 1, jumpY = 0, extraSway = 0;
    if (p.kickAnim > 0 && !posed) {
      const k = Math.sin((p.kickAnim / 0.22) * Math.PI);
      sx = 1 + 0.18 * k;
      sy = 1 - 0.13 * k;
    } else if (p.dashTime > 0) {
      sx = 1.18;
      sy = 0.86;
      extraSway = p.fx * 0.14;
    } else if (state === 'goal' && p.team === lastScoringTeam) {
      const j = Math.abs(Math.sin(tGlobal * 12 + p.seed));
      jumpY = j * 13;
      sx = 1 - 0.08 * j;
      sy = 1 + 0.11 * j;
    } else if (posed && pilot.accent && p.signature?.kind === 'shot' && p.signature.time < p.signature.windup) {
      const load = p.signature.time / p.signature.windup;
      extraSway = (p.facing || 1) * -0.10 * load;
      sy = 1 - load * (pilot.load ?? (p.kind === 'barbarian' ? 0.16 : 0.08));
    }
    const flashAlpha = p.hitFlash > 0 ? clamp(p.hitFlash / 0.24, 0, 1) : 0;
    const kitId = p.team === (mpIsGuest() ? 1 : 0) ? selectedClubKit() : 'none';
    const kit = kitId === 'none' ? null : CLUB_KITS.get(kitId);
    const facing = posed ? (p.role !== 'gk' && p.signature && Math.abs(p.signature.ay) > 0.22 ? -Math.sign(p.signature.ay) : p.facing || 1) : 1;
    drawCharacterArt(art, p.x, p.y + 8 - bob - jumpY, p.fx * movement * 0.055 + extraSway, facing, sx, sy, flashAlpha, p, kit);
    ctx.save();
    ctx.translate(p.x, p.y);
    drawChargeGlow(p);
    ctx.restore();
  } else if (p.kind === 'elf') drawElf(p);
  else if (p.kind === 'barbarian') drawBarbarian(p);
  else if (p.kind === 'necro') drawNecro(p);
  else drawWizard(p);
  if (p.stun > 0) {
    ctx.save();
    ctx.translate(p.x, p.y);
    if (isHorizontalMatch()) ctx.rotate(-Math.PI / 2);
    for (let i = 0; i < 3; i++) {
      const a = t * 6 + i * 2.1 + p.seed;
      ctx.fillStyle = '#ffe08a';
      ctx.beginPath(); ctx.arc(Math.cos(a) * 8, -46 + Math.sin(a) * 2.6, 1.9, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
}

function drawShadow(p) {
  ctx.save();
  ctx.translate(p.x, p.y);
  if (isHorizontalMatch()) ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = p.team === 0 ? 'rgba(10,20,8,0.28)' : 'rgba(8,4,16,0.30)';
  ctx.beginPath(); ctx.ellipse(0, 8.5, 12.5, 4.8, 0, 0, TAU); ctx.fill();
  ctx.restore();
}

function drawChargeGlow(p) {
  if (!(p.idx === controlled && charging && isLocalSide(p))) return;
  ctx.save();
  ctx.shadowColor = '#8fe3ff'; ctx.shadowBlur = 10;
  ctx.fillStyle = 'rgba(160,230,255,0.88)';
  ctx.beginPath(); ctx.arc(11.6, -8.5, 1.7 + charge * 2.8, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.beginPath(); ctx.arc(11.6, -8.5, 0.7 + charge * 1.1, 0, TAU); ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------- Wizard (from the character sheet)
function drawWizard(p) {
  const t = tGlobal;
  const sp = clamp(p.moving / BASE_SPEED, 0, 1);
  const ph = t * 13 + p.seed;
  const bob = sp > 0.15 ? Math.abs(Math.sin(ph)) * 1.7 : Math.sin(t * 2.2 + p.seed) * 0.5;
  const step = sp > 0.15 ? Math.sin(ph) : 0;
  const lean = p.fx * 1.4;

  drawShadow(p);
  ctx.save();
  ctx.translate(p.x + lean, p.y - bob);
  ctx.scale(CHAR_SCALE, CHAR_SCALE);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';

  // --- staff with gold cradle and blue crystal (right hand)
  ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(13.2, 7.6); ctx.quadraticCurveTo(12.6, -8, 10.7, -28.6); ctx.stroke();
  ctx.strokeStyle = '#3a2410'; ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.moveTo(13.8, 7.4); ctx.quadraticCurveTo(13.2, -8, 11.3, -28.4); ctx.stroke();
  ctx.strokeStyle = '#e8b54a'; ctx.lineWidth = 1.2;
  for (let i = 0; i < 3; i++) {
    const wy = -6.5 - i * 6.2;
    ctx.beginPath(); ctx.moveTo(11.5 + i * 0.2, wy); ctx.lineTo(13.1 + i * 0.15, wy - 2.6); ctx.stroke();
  }
  ctx.fillStyle = '#f0c14b'; ctx.strokeStyle = '#8a5f1c'; ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(10.7, -27.8); ctx.quadraticCurveTo(6.8, -30.4, 7.8, -33.6);
  ctx.quadraticCurveTo(8.6, -29.8, 10.7, -29.8); ctx.quadraticCurveTo(12.8, -29.8, 13.0, -33.8);
  ctx.quadraticCurveTo(14.8, -30.2, 10.7, -27.8); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.save();
  ctx.shadowColor = '#7fd6ff'; ctx.shadowBlur = 9;
  const cg = ctx.createLinearGradient(7, -43, 15, -31);
  cg.addColorStop(0, '#e9fcff'); cg.addColorStop(0.45, '#6fd2ff'); cg.addColorStop(1, '#2c79dd');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.moveTo(10.8, -43.6); ctx.lineTo(15.2, -36.4); ctx.lineTo(10.8, -30.6); ctx.lineTo(6.6, -36.4); ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#27509c'; ctx.lineWidth = 0.8; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.beginPath(); ctx.moveTo(10.4, -41.4); ctx.lineTo(8.5, -36.8); ctx.lineTo(10.2, -36.4); ctx.closePath(); ctx.fill();

  // --- boots
  ctx.fillStyle = '#5a3a20'; ctx.strokeStyle = '#2a190c'; ctx.lineWidth = 0.9;
  ctx.beginPath(); ctx.ellipse(-4.6, 7.2 - Math.max(0, step) * 1.3, 4.0, 2.6, 0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(4.6, 7.2 - Math.max(0, -step) * 1.3, 4.0, 2.6, 0, 0, TAU); ctx.fill(); ctx.stroke();

  // --- robe
  const rg = ctx.createLinearGradient(0, -12, 0, 9);
  rg.addColorStop(0, '#6a5cf0'); rg.addColorStop(0.55, '#4a3cd4'); rg.addColorStop(1, '#3226a4');
  ctx.beginPath();
  ctx.moveTo(-7.6, -9.4); ctx.lineTo(7.6, -9.4);
  ctx.quadraticCurveTo(11.4, -2, 12.6, 6.2);
  ctx.quadraticCurveTo(6.2, 9.4, 0, 7.6); ctx.quadraticCurveTo(-6.2, 9.4, -12.6, 6.2);
  ctx.quadraticCurveTo(-11.4, -2, -7.6, -9.4); ctx.closePath();
  ctx.fillStyle = rg; ctx.fill(); ctx.strokeStyle = '#231a78'; ctx.lineWidth = 1.1; ctx.stroke();
  // lighter front panel
  ctx.beginPath(); ctx.moveTo(-2.2, -8.4); ctx.lineTo(2.2, -8.4); ctx.lineTo(3.4, 7.6); ctx.lineTo(-3.4, 7.6); ctx.closePath();
  ctx.fillStyle = 'rgba(150,140,255,0.5)'; ctx.fill();
  // gold hem + front trim
  ctx.strokeStyle = '#f2c552'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-11.9, 5.2); ctx.quadraticCurveTo(-6, 8.2, 0, 6.5); ctx.quadraticCurveTo(6, 8.2, 11.9, 5.2); ctx.stroke();
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(-2.4, -7.2); ctx.lineTo(-3.3, 6.3); ctx.moveTo(2.4, -7.2); ctx.lineTo(3.3, 6.3); ctx.stroke();
  // belt + gold buckle
  ctx.fillStyle = '#5c3a1c'; ctx.fillRect(-8.2, -2.4, 16.4, 2.9);
  ctx.fillStyle = '#f2c552'; ctx.strokeStyle = '#8a5f1c'; ctx.lineWidth = 0.6;
  rr(ctx, -2.4, -2.9, 4.8, 3.8, 0.8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#8a5f1c'; ctx.fillRect(-0.8, -2.2, 1.6, 2.4);

  // --- sleeves
  ctx.fillStyle = '#4a3cd4'; ctx.strokeStyle = '#231a78'; ctx.lineWidth = 0.9;
  ctx.beginPath(); ctx.ellipse(-8.6, -4.6, 3.4, 3.0, -0.5, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(8.9, -4.2, 3.3, 3.0, 0.35, 0, TAU); ctx.fill(); ctx.stroke();
  // --- spellbook (left hand)
  ctx.save();
  ctx.translate(-12.8, -1.6); ctx.rotate(-0.22);
  ctx.fillStyle = '#7a4a22'; ctx.strokeStyle = '#3a1f0c'; ctx.lineWidth = 0.9;
  rr(ctx, -4.4, -5.4, 8.8, 10.4, 1.3); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#f4e6c2'; rr(ctx, 2.2, -4.2, 2.2, 8.4, 0.6); ctx.fill();
  ctx.strokeStyle = '#e8b54a'; ctx.lineWidth = 1.0; rr(ctx, -3.3, -4.4, 5.6, 8.2, 0.8); ctx.stroke();
  ctx.fillStyle = '#63d4ff';
  ctx.beginPath(); ctx.moveTo(-0.5, -3.2); ctx.lineTo(1.3, -0.6); ctx.lineTo(-0.5, 2.0); ctx.lineTo(-2.3, -0.6); ctx.closePath(); ctx.fill();
  ctx.restore();
  // hands
  ctx.fillStyle = '#f4c9a0'; ctx.strokeStyle = '#a56a3c'; ctx.lineWidth = 0.6;
  ctx.beginPath(); ctx.arc(-10.8, -2.2, 2.0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(10.8, -2.6, 2.1, 0, TAU); ctx.fill(); ctx.stroke();

  // --- head
  ctx.fillStyle = '#f4c9a0'; ctx.strokeStyle = '#a56a3c'; ctx.lineWidth = 0.9;
  ctx.beginPath(); ctx.ellipse(0, -14.2, 6.6, 6.4, 0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#f0bd92';
  ctx.beginPath(); ctx.arc(-6.2, -13.4, 1.5, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(6.2, -13.4, 1.5, 0, TAU); ctx.fill();

  // --- big white beard
  const bg = ctx.createLinearGradient(0, -14, 0, 5);
  bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.6, '#f3f1ea'); bg.addColorStop(1, '#d3ccbd');
  ctx.beginPath();
  ctx.moveTo(-6.8, -12.2);
  ctx.quadraticCurveTo(-9.0, -5.5, -5.2, -1.2);
  ctx.quadraticCurveTo(-3.4, 2.4, 0.2, 4.8);
  ctx.quadraticCurveTo(4.0, 2.2, 5.4, -1.4);
  ctx.quadraticCurveTo(9.0, -5.5, 6.8, -12.2);
  ctx.quadraticCurveTo(0, -9.4, -6.8, -12.2); ctx.closePath();
  ctx.fillStyle = bg; ctx.fill(); ctx.strokeStyle = '#a9a294'; ctx.lineWidth = 0.9; ctx.stroke();
  ctx.strokeStyle = 'rgba(160,152,136,0.75)'; ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(-3.4, -6.6); ctx.quadraticCurveTo(-3.8, -2.4, -1.6, 0.8);
  ctx.moveTo(3.4, -6.6); ctx.quadraticCurveTo(3.8, -2.4, 1.6, 0.8);
  ctx.stroke();
  // cheek/nose patch
  ctx.fillStyle = '#f4c9a0';
  ctx.beginPath(); ctx.ellipse(0, -13.4, 5.2, 3.4, 0, 0, TAU); ctx.fill();
  // eyes
  ctx.fillStyle = '#2b1a0c';
  ctx.beginPath(); ctx.ellipse(-2.6, -13.9, 1.05, 1.25, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(2.6, -13.9, 1.05, 1.25, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(-2.9, -14.3, 0.38, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(2.3, -14.3, 0.38, 0, TAU); ctx.fill();
  // angry white brows
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.7;
  ctx.beginPath(); ctx.moveTo(-5.2, -16.8); ctx.lineTo(-1.2, -15.6); ctx.moveTo(5.2, -16.8); ctx.lineTo(1.2, -15.6); ctx.stroke();
  ctx.strokeStyle = '#a9a294'; ctx.lineWidth = 0.5;
  ctx.beginPath(); ctx.moveTo(-5.2, -16.1); ctx.lineTo(-1.2, -15.0); ctx.moveTo(5.2, -16.1); ctx.lineTo(1.2, -15.0); ctx.stroke();
  // nose
  ctx.fillStyle = '#eba87a'; ctx.strokeStyle = '#a56a3c'; ctx.lineWidth = 0.7;
  ctx.beginPath(); ctx.arc(0, -12.3, 1.7, 0, TAU); ctx.fill(); ctx.stroke();
  // moustache
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#a9a294'; ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(0, -11.9);
  ctx.quadraticCurveTo(-3.0, -13.2, -5.6, -11.2);
  ctx.quadraticCurveTo(-3.4, -9.8, 0, -11.0);
  ctx.quadraticCurveTo(3.4, -9.8, 5.6, -11.2);
  ctx.quadraticCurveTo(3.0, -13.2, 0, -11.9); ctx.closePath();
  ctx.fill(); ctx.stroke();

  // --- hat: wide brim, bent tip, gold band + square buckle
  ctx.beginPath(); ctx.ellipse(0, -20.2, 13.8, 4.4, 0, 0, TAU);
  ctx.fillStyle = '#4f40d2'; ctx.fill(); ctx.strokeStyle = '#221a72'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.strokeStyle = 'rgba(150,140,255,0.55)'; ctx.lineWidth = 0.9;
  ctx.beginPath(); ctx.ellipse(0, -20.2, 12.0, 3.1, 0, Math.PI * 0.12, Math.PI * 0.88); ctx.stroke();
  const hg = ctx.createLinearGradient(0, -36, 0, -19);
  hg.addColorStop(0, '#7c6cf7'); hg.addColorStop(0.55, '#5445da'); hg.addColorStop(1, '#3a2cb2');
  ctx.beginPath();
  ctx.moveTo(-8.8, -21.4);
  ctx.quadraticCurveTo(-6.6, -29.6, -1.6, -33.4);
  ctx.quadraticCurveTo(4.2, -37.4, 10.6, -34.2);
  ctx.quadraticCurveTo(4.6, -34.0, 8.8, -21.4);
  ctx.quadraticCurveTo(0, -18.8, -8.8, -21.4); ctx.closePath();
  ctx.fillStyle = hg; ctx.fill(); ctx.strokeStyle = '#221a72'; ctx.lineWidth = 1.1; ctx.stroke();
  ctx.strokeStyle = 'rgba(28,20,96,0.55)'; ctx.lineWidth = 0.9;
  ctx.beginPath(); ctx.moveTo(-2.6, -21.6); ctx.quadraticCurveTo(-1.8, -28, 1.4, -32.2); ctx.stroke();
  // gold band + buckle
  ctx.fillStyle = '#f0c14b'; ctx.strokeStyle = '#8a5f1c'; ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(-8.0, -25.0); ctx.quadraticCurveTo(0, -23.4, 8.2, -25.0);
  ctx.lineTo(8.6, -22.2); ctx.quadraticCurveTo(0, -20.6, -8.4, -22.2); ctx.closePath();
  ctx.fill(); ctx.stroke();
  rr(ctx, -2.9, -26.4, 5.8, 4.8, 1.0); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#8a5f1c'; rr(ctx, -1.3, -25.2, 2.6, 2.4, 0.5); ctx.fill();

  drawChargeGlow(p);
  ctx.restore();
}

// ---------------------------------------------------------------- Elf Archer (from the character sheet)
function drawElf(p) {
  const t = tGlobal;
  const sp = clamp(p.moving / BASE_SPEED, 0, 1);
  const ph = t * 13.5 + p.seed;
  const bob = sp > 0.15 ? Math.abs(Math.sin(ph)) * 1.7 : Math.sin(t * 2.3 + p.seed) * 0.45;
  const step = sp > 0.15 ? Math.sin(ph) : 0;
  const lean = p.fx * 1.4;

  drawShadow(p);
  ctx.save();
  ctx.translate(p.x + lean, p.y - bob);
  ctx.scale(CHAR_SCALE, CHAR_SCALE);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';

  // --- bow (right hand)
  ctx.strokeStyle = '#7a4a22'; ctx.lineWidth = 2.0;
  ctx.beginPath(); ctx.moveTo(11.6, -24.0); ctx.quadraticCurveTo(18.2, -14.5, 11.6, -4.2); ctx.stroke();
  ctx.strokeStyle = '#3a2410'; ctx.lineWidth = 0.7;
  ctx.beginPath(); ctx.moveTo(11.0, -23.8); ctx.quadraticCurveTo(17.4, -14.5, 11.0, -4.4); ctx.stroke();
  ctx.strokeStyle = '#e8d9b0'; ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.moveTo(11.8, -23.6); ctx.lineTo(11.8, -4.6); ctx.stroke();
  ctx.fillStyle = '#8fbf4a'; ctx.strokeStyle = '#3f6a22'; ctx.lineWidth = 0.6;
  ctx.beginPath(); ctx.ellipse(14.6, -19.6, 2.4, 1.1, -0.9, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(14.6, -8.9, 2.4, 1.1, 0.9, 0, TAU); ctx.fill(); ctx.stroke();

  // --- quiver with arrows (back-left)
  ctx.save(); ctx.translate(-7.4, -9.8); ctx.rotate(-0.42);
  ctx.fillStyle = '#6b4423'; ctx.strokeStyle = '#33200f'; ctx.lineWidth = 0.8;
  rr(ctx, -2.7, -6.4, 5.4, 10.8, 1.2); ctx.fill(); ctx.stroke();
  for (let i = -1; i <= 1; i++) {
    ctx.strokeStyle = '#caa26a'; ctx.lineWidth = 1.0;
    ctx.beginPath(); ctx.moveTo(i * 1.5, -5.8); ctx.lineTo(i * 1.8, -10.6); ctx.stroke();
    ctx.fillStyle = i === 0 ? '#e85a3a' : '#f2e6c8';
    ctx.beginPath(); ctx.moveTo(i * 1.8, -11.0); ctx.lineTo(i * 1.8 - 1.6, -8.4); ctx.lineTo(i * 1.8 + 1.3, -8.2); ctx.closePath(); ctx.fill();
  }
  ctx.restore();

  // --- boots
  ctx.fillStyle = '#6b4423'; ctx.strokeStyle = '#33200f'; ctx.lineWidth = 0.9;
  ctx.beginPath(); ctx.ellipse(-4.2, 7.2 - Math.max(0, step) * 1.3, 3.6, 2.5, 0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(4.2, 7.2 - Math.max(0, -step) * 1.3, 3.6, 2.5, 0, 0, TAU); ctx.fill(); ctx.stroke();

  // --- green tunic
  const tg = ctx.createLinearGradient(0, -10, 0, 8);
  tg.addColorStop(0, '#8ac853'); tg.addColorStop(1, '#4f8a33');
  ctx.beginPath();
  ctx.moveTo(-6.8, -9.2); ctx.lineTo(6.8, -9.2);
  ctx.quadraticCurveTo(9.8, -2, 10.4, 5.6);
  ctx.quadraticCurveTo(0, 9.2, -10.4, 5.6);
  ctx.quadraticCurveTo(-9.8, -2, -6.8, -9.2); ctx.closePath();
  ctx.fillStyle = tg; ctx.fill(); ctx.strokeStyle = '#274a18'; ctx.lineWidth = 1.1; ctx.stroke();
  ctx.strokeStyle = '#d9c27a'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(-9.8, 4.6); ctx.quadraticCurveTo(0, 8.0, 9.8, 4.6); ctx.stroke();
  // belt
  ctx.fillStyle = '#6b4423'; ctx.fillRect(-7.4, -2.6, 14.8, 2.9);
  ctx.fillStyle = '#f0c14b'; ctx.strokeStyle = '#8a5f1c'; ctx.lineWidth = 0.6;
  rr(ctx, -2.2, -3.0, 4.4, 3.7, 0.8); ctx.fill(); ctx.stroke();
  // cloak drape on the right-back
  ctx.fillStyle = '#3f7a2c'; ctx.strokeStyle = '#274a18'; ctx.lineWidth = 0.9;
  ctx.beginPath(); ctx.moveTo(4.6, -8.6); ctx.quadraticCurveTo(11.8, -4.0, 9.4, 6.4); ctx.quadraticCurveTo(6.0, 3.6, 4.6, -8.6); ctx.closePath();
  ctx.fill(); ctx.stroke();

  // --- sleeves + hands
  ctx.fillStyle = '#6fae3f'; ctx.strokeStyle = '#274a18'; ctx.lineWidth = 0.9;
  ctx.beginPath(); ctx.ellipse(-7.6, -4.2, 3.0, 2.8, -0.45, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(8.4, -4.6, 3.0, 2.8, 0.5, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#f7d3ad'; ctx.strokeStyle = '#a56a3c'; ctx.lineWidth = 0.6;
  ctx.beginPath(); ctx.arc(-9.4, -2.0, 1.9, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(10.6, -2.6, 2.0, 0, TAU); ctx.fill(); ctx.stroke();

  // --- head
  ctx.fillStyle = '#f9d6b0'; ctx.strokeStyle = '#a56a3c'; ctx.lineWidth = 0.9;
  ctx.beginPath(); ctx.ellipse(0, -14.0, 6.4, 6.2, 0, 0, TAU); ctx.fill(); ctx.stroke();
  // long pointed ear
  ctx.fillStyle = '#f7d3ad'; ctx.strokeStyle = '#a56a3c'; ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.moveTo(-5.6, -14.6); ctx.quadraticCurveTo(-11.8, -18.4, -13.8, -15.6); ctx.quadraticCurveTo(-10.6, -11.8, -5.8, -11.6); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(190,120,90,0.6)'; ctx.lineWidth = 0.6;
  ctx.beginPath(); ctx.moveTo(-7.2, -14.4); ctx.lineTo(-11.4, -15.3); ctx.stroke();

  // --- green hood with drooping peak + leaf
  const hg = ctx.createLinearGradient(0, -35, 0, -12);
  hg.addColorStop(0, '#93d059'); hg.addColorStop(0.55, '#64a03d'); hg.addColorStop(1, '#3f7029');
  ctx.beginPath();
  ctx.moveTo(-8.0, -12.2);
  ctx.quadraticCurveTo(-9.8, -21.4, -5.4, -27.0);
  ctx.quadraticCurveTo(-2.2, -31.0, -6.8, -35.0);
  ctx.quadraticCurveTo(-0.6, -32.8, 2.4, -30.6);
  ctx.quadraticCurveTo(8.8, -27.4, 8.4, -19.2);
  ctx.quadraticCurveTo(8.2, -14.2, 6.8, -11.4);
  ctx.quadraticCurveTo(0, -15.6, -8.0, -12.2);
  ctx.closePath();
  ctx.fillStyle = hg; ctx.fill(); ctx.strokeStyle = '#274a18'; ctx.lineWidth = 1.1; ctx.stroke();
  // hood opening edge
  ctx.strokeStyle = 'rgba(30,64,16,0.55)'; ctx.lineWidth = 0.9;
  ctx.beginPath(); ctx.moveTo(-7.6, -13.6); ctx.quadraticCurveTo(0, -17.4, 7.4, -13.4); ctx.stroke();
  // leaf on the hood
  ctx.fillStyle = '#a8d95c'; ctx.strokeStyle = '#3f6a22'; ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.moveTo(-4.8, -33.2); ctx.quadraticCurveTo(-2.6, -38.6, 1.8, -39.6); ctx.quadraticCurveTo(1.6, -35.6, -2.8, -32.6); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#3f6a22'; ctx.lineWidth = 0.6;
  ctx.beginPath(); ctx.moveTo(-3.6, -33.2); ctx.lineTo(0.8, -38.6); ctx.stroke();

  // --- blonde fringe under the hood
  ctx.fillStyle = '#f6d36a'; ctx.strokeStyle = '#b98f2e'; ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(-6.0, -15.4);
  ctx.quadraticCurveTo(-5.0, -20.2, 0, -20.8);
  ctx.quadraticCurveTo(5.2, -20.2, 6.0, -15.4);
  ctx.quadraticCurveTo(4.2, -17.6, 2.8, -15.8);
  ctx.quadraticCurveTo(1.8, -18.6, -0.2, -16.0);
  ctx.quadraticCurveTo(-1.4, -18.4, -2.8, -15.8);
  ctx.quadraticCurveTo(-4.4, -18.2, -6.0, -15.4);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // side hair tufts
  ctx.fillStyle = '#f6d36a';
  ctx.beginPath(); ctx.moveTo(-6.2, -14.8); ctx.quadraticCurveTo(-7.4, -11.2, -4.6, -10.4); ctx.quadraticCurveTo(-5.2, -12.6, -5.0, -14.8); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(6.2, -14.8); ctx.quadraticCurveTo(7.4, -11.2, 4.6, -10.4); ctx.quadraticCurveTo(5.2, -12.6, 5.0, -14.8); ctx.closePath(); ctx.fill();

  // --- big green eyes
  ctx.fillStyle = '#2f6a1e';
  ctx.beginPath(); ctx.ellipse(-2.6, -13.0, 1.55, 1.95, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(2.6, -13.0, 1.55, 1.95, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#b8e26a';
  ctx.beginPath(); ctx.ellipse(-2.4, -12.2, 0.9, 0.85, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(2.8, -12.2, 0.9, 0.85, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(-3.0, -13.7, 0.56, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(2.2, -13.7, 0.56, 0, TAU); ctx.fill();
  // brows + small smile
  ctx.strokeStyle = '#b98f2e'; ctx.lineWidth = 1.0;
  ctx.beginPath(); ctx.moveTo(-4.8, -15.7); ctx.lineTo(-1.4, -15.1); ctx.moveTo(4.8, -15.7); ctx.lineTo(1.4, -15.1); ctx.stroke();
  ctx.strokeStyle = '#a56a3c'; ctx.lineWidth = 0.9;
  ctx.beginPath(); ctx.moveTo(-1.6, -9.7); ctx.quadraticCurveTo(0, -8.3, 1.6, -9.7); ctx.stroke();

  drawChargeGlow(p);
  ctx.restore();
}

// ---------------------------------------------------------------- Barbarian (from the character sheet)
function drawBarbarian(p) {
  const t = tGlobal;
  const sp = clamp(p.moving / BASE_SPEED, 0, 1);
  const ph = t * 12 + p.seed;
  const bob = sp > 0.15 ? Math.abs(Math.sin(ph)) * 1.8 : Math.sin(t * 2.1 + p.seed) * 0.5;
  const step = sp > 0.15 ? Math.sin(ph) : 0;
  const lean = p.fx * 1.4;

  drawShadow(p);
  ctx.save();
  ctx.translate(p.x + lean, p.y - bob);
  ctx.scale(CHAR_SCALE, CHAR_SCALE);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';

  // --- huge axe carried in the right hand
  ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 2.7;
  ctx.beginPath(); ctx.moveTo(12.4, 6.8); ctx.lineTo(9.8, -28.6); ctx.stroke();
  ctx.strokeStyle = '#3a2410'; ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.moveTo(13.1, 6.6); ctx.lineTo(10.5, -28.4); ctx.stroke();
  const ag = ctx.createLinearGradient(9, -36, 23, -24);
  ag.addColorStop(0, '#f4f6fa'); ag.addColorStop(0.5, '#c2c9d5'); ag.addColorStop(1, '#7d8696');
  ctx.fillStyle = ag; ctx.strokeStyle = '#343b49'; ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(10.4, -35.4);
  ctx.quadraticCurveTo(21.8, -36.2, 24.0, -26.0);
  ctx.quadraticCurveTo(18.8, -29.8, 15.8, -32.6);
  ctx.quadraticCurveTo(13.6, -28.0, 9.6, -25.2);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 0.9;
  ctx.beginPath(); ctx.moveTo(11.4, -34.0); ctx.quadraticCurveTo(20.0, -34.6, 22.4, -27.2); ctx.stroke();
  ctx.fillStyle = '#f0c14b'; ctx.strokeStyle = '#8a5f1c'; ctx.lineWidth = 0.5;
  rr(ctx, 9.2, -26.6, 4.4, 2.2, 0.6); ctx.fill(); ctx.stroke();

  // --- boots
  ctx.fillStyle = '#4a3220'; ctx.strokeStyle = '#241608'; ctx.lineWidth = 1.0;
  ctx.beginPath(); ctx.ellipse(-5.0, 7.4 - Math.max(0, step) * 1.2, 4.4, 2.8, 0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(5.0, 7.4 - Math.max(0, -step) * 1.2, 4.4, 2.8, 0, 0, TAU); ctx.fill(); ctx.stroke();

  // --- kilt with fur hem
  ctx.fillStyle = '#6a4a2c'; ctx.strokeStyle = '#2e1c0c'; ctx.lineWidth = 1.0;
  ctx.beginPath(); ctx.moveTo(-8.6, -1.0); ctx.lineTo(8.6, -1.0); ctx.lineTo(10.4, 6.2);
  ctx.quadraticCurveTo(0, 8.8, -10.4, 6.2); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#e4d4b2'; ctx.strokeStyle = '#a8926a'; ctx.lineWidth = 0.6;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath(); ctx.arc(i * 3.9, 7.0 - Math.abs(i) * 0.5, 2.2, 0, Math.PI); ctx.fill(); ctx.stroke();
  }

  // --- leather torso
  const tg = ctx.createLinearGradient(0, -13, 0, 2);
  tg.addColorStop(0, '#a86f3e'); tg.addColorStop(1, '#70461f');
  ctx.beginPath();
  ctx.moveTo(-9.4, -9.4); ctx.quadraticCurveTo(0, -13.6, 9.4, -9.4);
  ctx.quadraticCurveTo(11.6, -4.0, 9.0, 0.6); ctx.lineTo(-9.0, 0.6);
  ctx.quadraticCurveTo(-11.6, -4.0, -9.4, -9.4); ctx.closePath();
  ctx.fillStyle = tg; ctx.fill(); ctx.strokeStyle = '#33200f'; ctx.lineWidth = 1.1; ctx.stroke();
  ctx.strokeStyle = '#3c2612'; ctx.lineWidth = 0.9;
  ctx.beginPath(); ctx.moveTo(-3.0, -10.6); ctx.lineTo(0, -6.6); ctx.lineTo(3.0, -10.6); ctx.moveTo(0, -6.6); ctx.lineTo(0, 0); ctx.stroke();

  // --- big cream fur collar
  ctx.fillStyle = '#ecdcbc'; ctx.strokeStyle = '#a8926a'; ctx.lineWidth = 0.9;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * 4.4, -11.8);
    ctx.quadraticCurveTo(s * 11.6, -14.0, s * 13.8, -8.8);
    ctx.quadraticCurveTo(s * 13.2, -4.4, s * 8.8, -4.6);
    ctx.quadraticCurveTo(s * 6.0, -6.4, s * 4.4, -11.8);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.fillStyle = '#f8eed8';
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.arc(s * 8.2, -11.2, 2.4, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(s * 11.4, -8.2, 2.0, 0, TAU); ctx.fill();
  }

  // --- belt + big gold buckle
  ctx.fillStyle = '#4a2e14'; ctx.fillRect(-9.2, -2.4, 18.4, 3.6);
  ctx.fillStyle = '#f0c14b'; ctx.strokeStyle = '#8a5f1c'; ctx.lineWidth = 0.8;
  rr(ctx, -3.4, -3.2, 6.8, 5.2, 1.2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#8a5f1c'; rr(ctx, -1.5, -1.8, 3.0, 2.4, 0.6); ctx.fill();

  // --- thick bare arms
  ctx.fillStyle = '#f0b586'; ctx.strokeStyle = '#8a5430'; ctx.lineWidth = 0.9;
  ctx.beginPath(); ctx.ellipse(-11.0, -4.4, 3.6, 4.6, 0.25, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(10.8, -4.0, 3.5, 4.4, -0.3, 0, TAU); ctx.fill(); ctx.stroke();
  // leather bracers
  ctx.fillStyle = '#6a4a2c'; ctx.strokeStyle = '#2e1c0c'; ctx.lineWidth = 0.7;
  rr(ctx, -14.4, -2.6, 5.8, 2.8, 1.0); ctx.fill(); ctx.stroke();
  rr(ctx, 8.6, -2.8, 5.8, 2.8, 1.0); ctx.fill(); ctx.stroke();
  // fists
  ctx.fillStyle = '#f0b586'; ctx.strokeStyle = '#8a5430'; ctx.lineWidth = 0.9;
  ctx.beginPath(); ctx.arc(-11.8, 1.2, 2.9, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(11.4, 0.4, 3.0, 0, TAU); ctx.fill(); ctx.stroke();

  // --- head
  ctx.fillStyle = '#f2bb8c'; ctx.strokeStyle = '#8a5430'; ctx.lineWidth = 0.9;
  ctx.beginPath(); ctx.ellipse(0, -14.8, 6.8, 6.4, 0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#e5a274';
  ctx.beginPath(); ctx.arc(-6.4, -14.2, 1.5, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(6.4, -14.2, 1.5, 0, TAU); ctx.fill();

  // --- huge fiery beard
  const bg = ctx.createLinearGradient(0, -15, 0, 5);
  bg.addColorStop(0, '#f2732f'); bg.addColorStop(0.55, '#d94a1e'); bg.addColorStop(1, '#a83312');
  ctx.beginPath();
  ctx.moveTo(-6.8, -13.4);
  ctx.quadraticCurveTo(-10.4, -7.8, -7.0, -3.4);
  ctx.quadraticCurveTo(-5.4, -0.4, -2.6, -1.4);
  ctx.quadraticCurveTo(-1.6, 2.8, 0.4, 4.8);
  ctx.quadraticCurveTo(2.6, 2.2, 3.2, -1.6);
  ctx.quadraticCurveTo(6.2, -0.6, 7.6, -3.6);
  ctx.quadraticCurveTo(10.4, -7.8, 6.8, -13.4);
  ctx.quadraticCurveTo(0, -10.6, -6.8, -13.4); ctx.closePath();
  ctx.fillStyle = bg; ctx.fill(); ctx.strokeStyle = '#6e200b'; ctx.lineWidth = 1.0; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,176,96,0.65)'; ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(-3.6, -8.2); ctx.quadraticCurveTo(-4.6, -4.0, -2.0, -1.4);
  ctx.moveTo(3.6, -8.2); ctx.quadraticCurveTo(4.6, -4.0, 2.0, -1.4);
  ctx.stroke();

  // cheek/nose area
  ctx.fillStyle = '#f2bb8c';
  ctx.beginPath(); ctx.ellipse(0, -14.4, 5.2, 3.0, 0, 0, TAU); ctx.fill();
  // nose
  ctx.fillStyle = '#e59a6a'; ctx.strokeStyle = '#8a5430'; ctx.lineWidth = 0.7;
  ctx.beginPath(); ctx.arc(0, -13.0, 1.9, 0, TAU); ctx.fill(); ctx.stroke();
  // small angry eyes
  ctx.fillStyle = '#2a1206';
  ctx.beginPath(); ctx.ellipse(-2.6, -14.6, 1.05, 1.2, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(2.6, -14.6, 1.05, 1.2, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(-2.9, -15.0, 0.36, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(2.3, -15.0, 0.36, 0, TAU); ctx.fill();
  // thick fiery brows
  ctx.strokeStyle = '#c73f18'; ctx.lineWidth = 2.0;
  ctx.beginPath(); ctx.moveTo(-5.6, -17.0); ctx.lineTo(-1.2, -15.8); ctx.moveTo(5.6, -17.0); ctx.lineTo(1.2, -15.8); ctx.stroke();
  // moustache tufts
  ctx.fillStyle = '#e85a24'; ctx.strokeStyle = '#6e200b'; ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(0, -12.4);
  ctx.quadraticCurveTo(-3.0, -13.8, -6.2, -11.6);
  ctx.quadraticCurveTo(-3.6, -10.2, 0, -11.4);
  ctx.quadraticCurveTo(3.6, -10.2, 6.2, -11.6);
  ctx.quadraticCurveTo(3.0, -13.8, 0, -12.4); ctx.closePath(); ctx.fill(); ctx.stroke();

  // --- spiky red-orange hair
  const hgr = ctx.createLinearGradient(0, -28, 0, -15);
  hgr.addColorStop(0, '#ff8f42'); hgr.addColorStop(1, '#d9461c');
  ctx.fillStyle = hgr; ctx.strokeStyle = '#6e200b'; ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.moveTo(-6.6, -17.0);
  ctx.quadraticCurveTo(-9.8, -19.6, -9.4, -22.6);
  ctx.lineTo(-6.2, -21.0);
  ctx.quadraticCurveTo(-7.0, -24.4, -4.6, -26.0);
  ctx.lineTo(-3.2, -22.8);
  ctx.quadraticCurveTo(-1.6, -27.0, 1.8, -27.6);
  ctx.lineTo(1.6, -23.2);
  ctx.quadraticCurveTo(4.4, -26.0, 7.0, -24.6);
  ctx.lineTo(4.8, -21.2);
  ctx.quadraticCurveTo(8.8, -21.4, 9.6, -18.6);
  ctx.quadraticCurveTo(8.2, -16.4, 6.6, -16.2);
  ctx.quadraticCurveTo(0, -16.2, -6.6, -17.0); ctx.closePath();
  ctx.fill(); ctx.stroke();

  drawChargeGlow(p);
  ctx.restore();
}

// ---------------------------------------------------------------- Necromancer (from the character sheet)
function drawNecro(p) {
  const t = tGlobal;
  const sp = clamp(p.moving / BASE_SPEED, 0, 1);
  const ph = t * 12 + p.seed;
  const bob = sp > 0.15 ? Math.abs(Math.sin(ph)) * 1.7 : Math.sin(t * 2.0 + p.seed) * 0.6;
  const step = sp > 0.15 ? Math.sin(ph) : 0;
  const lean = p.fx * 1.2;

  drawShadow(p);
  ctx.save();
  ctx.translate(p.x + lean, p.y - bob);
  ctx.scale(CHAR_SCALE, CHAR_SCALE);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';

  // --- floating purple flaming skull (right side)
  const fx = 12.8 + Math.sin(t * 2.6 + p.seed) * 1.2;
  const fy = -28.0 + Math.cos(t * 3.4 + p.seed) * 1.7;
  const wob = Math.sin(t * 9 + p.seed) * 0.9;
  ctx.save();
  ctx.translate(fx, fy);
  ctx.shadowColor = '#c85cff'; ctx.shadowBlur = 11;
  const fg = ctx.createLinearGradient(0, -9, 0, 5);
  fg.addColorStop(0, 'rgba(250,200,255,0.2)'); fg.addColorStop(0.45, 'rgba(236,130,255,0.95)'); fg.addColorStop(1, 'rgba(168,64,238,1)');
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.moveTo(0, 4.6);
  ctx.quadraticCurveTo(-5.8, 3.2, -4.6, -2.0);
  ctx.quadraticCurveTo(-4.0, -5.6, -1.6 + wob * 0.4, -8.4);
  ctx.quadraticCurveTo(-0.2, -5.4, 1.4, -5.0);
  ctx.quadraticCurveTo(3.2, -7.6, 4.6 + wob, -9.6);
  ctx.quadraticCurveTo(5.8, -4.6, 4.6, -2.0);
  ctx.quadraticCurveTo(5.8, 3.2, 0, 4.6);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.translate(fx, fy);
  ctx.fillStyle = '#efe2f7'; ctx.strokeStyle = '#5a2f86'; ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.ellipse(0, -0.8, 4.0, 3.7, 0, 0, TAU); ctx.fill(); ctx.stroke();
  rr(ctx, -2.3, 2.0, 4.6, 2.4, 0.8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#5a1f8a';
  ctx.beginPath(); ctx.ellipse(-1.6, -0.8, 1.05, 1.3, 0.1, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(1.6, -0.8, 1.05, 1.3, -0.1, 0, TAU); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(-1.4, -1.1, 0.36, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(1.8, -1.1, 0.36, 0, TAU); ctx.fill();
  ctx.fillStyle = '#efe2f7';
  ctx.beginPath(); ctx.moveTo(-0.7, 3.2); ctx.lineTo(0, 1.6); ctx.lineTo(0.7, 3.2); ctx.closePath(); ctx.fill();
  ctx.restore();

  // --- boots
  ctx.fillStyle = '#241533'; ctx.strokeStyle = '#0e0619'; ctx.lineWidth = 0.9;
  ctx.beginPath(); ctx.ellipse(-4.0, 7.2 - Math.max(0, step) * 1.2, 3.4, 2.4, 0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(4.0, 7.2 - Math.max(0, -step) * 1.2, 3.4, 2.4, 0, 0, TAU); ctx.fill(); ctx.stroke();

  // --- tattered cloak
  const cg = ctx.createLinearGradient(0, -12, 0, 9);
  cg.addColorStop(0, '#7c44c2'); cg.addColorStop(0.55, '#512788'); cg.addColorStop(1, '#301458');
  ctx.beginPath();
  ctx.moveTo(-7.2, -10.0);
  ctx.quadraticCurveTo(-11.6, -2, -13.4, 6.0);
  ctx.lineTo(-9.0, 4.0); ctx.lineTo(-6.2, 9.0); ctx.lineTo(-2.2, 5.0); ctx.lineTo(0.4, 8.8);
  ctx.lineTo(3.4, 4.8); ctx.lineTo(6.6, 8.8); ctx.lineTo(9.2, 4.0); ctx.lineTo(13.4, 6.2);
  ctx.quadraticCurveTo(11.6, -2, 7.2, -10.0); ctx.closePath();
  ctx.fillStyle = cg; ctx.fill(); ctx.strokeStyle = '#261244'; ctx.lineWidth = 1.2; ctx.stroke();
  // pale hem trim
  ctx.strokeStyle = 'rgba(216,182,242,0.6)'; ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.moveTo(-12.4, 5.0); ctx.lineTo(-9.0, 3.2); ctx.lineTo(-6.2, 8.0); ctx.lineTo(-2.2, 4.2); ctx.lineTo(0.4, 7.9);
  ctx.lineTo(3.4, 4.0); ctx.lineTo(6.6, 7.9); ctx.lineTo(9.2, 3.2); ctx.lineTo(12.4, 5.2);
  ctx.stroke();
  // dark front opening + lavender edges
  ctx.beginPath(); ctx.moveTo(-3.0, -8.0); ctx.lineTo(3.0, -8.0); ctx.lineTo(4.4, 7.4); ctx.lineTo(0.4, 5.2); ctx.lineTo(-4.0, 7.6); ctx.closePath();
  ctx.fillStyle = '#1c0e30'; ctx.fill();
  ctx.strokeStyle = '#b98be0'; ctx.lineWidth = 1.0;
  ctx.beginPath(); ctx.moveTo(-3.0, -8.0); ctx.lineTo(-4.0, 7.2); ctx.moveTo(3.0, -8.0); ctx.lineTo(4.4, 7.0); ctx.stroke();
  // belt + skull buckle
  ctx.fillStyle = '#2e174e'; ctx.fillRect(-8.6, -2.4, 17.2, 2.9);
  ctx.fillStyle = '#ece0cc'; ctx.strokeStyle = '#4a3a2a'; ctx.lineWidth = 0.6;
  ctx.beginPath(); ctx.arc(0, -0.9, 2.4, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#3a1c5e';
  ctx.beginPath(); ctx.arc(-0.9, -1.1, 0.62, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(0.9, -1.1, 0.62, 0, TAU); ctx.fill();

  // --- sleeves
  ctx.fillStyle = '#5f2f9e'; ctx.strokeStyle = '#261244'; ctx.lineWidth = 0.9;
  ctx.beginPath(); ctx.ellipse(-8.8, -4.4, 3.3, 3.0, -0.45, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(9.0, -4.2, 3.2, 3.0, 0.4, 0, TAU); ctx.fill(); ctx.stroke();
  // --- cursed book (left hand)
  ctx.save();
  ctx.translate(-12.8, -1.8); ctx.rotate(-0.24);
  ctx.fillStyle = '#3b2058'; ctx.strokeStyle = '#160a28'; ctx.lineWidth = 0.9;
  rr(ctx, -4.6, -5.6, 9.2, 10.6, 1.3); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#e8dcc0'; rr(ctx, 2.2, -4.4, 2.2, 8.6, 0.6); ctx.fill();
  ctx.strokeStyle = '#b98be0'; ctx.lineWidth = 0.9; rr(ctx, -3.4, -4.6, 5.8, 8.4, 0.8); ctx.stroke();
  ctx.save(); ctx.shadowColor = '#e37bff'; ctx.shadowBlur = 6;
  ctx.fillStyle = '#f0c8ff';
  ctx.beginPath(); ctx.arc(-0.5, -1.4, 2.0, 0, TAU); ctx.fill();
  rr(ctx, -1.8, 0.2, 2.6, 1.8, 0.6); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#4a1c7a';
  ctx.beginPath(); ctx.arc(-1.2, -1.6, 0.55, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(0.2, -1.6, 0.55, 0, TAU); ctx.fill();
  ctx.restore();
  // bony hands
  ctx.fillStyle = '#e6dccb'; ctx.strokeStyle = '#4a3a2a'; ctx.lineWidth = 0.6;
  ctx.beginPath(); ctx.arc(-11.0, -2.2, 1.9, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(10.6, -2.2, 1.9, 0, TAU); ctx.fill(); ctx.stroke();

  // --- tall hood with drooping tip
  const hg = ctx.createLinearGradient(0, -37, 0, -6);
  hg.addColorStop(0, '#8e55d2'); hg.addColorStop(0.55, '#5a2c96'); hg.addColorStop(1, '#381a66');
  ctx.beginPath();
  ctx.moveTo(-9.2, -5.4);
  ctx.quadraticCurveTo(-12.6, -15.0, -9.2, -23.0);
  ctx.quadraticCurveTo(-7.4, -29.4, -10.4, -35.2);
  ctx.quadraticCurveTo(-9.2, -38.2, -6.0, -35.6);
  ctx.quadraticCurveTo(-1.6, -31.8, 3.0, -31.2);
  ctx.quadraticCurveTo(9.8, -29.8, 9.8, -20.6);
  ctx.quadraticCurveTo(10.8, -12.0, 9.4, -5.4);
  ctx.closePath();
  ctx.fillStyle = hg; ctx.fill(); ctx.strokeStyle = '#261244'; ctx.lineWidth = 1.2; ctx.stroke();
  // folds
  ctx.strokeStyle = 'rgba(40,16,76,0.6)'; ctx.lineWidth = 0.9;
  ctx.beginPath(); ctx.moveTo(-8.2, -22.0); ctx.quadraticCurveTo(-2.4, -28.4, 3.4, -28.8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-8.8, -10.6); ctx.quadraticCurveTo(-9.6, -17.0, -7.4, -22.6); ctx.stroke();
  // pale rim of the opening
  ctx.strokeStyle = 'rgba(204,156,242,0.75)'; ctx.lineWidth = 1.0;
  ctx.beginPath(); ctx.moveTo(-8.6, -7.0); ctx.quadraticCurveTo(-10.6, -16.0, -7.4, -21.6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8.8, -7.0); ctx.quadraticCurveTo(10.6, -15.0, 7.8, -21.0); ctx.stroke();

  // --- dark face void
  ctx.beginPath(); ctx.ellipse(0.4, -14.8, 6.0, 6.9, 0, 0, TAU);
  const vg = ctx.createRadialGradient(0.4, -14.2, 1, 0.4, -14.8, 7);
  vg.addColorStop(0, '#241338'); vg.addColorStop(0.7, '#100820'); vg.addColorStop(1, '#07030f');
  ctx.fillStyle = vg; ctx.fill();
  // glowing slanted eyes
  ctx.save();
  ctx.shadowColor = '#e36bff'; ctx.shadowBlur = 8;
  ctx.fillStyle = '#f6c9ff';
  ctx.beginPath(); ctx.ellipse(-2.3, -15.0, 1.95, 1.25, 0.42, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(3.0, -15.0, 1.95, 1.25, -0.42, 0, TAU); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.ellipse(-2.5, -15.2, 0.75, 0.5, 0.42, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(2.8, -15.2, 0.75, 0.5, -0.42, 0, TAU); ctx.fill();

  // small skulls on the collar
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#efe4d2'; ctx.strokeStyle = '#4a3a2a'; ctx.lineWidth = 0.6;
    ctx.beginPath(); ctx.arc(s * 6.0, -7.2, 2.0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#3a1c5e';
    ctx.beginPath(); ctx.arc(s * 6.0 - 0.7, -7.4, 0.48, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(s * 6.0 + 0.7, -7.4, 0.48, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

function render() {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (state === 'menu') {
    ctx.fillStyle = '#120b1f';
    ctx.fillRect(0, 0, view.cw, view.ch);
    return;
  }
  ctx.clearRect(0, 0, view.cw, view.ch);
  drawArenaBackdrop();

  if (isHorizontalMatch()) {
    ctx.setTransform(dpr * view.sx, 0, 0, dpr * view.sy, dpr * (view.ox + H * view.sx), dpr * view.oy);
    ctx.rotate(Math.PI / 2);
  } else {
    ctx.setTransform(dpr * view.s, 0, 0, dpr * view.s, dpr * view.ox, dpr * view.oy);
  }
  // Dynamic camera: subtle zoom & lead toward goalmouth action during play, bigger zoom on goals
  let targetZoom = 1;
  if (state === 'goal' && goalTimer > 0.35) {
    targetZoom = 1.16;
  } else if (state === 'countdown') {
    targetZoom = 1.035;
    goalCam.x = lerp(goalCam.x, 180, 0.12);
    goalCam.y = lerp(goalCam.y, CY, 0.12);
  } else if (shootout && state !== 'ended') {
    targetZoom = 1.3;
    goalCam.x = lerp(goalCam.x, 180, 0.12);
    goalCam.y = lerp(goalCam.y, shootout.dir < 0 ? P.y0 - 10 : P.y1 + 10, 0.12);
  } else if (state === 'playing' && !tutorial.active) {
    const inBox = ball.y < P.y0 + 115 || ball.y > P.y1 - 115;
    if (inBox) {
      targetZoom = 1.055;
      goalCam.x = lerp(goalCam.x, clamp(ball.x, 120, W - 120), 0.08);
      goalCam.y = lerp(goalCam.y, clamp(ball.y, 130, H - 130), 0.08);
    } else {
      goalCam.x = lerp(goalCam.x, 180, 0.06);
      goalCam.y = lerp(goalCam.y, CY, 0.06);
    }
  }
  goalCam.zoom = lerp(goalCam.zoom, targetZoom, 0.12);
  let zoom = goalCam.zoom > 1.002 ? goalCam.zoom : 1;
  const shakeX = shake > 0 ? (Math.random() - 0.5) * 9 * shake : 0;
  const shakeY = shake > 0 ? (Math.random() - 0.5) * 9 * shake : 0;
  if (isHorizontalMatch() && zoom > 1) {
    let upperPlayer = W;
    for (const p of players) if (p.x >= 0) upperPlayer = Math.min(p.x, upperPlayer);
    // Keep the zoom from pulling heads or selection arrows under the HUD.
    const upperArt = upperPlayer - (P.x0 + R) - SIDELINE_HEADROOM - (state === 'goal' ? 5 : 0);
    // hudBottomPx includes six pixels of padding; keep two during zoom.
    const hudEdge = (view.hudBottom - 4 - view.oy) / view.sy;
    const rise = goalCam.x - upperArt - shakeX;
    if (rise > 0) zoom = clamp((goalCam.x - hudEdge) / rise, 1, zoom);
  }
  const dx = (1 - zoom) * goalCam.x + shakeX * zoom;
  const dy = (1 - zoom) * goalCam.y + shakeY * zoom;
  drawMatchLayer(drawMatchGround, true, zoom, dx, dy);
  // Characters are anchored by their feet. Upright sprites and the control
  // arrow can extend above the pitch even when the player is still in bounds.
  drawMatchLayer(drawMatchActors, false, zoom, dx, dy);
  drawMatchLayer(drawMatchEffects, true, zoom, dx, dy);
}

function drawMatchLayer(draw, clipToPitch, zoom, dx, dy) {
  ctx.save();
  if (clipToPitch) {
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.clip();
  }
  ctx.transform(zoom, 0, 0, zoom, dx, dy);
  draw();
  ctx.restore();
}

function restartGoalHighlight() {
  highlight.elapsed = 0;
  highlight.frameIndex = 0;
}

function openGoalHighlight() {
  if (state !== 'ended' || !highlight.best || !highlightCanvas?.getContext('2d') ||
      typeof highlightDialog?.showModal !== 'function' || highlightDialog.open) return;
  restartGoalHighlight();
  const { team, score, label } = highlight.best;
  highlightCaption.textContent = `${teamFaction(team).name} · ${label} · ${score}`;
  const horizontal = isHorizontalMatch();
  highlightCanvas.width = (horizontal ? H : W) * 2;
  highlightCanvas.height = (horizontal ? W : H) * 2;
  highlightDialog.showModal();
  renderGoalHighlight(0);
}

function closeGoalHighlight() {
  if (highlightDialog?.open) highlightDialog.close();
}

function renderGoalHighlight(dt) {
  const clip = highlight.best;
  if (!clip || !highlightDialog?.open) return;
  const frames = clip.frames;
  const first = frames[0].time, last = frames[frames.length - 1].time;
  const duration = (last - first) / 0.8;
  if (highlight.elapsed >= duration + 0.6) return;
  highlight.elapsed = Math.min(highlight.elapsed + dt, duration + 0.6);
  const t = Math.min(last, first + highlight.elapsed * 0.8);
  while (highlight.frameIndex + 1 < frames.length && frames[highlight.frameIndex + 1].time <= t) {
    highlight.frameIndex++;
  }
  const a = frames[highlight.frameIndex];
  const b = frames[highlight.frameIndex + 1] || a;
  const mix = b === a ? 0 : (t - a.time) / (b.time - a.time);
  const place = (from, to) => ({ ...from, x: lerp(from.x, to.x, mix), y: lerp(from.y, to.y, mix) });
  const replayPlayers = a.players.map((p, i) => place(p, b.players[i])).sort((p, q) => p.y - q.y);
  const replayBall = place(a.ball, b.ball);
  const hold = Math.max(0, highlight.elapsed - duration);

  // Use the same pitch and sprites, isolated from the live canvas and physics.
  const liveContext = ctx;
  ctx = highlightCanvas.getContext('2d');
  try {
    if (isHorizontalMatch()) {
      ctx.setTransform(0, 2, -2, 0, H * 2, 0);
    } else {
      ctx.setTransform(2, 0, 0, 2, 0, 0);
    }
    drawPitch(t + hold, hold > 0);
    for (const p of replayPlayers) drawPlayer(p, t);
    drawBall(replayBall);
    if (hold > 0) {
      ctx.save();
      ctx.globalAlpha = 1 - hold / 0.6;
      ctx.strokeStyle = '#ffe891';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(replayBall.x, replayBall.y, 13 + hold * 55, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }
  } finally {
    ctx = liveContext;
  }
}
