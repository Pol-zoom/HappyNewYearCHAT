import { useEffect, useState } from "react";
import type { CSSProperties, RefObject } from "react";
import { CONFIG } from "../config";
import type { AudioLevels } from "../hooks/useAudioReactive";
import MessageTerminal from "./MessageTerminal";

interface NeonPanelProps {
  onCelebrate: () => void;
  onFinishChange?: (finished: boolean) => void;
  audioDataRef?: RefObject<AudioLevels>;
}

export default function NeonPanel({
  onCelebrate,
  onFinishChange,
  audioDataRef,
}: NeonPanelProps) {
  const [started, setStarted] = useState(false);
  const [currentWish, setCurrentWish] = useState(-1);
  const [finished, setFinished] = useState(false);

  const wishes = CONFIG.newYear.greetingText;
  const total = wishes.length;

  useEffect(() => {
    onFinishChange?.(finished);
  }, [finished, onFinishChange]);

  useEffect(() => {
    if (!started || finished) return;

    const delay =
      currentWish === total - 1
        ? CONFIG.newYear.finalDelay
        : CONFIG.newYear.sequenceInterval;

    const timer = window.setTimeout(() => {
      if (currentWish < total - 1) {
        setCurrentWish((value) => value + 1);
      } else {
        setFinished(true);
        onCelebrate();
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [started, currentWish, finished, total, onCelebrate]);

  const reveal = () => {
    if (started) return;
    setStarted(true);
    setCurrentWish(0);
    onCelebrate();
  };

  const skip = () => {
    setCurrentWish(total - 1);
    setFinished(true);
    onCelebrate();
  };

  const restart = () => {
    setStarted(false);
    setCurrentWish(-1);
    setFinished(false);
  };

  const progress = finished
    ? 100
    : started
      ? ((currentWish + 1) / total) * 100
      : 0;

  return (
    <div className={`neon-stack ${started ? "revealed" : ""}`}>
      {/* РАМКА 1: Заголовок и год */}
      <section className="neon-frame neon-frame--hero" aria-label={CONFIG.newYear.mainTitle}>
        <div className="panel-glow" />
        <div className="panel-border" />

        <div className="neon-frame__content">
          <div className="panel-topline">
            <span className="live-indicator">
              <span />
              {CONFIG.ui.statusOnline}
            </span>
            <span className="panel-version">{CONFIG.decoration.version}</span>
          </div>

          <div className="transmission-label">
            <span className="transmission-line" />
            {CONFIG.ui.messageLabel}
            <span className="transmission-line" />
          </div>

          <div className="hero-title">
            <div className="hero-year">
              <span className="year-decoration">{CONFIG.branding.logoText}</span>
              {CONFIG.newYear.year}
              <span className="year-decoration">{CONFIG.branding.logoText}</span>
            </div>

            <h1 data-text={CONFIG.newYear.mainTitle}>{CONFIG.newYear.mainTitle}</h1>
            <p className="hero-subtitle">{CONFIG.newYear.subtitle}</p>
          </div>

          <div className="message-divider">
            <span />
            <div className="divider-diamond" />
            <span />
          </div>

          <h2 className="greeting-content__title">{CONFIG.newYear.greetingTitle}</h2>
        </div>

        <div className="panel-corner corner-tl" />
        <div className="panel-corner corner-tr" />
        <div className="panel-corner corner-bl" />
        <div className="panel-corner corner-br" />
      </section>

      {/* РАМКА 2: Поток, прогресс и кнопки */}
      <section className="neon-frame neon-frame--stream" aria-label="Поток поздравления">
        <div className="panel-border" />

        <div className="neon-frame__content">
          <div className={`greeting-content ${started ? "show" : ""}`}>
            <MessageTerminal
              started={started}
              finished={finished}
              currentWish={currentWish}
              wishes={wishes}
              finalMessage={CONFIG.newYear.finalMessage}
              audioDataRef={audioDataRef}
            />

            {started && (
              <div className="wish-progress">
                <div className="wish-progress__track">
                  <div
                    className="wish-progress__fill"
                    style={{ "--progress": `${progress}%` } as CSSProperties}
                  />
                </div>
                <span>{finished ? "COMPLETE" : `${currentWish + 1} / ${total}`}</span>
              </div>
            )}

            <div className="greeting-signature">
              <span />
              {CONFIG.newYear.signature}
              <span />
            </div>
          </div>

          <div className="panel-actions">
            {!started && (
              <button type="button" className="reveal-button" onClick={reveal}>
                <span className="button-icon">✦</span>
                {CONFIG.ui.startButton}
                <span className="button-arrow">↗</span>
              </button>
            )}

            {started && !finished && (
              <button type="button" className="skip-button" onClick={skip}>
                {CONFIG.ui.skipButton}
                <span>↗</span>
              </button>
            )}

            {finished && (
              <button
                type="button"
                className="reveal-button restart-button"
                onClick={restart}
              >
                <span className="button-icon">↻</span>
                {CONFIG.ui.restartButton}
              </button>
            )}
          </div>

          <div className="panel-bottomline">
            <span>01 / 01</span>
            <span>NEW YEAR PROTOCOL</span>
            <span>∞</span>
          </div>
        </div>

        <div className="panel-corner corner-tl" />
        <div className="panel-corner corner-tr" />
        <div className="panel-corner corner-bl" />
        <div className="panel-corner corner-br" />
        <div className="panel-scanline" />
      </section>
    </div>
  );
}