// Ashwood Vale — the look of the vale: the forest floor, the survivor, the wolves,
// firelight against the night, and the HUD in the same art as the world. Every
// pixel on screen comes from here; the screenshots are frames of this file.

import { CFG, RECIPES, ITEM_NAMES, ITEM_COLORS } from './config.js';

const lightCanvas = document.createElement('canvas');
lightCanvas.width = CFG.VIEW_W;
lightCanvas.height = CFG.VIEW_H;

// How dark the vale is, 0 (bright day) to 1 (deep night), eased at dawn and dusk.
export function darknessOf(dayFrac) {
  const dawn = 0.04, dusk = CFG.DAY_FRACTION;
  if (dayFrac < dawn) return 0.55 * (1 - dayFrac / dawn);
  if (dayFrac < dusk - 0.04) return 0;
  if (dayFrac < dusk + 0.04) return 0.55 * ((dayFrac - (dusk - 0.04)) / 0.08);
  return 0.55;
}

export function render(ctx, game) {
  const { player, world, camera } = game;
  ctx.clearRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
  ctx.save();
  ctx.translate(-camera.x, -camera.y);
  drawGround(ctx, game);
  drawPond(ctx, game);
  drawStumps(ctx, game);
  drawNodes(ctx, game);
  drawStructures(ctx, game);
  drawWolves(ctx, game);
  drawPlayer(ctx, game);
  drawParticles(ctx, game);
  ctx.restore();
  drawNight(ctx, game);
  drawFloaters(ctx, game);
  drawHud(ctx, game);
  if (game.state === 'title') drawTitle(ctx, game);
  if (game.state === 'paused') drawPaused(ctx, game);
  if (game.state === 'over') drawEnd(ctx, game, false);
  if (game.state === 'won') drawEnd(ctx, game, true);
  if (player.hurtFlash > 0) {
    ctx.fillStyle = `rgba(180, 30, 20, ${Math.min(0.35, player.hurtFlash * 0.6)})`;
    ctx.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
  }
}

// ---- the world floor -------------------------------------------------------

