"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { ALL_IMAGE_SRCS, EVENTS, MUSIC_SRC, REAL_FUNGI, SPECIES, mushroomSrc, type Species } from "@/lib/assets";
import {
  STACK_SIZE,
  clickMushroom,
  createGame,
  emptyGame,
  relayout,
  reseed,
  summonCounts,
  type Field,
  type GameState,
} from "@/lib/game";

type Screen = "start" | "instructions" | "game" | "results";

const BEST_KEY = "attack-on-fungi-nightfall:best-ms";

/** Stored best time, or null when there is none or the browser blocks storage. */
function readBest(): number | null {
  try {
    const stored = Number(window.localStorage.getItem(BEST_KEY));
    return Number.isFinite(stored) && stored > 0 ? stored : null;
  } catch {
    return null;
  }
}

function writeBest(ms: number) {
  try {
    window.localStorage.setItem(BEST_KEY, String(Math.round(ms)));
  } catch {
    // Blocked or full storage: the best time lasts only for this page load.
  }
}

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

/** Event sprite size and the area its centre may occupy in the game screen's box. Matches `--ev` and the roam keyframes in globals.css. */
function eventBounds(screen: DOMRect) {
  const w = screen.width;
  const h = screen.height;
  const size = Math.min(Math.max(80, Math.min(w, h) * 0.15), 170);
  const half = size / 2;
  // The top 90px is kept clear for the HUD.
  return { w, h, size, half, minX: half, maxX: w - half, minY: Math.max(90, half), maxY: h - half };
}

type Bounds = ReturnType<typeof eventBounds>;

/** Where each visitor is right now (they roam away from their spawn spot), as a percentage of the screen. */
function currentSpots(screen: HTMLElement): Spot[] {
  const s = screen.getBoundingClientRect();
  return Array.from(screen.querySelectorAll(".events .roam-y"), (el) => {
    const r = el.getBoundingClientRect();
    return { x: ((r.left + r.width / 2 - s.left) / s.width) * 100, y: ((r.top + r.height / 2 - s.top) / s.height) * 100 };
  });
}

/** Pick a random on-screen spot for a Halloween event, away from the other events. */
function pickSpot(taken: Spot[], b: Bounds): Spot {
  const { w, h, size, half, minY, maxY } = b;
  let spot: Spot = { x: 50, y: 50 };
  for (let attempt = 0; attempt < 60; attempt++) {
    const px = half + Math.random() * (w - size);
    const py = minY + Math.random() * (maxY - minY);
    spot = { x: (px / w) * 100, y: (py / h) * 100 };
    const crowded = taken.some((t) => Math.hypot(((t.x - spot.x) / 100) * w, ((t.y - spot.y) / 100) * h) < size * 0.8);
    if (!crowded) break;
  }
  return spot;
}

