import { useEffect, useState } from 'react';

const reducedQuery = '(prefers-reduced-motion: reduce)';

export function useReducedMotion() {
  const [reduced, setReduced] = useState(
    () => globalThis.matchMedia?.(reducedQuery)?.matches ?? false,
  );
  useEffect(() => {
    const preference = globalThis.matchMedia?.(reducedQuery);
    if (!preference?.addEventListener) return;
    const update = () => setReduced(preference.matches);
    preference.addEventListener('change', update);
    return () => preference.removeEventListener('change', update);
  }, []);
  return reduced;
}
