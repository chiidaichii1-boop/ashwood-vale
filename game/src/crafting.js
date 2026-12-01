// Ashwood Vale — gathering into crafting: the inventory, the three recipes, and
// the structures they raise. Gathering feeds crafting, crafting answers the
// night: a campfire's light, a torch to carry, a wall to hide behind.

import { CFG, RECIPES } from './config.js';

export function createInventory() {
  return { wood: 0, stone: 0, fiber: 0, berry: 0, meat: 0, pelt: 0, torch: 0 };
}

export function canCraft(inventory, recipe) {
  return Object.entries(recipe.cost).every(([item, n]) => (inventory[item] ?? 0) >= n);
}

export function payCost(inventory, recipe) {
  for (const [item, n] of Object.entries(recipe.cost)) inventory[item] -= n;
}

// Raise a structure beside the player, paying its recipe. Returns the structure
// or null when the survivor cannot afford it.
export function craftStructure(game, recipeId) {
  const recipe = RECIPES.find((r) => r.id === recipeId);
  if (!recipe || !canCraft(game.inventory, recipe)) return null;
  payCost(game.inventory, recipe);
  const p = game.player;
  const a = p.facing === 1 ? 0 : Math.PI;
  if (recipeId === 'campfire') {
    const fire = { kind: 'campfire', x: p.x + Math.cos(a) * 64, y: p.y + 26, lit: true, flame: 0 };
    game.campfires.push(fire);
    game.floaters.push({ x: fire.x, y: fire.y - 30, text: 'Campfire lit', color: '#ffb347', t: 0 });
    game.sfx.craft();
    return fire;
  }
  if (recipeId === 'torch') {
    game.inventory.torch += 1;
    p.torchUntil = game.time + CFG.TORCH_SECONDS;
    game.floaters.push({ x: p.x, y: p.y - 34, text: 'Torch lit (90s)', color: '#ffb347', t: 0 });
    game.sfx.craft();
    return { kind: 'torch' };
  }
  if (recipeId === 'wall') {
    const wall = { kind: 'wall', x: p.x + Math.cos(a) * 58, y: p.y, hp: CFG.WALL_HEALTH, hitFlash: 0 };
    game.walls.push(wall);
    game.floaters.push({ x: wall.x, y: wall.y - 30, text: 'Log wall raised', color: '#e8d9a0', t: 0 });
    game.sfx.craft();
    return wall;
  }
  return null;
}

// Eat from the pack: berries restore hunger, raw meat restores more at a cost.
export function eatItem(game, item) {
  const p = game.player;
  if (item === 'berry' && game.inventory.berry > 0) {
    game.inventory.berry -= 1;
    p.hunger = Math.min(CFG.PLAYER_MAX_HUNGER, p.hunger + CFG.BERRY_HUNGER);
    game.floaters.push({ x: p.x, y: p.y - 34, text: `+${CFG.BERRY_HUNGER} hunger`, color: '#ff8fa3', t: 0 });
    game.sfx.eat();
    return true;
  }
  if (item === 'meat' && game.inventory.meat > 0) {
    game.inventory.meat -= 1;
    p.hunger = Math.min(CFG.PLAYER_MAX_HUNGER, p.hunger + CFG.MEAT_HUNGER);
    p.health = Math.max(1, p.health - CFG.MEAT_HEALTH_COST);
    game.floaters.push({ x: p.x, y: p.y - 34, text: `+${CFG.MEAT_HUNGER} hunger, raw…`, color: '#ff8fa3', t: 0 });
    game.sfx.eat();
    return true;
  }
  return false;
}

// The campfire's warm radius: is the survivor close enough to a lit fire?
export function nearCampfire(game, x, y) {
  return game.campfires.some((f) => f.lit && Math.hypot(f.x - x, f.y - y) < CFG.CAMPFIRE_WARM_RADIUS);
}
