import test from 'node:test';
import assert from 'node:assert/strict';
import { Mulberry32RandomProvider, sampleUnbiasedInt } from './rng';
import { parseCliCommand, validateGuessInput } from './validator';
import {
  computeEntropyBits,
  computeOptimalMidpoint,
  narrowSearchBounds,
  runSolverBenchmark,
} from './searchSpace';
import { createInitialState, gameReducer, getRemainingChances } from './gameReducer';
import { computeChancesForConfig } from './types';

test('unbiased RNG samples strictly within [min, max] and is deterministic when seeded', () => {
  const rngA = new Mulberry32RandomProvider(42);
  const rngB = new Mulberry32RandomProvider(42);

  for (let i = 0; i < 500; i++) {
    const a = rngA.nextInt(1, 100);
    const b = rngB.nextInt(1, 100);
    assert.equal(a, b);
    assert.ok(a >= 1 && a <= 100);
  }

  // Rejection sampling skips values >= UINT32_RANGE - (UINT32_RANGE % span)
  let calls = 0;
  const values = [0xffffffff, 0xfffffffe, 25];
  const sampled = sampleUnbiasedInt(() => values[calls++], 1, 100);
  assert.equal(calls, 3);
  assert.equal(sampled, 26);
});

test('validator rejects empty, non-integer, out-of-range, and duplicate guesses without mutating attempts', () => {
  const prior = [
    {
      attemptNumber: 1,
      guess: 50,
      feedback: 'too_low' as const,
      lowAfter: 51,
      highAfter: 100,
      candidatesRemaining: 50,
      entropyBeforeBits: 6.64,
      entropyAfterBits: 5.64,
      infoGainBits: 1.0,
      optimalMidpointAtTurn: 50,
      elapsedMs: 1000,
    },
  ];

  assert.equal(validateGuessInput('   ', 1, 100, prior).ok, false);
  assert.equal(validateGuessInput('50.5', 1, 100, prior).ok, false);
  assert.equal(validateGuessInput('abc', 1, 100, prior).ok, false);
  assert.equal(validateGuessInput('101', 1, 100, prior).ok, false);
  assert.equal(validateGuessInput('0', 1, 100, prior).ok, false);
  assert.equal(validateGuessInput('50', 1, 100, prior).ok, false);

  const valid = validateGuessInput(' 75 ', 1, 100, prior);
  assert.deepEqual(valid, { ok: true, value: 75 });
});

test('difficulty chances match standard 1-100 rules and scale logarithmically for larger domains', () => {
  assert.equal(computeChancesForConfig('easy', 1, 100), 10);
  assert.equal(computeChancesForConfig('medium', 1, 100), 5);
  assert.equal(computeChancesForConfig('hard', 1, 100), 3);

  assert.ok(computeChancesForConfig('easy', 1, 10000) >= 14);
});

test('search space narrowing, midpoint calculation, and Shannon entropy follow O(log N) bounds', () => {
  assert.equal(computeOptimalMidpoint(1, 100), 50);
  assert.ok(Math.abs(computeEntropyBits(100) - Math.log2(100)) < 1e-9);

  const lowNarrow = narrowSearchBounds(1, 100, 50, 'too_low');
  assert.deepEqual(lowNarrow, { lowBound: 51, highBound: 100 });

  const highNarrow = narrowSearchBounds(51, 100, 75, 'too_high');
  assert.deepEqual(highNarrow, { lowBound: 51, highBound: 74 });
});

test('gameReducer handles invalid input without wasting chances and completes win/loss lifecycles', () => {
  const fixedRng = {
    kind: 'seeded' as const,
    seed: 99,
    nextInt: () => 73,
  };

  let state = createInitialState({ difficulty: 'hard' });
  assert.equal(state.phase, 'title');

  state = gameReducer(state, { type: 'START_GAME', nowMs: 1000, rng: fixedRng });
  assert.equal(state.phase, 'playing');
  assert.equal(state.secretNumber, 73);
  assert.equal(getRemainingChances(state), 3);

  // Bad input does not consume a chance
  state = gameReducer(state, { type: 'SUBMIT_GUESS', rawInput: 'not-a-number', nowMs: 1500 });
  assert.ok(state.lastError !== null);
  assert.equal(getRemainingChances(state), 3);

  // Valid wrong guess narrows bounds and consumes 1 chance
  state = gameReducer(state, { type: 'SUBMIT_GUESS', rawInput: '50', nowMs: 2000 });
  assert.equal(state.lastError, null);
  assert.equal(getRemainingChances(state), 2);
  assert.equal(state.lowBound, 51);
  assert.equal(state.highBound, 100);

  // Winning guess transitions to gameover with score & snapshot
  state = gameReducer(state, { type: 'SUBMIT_GUESS', rawInput: '73', nowMs: 3500 });
  assert.equal(state.phase, 'gameover');
  assert.ok(state.lastSnapshot !== null);
  assert.equal(state.lastSnapshot.won, true);
  assert.equal(state.lastSnapshot.attemptsUsed, 2);
  assert.ok(state.lastSnapshot.score > 0);
  assert.equal(state.stats.gamesWon, 1);

  // Defeat path on Hard (3 wrong guesses)
  let loseState = createInitialState({ difficulty: 'hard', autostart: true, nowMs: 0, rng: fixedRng });
  loseState = gameReducer(loseState, { type: 'SUBMIT_GUESS', rawInput: '10', nowMs: 500 });
  loseState = gameReducer(loseState, { type: 'SUBMIT_GUESS', rawInput: '20', nowMs: 1000 });
  loseState = gameReducer(loseState, { type: 'SUBMIT_GUESS', rawInput: '30', nowMs: 1500 });
  assert.equal(loseState.phase, 'gameover');
  assert.equal(loseState.lastSnapshot?.won, false);
  assert.equal(loseState.lastSnapshot?.score, 0);
});

test('CLI command parser and scalability benchmark execute cleanly', () => {
  assert.deepEqual(parseCliCommand('42'), { type: 'guess', raw: '42' });
  assert.deepEqual(parseCliCommand('guess 55'), { type: 'guess', raw: '55' });
  assert.deepEqual(parseCliCommand('difficulty hard'), { type: 'difficulty', difficulty: 'hard' });
  assert.deepEqual(parseCliCommand('hint'), { type: 'hint' });

  const bench = runSolverBenchmark(200, [100, 10000]);
  assert.equal(bench.length, 2);
  assert.ok(bench[0].binaryMaxProbes <= 7);
  assert.ok(bench[1].binaryMaxProbes <= 14);
});