function drawGround(ctx, game) {
  const { world, camera } = game;
  ctx.fillStyle = '#334d26';
  ctx.fillRect(camera.x - 20, camera.y - 20, CFG.VIEW_W + 40, CFG.VIEW_H + 40);
  // Mossy patches, fixed by the world's seed so the floor never shimmers.
  ctx.fillStyle = 'rgba(60, 90, 40, 0.5)';
  for (let i = 0; i < 90; i++) {
    const gx = ((i * 379) % CFG.WORLD_W) + 40;
    const gy = ((i * 211) % CFG.WORLD_H) + 30;
    if (gx < camera.x - 80 || gx > camera.x + CFG.VIEW_W + 80) continue;
    if (gy < camera.y - 80 || gy > camera.y + CFG.VIEW_H + 80) continue;
    ctx.beginPath();
    ctx.ellipse(gx, gy, 60 + (i % 5) * 14, 34 + (i % 3) * 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(90, 130, 60, 0.7)';
  ctx.lineWidth = 2;
  for (const t of world.grassTufts) {
    if (t.x < camera.x - 20 || t.x > camera.x + CFG.VIEW_W + 20) continue;
    if (t.y < camera.y - 20 || t.y > camera.y + CFG.VIEW_H + 20) continue;
    ctx.beginPath();
    ctx.moveTo(t.x, t.y);
    ctx.lineTo(t.x - 3 * t.s, t.y - 8 * t.s);
    ctx.moveTo(t.x + 2, t.y);
    ctx.lineTo(t.x + 3 * t.s, t.y - 9 * t.s);
    ctx.stroke();
  }
  for (const f of world.flowers) {
    if (f.x < camera.x - 20 || f.x > camera.x + CFG.VIEW_W + 20) continue;
    if (f.y < camera.y - 20 || f.y > camera.y + CFG.VIEW_H + 20) continue;
    ctx.fillStyle = f.color;
    ctx.beginPath();
    ctx.arc(f.x, f.y, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPond(ctx, game) {
  const p = game.world.pond;
  const t = game.time;
  ctx.fillStyle = '#2e5a6b';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(200, 230, 255, 0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const wob = Math.sin(t * 0.7 + i * 2.1) * 6;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.rx - 34 - i * 34 + wob, p.ry - 22 - i * 20 + wob * 0.6, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(220, 240, 255, 0.5)';
  ctx.font = 'italic 13px Georgia';
  ctx.textAlign = 'center';
  ctx.fillText('Stillwater Pond', p.x, p.y - p.ry - 8);
}

function drawStumps(ctx, game) {
  for (const s of game.world.stumps) {
    ctx.fillStyle = '#6b4a26';
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, 14 * s.size, 9 * s.size, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a4713a';
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, 10 * s.size, 6 * s.size, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---- gatherable nodes ------------------------------------------------------

function drawNodes(ctx, game) {
  const t = game.time;
  const inView = (x, y) => x > game.camera.x - 90 && x < game.camera.x + CFG.VIEW_W + 90
    && y > game.camera.y - 120 && y < game.camera.y + CFG.VIEW_H + 90;
  for (const tree of game.world.trees) {
    if (!inView(tree.x, tree.y)) continue;
    const sway = Math.sin(t * 0.9 + tree.sway) * 0.03;
    ctx.save();
    ctx.translate(tree.x, tree.y);
    ctx.rotate(sway);
    ctx.fillStyle = '#5a3d22';
    ctx.fillRect(-4 * tree.size, -8, 8 * tree.size, 14);
    ctx.fillStyle = tree.tint;
    for (let i = 0; i < 3; i++) {
      const w = (46 - i * 11) * tree.size;
      const y = -14 - i * 22 * tree.size;
      ctx.beginPath();
      ctx.moveTo(-w / 2, y + 20 * tree.size);
      ctx.lineTo(0, y - 8 * tree.size);
      ctx.lineTo(w / 2, y + 20 * tree.size);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    drawNodeHp(ctx, tree);
  }
  for (const rock of game.world.rocks) {
    if (!inView(rock.x, rock.y)) continue;
    ctx.fillStyle = rock.tint;
    ctx.beginPath();
    ctx.moveTo(rock.x - 24 * rock.size, rock.y + 8);
    ctx.lineTo(rock.x - 12 * rock.size, rock.y - 16 * rock.size);
    ctx.lineTo(rock.x + 10 * rock.size, rock.y - 18 * rock.size);
    ctx.lineTo(rock.x + 24 * rock.size, rock.y + 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.moveTo(rock.x - 12 * rock.size, rock.y - 16 * rock.size);
    ctx.lineTo(rock.x + 10 * rock.size, rock.y - 18 * rock.size);
    ctx.lineTo(rock.x + 2 * rock.size, rock.y - 4);
    ctx.closePath();
    ctx.fill();
    drawNodeHp(ctx, rock);
  }
  for (const bush of game.world.bushes) {
    if (!inView(bush.x, bush.y)) continue;
    ctx.fillStyle = bush.tint;
    ctx.beginPath();
    ctx.arc(bush.x - 10, bush.y, 14, 0, Math.PI * 2);
    ctx.arc(bush.x + 10, bush.y, 14, 0, Math.PI * 2);
    ctx.arc(bush.x, bush.y - 10, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c94f6d';
    for (let i = 0; i < bush.berries * 2; i++) {
      const a = i * 2.4;
      ctx.beginPath();
      ctx.arc(bush.x + Math.cos(a) * 12, bush.y - 6 + Math.sin(a) * 8, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (const f of game.world.fibers) {
    if (!inView(f.x, f.y)) continue;
    ctx.strokeStyle = '#8fbf6a';
    ctx.lineWidth = 2.5;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(f.x + i * 5, f.y + 4);
      ctx.quadraticCurveTo(f.x + i * 7, f.y - 12 * f.size, f.x + i * 9, f.y - 20 * f.size);
      ctx.stroke();
    }
  }
}

function drawNodeHp(ctx, node) {
  if (node.hp >= node.maxHp) return;
  const w = 34;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(node.x - w / 2, node.y - 62, w, 5);
  ctx.fillStyle = '#ffd76a';
  ctx.fillRect(node.x - w / 2, node.y - 62, w * (node.hp / node.maxHp), 5);
}

// ---- structures ------------------------------------------------------------

function drawStructures(ctx, game) {
  const t = game.time;
  for (const fire of game.campfires) {
    // Stone ring.
    ctx.fillStyle = '#7d838d';
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(fire.x + Math.cos(a) * 22, fire.y + Math.sin(a) * 12, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    // Logs.
    ctx.strokeStyle = '#5a3d22';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(fire.x - 14, fire.y + 4); ctx.lineTo(fire.x + 14, fire.y - 4);
    ctx.moveTo(fire.x + 14, fire.y + 4); ctx.lineTo(fire.x - 14, fire.y - 4);
    ctx.stroke();
    // Flame.
    const fl = 1 + Math.sin(t * 9 + fire.x) * 0.18;
    ctx.fillStyle = '#ff9a2e';
    ctx.beginPath();
    ctx.moveTo(fire.x, fire.y - 34 * fl);
    ctx.quadraticCurveTo(fire.x + 13, fire.y - 12, fire.x + 6, fire.y + 2);
    ctx.quadraticCurveTo(fire.x, fire.y - 6, fire.x - 6, fire.y + 2);
    ctx.quadraticCurveTo(fire.x - 13, fire.y - 12, fire.x, fire.y - 34 * fl);
    ctx.fill();
    ctx.fillStyle = '#ffe27a';
    ctx.beginPath();
    ctx.moveTo(fire.x, fire.y - 20 * fl);
    ctx.quadraticCurveTo(fire.x + 7, fire.y - 6, fire.x, fire.y + 2);
    ctx.quadraticCurveTo(fire.x - 7, fire.y - 6, fire.x, fire.y - 20 * fl);
    ctx.fill();
  }
  for (const wall of game.walls) {
    ctx.save();
    ctx.translate(wall.x, wall.y);
    ctx.fillStyle = '#6b4a26';
    ctx.fillRect(-26, -26, 52, 52);
    ctx.fillStyle = '#8a6132';
    for (let i = 0; i < 4; i++) ctx.fillRect(-24 + i * 13, -24, 10, 48);
    ctx.strokeStyle = '#4a3016';
    ctx.lineWidth = 2;
    ctx.strokeRect(-26, -26, 52, 52);
    ctx.restore();
    if (wall.hp < CFG.WALL_HEALTH) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(wall.x - 26, wall.y - 36, 52, 5);
      ctx.fillStyle = '#ffb347';
      ctx.fillRect(wall.x - 26, wall.y - 36, 52 * (wall.hp / CFG.WALL_HEALTH), 5);
    }
  }
}

// ---- creatures ---------------------------------------------------------------

function drawWolves(ctx, game) {
  for (const w of game.wolves) {
    const dir = game.player.x >= w.x ? 1 : -1;
    const bob = Math.sin(game.time * 8 + w.phase) * 2;
    ctx.save();
    ctx.translate(w.x, w.y + bob);
    ctx.scale(dir, 1);
    ctx.fillStyle = w.hitFlash > 0 ? '#8a7a9a' : '#3a3348';
    // Tail, body, head, ears.
    ctx.beginPath();
    ctx.moveTo(-18, -4); ctx.quadraticCurveTo(-34, -12, -30, 2); ctx.quadraticCurveTo(-22, 2, -18, 4);
    ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, 0, 22, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(20, -6, 10, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(14, -13); ctx.lineTo(17, -22); ctx.lineTo(21, -13);
    ctx.moveTo(22, -14); ctx.lineTo(26, -22); ctx.lineTo(28, -12);
    ctx.fill();
    ctx.beginPath(); ctx.moveTo(29, -8); ctx.lineTo(36, -5); ctx.lineTo(29, -2); ctx.fill();
    // Legs.
    ctx.strokeStyle = w.hitFlash > 0 ? '#8a7a9a' : '#3a3348';
    ctx.lineWidth = 4;
    const step = Math.sin(game.time * 10 + w.phase) * 4;
    ctx.beginPath();
    ctx.moveTo(-12, 8); ctx.lineTo(-12 + step, 16);
    ctx.moveTo(10, 8); ctx.lineTo(10 - step, 16);
    ctx.stroke();
    // Eyes glow in the dark.
    ctx.fillStyle = '#ff5340';
    ctx.beginPath(); ctx.arc(23, -8, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    if (w.hp < w.maxHp) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(w.x - 20, w.y - 32, 40, 5);
      ctx.fillStyle = '#ff6b5e';
      ctx.fillRect(w.x - 20, w.y - 32, 40 * (w.hp / w.maxHp), 5);
    }
  }
}

function drawPlayer(ctx, game) {
  const p = game.player;
  const t = game.time;
  const bob = p.moving ? Math.abs(Math.sin(p.walkPhase)) * 3 : Math.sin(t * 2) * 1.2;
  ctx.save();
  ctx.translate(p.x, p.y - bob);
  ctx.scale(p.facing, 1);
  // Legs.
  ctx.strokeStyle = '#3a2c1c';
  ctx.lineWidth = 5;
  const step = p.moving ? Math.sin(p.walkPhase) * 6 : 0;
  ctx.beginPath();
  ctx.moveTo(-4, 8); ctx.lineTo(-4 + step, 18);
  ctx.moveTo(4, 8); ctx.lineTo(4 - step, 18);
  ctx.stroke();
  // Cloak.
  ctx.fillStyle = '#2e5230';
  ctx.beginPath();
  ctx.moveTo(-13, 16);
  ctx.quadraticCurveTo(-16, -8, -8, -14);
  ctx.lineTo(8, -14);
  ctx.quadraticCurveTo(16, -8, 13, 16);
  ctx.closePath();
  ctx.fill();
  // Hood and face.
  ctx.fillStyle = '#24401f';
  ctx.beginPath(); ctx.arc(0, -16, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8c9a0';
  ctx.beginPath(); ctx.arc(3, -15, 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1d2b1a';
  ctx.beginPath(); ctx.arc(4, -16, 2, 0, Math.PI * 2); ctx.fill();
  // Lantern in the off hand.
  ctx.strokeStyle = '#6b5a34';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-10, -4); ctx.lineTo(-18, 4); ctx.stroke();
  ctx.fillStyle = '#ffe27a';
  ctx.beginPath(); ctx.arc(-18, 8, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // The axe, sweeping in an arc while the swing lasts.
  if (p.swing > 0) {
    const prog = 1 - p.swing / CFG.AXE_SWING_SECONDS;
    const a0 = p.swingAngle - 1.1 + prog * 2.2;
    const hx = p.x + Math.cos(a0) * 34;
    const hy = p.y - 6 + Math.sin(a0) * 34;
    ctx.strokeStyle = '#8a6132';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(p.x, p.y - 6); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.fillStyle = '#c8ccd2';
    ctx.beginPath(); ctx.arc(hx, hy, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255, 240, 180, 0.7)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(p.x, p.y - 6, 46, a0 - 0.5, a0 + 0.3); ctx.stroke();
  }
  // Torch flame while it burns.
  if (game.time < p.torchUntil) {
    const fl = 1 + Math.sin(t * 11) * 0.2;
    ctx.fillStyle = '#ff9a2e';
    ctx.beginPath();
    ctx.moveTo(p.x + 16, p.y - 26 * fl);
    ctx.quadraticCurveTo(p.x + 22, p.y - 12, p.x + 16, p.y - 6);
    ctx.quadraticCurveTo(p.x + 10, p.y - 12, p.x + 16, p.y - 26 * fl);
    ctx.fill();
  }
}

// ---- particles -----------------------------------------------------------------

function drawParticles(ctx, game) {
  for (const pt of game.particles) {
    ctx.globalAlpha = Math.max(0, pt.life);
    ctx.fillStyle = pt.color;
    if (pt.kind === 'leaf') {
      ctx.save();
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rot);
      ctx.fillRect(-3, -1.5, 6, 3);
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

// ---- night and firelight ---------------------------------------------------------

function drawNight(ctx, game) {
  const dark = darknessOf(game.dayFrac);
  if (dark <= 0.01) return;
  const lc = lightCanvas.getContext('2d');
  lc.clearRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
  lc.globalCompositeOperation = 'source-over';
  lc.fillStyle = `rgba(8, 12, 34, ${dark})`;
  lc.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
  lc.globalCompositeOperation = 'destination-out';
  const punch = (sx, sy, r) => {
    const g = lc.createRadialGradient(sx, sy, 8, sx, sy, r);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(0.7, 'rgba(0,0,0,0.85)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    lc.fillStyle = g;
    lc.beginPath(); lc.arc(sx, sy, r, 0, Math.PI * 2); lc.fill();
  };
  const { camera, player } = game;
  punch(player.x - camera.x, player.y - camera.y, 130);
  if (game.time < player.torchUntil) punch(player.x - camera.x, player.y - camera.y, CFG.TORCH_LIGHT_RADIUS);
  for (const f of game.campfires) {
    if (f.lit) punch(f.x - camera.x, f.y - camera.y, CFG.CAMPFIRE_LIGHT_RADIUS + Math.sin(game.time * 7) * 12);
  }
  ctx.drawImage(lightCanvas, 0, 0);
}

// ---- floating combat text ----------------------------------------------------------

function drawFloaters(ctx, game) {
  ctx.textAlign = 'center';
  ctx.font = 'bold 15px Georgia';
  for (const f of game.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.t);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x - game.camera.x, f.y - game.camera.y - f.t * 34);
  }
  ctx.globalAlpha = 1;
}

// ---- HUD ----------------------------------------------------------------------------

function bar(ctx, x, y, w, h, frac, fill, label, value) {
  ctx.fillStyle = 'rgba(10, 14, 8, 0.72)';
  ctx.fillRect(x - 30, y - 4, w + 96, h + 8);
  ctx.fillStyle = '#e8d9a0';
  ctx.font = 'bold 12px Georgia';
  ctx.textAlign = 'left';
  ctx.fillText(label, x - 26, y + h - 1);
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(x + 52, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x + 52, y, w * Math.max(0, Math.min(1, frac)), h);
  ctx.strokeStyle = '#6b5a34';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 52, y, w, h);
  ctx.fillStyle = '#fff';
  ctx.font = '11px Georgia';
  ctx.textAlign = 'right';
  ctx.fillText(String(Math.ceil(value)), x + 52 + w - 4, y + h - 2);
}

function drawHud(ctx, game) {
  const p = game.player;
  ctx.textAlign = 'left';
  bar(ctx, 24, 20, 150, 14, p.health / CFG.PLAYER_MAX_HEALTH, '#c94f4f', '❤ Health', p.health);
  bar(ctx, 24, 46, 150, 14, p.hunger / CFG.PLAYER_MAX_HUNGER, '#e8a33d', '🍖 Hunger', p.hunger);
  bar(ctx, 24, 72, 150, 14, p.warmth / CFG.PLAYER_MAX_WARMTH, '#6fb3d8', '🔥 Warmth', p.warmth);

  // Day dial: a sun/moon arc over the vale.
  const cx = CFG.VIEW_W / 2;
  ctx.fillStyle = 'rgba(10, 14, 8, 0.72)';
  ctx.beginPath(); ctx.arc(cx, 44, 30, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#6b5a34';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, 44, 30, 0, Math.PI * 2); ctx.stroke();
  const a = Math.PI * (1 - game.dayFrac);
  const ox = cx + Math.cos(a) * 21;
  const oy = 44 - Math.sin(a) * 21;
  ctx.fillStyle = game.isNight ? '#e8e2c8' : '#ffd76a';
  ctx.beginPath(); ctx.arc(ox, oy, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8d9a0';
  ctx.font = 'bold 15px Georgia';
  ctx.textAlign = 'center';
  const phase = game.isNight ? 'Night' : game.dayFrac < 0.2 ? 'Morning' : game.dayFrac < 0.45 ? 'Midday' : 'Dusk';
  ctx.fillText(`Day ${game.day} — ${phase}`, cx, 92);
  ctx.font = '12px Georgia';
  ctx.fillStyle = '#b9a86f';
  ctx.fillText(`Survive ${CFG.DAYS_TO_WIN} days · wolves slain: ${game.kills}`, cx, 110);

  // Objective, top right.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#e8d9a0';
  ctx.font = 'bold 13px Georgia';
  const obj = game.day === 1 && !game.isNight
    ? 'Gather wood, stone & berries'
    : game.isNight
      ? 'Night: stay by the fire — wolves hunt'
      : 'Build, eat, and ready for the night';
  ctx.fillText(obj, CFG.VIEW_W - 24, 30);
  ctx.font = '12px Georgia';
  ctx.fillStyle = '#b9a86f';
  ctx.fillText('Click a tree, rock or bush to gather', CFG.VIEW_W - 24, 48);

  // Inventory bar.
  const items = ['wood', 'stone', 'fiber', 'berry', 'meat', 'pelt', 'torch'];
  const slotW = 62;
  const bx = (CFG.VIEW_W - items.length * slotW) / 2;
  const by = CFG.VIEW_H - 58;
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const x = bx + i * slotW;
    ctx.fillStyle = 'rgba(10, 14, 8, 0.78)';
    ctx.fillRect(x + 2, by, slotW - 4, 48);
    ctx.strokeStyle = '#6b5a34';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 2, by, slotW - 4, 48);
    drawItemIcon(ctx, item, x + slotW / 2, by + 16);
    ctx.fillStyle = '#e8d9a0';
    ctx.font = '11px Georgia';
    ctx.textAlign = 'center';
    ctx.fillText(ITEM_NAMES[item], x + slotW / 2, by + 32);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px Georgia';
    ctx.fillText(String(game.inventory[item] ?? 0), x + slotW / 2, by + 45);
  }

  // Craft hints.
  ctx.fillStyle = '#e8d9a0';
  ctx.font = '12px Georgia';
  ctx.textAlign = 'center';
  const hints = RECIPES.map((r) => {
    const afford = Object.entries(r.cost).every(([k, n]) => (game.inventory[k] ?? 0) >= n);
    const cost = Object.entries(r.cost).map(([k, n]) => `${n} ${ITEM_NAMES[k]}`).join(' + ');
    return `[${r.key}] ${r.name} (${cost})${afford ? '' : ' — need more'}`;
  }).join('    ');
  ctx.fillText(`${hints}     [Q] Eat berry     [C] Recipes`, CFG.VIEW_W / 2, CFG.VIEW_H - 66);

  if (game.craftOpen) drawCraftPanel(ctx, game);

  // Centre message banner.
  if (game.message && game.message.t > 0) {
    ctx.globalAlpha = Math.min(1, game.message.t);
    ctx.fillStyle = 'rgba(10, 14, 8, 0.8)';
    const w = ctx.measureText(game.message.text).width + 44;
    ctx.fillRect((CFG.VIEW_W - w) / 2, 140, w, 40);
    ctx.strokeStyle = '#6b5a34';
    ctx.strokeRect((CFG.VIEW_W - w) / 2, 140, w, 40);
    ctx.fillStyle = '#e8d9a0';
    ctx.font = 'bold 17px Georgia';
    ctx.textAlign = 'center';
    ctx.fillText(game.message.text, CFG.VIEW_W / 2, 166);
    ctx.globalAlpha = 1;
  }

  // Crosshair ring at the mouse.
  if (game.input.mouse.inside && game.state === 'playing') {
    ctx.strokeStyle = 'rgba(232, 217, 160, 0.8)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(game.input.mouse.x, game.input.mouse.y, 10, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawItemIcon(ctx, item, x, y) {
  ctx.fillStyle = ITEM_COLORS[item];
  if (item === 'wood') { ctx.fillRect(x - 9, y - 3, 18, 6); ctx.fillStyle = '#8a6132'; ctx.fillRect(x - 9, y - 3, 4, 6); }
  else if (item === 'stone') { ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill(); }
  else if (item === 'fiber') {
    ctx.strokeStyle = ITEM_COLORS[item]; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - 6, y + 5); ctx.lineTo(x - 6, y - 6); ctx.moveTo(x, y + 5); ctx.lineTo(x, y - 8); ctx.moveTo(x + 6, y + 5); ctx.lineTo(x + 6, y - 6); ctx.stroke();
  }
  else if (item === 'berry') {
    ctx.fillStyle = '#c94f6d';
    ctx.beginPath(); ctx.arc(x - 4, y, 4, 0, Math.PI * 2); ctx.arc(x + 4, y, 4, 0, Math.PI * 2); ctx.fill();
  }
  else if (item === 'meat') { ctx.fillStyle = '#b0563a'; ctx.beginPath(); ctx.ellipse(x, y, 8, 5, 0.4, 0, Math.PI * 2); ctx.fill(); }
  else if (item === 'pelt') { ctx.fillStyle = '#5d5a70'; ctx.beginPath(); ctx.ellipse(x, y, 9, 6, 0, 0, Math.PI * 2); ctx.fill(); }
  else if (item === 'torch') {
    ctx.strokeStyle = '#8a6132'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, y + 7); ctx.lineTo(x, y - 2); ctx.stroke();
    ctx.fillStyle = '#ff9a2e'; ctx.beginPath(); ctx.arc(x, y - 5, 4, 0, Math.PI * 2); ctx.fill();
  }
}

function drawCraftPanel(ctx, game) {
  const w = 460;
  const h = 34 + RECIPES.length * 44;
  const x = (CFG.VIEW_W - w) / 2;
  const y = 190;
  ctx.fillStyle = 'rgba(12, 16, 9, 0.92)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#6b5a34';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = '#e8d9a0';
  ctx.font = 'bold 15px Georgia';
  ctx.textAlign = 'center';
  ctx.fillText('Crafting — gather, then build', CFG.VIEW_W / 2, y + 24);
  RECIPES.forEach((r, i) => {
    const ry = y + 40 + i * 44;
    const afford = Object.entries(r.cost).every(([k, n]) => (game.inventory[k] ?? 0) >= n);
    ctx.fillStyle = afford ? '#e8d9a0' : '#8a7f5a';
    ctx.font = 'bold 13px Georgia';
    ctx.textAlign = 'left';
    ctx.fillText(`[${r.key}] ${r.name}`, x + 16, ry + 12);
    ctx.font = '12px Georgia';
    ctx.fillStyle = '#b9a86f';
    const cost = Object.entries(r.cost).map(([k, n]) => `${n} ${ITEM_NAMES[k]}`).join(' + ');
    ctx.fillText(`${cost} — ${r.hint}`, x + 16, ry + 28);
    ctx.textAlign = 'right';
    ctx.fillStyle = afford ? '#7fae5a' : '#8a6a5a';
    ctx.fillText(afford ? 'READY' : 'need more', x + w - 16, ry + 12);
  });
}

// ---- screens ---------------------------------------------------------------------

function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(8, 12, 6, 0.62)';
  ctx.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e8d9a0';
  ctx.font = 'bold 64px Georgia';
  ctx.fillText('ASHWOOD VALE', CFG.VIEW_W / 2, 250);
  ctx.fillStyle = '#b9a86f';
  ctx.font = 'italic 20px Georgia';
  ctx.fillText('A survival game — gather by day, endure the wolves by night', CFG.VIEW_W / 2, 292);
  ctx.fillStyle = '#e8e2c8';
  ctx.font = '15px Georgia';
  const lines = [
    'Chop ash trees, mine stone, pick berries and fiber.',
    'Craft a campfire, a torch and log walls — fire keeps the wolves back.',
    'Eat to keep hunger away. Survive 3 days to win the vale.',
    '',
    'WASD move · Click / Space swing axe · 1 campfire · 2 torch · 3 wall · Q eat · C recipes',
  ];
  lines.forEach((l, i) => ctx.fillText(l, CFG.VIEW_W / 2, 350 + i * 26));
  const pulse = 0.6 + Math.sin(game.time * 3) * 0.4;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 22px Georgia';
  ctx.fillText('— Click to begin —', CFG.VIEW_W / 2, 540);
  ctx.globalAlpha = 1;
}

function drawPaused(ctx, game) {
  ctx.fillStyle = 'rgba(8, 12, 6, 0.6)';
  ctx.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
  ctx.fillStyle = '#e8d9a0';
  ctx.font = 'bold 40px Georgia';
  ctx.textAlign = 'center';
  ctx.fillText('Paused', CFG.VIEW_W / 2, CFG.VIEW_H / 2 - 10);
  ctx.font = '16px Georgia';
  ctx.fillText('Press P to return to the vale', CFG.VIEW_W / 2, CFG.VIEW_H / 2 + 28);
}

function drawEnd(ctx, game, won) {
  ctx.fillStyle = won ? 'rgba(20, 34, 14, 0.72)' : 'rgba(26, 8, 6, 0.72)';
  ctx.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#ffd76a' : '#ff8a7a';
  ctx.font = 'bold 52px Georgia';
  ctx.fillText(won ? 'YOU SURVIVED THE VALE' : 'THE VALE CLAIMS YOU', CFG.VIEW_W / 2, 300);
  ctx.fillStyle = '#e8e2c8';
  ctx.font = '18px Georgia';
  const nights = game.day - 1;
  ctx.fillText(
    won
      ? `Three days and three nights — the fire never went out. Wolves slain: ${game.kills}.`
      : `You fell on day ${game.day} after ${nights} night${nights === 1 ? '' : 's'}. Wolves slain: ${game.kills}.`,
    CFG.VIEW_W / 2, 350,
  );
  ctx.fillStyle = '#b9a86f';
  ctx.font = '16px Georgia';
  ctx.fillText('Press R to play again', CFG.VIEW_W / 2, 400);
}
