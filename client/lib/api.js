let initData = '';

export const setInitData = (value) => {
  initData = value;
};

function guestId() {
  const make = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
  try {
    let id = localStorage.getItem('tarixai-guest');
    if (!id) localStorage.setItem('tarixai-guest', (id = make()));
    return id;
  } catch {
    return (guestId.memory ??= make());
  }
}

/** API chaqiruvi. body: oddiy obyekt yoki FormData; as: 'json' | 'buffer' */
export async function api(path, { body, as = 'json', signal } = {}) {
  const isForm = body instanceof FormData;
  const headers = { 'x-guest-id': guestId() };
  if (initData) headers['x-telegram-init-data'] = initData;
  if (body && !isForm) headers['content-type'] = 'application/json';

  let res;
  try {
    res = await fetch(`/api${path}`, {
      method: body ? 'POST' : 'GET',
      headers,
      body: isForm ? body : body && JSON.stringify(body),
      signal,
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new Error('Internet bilan aloqa yo‘q. Qayta urinib ko‘ring.');
  }
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    const error = new Error(data?.error ?? 'Server bilan bog‘lanib bo‘lmadi. Backend ishlayotganini tekshiring.');
    error.code = data?.code;
    // Sessiya tugagan: AppProvider kirish sahifasini ochadi
    if (error.code === 'BLOCKED') window.dispatchEvent(new Event('tarixai-blocked'));
    if (error.code === 'LOGIN_REQUIRED') window.dispatchEvent(new Event('tarixai-login'));
    throw error;
  }
  return as === 'buffer' ? res.arrayBuffer() : res.json();
}
