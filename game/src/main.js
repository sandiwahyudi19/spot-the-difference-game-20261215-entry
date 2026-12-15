// Twin Panels — game logic. Rendering is a single rAF loop that redraws
// both canvases from scenes.js, then paints markers, hint pulses, particles
// and floating score text on top. No audio, no network, no assets.
'use strict';

const $ = (id) => document.getElementById(id);
const leftCanvas = $('canvas-left'), rightCanvas = $('canvas-right');
const panels = [leftCanvas, rightCanvas];
const W = 640, H = 480;

const store = {
  get unlocked() { return Math.max(1, +(localStorage.getItem('twinpanels-unlocked') || 1)); },
  set unlocked(n) { localStorage.setItem('twinpanels-unlocked', String(n)); },
  get stars() { try { return JSON.parse(localStorage.getItem('twinpanels-stars') || '{}'); } catch { return {}; } },
  set stars(o) { localStorage.setItem('twinpanels-stars', JSON.stringify(o)); },
  get best() { return +(localStorage.getItem('twinpanels-best') || 0); },
  set best(n) { localStorage.setItem('twinpanels-best', String(n)); },
};

const game = {
  screen: 'menu',          // menu | playing | paused | complete | over
  levelIndex: 0,
  found: new Set(),
  hearts: 5,
  hints: 3,
  score: 0,
  runScore: 0,
  combo: 0,
  timeLeft: 0,
  lastTick: 0,
  hintIndex: -1,
  hintUntil: 0,
  particles: [],
  floaters: [],
  wrongMarks: [],          // {x, y, until, panel}
  hover: null,             // {x, y, panel}
  startedAt: 0,
};

function level() { return LEVELS[game.levelIndex]; }
function fmtTime(s) {
  s = Math.max(0, Math.ceil(s));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}
let toastTimer = 0;
function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.add('hidden'), 2400);
}

/* ---------------- HUD ---------------- */
function updateHud() {
  const lv = level();
  $('hud-level').textContent = (game.levelIndex + 1) + ' · ' + lv.title;
  $('hud-found').textContent = game.found.size + '/' + lv.diffs.length;
  $('hud-time').textContent = fmtTime(game.timeLeft);
  $('hud-time-chip').classList.toggle('danger', game.screen === 'playing' && game.timeLeft <= 20);
  $('hud-score').textContent = String(game.runScore + game.score);
  $('hud-hearts').textContent = '♥'.repeat(Math.max(0, game.hearts)) + '♡'.repeat(Math.max(0, 5 - game.hearts));
  $('hint-count').textContent = '×' + game.hints;
  $('btn-hint').disabled = game.screen !== 'playing' || game.hints <= 0;
  $('progress-bar').style.width = (game.found.size / lv.diffs.length * 100) + '%';
  $('scene-caption').innerHTML =
    '<b>' + lv.emoji + ' ' + lv.title + '</b> — ' + lv.blurb +
    ' Find <b>' + lv.diffs.length + ' differences</b>.';
  const chips = $('found-chips');
  if (!game.found.size) {
    chips.innerHTML = '<span class="chip empty">nothing yet — tap a spot that changed</span>';
  } else {
    chips.innerHTML = [...game.found].map(i =>
      '<span class="chip">✓ ' + lv.diffs[i].label + '</span>').join('');
  }
}

/* ---------------- flow ---------------- */
function startLevel(index, keepRun) {
  game.levelIndex = index;
  game.found = new Set();
  game.hearts = 5;
  game.hints = 3;
  game.score = 0;
  game.combo = 0;
  game.timeLeft = level().time;
  game.hintIndex = -1;
  game.particles = []; game.floaters = []; game.wrongMarks = [];
  if (!keepRun) game.runScore = 0;
  game.screen = 'playing';
  game.startedAt = performance.now();
  hideOverlay();
  updateHud();
}

function starsFor() {
  let s = 1;
  if (game.hearts >= 4) s++;
  if (game.timeLeft >= level().time * 0.35 && game.hearts >= 3) s++;
  return Math.min(3, s);
}

