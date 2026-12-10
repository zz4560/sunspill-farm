"use strict";
// ---------- movement / input ----------
let pending = null; // {c,r} tile to walk to and act on

function tileFromEvent(e) {
  const rect = cv.getBoundingClientRect();
  const mx = (e.clientX - rect.left) * (cv.width / rect.width);
  const my = (e.clientY - rect.top) * (cv.height / rect.height);
  const c = Math.floor((mx - GX) / GAPX), r = Math.floor((my - GY) / GAPY);
  if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return null;
  if (mx < GX + c * GAPX || mx > GX + c * GAPX + TW) return null;
  if (my < GY + r * GAPY || my > GY + r * GAPY + TH) return null;
  return { c, r };
}
cv.addEventListener("click", (e) => {
  if (!S.started || S.over) return;
  const t = tileFromEvent(e);
  if (!t) return;
  if (t.c === S.px && t.r === S.py) { actOnTile(t.c, t.r); return; }
  pending = t;
});
cv.addEventListener("mousemove", (e) => {
  const t = tileFromEvent(e);
  if (t) { S.fx = Math.sign(t.c - S.px) || S.fx; S.fy = Math.sign(t.r - S.py) || S.fy; }
});

function tryMove(dc, dr) {
  if (!S.started || S.over) return;
  const nc = S.px + dc, nr = S.py + dr;
  if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) return;
  S.px = nc; S.py = nr; S.fx = dc; S.fy = dr;
  if (dc !== 0) S.dir = dc;
  pending = null;
}
document.addEventListener("keydown", (e) => {
  if (!$("overlay").classList.contains("hidden")) {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); const b = $("startbtn") || $("againbtn"); if (b) b.click(); }
    return;
  }
  const k = e.key.toLowerCase();
  if (k === "arrowup" || k === "w") { e.preventDefault(); tryMove(0, -1); }
  else if (k === "arrowdown" || k === "s") { e.preventDefault(); tryMove(0, 1); }
  else if (k === "arrowleft" || k === "a") { e.preventDefault(); tryMove(-1, 0); }
  else if (k === "arrowright" || k === "d") { e.preventDefault(); tryMove(1, 0); }
  else if (k === " ") { e.preventDefault(); actOnTile(S.px + S.fx, S.py + S.fy); }
  else if (k === "1") selectTool("hoe");
  else if (k === "2") selectTool("can");
  else if (k === "3") selectTool("basket");
  else if (k >= "4" && k <= "8") selectSeed(CROP_KEYS[+k - 4]);
  else if (k === "n") nextDay();
  else if (k === "m") $("soundbtn").click();
});

// ---------- main loop ----------
function loop(ts) {
  const dt = Math.min(0.05, (ts - lastT) / 1000 || 0.016);
  lastT = ts; elapsed += dt;
  // sun moves as energy is spent (unless a shot fixes the time of day)
  if (S.started && !S.over && !S.fixedTime) S.timeOfDay = 0.25 + 0.55 * (1 - S.energy / MAX_ENERGY);
  // walk toward target tile
  const tx = tileCX(S.px), ty = tileCY(S.py);
  const dx = tx - S.wx, dy = ty - S.wy, dist = Math.hypot(dx, dy);
  S.moving = dist > 2;
  if (S.moving) {
    const step = 300 * dt;
    S.wx += (dx / dist) * Math.min(step, dist);
    S.wy += (dy / dist) * Math.min(step, dist);
  } else { S.wx = tx; S.wy = ty; }
  // act when arrived at a pending tile
  if (pending && !S.moving) {
    const p = pending; pending = null;
    S.fx = Math.sign(p.c - S.px) || S.fx; S.fy = Math.sign(p.r - S.py) || S.fy;
    actOnTile(p.c, p.r);
  }
  render(dt);
  requestAnimationFrame(loop);
}

