import type { GameRulesGuide } from '../types';

export const RULES_BY_GAME_ID: Record<string, GameRulesGuide> = {
  klondike: {
    objective: 'Build all 4 foundation piles up by suit from Ace to King.',
    setup: '1 Deck (52 cards). Deal 28 cards across 7 tableau columns (1 to 7 cards, top card face-up). Remaining 24 cards form the Stock.',
    gameplay: [
      'Stack cards on the tableau in descending order with alternating colors (e.g., black 7 on red 8).',
      'Move any single face-up card or a whole sequence of face-up cards together.',
      'Double-click any exposed card to send it automatically to a valid foundation pile.',
    ],
    emptySpaces: 'Only a King (or a stack led by a King) may be placed into an empty tableau column.',
    stockAndRedeals: 'Click the Stock to deal 1 card to the Waste pile. Unlimited redeals are allowed.',
  },
  freecell: {
    objective: 'Move all 52 cards to the 4 foundation piles, building up by suit from Ace to King.',
    setup: '1 Deck (52 cards). All 52 cards are dealt face-up across 8 tableau columns (4 columns of 7 cards, 4 columns of 6 cards). Four empty Free Cells sit at the top-left.',
    gameplay: [
      'Stack cards on the tableau in descending order with alternating colors.',
      'Use the 4 Free Cells to temporarily hold one card each while maneuvering stacks.',
      'You can drag multi-card sequences at once if enough empty Free Cells and open columns exist to move them one by one.',
    ],
    emptySpaces: 'Any single card (or valid movable sequence) can be placed into an empty tableau column.',
    stockAndRedeals: 'No Stock or Waste pile—every card is visible from the very first move.',
  },
  spider: {
    objective: 'Assemble 8 complete King-to-Ace sequences in the same suit to clear the entire board.',
    setup: '2 Decks (104 cards). Deal 54 cards across 10 columns (4 columns of 6 cards, 6 columns of 5 cards, top card face-up). Remaining 50 cards form the Stock.',
    gameplay: [
      'Place any card onto a card one rank higher regardless of suit (e.g., 7♥ on 8♠).',
      'You may ONLY drag multiple cards together if they form a descending sequence in the SAME suit.',
      'Whenever you complete a full King-to-Ace run in the same suit, it automatically clears to a foundation slot.',
    ],
    emptySpaces: 'Any single card or valid same-suit run may fill an empty column.',
    stockAndRedeals: 'Click the Stock to deal 10 cards (1 to each column). Every column must contain at least 1 card before dealing. No redeals.',
  },
  'forty-thieves': {
    objective: 'Build all 8 foundation piles up by suit from Ace to King.',
    setup: '2 Decks (104 cards). Deal 40 cards face-up across 10 tableau columns (4 cards per column). Remaining 64 cards form the Stock.',
    gameplay: [
      'Stack cards on the tableau in descending order in the SAME suit (e.g., 8♣ on 9♣).',
      'Strict Single-Card Rule: You may only move ONE uncovered top card at a time—never multi-card stacks.',
      'Use empty columns strategically as temporary parking spaces to shift small runs.',
    ],
    emptySpaces: 'Any single uncovered card can be placed into an empty tableau column.',
    stockAndRedeals: 'Click the Stock to deal 1 card to the Waste pile. Only the top Waste card is playable. No redeals.',
  },
  gargantua: {
    objective: 'Build all 8 foundation piles up by suit from Ace to King.',
    setup: '2 Decks (104 cards). Deal 45 cards across 9 tableau columns (1 to 9 cards, top card face-up). Remaining 59 cards form the Stock.',
    gameplay: [
      'Stack cards on the tableau in descending order with alternating colors.',
      'Move any single face-up card or full descending alternating-color sequence together.',
      'Double-click exposed cards to auto-move them to matching foundations.',
    ],
    emptySpaces: 'Only a King (or a stack led by a King) may be placed into an empty tableau column.',
    stockAndRedeals: 'Click the Stock to deal 1 card at a time to the Waste pile.',
  },
  'big-spider': {
    objective: 'Assemble 16 complete King-to-Ace sequences in the same suit across 4 decks.',
    setup: '4 Decks (208 cards). Deal 96 cards across 16 tableau columns (6 cards per column, top card face-up). Remaining 112 cards form the Stock.',
    gameplay: [
      'Place any card onto any card one rank higher regardless of suit.',
      'Only descending sequences of the SAME suit can be dragged together as a group.',
      'Completed King-to-Ace runs of the same suit clear automatically to the 16 top foundation slots.',
    ],
    emptySpaces: 'Any single card or valid same-suit sequence may fill an empty column.',
    stockAndRedeals: 'Click the Stock to deal 16 cards (1 per column). All 16 columns must be non-empty before dealing. No redeals.',
  },
};