function completeLevel() {
  game.screen = 'complete';
  const timeBonus = Math.ceil(game.timeLeft) * 5;
  const heartBonus = game.hearts * 40;
  game.score += timeBonus + heartBonus;
  game.runScore += game.score;
  const stars = starsFor();
  const all = store.stars;
  if (!all[game.levelIndex] || all[game.levelIndex] < stars) {
    all[game.levelIndex] = stars; store.stars = all;
  }
  store.unlocked = Math.min(LEVELS.length, Math.max(store.unlocked, game.levelIndex + 2));
  if (game.runScore > store.best) store.best = game.runScore;
  confettiBurst(320, 200, 90);
  updateHud();
  const last = game.levelIndex === LEVELS.length - 1;
  showOverlay(
    '<h2>' + (last ? '🏆 You spotted them all!' : '🎉 Scene complete!') + '</h2>' +
    '<div class="stars">' + '★'.repeat(stars) + '<span class="off">' + '★'.repeat(3 - stars) + '</span></div>' +
    '<p class="sub">' + level().title + ' cleared with ' + fmtTime(game.timeLeft) + ' to spare.</p>' +
    '<div class="stat-line">' +
      '<span><small>Scene score</small>' + game.score + '</span>' +
      '<span><small>Time bonus</small>+' + timeBonus + '</span>' +
      '<span><small>Heart bonus</small>+' + heartBonus + '</span>' +
      '<span><small>Total</small>' + game.runScore + '</span>' +
    '</div>' +
    '<div class="row">' +
      (last
        ? '<button class="big-btn" id="ov-again">Play again from scene 1</button>'
        : '<button class="big-btn" id="ov-next">Next scene →</button>') +
      '<button id="ov-replay">Replay</button><button id="ov-menu">Menu</button>' +
    '</div>'
  );
  const next = $('ov-next'), again = $('ov-again');
  if (next) next.onclick = () => startLevel(game.levelIndex + 1, true);
  if (again) again.onclick = () => startLevel(0, false);
  $('ov-replay').onclick = () => startLevel(game.levelIndex, false);
  $('ov-menu').onclick = showMenu;
}

function gameOver(reason) {
  game.screen = 'over';
  const lv = level();
  const missed = lv.diffs.map((d, i) => i).filter(i => !game.found.has(i));
  // reveal the ones they missed
  missed.forEach(i => game.found.add(i));
  updateHud();
  showOverlay(
    '<h2>' + (reason === 'time' ? '⏰ Time up!' : '💔 Out of hearts!') + '</h2>' +
    '<p class="sub">You found ' + (lv.diffs.length - missed.length) + ' of ' + lv.diffs.length +
    ' in ' + lv.title + '. The missed ones are circled for you:<br><b>' +
    missed.map(i => lv.diffs[i].label).join(' · ') + '</b></p>' +
    '<div class="row"><button class="big-btn" id="ov-retry">Try again</button>' +
    '<button id="ov-menu">Menu</button></div>'
  );
  $('ov-retry').onclick = () => startLevel(game.levelIndex, false);
  $('ov-menu').onclick = showMenu;
}

function showMenu() {
  game.screen = 'menu';
  const unlocked = store.unlocked, stars = store.stars;
  const cards = LEVELS.map((lv, i) => {
    const locked = i >= unlocked;
    const st = stars[i] || 0;
    return '<button class="level-card' + (locked ? ' locked' : '') + '" data-level="' + i + '"' +
      (locked ? ' disabled' : '') + '>' +
      '<span class="emoji">' + (locked ? '🔒' : lv.emoji) + '</span><b>' + (i + 1) + '. ' + lv.title + '</b>' +
      '<small>' + lv.diffs.length + ' differences · ' + fmtTime(lv.time) + '</small>' +
      '<div class="card-stars">' + '★'.repeat(st) + '<span style="color:#d8dee9">' + '★'.repeat(3 - st) + '</span></div>' +
      '</button>';
  }).join('');
  showOverlay(
    '<h2>🔍 Twin Panels</h2>' +
    '<p class="sub">Two pictures, a handful of sneaky changes. Tap every spot where they disagree ' +
    'before the clock runs out — wrong taps cost a heart. Six scenes, all drawn in code.</p>' +
    '<button class="big-btn" id="ov-play">▶ Play scene 1</button>' +
    '<div class="level-grid">' + cards + '</div>' +
    (store.best ? '<p class="sub">Best run score: <b>' + store.best + '</b></p>' : '')
  );
  $('ov-play').onclick = () => startLevel(0, false);
  document.querySelectorAll('.level-card').forEach(card => {
    card.onclick = () => startLevel(+card.dataset.level, false);
  });
  updateHud();
}

function showOverlay(html) {
  $('overlay-card').innerHTML = html;
  $('overlay').classList.remove('hidden');
}
function hideOverlay() { $('overlay').classList.add('hidden'); }

function togglePause(force) {
  if (game.screen === 'playing' || force === true) {
    if (game.screen !== 'playing' && force !== true) return;
    game.screen = 'paused';
    showOverlay('<h2>⏸ Paused</h2><p class="sub">The differences are not going anywhere.</p>' +
      '<div class="row"><button class="big-btn" id="ov-resume">Resume</button>' +
      '<button id="ov-restart">Restart scene</button><button id="ov-menu">Menu</button></div>');
    $('ov-resume').onclick = () => togglePause(false);
    $('ov-restart').onclick = () => startLevel(game.levelIndex, false);
    $('ov-menu').onclick = showMenu;
  } else if (game.screen === 'paused') {
    game.screen = 'playing';
    hideOverlay();
  }
  updateHud();
}

