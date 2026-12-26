'use client';

import { useEffect, useState } from 'react';
import { Khatam } from './Ornament';

/** Ilova yuklanguncha yopiq turadigan, so'ng ochiladigan naqshinkor darvoza */
export default function Gate({ open }) {
  const [phase, setPhase] = useState('closed');

  useEffect(() => {
    if (!open) return;
    const a = setTimeout(() => setPhase('open'), 700);
    const b = setTimeout(() => setPhase('gone'), 2100);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [open]);

  if (phase === 'gone') return null;
  return (
    <div className={`gate ${phase === 'open' ? 'gate-open' : ''}`} role="status" aria-label="TarixAI yuklanmoqda">
      {['left', 'right'].map((side) => (
        <div key={side} className="gate-door">
          {[12, 50, 88].map((top) => (
            <Khatam key={top} className={`absolute size-56 -translate-y-1/2 opacity-40 ${side === 'left' ? 'right-0 translate-x-1/2' : 'left-0 -translate-x-1/2'}`} style={{ top: `${top}%` }} />
          ))}
        </div>
      ))}
      <div className="gate-title absolute inset-0 grid place-content-center justify-items-center gap-2 text-center">
        <Khatam className="size-32" />
        <p className="gold-text font-display text-5xl font-bold">TarixAI</p>
        <p className="text-mist">Tarix darvozasi ochilmoqda</p>
      </div>
    </div>
  );
}
