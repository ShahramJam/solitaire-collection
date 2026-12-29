import React, { useEffect, useMemo, useState } from 'react';
import { soundEngine } from './audio';
import { PlayingCard } from './components/Card';
import { klondikeGame } from './games/klondike';
import { freecellGame } from './games/freecell';
import { spiderGame } from './games/spider';

import type { GameDefinition, GameState, Pile } from './types';

interface RosterEntry {
  id: string;
  title: string;
  decks: 1 | 2 | 3 | 4;
  description: string;
  game?: GameDefinition;
}

const ROSTER: RosterEntry[] = [
  // 1 Deck
  { id: 'klondike', title: 'Klondike', decks: 1, description: klondikeGame.description, game: klondikeGame },
  { id: 'freecell', title: 'FreeCell', decks: 1, description: freecellGame.description, game: freecellGame },

  { id: 'bowling', title: 'Bowling Solitaire', decks: 1, description: 'Deal 10 cards into a triangle of pins and knock them down with math rules.' },
  { id: 'accordion', title: 'Accordion', decks: 1, description: 'Lay cards in a row and stack onto matching ranks or suits to your left.' },
  // 2 Decks
  { id: 'spider', title: 'Spider Solitaire', decks: 2, description: spiderGame.description, game: spiderGame },

  { id: 'forty-thieves', title: 'Forty Thieves', decks: 2, description: 'Build 8 foundation piles by suit from Ace to King, moving 1 card at a time.' },
  { id: 'double-canfield', title: 'Canfield (Double)', decks: 2, description: 'Fast-paced variant with a 13-card reserve and random starting foundation rank.' },
  { id: 'gargantua', title: 'Gargantua', decks: 2, description: 'Double-deck Klondike with 9 tableau columns and 8 foundation piles.' },
  // 3 Decks
  { id: 'triple-klondike', title: 'Triple Klondike', decks: 3, description: 'Classic Klondike scaled up to 12 foundation piles and 13 columns.' },
  { id: 'triple-yukon', title: 'Triple Yukon', decks: 3, description: 'Deal all 156 cards onto the board and move any face-up group.' },
  { id: 'triple-freecell', title: 'Triple FreeCell', decks: 3, description: 'Massive FreeCell with 12 foundation piles and 10 free spaces.' },
  // 4 Decks
  { id: 'quad-klondike', title: 'Quadruple Klondike', decks: 4, description: 'Marathon Solitaire with 16 foundation piles and 16 columns.' },
  { id: 'big-spider', title: 'Big Spider', decks: 4, description: 'Four-deck Spider requiring 16 full King-to-Ace suit sequences.' },
  { id: 'four-deck-forty-thieves', title: 'Four-Deck Forty Thieves', decks: 4, description: 'Massive Forty Thieves with 16 foundations and 16 columns.' },
];

