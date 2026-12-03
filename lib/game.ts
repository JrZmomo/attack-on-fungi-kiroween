import { SPECIES, type Species, type Stage } from "./assets";

export const MAX_MUSHROOMS = 24;
export const STACK_SIZE = 3;
/** Spores sown on an empty field (at the start and whenever it empties). */
export const RESPAWN_COUNT = 5;
const GOAL_KINDS = 3;
const GOAL_NEED = 2;

export interface Mushroom {
  id: number;
  species: Species;
  stage: Stage;
  /** Foot point as a fraction (0-1) of the field box. */
  x: number;
  y: number;
}

export interface Summon {
  id: number;
  species: Species;
}

export interface Goal {
  species: Species;
  need: number;
}

export interface GameState {
  mushrooms: Mushroom[];
  /** Collected mature mushrooms, oldest first. */
  stack: Species[];
  goals: Goal[];
  /** Every event item spawned this run. */
  summons: Summon[];
  collected: number;
  nextId: number;
  status: "playing" | "won" | "lost";
}

/** Field size and mushroom sprite size in px, measured on screen; used only for spacing. */
export interface Field {
  w: number;
  h: number;
  size: number;
}

const rand = (n: number) => Math.floor(Math.random() * n);
const randomSpecies = () => SPECIES[rand(SPECIES.length)];

