import type { Theme } from '@/theme';

/** Burnt orange on white, where the lighter amber reads as brown. */
export function streakColor(theme: Theme): string {
  return theme.scheme === 'light' ? theme.colors.streak : theme.deckCards.streakTone;
}
