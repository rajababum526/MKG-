import React, { useEffect, useRef } from 'react';

interface NodePoint {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hue: string;
}

interface PacketPulse {
  fromIdx: number;
  toIdx: number;
  progress: number;
  speed: number;
}

export const CyberLiveCanvas: React.FC<{ className?: string }> = ({ className = '' }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let animId = 0;
    let width = 0;
    let height = 0;
    const pointer = { x: -9999, y: -9999, active: false };

    const nodes: NodePoint[] = [];
    const pulses: PacketPulse[] = [];
    const colors = ['#1677FF', '#00D4FF', '#8055FF'];

    const initScene = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width || window.innerWidth;
      height = rect.height || 620;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      nodes.length = 0;
      pulses.length = 0;
      const count = Math.min(48, Math.max(24, Math.floor((width * height) / 22000)));
      for (let i = 0; i < count; i++) {
        nodes.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.42,
          vy: (Math.random() - 0.5) * 0.42,
          radius: 1.6 + Math.random() * 1.8,
          hue: colors[i % colors.length],
        });
      }

      for (let i = 0; i < 10; i++) {
        pulses.push({
          fromIdx: i % nodes.length,
          toIdx: (i + 3) % nodes.length,
          progress: Math.random(),
          speed: 0.008 + Math.random() * 0.01,
        });
      }
    };

    initScene();

    const handlePointerMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.active = true;
    };

    const handlePointerLeave = () => {
      pointer.active = false;
    };

    const observer = new ResizeObserver(() => initScene());
    observer.observe(canvas);
    window.addEventListener('mousemove', handlePointerMove, { passive: true });
    canvas.addEventListener('mouseleave', handlePointerLeave);

    const drawFrame = () => {
      ctx.clearRect(0, 0, width, height);

      const maxDist = 155;
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        if (!prefersReduced) {
          n.x += n.vx;
          n.y += n.vy;

          if (n.x <= 0 || n.x >= width) n.vx *= -1;
          if (n.y <= 0 || n.y >= height) n.vy *= -1;

          if (pointer.active) {
            const dx = pointer.x - n.x;
            const dy = pointer.y - n.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 0 && dist < 170) {
              n.x -= (dx / dist) * 0.35;
              n.y -= (dy / dist) * 0.35;
            }
          }
        }

        for (let j = i + 1; j < nodes.length; j++) {
          const m = nodes[j];
          const dx = m.x - n.x;
          const dy = m.y - n.y;
          const dist = Math.hypot(dx, dy);
          if (dist < maxDist) {
            const alpha = (1 - dist / maxDist) * 0.24;
            ctx.strokeStyle = `rgba(0, 212, 255, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(m.x, m.y);
            ctx.stroke();
          }
        }

        if (pointer.active) {
          const pDist = Math.hypot(pointer.x - n.x, pointer.y - n.y);
          if (pDist < 190) {
            const alpha = (1 - pDist / 190) * 0.35;
            ctx.strokeStyle = `rgba(22, 119, 255, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.stroke();
          }
        }
      }

      // Draw animated packet pulses along edges
      if (!prefersReduced && nodes.length > 4) {
        for (const p of pulses) {
          p.progress += p.speed;
          if (p.progress >= 1) {
            p.progress = 0;
            p.fromIdx = p.toIdx;
            p.toIdx = (p.toIdx + 1 + Math.floor(Math.random() * 5)) % nodes.length;
          }
          const a = nodes[p.fromIdx];
          const b = nodes[p.toIdx];
          if (a && b && Math.hypot(b.x - a.x, b.y - a.y) < maxDist * 1.35) {
            const px = a.x + (b.x - a.x) * p.progress;
            const py = a.y + (b.y - a.y) * p.progress;
            ctx.fillStyle = '#00D4FF';
            ctx.beginPath();
            ctx.arc(px, py, 2.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Draw nodes
      for (const n of nodes) {
        ctx.fillStyle = n.hue;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReduced) {
        animId = window.requestAnimationFrame(drawFrame);
      }
    };

    drawFrame();

    return () => {
      window.cancelAnimationFrame(animId);
      observer.disconnect();
      window.removeEventListener('mousemove', handlePointerMove);
      canvas.removeEventListener('mouseleave', handlePointerLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none select-none w-full h-full ${className}`}
    />
  );
};
