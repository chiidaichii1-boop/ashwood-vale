// Ashwood Vale — the game itself: the loop, the day-night clock, the axe, and the
// rules that turn gathering into survival. It wires input, player, wolves,
// crafting and rendering together and owns the win/lose state.

import { CFG } from './config.js';
import { mulberry32 } from './random.js';
import { generateWorld, nearestNode, fellNode, regrowBushes } from './world.js';
import { createPlayer, updatePlayer, startSwing, swingProgress, drainNeeds } from './player.js';
import { spawnNightWolves, updateWolves, damageWolf } from './wolves.js';
import { createInventory, craftStructure, eatItem, nearCampfire } from './crafting.js';
import { createInput, endFrame } from './input.js';
import { render, darknessOf } from './render.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

const SEED = 20261130;

const game = {
  time: 0, // seconds since the run began (frozen in shot mode)
  day: 1,
  dayFrac: 0.25, // start mid-morning so the first minutes are safe
  isNight: false,
  nightSpawned: false,
  state: shot ? 'playing' : 'title',
  frozen: Boolean(shot),
  world: generateWorld(SEED),
  player: createPlayer(1100, 850),
  inventory: createInventory(),
  campfires: [],
  walls: [],
  wolves: [],
  floaters: [],
  particles: [],
  kills: 0,
  craftOpen: false,
  message: null,
  rng: mulberry32(SEED + 999),
  sfx,
  input: null,
  camera: { x: 0, y: 0 },
};

game.input = createInput(canvas);
game.time = game.dayFrac * CFG.DAY_SECONDS;

if (shot) stageShot(Number(shot));

// ---- the loop ------------------------------------------------------------------

let last = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!game.frozen) update(dt);
  else updateCamera();
  render(ctx, game);
  endFrame(game.input);
  requestAnimationFrame(frame);
}

function update(dt) {
  const input = game.input;

  if (game.state === 'title') {
    if (input.clicks.length > 0) {
      sfx.unlock();
      game.state = 'playing';
      showMessage('Gather by day — the wolves come at night');
    }
    // Slow pan over the vale behind the title.
    game.camera.x = 500 + Math.sin(game.time * 0.05) * 200;
    game.camera.y = 400 + Math.cos(game.time * 0.04) * 120;
    game.time += dt;
    return;
  }
  if (game.state === 'paused') {
    if (input.pressed.has('KeyP')) game.state = 'playing';
    return;
  }
  if (game.state === 'over' || game.state === 'won') {
    if (input.pressed.has('KeyR')) restart();
    return;
  }

  // --- playing ---
  game.time += dt;
  const cycle = game.time % CFG.DAY_SECONDS;
  game.dayFrac = cycle / CFG.DAY_SECONDS;
  game.day = Math.floor(game.time / CFG.DAY_SECONDS) + 1;
  const wasNight = game.isNight;
  game.isNight = game.dayFrac >= CFG.DAY_FRACTION;

  if (game.isNight && !wasNight && !game.nightSpawned) {
    game.nightSpawned = true;
    spawnNightWolves(game, game.day);
    showMessage('Night falls — wolves are coming');
    sfx.growl();
  }
  if (!game.isNight && wasNight) {
    game.nightSpawned = false;
    if (game.wolves.length > 0) {
      game.wolves = [];
      showMessage('Dawn breaks — the wolves melt into the trees');
      sfx.daybreak();
    } else {
      showMessage(`Day ${game.day} — the vale is yours again`);
      sfx.daybreak();
    }
  }
  if (game.day > CFG.DAYS_TO_WIN) {
    game.state = 'won';
    sfx.win();
    return;
  }

  if (input.pressed.has('KeyP')) { game.state = 'paused'; return; }
  if (input.pressed.has('KeyM')) sfx.toggleMute();
  if (input.pressed.has('KeyC')) game.craftOpen = !game.craftOpen;
  if (input.pressed.has('Digit1')) craftStructure(game, 'campfire');
  if (input.pressed.has('Digit2')) craftStructure(game, 'torch');
  if (input.pressed.has('Digit3')) craftStructure(game, 'wall');
  if (input.pressed.has('KeyQ')) {
    if (!eatItem(game, 'berry')) eatItem(game, 'meat');
  }

  // The axe: a click swings toward the mouse, Space toward where the survivor faces.
  const p = game.player;
  for (const c of input.clicks) {
    sfx.unlock();
    const wx = c.x + game.camera.x;
    const wy = c.y + game.camera.y;
    startSwing(p, wx, wy);
  }
  if (input.pressed.has('Space')) {
    const wx = p.x + p.facing * 80;
    startSwing(p, wx, p.y);
  }
  if (!p.swingHitDone && swingProgress(p) > 0.45) {
    p.swingHitDone = true;
    axeHit();
  }

  updatePlayer(p, input, dt, game.world);
  drainNeeds(p, dt, game.isNight, nearCampfire(game, p.x, p.y));
  updateWolves(game, dt);
  regrowBushes(game.world, game.rng, dt);
  updateParticles(dt);
  for (const f of game.floaters) f.t += dt * 0.8;
  game.floaters = game.floaters.filter((f) => f.t < 1);
  if (game.message) game.message.t -= dt * 0.45;
  updateCamera();

  if (p.dead) {
    game.state = 'over';
    sfx.lose();
  }
}

