// meander.js — a river bends, the bends grow and migrate downstream,
// and when two loops touch the river cuts through and leaves an oxbow lake.
// Migration after Howard & Knutson (1984): local curvature plus a
// lagged, upstream-weighted sum of curvature, with a little noise
// so new bends keep being born.
const ctx = canvas.ctx;
const W = 6, DS = 4, LAG = 30, E = 5;
const OMEGA = -1.0, GAMMA = 2.5, PIN = 4;
let pts = [];
for (let x = -20; x <= 640; x += DS) {
  pts.push([x, 200 + 6 * Math.sin(x / 33) + 3 * Math.sin(x / 17 + 1)]);
}
let oxbows = [], traces = [], iter = 0, cutoffs = 0;
let phase = Math.random() * 100;

function resample(p) {
  const out = [p[0].slice()];
  let carry = 0;
  for (let i = 1; i < p.length; i++) {
    const [x0, y0] = p[i - 1], [x1, y1] = p[i];
    const seg = Math.hypot(x1 - x0, y1 - y0);
    if (seg === 0) continue;
    let d = DS - carry;
    while (d <= seg) {
      const t = d / seg;
      out.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]);
      d += DS;
    }
    carry = seg - (d - DS);
  }
  const last = p[p.length - 1], o = out[out.length - 1];
  if (Math.hypot(o[0] - last[0], o[1] - last[1]) > DS * 0.3) out.push(last.slice());
  else out[out.length - 1] = last.slice();
  return out;
}

function step() {
  const n = pts.length;
  const th = new Array(n), C = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) th[i] = Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0]);
  th[n - 1] = th[n - 2];
  for (let i = 1; i < n - 1; i++) {
    let d = th[i] - th[i - 1];
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    C[i] = (d / DS) * W;
  }
  const Cs = C.slice();
  for (let i = 2; i < n - 2; i++) Cs[i] = (C[i - 2] + 2 * C[i - 1] + 3 * C[i] + 2 * C[i + 1] + C[i + 2]) / 9;
  const decay = Math.exp(-DS / LAG);
  let S = 0, G = 0;
  const np = pts.map(p => p.slice());
  phase += 0.013;
  for (let i = 1; i < n - 1; i++) {
    S = S * decay + Cs[i];
    G = G * decay + 1;
    if (i < PIN || i > n - 1 - PIN) continue;
    let R = OMEGA * Cs[i] + GAMMA * S / G;
    if (R > 0.4) R = 0.4; if (R < -0.4) R = -0.4;
    const tx = Math.cos(th[i]), ty = Math.sin(th[i]);
    const nz = 0.012 * (Math.sin(i * 0.19 + phase) + Math.sin(i * 0.073 - phase * 1.7));
    const m = E * R + nz;
    let dx = m * ty, dy = -m * tx;
    dx += 0.015 * ((pts[i - 1][0] + pts[i + 1][0]) / 2 - pts[i][0]);
    dy += 0.015 * ((pts[i - 1][1] + pts[i + 1][1]) / 2 - pts[i][1]);
    // valley walls: a soft push back toward the middle beyond 110 px
    const off = pts[i][1] - 200, ex = Math.abs(off) - 110;
    if (ex > 0) dy -= Math.sign(off) * 0.02 * ex;
    np[i][0] += dx;
    np[i][1] += dy;
    if (np[i][1] < 20) np[i][1] = 20;
    if (np[i][1] > 366) np[i][1] = 366;
  }
  pts = resample(np);
  iter++;
}

function checkCutoff() {
  const n = pts.length, lim = (W * 1.6) ** 2;
  for (let i = PIN; i < n - PIN; i++) {
    for (let j = i + 14; j < n - PIN; j++) {
      const dx = pts[j][0] - pts[i][0], dy = pts[j][1] - pts[i][1];
      if (dx * dx + dy * dy < lim) {
        oxbows.push({ p: pts.slice(i, j + 1), born: iter });
        pts = resample(pts.slice(0, i + 1).concat(pts.slice(j)));
        cutoffs++;
        return true;
      }
    }
  }
  return false;
}

function line(p) {
  ctx.beginPath();
  ctx.moveTo(p[0][0], p[0][1]);
  for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0], p[i][1]);
}

function draw() {
  ctx.fillStyle = '#6f7d4a';
  ctx.fillRect(0, 0, 600, 400);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let k = 0; k < traces.length; k++) {
    ctx.globalAlpha = 0.04 + 0.14 * k / traces.length;
    ctx.strokeStyle = '#c8b98a';
    ctx.lineWidth = W + 2;
    line(traces[k]); ctx.stroke();
  }
  for (const o of oxbows) {
    const age = Math.min(1, (iter - o.born) / 1500);
    const r = Math.round(60 + 50 * age), g = Math.round(120 + 15 * age), b = Math.round(170 - 90 * age);
    ctx.globalAlpha = 1 - age * 0.4;
    ctx.strokeStyle = '#cdbf8f'; ctx.lineWidth = W + 3;
    line(o.p); ctx.stroke();
    const q = o.p.slice(2, o.p.length - 2);
    if (q.length > 2) {
      ctx.strokeStyle = `rgb(${r},${g},${b})`;
      ctx.lineWidth = Math.max(1.5, W * (1 - age * 0.7));
      line(q); ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = '#e2d3a0'; ctx.lineWidth = W + 5; line(pts); ctx.stroke();
  ctx.strokeStyle = '#3d7fb0'; ctx.lineWidth = W; line(pts); ctx.stroke();
  ctx.strokeStyle = '#7fb4d6'; ctx.lineWidth = 1.5; line(pts); ctx.stroke();
  ctx.fillStyle = 'rgba(20,25,10,0.6)';
  ctx.fillRect(0, 378, 600, 22);
  ctx.fillStyle = '#efe8d0';
  ctx.font = '13px monospace';
  let len = 0;
  for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  ctx.fillText(`year ${Math.floor(iter / 4)}   sinuosity ${(len / 660).toFixed(2)}   oxbows ${cutoffs}`, 10, 394);
}

function advance(ms) {
  const t = Date.now();
  while (Date.now() - t < ms) {
    step();
    if (iter % 2 === 0) checkCutoff();
    if (iter % 60 === 0) { traces.push(pts.map(p => p.slice())); if (traces.length > 30) traces.shift(); }
    if (pts.length > 1000) break;
  }
}
advance(300);
let frames = 0;
function tick() {
  advance(18);
  draw();
  frames++;
  if (frames < 400) setTimeout(tick, 5);
  else console.log(`After ${Math.floor(iter / 4)} years the river had cut off ${cutoffs} loops.`);
}
draw();
setTimeout(tick, 5);
