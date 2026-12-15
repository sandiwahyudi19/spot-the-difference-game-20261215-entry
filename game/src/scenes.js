// Twin Panels — every scene is drawn in code on a 640x480 canvas.
// Each level's draw(ctx, changed) receives a Set of difference indexes that
// are "switched on" for that panel: the left panel gets an empty set, the
// right panel gets all of them. A difference is therefore exactly one
// conditional branch in the drawing code, and its click target is declared
// next to the level so markers always land on the thing that changed.
'use strict';

const INK = '#22304a';

function circle(c, x, y, r, fill) {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function ring(c, x, y, r, stroke, w) {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
  c.strokeStyle = stroke; c.lineWidth = w || 3; c.stroke();
}
function ell(c, x, y, rx, ry, fill) {
  c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function rect(c, x, y, w, h, fill) {
  if (fill) c.fillStyle = fill;
  c.fillRect(x, y, w, h);
}
function rrect(c, x, y, w, h, r, fill) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r);
  c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function tri(c, x1, y1, x2, y2, x3, y3, fill) {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineTo(x3, y3); c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function line(c, x1, y1, x2, y2, stroke, w) {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
  c.strokeStyle = stroke; c.lineWidth = w || 3; c.lineCap = 'round'; c.stroke();
}
function sky(c, top, bottom, horizon) {
  const g = c.createLinearGradient(0, 0, 0, horizon);
  g.addColorStop(0, top); g.addColorStop(1, bottom);
  rect(c, 0, 0, 640, horizon, g);
}
function cloud(c, x, y, s, fill) {
  ell(c, x, y, 42 * s, 20 * s, fill);
  ell(c, x - 30 * s, y + 6 * s, 30 * s, 15 * s, fill);
  ell(c, x + 32 * s, y + 6 * s, 32 * s, 16 * s, fill);
  ell(c, x + 2 * s, y - 13 * s, 28 * s, 17 * s, fill);
}
function bird(c, x, y, s, stroke) {
  c.beginPath();
  c.arc(x - 11 * s, y, 11 * s, Math.PI * 1.15, Math.PI * 1.95);
  c.arc(x + 11 * s, y, 11 * s, Math.PI * 1.05, Math.PI * 1.85);
  c.strokeStyle = stroke; c.lineWidth = 3 * s; c.lineCap = 'round'; c.stroke();
}
function pine(c, x, y, s, green) {
  rect(c, x - 5 * s, y - 18 * s, 10 * s, 20 * s, '#7a4a2b');
  tri(c, x - 34 * s, y - 14 * s, x + 34 * s, y - 14 * s, x, y - 74 * s, green);
  tri(c, x - 27 * s, y - 52 * s, x + 27 * s, y - 52 * s, x, y - 104 * s, green);
  tri(c, x - 19 * s, y - 86 * s, x + 19 * s, y - 86 * s, x, y - 128 * s, green);
}
function roundTree(c, x, y, s, green) {
  rect(c, x - 6 * s, y - 52 * s, 12 * s, 54 * s, '#7a4a2b');
  circle(c, x, y - 86 * s, 40 * s, green);
  circle(c, x - 32 * s, y - 62 * s, 27 * s, green);
  circle(c, x + 32 * s, y - 62 * s, 27 * s, green);
  circle(c, x - 14 * s, y - 98 * s, 10 * s, 'rgba(255,255,255,.28)');
}
function cat(c, x, y, s, fur) {
  ell(c, x, y, 26 * s, 17 * s, fur);                       // body
  circle(c, x + 24 * s, y - 14 * s, 15 * s, fur);         // head
  tri(c, x + 13 * s, y - 24 * s, x + 20 * s, y - 38 * s, x + 24 * s, y - 24 * s, fur);
  tri(c, x + 26 * s, y - 26 * s, x + 34 * s, y - 38 * s, x + 36 * s, y - 22 * s, fur);
  c.beginPath();                                          // tail
  c.arc(x - 30 * s, y - 12 * s, 15 * s, Math.PI * .4, Math.PI * 1.5);
  c.strokeStyle = fur; c.lineWidth = 7 * s; c.lineCap = 'round'; c.stroke();
  circle(c, x + 20 * s, y - 15 * s, 2.4 * s, INK);
  circle(c, x + 30 * s, y - 15 * s, 2.4 * s, INK);
  tri(c, x + 23 * s, y - 9 * s, x + 28 * s, y - 9 * s, x + 25.5 * s, y - 5 * s, '#ff8fa3');
}
function windowPane(c, x, y, w, h, lit) {
  rect(c, x - 3, y - 3, w + 6, h + 6, '#fff');
  rect(c, x, y, w, h, lit ? '#ffd166' : '#33506e');
  line(c, x + w / 2, y, x + w / 2, y + h, '#fff', 3);
  line(c, x, y + h / 2, x + w, y + h / 2, '#fff', 3);
}
function waves(c, y0, colour) {
  c.strokeStyle = colour; c.lineWidth = 3; c.lineCap = 'round';
  for (let row = 0; row < 4; row++) {
    for (let i = 0; i < 9; i++) {
      const x = 26 + i * 72 + (row % 2) * 34, y = y0 + row * 34;
      c.beginPath(); c.arc(x, y, 15, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
    }
  }
}

/* ---------------- Scene 1: Harbor Dawn ---------------- */
function drawHarbor(c, v) {
  sky(c, '#7ec8f7', '#ffe3b3', 300);
  // diff 0 — the sun shrinks and turns orange
  const sunR = v.has(0) ? 27 : 40;
  circle(c, 522, 92, sunR + 16, 'rgba(255,214,120,.45)');
  circle(c, 522, 92, sunR, v.has(0) ? '#ff8c42' : '#ffd166');
  cloud(c, 130, 66, 1, 'rgba(255,255,255,.92)');
  cloud(c, 360, 48, .75, 'rgba(255,255,255,.85)');
  bird(c, 250, 96, 1, INK); bird(c, 300, 128, .8, INK);
  if (v.has(2)) bird(c, 408, 104, 1.05, '#c9184a');       // diff 2 — extra red gull
  // distant headland + sea
  ell(c, 640, 308, 300, 66, '#5b8e7d');
  rect(c, 0, 296, 640, 184, '#2a9d8f');
  rect(c, 0, 296, 640, 10, '#57c4ad');
  waves(c, 330, 'rgba(255,255,255,.5)');
  // lighthouse on rocks
  ell(c, 92, 330, 92, 30, '#6c757d'); ell(c, 60, 318, 52, 24, '#868e96');
  tri(c, 66, 322, 118, 322, 108, 150, '#f8f9fa');
  tri(c, 70, 282, 114, 282, 110, 240, '#e63946');
  tri(c, 74, 216, 110, 216, 108, 182, '#e63946');
  rect(c, 74, 128, 36, 26, INK);
  windowPane(c, 84, 134, 16, 15, !v.has(3));               // diff 3 — lamp goes dark
  tri(c, 68, 128, 116, 128, 92, 102, '#c9184a');
  rrect(c, 84, 286, 17, 34, 8, '#7a4a2b');
  // big sailboat
  line(c, 232, 196, 232, 330, '#7a4a2b', 6);
  tri(c, 240, 206, 240, 318, 316, 318, v.has(1) ? '#2ec4b6' : '#ff5964'); // diff 1 — sail colour
  tri(c, 224, 222, 224, 318, 168, 318, '#fff7e8');
  tri(c, 232, 196, 262, 206, 232, 216, '#ffb703');
  c.beginPath(); c.moveTo(150, 330); c.lineTo(330, 330); c.lineTo(300, 366); c.lineTo(182, 366);
  c.closePath(); c.fillStyle = '#9c6644'; c.fill();
  rect(c, 150, 330, 180, 9, '#7a4a2b');
  circle(c, 205, 348, 8, '#ffe3b3'); circle(c, 240, 348, 8, '#ffe3b3'); circle(c, 275, 348, 8, '#ffe3b3');
  ell(c, 240, 376, 96, 9, 'rgba(255,255,255,.35)');
  // little rowboat
  c.beginPath(); c.moveTo(452, 352); c.lineTo(548, 352); c.lineTo(526, 378); c.lineTo(472, 378);
  c.closePath(); c.fillStyle = '#4361ee'; c.fill();
  line(c, 492, 352, 458, 322, '#7a4a2b', 5);
  // diff 4 — striped buoy appears
  if (v.has(4)) {
    tri(c, 402, 402, 438, 402, 420, 356, '#ff5964');
    rect(c, 410, 378, 20, 9, '#fff');
    circle(c, 420, 352, 7, '#ffd166');
    ell(c, 420, 406, 30, 6, 'rgba(255,255,255,.4)');
  }
  // diff 5 — a fish leaps
  if (v.has(5)) {
    c.save(); c.translate(330, 428); c.rotate(-.5);
    ell(c, 0, 0, 30, 13, '#ffb703');
    tri(c, -26, 0, -46, -15, -46, 15, '#fb8500');
    circle(c, 16, -3, 4, INK);
    c.restore();
    ell(c, 330, 448, 42, 7, 'rgba(255,255,255,.55)');
  }
  // dock + crates in the foreground
  rect(c, 0, 432, 250, 48, '#b08968');
  for (let i = 0; i < 6; i++) line(c, 8 + i * 42, 432, 8 + i * 42, 480, '#8a6642', 4);
  rect(c, 26, 396, 42, 38, '#c69c6d'); rect(c, 26, 396, 42, 8, '#a87f52');
  rect(c, 74, 404, 36, 30, '#c69c6d'); rect(c, 74, 404, 36, 7, '#a87f52');
  circle(c, 140, 420, 15, 'none'); ring(c, 140, 420, 15, '#e63946', 7);
  ring(c, 140, 420, 15, '#fff', 7);
  c.save(); c.beginPath(); c.arc(140, 420, 15, .4, 1.2); c.strokeStyle = '#e63946'; c.lineWidth = 7; c.stroke();
  c.beginPath(); c.arc(140, 420, 15, 2.4, 3.2); c.stroke();
  c.beginPath(); c.arc(140, 420, 15, 4.4, 5.2); c.stroke(); c.restore();
}

/* ---------------- Scene 2: Market Morning ---------------- */
function drawMarket(c, v) {
  sky(c, '#aee3ff', '#fff3d6', 330);
  circle(c, 74, 70, 34, '#ffd166'); circle(c, 74, 70, 48, 'rgba(255,209,102,.35)');
  cloud(c, 300, 56, .9, 'rgba(255,255,255,.9)');
  cloud(c, 540, 84, .7, 'rgba(255,255,255,.85)');
  // buildings
  rect(c, 0, 130, 180, 240, '#f4a261');
  rect(c, 180, 96, 210, 274, '#e9c46a');
  rect(c, 390, 140, 250, 230, '#90be6d');
  tri(c, -10, 132, 190, 132, 90, 76, '#bc4749');
  tri(c, 170, 98, 400, 98, 285, 44, '#9d4edd');
  tri(c, 380, 142, 650, 142, 515, 84, '#386641');
  windowPane(c, 34, 168, 40, 48, false); windowPane(c, 104, 168, 40, 48, true);
  windowPane(c, 222, 140, 42, 52, true); windowPane(c, 306, 140, 42, 52, false);
  windowPane(c, 430, 182, 42, 50, false); windowPane(c, 540, 182, 42, 50, true);
  // diff 2 — cat naps on the middle roof
  if (v.has(2)) cat(c, 352, 78, .85, '#5a4a42');
  // clock tower face on the middle building (diff 4 — hands move)
  circle(c, 285, 238, 34, '#fff7e8'); ring(c, 285, 238, 34, INK, 5);
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    circle(c, 285 + Math.sin(a) * 27, 238 - Math.cos(a) * 27, 2.4, INK);
  }
  const hourA = (v.has(4) ? 4.6 : 9.1) * Math.PI / 6;
  const minA = (v.has(4) ? 5.4 : 0.2) * Math.PI / 6;
  line(c, 285, 238, 285 + Math.sin(hourA) * 17, 238 - Math.cos(hourA) * 17, INK, 6);
  line(c, 285, 238, 285 + Math.sin(minA) * 25, 238 - Math.cos(minA) * 25, '#c9184a', 4);
  circle(c, 285, 238, 4, INK);
  // ground
  rect(c, 0, 368, 640, 112, '#d9c7a7');
  for (let i = 0; i < 8; i++) ell(c, 46 + i * 84, 402 + (i % 2) * 34, 34, 10, 'rgba(160,130,90,.35)');
  // left stall — diff 0 awning colour, diff 1 apples vanish
  for (let i = 0; i < 6; i++) {
    c.fillStyle = i % 2 ? '#fff7e8' : (v.has(0) ? '#2ec4b6' : '#ff5964');
    c.beginPath();
    c.moveTo(28 + i * 34, 300); c.lineTo(62 + i * 34, 300);
    c.lineTo(56 + i * 34, 258); c.lineTo(42 + i * 34, 258);
    c.closePath(); c.fill();
  }
  rect(c, 36, 300, 8, 96, '#7a4a2b'); rect(c, 196, 300, 8, 96, '#7a4a2b');
  rect(c, 28, 356, 184, 16, '#9c6644');
  rect(c, 40, 318, 70, 40, '#c69c6d');
  if (!v.has(1)) {
    [[54, 330], [74, 326], [94, 330], [64, 314], [84, 312]].forEach(([x, y]) => {
      circle(c, x, y, 11, '#e63946'); line(c, x, y - 10, x + 3, y - 17, '#386641', 3);
    });
  }
  rect(c, 126, 318, 70, 40, '#c69c6d');
  [[140, 330], [160, 326], [180, 330], [150, 314], [170, 312]].forEach(([x, y]) => circle(c, x, y, 11, '#fb8500'));
  // right stall — diff 3 sign word, diff 5 balloon colour
  for (let i = 0; i < 6; i++) {
    c.fillStyle = i % 2 ? '#fff7e8' : '#4361ee';
    c.beginPath();
    c.moveTo(420 + i * 34, 308); c.lineTo(454 + i * 34, 308);
    c.lineTo(448 + i * 34, 266); c.lineTo(434 + i * 34, 266);
    c.closePath(); c.fill();
  }
  rect(c, 428, 308, 8, 88, '#7a4a2b'); rect(c, 588, 308, 8, 88, '#7a4a2b');
  rect(c, 420, 362, 184, 16, '#9c6644');
  rrect(c, 466, 316, 92, 40, 8, '#fff7e8');
  c.strokeStyle = INK; c.lineWidth = 3; c.strokeRect(466, 316, 92, 40);
  c.fillStyle = '#c9184a'; c.font = '900 26px Trebuchet MS, sans-serif';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(v.has(3) ? 'SALE' : 'OPEN', 512, 338);
  // bread loaves
  [[446, 348], [580, 348]].forEach(([x, y]) => {
    ell(c, x, y, 20, 12, '#e0a458');
    line(c, x - 9, y - 6, x - 4, y + 2, '#b57e3e', 3);
    line(c, x + 2, y - 7, x + 7, y + 1, '#b57e3e', 3);
  });
  // balloon tied to the stall post
  line(c, 592, 330, 606, 268, INK, 2);
  ell(c, 608, 238, 24, 30, v.has(5) ? '#9d4edd' : '#ffb703');
  ell(c, 600, 226, 7, 11, 'rgba(255,255,255,.55)');
  tri(c, 602, 268, 614, 268, 608, 278, v.has(5) ? '#9d4edd' : '#ffb703');
  // pigeons + crates
  [[300, 428], [348, 444]].forEach(([x, y]) => {
    ell(c, x, y, 17, 11, '#8d99ae'); circle(c, x + 15, y - 8, 8, '#6c7a89');
    tri(c, x + 22, y - 8, x + 30, y - 5, x + 22, y - 3, '#ffb703');
    circle(c, x + 17, y - 10, 2, INK);
  });
  rect(c, 236, 398, 44, 36, '#c69c6d'); rect(c, 236, 398, 44, 8, '#a87f52');
}

/* ---------------- Scene 3: Forest Camp ---------------- */
function drawCamp(c, v) {
  sky(c, '#1d3557', '#457b9d', 340);
  // stars
  const stars = [[40,50],[120,90],[210,40],[300,80],[390,36],[470,70],[560,44],[90,150],[520,140],[330,130],[610,110],[180,120]];
  stars.forEach(([x, y], i) => circle(c, x, y, i % 3 ? 2 : 3, 'rgba(255,255,255,.9)'));
  // diff 4 — crescent becomes a full moon
  circle(c, 548, 86, 34, '#f1fa8c');
  if (!v.has(4)) circle(c, 530, 74, 30, '#274b73');
  else { circle(c, 536, 76, 7, '#e3d97a'); circle(c, 558, 98, 5, '#e3d97a'); }
  // hills + pines
  ell(c, 90, 360, 280, 90, '#1b4332'); ell(c, 560, 366, 300, 96, '#1b4332');
  rect(c, 0, 356, 640, 124, '#2d6a4f');
  pine(c, 52, 372, 1.15, '#14532d'); pine(c, 128, 356, .9, '#166534');
  pine(c, 596, 376, 1.2, '#14532d'); pine(c, 516, 352, .85, '#166534');
  pine(c, 452, 368, .65, '#15803d');
  // owl on a branch (diff 5 — eyes open)
  line(c, 120, 252, 212, 238, '#7a4a2b', 9);
  ell(c, 168, 216, 24, 30, '#9c6644');
  ell(c, 168, 226, 15, 19, '#e6ccb2');
  tri(c, 148, 194, 156, 178, 162, 194, '#9c6644');
  tri(c, 174, 194, 182, 178, 188, 194, '#9c6644');
  if (v.has(5)) {
    circle(c, 159, 208, 8, '#fff'); circle(c, 177, 208, 8, '#fff');
    circle(c, 159, 208, 4, INK); circle(c, 177, 208, 4, INK);
  } else {
    c.beginPath(); c.arc(159, 206, 7, Math.PI * .1, Math.PI * .9);
    c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
    c.beginPath(); c.arc(177, 206, 7, Math.PI * .1, Math.PI * .9); c.stroke();
  }
  tri(c, 163, 216, 173, 216, 168, 223, '#fb8500');
  // tent — diff 0 colour
  tri(c, 196, 430, 356, 430, 276, 292, v.has(0) ? '#4361ee' : '#fb8500');
  tri(c, 276, 292, 356, 430, 276, 430, 'rgba(0,0,0,.16)');
  tri(c, 240, 430, 312, 430, 276, 348, '#3a2e39');
  tri(c, 276, 348, 312, 430, 276, 430, '#57455a');
  line(c, 276, 292, 276, 262, '#e9ecef', 4);
  tri(c, 276, 262, 306, 270, 276, 280, '#ff5964');
  // campfire — diff 1 flames grow, diff 2 marshmallow appears
  const fh = v.has(1) ? 74 : 44;
  ell(c, 452, 446, 74, 16, 'rgba(255,183,3,.28)');
  line(c, 416, 442, 488, 430, '#7a4a2b', 11);
  line(c, 488, 442, 416, 430, '#9c6644', 11);
  tri(c, 424, 438, 480, 438, 452, 438 - fh, '#fb8500');
  tri(c, 436, 438, 468, 438, 452, 438 - fh * .68, '#ffb703');
  tri(c, 445, 438, 460, 438, 452, 438 - fh * .4, '#fff3b0');
  [[404, 452], [452, 458], [500, 452]].forEach(([x, y]) => ell(c, x, y, 17, 10, '#868e96'));
  line(c, 520, 402, 470, 404 - fh * .45, '#c69c6d', 4);
  if (v.has(2)) rrect(c, 452, 388 - fh * .45, 22, 17, 7, '#fff');
  // log seat + backpack (diff 3 colour)
  rrect(c, 522, 428, 92, 26, 13, '#9c6644');
  circle(c, 530, 441, 11, '#e6ccb2'); ring(c, 530, 441, 6, '#c69c6d', 3);
  rrect(c, 132, 396, 46, 56, 14, v.has(3) ? '#9d4edd' : '#e63946');
  rrect(c, 142, 422, 26, 24, 8, 'rgba(255,255,255,.35)');
  c.beginPath(); c.arc(155, 398, 13, Math.PI, 0); c.strokeStyle = INK; c.lineWidth = 5; c.stroke();
  // mushrooms + fireflies
  [[86, 452], [112, 464]].forEach(([x, y]) => {
    rect(c, x - 5, y - 12, 10, 14, '#fff7e8');
    c.beginPath(); c.arc(x, y - 12, 16, Math.PI, 0); c.fillStyle = '#e63946'; c.fill();
    circle(c, x - 6, y - 19, 3, '#fff'); circle(c, x + 6, y - 22, 2.5, '#fff');
  });
  [[240, 200], [380, 170], [420, 250], [90, 300], [560, 290]].forEach(([x, y]) => {
    circle(c, x, y, 9, 'rgba(241,250,140,.3)'); circle(c, x, y, 3.5, '#f1fa8c');
  });
}

/* ---------------- Scene 4: Beach Picnic ---------------- */
function drawBeach(c, v) {
  sky(c, '#6fd3ff', '#d8f6ff', 268);
  circle(c, 84, 78, 36, '#ffd166'); circle(c, 84, 78, 52, 'rgba(255,209,102,.35)');
  cloud(c, 330, 62, .95, 'rgba(255,255,255,.95)');
  cloud(c, 548, 110, .7, 'rgba(255,255,255,.9)');
  bird(c, 210, 92, .9, INK); bird(c, 262, 122, .7, INK);
  rect(c, 0, 258, 640, 96, '#1d9db8');
  rect(c, 0, 258, 640, 9, '#7fe0d4');
  waves(c, 288, 'rgba(255,255,255,.55)');
  // distant sailboat — diff 6 sail turns purple
  tri(c, 540, 196, 540, 252, 584, 252, v.has(6) ? '#9d4edd' : '#ffffff');
  tri(c, 532, 208, 532, 252, 502, 252, '#ffe3b3');
  line(c, 536, 190, 536, 256, '#7a4a2b', 4);
  c.beginPath(); c.moveTo(498, 256); c.lineTo(590, 256); c.lineTo(574, 272); c.lineTo(514, 272);
  c.closePath(); c.fillStyle = '#e63946'; c.fill();
  // sand
  c.beginPath(); c.moveTo(0, 348);
  c.quadraticCurveTo(320, 322, 640, 352); c.lineTo(640, 480); c.lineTo(0, 480);
  c.closePath(); c.fillStyle = '#ffe3a3'; c.fill();
  [[70, 430], [200, 458], [560, 452], [430, 466]].forEach(([x, y]) => ell(c, x, y, 26, 6, 'rgba(220,180,100,.5)'));
  // umbrella — diff 0 stripe colour
  line(c, 168, 262, 196, 420, '#e9ecef', 7);
  for (let i = 0; i < 6; i++) {
    const a1 = Math.PI + i * Math.PI / 6, a2 = Math.PI + (i + 1) * Math.PI / 6;
    c.beginPath(); c.moveTo(168, 262);
    c.arc(168, 262, 118, a1, a2); c.closePath();
    c.fillStyle = i % 2 ? '#fff7e8' : (v.has(0) ? '#2ec4b6' : '#ff5964');
    c.fill();
  }
  circle(c, 168, 258, 8, '#ffb703');
  // towel + beach ball (diff 4 colour) + sunglasses
  c.save(); c.translate(150, 438); c.rotate(-.06);
  rrect(c, -86, -24, 172, 48, 10, '#4361ee');
  rect(c, -86, -8, 172, 9, '#fff'); rect(c, -86, 8, 172, 9, '#ff8fa3');
  c.restore();
  circle(c, 268, 430, 27, v.has(4) ? '#ffb703' : '#ff5964');
  c.beginPath(); c.arc(268, 430, 27, -.6, 1.1); c.lineTo(268, 430); c.closePath();
  c.fillStyle = '#fff7e8'; c.fill();
  c.beginPath(); c.arc(268, 430, 27, 2.2, 3.6); c.lineTo(268, 430); c.closePath();
  c.fillStyle = '#2ec4b6'; c.fill();
  // picnic basket + ice cream (diff 3 extra scoop)
  rrect(c, 322, 404, 66, 44, 8, '#c69c6d');
  rect(c, 322, 404, 66, 12, '#a87f52');
  c.beginPath(); c.arc(355, 406, 26, Math.PI, 0); c.strokeStyle = '#a87f52'; c.lineWidth = 6; c.stroke();
  tri(c, 414, 448, 438, 448, 426, 402, '#e0a458');
  line(c, 418, 432, 434, 420, '#b57e3e', 3); line(c, 434, 434, 420, 418, '#b57e3e', 3);
  circle(c, 426, 396, 17, '#ff8fa3');
  if (v.has(3)) circle(c, 426, 372, 14, '#8ac926');
  circle(c, 426, v.has(3) ? 356 : 378, 6, '#c9184a');
  // sandcastle — diff 2 flag colour
  rect(c, 486, 398, 92, 56, '#f2c879');
  rect(c, 474, 372, 34, 82, '#f2c879'); rect(c, 556, 372, 34, 82, '#f2c879');
  rect(c, 516, 356, 34, 98, '#f7d08a');
  [474, 516, 556].forEach(x => { rect(c, x, 360, 10, 14, '#f2c879'); rect(c, x + 24, 360, 10, 14, '#f2c879'); });
  rrect(c, 522, 416, 22, 38, 11, '#b57e3e');
  line(c, 533, 356, 533, 320, '#7a4a2b', 4);
  tri(c, 533, 320, 565, 329, 533, 338, v.has(2) ? '#4361ee' : '#ff5964');
  // crab — diff 1 appears; starfish always there
  if (v.has(1)) {
    ell(c, 96, 386, 26, 17, '#e63946');
    circle(c, 86, 368, 6, '#fff'); circle(c, 106, 368, 6, '#fff');
    circle(c, 86, 368, 3, INK); circle(c, 106, 368, 3, INK);
    circle(c, 62, 372, 13, '#e63946'); circle(c, 130, 372, 13, '#e63946');
    tri(c, 62, 372, 48, 358, 76, 360, '#ffe3a3');
    tri(c, 130, 372, 144, 358, 116, 360, '#ffe3a3');
    [-1, 1].forEach(s => { for (let i = 0; i < 3; i++) line(c, 96 + s * 22, 392 + i * 5, 96 + s * 42, 402 + i * 6, '#c9184a', 5); });
  }
  c.save(); c.translate(612, 438); c.rotate(.4);
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 11 : 26;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    i ? c.lineTo(x, y) : c.moveTo(x, y);
  }
  c.closePath(); c.fillStyle = '#fb8500'; c.fill();
  circle(c, 0, 0, 4, '#ffe3a3'); c.restore();
  // bucket + spade
  tri(c, 40, 452, 84, 452, 76, 412, '#2ec4b6'); tri(c, 40, 452, 84, 452, 80, 428, 'rgba(0,0,0,.12)');
  line(c, 92, 458, 112, 424, '#ffb703', 7);
  ell(c, 116, 416, 11, 15, '#ffb703');
}

/* ---------------- Scene 5: Night Train ---------------- */
function drawTrain(c, v) {
  sky(c, '#14213d', '#3a4a7a', 360);
  const stars = [[50,46],[140,84],[230,38],[330,70],[430,42],[600,60],[90,140],[380,120],[560,130]];
  stars.forEach(([x, y]) => circle(c, x, y, 2.4, 'rgba(255,255,255,.9)'));
  circle(c, 84, 84, 30, '#f1fa8c'); circle(c, 70, 74, 26, '#1b2a4d');
  ell(c, 640, 372, 340, 84, '#1b4332'); ell(c, 0, 380, 300, 80, '#1b4332');
  pine(c, 40, 372, .95, '#0f3524'); pine(c, 604, 366, 1.05, '#0f3524');
  // station sign — diff 3 word changes
  rect(c, 496, 196, 9, 118, '#7a4a2b');
  rrect(c, 428, 150, 146, 48, 10, '#fff7e8');
  c.strokeStyle = INK; c.lineWidth = 3; c.strokeRect(428, 150, 146, 48);
  c.fillStyle = '#14213d'; c.font = '900 25px Trebuchet MS, sans-serif';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(v.has(3) ? 'MOON ST.' : 'PINE ST.', 501, 175);
  // platform + track
  rect(c, 0, 404, 640, 76, '#4a4e69');
  rect(c, 0, 404, 640, 10, '#fca311');
  rect(c, 0, 448, 640, 32, '#2b2d42');
  for (let i = 0; i < 12; i++) rect(c, 12 + i * 54, 452, 34, 8, '#7a4a2b');
  line(c, 0, 450, 640, 450, '#ced4da', 4); line(c, 0, 466, 640, 466, '#ced4da', 4);
  // steam — diff 5 extra puff
  cloud(c, 128, 196, .8, 'rgba(255,255,255,.85)');
  cloud(c, 196, 162, .62, 'rgba(255,255,255,.7)');
  if (v.has(5)) cloud(c, 272, 132, .5, 'rgba(255,255,255,.6)');
  // locomotive
  rrect(c, 56, 300, 150, 74, 14, '#c9184a');
  rect(c, 56, 300, 150, 16, '#a4133c');
  rrect(c, 196, 262, 92, 112, 12, '#e63946');
  tri(c, 188, 262, 296, 262, 242, 228, '#14213d');
  windowPane(c, 216, 282, 44, 42, true);
  rect(c, 92, 252, 34, 52, '#343a40'); rect(c, 84, 240, 50, 16, '#212529');
  circle(c, 160, 292, 17, '#ffd166'); ring(c, 160, 292, 17, '#a4133c', 5);
  circle(c, 66, 338, 15, '#ffe66d'); circle(c, 66, 338, 26, 'rgba(255,230,109,.3)');
  tri(c, 56, 374, 20, 404, 84, 404, '#343a40');
  // carriage — diff 0 one window goes dark, diff 1 stripe colour
  rrect(c, 300, 272, 264, 102, 14, '#4361ee');
  rect(c, 300, 272, 264, 18, '#3a0ca3');
  rect(c, 300, 348, 264, 14, v.has(1) ? '#2ec4b6' : '#ffb703');
  for (let i = 0; i < 4; i++) windowPane(c, 322 + i * 62, 302, 42, 38, !(v.has(0) && i === 2));
  // wheels
  [[104, 392, 26], [176, 392, 26], [248, 396, 22], [348, 396, 22], [516, 396, 22]].forEach(([x, y, r]) => {
    circle(c, x, y, r, '#212529'); ring(c, x, y, r * .55, '#ced4da', 5);
    circle(c, x, y, 5, '#fca311');
  });
  line(c, 104, 392, 176, 392, '#ced4da', 6);
  // lamp — diff 6 lamp goes out
  rect(c, 586, 268, 8, 140, '#212529');
  circle(c, 590, 254, v.has(6) ? 15 : 30, v.has(6) ? 'rgba(120,130,150,.25)' : 'rgba(255,209,102,.35)');
  circle(c, 590, 254, 15, v.has(6) ? '#5a6472' : '#ffd166');
  tri(c, 568, 246, 612, 246, 590, 224, '#212529');
  // suitcase + cat on the platform — diff 2 suitcase colour, diff 4 cat appears
  rrect(c, 352, 404 - 44, 62, 44, 9, v.has(2) ? '#2ec4b6' : '#fb8500');
  rect(c, 376, 360, 14, 44, 'rgba(0,0,0,.22)');
  c.beginPath(); c.arc(383, 360, 15, Math.PI, 0); c.strokeStyle = INK; c.lineWidth = 5; c.stroke();
  if (v.has(4)) cat(c, 150, 420, .9, '#f4a261');
  // bench
  rect(c, 448, 392, 96, 10, '#9c6644'); rect(c, 448, 368, 96, 9, '#9c6644');
  rect(c, 456, 402, 9, 26, '#343a40'); rect(c, 528, 402, 9, 26, '#343a40');
}

/* ---------------- Scene 6: Snowy Village ---------------- */
function drawSnow(c, v) {
  sky(c, '#8ecae6', '#eaf6ff', 330);
  circle(c, 566, 72, 32, '#fff3b0'); circle(c, 566, 72, 47, 'rgba(255,243,176,.4)');
  cloud(c, 150, 64, .95, 'rgba(255,255,255,.95)');
  cloud(c, 380, 96, .7, 'rgba(255,255,255,.9)');
  // mountains
  tri(c, -40, 330, 190, 330, 75, 130, '#90a8c8');
  tri(c, 40, 196, 110, 196, 75, 130, '#ffffff');
  tri(c, 430, 330, 690, 330, 560, 150, '#7d9bbd');
  tri(c, 524, 204, 596, 204, 560, 150, '#ffffff');
  rect(c, 0, 326, 640, 154, '#ffffff');
  ell(c, 120, 356, 220, 34, '#eaf6ff'); ell(c, 540, 366, 240, 36, '#eaf6ff');
  // big house — diff 3 window lights, diff 5 chimney smoke
  rect(c, 210, 236, 190, 130, '#e07a5f');
  tri(c, 192, 240, 418, 240, 305, 152, '#8d3b2f');
  tri(c, 192, 240, 418, 240, 305, 152, 'rgba(255,255,255,.0)');
  c.beginPath(); c.moveTo(192, 240); c.lineTo(305, 152); c.lineTo(418, 240);
  c.lineTo(398, 240); c.lineTo(305, 170); c.lineTo(212, 240); c.closePath();
  c.fillStyle = '#ffffff'; c.fill();
  rect(c, 356, 168, 30, 52, '#9c6644');
  if (v.has(5)) { cloud(c, 386, 140, .55, 'rgba(255,255,255,.95)'); cloud(c, 424, 112, .42, 'rgba(255,255,255,.85)'); }
  windowPane(c, 232, 268, 40, 44, v.has(3));
  windowPane(c, 338, 268, 40, 44, v.has(3));
  rrect(c, 288, 300, 36, 66, 16, '#5a3a2e');
  circle(c, 316, 334, 4, '#ffd166');
  ring(c, 306, 288, 13, '#2d6a4f', 7); circle(c, 306, 276, 4, '#e63946'); circle(c, 317, 294, 4, '#e63946');
  // small house
  rect(c, 452, 282, 120, 88, '#f2cc8f');
  tri(c, 440, 284, 584, 284, 512, 222, '#bc4749');
  c.beginPath(); c.moveTo(440, 284); c.lineTo(512, 222); c.lineTo(584, 284);
  c.lineTo(566, 284); c.lineTo(512, 238); c.lineTo(458, 284); c.closePath();
  c.fillStyle = '#fff'; c.fill();
  windowPane(c, 472, 306, 32, 36, true);
  rrect(c, 526, 316, 30, 54, 14, '#386641');
  // pine with star — diff 4 star appears
  pine(c, 110, 430, 1.5, '#1b6a4a');
  [[92, 356], [126, 382], [104, 404], [132, 330]].forEach(([x, y], i) =>
    circle(c, x, y, 7, ['#e63946', '#ffb703', '#4361ee', '#ff8fa3'][i]));
  if (v.has(4)) {
    c.save(); c.translate(110, 268); c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 9 : 21;
      const x = Math.cos(a) * r, y = Math.sin(a) * r;
      i ? c.lineTo(x, y) : c.moveTo(x, y);
    }
    c.closePath(); c.fillStyle = '#ffb703'; c.fill();
    c.strokeStyle = '#fb8500'; c.lineWidth = 2; c.stroke(); c.restore();
  }
  pine(c, 612, 442, 1.1, '#1b6a4a');
  // snowman — diff 0 scarf colour, diff 1 nose direction
  circle(c, 168, 436, 34, '#fff'); ring(c, 168, 436, 34, '#cfe3f5', 3);
  circle(c, 168, 384, 25, '#fff'); ring(c, 168, 384, 25, '#cfe3f5', 3);
  circle(c, 159, 378, 3.4, INK); circle(c, 177, 378, 3.4, INK);
  if (v.has(1)) tri(c, 168, 384, 132, 390, 168, 392, '#fb8500');
  else tri(c, 168, 384, 204, 390, 168, 392, '#fb8500');
  circle(c, 168, 424, 4, INK); circle(c, 168, 442, 4, INK);
  rrect(c, 140, 398, 56, 14, 7, v.has(0) ? '#9d4edd' : '#e63946');
  rrect(c, 182, 408, 15, 34, 6, v.has(0) ? '#9d4edd' : '#e63946');
  line(c, 140, 420, 104, 398, '#7a4a2b', 6);
  line(c, 196, 420, 232, 402, '#7a4a2b', 6);
  // sled — diff 2 colour; robin — diff 6 appears
  c.beginPath(); c.moveTo(430, 452); c.lineTo(540, 452); c.quadraticCurveTo(566, 452, 562, 428);
  c.strokeStyle = v.has(2) ? '#2ec4b6' : '#e63946'; c.lineWidth = 8; c.lineCap = 'round'; c.stroke();
  rect(c, 438, 428, 104, 10, v.has(2) ? '#2ec4b6' : '#e63946');
  rect(c, 452, 438, 8, 14, '#9c6644'); rect(c, 516, 438, 8, 14, '#9c6644');
  if (v.has(6)) {
    ell(c, 330, 428, 19, 15, '#8d6e63');
    ell(c, 338, 432, 12, 11, '#e63946');
    circle(c, 346, 416, 11, '#8d6e63'); circle(c, 349, 414, 2.6, INK);
    tri(c, 356, 416, 368, 420, 356, 423, '#ffb703');
    line(c, 330, 443, 330, 454, INK, 3); line(c, 340, 443, 340, 454, INK, 3);
  }
  // falling snow
  const flakes = [[60,120],[180,90],[260,140],[420,80],[500,150],[590,190],[90,220],[350,60],[470,240],[30,300]];
  flakes.forEach(([x, y]) => circle(c, x, y, 4, 'rgba(255,255,255,.95)'));
}

