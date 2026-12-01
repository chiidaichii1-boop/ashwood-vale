// Ashwood Vale — the world itself: the vale floor, its pond, and every node the
// survivor can gather from. generateWorld grows the same vale from a seed; nodes
// carry hit points so chopping, mining and picking all feel like work, not clicks.

import { CFG } from './config.js';
import { makeRng } from './random.js';

const MARGIN = 90;

function scatter(rng, count, minX, maxX, minY, maxY, minGap, placed) {
  const out = [];
  let guard = 0;
  while (out.length < count && guard < count * 40) {
    guard++;
    const x = rng.range(minX, maxX);
    const y = rng.range(minY, maxY);
    const clear = [...placed, ...out].every((p) => {
      const dx = p.x - x;
      const dy = p.y - y;
      return dx * dx + dy * dy > minGap * minGap;
    });
    if (clear) out.push({ x, y });
  }
  return out;
}

export function generateWorld(seed) {
  const rng = makeRng(seed);
  const placed = [];
  const pond = { x: CFG.WORLD_W * 0.72, y: CFG.WORLD_H * 0.68, rx: 230, ry: 150 };

  const trees = scatter(rng, 64, MARGIN, CFG.WORLD_W - MARGIN, MARGIN, CFG.WORLD_H - MARGIN, 95, placed)
    .map((p) => ({
      ...p, kind: 'tree', hp: CFG.TREE_HITS, maxHp: CFG.TREE_HITS,
      size: rng.range(0.85, 1.3), sway: rng.range(0, Math.PI * 2),
      tint: rng.pick(['#2c4a26', '#33552b', '#274423']),
    }));
  placed.push(...trees);
  const rocks = scatter(rng, 26, MARGIN, CFG.WORLD_W - MARGIN, MARGIN, CFG.WORLD_H - MARGIN, 110, placed)
    .map((p) => ({
      ...p, kind: 'rock', hp: CFG.ROCK_HITS, maxHp: CFG.ROCK_HITS,
      size: rng.range(0.8, 1.35), tint: rng.pick(['#8d939c', '#7d838d', '#9aa0a8']),
    }));
  placed.push(...rocks);
  const bushes = scatter(rng, 22, MARGIN, CFG.WORLD_W - MARGIN, MARGIN, CFG.WORLD_H - MARGIN, 120, placed)
    .map((p) => ({
      ...p, kind: 'bush', hp: 1, maxHp: 1, berries: CFG.BUSH_BERRIES,
      size: rng.range(0.9, 1.25), tint: '#3d6b2f',
    }));
  placed.push(...bushes);
  const fibers = scatter(rng, 20, MARGIN, CFG.WORLD_W - MARGIN, MARGIN, CFG.WORLD_H - MARGIN, 110, placed)
    .map((p) => ({
      ...p, kind: 'fiber', hp: 1, maxHp: 1, size: rng.range(0.9, 1.3),
    }));
  placed.push(...fibers);
  const flowers = scatter(rng, 46, MARGIN, CFG.WORLD_W - MARGIN, MARGIN, CFG.WORLD_H - MARGIN, 70, placed)
    .map((p) => ({ ...p, color: rng.pick(['#d8b45a', '#c97e9a', '#e8e2c8', '#9a7fc9']) }));
  const grassTufts = [];
  for (let i = 0; i < 420; i++) {
    grassTufts.push({ x: rng.range(30, CFG.WORLD_W - 30), y: rng.range(30, CFG.WORLD_H - 30), s: rng.range(0.6, 1.4) });
  }
  const stumps = [];

  return {
    seed, pond, trees, rocks, bushes, fibers, flowers, grassTufts, stumps,
    nodes() { return [...this.trees, ...this.rocks, ...this.bushes, ...this.fibers]; },
  };
}

// The nearest gatherable node to (x, y) within maxDist, or null.
export function nearestNode(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist * maxDist;
  for (const n of world.nodes()) {
    const dx = n.x - x;
    const dy = n.y - y;
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = n; }
  }
  return best;
}

// A node the axe just felled leaves something behind: a stump for a tree.
export function fellNode(world, node) {
  if (node.kind === 'tree') {
    world.trees = world.trees.filter((t) => t !== node);
    world.stumps.push({ x: node.x, y: node.y, size: node.size });
  } else if (node.kind === 'rock') {
    world.rocks = world.rocks.filter((r) => r !== node);
  } else if (node.kind === 'bush') {
    world.bushes = world.bushes.filter((b) => b !== node);
  } else if (node.kind === 'fiber') {
    world.fibers = world.fibers.filter((f) => f !== node);
  }
}

// Berry bushes grow back after a while; call once a second with the elapsed day time.
export function regrowBushes(world, rng, dtSeconds) {
  if (world.bushes.length >= 22) return;
  world._bushTimer = (world._bushTimer ?? 0) + dtSeconds;
  if (world._bushTimer > 45) {
    world._bushTimer = 0;
    const p = scatter(rng, 1, MARGIN, CFG.WORLD_W - MARGIN, MARGIN, CFG.WORLD_H - MARGIN, 120, world.nodes())[0];
    if (p) world.bushes.push({ ...p, kind: 'bush', hp: 1, maxHp: 1, berries: CFG.BUSH_BERRIES, size: 1, tint: '#3d6b2f' });
  }
}
