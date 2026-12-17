import { DifficultyId, GuessRecord } from './types';

export type ValidationResult =
  | { ok: true; value: number }
  | { ok: false; reason: 'empty' | 'not_integer' | 'out_of_range' | 'duplicate'; message: string };

const STRICT_INT_REGEX = /^[+-]?\d+$/;

/**
 * Validates raw user input in O(1) time without mutating game state or consuming a chance.
 */
export function validateGuessInput(
  rawInput: string,
  minBound: number,
  maxBound: number,
  priorAttempts: ReadonlyArray<GuessRecord>
): ValidationResult {
  const trimmed = rawInput.trim();
  if (trimmed.length === 0) {
    return {
      ok: false,
      reason: 'empty',
      message: `Enter a whole integer between ${minBound.toLocaleString()} and ${maxBound.toLocaleString()}.`,
    };
  }

  if (!STRICT_INT_REGEX.test(trimmed)) {
    return {
      ok: false,
      reason: 'not_integer',
      message: `"${trimmed}" is not a valid whole integer (no decimals, letters, or symbols).`,
    };
  }

  const parsed = Number(trimmed);
  if (!Number.isSafeInteger(parsed)) {
    return {
      ok: false,
      reason: 'out_of_range',
      message: `Number exceeds safe integer precision.`,
    };
  }

  if (parsed < minBound || parsed > maxBound) {
    return {
      ok: false,
      reason: 'out_of_range',
      message: `${parsed.toLocaleString()} is outside the allowed range (${minBound.toLocaleString()}–${maxBound.toLocaleString()}). No chance consumed.`,
    };
  }

  for (let i = 0; i < priorAttempts.length; i++) {
    if (priorAttempts[i].guess === parsed) {
      return {
        ok: false,
        reason: 'duplicate',
        message: `You already guessed ${parsed.toLocaleString()} — try a new value. No chance consumed.`,
      };
    }
  }

  return { ok: true, value: parsed };
}

export type CliCommand =
  | { type: 'guess'; raw: string }
  | { type: 'hint' }
  | { type: 'help' }
  | { type: 'stats' }
  | { type: 'clear' }
  | { type: 'reset' }
  | { type: 'difficulty'; difficulty: DifficultyId }
  | { type: 'range'; max: number }
  | { type: 'seed'; seed: number | null }
  | { type: 'unknown'; raw: string; error: string };

export function parseCliCommand(line: string): CliCommand {
  const trimmed = line.trim();
  if (!trimmed) {
    return { type: 'unknown', raw: '', error: 'Empty command. Type "help" for available commands.' };
  }

  if (STRICT_INT_REGEX.test(trimmed)) {
    return { type: 'guess', raw: trimmed };
  }

  const parts = trimmed.split(/\s+/);
  const cmd = parts[0].toLowerCase();
  const arg = parts[1];

  switch (cmd) {
    case 'guess':
    case 'g':
      return { type: 'guess', raw: parts.slice(1).join(' ') };
    case 'hint':
      return { type: 'hint' };
    case 'help':
    case '?':
      return { type: 'help' };
    case 'stats':
      return { type: 'stats' };
    case 'clear':
    case 'cls':
      return { type: 'clear' };
    case 'reset':
    case 'restart':
    case 'new':
      return { type: 'reset' };
    case 'difficulty':
    case 'diff': {
      if (arg === 'easy' || arg === 'medium' || arg === 'hard') {
        return { type: 'difficulty', difficulty: arg };
      }
      return {
        type: 'unknown',
        raw: trimmed,
        error: 'Usage: difficulty <easy | medium | hard>',
      };
    }
    case 'range': {
      const val = Number(arg);
      if (val === 100 || val === 1000 || val === 10000) {
        return { type: 'range', max: val };
      }
      return {
        type: 'unknown',
        raw: trimmed,
        error: 'Usage: range <100 | 1000 | 10000>',
      };
    }
    case 'seed': {
      if (!arg || arg === 'random' || arg === 'clear') {
        return { type: 'seed', seed: null };
      }
      if (STRICT_INT_REGEX.test(arg)) {
        return { type: 'seed', seed: Number(arg) };
      }
      return {
        type: 'unknown',
        raw: trimmed,
        error: 'Usage: seed <integer | random>',
      };
    }
    default:
      return {
        type: 'unknown',
        raw: trimmed,
        error: `Unknown command "${cmd}". Type "help" or enter an integer directly.`,
      };
  }
}
