export interface GameTutorial {
  intro: string;
  objective: string;
  setup: string;
  steps: { title: string; detail: string; tip: string }[];
  firstMove: string;
}

const make = (intro: string, objective: string, setup: string, steps: GameTutorial['steps'], firstMove: string): GameTutorial =>
  ({ intro, objective, setup, steps, firstMove });

const commonBuild = (kind: 'alternating' | 'same-suit' | 'freecell' | 'spider') => {
  if (kind === 'freecell') return [
    { title: 'Build descending columns', detail: 'Place cards in descending rank while alternating red and black suits.', tip: 'All cards are visible, so plan a few moves ahead.' },
    { title: 'Use temporary storage', detail: 'Each Free Cell holds one card. Empty tableau columns provide extra maneuvering room.', tip: 'Keep Free Cells open whenever possible.' },
    { title: 'Advance foundations', detail: 'Build each suit upward from Ace to King when the next rank is available.', tip: 'Do not move a card away if it is still needed to support another sequence.' },
  ];
  if (kind === 'spider') return [
    { title: 'Build descending stacks', detail: 'Place a card on one rank higher; suits may differ for single-card moves.', tip: 'Same-suit runs are more useful because they can move together.' },
    { title: 'Uncover hidden cards', detail: 'Rearrange exposed cards to reveal face-down cards and create open columns.', tip: 'Try to reveal cards before dealing another row.' },
    { title: 'Complete suited runs', detail: 'A same-suit sequence from King down to Ace is cleared from the board.', tip: 'Avoid breaking a long same-suit run without a clear benefit.' },
  ];
  if (kind === 'same-suit') return [
    { title: 'Build in the same suit', detail: 'Tableau cards descend in rank and must match the suit of the card beneath.', tip: 'Only uncovered top cards can move, one at a time.' },
    { title: 'Create temporary space', detail: 'An empty tableau column can hold one uncovered card.', tip: 'An open column is valuable; use it to unlock blocked cards.' },
    { title: 'Build foundations', detail: 'Move Aces to foundations and add the next rank of the same suit.', tip: 'Check every foundation pile, especially with multiple decks.' },
  ];
  return [
    { title: 'Reveal hidden cards', detail: 'Build descending tableau sequences in alternating colors and turn over face-down cards as you uncover them.', tip: 'Prioritize moves that reveal a hidden card.' },
    { title: 'Build the foundations', detail: 'Start each foundation with an Ace and build upward in the same suit.', tip: 'Check all foundation piles when playing with multiple decks.' },
    { title: 'Use empty columns', detail: 'Empty columns accept a King or a sequence led by a King.', tip: 'Use open columns to expose deeper cards, not just to park a King.' },
  ];
};

