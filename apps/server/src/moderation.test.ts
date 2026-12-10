import { describe, expect, it } from 'vitest';
import { displayNameError } from './moderation.js';

describe('displayNameError', () => {
  it('accepts ordinary names, spaces, and simple punctuation', () => {
    expect(displayNameError('Vihaan')).toBeNull();
    expect(displayNameError('Ana María')).toBeNull();
    expect(displayNameError("O'Neill")).toBeNull();
    expect(displayNameError('Player-1')).toBeNull();
    expect(displayNameError('Scunthorpe')).toBeNull();
  });

  it('rejects characters that can break the layout or spoof content', () => {
    expect(displayNameError('Poker\nKing')).not.toBeNull();
    expect(displayNameError('Poker <b>')).not.toBeNull();
    expect(displayNameError('🔥🔥🔥')).not.toBeNull();
    expect(displayNameError('')).not.toBeNull();
  });

  it('rejects reserved names regardless of case and spacing', () => {
    expect(displayNameError('Host')).not.toBeNull();
    expect(displayNameError('hOsT')).not.toBeNull();
    expect(displayNameError('Poker With Friends')).not.toBeNull();
    expect(displayNameError('Support')).not.toBeNull();
  });

  it('rejects blocked terms, including spacing and leetspeak variants', () => {
    expect(displayNameError('fuck')).not.toBeNull();
    expect(displayNameError('F U C K')).not.toBeNull();
    expect(displayNameError('sh1t')).not.toBeNull();
    expect(displayNameError('N4ZI')).not.toBeNull();
    expect(displayNameError('p0rn')).not.toBeNull();
  });

  it('does not reject unrelated substrings', () => {
    expect(displayNameError('Ghost')).toBeNull();
    expect(displayNameError('Hoster')).toBeNull();
    expect(displayNameError('Assassin')).toBeNull();
  });
});
