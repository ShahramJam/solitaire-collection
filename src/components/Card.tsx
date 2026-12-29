import React from 'react';
import { isRed, rankLabel, type Card as CardType, type Suit } from '../types';

interface CardProps {
  card: CardType;
  selected?: boolean;
  draggable?: boolean;
  onDragStart?: (e: React.DragEvent) => void;
  onClick?: (e: React.MouseEvent) => void;
  onDoubleClick?: (e: React.MouseEvent) => void;
  style?: React.CSSProperties;
}

const SuitIcon: React.FC<{ suit: Suit; className?: string; inverted?: boolean }> = ({
  suit,
  className = 'w-4 h-4',
  inverted = false,
}) => {
  const transformClass = inverted ? 'rotate-180' : '';
  switch (suit) {
    case 'spades':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={`${className} ${transformClass}`}>
          <path d="M12 2C9 6.5 4 10.2 4 14.3 4 16.9 6.1 19 8.7 19c1.4 0 2.6-.6 3.3-1.6V20H9v2h6v-2h-3v-2.6c.7 1 1.9 1.6 3.3 1.6 2.6 0 4.7-2.1 4.7-4.7C20 10.2 15 6.5 12 2z" />
        </svg>
      );
    case 'hearts':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={`${className} ${transformClass}`}>
          <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
        </svg>
      );
    case 'diamonds':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={`${className} ${transformClass}`}>
          <path d="M12 2L4.5 12 12 22l7.5-10L12 2z" />
        </svg>
      );
    case 'clubs':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={`${className} ${transformClass}`}>
          <path d="M12 3a4.2 4.2 0 0 0-4.2 4.2c0 1.2.5 2.3 1.3 3.1A4.2 4.2 0 0 0 4 14.3 4.2 4.2 0 0 0 8.2 18.5c1.3 0 2.5-.6 3.3-1.5V20H9v2h6v-2h-2.5v-3c.8.9 2 1.5 3.3 1.5a4.2 4.2 0 0 0 4.2-4.2 4.2 4.2 0 0 0-5.1-4c.8-.8 1.3-1.9 1.3-3.1A4.2 4.2 0 0 0 12 3z" />
        </svg>
      );
  }
};

// Authentic playing card pip coordinates: [x%, y%, inverted?]
type PipPos = [number, number, boolean?];

const PIP_LAYOUTS: Record<number, PipPos[]> = {
  1: [[50, 50, false]],
  2: [
    [50, 20, false],
    [50, 80, true],
  ],
  3: [
    [50, 20, false],
    [50, 50, false],
    [50, 80, true],
  ],
  4: [
    [32, 20, false],
    [68, 20, false],
    [32, 80, true],
    [68, 80, true],
  ],
  5: [
    [32, 20, false],
    [68, 20, false],
    [50, 50, false],
    [32, 80, true],
    [68, 80, true],
  ],
  6: [
    [32, 20, false],
    [68, 20, false],
    [32, 50, false],
    [68, 50, false],
    [32, 80, true],
    [68, 80, true],
  ],
  7: [
    [32, 20, false],
    [68, 20, false],
    [50, 35, false],
    [32, 50, false],
    [68, 50, false],
    [32, 80, true],
    [68, 80, true],
  ],
  8: [
    [32, 20, false],
    [68, 20, false],
    [50, 35, false],
    [32, 50, false],
    [68, 50, false],
    [50, 65, true],
    [32, 80, true],
    [68, 80, true],
  ],
  9: [
    [32, 18, false],
    [68, 18, false],
    [32, 39, false],
    [68, 39, false],
    [50, 50, false],
    [32, 61, true],
    [68, 61, true],
    [32, 82, true],
    [68, 82, true],
  ],
  10: [
    [32, 18, false],
    [68, 18, false],
    [50, 28, false],
    [32, 39, false],
    [68, 39, false],
    [32, 61, true],
    [68, 61, true],
    [50, 72, true],
    [32, 82, true],
    [68, 82, true],
  ],
};

const PipField: React.FC<{ rank: number; suit: Suit }> = ({ rank, suit }) => {
  const pips = PIP_LAYOUTS[rank] || [[50, 50, false]];
  const isAce = rank === 1;
  const pipSizeClass = isAce
    ? 'w-[clamp(1.7rem,3.2vw,3rem)] h-[clamp(1.7rem,3.2vw,3rem)]'
    : 'w-[clamp(0.72rem,1.35vw,1.25rem)] h-[clamp(0.72rem,1.35vw,1.25rem)]';

  return (
    <div className="absolute inset-x-[15%] inset-y-[9%] pointer-events-none">
      {pips.map(([x, y, inv], idx) => (
        <div
          key={idx}
          style={{ left: `${x}%`, top: `${y}%` }}
          className="absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
        >
          <SuitIcon suit={suit} inverted={Boolean(inv)} className={pipSizeClass} />
        </div>
      ))}
    </div>
  );
};

