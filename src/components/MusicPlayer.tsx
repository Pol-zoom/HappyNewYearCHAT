import type { RefObject } from "react";
import { CONFIG } from "../config";

interface MusicPlayerProps {
  audioRef: RefObject<HTMLAudioElement | null>;
  isPlaying: boolean;
  volume: number;
  error: string;
  onToggle: () => void;
  onVolumeChange: (value: number) => void;
}

export default function MusicPlayer({
  audioRef,
  isPlaying,
  volume,
  error,
  onToggle,
  onVolumeChange,
}: MusicPlayerProps) {
  return (
    <section className="music-player" aria-label={CONFIG.music.title}>
      <audio
        ref={audioRef}
        src={`${import.meta.env.BASE_URL}${CONFIG.music.file}`}
        preload="auto"
        loop
      />

      <div className="music-player__visual">
        <div className={`music-player__disc ${isPlaying ? "is-playing" : ""}`}>
          <span />
        </div>
      </div>

      <div className="music-player__info">
        <span className="music-player__eyebrow">NOW TRANSMITTING</span>
        <strong className="music-player__title">{CONFIG.music.title}</strong>
        <span className="music-player__artist">{CONFIG.music.artist}</span>
        <span className="music-player__status">
          <i className={isPlaying ? "is-active" : ""} />
          {isPlaying ? CONFIG.ui.soundOn : CONFIG.ui.soundOff}
        </span>
      </div>

      <button
        type="button"
        className="music-player__toggle"
        onClick={onToggle}
        aria-pressed={isPlaying}
        aria-label={isPlaying ? "Pause music" : "Play music"}
      >
        {isPlaying ? "Ⅱ" : "▶"}
      </button>

      <div className="music-player__volume">
        <span>VOL</span>
        <input
          type="range"
          min="0"
          max="1"
          step="0.01"
          value={volume}
          onChange={(event) => onVolumeChange(Number(event.target.value))}
          aria-label="Volume"
        />
        <span>{Math.round(volume * 100)}%</span>
      </div>

      {error && <span className="music-player__error">{error}</span>}
    </section>
  );
}