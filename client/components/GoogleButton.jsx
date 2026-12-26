'use client';

import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';
import { fx } from '@/lib/fx';

let script;
const loadGoogle = () =>
  (script ??= new Promise((resolve, reject) => {
    const el = document.createElement('script');
    el.src = 'https://accounts.google.com/gsi/client?hl=uz';
    el.async = true;
    el.onload = () => resolve(window.google.accounts.id);
    el.onerror = () => {
      script = null;
      reject(new Error('Google xizmati yuklanmadi. Internetni tekshiring.'));
    };
    document.head.append(el);
  }));

/** Rasmiy "Google bilan kirish" tugmasi. onDone({admin}) muvaffaqiyatli kirishdan keyin chaqiriladi. */
export default function GoogleButton({ onDone }) {
  const box = useRef(null);
  const done = useRef(onDone);
  const [note, setNote] = useState('');
  useEffect(() => {
    done.current = onDone;
  });

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const { googleClientId } = await api('/auth/config');
        if (!googleClientId) return alive && setNote('Google orqali kirish hali sozlanmagan: serverda GOOGLE_CLIENT_ID kerak.');
        const google = await loadGoogle();
        if (!alive || !box.current) return;
        google.initialize({
          client_id: googleClientId,
          callback: async ({ credential }) => {
            try {
              done.current(await api('/auth/google', { body: { credential } }));
            } catch (err) {
              setNote(err.message);
              fx.error(err);
            }
          },
        });
        google.renderButton(box.current, { theme: 'filled_black', size: 'large', shape: 'pill', text: 'signin_with', width: 260 });
      } catch (err) {
        if (alive) setNote(err.message);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  return (
    <>
      <div ref={box} style={{ colorScheme: 'light' }} />
      {note && <p role="status" className="text-sm text-sand">{note}</p>}
    </>
  );
}
