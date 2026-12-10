"use strict";
// ---------- canvas rendering ----------
const cv = document.getElementById("game");
const ctx = cv.getContext("2d");
let lastT = 0, elapsed = 0;

function lerp(a, b, t) { return a + (b - a) * t; }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

function drawSky() {
  const season = seasonOf(S.day);
  const dusk = clamp((S.timeOfDay - 0.55) / 0.45, 0, 1); // 0 morning -> 1 dusk
  const top = mixColor(season.sky[0], "#ff9e5e", dusk * 0.7);
  const bot = mixColor(season.sky[1], "#ffd9a0", dusk * 0.8);
  const g = ctx.createLinearGradient(0, 0, 0, 600);
  g.addColorStop(0, top); g.addColorStop(1, bot);
  ctx.fillStyle = g; ctx.fillRect(0, 0, 880, 600);
  // sun
  const sx = 90 + S.timeOfDay * 680, sy = 150 - Math.sin(Math.PI * clamp(S.timeOfDay, 0, 1)) * 95;
  ctx.save();
  ctx.fillStyle = dusk > 0.5 ? "#ff8c42" : "#ffd93b";
  ctx.beginPath(); ctx.arc(sx, sy, 34, 0, 7); ctx.fill();
  ctx.strokeStyle = "rgba(255,217,59,.55)"; ctx.lineWidth = 5;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + elapsed * 0.1;
    ctx.beginPath();
    ctx.moveTo(sx + Math.cos(a) * 42, sy + Math.sin(a) * 42);
    ctx.lineTo(sx + Math.cos(a) * 54, sy + Math.sin(a) * 54);
    ctx.stroke();
  }
  ctx.restore();
  // clouds (slow drift, deterministic-ish)
  ctx.fillStyle = "rgba(255,255,255,.92)";
  const clouds = [[120, 70, 1], [430, 45, 0.8], [700, 95, 1.1]];
  for (const [cx0, cy, s] of clouds) {
    const cx = ((cx0 + elapsed * 6 * s) % 980) - 60;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 42 * s, 16 * s, 0, 0, 7);
    ctx.ellipse(cx + 26 * s, cy + 4, 30 * s, 13 * s, 0, 0, 7);
    ctx.ellipse(cx - 28 * s, cy + 5, 26 * s, 12 * s, 0, 0, 7);
    ctx.fill();
  }
  // distant hills
  ctx.fillStyle = season.hill;
  ctx.beginPath(); ctx.moveTo(0, 168); ctx.quadraticCurveTo(220, 108, 440, 158); ctx.quadraticCurveTo(660, 200, 880, 140); ctx.lineTo(880, 168); ctx.lineTo(0, 168); ctx.fill();
  if (S.weather === "rainy") {
    ctx.strokeStyle = "rgba(120,160,220,.5)"; ctx.lineWidth = 2;
    for (let i = 0; i < 40; i++) {
      const x = (i * 67 + elapsed * 300) % 900 - 10, y = (i * 53 + elapsed * 500) % 600;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 6, y + 16); ctx.stroke();
    }
  }
}
function mixColor(a, b, t) {
  const pa = [1, 3, 5].map(i => parseInt(a.substr(i, 2), 16));
  const pb = [1, 3, 5].map(i => parseInt(b.substr(i, 2), 16));
  return "#" + pa.map((v, i) => Math.round(lerp(v, pb[i], t)).toString(16).padStart(2, "0")).join("");
}

