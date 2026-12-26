'use client';

import { useEffect, useRef, useState } from 'react';
import { Medallion } from './Ornament';

const COLORS = ['#D4AF37', '#F3E3B0', '#2FBF9B', '#6FA8FF', '#FF8A4C'];

function drawStar(g, r) {
  g.beginPath();
  for (let i = 0; i < 16; i++) {
    const radius = i % 2 ? r * 0.55 : r;
    g.lineTo(radius * Math.sin((i * Math.PI) / 8), radius * Math.cos((i * Math.PI) / 8));
  }
  g.fill();
}

/** Zarrachalar, bosish to'lqini, XP uchishi, xabarlar va daraja oynasi */
export default function FxLayer() {
  const canvasRef = useRef(null);
  const [xp, setXp] = useState([]);
  const [toast, setToast] = useState(null);
  const [level, setLevel] = useState(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const g = canvas.getContext('2d');
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let parts = [];
    let rings = [];
    let raf = 0;
    let last = 0;
    let key = 0;
    const timers = new Set();
    const later = (fn, ms) => {
      const t = setTimeout(() => {
        timers.delete(t);
        fn();
      }, ms);
      timers.add(t);
    };

    const resize = () => {
      canvas.width = innerWidth;
      canvas.height = innerHeight;
    };
    const loop = (t) => {
      const dt = Math.min(0.04, (t - last) / 1000);
      last = t;
      g.clearRect(0, 0, canvas.width, canvas.height);
      parts = parts.filter((p) => (p.life -= dt * p.fade) > 0);
      rings = rings.filter((r) => (r.life -= dt * 2.2) > 0);
      for (const p of parts) {
        p.vy += 620 * dt;
        p.vx *= 0.985;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.a += p.spin * dt;
        g.save();
        g.translate(p.x, p.y);
        g.rotate(p.a);
        g.scale(1, Math.cos(p.a * 1.7));
        g.globalAlpha = Math.min(1, p.life * 2);
        g.fillStyle = p.color;
        drawStar(g, p.r);
        g.restore();
      }
      g.strokeStyle = '#D4AF37';
      for (const r of rings) {
        g.globalAlpha = r.life * 0.7;
        g.lineWidth = 2.5 * r.life;
        g.beginPath();
        g.arc(r.x, r.y, 8 + (1 - r.life) * 38, 0, 6.3);
        g.stroke();
      }
      g.globalAlpha = 1;
      raf = parts.length || rings.length ? requestAnimationFrame(loop) : 0;
    };
    const wake = () => {
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(loop);
    };
    const spray = (x, y, amount, power) => {
      for (let i = 0; i < amount; i++) {
        const a = Math.random() * 6.3;
        const v = power * (0.3 + Math.random());
        parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - power * 0.6, r: 2 + Math.random() * (power > 200 ? 6 : 2), a: Math.random() * 6, spin: (Math.random() - 0.5) * 12, life: 1, fade: power > 200 ? 0.55 : 1.8, color: COLORS[i % COLORS.length] });
      }
      wake();
    };

    const onFx = ({ detail }) => {
      if (detail.type === 'burst' && !still) spray(detail.x, detail.y, detail.amount, 420);
      if (detail.type === 'xp') {
        const id = ++key;
        setXp((list) => [...list, { id, amount: detail.amount }]);
        later(() => setXp((list) => list.filter((x) => x.id !== id)), 1700);
      }
      if (detail.type === 'toast') {
        const id = ++key;
        setToast({ id, text: detail.text, tone: detail.tone });
        later(() => setToast((t) => (t?.id === id ? null : t)), 4500);
      }
      if (detail.type === 'level') setLevel(detail.title);
    };
    const onTap = (e) => {
      if (still || !e.target.closest?.('button')) return;
      rings.push({ x: e.clientX, y: e.clientY, life: 1 });
      spray(e.clientX, e.clientY, 7, 110);
    };

    resize();
    addEventListener('resize', resize);
    addEventListener('tarixai-fx', onFx);
    addEventListener('pointerdown', onTap, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      removeEventListener('resize', resize);
      removeEventListener('tarixai-fx', onFx);
      removeEventListener('pointerdown', onTap);
    };
  }, []);

  useEffect(() => {
    if (!level) return;
    const onKey = (e) => e.key === 'Escape' && setLevel(null);
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [level]);

  return (
    <>
      {level && (
        <div className="fixed inset-0 z-40 grid place-items-center overflow-hidden bg-deep/85 p-6 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="level-title">
          <div className="rays absolute size-[150vmax]" />
          <div className="pop relative text-center">
            <Medallion icon="crown" className="mx-auto size-48" />
            <p className="mt-4 text-mist">Yangi unvon</p>
            <h2 id="level-title" className="gold-text text-5xl font-bold">{level}</h2>
            <p className="mx-auto mt-3 max-w-xs">Bilimingiz sizni yuqori martabaga olib chiqdi.</p>
            <button autoFocus className="btn btn-gold mt-6" onClick={() => setLevel(null)}>Davom etamiz</button>
          </div>
        </div>
      )}
      <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 z-50" aria-hidden="true" />
      <div className="pointer-events-none fixed inset-x-0 top-[38%] z-50 grid justify-items-center" aria-live="polite">
        {xp.map((x) => <p key={x.id} className="xp-float gold-text col-start-1 row-start-1 font-display text-5xl font-bold">+{x.amount} XP</p>)}
      </div>
      <div className="pointer-events-none fixed inset-x-4 top-4 z-50 flex justify-center" role="status">
        {toast && (
          <p key={toast.id} className={`pop max-w-md rounded-xl border bg-panel px-4 py-3 text-sm shadow-2xl ${toast.tone === 'error' ? 'border-rose' : 'border-gold'}`}>{toast.text}</p>
        )}
      </div>
    </>
  );
}
