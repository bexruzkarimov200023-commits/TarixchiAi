import { Headphones, House, MessagesSquare, Target } from 'lucide-react';

const ITEMS = [
  ['home', 'Asosiy', House],
  ['lesson', 'Jonli dars', Headphones],
  ['chat', 'Suhbat', MessagesSquare],
  ['quiz', 'DTM test', Target],
];

export default function Nav({ tab, open }) {
  const index = ITEMS.findIndex(([id]) => id === tab);
  return (
    <nav aria-label="Asosiy menyu" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-deep/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:inset-y-0 lg:right-auto lg:w-24 lg:border-r lg:border-t-0">
      <div className="relative mx-auto grid h-[4.5rem] max-w-lg grid-cols-4 lg:h-full lg:grid-cols-1 lg:content-center lg:gap-2">
        <span aria-hidden="true" style={{ transform: `translateX(${index * 100}%)` }} className="absolute left-0 top-0 h-full w-1/4 transition-transform duration-500 ease-[cubic-bezier(.3,1.4,.5,1)] lg:hidden">
          <span className="mx-auto block h-0.5 w-10 bg-gold shadow-[0_0_14px_2px_#d4af37]" />
          <span className="mx-auto block h-12 w-16 bg-[radial-gradient(ellipse_at_top,#d4af3755,transparent_70%)]" />
        </span>
        {ITEMS.map(([id, label, Glyph]) => {
          const on = id === tab;
          return (
            <button key={id} onClick={() => open(id)} aria-current={on ? 'page' : undefined} className={`relative flex flex-col items-center justify-center gap-1 text-xs font-medium transition-colors lg:h-20 ${on ? 'text-sand' : 'text-mist hover:text-ink'}`}>
              <Glyph aria-hidden="true" className={`size-6 transition-transform duration-300 ${on ? '-translate-y-0.5 scale-115 drop-shadow-[0_0_8px_#d4af37]' : ''}`} strokeWidth={on ? 2.1 : 1.7} />
              {label}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
