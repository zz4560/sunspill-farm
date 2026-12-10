"use strict";
// ---------- actions ----------
function tileAt(c, r) { return (c >= 0 && c < COLS && r >= 0 && r < ROWS) ? S.grid[r][c] : null; }
function canAct() { return S.started && !S.over && S.energy > 0; }

function doAction(c, r) {
  const t = tileAt(c, r);
  if (!t || !S.started || S.over) return false;
  if (S.energy <= 0) { log("😮‍💨 Out of energy! Sleep to start a fresh day."); sfx.error(); return false; }
  const cx = tileCX(c), cy = tileCY(r);
  if (S.tool === "hoe") {
    if (t.tilled) { log("That plot is already tilled."); sfx.error(); return false; }
    if (t.crop) return false;
    t.tilled = true; S.energy--; S.actionCount++;
    burst(cx, cy + 10, "#8a5a2b", 12, 40); sfx.till();
    log("⛏️ Tilled a fresh plot.");
  } else if (S.tool === "can") {
    if (!t.tilled || !t.crop) { log("💧 Nothing to water there — plant a seed first."); sfx.error(); return false; }
    if (t.watered) { log("Already watered today."); return false; }
    t.watered = true; S.energy--; S.actionCount++;
    for (let i = 0; i < 8; i++) S.particles.push({ x: cx - 20 + i * 6, y: cy - 26, vx: (Math.random() - 0.5) * 12, vy: 90 + Math.random() * 40, life: 0.5, t: 0, color: "#5db9e8", r: 2.5 });
    sfx.water(); log("💧 Watered the " + CROPS[t.crop].name + ".");
  } else if (S.tool === "basket") {
    if (!t.crop || t.growth < CROPS[t.crop].days) { log("🧺 Nothing ripe to pick there yet."); sfx.error(); return false; }
    const id = t.crop, crop = CROPS[id];
    S.harvest[id]++; S.harvested++; S.score += 5;
    t.crop = null; t.growth = 0; t.watered = false; t.tilled = true;
    S.energy--; S.actionCount++;
    burst(cx, cy, crop.color, 14, 60); floater(cx, cy - 30, "+1 " + crop.name, "#fff");
    sfx.harvest(); log("🧺 Picked a ripe " + crop.name + "! Sell it for " + crop.sell + "g.");
  }
  renderUI();
  return true;
}

function plantSeed(c, r) {
  const t = tileAt(c, r);
  if (!t || !S.started || S.over) return false;
  if (!t.tilled) { log("🌱 Till the soil with the hoe first!"); sfx.error(); return false; }
  if (t.crop) { log("Something is already growing here."); sfx.error(); return false; }
  if (S.energy <= 0) { log("😮‍💨 Out of energy! Sleep to start a fresh day."); sfx.error(); return false; }
  const id = S.seedSel;
  if (S.seeds[id] <= 0) { log("No " + CROPS[id].name + " seeds left — buy more in the shop!"); sfx.error(); return false; }
  S.seeds[id]--; t.crop = id; t.growth = 0; t.watered = false;
  S.energy--; S.actionCount++;
  burst(tileCX(c), tileCY(r), CROPS[id].color, 10, 40);
  sfx.plant(); log("🌱 Planted " + CROPS[id].name + " — ready in " + CROPS[id].days + " watered days.");
  renderUI();
  return true;
}

// click / space on a tile: plant if a seed is selected, else use current tool
function actOnTile(c, r) {
  if (S.tool === "seed") return plantSeed(c, r);
  return doAction(c, r);
}

function sellAll() {
  let total = 0, n = 0;
  for (const id of CROP_KEYS) { total += S.harvest[id] * CROPS[id].sell; n += S.harvest[id]; S.harvest[id] = 0; }
  if (n === 0) { log("Nothing to sell yet — harvest something ripe first!"); sfx.error(); return; }
  S.coins += total; S.earned += total; S.score += total;
  floater(440, 120, "+" + total + "g!", "#ffd23e"); sfx.coin();
  log("💰 Sold " + n + " crops for " + total + "g. Total earned: " + S.earned + "g.");
  renderUI();
}

function buySeed(id) {
  const crop = CROPS[id];
  if (S.coins < crop.seed) { log("Not enough coins for " + crop.name + " seeds (" + crop.seed + "g)."); sfx.error(); return; }
  S.coins -= crop.seed; S.seeds[id]++;
  sfx.coin(); log("🛒 Bought 1 " + crop.name + " seed for " + crop.seed + "g.");
  renderUI();
}

