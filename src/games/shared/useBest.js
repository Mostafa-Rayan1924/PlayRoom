import { useCallback, useState } from 'react';

/** تخزين بسيط في localStorage: أفضل نتيجة + إعدادات اللعبة. */
export function usePersist(key, initial) {
  const full = `playroom.${key}.v1`;
  const [value, setValue] = useState(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(full) || 'null');
      return raw && typeof raw === 'object' ? { ...initial, ...raw } : initial;
    } catch {
      return initial;
    }
  });
  const patch = useCallback(
    (p) => {
      setValue((v) => {
        const n = { ...v, ...(typeof p === 'function' ? p(v) : p) };
        try { localStorage.setItem(full, JSON.stringify(n)); } catch { /* تجاهل */ }
        return n;
      });
    },
    [full],
  );
  return [value, patch];
}

export function shuffle(arr, rnd = Math.random) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** بيجهّز سؤال اختيار من متعدد: الصح + 3 مشتتات من نفس المجموعة، بترتيب عشوائي. */
export function makeOptions(correct, pool, n = 4, rnd = Math.random) {
  const others = shuffle(pool.filter((x) => x !== correct), rnd).slice(0, n - 1);
  return shuffle([correct, ...others], rnd);
}