// The axe connects: a wolf first, else the nearest gatherable node in reach.
function axeHit() {
  const p = game.player;
  let bestWolf = null;
  let bestD = CFG.AXE_RANGE + 30;
  for (const w of game.wolves) {
    const d = Math.hypot(w.x - p.x, w.y - p.y);
    if (d < bestD) { bestD = d; bestWolf = w; }
  }
  if (bestWolf) {
    damageWolf(game, bestWolf, CFG.AXE_DAMAGE, p.x, p.y);
    return;
  }
  const node = nearestNode(game.world, p.x, p.y, CFG.AXE_RANGE + 26);
  if (!node) return;
  node.hp -= 1;
  sfx.chop();
  spawnChips(node.x, node.y, node.kind);
  if (node.hp > 0) return;
  if (node.kind === 'tree') {
    game.inventory.wood += CFG.TREE_WOOD;
    addFloater(node.x, node.y - 30, `+${CFG.TREE_WOOD} Wood`, '#e8d9a0');
  } else if (node.kind === 'rock') {
    game.inventory.stone += CFG.ROCK_STONE;
    addFloater(node.x, node.y - 30, `+${CFG.ROCK_STONE} Stone`, '#dfe3e8');
  } else if (node.kind === 'bush') {
    game.inventory.berry += node.berries;
    addFloater(node.x, node.y - 30, `+${node.berries} Berries`, '#ff8fa3');
  } else if (node.kind === 'fiber') {
    game.inventory.fiber += CFG.FIBER_YIELD;
    addFloater(node.x, node.y - 30, `+${CFG.FIBER_YIELD} Fiber`, '#8fbf6a');
  }
  sfx.pickup();
  fellNode(game.world, node);
}

function addFloater(x, y, text, color) {
  game.floaters.push({ x, y, text, color, t: 0 });
}

function showMessage(text) {
  game.message = { text, t: 2.2 };
}

// ---- particles: drifting leaves, chop chips, campfire embers --------------------

