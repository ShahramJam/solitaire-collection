import { useEffect, useRef, useState } from 'react';
import { loadGamePreferences, recordRecentGame, toggleFavoriteGame, type GamePreferences } from './gamePreferences';
import { soundEngine } from './audio';
import { loadAudioSettings, saveAudioSettings, type AudioSettings } from './audioSettings';
import { ColumnBoard } from './components/board/ColumnBoard';
import { BowlingBoard } from './components/bowling/BowlingBoard';
import { PlayingCard } from './components/card/Card';
import { LobbyModal } from './components/modals/LobbyModal';
import { DailyChallengeBanner } from './components/DailyChallengeBanner';
import { DealQualityBanner } from './components/DealQualityBanner';
import { OutOfMovesModal } from './components/modals/OutOfMovesModal';
import { RulesModal } from './components/modals/RulesModal';
import { VictoryModal } from './components/modals/VictoryModal';
import { ThemeModal } from './components/ThemeModal';
import { SettingsModal } from './components/modals/SettingsModal';
import { loadGameplaySettings, saveGameplaySettings, type GameplaySettings } from './gameSettings';
import { TopBar } from './components/TopBar';
import type { BowlingCustomState } from './games/bowlingSolitaire';
import { ROSTER } from './data/roster';
import { getSavedGameTitle } from './savedGame';
import { getDailyChallengeDate, getDailyChallengeDetails, getDailyPersonalGoal } from './dailyChallenge';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { usePointerDrag } from './hooks/usePointerDrag';
import { useSolitaireEngine } from './hooks/useSolitaireEngine';
import { CARD_BACK_THEMES, FELT_THEMES, type CardBackId, type FeltThemeId } from './themes';
import type { GameDefinition } from './types';
import { findAvailableMoves, findBestHintMove, type HintMove } from './utils/boardChecks';
import { explainHintMove } from './utils/hintExplanations';
import { APP_VERSION } from './version';

function loadFeltThemeId(): FeltThemeId {
  const saved = localStorage.getItem('solitaire-felt');
  return FELT_THEMES.some((f) => f.id === saved) ? (saved as FeltThemeId) : 'emerald';
}

function loadCardBackId(): CardBackId {
  const saved = localStorage.getItem('solitaire-back');
  return CARD_BACK_THEMES.some((b) => b.id === saved) ? (saved as CardBackId) : 'royal-navy';
}

