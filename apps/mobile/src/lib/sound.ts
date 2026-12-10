import {
  createAudioPlayer,
  setAudioModeAsync,
  type AudioPlayer,
} from 'expo-audio';
import { AppState } from 'react-native';
import type { SoundCue } from './sound-events';

const SOURCES: Record<SoundCue, number[]> = {
  shuffle: [require('../../assets/sounds/shuffle.m4a')],
  deal: [
    require('../../assets/sounds/deal-1.m4a'),
    require('../../assets/sounds/deal-2.m4a'),
    require('../../assets/sounds/deal-3.m4a'),
  ],
  chip: [
    require('../../assets/sounds/chip-1.m4a'),
    require('../../assets/sounds/chip-2.m4a'),
    require('../../assets/sounds/chip-3.m4a'),
  ],
  check: [require('../../assets/sounds/check.m4a')],
  fold: [require('../../assets/sounds/fold.m4a')],
  allin: [require('../../assets/sounds/allin.m4a')],
  win: [require('../../assets/sounds/win.m4a')],
  lose: [require('../../assets/sounds/lose.m4a')],
  turn: [require('../../assets/sounds/turn.m4a')],
};

const VOLUME: Record<SoundCue, number> = {
  shuffle: 0.65,
  deal: 0.8,
  chip: 0.75,
  check: 0.8,
  fold: 0.75,
  allin: 0.9,
  win: 0.85,
  lose: 0.55,
  turn: 0.75,
};

const DEAL_GAP_MS = 90;
const SHUFFLE_LEAD_MS = 900;

let players: Partial<Record<SoundCue, AudioPlayer[]>> | null = null;
const rotation: Partial<Record<SoundCue, number>> = {};

function ensurePlayers(): Partial<Record<SoundCue, AudioPlayer[]>> {
  if (players) return players;

  const created: Partial<Record<SoundCue, AudioPlayer[]>> = {};
  for (const cue of Object.keys(SOURCES) as SoundCue[]) {
    try {
      created[cue] = SOURCES[cue].map((source) => {
        const player = createAudioPlayer(source);
        player.volume = VOLUME[cue];
        return player;
      });
    } catch {
      // Audio is non-essential: a failed player must never break the table.
      created[cue] = [];
    }
  }

  players = created;
  return created;
}

/** Configure the audio session once and load the clips into memory. */
export function initSound(): void {
  void setAudioModeAsync({
    allowsRecording: false,
    interruptionMode: 'mixWithOthers',
    playsInSilentMode: false,
    shouldPlayInBackground: false,
  }).catch(() => {});

  ensurePlayers();
}

export function playCue(cue: SoundCue): void {
  const state = AppState.currentState;
  if (state === 'background' || state === 'inactive') return;

  const list = ensurePlayers()[cue];
  if (!list || list.length === 0) return;

  const index = (rotation[cue] ?? 0) % list.length;
  rotation[cue] = index + 1;
  const player = list[index];
  if (!player) return;

  try {
    void player
      .seekTo(0)
      .then(
        () => player.play(),
        () => player.play(),
      )
      .catch(() => {});
  } catch {
    // Ignore playback failures (for example, a browser blocking audio).
  }
}

/** Play a batch of cues, staggering community-card sounds. */
export function playCues(cues: SoundCue[]): void {
  if (cues.length === 0) return;

  const hasShuffle = cues.includes('shuffle');
  let dealDelay = 0;

  for (const cue of cues) {
    if (cue === 'deal') {
      const delay = dealDelay;
      dealDelay += DEAL_GAP_MS;
      if (delay === 0) {
        playCue(cue);
      } else {
        setTimeout(() => playCue(cue), delay);
      }
      continue;
    }

    // Let the shuffle breathe before the turn chime or a hand-result cue.
    if (hasShuffle && cue !== 'shuffle' && cue !== 'chip') {
      setTimeout(() => playCue(cue), SHUFFLE_LEAD_MS);
      continue;
    }

    playCue(cue);
  }
}
