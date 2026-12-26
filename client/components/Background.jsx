'use client';

import { useEffect, useRef } from 'react';

/** Yulduzli osmon, oltin chang va uchar yulduzlar */
export default function Background() {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const g = canvas.getContext('2d');
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w, h, stars, dust, raf;
    let meteor = null;
    let nextMeteor = 2500;
    let px = 0, py = 0;

    const resize = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      w = innerWidth;
      h = innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(150, Math.round((w * h) / 6500));
      stars = Array.from({ length: count }, () => ({ x: Math.random() * w, y: Math.random() * h, r: 0.4 + Math.random() * 1.2, p: Math.random() * 6.3, z: 0.2 + Math.random() * 0.8 }));
      dust = Array.from({ length: Math.round(count / 5) }, () => ({ x: Math.random() * w, y: Math.random() * h, r: 0.8 + Math.random() * 1.8, v: 6 + Math.random() * 14, p: Math.random() * 6.3 }));
      if (still) draw(0, 0);
    };

    const draw = (t, dt) => {
      g.clearRect(0, 0, w, h);
      for (const s of stars) {
        g.globalAlpha = 0.35 + 0.5 * Math.abs(Math.sin(t / 1400 + s.p));
        g.fillStyle = '#dfe9ff';
        g.beginPath();
        g.arc(s.x + px * s.z * 14, s.y + py * s.z * 14, s.r, 0, 6.3);
        g.fill();
      }
      g.fillStyle = '#e9c95a';
      for (const d of dust) {
        d.y -= d.v * dt;
        if (d.y < -5) Object.assign(d, { y: h + 5, x: Math.random() * w });
        g.globalAlpha = 0.18 + 0.3 * Math.abs(Math.sin(t / 900 + d.p));
        g.beginPath();
        g.arc(d.x + Math.sin(t / 1600 + d.p) * 16, d.y, d.r, 0, 6.3);
        g.fill();
      }
      if (!meteor && t > nextMeteor) meteor = { x: w * (0.3 + Math.random() * 0.7), y: Math.random() * h * 0.3, life: 1 };
      if (meteor) {
        meteor.x -= 520 * dt;
        meteor.y += 250 * dt;
        meteor.life -= dt * 1.1;
        if (meteor.life <= 0) {
          meteor = null;
          nextMeteor = t + 5000 + Math.random() * 7000;
        } else {
          const tail = g.createLinearGradient(meteor.x, meteor.y, meteor.x + 110, meteor.y - 53);
          tail.addColorStop(0, '#fff3c9');
          tail.addColorStop(1, 'transparent');
          g.globalAlpha = meteor.life;
          g.strokeStyle = tail;
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(meteor.x, meteor.y);
          g.lineTo(meteor.x + 110, meteor.y - 53);
          g.stroke();
        }
      }
      g.globalAlpha = 1;
    };

    let last = 0;
    const loop = (t) => {
      draw(t, Math.min(0.05, (t - last) / 1000));
      last = t;
      raf = requestAnimationFrame(loop);
    };
    const move = (e) => {
      px = e.clientX / w - 0.5;
      py = e.clientY / h - 0.5;
    };

    resize();
    addEventListener('resize', resize);
    if (!still) {
      addEventListener('pointermove', move, { passive: true });
      raf = requestAnimationFrame(loop);
    }
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener('resize', resize);
      removeEventListener('pointermove', move);
    };
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
      <div className="aurora" />
      <canvas ref={ref} className="absolute inset-0 size-full" />
    </div>
  );
}