const LEVELS = [
  {
    title: 'Harbor Dawn', emoji: '⛵', time: 120, draw: drawHarbor,
    blurb: 'Fishing boats, a lighthouse, and one very smug seagull.',
    diffs: [
      { x: 522, y: 92, r: 52, label: 'the sun shrank' },
      { x: 272, y: 268, r: 58, label: 'sail turned teal' },
      { x: 408, y: 104, r: 40, label: 'extra red gull' },
      { x: 92, y: 140, r: 42, label: 'lighthouse lamp went dark' },
      { x: 420, y: 382, r: 44, label: 'a buoy appeared' },
      { x: 330, y: 428, r: 46, label: 'a fish leapt' },
    ],
  },
  {
    title: 'Market Morning', emoji: '🧺', time: 130, draw: drawMarket,
    blurb: 'Stalls, pigeons, and a clock that cannot make up its mind.',
    diffs: [
      { x: 116, y: 280, r: 62, label: 'awning changed colour' },
      { x: 75, y: 326, r: 44, label: 'the apples vanished' },
      { x: 352, y: 72, r: 46, label: 'a cat napped on the roof' },
      { x: 512, y: 336, r: 52, label: 'the sign says SALE' },
      { x: 285, y: 238, r: 44, label: 'the clock jumped' },
      { x: 608, y: 238, r: 44, label: 'balloon turned purple' },
    ],
  },
  {
    title: 'Forest Camp', emoji: '🏕️', time: 140, draw: drawCamp,
    blurb: 'One tent, one owl, and a campfire with ambitions.',
    diffs: [
      { x: 276, y: 368, r: 66, label: 'tent turned blue' },
      { x: 452, y: 402, r: 52, label: 'the fire flared up' },
      { x: 463, y: 384, r: 40, label: 'a marshmallow appeared' },
      { x: 155, y: 424, r: 44, label: 'backpack turned purple' },
      { x: 548, y: 86, r: 48, label: 'the moon filled in' },
      { x: 168, y: 210, r: 44, label: 'the owl woke up' },
    ],
  },
  {
    title: 'Beach Picnic', emoji: '🏖️', time: 150, draw: drawBeach,
    blurb: 'Sandcastles, scoops, and a crab with main-character energy.',
    diffs: [
      { x: 168, y: 212, r: 66, label: 'umbrella stripes changed' },
      { x: 96, y: 382, r: 48, label: 'a crab showed up' },
      { x: 548, y: 330, r: 42, label: 'castle flag turned blue' },
      { x: 426, y: 382, r: 44, label: 'extra ice-cream scoop' },
      { x: 268, y: 430, r: 42, label: 'beach ball changed colour' },
      { x: 612, y: 438, r: 40, label: 'the starfish moved in' },
      { x: 560, y: 226, r: 46, label: 'distant sail turned purple' },
    ],
  },
  {
    title: 'Night Train', emoji: '🚂', time: 160, draw: drawTrain,
    blurb: 'The last train to Pine Street. Or is it Moon Street now?',
    diffs: [
      { x: 467, y: 321, r: 44, label: 'a window went dark' },
      { x: 430, y: 355, r: 52, label: 'carriage stripe changed' },
      { x: 383, y: 382, r: 46, label: 'suitcase turned teal' },
      { x: 501, y: 174, r: 58, label: 'the station was renamed' },
      { x: 150, y: 416, r: 46, label: 'a cat waited on the platform' },
      { x: 272, y: 132, r: 46, label: 'an extra steam puff' },
      { x: 590, y: 254, r: 44, label: 'the platform lamp went out' },
    ],
  },
  {
    title: 'Snowy Village', emoji: '☃️', time: 170, draw: drawSnow,
    blurb: 'A snowman, a sled, and a robin who was not there before.',
    diffs: [
      { x: 168, y: 410, r: 46, label: 'scarf turned purple' },
      { x: 184, y: 388, r: 42, label: 'carrot nose flipped' },
      { x: 492, y: 442, r: 56, label: 'sled changed colour' },
      { x: 305, y: 290, r: 66, label: 'the house lights came on' },
      { x: 110, y: 268, r: 44, label: 'a star topped the pine' },
      { x: 398, y: 128, r: 50, label: 'chimney started smoking' },
      { x: 336, y: 428, r: 42, label: 'a robin landed' },
    ],
  },
];

// Beach level: the starfish is drawn in both panels, so swap its target for
// a real change — handled by making diff 5 toggle the bucket colour instead.
// (Kept as a post-pass so the drawing code above stays readable.)
const _drawBeach = drawBeach;
LEVELS[3].draw = function (c, v) {
  _drawBeach(c, v);
  if (v.has(5)) { // bucket turns purple, spade stays put
    tri(c, 40, 452, 84, 452, 76, 412, '#9d4edd');
    tri(c, 40, 452, 84, 452, 80, 428, 'rgba(0,0,0,.12)');
  }
};
LEVELS[3].diffs[5] = { x: 62, y: 434, r: 42, label: 'bucket turned purple' };
