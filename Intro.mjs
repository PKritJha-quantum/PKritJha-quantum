import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
import { chromium } from "playwright";

const CONFIG = {
  width: 1000,
  height: 240,
  scale: 2, // 2000x480 supersampled capture
  fps: 24,
  durationSec: 6.0,
  name: process.env.BANNER_NAME || "SOVEREIGN", // keep under 14 chars
  subtitle: process.env.BANNER_SUBTITLE || "Dissecting messy systems until invariants hold.",
  telemetry: process.env.BANNER_TELEMETRY || "01 // HYPOTHESIS · 02 // BUILD · 03 // LOCK",
  outWebp: path.resolve("assets/banner.webp"),
  outGif: process.env.EXPORT_GIF === "1" ? path.resolve("assets/banner.gif") : null,
};

function buildHtml(cfg) {
  return `<!doctype html>
<html>
<head><meta charset="utf-8"><style>
  html, body { margin: 0; padding: 0; background: transparent; overflow: hidden; }
  canvas { display: block; width: ${cfg.width}px; height: ${cfg.height}px; }
</style></head>
<body>
<canvas id="main" width="${cfg.width * cfg.scale}" height="${cfg.height * cfg.scale}"></canvas>
<script>
const CFG = ${JSON.stringify(cfg)};
const main = document.getElementById("main");
const ctx = main.getContext("2d");

const bg = document.createElement("canvas");
bg.width = main.width;
bg.height = main.height;
const bctx = bg.getContext("2d");

const glass = document.createElement("canvas");
glass.width = main.width;
glass.height = main.height;
const gctx = glass.getContext("2d");

const TAU = Math.PI * 2;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smoothstep = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

// Deterministic PRNG for zero-drift loops
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rng = mulberry32(20261224);
const nodes = Array.from({ length: 28 }, (_, i) => ({
  x: 42 + rng() * 680,
  y: 34 + rng() * 172,
  phase: rng() * TAU,
  r: 1.5 + rng() * 1.8,
  id: i,
}));

const edges = [];
for (let i = 0; i < nodes.length; i++) {
  for (let j = i + 1; j < nodes.length; j++) {
    const d = Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y);
    if (d < 125 && edges.length < 52) edges.push([i, j]);
  }
}

const embers = Array.from({ length: 22 }, () => ({
  x: 24 + rng() * 952,
  baseY: rng() * 240,
  size: 1.5 + rng() * 2.5,
  speed: 1 + Math.floor(rng() * 2), // integer cycles per 6s loop
  color: rng() < 0.35 ? "#DC2626" : rng() < 0.7 ? "#F59E0B" : "#10B981",
}));

const glyphs = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/#*";
const targetName = CFG.name.slice(0, 14);

function roundRectPath(c, x, y, w, h, r) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
}

function drawLion(c, t) {
  const ignition = smoothstep(2.6, 3.6, t) * (1 - smoothstep(4.7, 5.8, t) * 0.65);
  c.save();
  c.beginPath();
  c.roundRect(755, 18, 220, 204, 16);
  c.clip();

  // Radial crest glow
  const glow = c.createRadialGradient(865, 112, 8, 865, 112, 105);
  glow.addColorStop(0, \`rgba(46, 229, 157, \${0.18 + ignition * 0.25})\`);
  glow.addColorStop(0.55, \`rgba(220, 38, 38, \${0.08 + ignition * 0.12})\`);
  glow.addColorStop(1, "rgba(5, 8, 7, 0)");
  c.fillStyle = glow;
  c.fillRect(755, 18, 220, 204);

  c.translate(785, 40);
  c.scale(0.40, 0.40);

  const poly = (pts, fill) => {
    c.beginPath();
    pts.forEach(([x, y], idx) => (idx ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    c.fillStyle = fill;
    c.fill();
  };

  // Back crimson mane
  poly([[200,32],[164,84],[236,84]], "#991B1B");
  poly([[122,52],[104,114],[164,84]], "#7F1D1D");
  poly([[278,52],[296,114],[236,84]], "#7F1D1D");
  poly([[56,126],[104,114],[84,186],[42,164]], "#991B1B");
  poly([[344,126],[296,114],[316,186],[358,164]], "#7F1D1D");
  poly([[48,204],[84,186],[96,264],[58,252]], "#7F1D1D");
  poly([[352,204],[316,186],[304,264],[342,252]], "#651616");
  poly([[96,264],[138,294],[148,348],[106,326]], "#991B1B");
  poly([[304,264],[262,294],[252,348],[294,326]], "#7F1D1D");
  poly([[200,372],[162,324],[238,324]], "#991B1B");

  // Gold crown mane
  poly([[200,48],[174,94],[226,94]], "#FBBF24");
  poly([[200,48],[200,94],[226,94]], "#D97706");
  poly([[144,68],[134,116],[176,98]], "#F59E0B");
  poly([[256,68],[266,116],[224,98]], "#B45309");
  poly([[88,104],[134,116],[112,174],[72,154]], "#D97706");
  poly([[312,104],[266,116],[288,174],[328,154]], "#B45309");
  poly([[74,184],[112,174],[118,238],[82,232]], "#B45309");
  poly([[326,184],[288,174],[282,238],[318,232]], "#92400E");
  poly([[104,252],[136,242],[156,304],[122,296]], "#D97706");
  poly([[296,252],[264,242],[244,304],[278,296]], "#B45309");
  poly([[200,348],[168,304],[232,304]], "#F59E0B");

  // Brow, ears, muzzle
  poly([[116,94],[96,136],[138,132]], "#FBBF24");
  poly([[284,94],[304,136],[262,132]], "#D97706");
  poly([[200,88],[134,122],[146,168],[200,148],[254,168],[266,122]], "#E07A16");
  poly([[200,88],[168,128],[200,148],[232,128]], "#FBBF24");
  poly([[134,122],[112,194],[156,228],[170,174]], "#C2610C");
  poly([[266,122],[288,194],[244,228],[230,174]], "#A85108");
  poly([[122,182],[146,192],[142,202],[118,192]], "#DC2626");
  poly([[278,182],[254,192],[258,202],[282,192]], "#DC2626");
  poly([[178,148],[222,148],[216,204],[184,204]], "#F59E0B");
  poly([[142,204],[184,204],[200,222],[182,250],[148,240]], "#FEF3C7");
  poly([[258,204],[216,204],[200,222],[218,250],[252,240]], "#FDE68A");
  poly([[184,204],[216,204],[200,224]], "#090D0B");
  poly([[160,264],[240,264],[218,304],[182,304]], "#FBBF24");

  // Forehead crest & igniting eyes
  const eyeAlpha = 0.72 + ignition * 0.28;
  c.save();
  c.shadowColor = "#2EE59D";
  c.shadowBlur = 12 + ignition * 16;
  poly([[200,100],[188,120],[200,138],[212,120]], "#DC2626");
  poly([[200,108],[195,120],[200,130],[205,120]], "#10B981");
  poly([[142,162],[176,172],[164,182],[138,172]], \`rgba(46, 229, 157, \${eyeAlpha})\`);
  poly([[258,162],[224,172],[236,182],[262,172]], \`rgba(46, 229, 157, \${eyeAlpha})\`);
  c.restore();

  poly([[200,274],[194,284],[200,294],[206,284]], "#DC2626");
  c.restore();
}

window.renderFrame = function(frameIdx) {
  const t = frameIdx / CFG.fps;
  const loopPhase = (t / CFG.durationSec) * TAU;
  const dissolve = smoothstep(4.7, 5.95, t);
  const visibility = 1 - dissolve;

  // 1. Background pass (grid, neural mesh, embers)
  bctx.save();
  bctx.setTransform(CFG.scale, 0, 0, CFG.scale, 0, 0);
  const bgGrad = bctx.createLinearGradient(0, 0, 1000, 240);
  bgGrad.addColorStop(0, "#050807");
  bgGrad.addColorStop(0.56, "#081611");
  bgGrad.addColorStop(1, "#14080A");
  bctx.fillStyle = bgGrad;
  bctx.fillRect(0, 0, 1000, 240);

  // Grid
  bctx.strokeStyle = "rgba(16, 185, 129, 0.06)";
  bctx.lineWidth = 1;
  for (let x = 0; x <= 1000; x += 28) {
    bctx.beginPath(); bctx.moveTo(x, 0); bctx.lineTo(x, 240); bctx.stroke();
  }
  for (let y = 0; y <= 240; y += 28) {
    bctx.beginPath(); bctx.moveTo(0, y); bctx.lineTo(1000, y); bctx.stroke();
  }

  // Synaptic edges
  const lock = smoothstep(1.1, 2.9, t) * visibility;
  for (const [i, j] of edges) {
    const a = nodes[i], b = nodes[j];
    const pulse = 0.5 + 0.5 * Math.sin(loopPhase * 2 + a.phase);
    bctx.strokeStyle = lock > 0.5
      ? \`rgba(16, 185, 129, \${0.12 + pulse * 0.22})\`
      : \`rgba(220, 38, 38, \${0.10 + pulse * 0.22})\`;
    bctx.lineWidth = 1;
    bctx.beginPath(); bctx.moveTo(a.x, a.y); bctx.lineTo(b.x, b.y); bctx.stroke();
  }

  // Nodes
  for (const n of nodes) {
    const p = 0.5 + 0.5 * Math.sin(loopPhase * 3 + n.phase);
    bctx.fillStyle = p > 0.72 ? "#FBBF24" : "#2EE59D";
    bctx.beginPath(); bctx.arc(n.x, n.y, n.r, 0, TAU); bctx.fill();
  }

  // Embers
  for (const e of embers) {
    const frac = ((t / CFG.durationSec) * e.speed + e.baseY / 240) % 1;
    const y = 235 - frac * 225;
    const alpha = Math.sin(frac * Math.PI) * 0.85 * visibility;
    bctx.globalAlpha = Math.max(0, alpha);
    bctx.fillStyle = e.color;
    bctx.fillRect(e.x, y, e.size, e.size);
  }
  bctx.globalAlpha = 1;
  bctx.restore();

  // 2. Main draw + frosted HUD glass box
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, main.width, main.height);
  ctx.drawImage(bg, 0, 0);

  // Blurred glass refraction pass
  gctx.save();
  gctx.setTransform(1, 0, 0, 1, 0, 0);
  gctx.clearRect(0, 0, glass.width, glass.height);
  gctx.filter = "blur(10px) saturate(125%)";
  gctx.drawImage(bg, 0, 0);
  gctx.restore();

  ctx.save();
  ctx.setTransform(CFG.scale, 0, 0, CFG.scale, 0, 0);
  roundRectPath(ctx, 24, 18, 718, 204, 12);
  ctx.save();
  ctx.clip();
  ctx.drawImage(glass, 0, 0, 1000, 240);
  ctx.fillStyle = "rgba(8, 22, 17, 0.58)";
  ctx.fillRect(24, 18, 718, 204);
  // Top specular rim
  ctx.strokeStyle = "rgba(209, 250, 229, 0.22)";
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(28, 19); ctx.lineTo(738, 19); ctx.stroke();
  ctx.restore();

  roundRectPath(ctx, 24, 18, 718, 204, 12);
  ctx.strokeStyle = "rgba(16, 185, 129, 0.35)";
  ctx.lineWidth = 1.25;
  ctx.stroke();

  // Telemetry header
  ctx.fillStyle = "rgba(110, 231, 183, 0.85)";
  ctx.font = "600 11.5px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText(CFG.telemetry, 48, 52);

  // Neural typing reveal + glyph sparks
  const fontSize = targetName.length > 10 ? 44 : 54;
  ctx.font = \`900 \${fontSize}px system-ui, -apple-system, sans-serif\`;
  const startX = 48;
  const baseY = 126;
  const charStep = fontSize * 0.68;

  for (let i = 0; i < targetName.length; i++) {
    const ch = targetName[i];
    const lockTime = 0.85 + i * 0.14;
    const progress = clamp01((t - lockTime) / 0.22);
    const sparkAge = t - lockTime;
    const x = startX + i * charStep;

    // Axon tether from node to letter
    const anchor = nodes[i % nodes.length];
    if (progress > 0 && visibility > 0.05) {
      ctx.strokeStyle = progress < 1
        ? "rgba(220, 38, 38, 0.55)"
        : "rgba(16, 185, 129, 0.25)";
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(anchor.x, anchor.y); ctx.lineTo(x + 12, baseY - 16); ctx.stroke();
    }

    const displayChar = progress >= 1
      ? ch
      : glyphs[Math.floor((frameIdx * 3 + i * 7) % glyphs.length)];

    ctx.save();
    ctx.globalAlpha = (progress > 0 ? 0.35 + progress * 0.65 : 0.12) * visibility;
    // Chromatic offset
    ctx.fillStyle = "rgba(220, 38, 38, 0.45)";
    ctx.fillText(displayChar, x + 2, baseY + 1);
    ctx.fillStyle = progress >= 1 ? "#FBBF24" : "#6EE7B7";
    ctx.fillText(displayChar, x, baseY);
    ctx.restore();

    // Glyph sparks (crimson -> gold radial burst on lock)
    if (sparkAge >= 0 && sparkAge < 0.55 && visibility > 0.05) {
      const k = 1 - sparkAge / 0.55;
      for (let s = 0; s < 8; s++) {
        const ang = (s / 8) * TAU + i * 0.4;
        const dist = (1 - k) * 26;
        const sx = x + fontSize * 0.32 + Math.cos(ang) * dist;
        const sy = baseY - fontSize * 0.34 + Math.sin(ang) * dist;
        ctx.fillStyle = k > 0.5 ? \`rgba(220,38,38,\${k})\` : \`rgba(251,191,36,\${k})\`;
        ctx.fillRect(sx, sy, 2.5, 2.5);
      }
    }
  }

  // Subtitle
  const subAlpha = smoothstep(2.1, 2.8, t) * visibility;
  ctx.fillStyle = \`rgba(209, 250, 229, \${0.88 * subAlpha})\`;
  ctx.font = "14px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText(CFG.subtitle, 48, 164);

  // Bridge into cyber-lion reticle
  ctx.strokeStyle = "rgba(16, 185, 129, 0.7)";
  ctx.lineWidth = 1.75;
  ctx.beginPath(); ctx.moveTo(742, 120); ctx.lineTo(775, 120); ctx.stroke();

  // Outer card frame
  roundRectPath(ctx, 1, 1, 998, 238, 14);
  ctx.strokeStyle = "rgba(251, 191, 36, 0.32)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  drawLion(ctx, t);
  ctx.restore();
};
</script>
</body>
</html>`;
}

