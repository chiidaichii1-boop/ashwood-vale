// Ashwood Vale — tuning constants. One place for every number the game balances on,
// so a tweak here retunes the whole vale without touching the systems that use it.

export const CFG = {
  // View and world.
  VIEW_W: 1280,
  VIEW_H: 720,
  WORLD_W: 2600,
  WORLD_H: 1800,

  // The day-night rhythm: one full day is 150 seconds (90 day, 60 night).
  DAY_SECONDS: 150,
  DAY_FRACTION: 0.6, // first 60% of the cycle is daylight
  DAYS_TO_WIN: 3,

  // The survivor.
  PLAYER_SPEED: 175,
  PLAYER_RADIUS: 16,
  PLAYER_MAX_HEALTH: 100,
  PLAYER_MAX_HUNGER: 100,
  PLAYER_MAX_WARMTH: 100,
  AXE_RANGE: 96,
  AXE_DAMAGE: 34,
  AXE_SWING_SECONDS: 0.28,
  HUNGER_DRAIN_SECONDS: 300, // 100 hunger over 5 minutes
  WARMTH_NIGHT_DRAIN_SECONDS: 120,
  STARVE_DAMAGE_PER_SECOND: 2,
  FREEZE_DAMAGE_PER_SECOND: 2,
  REGEN_PER_SECOND: 1.2,

  // Gathering yields.
  TREE_WOOD: 3,
  TREE_HITS: 3,
  ROCK_STONE: 2,
  ROCK_HITS: 3,
  BUSH_BERRIES: 2,
  FIBER_YIELD: 2,
  BERRY_HUNGER: 25,
  MEAT_HUNGER: 15,
  MEAT_HEALTH_COST: 5,

  // The night threat.
  WOLF_HEALTH: 60,
  WOLF_SPEED: 148,
  WOLF_DAMAGE: 8,
  WOLF_BITE_COOLDOWN: 0.9,
  WOLF_PELT_DROP: 1,
  WOLF_MEAT_DROP: 1,

  // Fire and shelter.
  CAMPFIRE_LIGHT_RADIUS: 300,
  CAMPFIRE_WARM_RADIUS: 280,
  CAMPFIRE_WOLF_KEEP_OUT: 195,
  TORCH_LIGHT_RADIUS: 170,
  TORCH_SECONDS: 90,
  WALL_HEALTH: 100,
  WALL_RADIUS: 26,
};

export const RECIPES = [
  { key: '1', id: 'campfire', name: 'Campfire', cost: { wood: 5, stone: 3 }, hint: 'light + warmth, wolves keep away' },
  { key: '2', id: 'torch', name: 'Torch', cost: { wood: 2, fiber: 1 }, hint: 'carry light into the dark' },
  { key: '3', id: 'wall', name: 'Log Wall', cost: { wood: 8 }, hint: 'blocks wolves, 100 strength' },
];

export const ITEM_NAMES = {
  wood: 'Wood', stone: 'Stone', fiber: 'Fiber',
  berry: 'Berry', meat: 'Meat', pelt: 'Wolf Pelt', torch: 'Torch',
};

export const ITEM_COLORS = {
  wood: '#a4713a', stone: '#9aa0a8', fiber: '#7fae5a',
  berry: '#c94f6d', meat: '#b0563a', pelt: '#5d5a70', torch: '#e8a33d',
};