function drawFarmhouse() {
  // little cottage, top-right
  ctx.save(); ctx.translate(712, 28);
  ctx.fillStyle = "#fff3d6"; ctx.fillRect(0, 42, 148, 78);
  ctx.fillStyle = "#c65b3c";
  ctx.beginPath(); ctx.moveTo(-10, 48); ctx.lineTo(74, 4); ctx.lineTo(158, 48); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#8a5a2b"; ctx.fillRect(62, 78, 26, 42);
  ctx.fillStyle = "#7ec8e3"; ctx.fillRect(14, 58, 26, 24); ctx.fillRect(108, 58, 26, 24);
  ctx.strokeStyle = "#8a5a2b"; ctx.lineWidth = 2; ctx.strokeRect(14, 58, 26, 24); ctx.strokeRect(108, 58, 26, 24);
  // chimney + smoke
  ctx.fillStyle = "#a08a7a"; ctx.fillRect(118, 8, 16, 26);
  ctx.fillStyle = "rgba(255,255,255,.75)";
  for (let i = 0; i < 3; i++) {
    const yy = -6 - ((elapsed * 12 + i * 14) % 42);
    ctx.beginPath(); ctx.arc(126 + Math.sin(elapsed + i) * 4, yy, 6 + i * 1.5, 0, 7); ctx.fill();
  }
  // sleeping cat by the door
  ctx.fillStyle = "#f0a35e";
  ctx.beginPath(); ctx.ellipse(30, 122, 16, 8, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(14, 118, 7, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.moveTo(9, 112); ctx.lineTo(11, 105); ctx.lineTo(14, 112); ctx.fill();
  ctx.restore();
}
function drawPond() {
  ctx.save(); ctx.translate(24, 26);
  ctx.fillStyle = "#6ec1e8";
  ctx.beginPath(); ctx.ellipse(74, 48, 76, 42, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#8fd4f2";
  ctx.beginPath(); ctx.ellipse(74, 44, 62, 32, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,.8)"; ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const yy = 34 + i * 12;
    ctx.beginPath(); ctx.moveTo(38 + Math.sin(elapsed * 1.5 + i) * 4, yy); ctx.quadraticCurveTo(74, yy + 5, 110 - Math.sin(elapsed + i) * 4, yy); ctx.stroke();
  }
  // reeds
  ctx.strokeStyle = "#3e8e41"; ctx.lineWidth = 3;
  for (const [x, h] of [[8, 26], [16, 32], [142, 28], [150, 22]]) {
    ctx.beginPath(); ctx.moveTo(x, 88); ctx.lineTo(x + 3, 88 - h); ctx.stroke();
  }
  ctx.fillStyle = "#ff8fb3";
  ctx.beginPath(); ctx.arc(140, 58, 5, 0, 7); ctx.fill();
  ctx.restore();
}

function drawTile(c, r) {
  const t = S.grid[r][c];
  const x = GX + c * GAPX, y = GY + r * GAPY;
  const season = seasonOf(S.day);
  // terrace band
  ctx.fillStyle = "rgba(0,0,0,.10)";
  ctx.fillRect(x - 3, y + TH - 4, TW + 6, 8);
  if (!t.tilled) {
    ctx.fillStyle = season.grass;
    roundRect(x, y, TW, TH, 10); ctx.fill();
    ctx.fillStyle = season.grass2;
    for (let i = 0; i < 5; i++) {
      const bx = x + 10 + ((c * 7 + r * 13 + i * 17) % 70);
      const by = y + 12 + ((i * 13 + c * 5) % 48);
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx - 3, by - 8); ctx.lineTo(bx + 3, by - 8); ctx.closePath(); ctx.fill();
    }
    if ((c + r) % 3 === 0) { // a wildflower
      ctx.fillStyle = ["#ff8fb3", "#ffd23e", "#c58cff"][(c * 3 + r) % 3];
      ctx.beginPath(); ctx.arc(x + 66, y + 16, 4, 0, 7); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x + 66, y + 16, 1.8, 0, 7); ctx.fill();
    }
  } else {
    ctx.fillStyle = t.watered ? "#5d3a1e" : "#8a5a2b";
    roundRect(x, y, TW, TH, 10); ctx.fill();
    ctx.strokeStyle = t.watered ? "#4a2c15" : "#6e4520"; ctx.lineWidth = 3;
    for (let i = 1; i <= 3; i++) {
      ctx.beginPath(); ctx.moveTo(x + 6, y + i * 18); ctx.lineTo(x + TW - 6, y + i * 18); ctx.stroke();
    }
    ctx.fillStyle = "rgba(255,255,255,.18)";
    ctx.fillRect(x + 4, y + 4, TW - 8, 5);
  }
  if (t.crop) drawCrop(t.crop, t.growth >= CROPS[t.crop].days ? 2 : t.growth === 0 ? 0 : 1, tileCX(c), tileCY(r) + 6, t.watered);
}