// Detailed double-headed illustrated royal portrait SVG (King, Queen, Jack/Soldier)
const RoyalPortraitHalf: React.FC<{ rank: number; suit: Suit; inverted?: boolean }> = ({
  rank,
  suit,
  inverted = false,
}) => {
  const isRedSuit = isRed(suit);
  const tunicPrimary = isRedSuit ? '#b91c1c' : '#1e3a8a';
  const tunicSecondary = isRedSuit ? '#f59e0b' : '#d97706';
  const robeAccent = isRedSuit ? '#7f1d1d' : '#0f172a';

  return (
    <svg
      viewBox="0 0 120 96"
      className={`w-full h-1/2 block ${inverted ? 'rotate-180' : ''}`}
      preserveAspectRatio="xMidYMid slice"
    >
      {/* Parchment & filigree backdrop */}
      <rect width="120" height="96" fill="#fbf6ea" />
      <path
        d="M8 10 Q 60 2 112 10"
        fill="none"
        stroke="#d97706"
        strokeWidth="1"
        strokeDasharray="2 2"
        opacity="0.55"
      />

      {/* === KING (Rank 13): Bearded Monarch with Crown, Ermine Collar & Raised Sword === */}
      {rank === 13 && (
        <g>
          {/* Royal Robe & Shoulders */}
          <path d="M16 96 C20 66, 36 58, 60 58 C84 58, 100 66, 104 96 Z" fill={tunicPrimary} />
          <path d="M34 96 L48 60 L60 74 L72 60 L86 96 Z" fill={tunicSecondary} />
          {/* Ermine Mantle Collar */}
          <path
            d="M32 62 Q60 72 88 62 L84 55 Q60 63 36 55 Z"
            fill="#ffffff"
            stroke="#334155"
            strokeWidth="1"
          />
          <circle cx="44" cy="61" r="1.4" fill="#1e293b" />
          <circle cx="60" cy="63" r="1.4" fill="#1e293b" />
          <circle cx="76" cy="61" r="1.4" fill="#1e293b" />

          {/* Flowing Hair & Beard */}
          <path d="M40 30 C35 42, 36 54, 44 58 L76 58 C84 54, 85 42, 80 30 Z" fill="#cbd5e1" />
          {/* Face */}
          <path d="M45 31 C45 45, 51 53, 60 53 C69 53, 75 45, 75 31 Z" fill="#fde68a" />
          {/* Eyes & Brow */}
          <path d="M50 35 Q54 33 57 35" stroke="#1e293b" strokeWidth="1.4" fill="none" />
          <path d="M63 35 Q66 33 70 35" stroke="#1e293b" strokeWidth="1.4" fill="none" />
          <circle cx="53.5" cy="37" r="1.4" fill="#0f172a" />
          <circle cx="66.5" cy="37" r="1.4" fill="#0f172a" />
          {/* Nose */}
          <path d="M60 36 L58.5 42 L61.5 42" fill="none" stroke="#b45309" strokeWidth="1.2" />
          {/* Mustache & Royal Beard */}
          <path d="M51 45 Q60 42 69 45 Q65 48 60 46 Q55 48 51 45 Z" fill="#94a3b8" />
          <path d="M46 44 C48 56, 55 60, 60 60 C65 60, 72 56, 74 44 Q60 52 46 44 Z" fill="#e2e8f0" stroke="#64748b" strokeWidth="0.8" />

          {/* Jeweled Gold Crown */}
          <path
            d="M42 30 L40 16 L50 23 L60 12 L70 23 L80 16 L78 30 Z"
            fill="#f59e0b"
            stroke="#78350f"
            strokeWidth="1.2"
          />
          <rect x="42" y="27" width="36" height="4" fill="#d97706" stroke="#78350f" strokeWidth="0.9" />
          <circle cx="60" cy="29" r="1.5" fill="#dc2626" />
          <circle cx="49" cy="29" r="1.2" fill="#2563eb" />
          <circle cx="71" cy="29" r="1.2" fill="#2563eb" />

          {/* Raised Royal Sword on Right */}
          <path d="M96 58 L104 16 L108 12 L110 17 L102 59 Z" fill="#e2e8f0" stroke="#475569" strokeWidth="1" />
          <rect x="91" y="57" width="16" height="3.5" rx="1.5" fill="#f59e0b" stroke="#78350f" strokeWidth="0.9" />
          <circle cx="98" cy="65" r="3" fill="#d97706" />
        </g>
      )}

      {/* === QUEEN (Rank 12): Regal Queen with Tiara, Necklace & Holding a Rose === */}
      {rank === 12 && (
        <g>
          {/* Royal Gown */}
          <path d="M20 96 C24 66, 38 58, 60 58 C82 58, 96 66, 100 96 Z" fill={tunicPrimary} />
          <path d="M40 96 L52 60 L60 72 L68 60 L80 96 Z" fill="#fef3c7" />
          {/* Pearl Necklace & Pendant */}
          <path d="M44 59 Q60 68 76 59" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeDasharray="1 2.5" />
          <circle cx="60" cy="66" r="2.5" fill={tunicSecondary} stroke="#78350f" strokeWidth="0.8" />

          {/* Flowing Auburn/Gold Hair */}
          <path d="M41 28 C33 40, 34 56, 43 62 L77 62 C86 56, 87 40, 79 28 Z" fill="#92400e" />
          {/* Face */}
          <path d="M46 30 C46 44, 52 52, 60 52 C68 52, 74 44, 74 30 Z" fill="#ffedd5" />
          {/* Graceful Eyes & Lips */}
          <path d="M50 35 Q53.5 33 57 35" stroke="#451a03" strokeWidth="1.2" fill="none" />
          <path d="M63 35 Q66.5 33 70 35" stroke="#451a03" strokeWidth="1.2" fill="none" />
          <circle cx="53.5" cy="37" r="1.3" fill="#1e293b" />
          <circle cx="66.5" cy="37" r="1.3" fill="#1e293b" />
          <path d="M56 45 Q60 47.5 64 45 Q60 44 56 45 Z" fill="#e11d48" />

          {/* Royal Queen Tiara & Veil */}
          <path
            d="M44 29 L46 18 L53 24 L60 14 L67 24 L74 18 L76 29 Z"
            fill="#fbbf24"
            stroke="#92400e"
            strokeWidth="1.1"
          />
          <circle cx="60" cy="24" r="1.8" fill="#e11d48" />

          {/* Rose Held on Left */}
          <path d="M26 92 Q28 70 24 52" fill="none" stroke="#15803d" strokeWidth="2" />
          <ellipse cx="21" cy="70" rx="4" ry="2" transform="rotate(-25 21 70)" fill="#16a34a" />
          <circle cx="24" cy="48" r="5.5" fill="#e11d48" stroke="#881337" strokeWidth="1" />
          <path d="M21 48 Q24 44 27 48 Q24 51 21 48 Z" fill="#fda4af" />
        </g>
      )}

      {/* === JACK / SOLDIER (Rank 11): Young Knight/Soldier with Feathered Cap & Halberd === */}
      {rank === 11 && (
        <g>
          {/* Soldier Tunic & Shoulder Armor */}
          <path d="M20 96 C23 66, 38 58, 60 58 C82 58, 97 66, 100 96 Z" fill={tunicPrimary} />
          <path d="M36 96 L46 60 L74 60 L84 96 Z" fill={robeAccent} />
          {/* Cross Belt & Gold Buckle */}
          <path d="M40 60 L76 96" stroke="#f59e0b" strokeWidth="4.5" />
          <rect x="54" y="73" width="10" height="8" rx="1" fill="#fbbf24" stroke="#78350f" strokeWidth="1" />

          {/* Pageboy Hair */}
          <path d="M41 28 C37 38, 37 50, 44 54 L76 54 C83 50, 83 38, 79 28 Z" fill="#78350f" />
          {/* Youthful Soldier Face */}
          <path d="M46 30 C46 44, 52 52, 60 52 C68 52, 74 44, 74 30 Z" fill="#fde68a" />
          <circle cx="53.5" cy="36.5" r="1.4" fill="#0f172a" />
          <circle cx="66.5" cy="36.5" r="1.4" fill="#0f172a" />
          <path d="M56 44.5 Q60 47 64 44.5" fill="none" stroke="#92400e" strokeWidth="1.3" />

          {/* Soldier Beret Cap & Plume Feather */}
          <path d="M40 29 Q60 22 80 29 L76 21 Q60 15 44 21 Z" fill={tunicPrimary} stroke="#0f172a" strokeWidth="1" />
          <rect x="42" y="27" width="36" height="3.5" fill="#fbbf24" />
          <path d="M75 23 C86 14, 92 16, 88 26 C84 22, 79 23, 75 23 Z" fill="#f59e0b" />

          {/* Halberd / Spear Pole on Right */}
          <line x1="98" y1="96" x2="98" y2="14" stroke="#78350f" strokeWidth="2.5" />
          <path
            d="M98 14 L104 26 L98 32 L92 26 Z"
            fill="#cbd5e1"
            stroke="#334155"
            strokeWidth="1"
          />
          <path d="M98 22 Q109 20 107 32 Q102 28 98 28 Z" fill="#94a3b8" stroke="#334155" strokeWidth="0.9" />
        </g>
      )}

      {/* Center Dividing Golden Sash */}
      <line x1="0" y1="95.5" x2="120" y2="95.5" stroke="#d97706" strokeWidth="1.5" />
    </svg>
  );
};

