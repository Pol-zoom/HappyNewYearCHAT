import { useCallback, useEffect, useRef, useState } from "react";
import { CONFIG } from "../config";

export interface AudioLevels {
  bass: number;
  mid: number;
  treble: number;
  energy: number;
  peak: number;
}

export function useAudioReactive() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const frequenciesRef = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const contextRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<MediaElementAudioSourceNode | null>(null);

  const levelsRef = useRef<AudioLevels>({
    bass: 0,
    mid: 0,
    treble: 0,
    energy: 0,
    peak: 0,
  });

  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolumeState] = useState<number>(CONFIG.music.initialVolume);
  const [error, setError] = useState("");

  const initializeAudio = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return false;

    try {
      const AudioContextClass =
        window.AudioContext ||
        (
          window as typeof window & {
            webkitAudioContext?: typeof AudioContext;
          }
        ).webkitAudioContext;

      if (!AudioContextClass) {
        throw new Error("Web Audio API не поддерживается.");
      }

      if (!contextRef.current) {
        const context = new AudioContextClass();
        const analyser = context.createAnalyser();
        analyser.fftSize = 1024;
        analyser.smoothingTimeConstant = 0.78;

        const source = context.createMediaElementSource(audio);
        source.connect(analyser);
        analyser.connect(context.destination);

        contextRef.current = context;
        analyserRef.current = analyser;
        sourceRef.current = source;
        frequenciesRef.current = new Uint8Array(analyser.frequencyBinCount);
      }

      if (contextRef.current.state === "suspended") {
        await contextRef.current.resume();
      }

      await audio.play();
      setError("");
      setIsPlaying(true);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Не удалось запустить музыку.");
      setIsPlaying(false);
      return false;
    }
  }, []);

  const ensurePlaying = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return false;
    if (!audio.paused) {
      setIsPlaying(true);
      return true;
    }
    return initializeAudio();
  }, [initializeAudio]);

  const togglePlay = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!audio.paused) {
      audio.pause();
      setIsPlaying(false);
      return;
    }

    await initializeAudio();
  }, [initializeAudio]);

  const setVolume = useCallback((value: number) => {
    const normalized = Math.max(0, Math.min(1, value));
    setVolumeState(normalized);
    if (audioRef.current) {
      audioRef.current.volume = normalized;
    }
  }, []);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  useEffect(() => {
    let frame = 0;
    let running = true;

    const average = (data: Uint8Array, start: number, end: number) => {
      const limit = Math.min(end, data.length);
      let total = 0;
      for (let i = start; i < limit; i++) total += data[i];
      return limit > start ? total / (limit - start) / 255 : 0;
    };

    const update = () => {
      if (!running) return;
      const audio = audioRef.current;
      const analyser = analyserRef.current;
      const frequencies = frequenciesRef.current;
      const prev = levelsRef.current;

      if (analyser && frequencies && audio && !audio.paused) {
        analyser.getByteFrequencyData(frequencies);
        const bass = average(frequencies, 0, 12);
        const mid = average(frequencies, 12, 90);
        const treble = average(frequencies, 90, 250);
        const energy = bass * 0.48 + mid * 0.32 + treble * 0.2;

        levelsRef.current = {
          bass: prev.bass * 0.68 + bass * 0.32,
          mid: prev.mid * 0.68 + mid * 0.32,
          treble: prev.treble * 0.68 + treble * 0.32,
          energy: prev.energy * 0.68 + energy * 0.32,
          peak: Math.max(prev.peak * 0.96, energy),
        };
      } else {
        levelsRef.current = {
          bass: prev.bass * 0.9,
          mid: prev.mid * 0.9,
          treble: prev.treble * 0.9,
          energy: prev.energy * 0.9,
          peak: prev.peak * 0.94,
        };
      }

      frame = requestAnimationFrame(update);
    };

    frame = requestAnimationFrame(update);
    return () => {
      running = false;
      cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onPause = () => setIsPlaying(false);
    const onPlay = () => {
      setError("");
      setIsPlaying(true);
    };
    const onEnded = () => setIsPlaying(false);
    const onError = () => setError(`Не удалось загрузить ${CONFIG.music.file}.`);

    audio.addEventListener("pause", onPause);
    audio.addEventListener("play", onPlay);
    audio.addEventListener("ended", onEnded);
    audio.addEventListener("error", onError);

    return () => {
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("error", onError);
    };
  }, []);

  useEffect(() => {
    return () => {
      sourceRef.current?.disconnect();
      analyserRef.current?.disconnect();
      void contextRef.current?.close();
    };
  }, []);

  return {
    audioRef,
    analyserRef,
    levelsRef,
    isPlaying,
    volume,
    error,
    ensurePlaying,
    togglePlay,
    setVolume,
  };
}
