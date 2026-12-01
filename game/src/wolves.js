// Ashwood Vale — the night threat: shadow wolves. They slip out of the treeline
// after dark, circle the survivor, and lunge. Lit campfires hold them at bay and
// log walls block them; a dead wolf leaves a pelt and meat behind.

import { CFG } from './config.js';
import { hurtPlayer } from './player.js';

export function createWolf(x, y, day) {
  return {
    x, y, r: 15,
    hp: CFG.WOLF_HEALTH + (day - 1) * 12,
    maxHp: CFG.WOLF_HEALTH + (day - 1) * 12,
    speed: CFG.WOLF_SPEED + (day - 1) * 6,
    state: 'stalk', // stalk: circle at range; lunge: close in; bite: on the player
    biteTimer: 0, lungeTimer: 0,
    phase: Math.random() * Math.PI * 2,
    dead: false, hitFlash: 0,
  };
}

// How many wolves the night brings: two, plus one more each day, at most six.
export function wolvesForNight(day) {
  return Math.min(6, 1 + day);
}

// Pick spawn points on a ring around the player, just out of the firelight.
export function spawnNightWolves(game, day) {
  const count = wolvesForNight(day);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + game.rng.next() * 0.7;
    const dist = 520 + game.rng.next() * 160;
    const x = Math.max(40, Math.min(CFG.WORLD_W - 40, game.player.x + Math.cos(a) * dist));
    const y = Math.max(40, Math.min(CFG.WORLD_H - 40, game.player.y + Math.sin(a) * dist));
    game.wolves.push(createWolf(x, y, day));
  }
}

function distToFire(x, y, campfires) {
  let best = Infinity;
  for (const f of campfires) {
    const d = Math.hypot(f.x - x, f.y - y);
    if (d < best) best = d;
  }
  return best;
}

export function updateWolves(game, dt) {
  const { player, campfires, walls } = game;
  for (const w of game.wolves) {
    if (w.dead) continue;
    if (w.hitFlash > 0) w.hitFlash -= dt;
    if (w.biteTimer > 0) w.biteTimer -= dt;
    const dx = player.x - w.x;
    const dy = player.y - w.y;
    const d = Math.hypot(dx, dy) || 1;
    const fireD = distToFire(w.x, w.y, campfires);

    if (w.state === 'stalk') {
      // Circle the survivor at ~170px, drifting closer when the fire is far away.
      w.phase += dt * 0.7;
      const want = fireD > CFG.CAMPFIRE_WOLF_KEEP_OUT + 40 ? 150 : 230;
      const tx = player.x + Math.cos(w.phase) * want;
      const ty = player.y + Math.sin(w.phase) * want;
      w.x += (tx - w.x) * dt * 0.9;
      w.y += (ty - w.y) * dt * 0.9;
      w.lungeTimer += dt;
      if (w.lungeTimer > 2.4 + w.phase % 1.2 && d < 260 && fireD > CFG.CAMPFIRE_WOLF_KEEP_OUT) {
        w.state = 'lunge';
        w.lungeTimer = 0;
      }
    } else if (w.state === 'lunge') {
      const sp = w.speed * 1.35;
      w.x += (dx / d) * sp * dt;
      w.y += (dy / d) * sp * dt;
      if (d < player.r + w.r + 4) {
        w.state = 'bite';
        w.biteTimer = CFG.WOLF_BITE_COOLDOWN;
      } else if (d > 420 || fireD < CFG.CAMPFIRE_WOLF_KEEP_OUT) {
        w.state = 'stalk';
      }
    } else if (w.state === 'bite') {
      // Locked on: bite on the cooldown, then back off to stalk.
      if (w.biteTimer <= 0) {
        hurtPlayer(player, CFG.WOLF_DAMAGE);
        game.floaters.push({ x: player.x, y: player.y - 30, text: `-${CFG.WOLF_DAMAGE}`, color: '#ff6b5e', t: 0 });
        game.sfx.hurt();
        w.biteTimer = CFG.WOLF_BITE_COOLDOWN;
        w.state = 'stalk';
        w.lungeTimer = -1.2; // brief breather before the next lunge
        w.x -= (dx / d) * 26;
        w.y -= (dy / d) * 26;
      }
    }

    // Log walls are solid: a wolf shoves against one instead of passing through.
    for (const wall of walls) {
      const rr = CFG.WALL_RADIUS + w.r - 2;
      const wx = w.x - wall.x;
      const wy = w.y - wall.y;
      const wd = Math.hypot(wx, wy);
      if (wd > 0.01 && wd < rr) {
        w.x = wall.x + (wx / wd) * rr;
        w.y = wall.y + (wy / wd) * rr;
        if (wall.hp > 0 && w.state === 'lunge') {
          wall.hp -= 26 * dt;
          wall.hitFlash = 0.15;
          if (wall.hp <= 0) {
            game.floaters.push({ x: wall.x, y: wall.y - 24, text: 'Wall broken!', color: '#ffb347', t: 0 });
          }
        }
      }
    }
    w.x = Math.max(30, Math.min(CFG.WORLD_W - 30, w.x));
    w.y = Math.max(30, Math.min(CFG.WORLD_H - 30, w.y));
  }
  game.wolves = game.wolves.filter((w) => !w.dead);
  game.walls = game.walls.filter((w) => w.hp > 0);
}

// The axe connects with a wolf: damage, knockback, and a pelt + meat when it falls.
export function damageWolf(game, wolf, amount, fromX, fromY) {
  wolf.hp -= amount;
  wolf.hitFlash = 0.18;
  const d = Math.hypot(wolf.x - fromX, wolf.y - fromY) || 1;
  wolf.x += ((wolf.x - fromX) / d) * 26;
  wolf.y += ((wolf.y - fromY) / d) * 26;
  game.floaters.push({ x: wolf.x, y: wolf.y - 26, text: `-${amount}`, color: '#ffd76a', t: 0 });
  game.sfx.chop();
  if (wolf.hp <= 0) {
    wolf.dead = true;
    game.inventory.meat += CFG.WOLF_MEAT_DROP;
    game.inventory.pelt += CFG.WOLF_PELT_DROP;
    game.floaters.push({ x: wolf.x, y: wolf.y - 44, text: '+1 Meat  +1 Pelt', color: '#e8d9a0', t: 0 });
    game.sfx.pickup();
    game.kills++;
  }
}