export function App() {
  const [lobbyOpen, setLobbyOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [themesOpen, setThemesOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [gameplaySettings, setGameplaySettings] = useState<GameplaySettings>(() => loadGameplaySettings());
  const [audioSettings, setAudioSettings] = useState<AudioSettings>(() => loadAudioSettings());
  const previousWon = useRef(false);
  const [hintMove, setHintMove] = useState<HintMove | null>(null);
  const [showLegalMoves, setShowLegalMoves] = useState(false);
  const [gamePreferences, setGamePreferences] = useState<GamePreferences>(() => loadGamePreferences());

  const [feltThemeId, setFeltThemeId] = useState<FeltThemeId>(loadFeltThemeId);
  const [cardBackId, setCardBackId] = useState<CardBackId>(loadCardBackId);

  const activeFelt = FELT_THEMES.find((f) => f.id === feltThemeId) || FELT_THEMES.at(0)!;
  const anyModalOpen = rulesOpen || lobbyOpen || themesOpen || settingsOpen;
  const engine = useSolitaireEngine(anyModalOpen);
  const dailyChallengeDate = getDailyChallengeDate();
  const dailyChallenge = getDailyChallengeDetails(ROSTER, dailyChallengeDate);
  const dailyChallengeCompleted = engine.dailyChallengeProgress.completedDates.includes(dailyChallengeDate);
  const dailyChallengeGame = ROSTER.find((entry) => entry.id === dailyChallenge?.gameId)?.game;
  const dailyPersonalGoal = getDailyPersonalGoal(dailyChallenge?.gameId ?? '', dailyChallenge?.gameId ? engine.stats[dailyChallenge.gameId] : undefined);
  const drag = usePointerDrag(
    engine.activeGame,
    engine.gameState,
    engine.handleCardClickAction,
    engine.applyNewState
  );

  useEffect(() => {
    soundEngine.applySettings(audioSettings);
  }, [audioSettings]);

  useEffect(() => {
    if (engine.gameState.won && !previousWon.current) soundEngine.playVictory();
    previousWon.current = engine.gameState.won;
  }, [engine.gameState.won]);

  useEffect(() => {
    document.documentElement.dataset.motion = gameplaySettings.reducedMotion ? 'reduced' : 'full';
    return () => { delete document.documentElement.dataset.motion; };
  }, [gameplaySettings.reducedMotion]);

  useEffect(() => {
    if (!hintMove) return;
    const t = window.setTimeout(() => setHintMove(null), 4500);
    return () => window.clearTimeout(t);
  }, [hintMove]);

  const hintExplanation = hintMove ? explainHintMove(engine.activeGame, engine.gameState, hintMove) : '';
  const legalMoves = showLegalMoves ? findAvailableMoves(engine.activeGame, engine.gameState) : [];

  const handleHint = () => {
    setShowLegalMoves(false);
    const hint = findBestHintMove(engine.activeGame, engine.gameState);
    if (!hint) return;
    const sourcePile = engine.gameState.piles.find((p) => p.id === hint.sourcePileId);
    if (!sourcePile) return;

    if (sourcePile.type === 'stock') {
      engine.clearSelection();
      setHintMove(hint);
      soundEngine.playCardSlide();
      return;
    }

    // Highlight the hinted move without leaving the card permanently "selected" (lifted).
    engine.clearSelection();
    setHintMove(hint);
    soundEngine.playCardSlide();
  };

  useKeyboardShortcuts({
    anyModalOpen,
    canUndo: engine.history.length > 0,
    canRedo: engine.canRedo,
    canAutoComplete: engine.canAutoComplete && !engine.autoCompleting,
    canHint: gameplaySettings.hintsEnabled && engine.activeGame.layoutMode !== 'pyramid' && !engine.isOutOfMoves && !engine.gameState.won,
    onUndo: () => {
      engine.handleUndo();
      drag.resetDrag();
      setHintMove(null);
    },
    onRedo: () => {
      engine.handleRedo();
      drag.resetDrag();
      setHintMove(null);
    },
    onAutoComplete: () => engine.setAutoCompleting(true),
    onHint: handleHint,
    onCloseModals: () => {
      setLobbyOpen(false);
      setRulesOpen(false);
      setThemesOpen(false);
      setSettingsOpen(false);
    },
  });

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  const selectAndStartGame = (game: GameDefinition) => {
    setGamePreferences(recordRecentGame(game.id));
    engine.handleNewGame(game);
    drag.resetDrag();
    setHintMove(null);
    setShowLegalMoves(false);
    setLobbyOpen(false);
    setRulesOpen(false);
    setThemesOpen(false);
  };

  const startDailyChallenge = () => {
    if (!dailyChallenge || !dailyChallengeGame) return;
    setGamePreferences(recordRecentGame(dailyChallengeGame.id));
    engine.handleNewGame(dailyChallengeGame, dailyChallenge.seed, dailyChallengeDate);
    drag.resetDrag();
    setHintMove(null);
    setShowLegalMoves(false);
    setLobbyOpen(false);
    setRulesOpen(false);
    setThemesOpen(false);
  };

  const tableauCount = engine.gameState.piles.filter((p) => p.type === 'tableau').length;
  const rowPilesCount = engine.gameState.piles.filter((p) => p.type === 'row').length;
  const colCount = Math.max(engine.activeGame.maxColumns, tableauCount, 7);
  const isDraggingActive = Boolean(drag.pointerDrag?.hasMoved);

  const bowlingCustom =
    engine.activeGame.layoutMode === 'pyramid'
      ? (engine.gameState.custom as unknown as BowlingCustomState | undefined)
      : undefined;

  const activeGameStats = engine.stats[engine.activeGame.id];
  const personalBestLabels = engine.gameState.won && activeGameStats
    ? [
        ...(bowlingCustom
          ? activeGameStats.bestBowlingScore === (bowlingCustom.frames?.at(-1)?.cumulativeScore ?? 0)
            ? ['New high score in Bowling Solitaire']
            : []
          : [
              ...(activeGameStats.bestTimeSeconds === engine.elapsedSeconds ? ['Fastest victory for this game'] : []),
              ...(activeGameStats.fewestMoves === engine.gameState.moves ? ['Fewest moves for this game'] : []),
            ]),
      ]
    : [];

  return (
    <div
      style={{ background: activeFelt.backgroundCss }}
      className="min-h-screen w-full felt-table text-amber-50 flex flex-col overflow-x-hidden touch-auto transition-colors duration-300"
    >
      <a href="#game-board" className="skip-link">Skip to game board</a>
      {engine.pendingSavedGame && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#020d09]/90 p-4 backdrop-blur-md">
          <section role="dialog" aria-modal="true" aria-labelledby="resume-game-title" className="w-full max-w-md rounded-2xl border border-amber-200/25 bg-[#082f24] p-6 shadow-2xl">
            <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-emerald-100/55">Welcome back</p>
            <h2 id="resume-game-title" className="mt-2 text-2xl font-bold text-amber-100">Resume your game?</h2>
            <p className="mt-2 text-sm leading-relaxed text-emerald-100/70">
              We found an unfinished {getSavedGameTitle(engine.pendingSavedGame)} game saved on this device.
              Your exact board, move history, undo/redo and timer are ready to restore.
            </p>
            <p className="mt-3 text-xs text-emerald-100/45">
              {engine.pendingSavedGame.state.moves} moves · {formatTime(engine.pendingSavedGame.elapsedSeconds)} played · Saved {new Date(engine.pendingSavedGame.savedAt).toLocaleString()}
            </p>
            <div className="mt-6 flex flex-col gap-2 sm:flex-row">
              <button type="button" onClick={() => { engine.resumeSavedGame(); drag.resetDrag(); }} className="flex-1 rounded-xl bg-amber-200 px-4 py-3 text-sm font-bold text-emerald-950 transition hover:bg-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-100">
                Resume game
              </button>
              <button type="button" onClick={engine.discardSavedGame} className="rounded-xl border border-white/15 px-4 py-3 text-sm font-semibold text-emerald-50 transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-100">
                Discard saved game
              </button>
            </div>
            <p className="mt-4 text-[10px] text-emerald-100/40">Saved only in this browser. Nothing is uploaded to a server.</p>
          </section>
        </div>
      )}

      <TopBar
        activeGame={engine.activeGame}
        gameState={engine.gameState}
        bowlingCustom={bowlingCustom}
        rowPilesCount={rowPilesCount}
        elapsedTimeText={formatTime(engine.elapsedSeconds)}
        isOutOfMoves={engine.isOutOfMoves}
        canUndo={engine.history.length > 0}
        canRedo={engine.canRedo}
        canHint={gameplaySettings.hintsEnabled && engine.activeGame.layoutMode !== 'pyramid'}
        canShowMoves={engine.activeGame.layoutMode !== 'pyramid' && !engine.gameState.won}
        showingMoves={showLegalMoves}
        onToggleMoves={() => { setShowLegalMoves((value) => !value); setHintMove(null); }}
        canAutoComplete={engine.canAutoComplete}
        autoCompleting={engine.autoCompleting}
        autoFoundationEnabled={engine.autoFoundationEnabled}
        canAutoFoundation={engine.activeGame.layoutMode === 'columns' && engine.gameState.piles.some((pile) => pile.type === 'foundation')}
        musicOn={audioSettings.musicEnabled}
        sfxOn={audioSettings.sfxEnabled}
        muted={audioSettings.muted}
        onOpenLobby={() => setLobbyOpen(true)}
        onOpenRules={() => setRulesOpen(true)}
        onOpenThemes={() => setThemesOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        onHint={handleHint}
        onAutoComplete={() => { engine.setAutoFoundationEnabled(false); engine.setAutoCompleting(true); }}
        onToggleAutoFoundation={() => { engine.setAutoCompleting(false); engine.setAutoFoundationEnabled((enabled) => !enabled); }}
        onUndo={() => {
          engine.handleUndo();
          drag.resetDrag();
          setHintMove(null);
        }}
        onRedo={() => {
          engine.handleRedo();
          drag.resetDrag();
          setHintMove(null);
        }}
        onNewDeal={() => selectAndStartGame(engine.activeGame)}
        onToggleMusic={() => setAudioSettings((current) => saveAudioSettings({ ...current, musicEnabled: soundEngine.toggleMusic() }))}
        onToggleSfx={() => setAudioSettings((current) => saveAudioSettings({ ...current, sfxEnabled: soundEngine.toggleSfx() }))}
        onToggleMute={() => setAudioSettings((current) => saveAudioSettings({ ...current, muted: soundEngine.toggleMute() }))}
      />

      <DealQualityBanner game={engine.activeGame} state={engine.gameState} />

      {dailyChallenge && (
        <div className="w-full px-3 pt-3 sm:px-5">
          <DailyChallengeBanner
            date={dailyChallengeDate}
            gameTitle={dailyChallenge.gameTitle}
            difficulty={dailyChallenge.difficulty}
            personalGoal={dailyPersonalGoal}
            currentStreak={engine.dailyChallengeProgress.currentStreak}
            completed={dailyChallengeCompleted}
            onPlay={startDailyChallenge}
          />
        </div>
      )}

      <main
        id="game-board"
        tabIndex={-1}
        aria-label={`${engine.activeGame.title} game board`}
        onDoubleClick={() =>
          engine.activeGame.layoutMode === 'columns' &&
          engine.canAutoComplete &&
          engine.setAutoCompleting(true)
        }
        className="flex-1 w-full max-w-[1750px] mx-auto px-3 sm:px-5 py-4 flex flex-col gap-5 overflow-x-auto overscroll-x-contain"
      >
        {engine.activeGame.layoutMode === 'pyramid' && bowlingCustom ? (
          <BowlingBoard
            gameState={engine.gameState}
            bowlingCustom={bowlingCustom}
            cardBackId={cardBackId}
            onCardClick={engine.handleBowlingCardClick}
            onEndRoll={engine.handleBowlingEndRoll}
          />
        ) : (
          <ColumnBoard
            activeGame={engine.activeGame}
            gameState={engine.gameState}
            colCount={colCount}
            cardBackId={cardBackId}
            selected={engine.selected}
            pointerDrag={
              drag.pointerDrag
                ? {
                    pileId: drag.pointerDrag.pileId,
                    cardIndex: drag.pointerDrag.cardIndex,
                    hasMoved: drag.pointerDrag.hasMoved,
                  }
                : null
            }
            hoverPileId={drag.hoverPileId}
            hintMove={hintMove}
            legalMoves={legalMoves}
            pileRefs={drag.pileRefs}
            onCardPointerDown={drag.handleCardPointerDown}
            onEmptySlotClick={engine.handleEmptySlotClick}
            onCardKeyboard={engine.handleCardClickAction}
            onEmptySlotKeyboard={engine.handleEmptySlotClick}
          />
        )}
      </main>

      <footer className="w-full border-t border-emerald-100/10 px-4 py-4 text-center text-xs text-emerald-100/55">
        <p>Royal Solitaire Collection · Your games and progress stay in this browser.</p>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
          <a className="rounded underline decoration-emerald-100/30 underline-offset-4 hover:text-amber-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300" href={`${import.meta.env.BASE_URL}guides/index.html`}>Game guides &amp; strategy</a>
          <a className="rounded underline decoration-emerald-100/30 underline-offset-4 hover:text-amber-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300" href={`${import.meta.env.BASE_URL}privacy.html`}>Privacy notice</a>
        </div>
        <p className="mt-2 text-[10px] tracking-wide text-emerald-100/35">Version {APP_VERSION}</p>
      </footer>

      <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {engine.gameState.won
          ? `${engine.activeGame.title} completed in ${engine.gameState.moves} moves.`
          : `${engine.activeGame.title}: ${engine.gameState.moves} moves played.`}
      </p>

      {showLegalMoves && (
        <div className="pointer-events-none fixed bottom-5 left-1/2 z-30 w-[min(92vw,460px)] -translate-x-1/2" role="status" aria-live="polite">
          <div className="pointer-events-auto rounded-xl border border-emerald-200/25 bg-[#062d23]/95 px-4 py-3 text-sm text-emerald-50 shadow-2xl backdrop-blur-xl">
            <strong className="text-amber-200">{legalMoves.length} available {legalMoves.length === 1 ? 'move' : 'moves'}</strong>
            <p className="mt-1 text-xs text-emerald-100/65">{legalMoves.length ? 'Highlighted cards can move; highlighted piles are valid destinations.' : 'No currently legal moves are available. This does not prove the deal is unwinnable. Try Undo if available, or start a new deal.'}</p>
          </div>
        </div>
      )}

      {hintMove && (
        <div className="pointer-events-none fixed bottom-5 left-1/2 z-30 w-[min(92vw,460px)] -translate-x-1/2" role="status" aria-live="polite">
          <div className="hint-explanation pointer-events-auto flex items-start gap-3 rounded-xl border border-amber-200/30 bg-[#062d23]/95 px-4 py-3 shadow-2xl backdrop-blur-xl">
            <span className="mt-0.5 text-xl" aria-hidden="true">💡</span>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-amber-200/75">Suggested move</p>
              <p className="mt-1 text-sm leading-relaxed text-emerald-50">{hintExplanation}</p>
            </div>
            <button type="button" onClick={() => setHintMove(null)} aria-label="Dismiss hint" className="rounded-md px-2 py-1 text-lg leading-none text-emerald-100/65 hover:bg-white/10 hover:text-white">×</button>
          </div>
        </div>
      )}

      {isDraggingActive && drag.pointerDrag && (
        <div
          style={{
            position: 'fixed',
            left: drag.pointerDrag.currentX - drag.pointerDrag.offsetX,
            top: drag.pointerDrag.currentY - drag.pointerDrag.offsetY,
            width: drag.pointerDrag.cardWidth,
            zIndex: 9999,
            pointerEvents: 'none',
          }}
          className="drop-shadow-[0_18px_24px_rgba(0,0,0,0.55)]"
        >
          {drag.pointerDrag.cards.map((card, idx) => {
            const stepPx = colCount >= 12 ? 36 : 42;
            return (
              <div
                key={card.id}
                className={idx === 0 ? 'relative w-full' : 'absolute left-0 right-0 w-full'}
                style={{ top: idx === 0 ? undefined : `${idx * stepPx}px`, zIndex: idx + 1 }}
              >
                <PlayingCard card={card} cardBackId={cardBackId} draggable={false} />
              </div>
            );
          })}
        </div>
      )}

      <SettingsModal
        open={settingsOpen}
        settings={gameplaySettings}
        audioSettings={audioSettings}
        onChange={(next) => setGameplaySettings(saveGameplaySettings(next))}
        onAudioChange={(next) => setAudioSettings(saveAudioSettings(next))}
        onClose={() => setSettingsOpen(false)}
      />

      <ThemeModal
        open={themesOpen}
        feltThemeId={feltThemeId}
        cardBackId={cardBackId}
        onSelectFelt={(id) => {
          setFeltThemeId(id);
          localStorage.setItem('solitaire-felt', id);
        }}
        onSelectCardBack={(id) => {
          setCardBackId(id);
          localStorage.setItem('solitaire-back', id);
        }}
        onClose={() => setThemesOpen(false)}
      />

      <RulesModal open={rulesOpen} activeGame={engine.activeGame} onClose={() => setRulesOpen(false)} />

      <OutOfMovesModal
        open={engine.showOutOfMovesModal}
        canUndo={engine.history.length > 0}
        onUndo={() => {
          engine.handleUndo();
          drag.resetDrag();
        }}
        onNewDeal={() => selectAndStartGame(engine.activeGame)}
        onDismiss={engine.dismissOutOfMoves}
      />

      <VictoryModal
        activeGame={engine.activeGame}
        gameState={engine.gameState}
        elapsedTimeText={formatTime(engine.elapsedSeconds)}
        bowlingCustom={bowlingCustom}
        dailyChallengeCompleted={Boolean(engine.activeDailyChallengeDate && engine.dailyChallengeProgress.completedDates.includes(engine.activeDailyChallengeDate))}
        celebrationsEnabled={gameplaySettings.celebrationsEnabled}
        personalBestLabels={personalBestLabels}
        onNewDeal={() => selectAndStartGame(engine.activeGame)}
        onOpenLobby={() => setLobbyOpen(true)}
      />

      <LobbyModal
        open={lobbyOpen}
        activeGameId={engine.activeGame.id}
        stats={engine.stats}
        onSelectGame={selectAndStartGame}
        onResetStats={engine.resetAllStats}
        favoriteGameIds={gamePreferences.favoriteGameIds}
        recentGameIds={gamePreferences.recentGameIds}
        onToggleFavorite={(gameId) => setGamePreferences(toggleFavoriteGame(gameId))}
        onClose={() => setLobbyOpen(false)}
      />
    </div>
  );
}

export default App;