// Sprout Hollow — canvas rendering: the garden beds, crops at every stage,
// the gardener with the watering can, the seed + harvest inventory and the
// season calendar. All art is drawn in code; the game ships no image files.
import { CANVAS_W, CANVAS_H, CROPS, DAYS_PER_SEASON, GRID_COLS, GRID_ROWS, SEASONS, TOOLS, WATER_MAX, cropById, dayInSeason, seasonOf } from './config.js';
import { calendarDays, dayInSeason as dayInSeasonOf, questText, season } from './state.js';
import { isMature, stageOf } from './world.js';

export const LAYOUT = {
  topH: 58,
  calH: 46,
  sideW: 252,
  bottomH: 66,
  gardenX: 252,
  gardenY: 104,
  gardenW: CANVAS_W - 252,
  gardenH: CANVAS_H - 104 - 66,
};

export function plotRect(col, row) {
  const pad = 14;
  const gw = LAYOUT.gardenW - pad * 2;
  const gh = LAYOUT.gardenH - pad * 2;
  const w = gw / GRID_COLS;
  const h = gh / GRID_ROWS;
  return {
    x: LAYOUT.gardenX + pad + col * w + 4,
    y: LAYOUT.gardenY + pad + row * h + 4,
    w: w - 8,
    h: h - 8,
    cx: LAYOUT.gardenX + pad + col * w + w / 2,
    cy: LAYOUT.gardenY + pad + row * h + h / 2,
  };
}