let leafTimer = 0;
function updateParticles(dt) {
  leafTimer += dt;
  if (leafTimer > 0.4 && game.particles.length < 60) {
    leafTimer = 0;
    const cam = game.camera;
    game.particles.push({
      kind: 'leaf', x: cam.x + Math.random() * CFG.VIEW_W, y: cam.y - 10,
      vx: -14 - Math.random() * 20, vy: 22 + Math.random() * 18,
      rot: Math.random() * Math.PI, life: 1, size: 3,
      color: game.isNight ? '#5a6a8a' : ['#d8b45a', '#c97e4a', '#8fae5a'][Math.floor(Math.random() * 3)],
    });
  }
  for (const f of game.campfires) {
    if (Math.random() < dt * 14) {
      game.particles.push({
        kind: 'ember', x: f.x + (Math.random() - 0.5) * 16, y: f.y - 8,
        vx: (Math.random() - 0.5) * 8, vy: -34 - Math.random() * 22,
        rot: 0, life: 1, size: 2 + Math.random() * 2, color: '#ffb347',
      });
    }
  }
  for (const pt of game.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.rot += dt * 2;
    pt.life -= dt * (pt.kind === 'leaf' ? 0.12 : 0.9);
  }
  game.particles = game.particles.filter((pt) => pt.life > 0 && pt.y < game.camera.y + CFG.VIEW_H + 20);
}

function spawnChips(x, y, kind) {
  const color = kind === 'tree' ? '#a4713a' : kind === 'rock' ? '#9aa0a8' : kind === 'bush' ? '#c94f6d' : '#8fbf6a';
  for (let i = 0; i < 7; i++) {
    game.particles.push({
      kind: 'chip', x, y: y - 6,
      vx: (Math.random() - 0.5) * 120, vy: -30 - Math.random() * 60,
      rot: 0, life: 1, size: 2.5 + Math.random() * 2, color,
    });
  }
}

function updateCamera() {
  const p = game.player;
  const tx = Math.max(0, Math.min(CFG.WORLD_W - CFG.VIEW_W, p.x - CFG.VIEW_W / 2));
  const ty = Math.max(0, Math.min(CFG.WORLD_H - CFG.VIEW_H, p.y - CFG.VIEW_H / 2));
  game.camera.x += (tx - game.camera.x) * 0.12;
  game.camera.y += (ty - game.camera.y) * 0.12;
}

function restart() {
  const fresh = generateWorld(SEED);
  game.world = fresh;
  game.player = createPlayer(1100, 850);
  game.inventory = createInventory();
  game.campfires = [];
  game.walls = [];
  game.wolves = [];
  game.floaters = [];
  game.particles = [];
  game.kills = 0;
  game.craftOpen = false;
  game.message = null;
  game.time = 0.25 * CFG.DAY_SECONDS;
  game.day = 1;
  game.dayFrac = 0.25;
  game.isNight = false;
  game.nightSpawned = false;
  game.state = 'playing';
  showMessage('Gather by day — the wolves come at night');
}

// ---- staged screenshots: ?shot=1..4 ------------------------------------------
// The same game, fast-forwarded to a moment worth showing and held still: the
// render path is identical, only the clock is stopped.

