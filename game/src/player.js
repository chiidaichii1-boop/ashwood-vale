// Ashwood Vale — the survivor: movement, the axe swing, and the three gauges
// (health, hunger, warmth) that the vale wears down and the player must feed.

import { CFG } from './config.js';

export function createPlayer(x, y) {
  return {
    x, y, r: CFG.PLAYER_RADIUS,
    vx: 0, vy: 0, facing: 1, // 1 right, -1 left
    moving: false, walkPhase: 0,
    health: CFG.PLAYER_MAX_HEALTH,
    hunger: CFG.PLAYER_MAX_HUNGER,
    warmth: CFG.PLAYER_MAX_WARMTH,
    swing: 0, swingAngle: 0, swingHitDone: true,
    torchUntil: 0, // game time until which a lit torch burns
    hurtFlash: 0, // seconds of red vignette left
    dead: false,
  };
}

// Step the player: WASD/arrows move, the world edge and solid nodes push back.
export function updatePlayer(player, input, dt, world) {
  if (player.dead) return;
  let mx = (input.keys.has('KeyD') || input.keys.has('ArrowRight') ? 1 : 0)
    - (input.keys.has('KeyA') || input.keys.has('ArrowLeft') ? 1 : 0);
  let my = (input.keys.has('KeyS') || input.keys.has('ArrowDown') ? 1 : 0)
    - (input.keys.has('KeyW') || input.keys.has('ArrowUp') ? 1 : 0);
  const len = Math.hypot(mx, my);
  if (len > 0) { mx /= len; my /= len; }
  player.moving = len > 0;
  if (mx !== 0) player.facing = mx > 0 ? 1 : -1;
  player.x += mx * CFG.PLAYER_SPEED * dt;
  player.y += my * CFG.PLAYER_SPEED * dt;
  player.x = Math.max(28, Math.min(CFG.WORLD_W - 28, player.x));
  player.y = Math.max(28, Math.min(CFG.WORLD_H - 28, player.y));
  if (player.moving) player.walkPhase += dt * 10;

  // Solid trunks and boulders push the survivor out of their circle.
  for (const n of [...world.trees, ...world.rocks]) {
    const rr = (n.kind === 'tree' ? 16 : 22) * (n.size ?? 1) + player.r - 4;
    const dx = player.x - n.x;
    const dy = player.y - n.y;
    const d = Math.hypot(dx, dy);
    if (d > 0.01 && d < rr) {
      player.x = n.x + (dx / d) * rr;
      player.y = n.y + (dy / d) * rr;
    }
  }
  if (player.swing > 0) player.swing -= dt;
  if (player.hurtFlash > 0) player.hurtFlash -= dt;
}

// Begin an axe swing toward a world point; the hit itself lands in tryAxeHit.
export function startSwing(player, targetX, targetY) {
  if (player.swing > 0 || player.dead) return false;
  player.swing = CFG.AXE_SWING_SECONDS;
  player.swingAngle = Math.atan2(targetY - player.y, targetX - player.x);
  player.swingHitDone = false;
  return true;
}

export function swingProgress(player) {
  if (player.swing <= 0) return 0;
  return 1 - player.swing / CFG.AXE_SWING_SECONDS;
}

// Hunger, warmth and slow healing, ticked once per frame by the game loop.
export function drainNeeds(player, dt, isNight, nearFire) {
  if (player.dead) return;
  player.hunger = Math.max(0, player.hunger - (100 / CFG.HUNGER_DRAIN_SECONDS) * dt);
  if (isNight) {
    if (nearFire) player.warmth = Math.min(CFG.PLAYER_MAX_WARMTH, player.warmth + 6 * dt);
    else player.warmth = Math.max(0, player.warmth - (100 / CFG.WARMTH_NIGHT_DRAIN_SECONDS) * dt);
  } else {
    player.warmth = Math.min(CFG.PLAYER_MAX_WARMTH, player.warmth + 2.5 * dt);
  }
  if (player.hunger <= 0) player.health -= CFG.STARVE_DAMAGE_PER_SECOND * dt;
  if (player.warmth <= 0) player.health -= CFG.FREEZE_DAMAGE_PER_SECOND * dt;
  if (player.hunger > 60 && player.warmth > 40 && player.health > 0) {
    player.health = Math.min(CFG.PLAYER_MAX_HEALTH, player.health + CFG.REGEN_PER_SECOND * dt);
  }
  if (player.health <= 0) { player.health = 0; player.dead = true; }
}

export function hurtPlayer(player, amount) {
  if (player.dead) return;
  player.health -= amount;
  player.hurtFlash = 0.45;
  if (player.health <= 0) { player.health = 0; player.dead = true; }
}
