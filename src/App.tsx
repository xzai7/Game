import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { soundEngine } from './engine/audio';
import {
  createInitialState,
  gameReducer,
  getRemainingChances,
} from './engine/gameReducer';
import { LocalStorageAdapter } from './engine/storage';
import { validateGuessInput } from './engine/validator';
import { ArchitectureLab } from './components/ArchitectureLab';
import { CliTerminal } from './components/CliTerminal';
import { GameHud } from './components/GameHud';
import { GameModals } from './components/GameModals';
import { GuessConsole } from './components/GuessConsole';
import { SearchSpectrum } from './components/SearchSpectrum';
import { TitleScreen } from './components/TitleScreen';

export default function App() {
  const storage = useMemo(() => new LocalStorageAdapter(), []);

  const [state, dispatch] = useReducer(gameReducer, undefined, () => {
    const autostart =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('autostart') === '1';
    return createInitialState({
      difficulty: 'easy',
      minBound: 1,
      maxBound: 100,
      stats: storage.loadStats(),
      autostart,
      nowMs: Date.now(),
    });
  });

  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const lastSavedStatsRef = useRef(state.stats);

  // Sync game state to document.body.dataset.state for deterministic accessibility & automation
  useEffect(() => {
    document.body.dataset.state = state.phase;
  }, [state.phase]);

  // Persist stats only when they change
  useEffect(() => {
    if (state.stats !== lastSavedStatsRef.current) {
      lastSavedStatsRef.current = state.stats;
      storage.saveStats(state.stats);
    }
  }, [state.stats, storage]);

  // Coarse 250ms timer display sync (zero 60Hz React reconciliation)
  useEffect(() => {
    if (state.phase !== 'playing') {
      setElapsedSeconds(Math.floor(state.accumulatedElapsedMs / 1000));
      return;
    }
    const tick = () => {
      const elapsed = state.accumulatedElapsedMs + Math.max(0, Date.now() - state.startedAtMs);
      setElapsedSeconds(Math.floor(elapsed / 1000));
    };
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [state.phase, state.startedAtMs, state.accumulatedElapsedMs]);

  const handleStart = useCallback(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    soundEngine.playFeedback('click', state.muted);
    dispatch({ type: 'START_GAME', nowMs: Date.now() });
  }, [state.muted]);

  const handleSubmitGuess = useCallback(
    (rawInput: string) => {
      const validation = validateGuessInput(
        rawInput,
        state.minBound,
        state.maxBound,
        state.attempts
      );
      if (!validation.ok) {
        soundEngine.playFeedback('error', state.muted);
        dispatch({ type: 'SUBMIT_GUESS', rawInput, nowMs: Date.now() });
        return;
      }

      const guess = validation.value;
      const remainingBefore = getRemainingChances(state);
      if (guess === state.secretNumber) {
        soundEngine.playFeedback('correct', state.muted);
      } else if (remainingBefore <= 1) {
        soundEngine.playFeedback('defeat', state.muted);
      } else if (guess < state.secretNumber) {
        soundEngine.playFeedback('too_low', state.muted);
      } else {
        soundEngine.playFeedback('too_high', state.muted);
      }

      dispatch({ type: 'SUBMIT_GUESS', rawInput, nowMs: Date.now() });
    },
    [state]
  );

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement;

      if (state.phase === 'title') {
        if ((e.key === 'Enter' || e.key === ' ') && !(target instanceof HTMLButtonElement)) {
          e.preventDefault();
          handleStart();
        }
        return;
      }

      if (e.key === 'Escape' || (!isTyping && (e.key === 'p' || e.key === 'P'))) {
        if (state.phase === 'playing') {
          e.preventDefault();
          dispatch({ type: 'PAUSE_GAME', nowMs: Date.now() });
        } else if (state.phase === 'paused') {
          e.preventDefault();
          dispatch({ type: 'RESUME_GAME', nowMs: Date.now() });
        }
        return;
      }

      if (isTyping) {
        return;
      }

      if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        dispatch({ type: 'TOGGLE_MUTE' });
      } else if ((e.key === 'r' || e.key === 'R') && (state.phase === 'playing' || state.phase === 'paused')) {
        e.preventDefault();
        handleStart();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [state.phase, handleStart]);

  if (state.phase === 'title') {
    return (
      <TitleScreen
        difficulty={state.difficulty}
        minBound={state.minBound}
        maxBound={state.maxBound}
        stats={state.stats}
        onSelectDifficulty={(difficulty) => dispatch({ type: 'SELECT_DIFFICULTY', difficulty })}
        onSelectRange={(min, max) => dispatch({ type: 'SELECT_RANGE', min, max })}
        onStart={handleStart}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#0B101B] text-slate-100">
      <GameHud
        state={state}
        elapsedSecondsDisplay={elapsedSeconds}
        onSetWorkspaceView={(view) => dispatch({ type: 'SET_WORKSPACE_VIEW', view })}
        onToggleMute={() => dispatch({ type: 'TOGGLE_MUTE' })}
        onPause={() => dispatch({ type: 'PAUSE_GAME', nowMs: Date.now() })}
        onRestart={handleStart}
        onReturnToTitle={() => dispatch({ type: 'RETURN_TO_TITLE' })}
      />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {state.workspaceView === 'arena' && (
          <>
            <SearchSpectrum
              minBound={state.minBound}
              maxBound={state.maxBound}
              lowBound={state.lowBound}
              highBound={state.highBound}
              attempts={state.attempts}
              revealedHintValue={state.revealedHintValue}
            />
            <GuessConsole
              state={state}
              onSubmitGuess={handleSubmitGuess}
              onRequestHint={() => {
                soundEngine.playFeedback('click', state.muted);
                dispatch({ type: 'REQUEST_HINT' });
              }}
              onClearError={() => dispatch({ type: 'CLEAR_ERROR' })}
            />
          </>
        )}

        {state.workspaceView === 'cli' && (
          <CliTerminal
            state={state}
            dispatch={dispatch}
            onPlaySound={(kind) => soundEngine.playFeedback(kind, state.muted)}
          />
        )}

        {state.workspaceView === 'architecture' && <ArchitectureLab />}
      </main>

      <GameModals
        state={state}
        onResume={() => dispatch({ type: 'RESUME_GAME', nowMs: Date.now() })}
        onRestart={handleStart}
        onReturnToTitle={() => dispatch({ type: 'RETURN_TO_TITLE' })}
      />
    </div>
  );
}