// ---------- screenshot staging (?shot=1..4) ----------
function setTile(c, r, spec) {
  const t = S.grid[r][c];
  t.tilled = spec.tilled !== false;
  t.crop = spec.crop || null;
  t.growth = spec.growth || 0;
  t.watered = !!spec.watered;
}
function applyShot(n) {
  S.started = true;
  $("overlay").classList.add("hidden");
  S.splashTile = null;
  const base = { coins: 0, earned: 0, score: 0, energy: MAX_ENERGY };
  if (n === 1) {
    Object.assign(S, base, { day: 3, coins: 86, earned: 86, score: 45, energy: 18, tool: "hoe", weather: "sunny" });
    setTile(0, 0, { crop: "lettuce", growth: 0, watered: true });
    setTile(1, 0, { crop: "lettuce", growth: 1, watered: true });
    setTile(2, 0, { crop: "lettuce", growth: 2 });
    setTile(3, 0, {});
    setTile(5, 0, { crop: "moonbean", growth: 1, watered: true });
    setTile(0, 1, { crop: "moonbean", growth: 2 });
    setTile(1, 1, { crop: "moonbean", growth: 3 });
    setTile(2, 1, {});
    setTile(3, 1, { crop: "pepper", growth: 1, watered: true });
    setTile(4, 1, { crop: "pepper", growth: 2 });
    setTile(6, 1, {});
    setTile(2, 2, {});
    setTile(3, 2, { crop: "lettuce", growth: 1, watered: true });
    setTile(5, 3, {});
    S.seeds = { lettuce: 4, moonbean: 3, pepper: 2, sunmelon: 1, starberry: 0 };
    S.harvest = { lettuce: 2, moonbean: 1, pepper: 0, sunmelon: 0, starberry: 0 };
    S.harvested = 3;
    S.px = 3; S.py = 0; S.fx = -1; S.fy = 0; S.dir = -1;
    log("🌱 Day 3 — the first lettuce is ripe! Pick it with the basket (3).");
  } else if (n === 2) {
    Object.assign(S, base, { day: 6, coins: 150, earned: 150, score: 120, energy: 20, tool: "can", weather: "sunny" });
    setTile(0, 0, { crop: "lettuce", growth: 2 });
    setTile(1, 0, { crop: "moonbean", growth: 3 });
    setTile(2, 0, { crop: "pepper", growth: 2, watered: true });
    setTile(3, 0, { crop: "sunmelon", growth: 4, watered: true });
    setTile(4, 0, {});
    setTile(5, 0, { crop: "starberry", growth: 2, watered: true });
    setTile(0, 1, { crop: "pepper", growth: 4 });
    setTile(1, 1, { crop: "lettuce", growth: 1, watered: true });
    setTile(2, 1, { crop: "moonbean", growth: 2, watered: true });
    setTile(3, 1, { crop: "sunmelon", growth: 3 });
    setTile(4, 1, { crop: "starberry", growth: 4, watered: true });
    setTile(5, 1, {});
    setTile(2, 2, { crop: "pepper", growth: 1, watered: true });
    setTile(3, 2, { crop: "lettuce", growth: 2 });
    setTile(6, 2, {});
    S.splashTile = [4, 1];
    S.seeds = { lettuce: 2, moonbean: 1, pepper: 2, sunmelon: 2, starberry: 1 };
    S.harvest = { lettuce: 3, moonbean: 2, pepper: 1, sunmelon: 0, starberry: 0 };
    S.harvested = 6;
    S.px = 4; S.py = 2; S.fx = 0; S.fy = -1; S.dir = 1;
    log("💧 Day 6 — keep everything watered and the starberries will be ready soon.");
  } else if (n === 3) {
    Object.assign(S, base, { day: 9, coins: 240, earned: 240, score: 210, energy: 14, tool: "basket", weather: "sunny" });
    setTile(0, 0, { crop: "starberry", growth: 6 });
    setTile(1, 0, { crop: "sunmelon", growth: 5 });
    setTile(2, 0, { crop: "pepper", growth: 4 });
    setTile(3, 0, { crop: "lettuce", growth: 2 });
    setTile(4, 0, { crop: "moonbean", growth: 3 });
    setTile(5, 0, { crop: "sunmelon", growth: 5 });
    setTile(6, 0, { crop: "starberry", growth: 5, watered: true });
    setTile(0, 1, { crop: "pepper", growth: 4 });
    setTile(1, 1, { crop: "lettuce", growth: 2 });
    setTile(2, 1, { crop: "moonbean", growth: 3 });
    setTile(3, 1, { crop: "starberry", growth: 6 });
    setTile(4, 1, { crop: "sunmelon", growth: 4, watered: true });
    setTile(5, 1, {});
    setTile(2, 2, { crop: "pepper", growth: 3, watered: true });
    setTile(3, 2, { crop: "lettuce", growth: 1, watered: true });
    S.seeds = { lettuce: 3, moonbean: 2, pepper: 1, sunmelon: 1, starberry: 0 };
    S.harvest = { lettuce: 5, moonbean: 3, pepper: 2, sunmelon: 1, starberry: 1 };
    S.harvested = 12;
    S.px = 5; S.py = 1; S.fx = -1; S.fy = 0; S.dir = -1;
    log("🧺 Day 9 — a bumper morning! Pick the ripe crops, then sell them all.");
  } else if (n === 4) {
    Object.assign(S, base, { day: 20, coins: 430, earned: 430, score: 380, energy: 8, tool: "hoe", weather: "cloudy" });
    S.timeOfDay = 0.85; S.fixedTime = true; // golden dusk
    setTile(0, 0, { crop: "sunmelon", growth: 5 });
    setTile(1, 0, { crop: "starberry", growth: 6 });
    setTile(2, 0, { crop: "sunmelon", growth: 5 });
    setTile(3, 0, { crop: "pepper", growth: 4 });
    setTile(4, 0, { crop: "starberry", growth: 6 });
    setTile(5, 0, { crop: "sunmelon", growth: 4, watered: true });
    setTile(0, 1, { crop: "pepper", growth: 4 });
    setTile(1, 1, { crop: "moonbean", growth: 3 });
    setTile(2, 1, { crop: "starberry", growth: 6 });
    setTile(3, 1, { crop: "sunmelon", growth: 5 });
    setTile(4, 1, { crop: "lettuce", growth: 2 });
    setTile(5, 1, { crop: "pepper", growth: 3, watered: true });
    setTile(2, 2, { crop: "sunmelon", growth: 3, watered: true });
    setTile(3, 2, {});
    setTile(4, 2, { crop: "starberry", growth: 4, watered: true });
    S.seeds = { lettuce: 2, moonbean: 2, pepper: 1, sunmelon: 2, starberry: 2 };
    S.harvest = { lettuce: 6, moonbean: 4, pepper: 3, sunmelon: 2, starberry: 2 };
    S.harvested = 21;
    S.px = 3; S.py = 2; S.fx = 1; S.fy = 0; S.dir = 1;
    log("🍂 Day 20 — Autumn dusk on the terraces. 430g earned, 170g to go!");
  }
  S.wx = tileCX(S.px); S.wy = tileCY(S.py);
  renderUI();
}

