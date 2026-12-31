import React from 'react';
import { isRed, type Suit } from '../../types';

export const RoyalCourtPortrait: React.FC<{ rank: number; suit: Suit }> = ({ rank, suit }) => {
  const red = isRed(suit);
  const robePrimary = red ? '#991b1b' : '#1e3a8a';
  const robeSecondary = red ? '#dc2626' : '#1d4ed8';
  const gold = '#d97706';
  const goldBright = '#fbbf24';
  const skin = '#fde68a';
  const hair = rank === 13 ? '#e2e8f0' : rank === 12 ? '#92400e' : '#78350f';

  const renderHalf = (inverted: boolean) => (
    <g transform={inverted ? 'translate(100, 140) rotate(180)' : undefined}>
      <rect x="14" y="10" width="72" height="58" fill="#fef3c7" opacity="0.45" />
      <path d="M14 24 Q50 14 86 24" fill="none" stroke={gold} strokeWidth="0.8" opacity="0.5" />
      <path d="M20 70 L26 46 Q50 40 74 46 L80 70 Z" fill={robePrimary} stroke="#1e293b" strokeWidth="1.2" />
      <path d="M32 45 L50 69 L68 45" fill="none" stroke={goldBright} strokeWidth="2.4" />
      <path d="M38 45 L50 63 L62 45" fill="none" stroke={robeSecondary} strokeWidth="3" />
      <circle cx="50" cy="54" r="2.2" fill={goldBright} />

      {rank >= 12 && (
        <path d="M31 44 Q50 51 69 44 L66 40 Q50 46 34 40 Z" fill="#fffbeb" stroke="#475569" strokeWidth="0.9" />
      )}

      <path d="M36 25 Q35 42 40 44 L60 44 Q65 42 64 25 Z" fill={hair} />
      <ellipse cx="50" cy="31" rx="9.5" ry="11" fill={skin} stroke="#78350f" strokeWidth="1" />
      <circle cx="46.5" cy="29.5" r="1.1" fill="#1e293b" />
      <circle cx="53.5" cy="29.5" r="1.1" fill="#1e293b" />
      <path d="M50 30 L49 33.5 L51 33.5" fill="none" stroke="#92400e" strokeWidth="0.9" />
      {rank === 13 ? (
        <path d="M41 34 Q50 32 59 34 Q60 43 50 45 Q40 43 41 34 Z" fill="#cbd5e1" stroke="#475569" strokeWidth="0.9" />
      ) : (
        <path d="M47 36.5 Q50 38.5 53 36.5" fill="none" stroke="#991b1b" strokeWidth="1.1" />
      )}

      {rank === 13 && (
        <g>
          <path d="M38 22 L39 12 L44.5 17 L50 10 L55.5 17 L61 12 L62 22 Z" fill={goldBright} stroke="#78350f" strokeWidth="1" />
          <circle cx="50" cy="18.5" r="1.4" fill="#dc2626" />
          <circle cx="43" cy="19" r="1.1" fill="#2563eb" />
          <circle cx="57" cy="19" r="1.1" fill="#2563eb" />
          <path d="M23 56 L23 19 L25.5 15 L28 19 L28 56 Z" fill="#e2e8f0" stroke="#475569" strokeWidth="0.9" />
          <rect x="19" y="55" width="13" height="2.6" rx="1" fill={goldBright} stroke="#78350f" strokeWidth="0.7" />
        </g>
      )}
      {rank === 12 && (
        <g>
          <path d="M39 22 L42 14 L50 11 L58 14 L61 22 Z" fill={goldBright} stroke="#78350f" strokeWidth="1" />
          <circle cx="50" cy="16" r="1.6" fill="#dc2626" />
          <line x1="75" y1="64" x2="75" y2="41" stroke="#15803d" strokeWidth="1.8" />
          <circle cx="75" cy="38" r="4.5" fill="#e11d48" stroke="#881337" strokeWidth="0.9" />
          <circle cx="75" cy="38" r="2" fill="#fda4af" />
        </g>
      )}
      {rank === 11 && (
        <g>
          <path d="M36 22 Q50 12 65 20 L61 24 Q50 20 38 24 Z" fill={robePrimary} stroke={goldBright} strokeWidth="1.2" />
          <path d="M60 17 Q69 11 72 17" fill="none" stroke="#fef08a" strokeWidth="1.8" />
          <line x1="23" y1="68" x2="23" y2="15" stroke="#78350f" strokeWidth="1.8" />
          <path d="M23 15 L29 22 L23 28 Z" fill="#cbd5e1" stroke="#475569" strokeWidth="0.8" />
        </g>
      )}
    </g>
  );

  return (
    <div className="w-[72%] h-[78%] border border-amber-500/75 rounded-sm bg-amber-50/60 overflow-hidden relative shadow-inner">
      <svg viewBox="0 0 100 140" className="w-full h-full">
        {renderHalf(false)}
        {renderHalf(true)}
        <line x1="10" y1="74" x2="90" y2="66" stroke={gold} strokeWidth="2.2" />
        <line x1="10" y1="71" x2="90" y2="63" stroke="#1e293b" strokeWidth="0.8" />
      </svg>
    </div>
  );
};
