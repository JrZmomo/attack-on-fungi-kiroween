"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ALL_IMAGE_SRCS, EVENTS, MUSIC_SRC, SPECIES, mushroomSrc, type Species } from "@/lib/assets";
import {
  TILE_COUNT,
  createGame,
  growTile,
  isVictory,
  matureCount,
  type Combo,
  type GameState,
} from "@/lib/game";

type Screen = "start" | "instructions" | "game" | "results";

const BEST_KEY = "attack-on-fungi-nightfall:best-ms";

function formatTime(ms: number): string {
  const totalTenths = Math.floor(ms / 100);
  const minutes = Math.floor(totalTenths / 600);
  const seconds = Math.floor((totalTenths % 600) / 10);
  const tenths = totalTenths % 10;
  return `${minutes}:${seconds.toString().padStart(2, "0")}.${tenths}`;
}

/** Event position, as a percentage of the screen. */
interface Spot {
  x: number;
  y: number;
}

/** Placed event: its spawn spot plus CSS variables that drive its movement. */
interface PlacedEvent extends Spot {
  motion: React.CSSProperties;
}

/** Event sprite size and the area its centre may occupy. Matches `--ev` and the roam keyframes in globals.css. */
function eventBounds() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const size = Math.min(Math.max(80, Math.min(w, h) * 0.15), 170);
  const half = size / 2;
  // The top 90px is kept clear for the HUD.
  return { w, h, size, half, minX: half, maxX: w - half, minY: Math.max(90, half), maxY: h - half };
}

/**
 * Pick a random on-screen spot for a Halloween event, trying to keep it off the
 * planting area and away from earlier events so mushrooms stay visible.
 */
function pickSpot(garden: DOMRect | undefined, taken: Spot[]): Spot {
  const { w, h, size, half, minY, maxY } = eventBounds();
  let spot: Spot = { x: 50, y: 50 };
  for (let attempt = 0; attempt < 60; attempt++) {
    const px = half + Math.random() * (w - size);
    const py = minY + Math.random() * (maxY - minY);
    spot = { x: (px / w) * 100, y: (py / h) * 100 };
    const onGarden =
      garden !== undefined &&
      px + half > garden.left && px - half < garden.right &&
      py + half > garden.top && py - half < garden.bottom;
    const crowded = taken.some((t) => Math.hypot(((t.x - spot.x) / 100) * w, ((t.y - spot.y) / 100) * h) < size * 0.8);
    if (!onGarden && !crowded) break;
  }
  return spot;
}

/** Movement speeds in px per second (per axis for the ghost, so it travels at 45°). */
const ROAM_SPEED = { bat: 120, spider: 45, ghost: 55 };

/**
 * Timing for a CSS back-and-forth animation (`alternate`, linear) between min and
 * max that starts at `pos` heading in a random direction. A negative delay
 * fast-forwards the animation to the matching point in its cycle.
 */
function bounce(pos: number, min: number, max: number, speed: number) {
  const range = Math.max(1, max - min);
  const leg = range / speed;
  const f = Math.min(1, Math.max(0, (pos - min) / range));
  const phase = Math.random() < 0.5 ? f : 2 - f; // second half of the cycle runs in reverse
  return { duration: `${leg.toFixed(2)}s`, delay: `${(-phase * leg).toFixed(2)}s` };
}

/**
 * CSS variables for an event's movement. The bounce limits live in CSS (container
 * units), so they stay on screen if the window is resized; only speed and phase come from here.
 * Bouncing a 45° diagonal off a wall turns it 90° inward, which gives the ghost its wander.
 */
function motionVars(species: Species, spot: Spot): React.CSSProperties {
  const b = eventBounds();
  const px = (spot.x / 100) * b.w;
  const py = (spot.y / 100) * b.h;
  const vars: Record<string, string> = { "--sx": String(spot.x), "--sy": String(spot.y) };
  const kind = EVENTS[species].kind;
  const speed = kind === "bat" ? ROAM_SPEED.bat : kind === "spider" ? ROAM_SPEED.spider : ROAM_SPEED.ghost;
  if (kind === "bat" || kind === "ghost") {
    const x = bounce(px, b.minX, b.maxX, speed);
    vars["--tx"] = x.duration;
    vars["--dx"] = x.delay;
  }
  if (kind === "spider" || kind === "ghost") {
    const y = bounce(py, b.minY, b.maxY, speed);
    vars["--ty"] = y.duration;
    vars["--dy"] = y.delay;
  }
  return vars as React.CSSProperties;
}

