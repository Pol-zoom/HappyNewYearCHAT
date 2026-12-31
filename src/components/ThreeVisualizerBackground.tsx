import { useEffect, useRef } from "react";
import type { RefObject } from "react";
import { Visualizer } from "threejs-visualisers";
import { CONFIG } from "../config";

type VisualizerOptions = NonNullable<ConstructorParameters<typeof Visualizer>[1]>;
type VisualizerTheme = NonNullable<VisualizerOptions["theme"]>;

interface Props {
  analyserRef: RefObject<AnalyserNode | null>;
  theme?: VisualizerTheme;
  fps?: number;
}

function cleanupVisualizer(instance: object): void {
  if ("destroy" in instance && typeof instance.destroy === "function") {
    instance.destroy.call(instance);
    return;
  }

  if ("dispose" in instance && typeof instance.dispose === "function") {
    instance.dispose.call(instance);
    return;
  }

  if ("stop" in instance && typeof instance.stop === "function") {
    instance.stop.call(instance);
  }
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
      cleanupVisualizer(visualizer);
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
