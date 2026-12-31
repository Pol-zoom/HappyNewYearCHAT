import { useEffect, useRef } from "react";
import type { RefObject } from "react";
import { CONFIG } from "../config";
import type { AudioLevels } from "../hooks/useAudioReactive";

interface MatrixRainProps {
  audioDataRef: RefObject<AudioLevels>;
}

export default function MatrixRain({ audioDataRef }: MatrixRainProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!CONFIG.effects.matrixEnabled) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let width = 0;
    let height = 0;
    let animation = 0;
    let drops: number[] = [];
    const fontSize = 15;
    const chars = "01アイウエオカキクケコサシスセソ雪冬光星";

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drops = Array.from(
        { length: Math.ceil(width / fontSize) },
        () => Math.random() * -100
      );
    };

    resize();
    window.addEventListener("resize", resize);

    const draw = () => {
      const { bass, mid, treble, energy } = audioDataRef.current;

      const trailAlpha = Math.max(0.055, 0.14 - energy * 0.075);
      ctx.fillStyle = `rgba(9, 5, 17, ${trailAlpha})`;
      ctx.fillRect(0, 0, width, height);
      ctx.font = `${fontSize}px monospace`;

      const speedBoost = 0.45 + bass * 2.4 + energy * 0.8;
      const glowChance = 0.96 - treble * 0.18;
      const cyanChance = 0.72 - mid * 0.25;

      for (let index = 0; index < drops.length; index++) {
        const drop = drops[index];
        const char = chars[Math.floor(Math.random() * chars.length)];
        const x = index * fontSize;
        const y = drop * fontSize;

        const isHeadFlash = Math.random() > glowChance;
        const isAccent = Math.random() > cyanChance;

        if (isHeadFlash) {
          ctx.fillStyle = CONFIG.theme.text;
          ctx.shadowBlur = 14 + treble * 18;
          ctx.shadowColor = CONFIG.theme.accent;
        } else if (isAccent) {
          ctx.fillStyle = CONFIG.theme.secondary;
          ctx.shadowBlur = 8 + mid * 12;
          ctx.shadowColor = CONFIG.theme.secondary;
        } else {
          ctx.fillStyle = CONFIG.theme.primary;
          ctx.shadowBlur = 4 + bass * 10;
          ctx.shadowColor = CONFIG.theme.primary;
        }

        ctx.fillText(char, x, y);

        if (y > height && Math.random() > 0.975) {
          drops[index] = Math.random() * -25;
        } else {
          drops[index] += speedBoost * (0.65 + (index % 5) * 0.12);
        }
      }

      ctx.shadowBlur = 0;
      animation = requestAnimationFrame(draw);
    };

    animation = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(animation);
      window.removeEventListener("resize", resize);
    };
  }, [audioDataRef]);

  if (!CONFIG.effects.matrixEnabled) return null;

  return (
    <canvas
      ref={canvasRef}
      className="matrix-canvas"
      aria-hidden="true"
      style={{ opacity: CONFIG.effects.matrixOpacity }}
    />
  );
}