function countBySpecies(combos: Combo[]): Record<Species, number> {
  const counts = Object.fromEntries(SPECIES.map((s) => [s, 0])) as Record<Species, number>;
  for (const c of combos) counts[c.species]++;
  return counts;
}

export default function Home() {
  const [screen, setScreen] = useState<Screen>("start");
  const [game, setGame] = useState<GameState>(() => createGame());
  const [elapsed, setElapsed] = useState(0);
  const [finalTime, setFinalTime] = useState(0);
  const [best, setBest] = useState<number | null>(null);
  const [newBest, setNewBest] = useState(false);
  const [muted, setMuted] = useState(false);
  // True once all 16 tiles are mature: the timer stops and the board stays up briefly.
  const [finished, setFinished] = useState(false);

  const [eventSpots, setEventSpots] = useState<Record<string, PlacedEvent>>({});

  const startRef = useRef(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const gardenRef = useRef<HTMLDivElement | null>(null);

  // Load best time and warm the image cache once on the client.
  useEffect(() => {
    const stored = Number(window.localStorage.getItem(BEST_KEY));
    if (Number.isFinite(stored) && stored > 0) setBest(stored);
    for (const src of ALL_IMAGE_SRCS) {
      const img = new Image();
      img.src = src;
    }
  }, []);

  // Timer runs only while playing.
  useEffect(() => {
    if (screen !== "game" || finished) return;
    const id = window.setInterval(() => setElapsed(performance.now() - startRef.current), 100);
    return () => window.clearInterval(id);
  }, [screen, finished]);

  // Start music as soon as the app opens. Browsers usually block audio until the
  // first user interaction, so fall back to starting on the first tap or key press.
  useEffect(() => {
    const audio = new Audio(MUSIC_SRC);
    audio.loop = true;
    audio.volume = 0.25;
    audioRef.current = audio;

    const unlock = () => {
      removeUnlock();
      if (audioRef.current === audio && audio.paused) audio.play().catch(() => {});
    };
    const removeUnlock = () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };

    audio.play().catch(() => {
      window.addEventListener("pointerdown", unlock);
      window.addEventListener("keydown", unlock);
    });

    // Release audio when the page unmounts.
    return () => {
      removeUnlock();
      audio.pause();
      audioRef.current = null;
    };
  }, []);

  /** Plays the music if it is not already playing (does not restart it). */
  const startMusic = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !audio.paused) return;
    audio.play().catch(() => {});
  }, []);

  const stopMusic = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    audio.currentTime = 0;
  }, []);

  // After victory, hold the finished garden on screen for a second before the results.
  useEffect(() => {
    if (!finished) return;
    const id = window.setTimeout(() => {
      stopMusic();
      setScreen("results");
    }, 1000);
    return () => window.clearTimeout(id);
  }, [finished, stopMusic]);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    if (audioRef.current) audioRef.current.muted = next;
  };

  const beginPlay = () => {
    startRef.current = performance.now();
    setElapsed(0);
    setScreen("game");
    startMusic();
  };

  const openInstructions = () => {
    setGame(createGame());
    setEventSpots({});
    setFinished(false);
    setElapsed(0);
    setScreen("instructions");
  };

  const playAgain = () => {
    setGame(createGame());
    setEventSpots({});
    setFinished(false);
    setNewBest(false);
    beginPlay();
  };

  const backToMenu = () => {
    setNewBest(false);
    setScreen("start");
    startMusic();
  };

  const handleTileClick = (index: number) => {
    if (screen !== "game") return;
    const next = growTile(game, index);
    if (next === game) return;
    setGame(next);

    const fresh = next.combos.slice(game.combos.length);
    if (fresh.length > 0) {
      const garden = gardenRef.current?.getBoundingClientRect();
      const spots = { ...eventSpots };
      for (const combo of fresh) {
        const spot = pickSpot(garden, Object.values(spots));
        spots[combo.key] = { ...spot, motion: motionVars(combo.species, spot) };
      }
      setEventSpots(spots);
    }

    if (isVictory(next.tiles)) {
      const time = performance.now() - startRef.current;
      setElapsed(time);
      setFinalTime(time);
      const isBest = best === null || time < best;
      if (isBest) {
        setBest(time);
        window.localStorage.setItem(BEST_KEY, String(Math.round(time)));
      }
      setNewBest(isBest);
      setFinished(true);
    }
  };

  return (
    <main className="scene">
      {screen === "results" && <Backdrop />}

      {screen === "start" && (
        <StartScreen muted={muted} onToggleMute={toggleMute} onStart={openInstructions} />
      )}

      {(screen === "instructions" || screen === "game") && (
        <GameScreen
          game={game}
          elapsed={elapsed}
          muted={muted}
          onToggleMute={toggleMute}
          onTileClick={handleTileClick}
          eventSpots={eventSpots}
          gardenRef={gardenRef}
        >
          {screen === "instructions" && <Instructions onDismiss={beginPlay} />}
        </GameScreen>
      )}

      {screen === "results" && (
        <Results
          game={game}
          time={finalTime}
          best={best}
          newBest={newBest}
          onPlayAgain={playAgain}
          onBackToMenu={backToMenu}
        />
      )}
    </main>
  );
}

