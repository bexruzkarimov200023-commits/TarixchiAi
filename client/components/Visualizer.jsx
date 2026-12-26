'use client';

import { useEffect, useRef } from 'react';
import { speaker } from '@/lib/speaker';

const BARS = 72;

/** Aylana shaklidagi audio to'lqin. micLevel berilsa mikrofon ovoziga ham javob beradi. */
export default function Visualizer({ micLevel, children, className = 'size-64' }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const g = canvas.getContext('2d');
    const half = new Float32Array(BARS / 2);
    const shown = new Float32Array(BARS);
    let raf;
    let size = 0;

    const loop = (t) => {
      raf = requestAnimationFrame(loop);
      const css = canvas.clientWidth;
      if (!css) return; // yashirin sahifada chizmaymiz
      const dpr = Math.min(devicePixelRatio || 1, 2);
      if (size !== css * dpr) canvas.width = canvas.height = size = css * dpr;

      const mic = micLevel?.current ?? 0;
      if (mic > 0.01) for (let i = 0; i < half.length; i++) half[i] = 0.08 + mic * (0.5 + 0.5 * Math.sin(t / 90 + i * 1.3));
      else speaker.levels(half, t);

      const c = size / 2;
      const inner = c * 0.6;
      const reach = c * 0.36;
      let sum = 0;
      g.clearRect(0, 0, size, size);
      g.lineCap = 'round';
      g.lineWidth = Math.max(2, size / 130);
      for (let i = 0; i < BARS; i++) {
        const target = half[i < BARS / 2 ? i : BARS - 1 - i];
        shown[i] += (target - shown[i]) * 0.28;
        sum += shown[i];
        const a = (i / BARS) * Math.PI * 2 + Math.PI / 2 + t / 14000;
        const end = inner + reach * Math.min(1, shown[i]);
        g.strokeStyle = mic > 0.01 ? `hsl(${8 + shown[i] * 25} 100% 70%)` : `hsl(${46 + (i % (BARS / 2)) * 3.2} 65% ${52 + shown[i] * 25}%)`;
        g.beginPath();
        g.moveTo(c + Math.cos(a) * inner, c + Math.sin(a) * inner);
        g.lineTo(c + Math.cos(a) * end, c + Math.sin(a) * end);
        g.stroke();
      }
      const energy = sum / BARS;
      const glow = g.createRadialGradient(c, c, inner * 0.2, c, c, inner * (0.92 + energy * 0.08));
      glow.addColorStop(0, `rgba(212,175,55,${0.1 + energy * 0.5})`);
      glow.addColorStop(1, 'rgba(212,175,55,0)');
      g.fillStyle = glow;
      g.beginPath();
      g.arc(c, c, inner, 0, 6.3);
      g.fill();
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [micLevel]);

  return (
    <div className={`relative grid place-items-center ${className}`}>
      <canvas ref={ref} className="absolute inset-0 size-full" aria-hidden="true" />
      <div className="relative">{children}</div>
    </div>
  );
}
