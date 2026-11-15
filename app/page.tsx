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

  const startRef = useRef(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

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
    if (screen !== "game") return;
    const id = window.setInterval(() => setElapsed(performance.now() - startRef.current), 100);
    return () => window.clearInterval(id);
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

  const stopMusic = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    audio.currentTime = 0;
  }, []);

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
    setElapsed(0);
    setScreen("instructions");
  };

  const playAgain = () => {
    setGame(createGame());
    setNewBest(false);
    beginPlay();
  };

  const handleTileClick = (index: number) => {
    if (screen !== "game") return;
    const next = growTile(game, index);
    if (next === game) return;
    setGame(next);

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
      stopMusic();
      setScreen("results");
    }
  };

  return (
    <main className="scene">
      <div className="sky" aria-hidden="true">
        <div className="moon" />
        <div className="stars" />
        <div className="hills" />
      </div>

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
        >
          {screen === "instructions" && <Instructions onDismiss={beginPlay} />}
        </GameScreen>
      )}

      {screen === "results" && (
        <Results game={game} time={finalTime} best={best} newBest={newBest} onPlayAgain={playAgain} />
      )}
    </main>
  );
}

interface StartScreenProps {
  muted: boolean;
  onToggleMute: () => void;
  onStart: () => void;
}

function StartScreen({ muted, onToggleMute, onStart }: StartScreenProps) {
  return (
    <section className="screen start">
      <button
        className="btn icon corner"
        onClick={onToggleMute}
        aria-label={muted ? "Unmute music" : "Mute music"}
      >
        {muted ? <SpeakerOff /> : <SpeakerOn />}
      </button>
      <h1 className="title">
        Attack on Fungi
        <span>Nightfall</span>
      </h1>
      <p className="subtitle">Conquer the garden before dawn.</p>
      <div className="lineup" aria-hidden="true">
        {SPECIES.map((s, i) => (
          <img key={s} src={mushroomSrc(s, 3)} alt="" style={{ animationDelay: `${i * 0.25}s` }} />
        ))}
      </div>
      <button className="btn primary" onClick={onStart}>
        Start Game
      </button>
    </section>
  );
}

function Instructions({ onDismiss }: { onDismiss: () => void }) {
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="howto-title">
      <div className="panel">
        <h2 id="howto-title">Click spores to grow your mushrooms!</h2>
        <p>Mature mushrooms spread spores and conquer new land.</p>
        <p>Three matching mushrooms in a row might summon something spooky!</p>
        <button className="btn primary" onClick={onDismiss} autoFocus>
          Got it!
        </button>
      </div>
    </div>
  );
}

interface GameScreenProps {
  game: GameState;
  elapsed: number;
  muted: boolean;
  onToggleMute: () => void;
  onTileClick: (index: number) => void;
  children?: React.ReactNode;
}

function GameScreen({ game, elapsed, muted, onToggleMute, onTileClick, children }: GameScreenProps) {
  const mature = matureCount(game.tiles);
  const eventsByTile = new Map<number, Combo[]>();
  for (const combo of game.combos) {
    const middle = combo.tiles[1];
    eventsByTile.set(middle, [...(eventsByTile.get(middle) ?? []), combo]);
  }

  return (
    <section className="screen game">
      <header className="hud">
        <div className="timer" aria-label="Time">
          {formatTime(elapsed)}
        </div>
        <div className="progress" aria-label={`${mature} of ${TILE_COUNT} mature`}>
          <img src={mushroomSrc("spotted-cap", 3)} alt="" />
          <div className="bar">
            <div className="fill" style={{ width: `${(mature / TILE_COUNT) * 100}%` }} />
          </div>
          <span>
            {mature}/{TILE_COUNT}
          </span>
        </div>
        <button className="btn icon" onClick={onToggleMute} aria-label={muted ? "Unmute music" : "Mute music"}>
          {muted ? <SpeakerOff /> : <SpeakerOn />}
        </button>
      </header>

      <div className="garden">
        {game.tiles.map((tile, i) => {
          const growable = tile.stage !== null && tile.stage < 3;
          return (
            <button
              key={i}
              className={`tile${tile.stage === null ? " empty" : ""}${growable ? " growable" : ""}${
                tile.stage === 3 ? " mature" : ""
              }`}
              onClick={() => onTileClick(i)}
              disabled={!growable}
              aria-label={tile.stage === null ? "Empty land" : `${tile.species} stage ${tile.stage + 1} of 4`}
            >
              <span className="soil" />
              {tile.stage !== null && (
                <img
                  key={tile.stage}
                  className={`sprite stage-${tile.stage}`}
                  src={mushroomSrc(tile.species, tile.stage)}
                  alt=""
                  draggable={false}
                />
              )}
              {eventsByTile.get(i)?.map((combo) => (
                <img
                  key={combo.key}
                  className={`event ${combo.direction}`}
                  src={EVENTS[combo.species].src}
                  alt={EVENTS[combo.species].name}
                  draggable={false}
                />
              ))}
            </button>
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
}

function Results({ game, time, best, newBest, onPlayAgain }: ResultsProps) {
  const counts = countBySpecies(game.combos);
  return (
    <section className="screen results">
      <div className="panel wide">
        <h2 className="conquered">THE GARDEN HAS BEEN CONQUERED!</h2>
        <dl className="stats">
          <div className="stat highlight">
            <dt>Conquest Time</dt>
            <dd>{formatTime(time)}</dd>
          </div>
          <div className="stat highlight">
            <dt>Best Time</dt>
            <dd>
              {best !== null ? formatTime(best) : "-"}
              {newBest && <span className="badge">New!</span>}
            </dd>
          </div>
          <div className="stat">
            <dt>
              <img src={mushroomSrc("puffball", 3)} alt="" />
              Mushrooms Grown
            </dt>
            <dd>{matureCount(game.tiles)}</dd>
          </div>
          {SPECIES.map((s) => (
            <div className="stat" key={s}>
              <dt>
                <img src={EVENTS[s].src} alt="" />
                {EVENTS[s].plural}
              </dt>
              <dd>{counts[s]}</dd>
            </div>
          ))}
          <div className="stat total">
            <dt>Total Combos Triggered</dt>
            <dd>{game.combos.length}</dd>
          </div>
        </dl>
        <button className="btn primary" onClick={onPlayAgain}>
          Play Again
        </button>
      </div>
    </section>
  );
}

function SpeakerOn() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
      <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
    </svg>
  );
}

function SpeakerOff() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
      <path d="M16.5 9.5l5 5M21.5 9.5l-5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
