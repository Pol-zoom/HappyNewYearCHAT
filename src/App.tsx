import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import MatrixRain from "./components/MatrixRain";
import Snowfall from "./components/Snowfall";
import Fireworks from "./components/Fireworks";
import NeonPanel from "./components/NeonPanel";
import SpecialWishesPanel from "./components/SpecialWishesPanel";
import MusicPlayer from "./components/MusicPlayer";
import { useAudioReactive } from "./hooks/useAudioReactive";
import type { AudioLevels } from "./hooks/useAudioReactive";
import { CONFIG } from "./config";

const AUDIO_KEYS: ReadonlyArray<keyof AudioLevels> = [
  "energy",
  "bass",
  "mid",
  "treble",
];

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const MOBILE_STACK_QUERY = "(max-width: 1024px)";
const CELEBRATE_COOLDOWN_MS = 180;

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

function smoothAudioLevel(current: number, target: number, dtScale: number): number {
  const rate = target > current ? 0.34 : 0.12;
  const alpha = 1 - Math.pow(1 - rate, dtScale);
  const next = current + (target - current) * alpha;
  return next < 0.002 && target === 0 ? 0 : next;
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia(REDUCED_MOTION_QUERY).matches
      : false
  );

  useEffect(() => {
    const media = window.matchMedia(REDUCED_MOTION_QUERY);
    const handleChange = (event: MediaQueryListEvent) => {
      setReduced(event.matches);
    };

    media.addEventListener("change", handleChange);
    return () => media.removeEventListener("change", handleChange);
  }, []);

  return reduced;
}

