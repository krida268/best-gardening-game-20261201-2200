// plants.js — crop artwork: one recognisable silhouette per crop at every
// growth stage, big fruit on mature plants, and a sparkle on ripe plots.
import { CROP_BY_ID } from './config.js';
import { stageOf } from './state.js';

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 4.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(len, 0);
  ctx.stroke();
  ctx.restore();
}

// The fruit itself, drawn large enough to read at thumbnail size.
export function drawFruitArt(ctx, crop, cx, cy, s) {
  ctx.fillStyle = crop.fruit;
  if (crop.shape === 'petal') {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * s * 0.58, cy + Math.sin(a) * s * 0.58, s * 0.46, s * 0.26, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#7f4f24';
    ctx.beginPath(); ctx.arc(cx, cy, s * 0.36, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5c3a1a';
    for (const [dx, dy] of [[-0.14, -0.1], [0.14, -0.1], [0, 0.16]]) {
      ctx.beginPath(); ctx.arc(cx + dx * s, cy + dy * s, s * 0.07, 0, Math.PI * 2); ctx.fill();
    }
  } else if (crop.shape === 'melon') {
    ctx.beginPath(); ctx.ellipse(cx, cy, s * 0.92, s * 0.66, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#caf0f8'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.ellipse(cx, cy, s * 0.48, s * 0.66, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(cx, cy, s * 0.92, s * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffe8a3';
    ctx.beginPath(); ctx.arc(cx - s * 0.3, cy - s * 0.22, s * 0.1, 0, Math.PI * 2); ctx.fill();
  } else if (crop.shape === 'pepper') {
    ctx.beginPath(); ctx.ellipse(cx, cy + s * 0.18, s * 0.46, s * 0.86, 0.15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.ellipse(cx - s * 0.16, cy, s * 0.12, s * 0.4, 0.15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = crop.leaf;
    ctx.fillRect(cx - s * 0.32, cy - s * 0.8, s * 0.64, s * 0.24);
    ctx.strokeStyle = crop.leaf; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(cx, cy - s * 0.8); ctx.lineTo(cx + s * 0.1, cy - s * 1.05); ctx.stroke();
  } else if (crop.shape === 'pod') {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.5);
    ctx.beginPath();
    ctx.roundRect(-s * 0.27, -s * 0.85, s * 0.54, s * 1.7, s * 0.27);
    ctx.fill();
    ctx.fillStyle = '#e9ffd8';
    for (const dy of [-0.5, 0, 0.5]) { ctx.beginPath(); ctx.arc(0, dy * s, s * 0.17, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  } else if (crop.shape === 'root') {
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.5, cy - s * 0.32);
    ctx.lineTo(cx + s * 0.5, cy - s * 0.32);
    ctx.lineTo(cx, cy + s * 1.0);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(127,79,36,0.5)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(cx - s * 0.3, cy + s * 0.05); ctx.lineTo(cx + s * 0.3, cy + s * 0.05); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - s * 0.18, cy + s * 0.4); ctx.lineTo(cx + s * 0.18, cy + s * 0.4); ctx.stroke();
    leaf(ctx, cx, cy - s * 0.32, s * 1.0, -1.15, crop.leaf);
    leaf(ctx, cx, cy - s * 0.32, s * 1.0, -1.95, crop.leaf);
    leaf(ctx, cx, cy - s * 0.32, s * 0.8, -1.55, crop.leaf);
  } else { // star
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
      const r = i % 2 === 0 ? s * 0.9 : s * 0.44;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff0f3';
    ctx.beginPath(); ctx.arc(cx, cy, s * 0.22, 0, Math.PI * 2); ctx.fill();
  }
}

// One plant at its current stage. Stage silhouettes differ per crop:
// petal flowers tower, melons sprawl on vines, peas climb a trellis,
// roots show leafy tops, berries bush out, peppers hang.
export function drawPlantArt(ctx, plot, cx, cy, swayPhase) {
  const crop = CROP_BY_ID[plot.cropId];
  const stage = stageOf(plot);
  const sway = plot.wilted ? 0 : Math.sin(swayPhase) * 1.6;
  ctx.save();
  ctx.translate(sway, 0);
  if (stage === 0) {
    // Seed: three mounds and a first green hook.
    ctx.fillStyle = '#5c3a1a';
    for (const dx of [-11, 0, 11]) { ctx.beginPath(); ctx.arc(cx + dx, cy + 9, 3.8, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = crop.leaf; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(cx, cy + 9); ctx.quadraticCurveTo(cx + 3, cy + 2, cx, cy - 3); ctx.stroke();
    leaf(ctx, cx, cy - 2, 9, -0.6, crop.leaf);
  } else if (stage === 1) {
    ctx.strokeStyle = crop.leaf; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(cx, cy + 15); ctx.lineTo(cx, cy - 7); ctx.stroke();
    leaf(ctx, cx, cy - 5, 22, -0.5, crop.leaf);
    leaf(ctx, cx, cy - 5, 22, Math.PI + 0.5, crop.leaf);
    leaf(ctx, cx, cy - 7, 14, -1.3, crop.leaf);
  } else {
    const tall = crop.shape === 'petal' ? 30 : crop.shape === 'pod' ? 28 : 22;
    const h = stage === 2 ? tall * 0.7 : tall;
    if (crop.shape === 'pod') {
      // Trellis sticks the peas climb.
      ctx.strokeStyle = '#8a5a3b'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(cx - 12, cy + 16); ctx.lineTo(cx - 8, cy - h - 6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 12, cy + 16); ctx.lineTo(cx + 8, cy - h - 6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - 10, cy - h * 0.4); ctx.lineTo(cx + 10, cy - h * 0.4); ctx.stroke();
    }
    if (crop.shape === 'melon') {
      // Sprawling vine along the soil.
      ctx.strokeStyle = crop.leaf; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx - 20, cy + 14);
      ctx.quadraticCurveTo(cx - 8, cy + 6, cx, cy + 12);
      ctx.quadraticCurveTo(cx + 10, cy + 18, cx + 20, cy + 10);
      ctx.stroke();
    }
    ctx.strokeStyle = crop.leaf; ctx.lineWidth = 3.8;
    ctx.beginPath(); ctx.moveTo(cx, cy + 16); ctx.lineTo(cx, cy - h); ctx.stroke();
    const leafLen = stage === 4 ? 30 : 26;
    leaf(ctx, cx, cy + 5, leafLen, -0.4, crop.leaf);
    leaf(ctx, cx, cy + 5, leafLen, Math.PI + 0.4, crop.leaf);
    leaf(ctx, cx, cy - 5, leafLen - 4, -0.95, crop.leaf);
    leaf(ctx, cx, cy - 5, leafLen - 4, Math.PI + 0.95, crop.leaf);
    if (stage >= 3) {
      leaf(ctx, cx, cy - h + 4, 18, -1.5, crop.leaf);
      leaf(ctx, cx, cy - h + 4, 18, Math.PI + 1.5, crop.leaf);
    }
    if (stage === 3) {
      // Buds in the crop's bloom colour, bigger and clustered.
      ctx.fillStyle = crop.bloom;
      for (const [dx, dy, r] of [[-11, -14, 6], [11, -17, 6.5], [0, -h - 2, 7], [-6, -h + 6, 5]]) {
        ctx.beginPath(); ctx.arc(cx + dx, cy + dy, r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath(); ctx.arc(cx - 2, cy - h - 4, 2.4, 0, Math.PI * 2); ctx.fill();
    }
    if (stage === 4) {
      if (crop.shape === 'melon') {
        drawFruitArt(ctx, crop, cx - 13, cy + 8, 12);
        drawFruitArt(ctx, crop, cx + 14, cy + 10, 11);
        drawFruitArt(ctx, crop, cx + 1, cy - 12, 10);
      } else if (crop.shape === 'root') {
        drawFruitArt(ctx, crop, cx - 12, cy + 6, 11);
        drawFruitArt(ctx, crop, cx + 13, cy + 4, 12);
        drawFruitArt(ctx, crop, cx, cy - 14, 10);
      } else {
        drawFruitArt(ctx, crop, cx - 12, cy - 8, 12);
        drawFruitArt(ctx, crop, cx + 13, cy - 14, 13);
        drawFruitArt(ctx, crop, cx + 1, cy - h - 4, 12);
      }
    }
  }
  ctx.restore();
}

// Sparkle cross shown on ripe plots so "pick me" reads at a glance.
export function drawRipeSparkle(ctx, cx, cy, phase) {
  const s = 5 + Math.sin(phase * 2) * 1.2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.moveTo(0, -s * 1.7);
  ctx.quadraticCurveTo(s * 0.35, -s * 0.35, s * 1.7, 0);
  ctx.quadraticCurveTo(s * 0.35, s * 0.35, 0, s * 1.7);
  ctx.quadraticCurveTo(-s * 0.35, s * 0.35, -s * 1.7, 0);
  ctx.quadraticCurveTo(-s * 0.35, -s * 0.35, 0, -s * 1.7);
  ctx.fill();
  ctx.restore();
}

// Droplet badge for a thirsty crop.
export function drawThirstBadge(ctx, cx, cy) {
  ctx.fillStyle = '#2f80ed';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 7);
  ctx.quadraticCurveTo(cx + 5.5, cy + 1, cx + 4.5, cy + 4);
  ctx.quadraticCurveTo(cx + 3, cy + 8, cx, cy + 8);
  ctx.quadraticCurveTo(cx - 3, cy + 8, cx - 4.5, cy + 4);
  ctx.quadraticCurveTo(cx - 5.5, cy + 1, cx, cy - 7);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath(); ctx.arc(cx - 1.5, cy + 3, 1.5, 0, Math.PI * 2); ctx.fill();
}