export function plotAtPoint(x, y) {
  const pad = 14;
  const gw = LAYOUT.gardenW - pad * 2;
  const gh = LAYOUT.gardenH - pad * 2;
  const px = x - (LAYOUT.gardenX + pad);
  const py = y - (LAYOUT.gardenY + pad);
  if (px < 0 || py < 0 || px >= gw || py >= gh) return null;
  return { col: Math.floor(px / (gw / GRID_COLS)), row: Math.floor(py / (gh / GRID_ROWS)) };
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCrop(ctx, crop, stage, cx, baseY, size) {
  // Stem + leaves grow with the stage; fruit appears at stage 3 (a hint at 2).
  const s = size;
  ctx.strokeStyle = '#2e7d32';
  ctx.lineWidth = Math.max(2, s * 0.06);
  ctx.beginPath();
  const topY = baseY - s * (0.25 + stage * 0.22);
  ctx.moveTo(cx, baseY);
  ctx.lineTo(cx, topY);
  ctx.stroke();
  // Leaves
  ctx.fillStyle = crop.sprout;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(cx + dir * s * 0.22, baseY - s * (0.2 + stage * 0.16), s * 0.22, s * 0.1, dir * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage >= 1) {
    ctx.beginPath();
    ctx.ellipse(cx, topY + s * 0.08, s * 0.26, s * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage >= 2) {
    drawFruit(ctx, crop, cx, topY - s * 0.05, s * 0.22, stage === 3);
  }
}

function drawFruit(ctx, crop, cx, cy, r, ripe) {
  ctx.fillStyle = ripe ? crop.ripe : '#9ccc65';
  if (crop.fruit === 'flower') {
    // Sunflower: yellow petals around a brown centre.
    ctx.fillStyle = ripe ? '#ffd60a' : '#c5e1a5';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * r * 0.9, cy + Math.sin(a) * r * 0.9, r * 0.55, r * 0.28, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#6d4c41';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.7, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (crop.fruit === 'root') {
    // Carrot: orange tip poking out of the soil.
    ctx.fillStyle = ripe ? crop.ripe : '#a1887f';
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.5, cy - r * 0.4);
    ctx.lineTo(cx + r * 0.5, cy - r * 0.4);
    ctx.lineTo(cx, cy + r * 1.1);
    ctx.closePath();
    ctx.fill();
    return;
  }
  if (crop.fruit === 'berry') {
    for (const [dx, dy] of [[-0.5, 0.1], [0.5, -0.1], [0, 0.5]]) {
      ctx.beginPath();
      ctx.arc(cx + dx * r, cy + dy * r, r * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  // Round fruit: tomato, pumpkin, moonmelon.
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.arc(cx - r * 0.3, cy - r * 0.35, r * 0.28, 0, Math.PI * 2);
  ctx.fill();
}

function drawGardener(ctx, x, y, tool, crop) {
  // The gardener stands at the cursor plot, watering can in hand.
  const s = 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(0, 26, 22, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body (overalls)
  ctx.fillStyle = '#5d8a66';
  rr(ctx, -11, -6, 22, 30, 7);
  ctx.fill();
  ctx.fillStyle = '#3e6b4f';
  ctx.fillRect(-11, 8, 22, 6);
  // Head + straw hat
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(0, -16, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e9c46a';
  ctx.beginPath();
  ctx.ellipse(0, -22, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-8, -30, 16, 9);
  // Arm + watering can (always in hand — the gardener's signature tool)
  ctx.strokeStyle = '#f2c89b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(8, -2);
  ctx.lineTo(20, 6);
  ctx.stroke();
  // Can body
  ctx.fillStyle = '#4a90d9';
  rr(ctx, 14, 0, 22, 16, 4);
  ctx.fill();
  ctx.fillStyle = '#357abd';
  ctx.fillRect(14, 0, 22, 4);
  // Spout + handle
  ctx.strokeStyle = '#357abd';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(36, 6);
  ctx.lineTo(46, -2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(14, 4);
  ctx.quadraticCurveTo(6, 4, 8, 12);
  ctx.stroke();
  // Water drops when the water tool is active
  if (tool === 'water') {
    ctx.fillStyle = '#7cc4ff';
    for (const [dx, dy] of [[44, 4], [48, 10], [42, 12]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // A seed packet peeks from the pocket when planting
  if (tool === 'plant' && crop) {
    ctx.fillStyle = crop.ripe;
    rr(ctx, -16, 2, 10, 13, 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 7px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(crop.name[0], -11, 12);
  }
  ctx.restore();
}

function drawTopBar(ctx, state) {
  const s = season(state);
  const w = weatherIcon(state.weather);
  ctx.fillStyle = '#2f5233';
  ctx.fillRect(0, 0, CANVAS_W, LAYOUT.topH);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('🌱 Sprout Hollow', 16, LAYOUT.topH / 2 + 1);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = '#ffe08a';
  ctx.fillText(`🪙 ${state.coins} coins`, 300, LAYOUT.topH / 2 + 1);
  ctx.fillStyle = '#fff';
  ctx.fillText(`Day ${dayInSeasonOf(state)} of ${s.name}  •  Year ${Math.floor(state.day / (DAYS_PER_SEASON * 4)) + 1}`, 470, LAYOUT.topH / 2 + 1);
  ctx.fillText(`${w} ${state.weather}`, 830, LAYOUT.topH / 2 + 1);
  ctx.fillStyle = '#cdeac8';
  ctx.font = '14px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('M mute  •  N next day', CANVAS_W - 16, LAYOUT.topH / 2 + 1);
  ctx.textAlign = 'left';
}

function weatherIcon(id) {
  return id === 'rainy' ? '🌧️' : id === 'cloudy' ? '⛅' : '☀️';
}

function drawCalendar(ctx, state) {
  const days = calendarDays(state);
  const y = LAYOUT.topH;
  ctx.fillStyle = '#f7f3e8';
  ctx.fillRect(0, y, CANVAS_W, LAYOUT.calH);
  ctx.fillStyle = '#5b4636';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('SEASON CALENDAR', 16, y + LAYOUT.calH / 2);
  const startX = 150;
  const cellW = (CANVAS_W - startX - 16) / days.length;
  const cellH = 30;
  const cy = y + (LAYOUT.calH - cellH) / 2;
  days.forEach((d, i) => {
    const x = startX + i * cellW;
    ctx.fillStyle = d.season.accent;
    ctx.globalAlpha = d.current ? 1 : 0.45;
    rr(ctx, x + 1, cy, cellW - 2, cellH, 4);
    ctx.fill();
    ctx.globalAlpha = 1;
    if (d.current) {
      ctx.strokeStyle = '#2f5233';
      ctx.lineWidth = 2.5;
      rr(ctx, x + 1, cy, cellW - 2, cellH, 4);
      ctx.stroke();
    }
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(d.day), x + cellW / 2, cy + cellH / 2);
  });
  // Season labels row
  ctx.fillStyle = '#5b4636';
  ctx.font = '11px sans-serif';
  ctx.textAlign = 'left';
  const labels = SEASONS.map((s2) => s2.name).join('  →  ');
  ctx.fillText(labels, startX, y + LAYOUT.calH - 4);
  ctx.textAlign = 'left';
}

function drawSidebar(ctx, state) {
  const x = 0;
  const y = LAYOUT.topH + LAYOUT.calH;
  const w = LAYOUT.sideW;
  const h = CANVAS_H - y - LAYOUT.bottomH;
  ctx.fillStyle = '#efe6cf';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#d8c9a3';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(w, y);
  ctx.lineTo(w, y + h);
  ctx.stroke();

  let cy = y + 10;
  ctx.fillStyle = '#2f5233';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('🌰 Seed Pouch  (keys 1–6)', 12, cy + 8);
  cy += 30;
  // Seed packets
  for (const crop of CROPS) {
    const n = state.seeds[crop.id] || 0;
    const selected = state.selectedCrop === crop.id && state.tool === 'plant';
    const rowH = 34;
    if (selected) {
      ctx.fillStyle = '#fff8d6';
      rr(ctx, 8, cy, w - 16, rowH, 6);
      ctx.fill();
      ctx.strokeStyle = '#e9a319';
      ctx.lineWidth = 2;
      rr(ctx, 8, cy, w - 16, rowH, 6);
      ctx.stroke();
    }
    // Packet swatch
    ctx.fillStyle = crop.ripe;
    rr(ctx, 14, cy + 6, 22, 22, 4);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(crop.name[0], 25, cy + 18);
    ctx.fillStyle = '#2f5233';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${crop.name}  ×${n}`, 44, cy + 13);
    ctx.fillStyle = '#7a6a4f';
    ctx.font = '11px sans-serif';
    ctx.fillText(`${crop.seedPrice}c seed · ${crop.days}d · sells ${crop.sellPrice}c`, 44, cy + 27);
    ctx.fillStyle = n > 0 ? '#2f5233' : '#b0a58c';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`[${crop.key}]`, w - 14, cy + 18);
    cy += rowH + 2;
  }

  cy += 6;
  ctx.fillStyle = '#2f5233';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🧺 Harvest Basket  (click to sell)', 12, cy + 8);
  cy += 28;
  for (const crop of CROPS) {
    const n = state.harvest[crop.id] || 0;
    ctx.fillStyle = crop.ripe;
    ctx.beginPath();
    ctx.arc(25, cy + 8, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = n > 0 ? '#2f5233' : '#a89a7d';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${crop.name}  ×${n}`, 44, cy + 9);
    if (n > 0) {
      ctx.fillStyle = '#2e7d32';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`sell ${n * crop.sellPrice}c`, w - 14, cy + 9);
    }
    cy += 22;
  }

  cy += 8;
  // Quest box
  ctx.fillStyle = '#fff8d6';
  rr(ctx, 8, cy, w - 16, 56, 8);
  ctx.fill();
  ctx.strokeStyle = '#e9a319';
  ctx.lineWidth = 1.5;
  rr(ctx, 8, cy, w - 16, 56, 8);
  ctx.stroke();
  ctx.fillStyle = '#7a5b00';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('⭐ Quest', 16, cy + 14);
  ctx.fillStyle = '#5b4636';
  ctx.font = '12px sans-serif';
  ctx.fillText(questText(state.quest), 16, cy + 32);
  ctx.fillText(`Reward: ${state.quest ? (state.quest.kind === 'earn' ? 15 : 20) : 0} coins`, 16, cy + 48);
  ctx.textAlign = 'left';
}

function drawGarden(ctx, state, ui) {
  const s = season(state);
  ctx.fillStyle = s.grass;
  ctx.fillRect(LAYOUT.gardenX, LAYOUT.gardenY, LAYOUT.gardenW, LAYOUT.gardenH);
  // Soft grass texture dots
  ctx.fillStyle = 'rgba(0,0,0,0.06)';
  for (let i = 0; i < 60; i++) {
    const gx = LAYOUT.gardenX + ((i * 173) % LAYOUT.gardenW);
    const gy = LAYOUT.gardenY + ((i * 97) % LAYOUT.gardenH);
    ctx.fillRect(gx, gy, 3, 3);
  }
  if (state.weather === 'rainy') {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 24; i++) {
      const rx = LAYOUT.gardenX + ((i * 211 + 40) % LAYOUT.gardenW);
      const ry = LAYOUT.gardenY + ((i * 131 + 20) % LAYOUT.gardenH);
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 4, ry + 10);
      ctx.stroke();
    }
  }

  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const plot = state.grid[r][c];
      const rect = plotRect(c, r);
      const wet = plot.water > 0;
      ctx.fillStyle = wet ? '#5d3a22' : s.soil;
      rr(ctx, rect.x, rect.y, rect.w, rect.h, 8);
      ctx.fill();
      // Furrows
      ctx.strokeStyle = 'rgba(0,0,0,0.18)';
      ctx.lineWidth = 2;
      for (let f = 1; f <= 2; f++) {
        const fy = rect.y + (rect.h * f) / 3;
        ctx.beginPath();
        ctx.moveTo(rect.x + 8, fy);
        ctx.lineTo(rect.x + rect.w - 8, fy);
        ctx.stroke();
      }
      if (plot.crop) {
        const crop = cropById(plot.crop);
        drawCrop(ctx, crop, stageOf(plot), rect.cx, rect.y + rect.h - 14, Math.min(rect.w, rect.h) * 0.42);
        if (isMature(plot)) {
          // Sparkle on ripe crops
          ctx.fillStyle = '#fff8a0';
          ctx.font = 'bold 16px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('✦', rect.x + rect.w - 14, rect.y + 18);
        }
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.font = '12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('empty bed', rect.cx, rect.cy);
      }
      // Moisture bar
      if (plot.water > 0) {
        const bw = rect.w - 20;
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        rr(ctx, rect.x + 10, rect.y + rect.h - 9, bw, 5, 2);
        ctx.fill();
        ctx.fillStyle = '#4aa3df';
        rr(ctx, rect.x + 10, rect.y + rect.h - 9, bw * (plot.water / WATER_MAX), 5, 2);
        ctx.fill();
      }
      // Cursor highlight
      const isCursor = state.cursor.col === c && state.cursor.row === r;
      const isHover = ui.hover && ui.hover.col === c && ui.hover.row === r;
      if (isCursor || isHover) {
        ctx.strokeStyle = isCursor ? '#ffe08a' : 'rgba(255,255,255,0.7)';
        ctx.lineWidth = isCursor ? 3 : 2;
        rr(ctx, rect.x - 2, rect.y - 2, rect.w + 4, rect.h + 4, 9);
        ctx.stroke();
      }
    }
  }
  // Gardener stands at the cursor plot, watering can in hand.
  const cur = plotRect(state.cursor.col, state.cursor.row);
  drawGardener(ctx, cur.cx, cur.y + cur.h - 34, state.tool, cropById(state.selectedCrop));
  // Tool hint near the gardener
  ctx.fillStyle = 'rgba(47,82,51,0.9)';
  const toolLabel = state.tool === 'plant' ? `Plant ${cropById(state.selectedCrop).name} (1–6)` : state.tool === 'water' ? 'Watering can (Q to switch)' : 'Harvest basket (H)';
  ctx.font = 'bold 13px sans-serif';
  const tw = ctx.measureText(toolLabel).width + 18;
  rr(ctx, cur.cx - tw / 2, cur.y - 8, tw, 22, 11);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.fillText(toolLabel, cur.cx, cur.y + 4);
  ctx.textAlign = 'left';
}

function drawBottomBar(ctx, state) {
  const y = CANVAS_H - LAYOUT.bottomH;
  ctx.fillStyle = '#2f5233';
  ctx.fillRect(0, y, CANVAS_W, LAYOUT.bottomH);
  // Tool buttons
  const tools = [
    { id: 'plant', label: '🌱 Plant  (1–6)' },
    { id: 'water', label: '🚿 Water  (Q)' },
    { id: 'harvest', label: '🧺 Harvest  (H)' },
  ];
  let bx = 16;
  for (const t of tools) {
    const bw = 170;
    const active = state.tool === t.id;
    ctx.fillStyle = active ? '#ffe08a' : '#3e6b4f';
    rr(ctx, bx, y + 14, bw, 38, 8);
    ctx.fill();
    ctx.fillStyle = active ? '#2f5233' : '#fff';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(t.label, bx + bw / 2, y + 38);
    bx += bw + 10;
  }
  // Next day button
  const nx = CANVAS_W - 220;
  ctx.fillStyle = '#e9a319';
  rr(ctx, nx, y + 14, 204, 38, 8);
  ctx.fill();
  ctx.fillStyle = '#2f5233';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🌙 End Day  (N)', nx + 102, y + 38);
  // Hint line
  ctx.fillStyle = '#cdeac8';
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Click a bed to use the tool · WASD / arrows move the gardener · Space uses the tool · B buys a seed · X sells all', 16, y + LAYOUT.bottomH - 8);
  ctx.textAlign = 'left';
}

export function render(ctx, state, ui) {
  const s = season(state);
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = s.sky;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  drawTopBar(ctx, state);
  drawCalendar(ctx, state);
  drawSidebar(ctx, state);
  drawGarden(ctx, state, ui);
  drawBottomBar(ctx, state);
  // Toast message
  if (state.message && performance.now() < state.messageUntil) {
    ctx.font = 'bold 15px sans-serif';
    const tw = ctx.measureText(state.message).width + 28;
    const tx = (CANVAS_W - tw) / 2;
    const ty = LAYOUT.topH + LAYOUT.calH + 8;
    ctx.fillStyle = 'rgba(47,82,51,0.92)';
    rr(ctx, tx, ty, tw, 30, 15);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.fillText(state.message, CANVAS_W / 2, ty + 16);
    ctx.textAlign = 'left';
  }
}
