export type FeltThemeId = 'emerald' | 'burgundy' | 'midnight';
export type CardBackId = 'royal-navy' | 'imperial-crimson' | 'forest-gold';

export interface FeltTheme {
  id: FeltThemeId;
  name: string;
  swatch: string;
  backgroundCss: string;
}

export interface CardBackTheme {
  id: CardBackId;
  name: string;
  primary: string;
  secondary: string;
  accent: string;
  border: string;
}

export const FELT_THEMES: FeltTheme[] = [
  {
    id: 'emerald',
    name: 'Royal Emerald Felt',
    swatch: '#0a5c44',
    backgroundCss:
      'radial-gradient(ellipse at 50% 35%, rgba(16, 110, 82, 0.72) 0%, rgba(5, 58, 42, 0.96) 75%, #03261b 100%)',
  },
  {
    id: 'burgundy',
    name: 'Velvet Casino Burgundy',
    swatch: '#6b1426',
    backgroundCss:
      'radial-gradient(ellipse at 50% 35%, rgba(128, 24, 48, 0.75) 0%, rgba(66, 11, 24, 0.96) 75%, #2b050e 100%)',
  },
  {
    id: 'midnight',
    name: 'Midnight Sapphire',
    swatch: '#132a52',
    backgroundCss:
      'radial-gradient(ellipse at 50% 35%, rgba(25, 55, 108, 0.75) 0%, rgba(11, 26, 56, 0.96) 75%, #050e21 100%)',
  },
];

export const CARD_BACK_THEMES: CardBackTheme[] = [
  {
    id: 'royal-navy',
    name: 'Royal Navy & Gold',
    primary: '#0f2544',
    secondary: '#1c3f70',
    accent: '#f59e0b',
    border: '#d4af37',
  },
  {
    id: 'imperial-crimson',
    name: 'Imperial Crimson',
    primary: '#590d1d',
    secondary: '#8a1830',
    accent: '#fbbf24',
    border: '#e5b84b',
  },
  {
    id: 'forest-gold',
    name: 'Antique Forest Filigree',
    primary: '#0b3828',
    secondary: '#145940',
    accent: '#fcd34d',
    border: '#d4af37',
  },
];