async function main() {
  const totalFrames = Math.round(CONFIG.durationSec * CONFIG.fps);
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "banner-frames-"));
  fs.mkdirSync(path.dirname(CONFIG.outWebp), { recursive: true });

  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: CONFIG.width, height: CONFIG.height },
      deviceScaleFactor: 1,
    });
    await page.setContent(buildHtml(CONFIG), { waitUntil: "load" });

    for (let i = 0; i < totalFrames; i++) {
      await page.evaluate((idx) => window.renderFrame(idx), i);
      const outFile = path.join(tmpDir, `frame_${String(i).padStart(4, "0")}.png`);
      await page.locator("#main").screenshot({ path: outFile, omitBackground: true });
    }
  } finally {
    await browser.close();
  }

  const inputPattern = path.join(tmpDir, "frame_%04d.png");
  execFileSync("ffmpeg", [
    "-y",
    "-framerate", String(CONFIG.fps),
    "-i", inputPattern,
    "-c:v", "libwebp",
    "-lossless", "0",
    "-q:v", "78",
    "-compression_level", "6",
    "-loop", "0",
    CONFIG.outWebp,
  ], { stdio: "inherit" });

  if (CONFIG.outGif) {
    execFileSync("ffmpeg", [
      "-y",
      "-framerate", String(CONFIG.fps),
      "-i", inputPattern,
      "-vf", "palettegen=stats_mode=diff",
      path.join(tmpDir, "palette.png"),
    ], { stdio: "inherit" });
    execFileSync("ffmpeg", [
      "-y",
      "-framerate", String(CONFIG.fps),
      "-i", inputPattern,
      "-i", path.join(tmpDir, "palette.png"),
      "-lavfi", "paletteuse=dither=bayer:bayer_scale=3",
      "-loop", "0",
      CONFIG.outGif,
    ], { stdio: "inherit" });
  }

  fs.rmSync(tmpDir, { recursive: true, force: true });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
