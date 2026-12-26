import { BookOpen, Compass, Crown, Feather, Landmark, Pyramid, Route, Shield, Swords, Telescope } from 'lucide-react';

const ICONS = { crown: Crown, swords: Swords, telescope: Telescope, feather: Feather, shield: Shield, route: Route, compass: Compass, book: BookOpen, pyramid: Pyramid, landmark: Landmark };

export function Icon({ name, ...props }) {
  const Glyph = ICONS[name] ?? BookOpen;
  return <Glyph aria-hidden="true" {...props} />;
}

const star = (r) =>
  Array.from({ length: 16 }, (_, i) => {
    const radius = i % 2 ? r * 0.7654 : r;
    const a = (i * Math.PI) / 8;
    return `${(50 + radius * Math.sin(a)).toFixed(2)},${(50 - radius * Math.cos(a)).toFixed(2)}`;
  }).join(' ');

/** Sakkiz qirrali xotam yulduzi — ilovaning asosiy naqshi */
export function Khatam({ className = '', color = '#D4AF37', ...props }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true" fill="none" stroke={color} {...props}>
      <g className="turn"><polygon points={star(48)} strokeWidth=".8" opacity=".55" /></g>
      <g className="turn-back"><polygon points={star(39)} strokeWidth="1.2" /></g>
      <circle cx="50" cy="50" r="27" strokeWidth=".6" strokeDasharray="1.5 2.5" />
    </svg>
  );
}

/** Xotam ichidagi belgi: shaxslar va mavzular uchun "portret" */
export function Medallion({ icon, color = '#D4AF37', className = 'size-16' }) {
  return (
    <span className={`relative grid shrink-0 place-items-center ${className}`} style={{ color }}>
      <span className="absolute inset-[18%] rounded-full" style={{ background: `radial-gradient(circle, ${color}55, transparent 72%)` }} />
      <Khatam className="absolute inset-0 size-full" color={color} />
      <Icon name={icon} className="relative size-[34%]" strokeWidth={1.6} />
    </span>
  );
}

const arch = (x, base, w, h) => `M${x} ${base}V${base - h * 0.55}Q${x} ${base - h * 0.85} ${x + w / 2} ${base - h}Q${x + w} ${base - h * 0.85} ${x + w} ${base - h * 0.55}V${base}Z`;
const dome = (cx, base, r) => `M${cx - r} ${base}C${cx - r * 1.25} ${base - r * 0.9} ${cx - r * 0.5} ${base - r * 1.25} ${cx} ${base - r * 1.75}C${cx + r * 0.5} ${base - r * 1.25} ${cx + r * 1.25} ${base - r * 0.9} ${cx + r} ${base}Z`;
const minaret = (x, top) => `M${x} 150L${x + 2} ${top + 10}H${x - 1}V${top + 5}H${x + 11}V${top + 10}H${x + 8}L${x + 10} 150Z M${x + 1} ${top + 5}Q${x + 5} ${top - 6} ${x + 9} ${top + 5}Z`;

/** Tungi Registon silueti */
export function Registan({ className = '' }) {
  const windows = [[72, 118], [104, 118], [172, 104], [221, 104], [296, 118], [328, 118], [140, 128], [255, 128]];
  return (
    <svg viewBox="0 0 400 150" preserveAspectRatio="xMidYMax meet" overflow="visible" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1d4a62" /><stop offset="1" stopColor="#0b1d33" /></linearGradient>
        <linearGradient id="glow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d4af37" stopOpacity=".25" /><stop offset="1" stopColor="#ffcf6b" stopOpacity=".95" /></linearGradient>
      </defs>
      <g fill="#133349" opacity=".7">
        <path d={dome(30, 128, 16)} /><path d={dome(370, 128, 16)} /><rect x="-600" y="126" width="1600" height="24" />
      </g>
      <g fill="url(#wall)" stroke="#d4af37" strokeOpacity=".45" strokeWidth=".7">
        <path d={dome(135, 104, 15)} /><path d={dome(265, 104, 15)} />
        <path d={minaret(46, 44)} /><path d={minaret(142, 32)} /><path d={minaret(247, 32)} /><path d={minaret(343, 44)} />
        <rect x="58" y="104" width="284" height="46" />
        <rect x="70" y="72" width="44" height="78" /><rect x="286" y="72" width="44" height="78" />
        <rect x="165" y="52" width="70" height="98" />
      </g>
      <g fill="url(#glow)">
        <path d={arch(78, 150, 28, 62)} /><path d={arch(294, 150, 28, 62)} /><path d={arch(176, 150, 48, 82)} />
      </g>
      {windows.map(([x, y], i) => <path key={i} d={arch(x - 2, y, 5, 9)} fill="#ffd98a" className="twinkle" style={{ '--i': i }} />)}
    </svg>
  );
}
