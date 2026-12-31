import { accordionGame } from '../games/accordion';
import { bigSpiderGame } from '../games/bigSpider';
import { bowlingSolitaireGame } from '../games/bowlingSolitaire';
import { doubleCanfieldGame } from '../games/doubleCanfield';
import { fortyThievesGame } from '../games/fortyThieves';
import { fourDeckFortyThievesGame } from '../games/fourDeckFortyThieves';
import { freecellGame } from '../games/freecell';
import { gargantuaGame } from '../games/gargantua';
import { klondikeGame } from '../games/klondike';
import { quadKlondikeGame } from '../games/quadKlondike';
import { spiderGame } from '../games/spider';
import { tripleFreeCellGame } from '../games/tripleFreeCell';
import { tripleKlondikeGame } from '../games/tripleKlondike';
import { tripleYukonGame } from '../games/tripleYukon';
import type { GameDefinition } from '../types';

export interface RosterEntry {
  id: string;
  title: string;
  decks: 1 | 2 | 3 | 4;
  description: string;
  game?: GameDefinition;
}

export const ROSTER: RosterEntry[] = Array.of(
  { id: 'klondike', title: 'Klondike', decks: 1, description: klondikeGame.description, game: klondikeGame },
  { id: 'freecell', title: 'FreeCell', decks: 1, description: freecellGame.description, game: freecellGame },
  { id: 'bowling', title: 'Bowling Solitaire', decks: 1, description: bowlingSolitaireGame.description, game: bowlingSolitaireGame },
  { id: 'accordion', title: 'Accordion', decks: 1, description: accordionGame.description, game: accordionGame },
  { id: 'spider', title: 'Spider Solitaire', decks: 2, description: spiderGame.description, game: spiderGame },
  { id: 'forty-thieves', title: 'Forty Thieves', decks: 2, description: fortyThievesGame.description, game: fortyThievesGame },
  { id: 'double-canfield', title: 'Canfield (Double)', decks: 2, description: doubleCanfieldGame.description, game: doubleCanfieldGame },
  { id: 'gargantua', title: 'Gargantua', decks: 2, description: gargantuaGame.description, game: gargantuaGame },
  { id: 'triple-klondike', title: 'Triple Klondike', decks: 3, description: tripleKlondikeGame.description, game: tripleKlondikeGame },
  { id: 'triple-yukon', title: 'Triple Yukon', decks: 3, description: tripleYukonGame.description, game: tripleYukonGame },
  { id: 'triple-freecell', title: 'Triple FreeCell', decks: 3, description: tripleFreeCellGame.description, game: tripleFreeCellGame },
  { id: 'quad-klondike', title: 'Quadruple Klondike', decks: 4, description: quadKlondikeGame.description, game: quadKlondikeGame },
  { id: 'big-spider', title: 'Big Spider', decks: 4, description: bigSpiderGame.description, game: bigSpiderGame },
  { id: 'four-deck-forty-thieves', title: 'Four-Deck Forty Thieves', decks: 4, description: fourDeckFortyThievesGame.description, game: fourDeckFortyThievesGame }
);
