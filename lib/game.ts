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
  /** Unique key of the three-tile line, e.g. "h:4-5-6". */
  key: string;
  species: Species;
  /** Tile indices in the line, in order. */
  tiles: [number, number, number];
  direction: "h" | "v";
}

export interface GameState {
  tiles: Tile[];
  /** Keys of combos that already triggered this game. */
  comboKeys: string[];
  combos: Combo[];
}

const rand = (n: number) => Math.floor(Math.random() * n);

/** All 16 possible three-in-a-row lines on a 4x4 board (8 horizontal + 8 vertical). */
export const LINES: Omit<Combo, "species">[] = (() => {
  const lines: Omit<Combo, "species">[] = [];
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c <= SIZE - 3; c++) {
      const t: [number, number, number] = [r * SIZE + c, r * SIZE + c + 1, r * SIZE + c + 2];
      lines.push({ key: `h:${t.join("-")}`, tiles: t, direction: "h" });
    }
  }
  for (let c = 0; c < SIZE; c++) {
    for (let r = 0; r <= SIZE - 3; r++) {
      const t: [number, number, number] = [r * SIZE + c, (r + 1) * SIZE + c, (r + 2) * SIZE + c];
      lines.push({ key: `v:${t.join("-")}`, tiles: t, direction: "v" });
    }
  }
  return lines;
})();

/** Random species everywhere, one guaranteed matching triple, one random starting spore. */
export function createGame(): GameState {
  const tiles: Tile[] = Array.from({ length: TILE_COUNT }, () => ({
    species: SPECIES[rand(SPECIES.length)],
    stage: null,
  }));

  const line = LINES[rand(LINES.length)];
  const species = SPECIES[rand(SPECIES.length)];
  for (const i of line.tiles) tiles[i].species = species;

  tiles[rand(TILE_COUNT)].stage = 0;

  return { tiles, comboKeys: [], combos: [] };
}

export function neighbors(index: number): number[] {
  const r = Math.floor(index / SIZE);
  const c = index % SIZE;
  const out: number[] = [];
  if (r > 0) out.push(index - SIZE);
  if (r < SIZE - 1) out.push(index + SIZE);
  if (c > 0) out.push(index - 1);
  if (c < SIZE - 1) out.push(index + 1);
  return out;
}

/** Place stage-0 spores on empty orthogonal neighbours. Never overwrites existing mushrooms. */
export function spreadSpores(tiles: Tile[], index: number): Tile[] {
  const next = tiles.slice();
  for (const n of neighbors(index)) {
    if (next[n].stage === null) next[n] = { ...next[n], stage: 0 };
  }
  return next;
}

/** Lines through `index` that are fully mature, single-species, and not yet triggered. */
export function findNewCombos(tiles: Tile[], index: number, triggered: string[]): Combo[] {
  const found: Combo[] = [];
  for (const line of LINES) {
    if (!line.tiles.includes(index) || triggered.includes(line.key)) continue;
    const [a, b, c] = line.tiles.map((i) => tiles[i]);
    if (
      a.stage === 3 && b.stage === 3 && c.stage === 3 &&
      a.species === b.species && b.species === c.species
    ) {
      found.push({ ...line, species: a.species });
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

  tiles = spreadSpores(tiles, index);
  const newCombos = findNewCombos(tiles, index, state.comboKeys);
  return {
    tiles,
    comboKeys: [...state.comboKeys, ...newCombos.map((c) => c.key)],
    combos: [...state.combos, ...newCombos],
  };
}
