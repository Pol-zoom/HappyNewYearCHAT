import { useEffect, useRef } from "react";
import { CONFIG } from "../config";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface FireworksProps {
  trigger: number;
}

export default function Fireworks({ trigger }: FireworksProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!CONFIG.effects.fireworksEnabled || trigger === 0) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let width = 0;
    let height = 0;
    let animation = 0;
    let particles: Particle[] = [];
    let rockets: {
      x: number;
      y: number;
      targetY: number;
      speed: number;
      color: string;
    }[] = [];
    const launchTimers: number[] = [];

    const colors = [
      CONFIG.theme.primary,
      CONFIG.theme.secondary,
      CONFIG.theme.accent,
      CONFIG.theme.text,
      "#ff8bda",
    ];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const launch = () => {
      rockets.push({
        x: width * (0.15 + Math.random() * 0.7),
        y: height + 10,
        targetY: height * (0.12 + Math.random() * 0.38),
        speed: 7 + Math.random() * 3,
        color: colors[Math.floor(Math.random() * colors.length)],
      });
    };

    const explode = (x: number, y: number, color: string) => {
      const count = 65 + Math.floor(Math.random() * 45);
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count;
        const speed = 1.2 + Math.random() * 4.5;
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 70 + Math.random() * 35,
          maxLife: 105,
          color,
          size: Math.random() * 2.5 + 1,
        });
      }
    };

    for (let i = 0; i < 8; i++) {
      launchTimers.push(window.setTimeout(launch, i * 230));
    }

    let frames = 0;

    const draw = () => {
      frames++;
      ctx.clearRect(0, 0, width, height);

      if (frames % 45 === 0 && frames < 300) launch();

      rockets = rockets.filter((rocket) => {
        rocket.y -= rocket.speed;

        ctx.beginPath();
        ctx.arc(rocket.x, rocket.y, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = rocket.color;
        ctx.shadowBlur = 14;
        ctx.shadowColor = rocket.color;
        ctx.fill();

        if (rocket.y <= rocket.targetY) {
          explode(rocket.x, rocket.y, rocket.color);
          return false;
        }
        return true;
      });

      ctx.shadowBlur = 0;

      particles = particles.filter((particle) => {
        particle.x += particle.vx;
        particle.y += particle.vy;
        particle.vy += 0.035;
        particle.vx *= 0.99;
        particle.vy *= 0.99;
        particle.life--;

        const alpha = Math.max(0, particle.life / particle.maxLife);
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        ctx.fillStyle = particle.color;
        ctx.globalAlpha = alpha;
        ctx.fill();

        return particle.life > 0;
      });

      ctx.globalAlpha = 1;

      if (frames < 600 || particles.length > 0 || rockets.length > 0) {
        animation = requestAnimationFrame(draw);
      }
    };

    draw();

    return () => {
      launchTimers.forEach((id) => window.clearTimeout(id));
      cancelAnimationFrame(animation);
      window.removeEventListener("resize", resize);
    };
  }, [trigger]);

  if (!CONFIG.effects.fireworksEnabled) return null;

  return <canvas ref={canvasRef} className="fireworks-canvas" aria-hidden="true" />;
}