/** Field box and mushroom size in px. The size matches `--m` on `.screen.game` in globals.css. */
function measureField(el: HTMLElement | null): Field | null {
  const screen = el?.parentElement;
  if (!el || !screen) return null;
  const { width: w, height: h } = el.getBoundingClientRect();
  const s = screen.getBoundingClientRect();
  if (w === 0 || h === 0) return null;
  return { w, h, size: Math.min(s.height * 0.155, s.width * 0.26) };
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
function motionVars(species: Species, spot: Spot, b: Bounds): React.CSSProperties {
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

export default function Home() {
  const [screen, setScreen] = useState<Screen>("start");
  const [game, setGame] = useState<GameState>(() => emptyGame());
  const [finalTime, setFinalTime] = useState(0);
  const [best, setBest] = useState<number | null>(null);
  const [newBest, setNewBest] = useState(false);
  const [muted, setMuted] = useState(false);
  // Won or lost: the field stays up briefly before the results.
  const finished = game.status !== "playing";

  const [eventSpots, setEventSpots] = useState<Record<number, PlacedEvent>>({});

  const startRef = useRef(0);
  // Set once BEGIN has started a run from the current Instructions overlay.
  const begunRef = useRef(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fieldRef = useRef<HTMLDivElement | null>(null);

  // Load best time and warm the image cache once on the client.
  useEffect(() => {
    setBest(readBest());
    for (const src of ALL_IMAGE_SRCS) {
      const img = new Image();
      img.src = src;
    }
  }, []);

  // Sow spores whenever the field is empty mid-run (also the opening spores).
  useEffect(() => {
    if (screen !== "game") return;
    if (game.status !== "playing" || game.mushrooms.length > 0) return;
    const field = measureField(fieldRef.current);
    if (field) setGame((g) => reseed(g, field));
  }, [screen, game]);

  // A resize or rotation changes the spacing of mushrooms placed as fractions; move apart any that now overlap.
  useEffect(() => {
    const el = fieldRef.current;
    if (screen !== "game" || !el) return;
    const observer = new ResizeObserver(() => {
      const field = measureField(el);
      if (field) setGame((g) => relayout(g, field));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [screen]);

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

  // After victory, hold the finished garden on screen for a second before the results.
  // The music keeps playing through the results and the gallery.
  useEffect(() => {
    if (!finished) return;
    const id = window.setTimeout(() => setScreen("results"), 1000);
    return () => window.clearTimeout(id);
  }, [finished]);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    if (audioRef.current) audioRef.current.muted = next;
  };

  /** Starts a new run: picks the goals, clears the field, starts the timer. The sowing effect adds the opening spores. */
  const startRun = () => {
    setGame(createGame());
    setEventSpots({});
    startRef.current = performance.now();
    setScreen("game");
    startMusic();
  };

  /** START: show the Instructions overlay over an empty field. The run starts at BEGIN. */
  const openInstructions = () => {
    begunRef.current = false;
    setGame(emptyGame());
    setEventSpots({});
    setScreen("instructions");
  };

  /** BEGIN: starts the run once per overlay opening; repeat activations do nothing. */
  const beginPlay = () => {
    if (begunRef.current) return;
    begunRef.current = true;
    startRun();
  };

  /** Play Again starts a run directly, without the overlay. */
  const playAgain = () => {
    setNewBest(false);
    startRun();
  };

  const backToMenu = () => {
    setNewBest(false);
    setScreen("start");
    startMusic();
  };

  const handleMushroomClick = (id: number) => {
    if (screen !== "game") return;
    const field = measureField(fieldRef.current);
    if (!field) return;
    const next = clickMushroom(game, id, field);
    if (next === game) return;
    setGame(next);

    const fresh = next.summons.slice(game.summons.length);
    const screenEl = fieldRef.current?.parentElement;
    if (fresh.length > 0 && screenEl) {
      const b = eventBounds(screenEl.getBoundingClientRect());
      const taken = currentSpots(screenEl);
      const spots = { ...eventSpots };
      for (const summon of fresh) {
        const spot = pickSpot(taken, b);
        taken.push(spot);
        spots[summon.id] = { ...spot, motion: motionVars(summon.species, spot, b) };
      }
      setEventSpots(spots);
    }

    if (next.status !== "playing") {
      const time = performance.now() - startRef.current;
      setFinalTime(time);
      // Another tab may have saved a faster time since this page loaded.
      const saved = readBest();
      const prev = saved !== null && (best === null || saved < best) ? saved : best;
      const isBest = next.status === "won" && (prev === null || time < prev);
      setBest(isBest ? time : prev);
      if (isBest) writeBest(time);
      setNewBest(isBest);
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
          muted={muted}
          onToggleMute={toggleMute}
          onMushroomClick={handleMushroomClick}
          eventSpots={eventSpots}
          fieldRef={fieldRef}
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
    // Read on every move, so turning reduced motion on while this screen is open stops the parallax.
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || reduce.matches) return;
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
          <div className="notice-text">
            <div className="notice-group">
              <p>Click mushrooms to advance their growth.</p>
              <p>Mature mushrooms spread spores. Click to collect them.</p>
            </div>
            <div className="notice-group">
              <p>Collect two matching mushrooms in a row to summon.</p>
              <p>Complete the goals before all three slots fill.</p>
            </div>
          </div>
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
  muted: boolean;
  onToggleMute: () => void;
  onMushroomClick: (id: number) => void;
  eventSpots: Record<number, PlacedEvent>;
  fieldRef: React.RefObject<HTMLDivElement | null>;
  children?: React.ReactNode;
}

function GameScreen({ game, muted, onToggleMute, onMushroomClick, eventSpots, fieldRef, children }: GameScreenProps) {
  const counts = summonCounts(game.summons);
  const playing = game.status === "playing";

  return (
    <section className="screen game">
      <MuteButton muted={muted} onToggle={onToggleMute} className="corner" />

      <header className="hud">
        <ul className="goals">
          {game.goals.map((g) => {
            const left = Math.max(0, g.need - counts[g.species]);
            const event = EVENTS[g.species];
            return (
              <li
                key={g.species}
                className={`goal${left === 0 ? " done" : ""}`}
                aria-label={`${event.name}: ${left === 0 ? "done" : `${left} left`}`}
              >
                <img src={event.src} alt="" draggable={false} />
                <span>{left === 0 ? "✓" : left}</span>
              </li>
            );
          })}
        </ul>
      </header>

      <div className="field" ref={fieldRef}>
        {game.mushrooms.map((m) => (
          <button
            key={m.id}
            className={`mushroom${m.stage < 3 ? " growable" : " ripe"}`}
            data-stage={m.stage}
            style={{ left: `${m.x * 100}%`, top: `${m.y * 100}%`, zIndex: Math.round(m.y * 1000) }}
            onClick={() => onMushroomClick(m.id)}
            disabled={!playing}
            aria-label={m.stage < 3 ? `${m.species} stage ${m.stage + 1} of 4` : `Collect ${m.species}`}
          >
            <img key={m.stage} className="sprite" src={mushroomSrc(m.species, m.stage)} alt="" draggable={false} />
          </button>
        ))}
      </div>

      <ol className="stack" aria-label="Collected">
        {Array.from({ length: STACK_SIZE }, (_, i) => {
          const species = game.stack[i];
          return (
            <li key={i} className="slot">
              {species && <img key={species} src={mushroomSrc(species, 3)} alt={species} draggable={false} />}
            </li>
          );
        })}
      </ol>

      <div className="events">
        {game.summons.map((summon) => {
          const spot = eventSpots[summon.id];
          if (!spot) return null;
          const event = EVENTS[summon.species];
          return (
            <div
              key={summon.id}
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
  const counts = summonCounts(game.summons);
  const won = game.status === "won";
  const [guideOpen, setGuideOpen] = useState(false);
  const guideBtnRef = useRef<HTMLButtonElement | null>(null);

  const closeGuide = useCallback(() => {
    // Lift `inert` off the results first; an inert button cannot take focus.
    flushSync(() => setGuideOpen(false));
    guideBtnRef.current?.focus();
  }, []);

  return (
    <section className="screen results">
      {/* Inert while the gallery is open, so Tab cannot reach the buttons behind the modal. */}
      <div className="summary" inert={guideOpen}>
        <h2 className="conquered">
          <span className="outcome-main">{won ? "You Won!" : "You Lost!"}</span>{" "}
          <span className="outcome-sub">{won ? "All summoning goals completed." : "All three collection slots are full."}</span>
        </h2>
        <div className="flourish" aria-hidden="true">
          <span />
        </div>

        {won && (
          <dl className="times">
            <div className="time-main">
              <dt>Completion Time</dt>
              <dd>{formatTime(time)}</dd>
            </div>
            <div className="time-best">
              <dt>Best</dt>
              <dd>{best !== null ? formatTime(best) : "-"}</dd>
              {newBest && <span className="badge">New</span>}
            </div>
          </dl>
        )}

        <dl className="event-counts">
          {SPECIES.map((s) => (
            <div key={s} className={counts[s] > 0 ? "has" : undefined} title={EVENTS[s].plural}>
              <dt>
                <img src={EVENTS[s].src} alt={EVENTS[s].plural} />
              </dt>
              <dd>{counts[s]}</dd>
            </div>
          ))}
        </dl>
        <p className="tally">
          {game.collected} mushrooms collected · {game.summons.length} summoned
        </p>

        <button
          ref={guideBtnRef}
          className="guide-entry"
          onClick={() => setGuideOpen(true)}
          aria-haspopup="dialog"
          aria-expanded={guideOpen}
        >
          <BookIcon />
          Meet the Fungi
        </button>

        <div className="actions">
          <button className="line-btn" onClick={onPlayAgain}>
            Play Again
          </button>
          <button className="line-btn" onClick={onBackToMenu}>
            Main Menu
          </button>
        </div>
      </div>

      {guideOpen && <FungiGuide onClose={closeGuide} />}
    </section>
  );
}

/** Field guide overlay pairing each cartoon species with the real mushroom that inspired it. */
function FungiGuide({ onClose }: { onClose: () => void }) {
  const [creditsOpen, setCreditsOpen] = useState(false);

  // Escape closes the credits popover first, then the guide.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (creditsOpen) setCreditsOpen(false);
      else onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, creditsOpen]);

  return (
    <div
      className="overlay guide-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="guide">
        <button className="icon-btn guide-close" onClick={onClose} aria-label="Close" autoFocus>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
        </button>
        <h2 id="guide-title" className="guide-title">
          <BookIcon />
          Meet the Fungi
        </h2>

        <ul className="fungi-cards">
          {SPECIES.map((s) => {
            const f = REAL_FUNGI[s];
            return (
              <li key={s} className="fungi-card">
                <div className="fungi-pics">
                  <figure>
                    <img className="fungi-sprite" src={mushroomSrc(s, 3)} alt="" draggable={false} />
                    <figcaption className="fungi-label">{f.label}</figcaption>
                  </figure>
                  <figure>
                    <img className="fungi-photo" src={f.photo} alt={`${f.name} photograph`} loading="lazy" draggable={false} />
                    <figcaption className="fungi-label">{f.name}</figcaption>
                  </figure>
                </div>
                <p className="fungi-latin">{f.scientific}</p>
                <p className="fungi-fact">{f.fact}</p>
              </li>
            );
          })}
        </ul>

        <div className="guide-source">
          <button
            className="guide-source-btn"
            onClick={() => setCreditsOpen((o) => !o)}
            aria-expanded={creditsOpen}
            aria-controls="photo-credits"
          >
            Photos from Wikimedia Commons
          </button>
          {creditsOpen && (
            <div id="photo-credits" className="photo-credits" role="region" aria-label="Photo credits">
              <ul>
                {SPECIES.map((s) => {
                  const f = REAL_FUNGI[s];
                  return (
                    <li key={s}>
                      {f.name}: {f.photographer},{" "}
                      <a href={f.source} target="_blank" rel="noopener noreferrer">
                        source
                      </a>
                      ,{" "}
                      <a href={f.licenseUrl} target="_blank" rel="noopener noreferrer">
                        {f.license}
                      </a>
                    </li>
                  );
                })}
              </ul>
              <p>All photos cropped and resized to 512×512 WebP.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function BookIcon() {
  return (
    <svg className="book-icon" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        d="M12 6.5C10.2 5.2 7.6 4.6 4 4.8v12.6c3.6-.2 6.2.4 8 1.7 1.8-1.3 4.4-1.9 8-1.7V4.8c-3.6-.2-6.2.4-8 1.7zM12 6.5v12.6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
    </svg>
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
