import type { ReactNode } from 'react';
import { TrackLayout } from '@/components/track-layout';

// Every page under /learn/sql-dbms (lessons and anything else) gets this track's sidebar.
export default function Layout({ children }: { children: ReactNode }) {
  return <TrackLayout track="sql-dbms">{children}</TrackLayout>;
}