function drawCrop(id, stage, x, y, watered) {
  const crop = CROPS[id];
  ctx.save(); ctx.translate(x, y);
  if (stage === 0) {
    ctx.strokeStyle = "#3e8e41"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-8, -12, -14, -16); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(8, -12, 14, -16); ctx.stroke();
    ctx.fillStyle = "#7bc96f";
    ctx.beginPath(); ctx.ellipse(-13, -17, 6, 4, -0.6, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(13, -17, 6, 4, 0.6, 0, 7); ctx.fill();
  } else if (stage === 1) {
    ctx.fillStyle = crop.dark;
    ctx.beginPath(); ctx.ellipse(-12, -8, 12, 9, -0.3, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(12, -8, 12, 9, 0.3, 0, 7); ctx.fill();
    ctx.fillStyle = crop.color;
    ctx.beginPath(); ctx.ellipse(0, -14, 13, 11, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.beginPath(); ctx.arc(-4, -20, 2.5, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(6, -16, 2, 0, 7); ctx.fill();
  } else {
    // mature: crop-specific fruit + sparkle
    ctx.fillStyle = crop.dark;
    ctx.beginPath(); ctx.ellipse(-13, -6, 13, 9, -0.3, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(13, -6, 13, 9, 0.3, 0, 7); ctx.fill();
    ctx.fillStyle = crop.color;
    ctx.beginPath(); ctx.ellipse(0, -12, 14, 11, 0, 0, 7); ctx.fill();
    if (id === "lettuce") {
      ctx.fillStyle = "#a8e39a";
      ctx.beginPath(); ctx.ellipse(-6, -14, 8, 7, -0.4, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(6, -14, 8, 7, 0.4, 0, 7); ctx.fill();
    } else if (id === "moonbean") {
      ctx.fillStyle = "#e6d4ff";
      for (const [bx, by, rot] of [[-10, -16, 0.5], [2, -22, -0.3], [12, -14, 0.9]]) {
        ctx.save(); ctx.translate(bx, by); ctx.rotate(rot);
        ctx.beginPath(); ctx.ellipse(0, 0, 4, 9, 0, 0, 7); ctx.fill(); ctx.restore();
      }
    } else if (id === "pepper") {
      ctx.fillStyle = "#ff3b30";
      for (const [bx, by] of [[-10, -18], [8, -20], [0, -12]]) {
        ctx.beginPath(); ctx.ellipse(bx, by, 4.5, 9, 0.4, 0, 7); ctx.fill();
      }
      ctx.fillStyle = "#ffd23e";
      ctx.beginPath(); ctx.ellipse(8, -20, 4.5, 9, 0.4, 0, 7); ctx.fill();
    } else if (id === "sunmelon") {
      ctx.fillStyle = "#ffb020";
      ctx.beginPath(); ctx.arc(0, -14, 15, 0, 7); ctx.fill();
      ctx.strokeStyle = "#e8890c"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, -14, 10, 0.3, 2.8); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -14, 10, Math.PI + 0.3, Math.PI + 2.8); ctx.stroke();
      ctx.strokeStyle = "#3e8e41"; ctx.beginPath(); ctx.moveTo(0, -28); ctx.quadraticCurveTo(4, -34, 10, -32); ctx.stroke();
    } else if (id === "starberry") {
      ctx.fillStyle = "#ff2e63";
      for (const [bx, by] of [[-11, -14], [10, -16], [0, -22]]) {
        ctx.beginPath(); ctx.arc(bx, by, 6, 0, 7); ctx.fill();
      }
      ctx.fillStyle = "#fff";
      ctx.beginPath(); ctx.arc(-2, -24, 1.5, 0, 7); ctx.fill();
    }
    // ripe sparkle (animated, visual only)
    const tw = 0.6 + 0.4 * Math.sin(elapsed * 4 + x * 0.13);
    ctx.fillStyle = "rgba(255,255,255," + tw.toFixed(2) + ")";
    ctx.beginPath();
    const sx = 20, sy = -26;
    ctx.moveTo(sx, sy - 6); ctx.quadraticCurveTo(sx, sy, sx + 6, sy); ctx.quadraticCurveTo(sx, sy, sx, sy + 6);
    ctx.quadraticCurveTo(sx, sy, sx - 6, sy); ctx.quadraticCurveTo(sx, sy, sx, sy - 6); ctx.fill();
  }
  ctx.restore();
}

function drawPlayer() {
  const x = S.wx, y = S.wy;
  const bobY = S.moving ? Math.sin(elapsed * 14) * 2.5 : Math.sin(elapsed * 2) * 0.8;
  ctx.save(); ctx.translate(x, y + bobY);
  // shadow
  ctx.fillStyle = "rgba(0,0,0,.22)";
  ctx.beginPath(); ctx.ellipse(0, 26, 20, 6, 0, 0, 7); ctx.fill();
  ctx.scale(S.dir, 1);
  // legs / overalls
  ctx.fillStyle = "#3b6ea5";
  ctx.fillRect(-9, 6, 8, 20); ctx.fillRect(1, 6, 8, 20);
  ctx.fillStyle = "#2f5a88"; ctx.fillRect(-9, 22, 8, 4); ctx.fillRect(1, 22, 8, 4);
  // shirt + overalls bib
  ctx.fillStyle = "#ffcf4d"; ctx.fillRect(-11, -8, 22, 16);
  ctx.fillStyle = "#3b6ea5"; ctx.fillRect(-9, -6, 18, 10);
  ctx.fillStyle = "#ffd23e"; ctx.beginPath(); ctx.arc(-5, -1, 1.6, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(5, -1, 1.6, 0, 7); ctx.fill();
  // arm + tool
  const armX = 12, armY = -2;
  ctx.strokeStyle = "#f2c184"; ctx.lineWidth = 5; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(8, -4); ctx.lineTo(armX, armY + 6); ctx.stroke();
  drawTool(S.tool, armX, armY);
  // head
  ctx.fillStyle = "#ffd9b3";
  ctx.beginPath(); ctx.arc(0, -18, 11, 0, 7); ctx.fill();
  // hair tuft + straw hat
  ctx.fillStyle = "#7a4a21";
  ctx.beginPath(); ctx.arc(-4, -26, 4, 0, 7); ctx.fill();
  ctx.fillStyle = "#e8c15a";
  ctx.beginPath(); ctx.ellipse(0, -26, 16, 5, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, -29, 10, 6, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = "#c65b3c"; ctx.fillRect(-10, -28, 20, 3);
  // face
  ctx.fillStyle = "#3a2c1c";
  ctx.beginPath(); ctx.arc(3, -19, 1.3, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(8, -19, 1.3, 0, 7); ctx.fill();
  ctx.strokeStyle = "#c65b3c"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(5, -14, 3, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  ctx.restore();
}
function drawTool(tool, x, y) {
  ctx.save(); ctx.translate(x, y);
  if (tool === "hoe") {
    ctx.strokeStyle = "#8a5a2b"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(10, -14); ctx.stroke();
    ctx.fillStyle = "#b9c4cc";
    ctx.beginPath(); ctx.moveTo(10, -14); ctx.lineTo(20, -10); ctx.lineTo(16, -4); ctx.lineTo(8, -8); ctx.closePath(); ctx.fill();
  } else if (tool === "can") {
    ctx.fillStyle = "#4a90d9";
    ctx.beginPath(); ctx.ellipse(2, 2, 9, 7, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = "#2f6ea8"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(18, -6); ctx.stroke();
    ctx.beginPath(); ctx.arc(4, -5, 5, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = "#7ec8e3";
    ctx.beginPath(); ctx.arc(19, -4, 1.8, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(22, 0, 1.5, 0, 7); ctx.fill();
  } else if (tool === "basket") {
    ctx.strokeStyle = "#8a5a2b"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(2, 4, 8, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = "#b5793a";
    ctx.beginPath(); ctx.ellipse(2, 6, 10, 6, 0, 0, Math.PI); ctx.fill();
    ctx.fillStyle = "#ff5d8f"; ctx.beginPath(); ctx.arc(-2, 0, 3.5, 0, 7); ctx.fill();
    ctx.fillStyle = "#7bc96f"; ctx.beginPath(); ctx.arc(6, 0, 3.5, 0, 7); ctx.fill();
  } else { // seed pouch
    ctx.fillStyle = "#a98a5f";
    ctx.beginPath(); ctx.ellipse(2, 4, 8, 9, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = "#6e4520"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-4, -2); ctx.lineTo(8, -2); ctx.stroke();
    ctx.fillStyle = CROPS[S.seedSel].color;
    ctx.beginPath(); ctx.arc(0, 2, 3, 0, 7); ctx.fill();
  }
  ctx.restore();
}

function drawButterflies() {
  for (const b of S.butterflies) {
    const x = b.x + Math.sin(elapsed * 0.7 + b.ph) * 22 + elapsed * b.sp * 0.12 % 40;
    const y = b.y + Math.cos(elapsed * 0.9 + b.ph) * 12;
    const flap = Math.sin(elapsed * 14 + b.ph) * 0.7;
    ctx.save(); ctx.translate(x % 880, y); ctx.fillStyle = b.col;
    ctx.beginPath(); ctx.ellipse(-3, 0, 4, 3 + flap * 2, -0.4, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(3, 0, 4, 3 + flap * 2, 0.4, 0, 7); ctx.fill();
    ctx.restore();
  }
}

function drawParticles(dt) {
  for (let i = S.particles.length - 1; i >= 0; i--) {
    const p = S.particles[i]; p.t += dt;
    if (p.t >= p.life) { S.particles.splice(i, 1); continue; }
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 60 * dt;
    ctx.globalAlpha = 1 - p.t / p.life;
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (let i = S.floaters.length - 1; i >= 0; i--) {
    const f = S.floaters[i]; f.t += dt;
    if (f.t >= f.life) { S.floaters.splice(i, 1); continue; }
    ctx.globalAlpha = 1 - f.t / f.life;
    ctx.font = "bold 17px 'Trebuchet MS', sans-serif";
    ctx.textAlign = "center";
    ctx.strokeStyle = "rgba(60,30,0,.8)"; ctx.lineWidth = 3;
    ctx.strokeText(f.text, f.x, f.y - f.t * 34);
    ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y - f.t * 34);
  }
  ctx.globalAlpha = 1;
}

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

function render(dt) {
  drawSky();
  drawPond();
  drawFarmhouse();
  // flower strip along the bottom
  ctx.fillStyle = seasonOf(S.day).grass2;
  ctx.fillRect(0, 584, 880, 16);
  ctx.fillStyle = "#fff";
  for (let i = 0; i < 14; i++) {
    const fx = 20 + i * 62 + ((i * 37) % 20);
    ctx.fillStyle = ["#ff8fb3", "#ffd23e", "#c58cff", "#ff6b81"][i % 4];
    ctx.beginPath(); ctx.arc(fx, 592, 3.5, 0, 7); ctx.fill();
  }
  // tiles (row by row so the player draws over the right ones)
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) drawTile(c, r);
  // highlight the tile under the cursor's last hover / facing tile
  if (S.started && !S.over) {
    const fc = S.px + S.fx, fr = S.py + S.fy;
    if (tileAt(fc, fr)) {
      ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.lineWidth = 3;
      roundRect(GX + fc * GAPX - 2, GY + fr * GAPY - 2, TW + 4, TH + 4, 12); ctx.stroke();
    }
  }
  // watering splash for screenshot staging
  if (S.splashTile) {
    const [sc, sr] = S.splashTile;
    const sx = tileCX(sc), sy = tileCY(sr) - 18;
    ctx.fillStyle = "#5db9e8";
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (0.15 + 0.7 * i / 6);
      const dx = Math.cos(a) * 26, dy = -Math.abs(Math.sin(a)) * 26 + (elapsed * 30 + i * 9) % 22;
      ctx.beginPath(); ctx.arc(sx + dx, sy + dy - 10, 2.6, 0, 7); ctx.fill();
    }
  }
  drawButterflies();
  drawPlayer();
  drawParticles(dt);
  // dusk vignette
  const dusk = clamp((S.timeOfDay - 0.55) / 0.45, 0, 1);
  if (dusk > 0) {
    ctx.fillStyle = "rgba(255,120,40," + (dusk * 0.10).toFixed(3) + ")";
    ctx.fillRect(0, 0, 880, 600);
  }
}
