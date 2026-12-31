import React from 'react';
import type { Suit } from '../../types';

export const SuitIcon: React.FC<{ suit: Suit; className?: string }> = ({
  suit,
  className = 'w-4 h-4',
}) => {
  switch (suit) {
    case 'spades':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M12 2C9 6.5 4 10.2 4 14.3 4 16.9 6.1 19 8.7 19c1.4 0 2.6-.6 3.3-1.6V20H9v2h6v-2h-3v-2.6c.7 1 1.9 1.6 3.3 1.6 2.6 0 4.7-2.1 4.7-4.7C20 10.2 15 6.5 12 2z" />
        </svg>
      );
    case 'hearts':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
        </svg>
      );
    case 'diamonds':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M12 2L4.5 12 12 22l7.5-10L12 2z" />
        </svg>
      );
    case 'clubs':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M12 3a4.2 4.2 0 0 0-4.2 4.2c0 1.2.5 2.3 1.3 3.1A4.2 4.2 0 0 0 4 14.3 4.2 4.2 0 0 0 8.2 18.5c1.3 0 2.5-.6 3.3-1.5V20H9v2h6v-2h-2.5v-3c.8.9 2 1.5 3.3 1.5a4.2 4.2 0 0 0 4.2-4.2 4.2 4.2 0 0 0-5.1-4c.8-.8 1.3-1.9 1.3-3.1A4.2 4.2 0 0 0 12 3z" />
        </svg>
      );
  }
};
