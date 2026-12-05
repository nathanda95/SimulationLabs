import { useEffect, useRef, useState } from 'react';
import { isAccessible, newlyAvailable } from './galaxy-model';
import type { MapNode } from './model';

export function readPreference(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function savePreference(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // The current view remains usable without browser storage.
  }
}

type Survey = { locked: string[]; discovered: string[]; pending: string[] };

function storedSurvey(key: string): Survey {
  try {
    const value = JSON.parse(
      readPreference(key) ?? 'null',
    ) as Partial<Survey> | null;
    const strings = (input: unknown) =>
      Array.isArray(input)
        ? input.filter((entry): entry is string => typeof entry === 'string')
        : [];
    return {
      locked: strings(value?.locked),
      discovered: strings(value?.discovered),
      pending: strings(value?.pending),
    };
  } catch {
    return { locked: [], discovered: [], pending: [] };
  }
}

export function useDiscoveries(
  nodes: readonly MapNode[],
  account: string | null,
  scope: string,
) {
  const key = account ? `simulation-academy:galaxy:${account}:${scope}` : null;
  const [signature, setSignature] = useState<{ key: string; survey: Survey }>();
  const current = useRef<typeof signature>(undefined);

  useEffect(() => {
    if (!key) return;
    const previous =
      current.current?.key === key ? current.current.survey : storedSurvey(key);
    const known = new Set(
      nodes.filter((node) => isAccessible(node.status)).map(({ id }) => id),
    );
    const unlocked = newlyAvailable(nodes, previous.locked).filter(
      (id) => !previous.discovered.includes(id),
    );
    const survey = {
      locked: nodes
        .filter(({ status }) => status === 'locked')
        .map(({ id }) => id),
      discovered: [...new Set([...previous.discovered, ...unlocked])].filter(
        (id) => known.has(id),
      ),
      pending: [...new Set([...previous.pending, ...unlocked])].filter((id) =>
        known.has(id),
      ),
    };
    const next = { key, survey };
    current.current = next;
    setSignature(next);
    savePreference(key, JSON.stringify(survey));
  }, [key, nodes]);

  function acknowledge(id: string) {
    if (!key || current.current?.key !== key) return;
    const survey = {
      ...current.current.survey,
      pending: current.current.survey.pending.filter((item) => item !== id),
    };
    current.current = { key, survey };
    setSignature(current.current);
    savePreference(key, JSON.stringify(survey));
  }

  return {
    survey: signature?.key === key ? signature?.survey : undefined,
    acknowledge,
  };
}
