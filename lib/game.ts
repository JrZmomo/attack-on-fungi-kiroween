import { SPECIES, type Species, type Stage } from "./assets";

export const SIZE = 4;
export const TILE_COUNT = SIZE * SIZE;

export interface Tile {
  /** Pre-assigned species; only revealed once a spore appears (stage !== null). */
  species: Species;
  /** null = empty land. */
  stage: Stage | null;
}

export interface Combo {
  /** Unique key of the adjacent pair, e.g. "h:4-5" or "v:4-8". */
  key: string;
  species: Species;
  /** The two adjacent tile indices. */
  tiles: [number, number];
}

export interface GameState {
  tiles: Tile[];
  /** Keys of combos that already triggered this game. */
  comboKeys: string[];
  combos: Combo[];
}

const rand = (n: number) => Math.floor(Math.random() * n);

function shuffle<T>(items: T[]): T[] {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** All 24 horizontally or vertically adjacent pairs on a 4x4 board. */
export const PAIRS: Omit<Combo, "species">[] = (() => {
  const pairs: Omit<Combo, "species">[] = [];
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      const i = r * SIZE + c;
      if (c < SIZE - 1) pairs.push({ key: `h:${i}-${i + 1}`, tiles: [i, i + 1] });
      if (r < SIZE - 1) pairs.push({ key: `v:${i}-${i + SIZE}`, tiles: [i, i + SIZE] });
    }
  }
  return pairs;
})();

/** Random species everywhere, one guaranteed matching adjacent pair, one random starting spore. */
export function createGame(): GameState {
  const tiles: Tile[] = Array.from({ length: TILE_COUNT }, () => ({
    species: SPECIES[rand(SPECIES.length)],
    stage: null,
  }));

  const pair = PAIRS[rand(PAIRS.length)];
  const species = SPECIES[rand(SPECIES.length)];
  for (const i of pair.tiles) tiles[i].species = species;

  tiles[rand(TILE_COUNT)].stage = 0;

  return { tiles, comboKeys: [], combos: [] };
}

/** Neighbours in all 8 directions (orthogonal and diagonal). */
export function neighbors(index: number): number[] {
  const r = Math.floor(index / SIZE);
  const c = index % SIZE;
  const out: number[] = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE) out.push(nr * SIZE + nc);
    }
  }
  return out;
}

/** Place 1-4 stage-0 spores on random empty neighbours. Never overwrites existing mushrooms. */
export function spreadSpores(tiles: Tile[], index: number): Tile[] {
  const empty = neighbors(index).filter((n) => tiles[n].stage === null);
  const count = 1 + rand(4);
  const next = tiles.slice();
  for (const n of shuffle(empty).slice(0, count)) next[n] = { ...next[n], stage: 0 };
  return next;
}

/**
 * Random spreading can leave empty land that no remaining mushroom will ever
 * reach. If nothing is left to grow but land is still empty, sprout one spore
 * next to an existing mushroom so the garden can always be completed.
 */
function ensureProgress(tiles: Tile[]): Tile[] {
  const canGrow = tiles.some((t) => t.stage !== null && t.stage < 3);
  if (canGrow) return tiles;
  const candidates = tiles
    .map((t, i) => i)
    .filter((i) => tiles[i].stage === null && neighbors(i).some((n) => tiles[n].stage !== null));
  if (candidates.length === 0) return tiles;
  const next = tiles.slice();
  const i = candidates[rand(candidates.length)];
  next[i] = { ...next[i], stage: 0 };
  return next;
}

/** Adjacent pairs touching `index` that are both mature, same species, and not yet triggered. */
export function findNewCombos(tiles: Tile[], index: number, triggered: string[]): Combo[] {
  const found: Combo[] = [];
  for (const pair of PAIRS) {
    if (!pair.tiles.includes(index) || triggered.includes(pair.key)) continue;
    const [a, b] = pair.tiles.map((i) => tiles[i]);
    if (a.stage === 3 && b.stage === 3 && a.species === b.species) {
      found.push({ ...pair, species: a.species });
    }
  }
  return found;
}

export function isVictory(tiles: Tile[]): boolean {
  return tiles.every((t) => t.stage === 3);
}

export function matureCount(tiles: Tile[]): number {
  return tiles.filter((t) => t.stage === 3).length;
}

/**
 * Advance the mushroom at `index` by one stage. Returns the same state object
 * when nothing changes (empty tile or already mature). Spreading and combo
 * detection happen only on the transition into stage 3, so they run once per tile.
 */
export function growTile(state: GameState, index: number): GameState {
  const tile = state.tiles[index];
  if (tile.stage === null || tile.stage === 3) return state;

  const stage = (tile.stage + 1) as Stage;
  let tiles = state.tiles.slice();
  tiles[index] = { ...tile, stage };

  if (stage !== 3) return { ...state, tiles };

  tiles = ensureProgress(spreadSpores(tiles, index));
  const newCombos = findNewCombos(tiles, index, state.comboKeys);
  return {
    tiles,
    comboKeys: [...state.comboKeys, ...newCombos.map((c) => c.key)],
    combos: [...state.combos, ...newCombos],
  };
}