function Backdrop() {
  return (
    <div className="backdrop" aria-hidden="true">
      <div className="sky" />
      <div className="stars" />
      <div className="moon" />
      <div className="trees far" />
      <div className="fog fog-far" />
      <div className="trees near" />
      <div className="fog fog-near" />
      <div className="foliage left" />
      <div className="foliage right" />
      <div className="vignette" />
    </div>
  );
}

function MuteButton({ muted, onToggle, className = "" }: { muted: boolean; onToggle: () => void; className?: string }) {
  return (
    <button className={`icon-btn ${className}`} onClick={onToggle} aria-label={muted ? "Unmute music" : "Mute music"}>
      {muted ? <SpeakerOff /> : <SpeakerOn />}
    </button>
  );
}

interface StartScreenProps {
  muted: boolean;
  onToggleMute: () => void;
  onStart: () => void;
}

function StartScreen({ muted, onToggleMute, onStart }: StartScreenProps) {
  const sceneRef = useRef<HTMLElement | null>(null);

  // Mouse parallax: only on hover-capable fine pointers, never under reduced motion.
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const x = Math.max(-1, Math.min(1, (e.clientX / window.innerWidth) * 2 - 1));
      const y = Math.max(-1, Math.min(1, (e.clientY / window.innerHeight) * 2 - 1));
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        scene.style.setProperty("--mx", x.toFixed(3));
        scene.style.setProperty("--my", y.toFixed(3));
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <section className="screen start" ref={sceneRef}>
      <div className="parallax" aria-hidden="true">
        <div className="layer layer-bg" />
        <img className="start-bat" src="/images/bat.png" alt="" draggable={false} />
        <div className="layer layer-rear" />
        <div className="layer layer-mid" />
        <div className="layer layer-fore" />
      </div>
      <MuteButton muted={muted} onToggle={onToggleMute} className="corner" />

      <div className="title-block">
        <h1 className="title">
          <span className="title-main">Attack on Fungi</span>
          <span className="title-sub">Nightfall</span>
        </h1>
        <button className="line-btn" onClick={onStart}>
          Start
        </button>
      </div>
    </section>
  );
}

function Instructions({ onDismiss }: { onDismiss: () => void }) {
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label="How to play">
      <div className="notice">
        <img className="notice-frame" src="/images/instruction_frame.png" alt="" draggable={false} />
        <div className="notice-body">
          <p>Click to grow. Mature mushrooms spread spores.</p>
          <p>Two matching mushrooms summon something spooky.</p>
          <button className="line-btn" onClick={onDismiss} autoFocus>
            Begin
          </button>
        </div>
      </div>
    </div>
  );
}

/** Rounded, spore-like blobs that make up the smoke puff: offset from centre (%), scale, delay. */
const PUFF_BLOBS = [
  { x: 0, y: 0, s: 1, d: 0 },
  { x: -28, y: 10, s: 0.7, d: 40 },
  { x: 28, y: 8, s: 0.75, d: 60 },
  { x: -14, y: -24, s: 0.6, d: 90 },
  { x: 18, y: -22, s: 0.65, d: 30 },
  { x: 2, y: 26, s: 0.55, d: 80 },
];

interface GameScreenProps {
  game: GameState;
  elapsed: number;
  muted: boolean;
  onToggleMute: () => void;
  onTileClick: (index: number) => void;
  eventSpots: Record<string, PlacedEvent>;
  gardenRef: React.RefObject<HTMLDivElement | null>;
  children?: React.ReactNode;
}

