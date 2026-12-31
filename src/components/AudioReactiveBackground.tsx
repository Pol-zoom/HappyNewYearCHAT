
import { useEffect, useRef } from "react";
import type { RefObject } from "react";
import type { AudioLevels } from "../hooks/useAudioReactive";

interface Props {
  audioDataRef: RefObject<AudioLevels>;
}

interface Particle {
  x: number;
  y: number;
  angle: number;
  speed: number;
  size: number;
  life: number;
  hue: number;
}

export default function AudioReactiveBackground({
  audioDataRef,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d", {
      alpha: true,
    });

    if (!canvas || !context) return;

    let width = 0;
    let height = 0;
    let frame = 0;
    let pulse = 0;
    let rotation = 0;
    let particles: Particle[] = [];

    const maxParticles = 220;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);

      width = window.innerWidth;
      height = window.innerHeight;

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);

      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const createParticles = (amount: number, bass: number) => {
      const centerX = width / 2;
      const centerY = height / 2;

      for (let i = 0; i < amount; i++) {
        if (particles.length >= maxParticles) break;

        particles.push({
          x: centerX + (Math.random() - 0.5) * 25,
          y: centerY + (Math.random() - 0.5) * 25,
          angle: Math.random() * Math.PI * 2,
          speed: 0.6 + Math.random() * 1.8 + bass * 2,
          size: 0.8 + Math.random() * 2.2,
          life: 1,
          hue: Math.random() > 0.5 ? 285 : 190,
        });
      }
    };

    const draw = () => {
      const audio = audioDataRef.current;

      const bass = audio.bass;
      const mid = audio.mid;
      const treble = audio.treble;
      const energy = audio.energy;

      context.clearRect(0, 0, width, height);

      pulse += (bass * 1.15 - pulse) * 0.1;
      rotation += 0.001 + mid * 0.006;

      const centerX = width / 2;
      const centerY = height / 2;
      const minDimension = Math.min(width, height);

      const radius = minDimension * (0.16 + pulse * 0.035);

      const glowRadius =
        Math.max(width, height) * (0.34 + pulse * 0.22);

      const glow = context.createRadialGradient(
        centerX,
        centerY,
        0,
        centerX,
        centerY,
        glowRadius
      );

      glow.addColorStop(
        0,
        `rgba(180, 74, 255, ${0.035 + bass * 0.16})`
      );

      glow.addColorStop(
        0.38,
        `rgba(240, 77, 255, ${0.025 + mid * 0.09})`
      );

      glow.addColorStop(
        0.75,
        `rgba(0, 160, 255, ${0.015 + treble * 0.04})`
      );

      glow.addColorStop(1, "rgba(0, 229, 255, 0)");

      context.fillStyle = glow;
      context.fillRect(0, 0, width, height);

      if (bass > 0.28 && Math.random() > 0.7) {
        createParticles(
          1 + Math.floor(bass * 4),
          bass
        );
      }

      particles = particles.filter(
        (particle) => particle.life > 0
      );

      for (const particle of particles) {
        particle.x +=
          Math.cos(particle.angle) *
          particle.speed *
          (1 + bass * 4);

        particle.y +=
          Math.sin(particle.angle) *
          particle.speed *
          (1 + bass * 4);

        particle.life -= 0.008 + energy * 0.012;

        context.beginPath();

        context.arc(
          particle.x,
          particle.y,
          particle.size * (1 + treble * 1.5),
          0,
          Math.PI * 2
        );

        context.fillStyle =
          `hsla(${particle.hue}, 100%, 75%, ${Math.max(
            0,
            particle.life * 0.7
          )})`;

        context.shadowBlur = 12;
        context.shadowColor = `hsla(${particle.hue}, 100%, 70%, 0.8)`;
        context.fill();
      }

      context.shadowBlur = 0;

      for (let ring = 0; ring < 5; ring++) {
        const ringRadius =
          radius +
          ring * minDimension * 0.055 +
          bass * (25 + ring * 10);

        context.beginPath();

        context.arc(
          centerX,
          centerY,
          ringRadius,
          0,
          Math.PI * 2
        );

        context.strokeStyle =
          `rgba(180, 74, 255, ${0.025 + energy * 0.1 - ring * 0.009})`;

        context.lineWidth = 1 + bass * 1.8;
        context.stroke();
      }

      const barCount = 96;
      const barRadius = minDimension * 0.12;

      for (let i = 0; i < barCount; i++) {
        const angle =
          (i / barCount) * Math.PI * 2 + rotation;

        const frequencyPosition =
          Math.floor((i / barCount) * 256);

        const frequency =
          frequencyPosition < 12
            ? bass
            : frequencyPosition < 90
              ? mid
              : treble;

        const wave =
          Math.sin(i * 0.24 + rotation * 5) * 0.5 + 0.5;

        const barHeight =
          4 +
          frequency * 65 +
          wave * energy * 12;

        const x1 =
          centerX + Math.cos(angle) * barRadius;

        const y1 =
          centerY + Math.sin(angle) * barRadius;

        const x2 =
          centerX + Math.cos(angle) * (barRadius + barHeight);

        const y2 =
          centerY + Math.sin(angle) * (barRadius + barHeight);

        context.beginPath();
        context.moveTo(x1, y1);
        context.lineTo(x2, y2);

        context.strokeStyle =
          i % 4 === 0
            ? `rgba(0, 229, 255, ${0.12 + treble * 0.6})`
            : `rgba(240, 77, 255, ${0.1 + frequency * 0.55})`;

        context.lineWidth = 1.5 + frequency * 1.5;
        context.stroke();
      }

      context.beginPath();

      context.arc(
        centerX,
        centerY,
        radius * (0.7 + bass * 0.25),
        0,
        Math.PI * 2
      );

      context.strokeStyle =
        `rgba(220, 160, 255, ${0.08 + energy * 0.2})`;

      context.lineWidth = 1.5;
      context.stroke();

      frame = requestAnimationFrame(draw);
    };

    resize();

    window.addEventListener("resize", resize);

    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
    };
  }, [audioDataRef]);

  return (
    <canvas
      ref={canvasRef}
      className="audio-reactive-background"
      aria-hidden="true"
    />
  );
}
