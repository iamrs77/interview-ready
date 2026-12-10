'use client';

import { useEffect } from 'react';
import { setLastVisited } from '@/lib/progress';

/** Notes this lesson as the last one opened in its track, so the home page can offer "Continue". */
export function RememberVisit({ track, pageUrl }: { track: string; pageUrl: string }) {
  useEffect(() => {
    setLastVisited(track, pageUrl);
  }, [track, pageUrl]);
  return null;
}
