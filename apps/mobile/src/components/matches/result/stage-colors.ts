import { darkColors } from '@product/brand';
import { inkOn } from '@/components/podium';
import { mixHex, type Theme } from '@/theme';
import type { GroupTone } from '../group-tone';

const WHITE = '#FFFFFF';
const NAVY = darkColors.background;

export type BlockPaint = { front: string; lid: string; ink: string };

/** Your step's page: the whole screen takes the activity's colour. */
export type StageColors = {
  page: string;
  rays: string;
  text: string;
  subtext: string;
  /** A progress segment not reached yet. */
  idle: string;
  /** The quiet buttons in the dock. */
  button: string;
  you: BlockPaint;
  ahead: BlockPaint;
  behind: BlockPaint;
};

export function stageColorsFor(theme: Theme, group: GroupTone): StageColors {
  const { tone, fill } = group;

  if (theme.deckCards.hasToneRail) {
    const ink = mixHex(tone, NAVY, 0.55);
    return {
      page: mixHex(tone, WHITE, 0.12),
      rays: mixHex(tone, WHITE, 0.2),
      text: theme.colors.text,
      subtext: ink,
      idle: mixHex(tone, WHITE, 0.32),
      button: mixHex(tone, WHITE, 0.24),
      you: { front: tone, lid: mixHex(tone, WHITE, 0.7), ink: inkOn(tone) },
      ahead: { front: mixHex(tone, WHITE, 0.4), lid: mixHex(tone, WHITE, 0.26), ink },
      behind: { front: mixHex(tone, WHITE, 0.3), lid: mixHex(tone, WHITE, 0.2), ink },
    };
  }

  const ink = mixHex(tone, WHITE, 0.5);
  return {
    page: fill,
    rays: mixHex(tone, fill, 0.1),
    text: theme.colors.text,
    subtext: ink,
    idle: mixHex(tone, fill, 0.38),
    button: mixHex(tone, fill, 0.22),
    you: { front: tone, lid: mixHex(tone, WHITE, 0.5), ink: inkOn(tone) },
    ahead: { front: mixHex(tone, fill, 0.31), lid: mixHex(tone, fill, 0.6), ink },
    behind: { front: mixHex(tone, fill, 0.17), lid: mixHex(tone, fill, 0.4), ink },
  };
}
