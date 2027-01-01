import { useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from '../audio';
import { advanceBowlingRoll, type BowlingCustomState } from '../games/bowlingSolitaire';
import { klondikeGame } from '../games/klondike';
import { ROSTER } from '../data/roster';
import { clearSavedGame, loadSavedGame, saveActiveGame, type SavedGame } from '../savedGame';
import { clearAllStats, loadAllStats, recordGameStarted, recordGameWin, type StatsMap } from '../stats';
import { finishGameSession, startGameSession } from '../gameHistory';
import { loadDailyChallengeProgress, recordDailyChallengeWin, type DailyChallengeProgress } from '../dailyChallenge';
import type { GameDefinition, GameState, MoveResult, Pile } from '../types';
import { checkCanAutoComplete, checkHasAnyMoves, findSafeFoundationMove } from '../utils/boardChecks';
import { cloneGameStateSnapshot } from '../utils/pileHelpers';

type MoveResultWithCustom = MoveResult & { custom?: Record<string, unknown> };

export function useSolitaireEngine(isPaused: boolean) {
  const [pendingSavedGame, setPendingSavedGame] = useState<SavedGame | null>(() => loadSavedGame());
  const [activeGame, setActiveGame] = useState<GameDefinition>(klondikeGame);
  const [gameState, setGameState] = useState<GameState>(() => klondikeGame.setup());
  const [history, setHistory] = useState<GameState[]>([]);
  const [redoHistory, setRedoHistory] = useState<GameState[]>([]);
  const [selected, setSelected] = useState<{ pileId: string; cardIndex: number } | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [dismissedStuckAtMove, setDismissedStuckAtMove] = useState<number | null>(null);
  const [autoCompleting, setAutoCompleting] = useState(false);
  const [autoFoundationEnabled, setAutoFoundationEnabled] = useState(false);
  const [stats, setStats] = useState<StatsMap>(() => loadAllStats());
  const [dailyChallengeProgress, setDailyChallengeProgress] = useState<DailyChallengeProgress>(() => loadDailyChallengeProgress());
  const [activeDailyChallengeDate, setActiveDailyChallengeDate] = useState<string | null>(null);
  const activeDailyChallengeDateRef = useRef<string | null>(null);
  const hasRecordedWinRef = useRef(false);
  const activeSessionIdRef = useRef<string | null>(null);

  const isOutOfMoves = useMemo(
    () => !gameState.won && activeGame.layoutMode !== 'pyramid' && !checkHasAnyMoves(activeGame, gameState),
    [activeGame, gameState]
  );
  const canAutoComplete = useMemo(
    () => checkCanAutoComplete(activeGame, gameState),
    [activeGame, gameState]
  );

  const applyNewState = (nextPiles: Pile[], nextCustom?: Record<string, unknown>) => {
    const candidate: GameState = {
      ...gameState,
      piles: nextPiles,
      custom: nextCustom ?? gameState.custom,
    };
    const nextWon = activeGame.checkWin(candidate);
    const nextMoves = gameState.moves + 1;
    if (nextWon && !hasRecordedWinRef.current) {
      hasRecordedWinRef.current = true;
      setStats(recordGameWin(activeGame.id, elapsedSeconds, nextMoves));
      finishGameSession(activeSessionIdRef.current, { elapsedSeconds, moves: nextMoves });
      if (activeDailyChallengeDateRef.current) {
        setDailyChallengeProgress(recordDailyChallengeWin(activeDailyChallengeDateRef.current));
      }
    }
    setHistory((prev) => [...prev, gameState]);
    setRedoHistory([]);
    setGameState({ ...candidate, moves: nextMoves, won: nextWon });
    setSelected(null);
    setDismissedStuckAtMove(null);
    soundEngine.playCardSnap();
  };

  useEffect(() => {
    if (!autoCompleting || gameState.won) {
      setAutoCompleting(false);
      return;
    }
    const timer = window.setTimeout(() => {
      const foundations = gameState.piles.filter((p) => p.type === 'foundation');
      const sources = gameState.piles.filter((p) => Array.of('tableau', 'freecell').includes(p.type));
      for (const src of sources) {
        if (src.cards.length === 0) continue;
        const topIdx = src.cards.length - 1;
        for (const f of foundations) {
          if (!activeGame.canDrop(gameState, src.id, topIdx, f.id)) continue;
          const res = activeGame.onDrop(gameState, src.id, topIdx, f.id) as MoveResultWithCustom;
          if (res.moved) return applyNewState(res.piles, res.custom);
        }
      }
      setAutoCompleting(false);
    }, 65);
    return () => window.clearTimeout(timer);
  }, [autoCompleting, gameState, activeGame]);

  useEffect(() => {
    if (!autoFoundationEnabled || autoCompleting || gameState.won || isPaused) return;
    const timer = window.setTimeout(() => {
      const move = findSafeFoundationMove(activeGame, gameState);
      if (!move) { setAutoFoundationEnabled(false); return; }
      const result = activeGame.onDrop(gameState, move.sourcePileId, move.cardIndex, move.targetPileId) as MoveResultWithCustom;
      if (result.moved) applyNewState(result.piles, result.custom);
      else setAutoFoundationEnabled(false);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [autoFoundationEnabled, autoCompleting, gameState, activeGame, isPaused]);

  useEffect(() => {
    if (pendingSavedGame) return;
    if (gameState.won) {
      clearSavedGame();
      return;
    }
    if (!activeSessionIdRef.current) return;
    saveActiveGame({
      gameId: activeGame.id,
      state: gameState,
      history,
      redoHistory,
      elapsedSeconds,
      dailyChallengeDate: activeDailyChallengeDate,
      sessionId: activeSessionIdRef.current,
    });
  }, [activeGame, gameState, history, redoHistory, elapsedSeconds, activeDailyChallengeDate, pendingSavedGame]);

  useEffect(() => {
    if (gameState.won || isOutOfMoves || isPaused) return;
    const timer = window.setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(timer);
  }, [gameState.won, isOutOfMoves, isPaused, activeGame]);

  const handleNewGame = (game: GameDefinition = activeGame, seed?: number, dailyChallengeDate?: string) => {
    clearSavedGame();
    setPendingSavedGame(null);
    hasRecordedWinRef.current = false;
    activeSessionIdRef.current = startGameSession(game.id);
    activeDailyChallengeDateRef.current = dailyChallengeDate ?? null;
    setActiveDailyChallengeDate(dailyChallengeDate ?? null);
    setStats(recordGameStarted(game.id));
    setActiveGame(game);
    setGameState(game.setup(seed));
    setHistory([]);
    setRedoHistory([]);
    setSelected(null);
    setElapsedSeconds(0);
    setDismissedStuckAtMove(null);
    setAutoCompleting(false);
    setAutoFoundationEnabled(false);
    soundEngine.playCardSlide();
  };

  const resumeSavedGame = () => {
    if (!pendingSavedGame) return;
    const game = ROSTER.find((entry) => entry.id === pendingSavedGame.gameId)?.game;
    if (!game) {
      clearSavedGame();
      setPendingSavedGame(null);
      return;
    }
    setActiveGame(game);
    setGameState(pendingSavedGame.state);
    setHistory(pendingSavedGame.history);
    setRedoHistory(pendingSavedGame.redoHistory);
    setElapsedSeconds(pendingSavedGame.elapsedSeconds);
    activeSessionIdRef.current = pendingSavedGame.sessionId;
    activeDailyChallengeDateRef.current = pendingSavedGame.dailyChallengeDate;
    setActiveDailyChallengeDate(pendingSavedGame.dailyChallengeDate);
    hasRecordedWinRef.current = pendingSavedGame.state.won;
    setPendingSavedGame(null);
  };

  const discardSavedGame = () => {
    clearSavedGame();
    setPendingSavedGame(null);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    setRedoHistory((prev) => [...prev, gameState]);
    setGameState(history[history.length - 1]);
    setHistory((prev) => prev.slice(0, -1));
    setSelected(null);
    setDismissedStuckAtMove(null);
    setAutoCompleting(false);
    soundEngine.playCardSlide();
  };

  const handleRedo = () => {
    if (redoHistory.length === 0) return;
    setHistory((prev) => [...prev, gameState]);
    setGameState(redoHistory[redoHistory.length - 1]);
    setRedoHistory((prev) => prev.slice(0, -1));
    setSelected(null);
    setDismissedStuckAtMove(null);
    setAutoCompleting(false);
    soundEngine.playCardSlide();
  };

  const handleBowlingCardClick = (pileId: string) => {
    const snapshot = cloneGameStateSnapshot(gameState);
    const res = activeGame.onCardClick(snapshot, pileId, 0, false) as MoveResultWithCustom;
    if (res.moved) applyNewState(res.piles, res.custom ?? snapshot.custom);
  };

  const handleBowlingEndRoll = () => {
    const nextState = advanceBowlingRoll(gameState);
    if (nextState.won && !hasRecordedWinRef.current) {
      hasRecordedWinRef.current = true;
      const custom = nextState.custom as unknown as BowlingCustomState | undefined;
      setStats(
        recordGameWin(
          activeGame.id,
          elapsedSeconds,
          nextState.moves,
          custom?.frames.at(9)?.cumulativeScore ?? 0
        )
      );
      finishGameSession(activeSessionIdRef.current, {
        elapsedSeconds,
        moves: nextState.moves,
        bowlingScore: custom?.frames.at(9)?.cumulativeScore ?? 0,
      });
      if (activeDailyChallengeDateRef.current) {
        setDailyChallengeProgress(recordDailyChallengeWin(activeDailyChallengeDateRef.current));
      }
    }
    setHistory((prev) => [...prev, gameState]);
    setRedoHistory([]);
    setGameState(nextState);
    soundEngine.playCardSlide();
  };

  const handleCardClickAction = (pile: Pile, cardIndex: number, isDouble: boolean) => {
    if (pile.type === 'stock') {
      const res = activeGame.onCardClick(gameState, pile.id, cardIndex, false) as MoveResultWithCustom;
      if (res.moved) applyNewState(res.piles, res.custom);
      return;
    }
    if (isDouble) {
      const res = activeGame.onCardClick(gameState, pile.id, cardIndex, true) as MoveResultWithCustom;
      if (res.moved) return applyNewState(res.piles, res.custom);
    }
    if (selected) {
      if (selected.pileId === pile.id && selected.cardIndex === cardIndex) return setSelected(null);
      const res = activeGame.onDrop(gameState, selected.pileId, selected.cardIndex, pile.id) as MoveResultWithCustom;
      if (res.moved) return applyNewState(res.piles, res.custom);
    }
    setSelected(
      activeGame.canDrag(gameState, pile.id, cardIndex)
        ? (soundEngine.playCardSlide(), { pileId: pile.id, cardIndex })
        : null
    );
  };

  const handleEmptySlotClick = (pile: Pile) => {
    if (selected) {
      const res = activeGame.onDrop(gameState, selected.pileId, selected.cardIndex, pile.id) as MoveResultWithCustom;
      if (res.moved) return applyNewState(res.piles, res.custom);
      setSelected(null);
    }
    const res = activeGame.onEmptyPileClick?.(gameState, pile.id) as MoveResultWithCustom | undefined;
    if (res?.moved) applyNewState(res.piles, res.custom);
  };

  return {
    activeGame,
    gameState,
    pendingSavedGame,
    resumeSavedGame,
    discardSavedGame,
    history,
    canRedo: redoHistory.length > 0,
    selected,
    elapsedSeconds,
    isOutOfMoves,
    showOutOfMovesModal: isOutOfMoves && dismissedStuckAtMove !== gameState.moves,
    canAutoComplete,
    autoCompleting,
    setAutoCompleting,
    autoFoundationEnabled,
    setAutoFoundationEnabled,
    stats,
    setStats,
    resetAllStats: () => {
      activeSessionIdRef.current = null;
      setStats(clearAllStats());
      setDailyChallengeProgress(loadDailyChallengeProgress());
    },
    dailyChallengeProgress,
    activeDailyChallengeDate,
    applyNewState,
    clearSelection: () => setSelected(null),
    handleNewGame,
    handleUndo,
    handleRedo,
    handleBowlingCardClick,
    handleBowlingEndRoll,
    handleCardClickAction,
    handleEmptySlotClick,
    dismissOutOfMoves: () => setDismissedStuckAtMove(gameState.moves),
  };
}
