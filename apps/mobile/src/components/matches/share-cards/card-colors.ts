import { darkColors, darkDeckCards } from '@product/brand';
import { mixHex } from '@/theme';
import type { GroupRules } from '../group-rule-copy';
import { groupToneFor } from '../group-tone';

const WHITE = '#FFFFFF';
const NAVY = darkColors.background;

export type CardBlockPaint = { front: string; lid: string; ink: string };

export type CardColors = {
  page: string;
  rays: string;
  floor: string;
  text: string;
  subtext: string;
  you: CardBlockPaint;
  ahead: CardBlockPaint;
  behind: CardBlockPaint;
  /** Around a face, so it never melts into a page of the same colour. */
  ring: string | null;
};

/**
 * The picture looks the same whoever makes it, so it always takes the
 * activity's night colours, not the viewer's mode.
 */
function activityColors(rules: GroupRules): { tone: string; fill: string } {
  const { tone, fill } = groupToneFor({ deckCards: darkDeckCards }, rules);
  return { tone, fill };
}

/** Your place: the ending's own deep page, your block in the bright tone. */
export function placeCardColors(rules: GroupRules): CardColors {
  const { tone, fill } = activityColors(rules);
  const ink = mixHex(tone, WHITE, 0.5);
  return {
    page: fill,
    rays: mixHex(tone, fill, 0.1),
    floor: mixHex(fill, NAVY, 0.62),
    text: darkColors.text,
    subtext: ink,
    you: { front: tone, lid: ink, ink: NAVY },
    ahead: { front: mixHex(tone, fill, 0.31), lid: mixHex(tone, fill, 0.6), ink },
    behind: { front: mixHex(tone, fill, 0.17), lid: mixHex(tone, fill, 0.4), ink },
    ring: null,
  };
}

/** An accolade: the same colours turned over, so it reads as another card at a glance. */
export function accoladeCardColors(rules: GroupRules): CardColors {
  const { tone, fill } = activityColors(rules);
  const text = darkColors.text;
  return {
    page: tone,
    rays: mixHex(tone, WHITE, 0.86),
    floor: mixHex(tone, WHITE, 0.68),
    text: NAVY,
    subtext: NAVY,
    you: { front: fill, lid: mixHex(tone, fill, 0.34), ink: text },
    ahead: { front: mixHex(tone, fill, 0.44), lid: mixHex(tone, fill, 0.28), ink: text },
    behind: { front: mixHex(tone, fill, 0.44), lid: mixHex(tone, fill, 0.28), ink: text },
    ring: fill,
  };
}