const CourtCardArt: React.FC<{ rank: number; suit: Suit }> = ({ rank, suit }) => {
  return (
    <div className="absolute inset-x-[18%] inset-y-[10%] border-[1.5px] border-amber-600/70 rounded overflow-hidden shadow-inner pointer-events-none flex flex-col">
      <RoyalPortraitHalf rank={rank} suit={suit} inverted={false} />
      <RoyalPortraitHalf rank={rank} suit={suit} inverted={true} />
    </div>
  );
};

export const PlayingCard: React.FC<CardProps> = React.memo(
  ({ card, selected, draggable, onDragStart, onClick, onDoubleClick, style }) => {
    const red = isRed(card.suit);
    const colorClass = red ? 'text-rose-700' : 'text-slate-900';

    if (!card.faceUp) {
      return (
        <div
          onClick={onClick}
          style={style}
          className="w-full aspect-[2.5/3.5] rounded-lg card-back-pattern p-1.5 cursor-pointer transition-transform duration-150"
        >
          <div className="w-full h-full rounded border border-amber-400/60 flex items-center justify-center relative overflow-hidden">
            <svg viewBox="0 0 100 140" className="w-full h-full opacity-35">
              <defs>
                <pattern id="goldLattice" width="14" height="14" patternUnits="userSpaceOnUse">
                  <path d="M7 0L14 7L7 14L0 7Z" fill="none" stroke="#f59e0b" strokeWidth="0.9" />
                </pattern>
              </defs>
              <rect width="100" height="140" fill="url(#goldLattice)" />
              <circle cx="50" cy="70" r="22" fill="none" stroke="#fbbf24" strokeWidth="1.5" />
              <circle cx="50" cy="70" r="14" fill="none" stroke="#fbbf24" strokeWidth="1" />
            </svg>
          </div>
        </div>
      );
    }

    return (
      <div
        draggable={draggable}
        onDragStart={onDragStart}
        onClick={onClick}
        onDoubleClick={onDoubleClick}
        style={style}
        className={`w-full aspect-[2.5/3.5] rounded-lg ivory-card relative flex flex-col justify-between p-1.5 select-none transition-transform duration-150 ${colorClass} ${
          draggable ? 'cursor-grab active:cursor-grabbing hover:-translate-y-0.5' : 'cursor-pointer'
        } ${selected ? 'ring-3 ring-amber-400 -translate-y-1.5 shadow-xl' : ''}`}
      >
        {/* Top-Left Corner Index */}
        <div className="flex flex-col items-center leading-none w-fit z-10">
          <span className="font-bold text-[clamp(0.7rem,1.15vw,1.05rem)] tracking-tighter">
            {rankLabel(card.rank)}
          </span>
          <SuitIcon
            suit={card.suit}
            className="w-[clamp(0.6rem,0.95vw,0.85rem)] h-[clamp(0.6rem,0.95vw,0.85rem)] mt-0.5"
          />
        </div>

        {/* Authentic Center Pips (Ace through 10) or Double-Headed Illustrated Portraits (J, Q, K) */}
        {card.rank >= 11 ? (
          <CourtCardArt rank={card.rank} suit={card.suit} />
        ) : (
          <PipField rank={card.rank} suit={card.suit} />
        )}

        {/* Bottom-Right Inverted Index */}
        <div className="flex flex-col items-center leading-none w-fit self-end rotate-180 z-10">
          <span className="font-bold text-[clamp(0.7rem,1.15vw,1.05rem)] tracking-tighter">
            {rankLabel(card.rank)}
          </span>
          <SuitIcon
            suit={card.suit}
            className="w-[clamp(0.6rem,0.95vw,0.85rem)] h-[clamp(0.6rem,0.95vw,0.85rem)] mt-0.5"
          />
        </div>
      </div>
    );
  }
);
