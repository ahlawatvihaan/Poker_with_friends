import type { TableState } from '@poker/protocol';
import { useEffect, useRef } from 'react';
import { playCues } from '@/lib/sound';
import { deriveSoundCues } from '@/lib/sound-events';

/** Plays table sounds by diffing consecutive server snapshots. */
export function useTableSounds(table: TableState | null): void {
  const previous = useRef<TableState | null>(null);

  useEffect(() => {
    if (!table) {
      previous.current = null;
      return;
    }

    const before = previous.current;
    previous.current = table;

    // The first snapshot is a resume or a fresh mount; do not replay it.
    if (!before) return;

    const cues = deriveSoundCues(before, table);
    if (cues.length > 0) playCues(cues);
  }, [table]);
}
