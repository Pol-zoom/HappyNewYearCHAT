import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent, RefObject } from "react";
import { CONFIG } from "../config";
import type { AudioLevels } from "../hooks/useAudioReactive";

type TerminalPhase = "idle" | "streaming" | "complete";

interface MessageTerminalProps {
  started: boolean;
  finished: boolean;
  currentWish: number;
  wishes: readonly string[];
  finalMessage: string;
  audioDataRef?: RefObject<AudioLevels>;
}

const EQ_BARS = [
  { weight: 0.55, band: "bass" },
  { weight: 0.85, band: "bass" },
  { weight: 1.0, band: "mid" },
  { weight: 0.75, band: "mid" },
  { weight: 0.9, band: "treble" },
  { weight: 0.55, band: "treble" },
] as const;

const AUDIO_KEYS: ReadonlyArray<keyof AudioLevels> = [
  "energy",
  "bass",
  "mid",
  "treble",
];

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function getCharDelay(char: string): number {
  if (char === "." || char === "!" || char === "?" || char === "…") return 260;
  if (char === "\n") return 200;
  if (char === "," || char === ";" || char === ":" || char === "—" || char === "–") {
    return 135;
  }
  if (char === " ") return 42;
  return 30;
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

function smoothAudioLevel(current: number, target: number, dtScale: number): number {
  const rate = target > current ? 0.36 : 0.14;
  const alpha = 1 - Math.pow(1 - rate, dtScale);
  const next = current + (target - current) * alpha;
  return next < 0.002 && target === 0 ? 0 : next;
}

export default function MessageTerminal({
  started,
  finished,
  currentWish,
  wishes,
  finalMessage,
  audioDataRef,
}: MessageTerminalProps) {
  const frameRef = useRef<HTMLDivElement | null>(null);

  const phase: TerminalPhase = !started
    ? "idle"
    : finished
      ? "complete"
      : "streaming";

  const activeText = useMemo(() => {
    if (phase === "complete") return finalMessage ?? "";
    if (phase === "streaming" && currentWish >= 0) return wishes?.[currentWish] ?? "";
    return "";
  }, [phase, currentWish, wishes, finalMessage]);

  const chars = useMemo(() => Array.from(activeText), [activeText]);
  const totalChars = chars.length;
  const packetKey = `${phase}:${currentWish}:${activeText}`;

  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia(REDUCED_MOTION_QUERY).matches
      : false
  );

  useEffect(() => {
    const media = window.matchMedia(REDUCED_MOTION_QUERY);
    const handleChange = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches);
    };

    media.addEventListener("change", handleChange);
    return () => media.removeEventListener("change", handleChange);
  }, []);

  const [typingState, setTypingState] = useState<{ key: string; count: number }>({
    key: packetKey,
    count: 0,
  });
  const [skippedKey, setSkippedKey] = useState<string | null>(null);

  const isSkipped = skippedKey === packetKey;
  const typedLength =
    phase === "idle"
      ? 0
      : prefersReducedMotion || isSkipped
        ? totalChars
        : typingState.key === packetKey
          ? Math.min(typingState.count, totalChars)
          : 0;

  useEffect(() => {
    if (phase === "idle" || totalChars === 0 || prefersReducedMotion || isSkipped) {
      return;
    }

    let idx = 0;
    let elapsed = 0;
    let nextDelay = 220;
    let lastTime = performance.now();
    let frameId = 0;
    let cancelled = false;

    const tick = (now: number) => {
      if (cancelled) return;

      const dt = Math.min(Math.max(now - lastTime, 0), 64);
      lastTime = now;
      elapsed += dt;

      if (elapsed >= nextDelay) {
        while (elapsed >= nextDelay && idx < totalChars) {
          elapsed -= nextDelay;
          const char = chars[idx];
          idx += 1;
          nextDelay = getCharDelay(char);
        }
        setTypingState({ key: packetKey, count: idx });
      }

      if (idx < totalChars) {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    frameId = window.requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frameId);
    };
  }, [chars, totalChars, packetKey, phase, prefersReducedMotion, isSkipped]);

  useEffect(() => {
    const el = frameRef.current;
    if (!el || !audioDataRef) return;

    const smoothed: AudioLevels = {
      energy: 0,
      bass: 0,
      mid: 0,
      treble: 0,
      peak: 0,
    };
    const written: AudioLevels = {
      energy: -1,
      bass: -1,
      mid: -1,
      treble: -1,
      peak: -1,
    };
    let lastTime = performance.now();
    let frameId = 0;
    let running = true;

    const syncAudioVars = (now: number) => {
      if (!running) return;

      const dtScale = Math.min(Math.max((now - lastTime) / 16.667, 0.25), 3);
      lastTime = now;
      const levels = audioDataRef.current;

      for (const key of AUDIO_KEYS) {
        const target = levels ? clamp01(levels[key]) : 0;
        const next = smoothAudioLevel(smoothed[key], target, dtScale);
        smoothed[key] = next;

        if (Math.abs(next - written[key]) >= 0.002) {
          written[key] = next;
          el.style.setProperty(`--audio-${key}`, next.toFixed(3));
        }
      }

      frameId = window.requestAnimationFrame(syncAudioVars);
    };

    frameId = window.requestAnimationFrame(syncAudioVars);

    return () => {
      running = false;
      window.cancelAnimationFrame(frameId);
    };
  }, [audioDataRef]);

  const isTyping = phase !== "idle" && typedLength < totalChars;
  const typingProgress =
    phase === "idle" || totalChars === 0 ? 0 : typedLength / totalChars;

  const revealInstant = useCallback(() => {
    if (!isTyping) return;
    setSkippedKey(packetKey);
  }, [isTyping, packetKey]);

  const handleBodyClick = useCallback(() => {
    if (!isTyping) return;
    const selected = window.getSelection()?.toString();
    if (selected) return;
    revealInstant();
  }, [isTyping, revealInstant]);

  const handleBodyKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      if (!isTyping) return;
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        revealInstant();
      }
    },
    [isTyping, revealInstant]
  );

  const textSegments = useMemo(() => {
    if (phase === "idle") return null;

    let wordStart = typedLength;
    while (wordStart > 0 && !/\s/.test(chars[wordStart - 1])) {
      wordStart -= 1;
    }

    let wordEnd = typedLength;
    while (wordEnd < totalChars && !/\s/.test(chars[wordEnd])) {
      wordEnd += 1;
    }

    return {
      beforeWord: chars.slice(0, wordStart).join(""),
      activeWordVisible: chars.slice(wordStart, typedLength).join(""),
      activeWordHidden: chars.slice(typedLength, wordEnd).join(""),
      afterWord: chars.slice(wordEnd).join(""),
      keepWordTogether: wordEnd - wordStart <= 28,
    };
  }, [phase, chars, totalChars, typedLength]);

  const wishCount = wishes?.length ?? 0;
  const headerLabel =
    phase === "complete"
      ? `SYSTEM // ${CONFIG.newYear.year} COMPLETE`
      : phase === "streaming"
        ? `SYSTEM // PACKET ${String(Math.max(1, currentWish + 1)).padStart(2, "0")} OF ${String(wishCount).padStart(2, "0")}`
        : `SYSTEM // ${CONFIG.newYear.year} STANDBY`;

  return (
    <div
      className={`msg-terminal msg-terminal--${phase}`}
      data-phase={phase}
      data-typing={isTyping}
    >
      <div
        ref={frameRef}
        className="msg-terminal__frame"
        style={
          {
            "--audio-energy": "0",
            "--audio-bass": "0",
            "--audio-mid": "0",
            "--audio-treble": "0",
            "--type-progress": typingProgress.toFixed(4),
          } as CSSProperties
        }
      >
        <div className="msg-terminal__header">
          <span className="msg-terminal__spark" aria-hidden="true">
            ✦
          </span>
          <span className="msg-terminal__label">{headerLabel}</span>
          <span className="msg-terminal__eq" aria-hidden="true">
            {EQ_BARS.map((bar, i) => (
              <i
                key={i}
                style={
                  {
                    "--bar-weight": bar.weight,
                    "--bar-level": `var(--audio-${bar.band})`,
                  } as CSSProperties
                }
              />
            ))}
          </span>
          <span className="msg-terminal__progress" aria-hidden="true">
            <i />
          </span>
        </div>

        <span className="sr-only" aria-live="polite">
          {phase === "idle" ? "Ожидание входящего потока" : activeText}
        </span>

        <div
          className="msg-terminal__body"
          data-can-skip={isTyping}
          role={isTyping ? "button" : undefined}
          tabIndex={isTyping ? 0 : undefined}
          aria-label={isTyping ? "Показать сообщение полностью" : undefined}
          onClick={handleBodyClick}
          onKeyDown={handleBodyKeyDown}
        >
          {phase === "idle" && (
            <div className="msg-terminal__idle">
              <span className="msg-terminal__prompt">&gt;</span>
              <span className="msg-terminal__placeholder">
                ОЖИДАНИЕ ВХОДЯЩЕГО ПОТОКА...
              </span>
              <span className="msg-terminal__cursor" aria-hidden="true" />
            </div>
          )}

          {phase !== "idle" && textSegments && (
            <div
              key={`${phase}-${currentWish}`}
              className={`msg-terminal__line ${phase === "complete" ? "is-final" : ""}`}
            >
              <span className="msg-terminal__prompt" aria-hidden="true">
                {phase === "complete" ? "★" : ">"}
              </span>
              <p className="msg-terminal__text">
                {textSegments.beforeWord}
                <span
                  className={
                    textSegments.keepWordTogether
                      ? "msg-terminal__active-word"
                      : undefined
                  }
                >
                  {textSegments.activeWordVisible}
                  <span
                    className={`msg-terminal__cursor ${isTyping ? "is-typing" : ""}`}
                    aria-hidden="true"
                  />
                  {textSegments.activeWordHidden && (
                    <span className="msg-terminal__ghost" aria-hidden="true">
                      {textSegments.activeWordHidden}
                    </span>
                  )}
                </span>
                {textSegments.afterWord && (
                  <span className="msg-terminal__ghost" aria-hidden="true">
                    {textSegments.afterWord}
                  </span>
                )}
              </p>
            </div>
          )}

          {phase !== "idle" && (
            <span
              className={`msg-terminal__hint ${isTyping ? "is-visible" : ""}`}
              aria-hidden="true"
            >
              Нажмите на текст, чтобы показать полностью
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