function nextDay() {
  if (!S.started || S.over) return;
  // growth overnight: watered crops grow one stage; rain waters everything
  const rain = S.weather === "rainy";
  let grew = 0, ripe = 0;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const t = S.grid[r][c];
    if (t.crop) {
      if (rain) t.watered = true;
      if (t.watered && t.growth < CROPS[t.crop].days) { t.growth++; grew++; }
      if (t.growth >= CROPS[t.crop].days) ripe++;
      t.watered = false;
    }
  }
  S.day++;
  S.energy = MAX_ENERGY;
  S.weather = weatherFor(S.day);
  S.timeOfDay = 0.25;
  // butterflies for the new day (deterministic positions)
  const rng = mulberry32(S.day * 331 + 7);
  S.butterflies = Array.from({ length: 4 }, () => ({ x: 80 + rng() * 700, y: 200 + rng() * 300, ph: rng() * 6.28, sp: 12 + rng() * 14, col: ["#ff9ff3", "#feca57", "#ff6b81", "#a29bfe"][Math.floor(rng() * 4)] }));
  sfx.sleep();
  if (S.day > TOTAL_DAYS) { endGame(); return; }
  log("🌅 Day " + S.day + " — " + seasonOf(S.day).name + " " + seasonDay(S.day) + ". " +
    (S.weather === "rainy" ? "🌧️ Rain today — everything is watered free!" : S.weather === "cloudy" ? "⛅ Cloudy skies." : "☀️ A sunny day.") +
    (grew ? " " + grew + " crop" + (grew > 1 ? "s" : "") + " grew overnight." : " No crops grew (water them!).") +
    (ripe ? " " + ripe + " ripe and ready to pick!" : ""));
  renderUI();
}

function endGame() {
  S.over = true;
  S.won = S.earned >= GOAL_COINS;
  S.score += S.won ? 200 : 0;
  showEnd();
  renderUI();
}

// ---------- UI ----------
const $ = (id) => document.getElementById(id);
const TOOLS = [
  { id: "hoe", name: "Hoe", icon: "⛏️", desc: "Till grass into plots", key: "1" },
  { id: "can", name: "Watering can", icon: "🚿", desc: "Water planted crops", key: "2" },
  { id: "basket", name: "Basket", icon: "🧺", desc: "Harvest ripe crops", key: "3" },
];

function buildSidebar() {
  $("tools").innerHTML = TOOLS.map(t =>
    `<button class="tool" data-tool="${t.id}"><span class="ic">${t.icon}</span>${t.name}<br><small>${t.desc}</small><br><kbd>${t.key}</kbd></button>`
  ).join("");
  $("tools").querySelectorAll(".tool").forEach(b => b.addEventListener("click", () => selectTool(b.dataset.tool)));
  $("seeds").innerHTML = CROP_KEYS.map(id => {
    const c = CROPS[id];
    return `<div class="seedrow"><span class="dot" style="background:${c.color}"></span>
      <span class="nm">${c.icon} ${c.name} <small>${c.days}d·${c.sell}g</small></span>
      <span class="have" id="have-${id}">0</span>
      <button data-seed="${id}" class="plant">Plant</button>
      <button data-buy="${id}" class="buy">Buy ${c.seed}g</button></div>`;
  }).join("");
  $("seeds").querySelectorAll("[data-seed]").forEach(b => b.addEventListener("click", () => selectSeed(b.dataset.seed)));
  $("seeds").querySelectorAll("[data-buy]").forEach(b => b.addEventListener("click", () => buySeed(b.dataset.buy)));
  $("sellbtn").addEventListener("click", sellAll);
  $("sleepbtn").addEventListener("click", nextDay);
  $("soundbtn").addEventListener("click", () => { S.sound = !S.sound; $("soundbtn").textContent = S.sound ? "🔊 Sound on" : "🔇 Sound off"; if (S.sound) sfx.coin(); });
  $("helpbtn").addEventListener("click", showTitle);
}

function selectTool(id) {
  S.tool = id; renderUI();
  const t = TOOLS.find(x => x.id === id);
  log(t.icon + " " + t.name + " selected — " + t.desc.toLowerCase() + ".");
}
function selectSeed(id) {
  S.tool = "seed"; S.seedSel = id; renderUI();
  log("🌱 " + CROPS[id].name + " seeds selected — click a tilled plot to plant.");
}

