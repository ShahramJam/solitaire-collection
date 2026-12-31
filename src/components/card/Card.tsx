import React from 'react';
import { CARD_BACK_THEMES, type CardBackId } from '../../themes';
import { isRed, rankLabel, type Card as CardType } from '../../types';
import { PIP_LAYOUTS } from './pipLayouts';
import { RoyalCourtPortrait } from './RoyalCourtPortrait';
import { SuitIcon } from './SuitIcon';

export interface CardProps {
  card: CardType;
  cardBackId?: CardBackId;
  selected?: boolean;
  draggable?: boolean;
  onDragStart?: (e: React.DragEvent) => void;
  onClick?: (e: React.MouseEvent) => void;
  onDoubleClick?: (e: React.MouseEvent) => void;
  style?: React.CSSProperties;
}

export const PlayingCard: React.FC<CardProps> = React.memo(
  ({
    card,
    cardBackId = 'royal-navy',
    selected,
    draggable,
    onDragStart,
    onClick,
    onDoubleClick,
    style,
  }) => {
    const red = isRed(card.suit);
    const colorClass = red ? 'text-rose-700' : 'text-slate-900';

    if (!card.faceUp) {
      const back = CARD_BACK_THEMES.find((b) => b.id === cardBackId) || CARD_BACK_THEMES.at(0)!;
      const patternId = `lattice-${back.id}-${card.id}`;
      return (
        <div
          onClick={onClick}
          style={{
            ...style,
            background: `linear-gradient(135deg, ${back.primary} 0%, ${back.secondary} 50%, ${back.primary} 100%)`,
            boxShadow: `0 2px 5px rgba(0, 0, 0, 0.4), inset 0 0 0 2px ${back.border}`,
          }}
          className="playing-card-face-down w-full aspect-[2.5/3.5] rounded-lg p-1.5 cursor-pointer transition-transform duration-150"
        >
          <div
            style={{ borderColor: `${back.accent}99` }}
            className="w-full h-full rounded border flex items-center justify-center relative overflow-hidden"
          >
            <svg viewBox="0 0 100 140" className="w-full h-full opacity-45">
              <defs>
                <pattern id={patternId} width="14" height="14" patternUnits="userSpaceOnUse">
                  <path d="M7 0L14 7L7 14L0 7Z" fill="none" stroke={back.accent} strokeWidth="0.9" />
                </pattern>
              </defs>
              <rect width="100" height="140" fill={`url(#${patternId})`} />
              <circle cx="50" cy="70" r="22" fill="none" stroke={back.accent} strokeWidth="1.5" />
              <circle cx="50" cy="70" r="14" fill="none" stroke={back.accent} strokeWidth="1" />
            </svg>
          </div>
        </div>
      );
    }

    const pips = PIP_LAYOUTS[card.rank];

    return (
      <div
        draggable={draggable}
        onDragStart={onDragStart}
        onClick={onClick}
        onDoubleClick={onDoubleClick}
        style={style}
        className={`playing-card-face-up w-full aspect-[2.5/3.5] rounded-lg ivory-card relative flex flex-col justify-between p-1.5 select-none transition-transform duration-150 ${colorClass} ${
          draggable ? 'cursor-grab active:cursor-grabbing hover:-translate-y-0.5' : 'cursor-pointer'
        } ${selected ? 'ring-2 ring-amber-400 -translate-y-1.5 shadow-xl' : ''}`}
      >
        <div className="flex flex-col items-center leading-none w-fit z-10">
          <span className="font-bold text-[clamp(0.75rem,1.25vw,1.1rem)] tracking-tighter">
            {rankLabel(card.rank)}
          </span>
          <SuitIcon suit={card.suit} className="w-[clamp(0.65rem,1vw,0.9rem)] h-[clamp(0.65rem,1vw,0.9rem)] mt-0.5" />
        </div>

        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          {card.rank >= 11 ? (
            <RoyalCourtPortrait rank={card.rank} suit={card.suit} />
          ) : (
            <div className="relative w-[68%] h-[78%]">
              {pips?.map((pip, idx) => (
                <div
                  key={`${card.id}-pip-${idx}`}
                  style={{
                    position: 'absolute',
                    left: `${pip.x}%`,
                    top: `${pip.y}%`,
                    transform: `translate(-50%, -50%) ${pip.invert ? 'rotate(180deg)' : ''}`,
                  }}
                >
                  <SuitIcon
                    suit={card.suit}
                    className={
                      card.rank === 1
                        ? 'w-[clamp(1.6rem,3vw,2.75rem)] h-[clamp(1.6rem,3vw,2.75rem)]'
                        : 'w-[clamp(0.75rem,1.35vw,1.25rem)] h-[clamp(0.75rem,1.35vw,1.25rem)]'
                    }
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col items-center leading-none w-fit self-end rotate-180 z-10">
          <span className="font-bold text-[clamp(0.75rem,1.25vw,1.1rem)] tracking-tighter">
            {rankLabel(card.rank)}
          </span>
          <SuitIcon suit={card.suit} className="w-[clamp(0.65rem,1vw,0.9rem)] h-[clamp(0.65rem,1vw,0.9rem)] mt-0.5" />
        </div>
      </div>
    );
  }
);
