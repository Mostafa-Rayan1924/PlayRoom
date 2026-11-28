import { useEffect, useState } from 'react';

function parseHash(hash) {
  const raw = hash.replace(/^#/, '') || '/';
  const [pathPart, queryPart] = raw.split('?');
  const segments = pathPart.split('/').filter(Boolean);
  return {
    segments,
    path: `/${segments.join('/')}`,
    query: new URLSearchParams(queryPart ?? ''),
  };
}

/**
 * راوتر صغير على الهاش: مفيش مكتبة زيادة، مفيش reload،
 * وزرار الرجوع/التقدم في المتصفح بيفضل شغال عادي.
 */
export function useHashRoute() {
  const [route, setRoute] = useState(() => parseHash(window.location.hash));

  useEffect(() => {
    const handleChange = () => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', handleChange);
    return () => window.removeEventListener('hashchange', handleChange);
  }, []);

  return route;
}

export function navigate(path) {
  const next = path.startsWith('/') ? path : `/${path}`;
  const target = `#${next}`;
  if (window.location.hash === target) return;
  window.location.hash = target;
}

export function gamePath(gameId) {
  return `/games/${gameId}`;
}