export default function App() {
  const appRef = useRef<HTMLDivElement | null>(null);
  const specialSlotRef = useRef<HTMLElement | null>(null);
  const lastCelebrateAtRef = useRef(0);

  const smoothedAudioRef = useRef<AudioLevels>({
    energy: 0,
    bass: 0,
    mid: 0,
    treble: 0,
  });
  const writtenAudioRef = useRef<AudioLevels>({
    energy: -1,
    bass: -1,
    mid: -1,
    treble: -1,
  });

  const [fireworksTrigger, setFireworksTrigger] = useState(0);
  const [isFinished, setIsFinished] = useState(false);

  const prefersReducedMotion = usePrefersReducedMotion();
  const music = useAudioReactive();

  const ensurePlayingRef = useRef(music.ensurePlaying);
  const togglePlayRef = useRef(music.togglePlay);

  useEffect(() => {
    ensurePlayingRef.current = music.ensurePlaying;
    togglePlayRef.current = music.togglePlay;
  }, [music.ensurePlaying, music.togglePlay]);

  const celebrate = useCallback(() => {
    Promise.resolve(ensurePlayingRef.current()).catch(() => {
      // Ошибки автовоспроизведения обрабатываются внутри useAudioReactive
    });

    const now = performance.now();
    if (now - lastCelebrateAtRef.current < CELEBRATE_COOLDOWN_MS) return;
    lastCelebrateAtRef.current = now;
    setFireworksTrigger((value) => value + 1);
  }, []);

  // Плавная синхронизация аудио-переменных для фона и матрицы с затуханием при паузе
  useEffect(() => {
    const el = appRef.current;
    if (!el) return;

    if (prefersReducedMotion) {
      for (const key of AUDIO_KEYS) {
        smoothedAudioRef.current[key] = 0;
        writtenAudioRef.current[key] = 0;
        el.style.setProperty(`--audio-${key}`, "0");
      }
      return;
    }

    let frameId = 0;
    let running = true;
    let lastTime = performance.now();

    const stopLoop = () => {
      if (frameId) {
        window.cancelAnimationFrame(frameId);
        frameId = 0;
      }
    };

    const tick = (now: number) => {
      if (!running || document.hidden) {
        frameId = 0;
        return;
      }

      const dtScale = Math.min(Math.max((now - lastTime) / 16.667, 0.25), 3);
      lastTime = now;

      const source = music.isPlaying ? music.levelsRef?.current : null;
      const smoothed = smoothedAudioRef.current;
      const written = writtenAudioRef.current;
      let hasEnergy = false;

      for (const key of AUDIO_KEYS) {
        const target = source ? clamp01(source[key]) : 0;
        const next = smoothAudioLevel(smoothed[key], target, dtScale);
        smoothed[key] = next;
        if (next > 0) hasEnergy = true;

        if (Math.abs(next - written[key]) >= 0.002) {
          written[key] = next;
          el.style.setProperty(`--audio-${key}`, next.toFixed(3));
        }
      }

      if (music.isPlaying || hasEnergy) {
        frameId = window.requestAnimationFrame(tick);
      } else {
        frameId = 0;
      }
    };

    const startLoop = () => {
      if (!running || document.hidden || frameId) return;
      lastTime = performance.now();
      frameId = window.requestAnimationFrame(tick);
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        startLoop();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    startLoop();

    return () => {
      running = false;
      stopLoop();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [music.isPlaying, music.levelsRef, prefersReducedMotion]);

  // На узких экранах мягко подкручиваем к появившейся панели особых пожеланий
  useEffect(() => {
    if (!isFinished) return;
    if (!window.matchMedia(MOBILE_STACK_QUERY).matches) return;

    const timerId = window.setTimeout(() => {
      specialSlotRef.current?.scrollIntoView({
        behavior: prefersReducedMotion ? "auto" : "smooth",
        block: "nearest",
      });
    }, 160);

    return () => window.clearTimeout(timerId);
  }, [isFinished, prefersReducedMotion]);

  // Горячие клавиши: M — музыка, F — салют (работают в любой раскладке)
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        event.defaultPrevented ||
        event.repeat ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        target?.closest("input, textarea, select, [contenteditable='true']")
      ) {
        return;
      }

      if (event.code === "KeyM") {
        event.preventDefault();
        togglePlayRef.current();
      } else if (event.code === "KeyF") {
        event.preventDefault();
        celebrate();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [celebrate]);

  return (
    <div
      ref={appRef}
      className="app"
      data-playing={music.isPlaying}
      data-finished={isFinished}
      style={
        {
          "--audio-energy": "0",
          "--audio-bass": "0",
          "--audio-mid": "0",
          "--audio-treble": "0",
        } as CSSProperties
      }
    >
      <MatrixRain audioDataRef={music.levelsRef} />
      {CONFIG.effects.snowfallEnabled && !prefersReducedMotion && <Snowfall />}
      <Fireworks trigger={fireworksTrigger} />

      <div className="app__ambient app__ambient--left" aria-hidden="true" />
      <div className="app__ambient app__ambient--right" aria-hidden="true" />
      <div className="app__grid" aria-hidden="true" />
      <div className="app__vignette" aria-hidden="true" />

      <header className="app-header">
        <div className="app-header__brand">
          <span className="app-header__symbol" aria-hidden="true">
            {CONFIG.branding.logoText}
          </span>
          <span>{CONFIG.branding.projectName}</span>
        </div>

        <div className="app-header__status">
          <span aria-hidden="true" />
          {CONFIG.ui.statusOnline}
        </div>
      </header>

      <main className="app__content" id="main-content">
        <div className={`app__stage-split ${isFinished ? "is-split" : ""}`}>
          <NeonPanel
            onCelebrate={celebrate}
            onFinishChange={setIsFinished}
            audioDataRef={music.levelsRef}
          />
          {isFinished && (
            <aside
              ref={specialSlotRef}
              className="app__special-slot"
              aria-label="Особые пожелания"
            >
              <SpecialWishesPanel />
            </aside>
          )}
        </div>

        <MusicPlayer
          audioRef={music.audioRef}
          isPlaying={music.isPlaying}
          volume={music.volume}
          error={music.error}
          onToggle={music.togglePlay}
          onVolumeChange={music.setVolume}
        />
      </main>

      <footer className="app-footer">
        <span>
          {CONFIG.branding.projectName} // {CONFIG.newYear.year}
        </span>
        <span>{CONFIG.branding.footerText}</span>
      </footer>
    </div>
  );
}