export function App() {
  const [activeGame, setActiveGame] = useState<GameDefinition>(klondikeGame);
  const [gameState, setGameState] = useState<GameState>(() => klondikeGame.setup());
  const [history, setHistory] = useState<GameState[]>([]);
  const [selected, setSelected] = useState<{ pileId: string; cardIndex: number } | null>(null);
  const [dragOrigin, setDragOrigin] = useState<{ pileId: string; cardIndex: number } | null>(null);
  const [dragOverPileId, setDragOverPileId] = useState<string | null>(null);
  const [lobbyOpen, setLobbyOpen] = useState(false);
  const [musicOn, setMusicOn] = useState(false);
  const [sfxOn, setSfxOn] = useState(true);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    if (gameState.won) return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [gameState.won, activeGame]);

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  const applyNewState = (nextPiles: Pile[]) => {
    const nextWon = activeGame.checkWin({ ...gameState, piles: nextPiles });
    setHistory((prev) => [...prev, gameState]);
    setGameState({
      ...gameState,
      piles: nextPiles,
      moves: gameState.moves + 1,
      won: nextWon,
    });
    setSelected(null);
    soundEngine.playCardSnap();
  };

  const handleNewGame = (game: GameDefinition = activeGame) => {
    setActiveGame(game);
    setGameState(game.setup());
    setHistory([]);
    setSelected(null);
    setDragOrigin(null);
    setDragOverPileId(null);
    setElapsedSeconds(0);
    setLobbyOpen(false);
    soundEngine.playCardSlide();
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const previous = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setGameState(previous);
    setSelected(null);
    soundEngine.playCardSlide();
  };

  const handleCardClick = (pile: Pile, cardIndex: number, isDouble = false) => {
    if (pile.type === 'stock') {
      const res = activeGame.onCardClick(gameState, pile.id, cardIndex, false);
      if (res.moved) applyNewState(res.piles);
      return;
    }

    if (isDouble) {
      const res = activeGame.onCardClick(gameState, pile.id, cardIndex, true);
      if (res.moved) {
        applyNewState(res.piles);
        return;
      }
    }

    if (selected) {
      if (selected.pileId === pile.id && selected.cardIndex === cardIndex) {
        setSelected(null);
        return;
      }
      const res = activeGame.onDrop(gameState, selected.pileId, selected.cardIndex, pile.id);
      if (res.moved) {
        applyNewState(res.piles);
        return;
      }
    }

    if (activeGame.canDrag(gameState, pile.id, cardIndex)) {
      setSelected({ pileId: pile.id, cardIndex });
      soundEngine.playCardSlide();
    } else {
      setSelected(null);
    }
  };

  const handleEmptySlotClick = (pile: Pile) => {
    if (selected) {
      const res = activeGame.onDrop(gameState, selected.pileId, selected.cardIndex, pile.id);
      if (res.moved) {
        applyNewState(res.piles);
        return;
      }
      setSelected(null);
    }

    if (activeGame.onEmptyPileClick) {
      const res = activeGame.onEmptyPileClick(gameState, pile.id);
      if (res.moved) applyNewState(res.piles);
    }
  };

  const handleDropOnPile = (e: React.DragEvent, targetPileId: string) => {
    e.preventDefault();
    setDragOverPileId(null);
    if (!dragOrigin) return;
    const res = activeGame.onDrop(
      gameState,
      dragOrigin.pileId,
      dragOrigin.cardIndex,
      targetPileId
    );
    setDragOrigin(null);
    if (res.moved) {
      applyNewState(res.piles);
    }
  };

  const handleDragEnd = () => {
    setDragOrigin(null);
    setDragOverPileId(null);
  };

  const topPiles = useMemo(
    () =>
      gameState.piles.filter((p) =>
        ['stock', 'waste', 'freecell', 'reserve', 'foundation'].includes(p.type)
      ),
    [gameState.piles]
  );

  const tableauPiles = useMemo(
    () => gameState.piles.filter((p) => p.type === 'tableau'),
    [gameState.piles]
  );

  const colCount = Math.max(activeGame.maxColumns, tableauPiles.length, 7);
  const cardWidthStyle: React.CSSProperties = {
    width: `clamp(48px, calc((94vw - ${(colCount - 1) * 10}px) / ${colCount}), 126px)`,
  };

  return (
    <div className="min-h-screen w-full felt-table text-amber-50 flex flex-col overflow-x-hidden">
      {/* Top Luxury Command Bar */}
      <header className="w-full bg-emerald-950/85 border-b border-amber-500/30 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shadow-lg z-20">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setLobbyOpen(true)}
            className="px-3.5 py-1.5 rounded-md bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 font-semibold text-sm flex items-center gap-2 transition cursor-pointer"
          >
            <span>♠</span>
            <span>Games ({ROSTER.length})</span>
          </button>
          <div>
            <h1 className="text-base sm:text-lg font-bold text-amber-300 tracking-wide leading-tight">
              {activeGame.title}
            </h1>
            <p className="text-[11px] text-emerald-200/80 hidden sm:block">
              {activeGame.decks} {activeGame.decks === 1 ? 'Deck' : 'Decks'} • Royal Table Edition
            </p>
          </div>
        </div>

        {/* Center Stats */}
        <div className="flex items-center gap-4 text-xs sm:text-sm bg-black/25 px-3.5 py-1.5 rounded-full border border-amber-500/20">
          <div>
            <span className="text-emerald-300/80 mr-1">Moves:</span>
            <span className="font-bold text-amber-200">{gameState.moves}</span>
          </div>
          <div className="h-3.5 w-px bg-amber-500/30" />
          <div>
            <span className="text-emerald-300/80 mr-1">Time:</span>
            <span className="font-bold text-amber-200 font-mono">{formatTime(elapsedSeconds)}</span>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleUndo}
            disabled={history.length === 0}
            className="px-3 py-1.5 rounded bg-emerald-900/90 hover:bg-emerald-800 disabled:opacity-40 border border-amber-500/30 text-xs sm:text-sm font-medium transition cursor-pointer disabled:cursor-not-allowed"
          >
            ↩ Undo
          </button>
          <button
            onClick={() => handleNewGame(activeGame)}
            className="px-3 py-1.5 rounded bg-amber-600 hover:bg-amber-500 text-white font-semibold text-xs sm:text-sm shadow transition cursor-pointer"
          >
            New Deal
          </button>
          <button
            onClick={() => setMusicOn(soundEngine.toggleMusic())}
            title="Toggle Soft Classical Piano"
            className={`px-2.5 py-1.5 rounded border text-xs sm:text-sm transition cursor-pointer ${
              musicOn
                ? 'bg-amber-500/30 border-amber-400 text-amber-200'
                : 'bg-emerald-900/70 border-amber-500/20 text-emerald-200/70'
            }`}
          >
            {musicOn ? '🎵 Music On' : '🎵 Music'}
          </button>
          <button
            onClick={() => setSfxOn(soundEngine.toggleSfx())}
            title="Toggle Card Sound Effects"
            className={`px-2.5 py-1.5 rounded border text-xs sm:text-sm transition cursor-pointer ${
              sfxOn
                ? 'bg-emerald-800/80 border-amber-400/40 text-amber-100'
                : 'bg-emerald-950/60 border-amber-500/20 text-emerald-400/50'
            }`}
          >
            {sfxOn ? '🔊' : '🔇'}
          </button>
        </div>
      </header>

      {/* Main Card Table Area */}
      <main className="flex-1 w-full max-w-[1600px] mx-auto px-3 sm:px-6 py-5 flex flex-col gap-6">
        {/* Top Zone: Stock, Waste, Foundations */}
        <section className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            {topPiles
              .filter((p) => ['stock', 'waste', 'freecell', 'reserve'].includes(p.type))
              .map((pile) => {
                const topIdx = pile.cards.length - 1;
                const topCard = pile.cards[topIdx];
                const isValidDrop =
                  dragOverPileId === pile.id &&
                  dragOrigin &&
                  activeGame.canDrop(gameState, dragOrigin.pileId, dragOrigin.cardIndex, pile.id);
                return (
                  <div
                    key={pile.id}
                    style={cardWidthStyle}
                    onDragOver={(e) => {
                      e.preventDefault();
                      if (dragOrigin && dragOverPileId !== pile.id) {
                        setDragOverPileId(pile.id);
                      }
                    }}
                    onDrop={(e) => handleDropOnPile(e, pile.id)}
                    onClick={() => !topCard && handleEmptySlotClick(pile)}
                    className={`aspect-[2.5/3.5] rounded-lg border-2 border-dashed border-amber-400/30 bg-black/20 flex items-center justify-center relative transition-all ${
                      isValidDrop ? 'ring-2 ring-amber-400 bg-amber-400/15' : ''
                    }`}
                  >
                    {topCard ? (
                      <div
                        onDragEnd={handleDragEnd}
                        className={`w-full transition-opacity duration-100 ${
                          dragOrigin?.pileId === pile.id && dragOrigin.cardIndex === topIdx
                            ? 'opacity-30'
                            : 'opacity-100'
                        }`}
                      >
                        <PlayingCard
                          card={topCard}
                          selected={selected?.pileId === pile.id && selected.cardIndex === topIdx}
                          draggable={activeGame.canDrag(gameState, pile.id, topIdx)}
                          onDragStart={() => setDragOrigin({ pileId: pile.id, cardIndex: topIdx })}
                          onClick={() => handleCardClick(pile, topIdx, false)}
                          onDoubleClick={() => handleCardClick(pile, topIdx, true)}
                        />
                      </div>
                    ) : (
                      <span className="text-[11px] uppercase tracking-wider text-amber-300/45 text-center px-1">
                        {pile.type === 'stock' ? '↻ Redeal' : pile.label || pile.type}
                      </span>
                    )}
                  </div>
                );
              })}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {topPiles
              .filter((p) => p.type === 'foundation')
              .map((pile) => {
                const topIdx = pile.cards.length - 1;
                const topCard = pile.cards[topIdx];
                const isValidDrop =
                  dragOverPileId === pile.id &&
                  dragOrigin &&
                  activeGame.canDrop(gameState, dragOrigin.pileId, dragOrigin.cardIndex, pile.id);
                return (
                  <div
                    key={pile.id}
                    style={cardWidthStyle}
                    onDragOver={(e) => {
                      e.preventDefault();
                      if (dragOrigin && dragOverPileId !== pile.id) {
                        setDragOverPileId(pile.id);
                      }
                    }}
                    onDrop={(e) => handleDropOnPile(e, pile.id)}
                    onClick={() => handleEmptySlotClick(pile)}
                    className={`aspect-[2.5/3.5] rounded-lg border-2 border-amber-400/35 bg-black/25 flex items-center justify-center relative transition-all ${
                      isValidDrop ? 'ring-2 ring-amber-400 bg-amber-400/15' : ''
                    }`}
                  >
                    {topCard ? (
                      <div
                        onDragEnd={handleDragEnd}
                        className={`w-full transition-opacity duration-100 ${
                          dragOrigin?.pileId === pile.id && dragOrigin.cardIndex === topIdx
                            ? 'opacity-30'
                            : 'opacity-100'
                        }`}
                      >
                        <PlayingCard
                          card={topCard}
                          selected={selected?.pileId === pile.id && selected.cardIndex === topIdx}
                          draggable={activeGame.canDrag(gameState, pile.id, topIdx)}
                          onDragStart={() => setDragOrigin({ pileId: pile.id, cardIndex: topIdx })}
                          onClick={() => handleCardClick(pile, topIdx, false)}
                        />
                      </div>
                    ) : (
                      <span className="text-lg font-bold text-amber-400/30">A</span>
                    )}
                  </div>
                );
              })}
          </div>
        </section>

        {/* Tableau Columns Zone */}
        <section className="flex items-start justify-center gap-2.5 flex-1">
          {tableauPiles.map((pile) => {
            const isValidDrop =
              dragOverPileId === pile.id &&
              dragOrigin &&
              activeGame.canDrop(gameState, dragOrigin.pileId, dragOrigin.cardIndex, pile.id);
            return (
              <div
                key={pile.id}
                style={cardWidthStyle}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragOrigin && dragOverPileId !== pile.id) {
                    setDragOverPileId(pile.id);
                  }
                }}
                onDrop={(e) => handleDropOnPile(e, pile.id)}
                onClick={() => pile.cards.length === 0 && handleEmptySlotClick(pile)}
                className={`min-h-[260px] rounded-lg relative flex flex-col transition-all ${
                  isValidDrop ? 'ring-2 ring-amber-400/80 bg-amber-400/10' : ''
                }`}
              >
                {pile.cards.length === 0 ? (
                  <div className="w-full aspect-[2.5/3.5] rounded-lg border border-dashed border-amber-400/20 flex items-center justify-center text-amber-300/20 text-sm font-bold">
                    K
                  </div>
                ) : (
                  pile.cards.map((card, idx) => {
                    const isSelected =
                      selected?.pileId === pile.id && idx >= selected.cardIndex;
                    const isBeingDragged =
                      dragOrigin?.pileId === pile.id && idx >= dragOrigin.cardIndex;
                    return (
                      <div
                        key={card.id}
                        onDragEnd={handleDragEnd}
                        className={`transition-opacity duration-100 ${
                          isBeingDragged ? 'opacity-30' : 'opacity-100'
                        }`}
                        style={{
                          marginTop: idx === 0 ? 0 : card.faceUp ? '-112%' : '-124%',
                          zIndex: idx + 1,
                        }}
                      >
                        <PlayingCard
                          card={card}
                          selected={isSelected}
                          draggable={activeGame.canDrag(gameState, pile.id, idx)}
                          onDragStart={() => setDragOrigin({ pileId: pile.id, cardIndex: idx })}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCardClick(pile, idx, false);
                          }}
                          onDoubleClick={(e) => {
                            e.stopPropagation();
                            handleCardClick(pile, idx, true);
                          }}
                        />
                      </div>
                    );
                  })
                )}
              </div>
            );
          })}
        </section>
      </main>

      {/* Victory Overlay */}
      {gameState.won && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center z-40 p-4">
          <div className="bg-emerald-950 border-2 border-amber-400 rounded-xl p-8 max-w-md w-full text-center shadow-2xl">
            <div className="text-4xl mb-2">👑</div>
            <h2 className="text-2xl font-bold text-amber-300 mb-2">Victory!</h2>
            <p className="text-emerald-100 mb-6">
              You completed <strong>{activeGame.title}</strong> in{' '}
              <span className="text-amber-300 font-bold">{gameState.moves}</span> moves ({formatTime(elapsedSeconds)}).
            </p>
            <div className="flex justify-center gap-3">
              <button
                onClick={() => handleNewGame(activeGame)}
                className="px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-emerald-950 font-bold cursor-pointer"
              >
                Play Again
              </button>
              <button
                onClick={() => setLobbyOpen(true)}
                className="px-5 py-2.5 rounded-lg bg-emerald-800 hover:bg-emerald-700 text-amber-100 font-semibold border border-amber-400/40 cursor-pointer"
              >
                Choose Another Game
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 14-Game Selector Lobby Modal */}
      {lobbyOpen && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-emerald-950 border-2 border-amber-500/50 rounded-xl max-w-4xl w-full max-h-[88vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-amber-500/30 flex items-center justify-between bg-black/25">
              <div>
                <h2 className="text-xl font-bold text-amber-300">Solitaire Collection Lobby</h2>
                <p className="text-xs text-emerald-200/80">Select a table by deck count (1 to 4 Decks)</p>
              </div>
              <button
                onClick={() => setLobbyOpen(false)}
                className="px-3 py-1 rounded bg-emerald-900 hover:bg-emerald-800 text-amber-200 text-sm cursor-pointer"
              >
                ✕ Close
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6">
              {([1, 2, 3, 4] as const).map((deckCount) => (
                <div key={deckCount}>
                  <h3 className="text-sm font-bold uppercase tracking-wider text-amber-400 border-b border-amber-500/20 pb-1.5 mb-3">
                    {deckCount} {deckCount === 1 ? 'Deck (52 Cards)' : `Decks (${deckCount * 52} Cards)`}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {ROSTER.filter((r) => r.decks === deckCount).map((entry) => {
                      const playable = Boolean(entry.game);
                      const isCurrent = activeGame.id === entry.id;
                      return (
                        <button
                          key={entry.id}
                          disabled={!playable}
                          onClick={() => entry.game && handleNewGame(entry.game)}
                          className={`text-left p-3.5 rounded-lg border transition flex flex-col justify-between ${
                            playable
                              ? isCurrent
                                ? 'bg-amber-500/20 border-amber-400 cursor-pointer'
                                : 'bg-emerald-900/50 hover:bg-emerald-800/70 border-amber-500/30 cursor-pointer'
                              : 'bg-black/25 border-white/10 opacity-60 cursor-not-allowed'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="font-bold text-amber-200">{entry.title}</span>
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                                playable
                                  ? 'bg-emerald-600/60 text-emerald-100 border border-emerald-400/40'
                                  : 'bg-white/10 text-gray-300'
                              }`}
                            >
                              {playable ? 'Playable' : 'Coming Soon'}
                            </span>
                          </div>
                          <p className="text-xs text-emerald-100/80 leading-relaxed">
                            {entry.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