function renderUI() {
  if (!S) return;
  $("h-day").textContent = "Day " + Math.min(S.day, TOTAL_DAYS);
  $("h-season").textContent = seasonOf(S.day).name + " · " + seasonDay(S.day) + " / " + DAYS_PER_SEASON;
  $("h-weather").textContent = S.weather === "rainy" ? "🌧️ Rainy" : S.weather === "cloudy" ? "⛅ Cloudy" : "☀️ Sunny";
  $("h-coins").textContent = S.coins + "g";
  $("h-score").textContent = S.score;
  $("h-goal").textContent = S.earned + " / " + GOAL_COINS + "g";
  $("goalfill").style.width = Math.min(100, S.earned / GOAL_COINS * 100) + "%";
  $("h-energy").textContent = S.energy + " / " + MAX_ENERGY;
  $("energyfill").style.width = (S.energy / MAX_ENERGY * 100) + "%";
  document.querySelectorAll("#tools .tool").forEach(b => b.classList.toggle("sel", S.tool === b.dataset.tool));
  for (const id of CROP_KEYS) {
    const el = $("have-" + id); if (el) el.textContent = "×" + S.seeds[id];
    const pb = document.querySelector(`[data-seed="${id}"]`);
    if (pb) { pb.classList.toggle("sel", S.tool === "seed" && S.seedSel === id); pb.disabled = S.seeds[id] <= 0; }
    const bb = document.querySelector(`[data-buy="${id}"]`);
    if (bb) bb.disabled = S.coins < CROPS[id].seed;
  }
  const hv = CROP_KEYS.map(id => S.harvest[id] > 0 ? `<div class="invline"><span>${CROPS[id].icon} ${CROPS[id].name}</span><b>×${S.harvest[id]} · ${S.harvest[id] * CROPS[id].sell}g</b></div>` : "").join("");
  const totalVal = CROP_KEYS.reduce((a, id) => a + S.harvest[id] * CROPS[id].sell, 0);
  $("inv").innerHTML = (hv || `<div class="invline"><span>🧺 Harvest basket</span><b>empty — pick ripe crops!</b></div>`) +
    `<div class="invline" style="border-top:2px dashed #d9b380;margin-top:4px"><span>💰 Harvest value</span><b>${totalVal}g · 🌾 picked ${S.harvested}</b></div>`;
  $("log").innerHTML = S.log.map(m => `<div>${m}</div>`).join("") || "<div>Welcome to Sunspill Farm!</div>";
}

// ---------- overlays ----------
function showTitle() {
  $("card").innerHTML = `
    <h2>☀️ Sunspill Farm</h2>
    <h3>A terraced hillside harvest game — grow, pick, sell, and earn 600g in 32 days!</h3>
    <p>🌻 You are <b>Pip</b>, keeper of the sunny terraces. Till the grass, plant seeds, water them every day, and pick them ripe. Sell your harvest at the stall and reach <b>600g</b> before Autumn ends.</p>
    <p>🌦️ Watch the weather — rain waters everything for free. Each season paints the hills a new colour.</p>
    <div class="keys">
      <b>Move</b> WASD / arrow keys &nbsp;·&nbsp; <b>Act</b> Space or click a plot<br>
      <b>1</b> Hoe · <b>2</b> Watering can · <b>3</b> Basket · <b>4–8</b> Seeds<br>
      <b>N</b> Sleep (next day) · <b>M</b> Sound on/off
    </div>
    <button class="bigbtn" id="startbtn">🌱 Start farming</button>`;
  $("overlay").classList.remove("hidden");
  $("startbtn").addEventListener("click", startGame);
}
function startGame() {
  S.started = true;
  $("overlay").classList.add("hidden");
  log("🌱 Welcome to Sunspill Farm! Till a plot with the hoe (1), then plant a seed (4).");
  beep(660, 0.12, "sine", 0.07); setTimeout(() => beep(880, 0.18, "sine", 0.07), 110);
  renderUI();
}
function showEnd() {
  const msg = S.won
    ? `<h2>🎉 Harvest Hero!</h2><h3>You earned ${S.earned}g — the terraces are yours, Pip!</h3>
       <p>Across 32 days you picked <b>${S.harvested}</b> crops and built a farm worth singing about. The valley market will tell this story all winter.</p>`
    : `<h2>🍂 Season's End</h2><h3>You earned ${S.earned}g of the 600g goal.</h3>
       <p>You picked <b>${S.harvested}</b> crops in 32 days. The terraces rest now — but spring always comes back. Try again and beat your score!</p>`;
  $("card").innerHTML = msg + `
    <p style="text-align:center">⭐ Final score: <b>${S.score}</b> &nbsp;·&nbsp; Coins: <b>${S.coins}g</b> &nbsp;·&nbsp; Earned: <b>${S.earned}g</b></p>
    <button class="bigbtn" id="againbtn">🔄 Play again</button>`;
  $("overlay").classList.remove("hidden");
  $("againbtn").addEventListener("click", () => { S = freshState(); initDayOne(); showTitle(); renderUI(); });
}
