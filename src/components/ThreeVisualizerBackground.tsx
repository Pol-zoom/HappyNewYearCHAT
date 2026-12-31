import { useEffect, useRef } from "react";
import type { RefObject } from "react";
import { Visualizer } from "threejs-visualisers";
import { CONFIG } from "../config";

interface Props {
  analyserRef: RefObject<AnalyserNode | null>;
  theme?: string;
  fps?: number;
}

export default function ThreeVisualizerBackground({
  analyserRef,
  theme = "warp",
  fps = 30,
}: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!CONFIG.effects.particlesEnabled) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const el = containerRef.current;
    if (!el) return;

    const visualizer = new Visualizer(el, {
      analyser: () => analyserRef.current,
      theme,
      quality: "auto",
      fps,
      autoStart: true,
    });

    return () => {
      visualizer.destroy?.();
    };
  }, [analyserRef, theme, fps]);

  if (!CONFIG.effects.particlesEnabled) return null;

  return (
    <div
      ref={containerRef}
      className="audio-reactive-background"
      aria-hidden="true"
    />
  );
}   