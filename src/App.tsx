import { useEffect, useState } from 'react';
import { soundEngine } from './audio';
import { ColumnBoard } from './components/board/ColumnBoard';
import { BowlingBoard } from './components/bowling/BowlingBoard';
import { PlayingCard } from './components/card/Card';
import { LobbyModal } from './components/modals/LobbyModal';
import { OutOfMovesModal } from './components/modals/OutOfMovesModal';
import { RulesModal } from './components/modals/RulesModal';
import { VictoryModal } from './components/modals/VictoryModal';
import { ThemeModal } from './components/ThemeModal';
import { TopBar } from './components/TopBar';
import type { BowlingCustomState } from './games/bowlingSolitaire';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { usePointerDrag } from './hooks/usePointerDrag';
import { useSolitaireEngine } from './hooks/useSolitaireEngine';
import { clearAllStats } from './stats';
import { FELT_THEMES, type CardBackId, type FeltThemeId } from './themes';
import type { GameDefinition } from './types';
import { findNextHintMove } from './utils/boardChecks';

export function App() {
  const [lobbyOpen, setLobbyOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [themesOpen, setThemesOpen] = useState(false);
  const [musicOn, setMusicOn] = useState(false);
  const [sfxOn, setSfxOn] = useState(true);
  const [hintTargetPileId, setHintTargetPileId] = useState<string | null>(null);

  const [feltThemeId, setFeltThemeId] = useState<FeltThemeId>(
    () => (localStorage.getItem('solitaire-felt') as FeltThemeId) || 'emerald'
  );
  const [cardBackId, setCardBackId] = useState<CardBackId>(
    () => (localStorage.getItem('solitaire-back') as CardBackId) || 'royal-navy'
  );

  const activeFelt = FELT_THEMES.find((f) => f.id === feltThemeId) || FELT_THEMES.at(0)!;
  const anyModalOpen = rulesOpen || lobbyOpen || themesOpen;
  const engine = useSolitaireEngine(anyModalOpen);
  const drag = usePointerDrag(
    engine.activeGame,
    engine.gameState,
    engine.handleCardClickAction,
    engine.applyNewState
  );

  useEffect(() => {
    if (!hintTargetPileId) return;
    const t = window.setTimeout(() => setHintTargetPileId(null), 1500);
    return () => window.clearTimeout(t);
  }, [hintTargetPileId]);

  const handleHint = () => {
    const hint = findNextHintMove(engine.activeGame, engine.gameState);
    if (!hint) return;
    const sourcePile = engine.gameState.piles.find((p) => p.id === hint.sourcePileId);
    if (!sourcePile) return;

    if (sourcePile.type === 'stock') {
      setHintTargetPileId(hint.sourcePileId);
      soundEngine.playCardSlide();
      return;
    }

    engine.handleCardClickAction(sourcePile, hint.cardIndex, false);
    setHintTargetPileId(hint.targetPileId);
  };

  useKeyboardShortcuts({
    anyModalOpen,
    canUndo: engine.history.length > 0,
    canAutoComplete: engine.canAutoComplete && !engine.autoCompleting,
    canHint: engine.activeGame.layoutMode !== 'pyramid' && !engine.isOutOfMoves && !engine.gameState.won,
    onUndo: () => {
      engine.handleUndo();
      drag.resetDrag();
      setHintTargetPileId(null);
    },
    onAutoComplete: () => engine.setAutoCompleting(true),
    onHint: handleHint,
    onCloseModals: () => {
      setLobbyOpen(false);
      setRulesOpen(false);
      setThemesOpen(false);
    },
  });

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  const selectAndStartGame = (game: GameDefinition) => {
    engine.handleNewGame(game);
    drag.resetDrag();
    setHintTargetPileId(null);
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

  return (
    <div
      style={{ background: activeFelt.backgroundCss }}
      className="min-h-screen w-full felt-table text-amber-50 flex flex-col overflow-x-hidden touch-none transition-colors duration-300"
    >
      <TopBar
        activeGame={engine.activeGame}
        gameState={engine.gameState}
        bowlingCustom={bowlingCustom}
        rowPilesCount={rowPilesCount}
        elapsedTimeText={formatTime(engine.elapsedSeconds)}
        isOutOfMoves={engine.isOutOfMoves}
        canUndo={engine.history.length > 0}
        canHint={engine.activeGame.layoutMode !== 'pyramid'}
        canAutoComplete={engine.canAutoComplete}
        autoCompleting={engine.autoCompleting}
        musicOn={musicOn}
        sfxOn={sfxOn}
        onOpenLobby={() => setLobbyOpen(true)}
        onOpenRules={() => setRulesOpen(true)}
        onOpenThemes={() => setThemesOpen(true)}
        onHint={handleHint}
        onAutoComplete={() => engine.setAutoCompleting(true)}
        onUndo={() => {
          engine.handleUndo();
          drag.resetDrag();
          setHintTargetPileId(null);
        }}
        onNewDeal={() => selectAndStartGame(engine.activeGame)}
        onToggleMusic={() => setMusicOn(soundEngine.toggleMusic())}
        onToggleSfx={() => setSfxOn(soundEngine.toggleSfx())}
      />

      <main
        onDoubleClick={() => engine.canAutoComplete && engine.setAutoCompleting(true)}
        className="flex-1 w-full max-w-[1750px] mx-auto px-3 sm:px-5 py-4 flex flex-col gap-5"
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
                : hintTargetPileId
                ? {
                    pileId: engine.selected?.pileId || hintTargetPileId,
                    cardIndex: engine.selected?.cardIndex ?? 0,
                    hasMoved: true,
                  }
                : null
            }
            hoverPileId={drag.hoverPileId || hintTargetPileId}
            pileRefs={drag.pileRefs}
            onCardPointerDown={drag.handleCardPointerDown}
            onEmptySlotClick={engine.handleEmptySlotClick}
          />
        )}
      </main>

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
        onNewDeal={() => selectAndStartGame(engine.activeGame)}
        onOpenLobby={() => setLobbyOpen(true)}
      />

      <LobbyModal
        open={lobbyOpen}
        activeGameId={engine.activeGame.id}
        stats={engine.stats}
        onSelectGame={selectAndStartGame}
        onResetStats={() => engine.setStats(clearAllStats())}
        onClose={() => setLobbyOpen(false)}
      />
    </div>
  );
}

export default App;
