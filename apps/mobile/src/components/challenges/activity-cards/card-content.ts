import type { DeckCardKind } from '@/components/deck';
import { compactValue } from '@/lib/compact-count';
import { posterWhen } from '../share-poster';
import type { SharePoster } from '../types/share-poster';
import { ACTIVITY_CARD_COPY, FRONT_PAGE_LINES, type FrontPageBeat } from './card-copy';

/** What kind of finish a card is about. It only decides the opening colours. */
export type ActivityCardMoment =
  'reps' | 'plank' | 'walk' | 'gym' | 'newBest' | 'day' | 'recap' | 'other';

/** "Best day 80", or "1.2k push-ups" in that activity's colour. */
export type ActivityCardTag = { text: string; kind?: DeckCardKind };

/** Everything the three cards say, worked out once so they never disagree. */
export type ActivityCardContent = {
  moment: ActivityCardMoment;
  /** "22", "1:20", "5.9k", or a word such as "Done". */
  value: string;
  /** "push-ups", "minutes walked", or what the person called it. */
  what: string;
  /** A shorter `what` for the sticker. */
  whatShort: string;
  /** A check-in has no number, so `value` is a word and `what` is a title. */
  isWord: boolean;
  /** "31", when this set beat it. */
  oldBest: string | null;
  headline: readonly [string, string];
  /** The line above the barcode. */
  foot: string;
  /** Two short words in the burst. */
  burst: readonly [string, string];
  /** The activities of the cards behind a finished day, drawn as little cards. */
  dayCards?: readonly DeckCardKind[];
  /**
   * A total over a week, a month or longer: up to two small facts for the
   * stickers. Set, even when empty, it also keeps the burst clear of the
   * number, because there the burst says which days the total covers.
   */
  tags?: readonly ActivityCardTag[];
};

const COUNTED_SUFFIX = /, counted by camera$/u;
const SECONDS_PER_MINUTE = 60;

/** "1:20" for eighty seconds. */
export function holdTime(seconds: number): string {
  const rest = String(seconds % SECONDS_PER_MINUTE).padStart(2, '0');
  return `${Math.floor(seconds / SECONDS_PER_MINUTE)}:${rest}`;
}

/** "22 push-ups" but "1 push-up", "1 minute walked". */
export function unitFor(value: string, unit: string): string {
  return value === '1' ? unit.replace(/s(?=$|\s)/u, '') : unit;
}

/** A different line each day, and the same one every time a finish is opened. */
function lineFor(beat: FrontPageBeat, poster: SharePoster): string {
  const lines = FRONT_PAGE_LINES[beat];
  const when = posterWhen(poster);
  return lines[(when.getDate() + when.getMonth()) % lines.length] ?? lines[0];
}

export function activityCardContent(
  poster: SharePoster,
  previousBest: number | null = null,
): ActivityCardContent {
  const unit = poster.unit.replace(COUNTED_SUFFIX, '');
  const plain = {
    whatShort: unit,
    isWord: false,
    oldBest: null,
    foot: ACTIVITY_CARD_COPY.admits,
    burst: ACTIVITY_CARD_COPY.beatThat,
  };

  if (!/\d/u.test(poster.value)) {
    return {
      ...plain,
      moment: 'other',
      value: poster.value,
      what: poster.label,
      whatShort: poster.label,
      isWord: true,
      burst: ACTIVITY_CARD_COPY.nice,
      headline: [poster.label, ''],
    };
  }

  if (poster.kind === 'gym') {
    return {
      ...plain,
      moment: 'gym',
      // The hour is the brag. "am" beside it would only make it smaller.
      value: poster.value.replace(/\s*[ap]\.?m\.?$/iu, ''),
      what: unit,
      headline: [ACTIVITY_CARD_COPY.sentence(unit), lineFor('gym', poster)],
    };
  }

  if (unit === ACTIVITY_CARD_COPY.holdUnit) {
    return {
      ...plain,
      moment: 'plank',
      value: holdTime(Number(poster.value)),
      what: ACTIVITY_CARD_COPY.plank,
      whatShort: ACTIVITY_CARD_COPY.plank,
      headline: [ACTIVITY_CARD_COPY.inAPlank, lineFor('plank', poster)],
    };
  }

  const what = unitFor(poster.value, unit);
  const value = compactValue(poster.value);

  if (poster.kind === 'walk') {
    const [minutes = what] = what.split(' ');
    return {
      ...plain,
      moment: 'walk',
      value,
      what,
      whatShort: minutes,
      headline: [ACTIVITY_CARD_COPY.out(minutes), lineFor('walk', poster)],
    };
  }

  const oldBest = previousBest === null ? null : compactValue(String(previousBest));
  return {
    ...plain,
    ...(oldBest
      ? { foot: ACTIVITY_CARD_COPY.newBest(oldBest), burst: ACTIVITY_CARD_COPY.best }
      : {}),
    moment: oldBest ? 'newBest' : 'reps',
    value,
    what,
    whatShort: what,
    oldBest,
    headline: [
      ACTIVITY_CARD_COPY.sentence(what),
      oldBest
        ? ACTIVITY_CARD_COPY.oldNews(oldBest)
        : lineFor(unit in FRONT_PAGE_LINES ? (unit as FrontPageBeat) : 'any', poster),
    ],
  };
}