const stockTip = { title: 'Work the Stock', detail: 'Draw cards to the Waste and play its top card when a legal destination appears.', tip: 'Check the tableau before drawing and remember the order of cards.' };
const guides: Record<string, GameTutorial> = {
  klondike: make('The classic balance of uncovering cards and building foundations.', 'Build four suited foundations from Ace through King.', 'Seven tableau columns contain one to seven cards; only each top card is face-up. The remaining cards form the Stock.', [...commonBuild('alternating'), stockTip], 'Look for a move that turns over a hidden tableau card. If none is available, check exposed Aces and playable Waste cards.'),
  freecell: make('A fully visible puzzle where every card is available from the start.', 'Move all cards to four foundations, building each suit from Ace to King.', 'All 52 cards are face-up across eight tableau columns. Four Free Cells each hold one temporary card.', commonBuild('freecell'), 'Find a move that frees a low card or opens a column while preserving empty Free Cells.'),
  spider: make('Build long, same-suit runs and clear them from the table.', 'Complete eight same-suit sequences from King down to Ace.', 'Ten columns form the tableau; the top card of each is face-up. The Stock deals a row across the columns.', [...commonBuild('spider'), { title: 'Deal a row', detail: 'A Stock deal adds one card to every tableau column. Each column must contain a card.', tip: 'Use open columns to organize the board before dealing.' }], 'Extend a same-suit descending run or uncover a hidden card.'),
  'forty-thieves': make('A demanding two-deck game where suit discipline matters.', 'Build eight foundations upward by suit from Ace to King.', 'Ten tableau columns start with four face-up cards each. The remaining cards form a one-card Stock and Waste.', [...commonBuild('same-suit'), stockTip], 'Check for an exposed Ace or a same-suit descending move that uncovers a useful card.'),
  gargantua: make('A larger Klondike-style challenge played with two decks.', 'Build eight foundations from Ace to King.', 'Nine tableau columns are dealt in increasing lengths; only each top card is face-up. The rest form the Stock.', [...commonBuild('alternating'), stockTip], 'Prioritize uncovering a hidden card, then check exposed Aces.'),
  'big-spider': make('A wide, four-deck Spider challenge with long runs to assemble.', 'Complete sixteen same-suit King-to-Ace sequences.', 'Sixteen tableau columns begin with six cards each; only the top card is face-up. The Stock deals a row across all columns.', [...commonBuild('spider'), { title: 'Deal carefully', detail: 'A Stock deal adds one card to each column; every column must be occupied.', tip: 'Organize the board before adding another row.' }], 'Extend a same-suit run or uncover a hidden card without breaking a useful sequence.'),
  'double-canfield': make('A two-deck Canfield variant that rewards careful foundation timing.', 'Build foundations upward by suit, wrapping from King back to Ace.', 'The reserve and tableau begin with exposed cards; the Stock and Waste provide the remaining cards.', [{ title: 'Find the foundation base', detail: 'Canfield foundations begin from a starting rank determined by the deal, then continue upward by suit with wraparound.', tip: 'Use the foundation base rank as your reference.' }, ...commonBuild('alternating'), stockTip], 'Check whether the exposed reserve or Waste card can extend a foundation or uncover a tableau card.'),
  'triple-klondike': make('Familiar Klondike rules on a larger, three-deck table.', 'Build twelve suited foundations from Ace through King.', 'Three decks create a broad tableau and multiple foundation piles; only exposed cards are playable.', [...commonBuild('alternating'), stockTip], 'Uncover a hidden card or move an exposed Ace to a foundation.'),
  'triple-yukon': make('A large Yukon puzzle where exposed groups can move together.', 'Build all foundations upward by suit from Ace to King.', 'Three decks are spread across a wide tableau. Many cards are face-up and there is no conventional Stock draw.', [{ title: 'Move exposed groups', detail: 'Build descending alternating-color sequences. An exposed card can move with the cards beneath it, even when those cards do not form a sequence.', tip: 'Check where the entire group will land.' }, ...commonBuild('alternating')], 'Move an exposed card with its group to uncover a face-down card.'),
  'triple-freecell': make('FreeCell on a three-deck table: more cards and deeper planning.', 'Move every card to foundations, building each suit from Ace to King.', 'All cards are face-up across a wide tableau. Four Free Cells provide temporary one-card storage.', commonBuild('freecell'), 'Free a low card or open a column while preserving as many empty Free Cells as possible.'),
  'quad-klondike': make('The grand four-deck Klondike table with familiar rules.', 'Build sixteen foundations upward by suit from Ace through King.', 'Four decks are spread across a wide tableau with hidden cards and a Stock/Waste cycle.', [...commonBuild('alternating'), stockTip], 'Prioritize uncovering a hidden card, then use exposed Aces to begin foundations.'),
  accordion: make('A compact, pattern-focused game where matching neighbors is key.', 'Compress the layout into one pile by moving cards onto matching neighbors.', 'Cards are dealt face-up in a row. There are no foundations or Stock decisions after the deal.', [{ title: 'Find a match', detail: 'A card can move onto the pile immediately to its left when ranks or suits match.', tip: 'Look for matches that create another match after the move.' }, { title: 'Check three places left', detail: 'A card may also move onto the pile three positions to its left when ranks or suits match.', tip: 'These moves can bring distant matching cards together.' }, { title: 'Compress and rescan', detail: 'After a move, piles close the gap and new neighbors appear.', tip: 'Re-scan the row after every move.' }], 'Scan for a same-suit or same-rank match one or three positions away.'),
  bowling: make('A solitaire twist on ten-pin bowling.', 'Score as many points as possible across ten frames.', 'Each frame presents a rack of pins represented by cards. You have up to two rolls to clear the rack.', [{ title: 'Take the first roll', detail: 'Select the pins/cards you want to knock down, then finish the roll.', tip: 'Clearing the rack in one roll is a strike.' }, { title: 'Try for a spare', detail: 'If pins remain, take a second roll to clear the rest.', tip: 'A spare clears the remaining pins in two rolls.' }, { title: 'Understand scoring', detail: 'Open frames score pins knocked down. Strikes and spares earn bonuses from later rolls.', tip: 'The final frame can include bonus rolls.' }], 'Select the pins you want to knock down, then confirm the roll.'),
  'four-deck-forty-thieves': make('The expansive Forty Thieves table, played with four decks.', 'Build sixteen foundations upward by suit from Ace to King.', 'A wide tableau holds exposed cards from four decks. The Stock and Waste provide the remaining cards.', [...commonBuild('same-suit'), stockTip], 'Look for an exposed Ace or a same-suit descending move that frees a useful card.'),
};
export const GAME_TUTORIALS = guides;
const COMPLETED_KEY = 'solitaire-collection-tutorials-v1';
export function hasCompletedTutorial(gameId: string): boolean {
  try { const saved: unknown = JSON.parse(localStorage.getItem(COMPLETED_KEY) || '[]'); return Array.isArray(saved) && saved.includes(gameId); }
  catch { return false; }
}
export function completeTutorial(gameId: string): void {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(COMPLETED_KEY) || '[]');
    const ids = Array.isArray(saved) ? saved.filter((id): id is string => typeof id === 'string') : [];
    if (!ids.includes(gameId)) localStorage.setItem(COMPLETED_KEY, JSON.stringify([...ids, gameId]));
  } catch { /* Optional local progress must never block gameplay. */ }
}
