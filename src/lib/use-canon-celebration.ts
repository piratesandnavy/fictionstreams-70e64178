import { useEffect, useRef, useState } from 'react';
import { newlyElected } from './voting-arena';

export function useCanonCelebration(storyId: string, canon: string[], proposals: string[]) {
  const previous = useRef<{ storyId: string; canon: string[]; proposals: string[] } | null>(null);
  const [celebration, setCelebration] = useState<{ storyId: string; ids: string[] } | null>(null);
  useEffect(() => {
    const snapshot = previous.current;
    if (snapshot?.storyId === storyId) {
      const ids = newlyElected(snapshot.canon, snapshot.proposals, canon);
      if (ids.length) setCelebration({ storyId, ids });
    }
    previous.current = { storyId, canon, proposals };
  }, [storyId, canon, proposals]);
  useEffect(() => {
    if (!celebration) return;
    const timer = setTimeout(() => setCelebration(null), 6500);
    return () => clearTimeout(timer);
  }, [celebration]);
  return celebration?.storyId === storyId ? celebration.ids : [];
}