function stageShot(n) {
  const p = game.player;
  const setTime = (day, frac) => {
    game.time = (day - 1) * CFG.DAY_SECONDS + frac * CFG.DAY_SECONDS;
    game.day = day;
    game.dayFrac = frac;
    game.isNight = frac >= CFG.DAY_FRACTION;
  };
  const placePlayerNear = (tx, ty) => {
    p.x = tx; p.y = ty;
    game.camera.x = Math.max(0, Math.min(CFG.WORLD_W - CFG.VIEW_W, tx - CFG.VIEW_W / 2));
    game.camera.y = Math.max(0, Math.min(CFG.WORLD_H - CFG.VIEW_H, ty - CFG.VIEW_H / 2));
  };
  if (n === 1) {
    // Day one, mid-morning: the survivor mid-swing at an ash tree, chips flying.
    setTime(1, 0.28);
    const tree = game.world.trees.reduce((a, b) =>
      (Math.hypot(a.x - 1100, a.y - 850) < Math.hypot(b.x - 1100, b.y - 850) ? a : b));
    placePlayerNear(tree.x - 62, tree.y + 26);
    p.facing = 1;
    p.swing = CFG.AXE_SWING_SECONDS * 0.55;
    p.swingAngle = Math.atan2(tree.y - p.y, tree.x - p.x);
    p.swingHitDone = true;
    game.inventory.wood = 6; game.inventory.stone = 2; game.inventory.berry = 3;
    for (let i = 0; i < 6; i++) {
      game.particles.push({
        kind: 'chip', x: tree.x - 10 + i * 4, y: tree.y - 20 + (i % 3) * 8,
        vx: 0, vy: 0, rot: 0, life: 0.9, size: 3, color: '#a4713a',
      });
    }
    game.floaters.push({ x: tree.x, y: tree.y - 52, text: '+3 Wood', color: '#e8d9a0', t: 0.15 });
  } else if (n === 2) {
    // Night one: campfire lit, torch in hand, three shadow wolves circling the light.
    setTime(1, 0.82);
    placePlayerNear(1300, 900);
    p.torchUntil = game.time + CFG.TORCH_SECONDS;
    game.inventory.torch = 1; // the lit torch in hand
    const fire = { kind: 'campfire', x: p.x + 70, y: p.y + 26, lit: true, flame: 0 };
    game.campfires.push(fire);
    game.inventory.wood = 12; game.inventory.stone = 8; game.inventory.fiber = 4; game.inventory.berry = 5;
    const angles = [0.5, 2.4, 4.2];
    for (const a of angles) {
      game.wolves.push({
        x: p.x + Math.cos(a) * 250, y: p.y + Math.sin(a) * 210, r: 15,
        hp: CFG.WOLF_HEALTH, maxHp: CFG.WOLF_HEALTH, speed: CFG.WOLF_SPEED,
        state: 'stalk', biteTimer: 0, lungeTimer: 0, phase: a, dead: false, hitFlash: 0,
      });
    }
    game.message = { text: 'Night falls — wolves are coming', t: 1 };
    for (let i = 0; i < 8; i++) {
      game.particles.push({
        kind: 'ember', x: fire.x + (i - 4) * 4, y: fire.y - 10 - i * 6,
        vx: 0, vy: 0, rot: 0, life: 0.9 - i * 0.08, size: 2.5, color: '#ffb347',
      });
    }
  } else if (n === 3) {
    // Day two: a camp built — campfire, two log walls — and the crafting panel open.
    setTime(2, 0.35);
    placePlayerNear(1150, 880);
    game.campfires.push({ kind: 'campfire', x: p.x + 70, y: p.y + 26, lit: true, flame: 0 });
    game.walls.push({ kind: 'wall', x: p.x - 90, y: p.y - 40, hp: CFG.WALL_HEALTH, hitFlash: 0 });
    game.walls.push({ kind: 'wall', x: p.x - 90, y: p.y + 60, hp: CFG.WALL_HEALTH, hitFlash: 0 });
    game.inventory.wood = 14; game.inventory.stone = 9; game.inventory.fiber = 6;
    game.inventory.berry = 8; game.inventory.meat = 2; game.inventory.pelt = 1;
    game.craftOpen = true;
  } else {
    // Dawn of day three: the camp held through two nights, pelts to show for it.
    setTime(3, 0.02);
    placePlayerNear(1200, 860);
    game.campfires.push({ kind: 'campfire', x: p.x + 70, y: p.y + 26, lit: true, flame: 0 });
    game.walls.push({ kind: 'wall', x: p.x - 90, y: p.y, hp: 78, hitFlash: 0 });
    game.inventory.wood = 9; game.inventory.stone = 6; game.inventory.berry = 4;
    game.inventory.meat = 3; game.inventory.pelt = 2;
    game.kills = 2;
    game.message = { text: 'Day 3 — one more night', t: 1 };
    game.wolves.push({
      x: p.x + 420, y: p.y - 160, r: 15,
      hp: CFG.WOLF_HEALTH, maxHp: CFG.WOLF_HEALTH, speed: CFG.WOLF_SPEED,
      state: 'stalk', biteTimer: 0, lungeTimer: 0, phase: 1.2, dead: false, hitFlash: 0,
    });
  }
  void darknessOf;
}

updateCamera();
requestAnimationFrame(frame);
