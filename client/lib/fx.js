import { sfx } from './audio';
import { haptic } from './telegram';

const emit = (type, detail) => window.dispatchEvent(new CustomEvent('tarixai-fx', { detail: { type, ...detail } }));

export const fx = {
  /** Oltin yulduzchalar portlashi. origin: DOM element (ixtiyoriy) */
  burst(origin, amount = 70) {
    const r = origin?.getBoundingClientRect?.();
    emit('burst', { x: r ? r.left + r.width / 2 : innerWidth / 2, y: r ? r.top + r.height / 2 : innerHeight * 0.4, amount });
  },
  toast: (text, tone = 'info') => emit('toast', { text, tone }),
  error(err) {
    if (err?.name === 'AbortError') return;
    haptic('error');
    emit('toast', { text: err?.message || 'Xatolik yuz berdi.', tone: 'error' });
  },
  /** Server qaytargan mukofotni ko'rsatadi */
  reward(reward) {
    if (reward?.xp) emit('xp', { amount: reward.xp });
    if (reward?.levelUp) {
      setTimeout(() => {
        sfx.level();
        haptic('success');
        emit('level', { title: reward.levelUp });
        fx.burst(null, 160);
      }, 700);
    }
  },
};