function shuffle<T>(items: T[]): T[] {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Empty field (it is sown once it is on screen and can be measured) with random goals. */
export function createGame(): GameState {
  const goals = shuffle([...SPECIES])
    .slice(0, GOAL_KINDS)
    .map((species) => ({ species, need: GOAL_NEED }));
  return { mushrooms: [], stack: [], goals, summons: [], collected: 0, nextId: 1, status: "playing" };
}

/** State shown before a run starts: nothing sown, no goals picked. */
export function emptyGame(): GameState {
  return { mushrooms: [], stack: [], goals: [], summons: [], collected: 0, nextId: 1, status: "playing" };
}

/** Event items summoned so far, per species. */
export function summonCounts(summons: Summon[]): Record<Species, number> {
  const counts = Object.fromEntries(SPECIES.map((s) => [s, 0])) as Record<Species, number>;
  for (const s of summons) counts[s.species]++;
  return counts;
}

/** Fits inside the field and keeps clear of every other mushroom. */
function isFree(x: number, y: number, mushrooms: Mushroom[], f: Field): boolean {
  const px = x * f.w;
  const py = y * f.h;
  const half = f.size / 2;
  if (px < half || px > f.w - half || py < 0 || py > f.h) return false;
  const gap = f.size * 0.85;
  return mushrooms.every((m) => Math.hypot(m.x * f.w - px, m.y * f.h - py) >= gap);
}

/** Add up to `count` spores at random free spots anywhere on the field. */
function sow(state: GameState, count: number, f: Field): GameState {
  const mushrooms = state.mushrooms.slice();
  let nextId = state.nextId;
  for (let n = 0; n < count && mushrooms.length < MAX_MUSHROOMS; n++) {
    for (let attempt = 0; attempt < 80; attempt++) {
      const x = Math.random();
      const y = Math.random();
      if (!isFree(x, y, mushrooms, f)) continue;
      mushrooms.push({ id: nextId++, species: randomSpecies(), stage: 0, x, y });
      break;
    }
  }
  return { ...state, mushrooms, nextId };
}

/** Sow a fresh batch of spores if the field is empty and the run is still going. */
export function reseed(state: GameState, f: Field): GameState {
  if (state.status !== "playing" || state.mushrooms.length > 0) return state;
  // On a cramped field the first random spots can box out the rest; a fresh try
  // usually fits the whole batch.
  let best = sow(state, RESPAWN_COUNT, f);
  for (let i = 0; i < 20 && best.mushrooms.length < RESPAWN_COUNT; i++) {
    const retry = sow(state, RESPAWN_COUNT, f);
    if (retry.mushrooms.length > best.mushrooms.length) best = retry;
  }
  return best;
}

/**
 * Positions are fractions of the field, so a resize changes their spacing in px.
 * Move each mushroom that no longer fits to the nearest free spot (it stays put if
 * there is none). Returns the same object when every mushroom still fits.
 */
export function relayout(state: GameState, f: Field): GameState {
  const placed: Mushroom[] = [];
  let moved = false;
  for (const m of state.mushrooms) {
    const spot = isFree(m.x, m.y, placed, f) ? null : nearestFree(m, placed, f);
    placed.push(spot ? { ...m, ...spot } : m);
    if (spot) moved = true;
  }
  return moved ? { ...state, mushrooms: placed } : state;
}

/** Closest free spot around `m`, searched in widening rings of 16 directions. */
function nearestFree(m: Mushroom, others: Mushroom[], f: Field): { x: number; y: number } | null {
  for (let ring = 1; ring <= 40; ring++) {
    const dist = f.size * 0.25 * ring;
    for (let k = 0; k < 16; k++) {
      const angle = (k * Math.PI) / 8;
      const x = m.x + (Math.cos(angle) * dist) / f.w;
      const y = m.y + (Math.sin(angle) * dist) / f.h;
      if (isFree(x, y, others, f)) return { x, y };
    }
  }
  return null;
}

/** Drop 1-4 spores on free spots around `parent`, one per direction (8 directions). */
function spread(state: GameState, parent: Mushroom, f: Field): GameState {
  const mushrooms = state.mushrooms.slice();
  let nextId = state.nextId;
  let left = 1 + rand(4);
  for (const dir of shuffle([0, 1, 2, 3, 4, 5, 6, 7])) {
    if (left === 0 || mushrooms.length >= MAX_MUSHROOMS) break;
    const angle = (dir * Math.PI) / 4 + (Math.random() - 0.5) * 0.4;
    const dist = f.size * (1 + Math.random() * 0.35);
    const x = parent.x + (Math.cos(angle) * dist) / f.w;
    const y = parent.y + (Math.sin(angle) * dist) / f.h;
    if (!isFree(x, y, mushrooms, f)) continue;
    mushrooms.push({ id: nextId++, species: randomSpecies(), stage: 0, x, y });
    left--;
  }
  return { ...state, mushrooms, nextId };
}

/**
 * Put a mature mushroom on the stack. A pair of matching newest items clears
 * and summons its event; a full stack after that loses the run.
 */
function collect(state: GameState, m: Mushroom, f: Field): GameState {
  let stack = [...state.stack, m.species];
  let summons = state.summons;
  let nextId = state.nextId;
  if (stack.length >= 2 && stack[stack.length - 1] === stack[stack.length - 2]) {
    stack = stack.slice(0, -2);
    summons = [...summons, { id: nextId++, species: m.species }];
  }
  const counts = summonCounts(summons);
  const won = state.goals.every((g) => counts[g.species] >= g.need);
  const status = stack.length >= STACK_SIZE ? "lost" : won ? "won" : "playing";
  const next: GameState = {
    ...state,
    mushrooms: state.mushrooms.filter((x) => x.id !== m.id),
    stack,
    summons,
    collected: state.collected + 1,
    nextId,
    status,
  };
  // Collecting a mature mushroom releases its spores around the spot it left.
  return status === "playing" ? spread(next, m, f) : next;
}

/**
 * Click on a mushroom: grow it one stage, or collect it if mature (which also
 * spreads its spores). Returns the same object when nothing changes.
 */
export function clickMushroom(state: GameState, id: number, f: Field): GameState {
  if (state.status !== "playing") return state;
  const m = state.mushrooms.find((x) => x.id === id);
  if (!m) return state;
  if (m.stage === 3) return collect(state, m, f);

  const grown: Mushroom = { ...m, stage: (m.stage + 1) as Stage };
  return { ...state, mushrooms: state.mushrooms.map((x) => (x.id === id ? grown : x)) };
}