/* ---------------- play ---------------- */
function burst(x, y, colours, n) {
  for (let i = 0; i < (n || 22); i++) {
    const a = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 190;
    game.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 90,
      life: .7 + Math.random() * .5, age: 0,
      size: 3 + Math.random() * 5,
      colour: colours[i % colours.length],
      spin: Math.random() * Math.PI,
    });
  }
}
function confettiBurst(x, y, n) {
  burst(x, y, ['#ff5964', '#ffb703', '#2ec4b6', '#4361ee', '#9d4edd'], n);
  burst(x - 220, y + 60, ['#ff5964', '#ffb703', '#2ec4b6'], 40);
  burst(x + 220, y + 60, ['#4361ee', '#9d4edd', '#ffb703'], 40);
}

function onTap(panel, x, y) {
  if (game.screen !== 'playing') return;
  const lv = level();
  let hit = -1, bestDist = Infinity;
  lv.diffs.forEach((d, i) => {
    if (game.found.has(i)) return;
    const dist = Math.hypot(x - d.x, y - d.y);
    if (dist <= d.r && dist < bestDist) { hit = i; bestDist = dist; }
  });
  if (hit >= 0) {
    game.found.add(hit);
    game.combo++;
    const gained = 100 + (game.combo - 1) * 25;
    game.score += gained;
    if (game.hintIndex === hit) game.hintIndex = -1;
    const d = lv.diffs[hit];
    burst(d.x, d.y, ['#2ec4b6', '#ffb703', '#ff5964'], 24);
    game.floaters.push({ x: d.x, y: d.y - d.r - 6, text: '+' + gained, age: 0, colour: '#0a9396' });
    if (game.combo >= 3) toast('🔥 ' + game.combo + ' in a row! Combo bonus growing.');
    updateHud();
    if (game.found.size === lv.diffs.length) setTimeout(completeLevel, 650);
  } else {
    // already-found spot? be kind, no penalty
    const already = lv.diffs.some((d, i) => game.found.has(i) && Math.hypot(x - d.x, y - d.y) <= d.r);
    if (already) { toast('Already found that one ✓'); return; }
    game.combo = 0;
    game.hearts--;
    game.timeLeft = Math.max(0, game.timeLeft - 3);
    game.score = Math.max(0, game.score - 25);
    game.wrongMarks.push({ x, y, panel, until: performance.now() + 650 });
    game.floaters.push({ x, y: y - 18, text: '−3s', age: 0, colour: '#c9184a' });
    const fig = panels[panel].closest('.panel');
    fig.classList.remove('shake'); void fig.offsetWidth; fig.classList.add('shake');
    updateHud();
    if (game.hearts <= 0) setTimeout(() => gameOver('hearts'), 500);
    else if (game.timeLeft <= 0) setTimeout(() => gameOver('time'), 500);
  }
}

function useHint() {
  if (game.screen !== 'playing' || game.hints <= 0) return;
  const remaining = level().diffs.map((d, i) => i).filter(i => !game.found.has(i));
  if (!remaining.length) return;
  game.hints--;
  game.score = Math.max(0, game.score - 50);
  game.hintIndex = remaining[Math.floor(Math.random() * remaining.length)];
  game.hintUntil = performance.now() + 2600;
  toast('💡 Something changed inside the pulsing ring…');
  updateHud();
}

