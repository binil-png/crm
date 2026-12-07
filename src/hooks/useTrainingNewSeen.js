import { useCallback, useEffect, useMemo, useState } from 'react';
import { STORAGE_KEYS } from '../utils/constants';

const storageKey = (email) =>
  `${STORAGE_KEYS.TRAINING_NEW_SEEN}:${String(email || 'guest').trim().toLowerCase() || 'guest'}`;

const readIds = (email) => {
  try {
    const rows = JSON.parse(localStorage.getItem(storageKey(email)) || '[]');
    return Array.isArray(rows) ? rows.map((id) => String(id || '')).filter(Boolean) : [];
  } catch {
    return [];
  }
};

export default function useTrainingNewSeen(email = '') {
  const [ids, setIds] = useState(() => readIds(email));

  useEffect(() => {
    setIds(readIds(email));
  }, [email]);

  const dismissedIds = useMemo(() => new Set(ids), [ids]);

  const markSeen = useCallback(
    (clientId) => {
      const id = String(clientId || '').trim();
      if (!id) return;
      setIds((current) => {
        if (current.includes(id)) return current;
        const next = [...current, id];
        localStorage.setItem(storageKey(email), JSON.stringify(next));
        return next;
      });
    },
    [email]
  );

  return { dismissedIds, markSeen };
}
