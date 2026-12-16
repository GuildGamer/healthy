import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { getAnimatedStyle } from 'react-native-reanimated';
import { todayChallenge } from './testing/today-fixtures';
import { TodayDeck } from './TodayDeck';
import type { ChallengeDeckItem, DeckItem } from './types/today-deck';

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => undefined),
}));

const CARD_WIDTH = 350;
/** The 64pt slide alone tilts about 1.6 degrees; the nudge has to show more. */
const VISIBLE_TILT_DEGREES = 3;

function card(challengeId: string): ChallengeDeckItem {
  return {
    type: 'challenge',
    key: challengeId,
    challenge: todayChallenge({ id: `uc-${challengeId}`, challengeId, title: challengeId }),
    kind: 'walk',
    position: 1,
    tag: null,
    tip: null,
    detail: null,
  };
}

const items: DeckItem[] = [card('water'), card('walk'), card('push')];

function topCardTiltDegrees(): number {
  const style = getAnimatedStyle(screen.getByTestId('home-deck-top')) as {
    transform?: Record<string, unknown>[];
  };
  const rotate = style.transform?.find((entry) => 'rotate' in entry)?.rotate;
  return Number.parseFloat(String(rotate));
}

describe('TodayDeck nudge', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('leans the top card visibly, then settles it back flat', async () => {
    render(
      <TodayDeck doneCount={0} items={items} renderItem={(item) => <Text>{item.key}</Text>} />,
    );
    await act(async () => {
      fireEvent(screen.getByTestId('home-deck-top').parent as never, 'layout', {
        nativeEvent: { layout: { width: CARD_WIDTH, height: 430, x: 0, y: 0 } },
      });
    });

    let strongestTilt = 0;
    await act(async () => {
      for (let elapsedMs = 0; elapsedMs < 4_000; elapsedMs += 16) {
        jest.advanceTimersByTime(16);
        strongestTilt = Math.max(strongestTilt, Math.abs(topCardTiltDegrees()));
      }
    });

    expect(strongestTilt).toBeGreaterThan(VISIBLE_TILT_DEGREES);
    expect(Math.abs(topCardTiltDegrees())).toBeLessThan(0.5);
  });
});