// ---------- self-test (?selftest=1) ----------
function selfTest() {
  const out = [];
  const ok = (name, cond) => out.push((cond ? "PASS" : "FAIL") + " " + name);
  try {
    startGame();
    ok("game starts", S.started === true);
    selectTool("hoe");
    ok("till works", doAction(0, 0) === true && S.grid[0][0].tilled === true);
    ok("till again rejected", doAction(0, 0) === false);
    ok("water empty plot rejected", (() => { selectTool("can"); return doAction(0, 0) === false; })());
    selectSeed("lettuce");
    ok("plant works", plantSeed(0, 0) === true && S.grid[0][0].crop === "lettuce" && S.seeds.lettuce === 1);
    selectTool("can");
    ok("water works", doAction(0, 0) === true && S.grid[0][0].watered === true);
    const e0 = S.energy;
    nextDay();
    ok("day advances + crop grows when watered", S.day === 2 && S.grid[0][0].growth === 1);
    ok("energy refills", S.energy === MAX_ENERGY && e0 < MAX_ENERGY);
    selectTool("can"); doAction(0, 0); nextDay();
    ok("crop matures after 2 watered days", S.grid[0][0].growth === 2);
    selectTool("basket");
    ok("harvest works", doAction(0, 0) === true && S.harvest.lettuce === 1 && S.grid[0][0].crop === null);
    const c0 = S.coins;
    sellAll();
    ok("sell pays 9g for lettuce", S.coins === c0 + 9);
    buySeed("pepper");
    ok("buy seed works", S.seeds.pepper === 1 && S.coins === c0 + 9 - 10);
    ok("score positive", S.score > 0);
    ok("weather deterministic", weatherFor(5) === weatherFor(5) && ["sunny", "cloudy", "rainy"].includes(weatherFor(5)));
    // end-game path
    S.day = TOTAL_DAYS; S.earned = 650; nextDay();
    ok("win at 650g", S.over === true && S.won === true);
  } catch (err) {
    out.push("FAIL exception: " + err.message);
  }
  const el = document.getElementById("testout");
  el.style.display = "block";
  el.textContent = out.join("\n");
  document.title = out.some(l => l.startsWith("FAIL")) ? "SELFTEST FAIL" : "SELFTEST PASS";
}

// ---------- init ----------
function initDayOne() {
  S.weather = weatherFor(1);
  const rng = mulberry32(1 * 331 + 7);
  S.butterflies = Array.from({ length: 4 }, () => ({ x: 80 + rng() * 700, y: 200 + rng() * 300, ph: rng() * 6.28, sp: 12 + rng() * 14, col: ["#ff9ff3", "#feca57", "#ff6b81", "#a29bfe"][Math.floor(rng() * 4)] }));
  S.wx = tileCX(S.px); S.wy = tileCY(S.py);
  S.fx = 0; S.fy = 1;
}
window.addEventListener("error", (e) => {
  const el = document.getElementById("testout");
  el.style.display = "block";
  el.textContent += "JSERROR: " + e.message + "\n";
});

S = freshState();
buildSidebar();
initDayOne();
renderUI();
const params = new URLSearchParams(location.search);
const shot = parseInt(params.get("shot") || "0", 10);
if (shot >= 1 && shot <= 4) { applyShot(shot); }
else { showTitle(); }
if (params.get("selftest") === "1") { setTimeout(selfTest, 300); }
requestAnimationFrame(loop);
