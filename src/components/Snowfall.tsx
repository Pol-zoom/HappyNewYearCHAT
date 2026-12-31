import { useEffect, useRef } from "react";
import { CONFIG } from "../config";

interface Snowflake {
  x: number;
  y: number;
  size: number;
  speed: number;
  drift: number;
  phase: number;
  opacity: number;
}

export default function Snowfall() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!CONFIG.effects.snowfallEnabled) return;

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let width = 0;
    let height = 0;
    let animation = 0;
    let flakes: Snowflake[] = [];

    const createFlakes = () =>
      Array.from({ length: CONFIG.effects.snowAmount }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        size: Math.random() * 3 + 0.7,
        speed: Math.random() * 1.2 + 0.35,
        drift: Math.random() * 0.8 + 0.2,
        phase: Math.random() * Math.PI * 2,
        opacity: Math.random() * 0.65 + 0.2,
      }));

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      flakes = createFlakes();
    };

    resize();
    window.addEventListener("resize", resize);

    let time = 0;

    const draw = () => {
      time += 0.01;
      ctx.clearRect(0, 0, width, height);

      flakes.forEach((flake) => {
        flake.y += flake.speed;
        flake.x += Math.sin(time + flake.phase) * flake.drift;

        if (flake.y > height + 10) {
          flake.y = -10;
          flake.x = Math.random() * width;
        }

        if (flake.x > width + 10) flake.x = -10;
        if (flake.x < -10) flake.x = width + 10;

        ctx.beginPath();
        ctx.arc(flake.x, flake.y, flake.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${flake.opacity})`;
        ctx.shadowBlur = flake.size * 5;
        ctx.shadowColor = "#dcbaff";
        ctx.fill();
      });

      ctx.shadowBlur = 0;
      animation = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animation);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="snow-canvas" aria-hidden="true" />;
}
