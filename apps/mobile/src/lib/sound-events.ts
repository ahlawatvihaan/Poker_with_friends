import type { TableState } from '@poker/protocol';

export type SoundCue =
  | 'shuffle'
  | 'deal'
  | 'chip'
  | 'check'
  | 'fold'
  | 'allin'
  | 'win'
  | 'lose'
  | 'turn';

function actionCueFor(label: string, becameAllIn: boolean): SoundCue | null {
  if (label === 'All in' || becameAllIn) return 'allin';
  if (label === 'Fold') return 'fold';
  if (label === 'Check') return 'check';
  if (label.startsWith('Raise') || label.startsWith('Call')) return 'chip';
  return null;
}

/**
 * Compares two table snapshots and returns the sounds that should play for the
 * events that happened in between. Returns nothing for the first snapshot so
 * reconnecting or resuming a hand does not replay old sounds.
 */
export function deriveSoundCues(
  previous: TableState | null,
  next: TableState,
): SoundCue[] {
  if (!previous) return [];

  const cues: SoundCue[] = [];
  const handChanged = next.handNumber !== previous.handNumber;

  if (handChanged) cues.push('shuffle');

  const newCards = next.communityCards.length - previous.communityCards.length;
  if (!handChanged && newCards > 0) {
    for (let index = 0; index < Math.min(newCards, 5); index += 1) {
      cues.push('deal');
    }
  }

  const previousPlayers = new Map(
    previous.players.map((player) => [player.id, player]),
  );
  let actionSound = false;

  for (const player of next.players) {
    const before = previousPlayers.get(player.id);
    if (!before || !player.lastAction || player.lastAction === before.lastAction) {
      continue;
    }

    const cue = actionCueFor(player.lastAction, player.allIn && !before.allIn);
    if (cue) {
      cues.push(cue);
      actionSound = true;
    }
  }

  // Blinds, and any chip movement that did not come with a labelled action.
  if (!actionSound) {
    const betIncreased = next.players.some((player) => {
      const before = previousPlayers.get(player.id);
      return before ? player.bet > before.bet : player.bet > 0;
    });
    if (betIncreased) cues.push('chip');
  }

  // A busted player buying back in, usually from the hand-result screen.
  const resultUnchanged =
    previous.result?.handNumber === next.result?.handNumber;
  const rebought =
    resultUnchanged &&
    next.handNumber === previous.handNumber &&
    next.players.some((player) => {
      const before = previousPlayers.get(player.id);
      return !!before && before.stack === 0 && player.stack > 0;
    });
  if (rebought) cues.push('chip');

  if (next.result && !previous.result) {
    const won = next.result.winners.some(
      (winner) => winner.playerId === next.selfId,
    );
    cues.push(won ? 'win' : 'lose');
  }

  if (
    !next.result &&
    next.street !== 'complete' &&
    next.toActId === next.selfId &&
    previous.toActId !== next.selfId
  ) {
    cues.push('turn');
  }

  return cues;
}