function GameScreen({
  game,
  elapsed,
  muted,
  onToggleMute,
  onTileClick,
  eventSpots,
  gardenRef,
  children,
}: GameScreenProps) {
  const mature = matureCount(game.tiles);

  return (
    <section className="screen game">
      <header className="hud">
        <div className="timer" aria-label="Time">
          {formatTime(elapsed)}
        </div>
        <div className="progress" aria-label={`${mature} of ${TILE_COUNT} mature`}>
          <div className="bar">
            <div className="fill" style={{ width: `${(mature / TILE_COUNT) * 100}%` }} />
          </div>
          <span>
            {mature} / {TILE_COUNT}
          </span>
        </div>
        <MuteButton muted={muted} onToggle={onToggleMute} />
      </header>

      <div className="ground">
        <div className="garden" ref={gardenRef}>
          {game.tiles.map((tile, i) => {
            const growable = tile.stage !== null && tile.stage < 3;
            return (
              <button
                key={i}
                className={`tile${growable ? " growable" : ""}`}
                data-stage={tile.stage ?? undefined}
                onClick={() => onTileClick(i)}
                disabled={!growable}
                aria-label={tile.stage === null ? "Empty land" : `${tile.species} stage ${tile.stage + 1} of 4`}
              >
                {tile.stage !== null && (
                  <img
                    key={tile.stage}
                    className="sprite"
                    src={mushroomSrc(tile.species, tile.stage)}
                    alt=""
                    draggable={false}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="events">
        {game.combos.map((combo) => {
          const spot = eventSpots[combo.key];
          if (!spot) return null;
          const event = EVENTS[combo.species];
          return (
            <div
              key={combo.key}
              className={`event-spawn ev-${event.kind}`}
              style={{ left: `${spot.x}%`, top: `${spot.y}%`, ...spot.motion }}
            >
              <span className="puff" aria-hidden="true">
                {PUFF_BLOBS.map((b, n) => (
                  <span
                    key={n}
                    style={{ "--px": `${b.x}%`, "--py": `${b.y}%`, "--ps": b.s, "--pd": `${b.d}ms` } as React.CSSProperties}
                  />
                ))}
              </span>
              {/* The puff stays at the spawn spot; the sprite roams from it. */}
              <div className="roam-x">
                <div className="roam-y">
                  {event.kind === "pumpkin" && <span className="candle-glow" aria-hidden="true" />}
                  {event.kind === "gravestone" && (
                    <span className="grave-smoke" aria-hidden="true">
                      <span />
                      <span />
                      <span />
                    </span>
                  )}
                  <img className="event" src={event.src} alt={event.name} draggable={false} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {children}
    </section>
  );
}

interface ResultsProps {
  game: GameState;
  time: number;
  best: number | null;
  newBest: boolean;
  onPlayAgain: () => void;
  onBackToMenu: () => void;
}

function Results({ game, time, best, newBest, onPlayAgain, onBackToMenu }: ResultsProps) {
  const counts = countBySpecies(game.combos);
  return (
    <section className="screen results">
      <div className="summary">
        <h2 className="conquered">The Garden Has Been Conquered</h2>
        <dl className="times">
          <div>
            <dt>Conquest Time</dt>
            <dd>{formatTime(time)}</dd>
          </div>
          <div>
            <dt>
              Best Time
              {newBest && <span className="badge">New</span>}
            </dt>
            <dd>{best !== null ? formatTime(best) : "-"}</dd>
          </div>
        </dl>
        <dl className="event-counts">
          {SPECIES.map((s) => (
            <div key={s} title={EVENTS[s].plural}>
              <dt>
                <img src={EVENTS[s].src} alt={EVENTS[s].plural} />
              </dt>
              <dd>{counts[s]}</dd>
            </div>
          ))}
        </dl>
        <p className="tally">
          {matureCount(game.tiles)} mushrooms grown · {game.combos.length} combos triggered
        </p>
        <div className="actions">
          <button className="line-btn" onClick={onPlayAgain}>
            Play Again
          </button>
          <button className="line-btn" onClick={onBackToMenu}>
            Main Menu
          </button>
        </div>
      </div>
    </section>
  );
}

function SpeakerOn() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" stroke="currentColor" strokeWidth="1.3" fill="none" strokeLinecap="round" />
    </svg>
  );
}

function SpeakerOff() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M16 10l4 4M20 10l-4 4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}
