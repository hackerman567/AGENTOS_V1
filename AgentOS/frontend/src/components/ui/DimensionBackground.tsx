import React, { useEffect, useRef } from "react";
import { useSessionStore } from "../../store/useSessionStore";

export const DimensionBackground: React.FC = () => {
  const { currentDimension, customBgUrl, bgType } = useSessionStore();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || bgType !== "none") return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId: number;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = window.innerWidth;
    let height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Particle pool for Quantum Rift & Chrono Fractal
    const activeParticles: Array<{
      x: number;
      y: number;
      size: number;
      speedX: number;
      speedY: number;
      color: string;
      alpha: number;
      angle?: number;
      spin?: number;
    }> = [];

    const colorsMap: Record<string, string[]> = {
      "quantum-rift": ["#6366F1", "#A855F7", "#ec4899", "#818CF8", "#4F46E5"],
      "cyber-net": ["#06B6D4", "#0891B2", "#22D3EE", "#00F5FF", "#10B981"],
      "chrono-fractal": ["#F97316", "#EC4899", "#D946EF", "#EAB308", "#FF2E93"]
    };

    const colors = colorsMap[currentDimension] || colorsMap["quantum-rift"];

    // Initialize particles
    for (let i = 0; i < 70; i++) {
      activeParticles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        size: Math.random() * 2.5 + 0.5,
        speedX: (Math.random() - 0.5) * 0.4,
        speedY: (Math.random() - 0.5) * 0.4,
        color: colors[Math.floor(Math.random() * colors.length)],
        alpha: Math.random() * 0.7 + 0.1,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.01
      });
    }

    const handleResize = () => {
      if (!canvas) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    window.addEventListener("resize", handleResize);

    // Render loop
    const render = () => {
      ctx.clearRect(0, 0, width, height);

      if (currentDimension === "cyber-net") {
        // Draw cyber perspective grid representation
        ctx.strokeStyle = "rgba(6, 182, 212, 0.04)";
        ctx.lineWidth = 1;

        // Draw perspective lines
        const linesCount = 20;
        const horizon = height * 0.45;
        for (let i = 0; i <= linesCount; i++) {
          const x = (width / linesCount) * i;
          ctx.beginPath();
          ctx.moveTo(x, height);
          ctx.lineTo(width / 2 + (x - width / 2) * 0.1, horizon);
          ctx.stroke();
        }

        // Draw horizontal lines scrolling downwards
        const time = Date.now() * 0.001;
        const gridLines = 15;
        for (let i = 0; i < gridLines; i++) {
          const ratio = ((i + (time % 1)) / gridLines);
          const y = horizon + (height - horizon) * Math.pow(ratio, 2);
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
          ctx.stroke();
        }

        // Cyber particles cascading
        activeParticles.forEach((p) => {
          p.y += Math.abs(p.speedY) * 2.5 + 0.2;
          if (p.y > height) {
            p.y = 0;
            p.x = Math.random() * width;
          }
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fillStyle = p.color;
          ctx.shadowBlur = 4;
          ctx.shadowColor = p.color;
          ctx.globalAlpha = p.alpha;
          ctx.fill();
        });
      } else if (currentDimension === "chrono-fractal") {
        // Hypnotic warp rays
        const centerX = width / 2;
        const centerY = height / 2;
        const time = Date.now() * 0.0004;

        ctx.save();
        ctx.translate(centerX, centerY);
        ctx.rotate(time * 0.1);

        // Radial pulses
        for (let i = 0; i < 4; i++) {
          const r = ((time * 120 + i * 160) % 500) + 10;
          const grad = ctx.createRadialGradient(0, 0, r * 0.5, 0, 0, r);
          grad.addColorStop(0, "transparent");
          grad.addColorStop(0.5, "rgba(236, 72, 153, 0.015)");
          grad.addColorStop(1, "transparent");
          ctx.strokeStyle = grad;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();

        // Warp particles orbiting center
        activeParticles.forEach((p) => {
          if (p.angle !== undefined && p.spin !== undefined) {
            p.angle += p.spin;
            const dist = (width + height) * 0.15 + Math.sin(p.angle) * 80;
            p.x = centerX + Math.cos(p.angle) * dist;
            p.y = centerY + Math.sin(p.angle) * dist;
          }

          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 1.5, 0, Math.PI * 2);
          ctx.fillStyle = p.color;
          ctx.globalAlpha = p.alpha * 0.8;
          ctx.fill();
        });
      } else {
        // DEFAULT: Quantum Rift ambient stars and clouds
        activeParticles.forEach((p) => {
          p.x += p.speedX;
          p.y += p.speedY;

          if (p.x < 0 || p.x > width) p.speedX *= -1;
          if (p.y < 0 || p.y > height) p.speedY *= -1;

          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fillStyle = p.color;
          ctx.shadowBlur = p.size * 2;
          ctx.shadowColor = p.color;
          ctx.globalAlpha = p.alpha;
          ctx.fill();
        });

        // Draw ambient center nebulae
        const cx = width * 0.3;
        const cy = height * 0.4;
        const radG = ctx.createRadialGradient(cx, cy, 0, cx, cy, width * 0.45);
        radG.addColorStop(0, "rgba(99, 102, 241, 0.08)");
        radG.addColorStop(0.5, "rgba(168, 85, 247, 0.03)");
        radG.addColorStop(1, "transparent");
        ctx.fillStyle = radG;
        ctx.fillRect(0, 0, width, height);
      }

      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1.0;
      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener("resize", handleResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, [currentDimension, bgType]);

  // If a custom background image or video is being streamed from Gemini/Veo
  if (bgType === "video" && customBgUrl) {
    return (
      <div className="fixed inset-0 w-full h-full object-cover z-0 overflow-hidden pointer-events-none opacity-45">
        <video
          src={customBgUrl}
          autoPlay
          loop
          muted
          playsInline
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-[#07070F]/85" />
      </div>
    );
  }

  if (bgType === "image" && customBgUrl) {
    return (
      <div 
        className="fixed inset-0 w-full h-full bg-cover bg-center z-0 pointer-events-none opacity-55 transition-all duration-1000 scale-[1.03]"
        style={{ backgroundImage: `url(${customBgUrl})` }}
      >
        {/* Subtle, beautiful modern vignette & color grading for elite human look */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#07070F] via-transparent to-[#07070F]/30" />
        <div className="absolute inset-0 bg-[#07070F]/65 backdrop-blur-[1px]" />
        {/* Fine, high-end grain overlay */}
        <div className="absolute inset-0 bg-noise opacity-[0.03] mix-blend-overlay animate-[flash_20s_infinite]" />
      </div>
    );
  }

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 w-full h-full z-0 pointer-events-none"
      style={{ background: "transparent" }}
    />
  );
};