/* ---------------- rendering ---------------- */
function drawPanel(canvas, changedSet, panelIndex, now) {
  const c = canvas.getContext('2d');
  c.clearRect(0, 0, W, H);
  level().draw(c, changedSet);
  const lv = level();
  // found markers on both panels
  game.found.forEach(i => {
    const d = lv.diffs[i];
    c.beginPath(); c.arc(d.x, d.y, d.r * .82, 0, Math.PI * 2);
    c.strokeStyle = '#ff5964'; c.lineWidth = 5; c.stroke();
    c.beginPath(); c.arc(d.x, d.y, d.r * .82, 0, Math.PI * 2);
    c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 2;
    c.setLineDash([7, 7]); c.stroke(); c.setLineDash([]);
    c.beginPath(); c.arc(d.x + d.r * .58, d.y - d.r * .58, 13, 0, Math.PI * 2);
    c.fillStyle = '#2ec4b6'; c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.stroke();
    c.strokeStyle = '#fff'; c.lineWidth = 3.4; c.lineCap = 'round';
    c.beginPath();
    c.moveTo(d.x + d.r * .58 - 6, d.y - d.r * .58);
    c.lineTo(d.x + d.r * .58 - 1.5, d.y - d.r * .58 + 5);
    c.lineTo(d.x + d.r * .58 + 7, d.y - d.r * .58 - 5);
    c.stroke();
  });
  // hint pulse
  if (game.hintIndex >= 0 && now < game.hintUntil && !game.found.has(game.hintIndex)) {
    const d = lv.diffs[game.hintIndex];
    const pulse = 1 + Math.sin(now / 130) * .14;
    c.beginPath(); c.arc(d.x, d.y, d.r * 1.25 * pulse, 0, Math.PI * 2);
    c.strokeStyle = '#ffb703'; c.lineWidth = 6; c.setLineDash([12, 9]); c.stroke(); c.setLineDash([]);
  }
  // wrong-tap X marks (only on the tapped panel)
  game.wrongMarks = game.wrongMarks.filter(m => now < m.until);
  game.wrongMarks.filter(m => m.panel === panelIndex).forEach(m => {
    c.strokeStyle = '#c9184a'; c.lineWidth = 7; c.lineCap = 'round';
    c.beginPath();
    c.moveTo(m.x - 16, m.y - 16); c.lineTo(m.x + 16, m.y + 16);
    c.moveTo(m.x + 16, m.y - 16); c.lineTo(m.x - 16, m.y + 16);
    c.stroke();
  });
  // hover ring
  if (game.hover && game.hover.panel === panelIndex && game.screen === 'playing') {
    c.beginPath(); c.arc(game.hover.x, game.hover.y, 26, 0, Math.PI * 2);
    c.strokeStyle = 'rgba(34,48,74,.65)'; c.lineWidth = 3; c.setLineDash([6, 6]); c.stroke(); c.setLineDash([]);
    c.beginPath(); c.arc(game.hover.x, game.hover.y, 3, 0, Math.PI * 2);
    c.fillStyle = 'rgba(34,48,74,.8)'; c.fill();
  }
  // particles + floaters drawn on both panels so feedback mirrors the markers
  game.particles.forEach(p => {
    c.save(); c.translate(p.x, p.y); c.rotate(p.spin + p.age * 6);
    c.globalAlpha = Math.max(0, 1 - p.age / p.life);
    c.fillStyle = p.colour;
    c.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * .62);
    c.restore();
  });
  c.globalAlpha = 1;
  game.floaters.forEach(f => {
    c.font = '900 26px Trebuchet MS, sans-serif';
    c.textAlign = 'center';
    c.globalAlpha = Math.max(0, 1 - f.age / 1.15);
    c.lineWidth = 5; c.strokeStyle = '#fff';
    const y = f.y - f.age * 46;
    c.strokeText(f.text, f.x, y);
    c.fillStyle = f.colour; c.fillText(f.text, f.x, y);
  });
  c.globalAlpha = 1;
  if (game.screen === 'paused') {
    c.fillStyle = 'rgba(20,33,61,.45)'; c.fillRect(0, 0, W, H);
  }
}

let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(.05, (now - lastFrame) / 1000);
  lastFrame = now;
  if (game.screen === 'playing') {
    game.timeLeft -= dt;
    if (game.timeLeft <= 0) {
      game.timeLeft = 0;
      updateHud();
      gameOver('time');
    } else if (Math.ceil(game.timeLeft) !== Math.ceil(game.timeLeft + dt)) {
      updateHud();
    }
  }
  game.particles = game.particles.filter(p => (p.age += dt) < p.life);
  game.particles.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 330 * dt; });
  game.floaters = game.floaters.filter(f => (f.age += dt) < 1.15);
  const all = new Set(level().diffs.map((_, i) => i));
  drawPanel(leftCanvas, new Set(), 0, now);
  drawPanel(rightCanvas, all, 1, now);
  requestAnimationFrame(frame);
}

/* ---------------- input ---------------- */
function canvasPoint(canvas, event) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - r.left) / r.width * W,
    y: (event.clientY - r.top) / r.height * H,
  };
}
panels.forEach((canvas, i) => {
  canvas.addEventListener('pointerdown', (e) => {
    const p = canvasPoint(canvas, e);
    onTap(i, p.x, p.y);
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = canvasPoint(canvas, e);
    game.hover = { x: p.x, y: p.y, panel: i };
  });
  canvas.addEventListener('pointerleave', () => { game.hover = null; });
});
$('btn-hint').onclick = useHint;
$('btn-pause').onclick = () => togglePause();
$('btn-restart').onclick = () => { if (game.screen !== 'menu') startLevel(game.levelIndex, false); };
$('btn-menu').onclick = showMenu;
document.addEventListener('keydown', (e) => {
  if (e.key === 'h' || e.key === 'H') useHint();
  else if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') togglePause();
  else if (e.key === 'r' || e.key === 'R') { if (game.screen !== 'menu') startLevel(game.levelIndex, false); }
});

// small handle for automated play-testing / screenshots
window.TwinPanels = { game, startLevel, onTap, useHint, LEVELS };

showMenu();
updateHud();
requestAnimationFrame(frame);
