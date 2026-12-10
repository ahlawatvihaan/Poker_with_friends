/**
 * Display-name policy for v1. Free-text chat is disabled, so names are the only
 * player-authored text shown to other people.
 *
 * This is a basic filter, not a full moderation service. Extend the blocked
 * terms or call a moderation API before opening the app to a wider audience.
 */

const ALLOWED_NAME = /^[\p{L}\p{N}][\p{L}\p{N} .,'’_-]*$/u;

// Names that could impersonate the app, a host, or a moderator.
const RESERVED_NAMES = new Set([
  'admin',
  'administrator',
  'dealer',
  'host',
  'mod',
  'moderator',
  'pokerwithfriends',
  'server',
  'support',
  'system',
]);

// Keep this list short and focused on unambiguous terms. Substring matching is
// intentional so spacing and punctuation cannot be used to evade it.
const BLOCKED_TERMS = [
  'asshole',
  'bitch',
  'fuck',
  'hitler',
  'nazi',
  'porn',
  'rape',
  'shit',
  'slut',
  'whore',
];

const LEET_REPLACEMENTS: Record<string, string> = {
  '0': 'o',
  '1': 'i',
  '3': 'e',
  '4': 'a',
  '5': 's',
  '7': 't',
  '@': 'a',
  $: 's',
};

function normalise(value: string): string {
  return value
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[013457@$]/g, (char) => LEET_REPLACEMENTS[char] ?? char)
    .replace(/[^\p{L}\p{N}]/gu, '');
}

export function displayNameError(name: string): string | null {
  if (!ALLOWED_NAME.test(name)) {
    return 'Use letters, numbers, spaces, and simple punctuation.';
  }

  const normalised = normalise(name);
  if (RESERVED_NAMES.has(normalised)) {
    return 'That name is reserved. Choose another.';
  }

  if (BLOCKED_TERMS.some((term) => normalised.includes(term))) {
    return 'Choose a different display name.';
  }

  return null;
}
