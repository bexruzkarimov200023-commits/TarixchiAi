'use client';

/** Ko'rsatkich ortidan 3D egiladigan va yaltiraydigan element */
export default function Tilt({ as: Tag = 'div', className = '', max = 9, ...props }) {
  const move = (e) => {
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty('--ry', `${(x - 0.5) * max}deg`);
    el.style.setProperty('--rx', `${(0.5 - y) * max}deg`);
    el.style.setProperty('--mx', `${x * 100}%`);
    el.style.setProperty('--my', `${y * 100}%`);
    el.style.setProperty('--shine', 1);
  };
  const reset = (e) => {
    for (const name of ['--rx', '--ry', '--shine']) e.currentTarget.style.removeProperty(name);
  };
  return <Tag className={`tilt ${className}`} onPointerMove={move} onPointerLeave={reset} onPointerCancel={reset} {...props} />;
}
