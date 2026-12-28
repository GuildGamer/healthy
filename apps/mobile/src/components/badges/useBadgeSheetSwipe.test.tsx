import { act, render, screen } from '@testing-library/react-native';
import { Text, View } from 'react-native';
import { GestureDetector, GestureHandlerRootView, State } from 'react-native-gesture-handler';
import { fireGestureHandler, getByGestureTestId } from 'react-native-gesture-handler/jest-utils';
import { useBadgeSheetSwipe } from './useBadgeSheetSwipe';

jest.mock('@/lib/haptics', () => ({ playTapHaptic: jest.fn() }));

const WIDTH = 390;

function Sheet({ startIndex }: { startIndex: number }) {
  const swipe = useBadgeSheetSwipe({ count: 8, startIndex, reduceMotion: false, badgeSize: 272 });
  return (
    <GestureHandlerRootView>
      <GestureDetector gesture={swipe.gesture}>
        <View onLayout={swipe.onLayout} testID="area">
          <Text testID="index">{swipe.index}</Text>
        </View>
      </GestureDetector>
    </GestureHandlerRootView>
  );
}

function open(startIndex = 3) {
  render(<Sheet startIndex={startIndex} />);
  act(() => {
    screen.getByTestId('area').props.onLayout({ nativeEvent: { layout: { width: WIDTH } } });
  });
}

/** A swipe as the finger makes it: a run of moves, then a release at some speed. */
async function swipeBy(distance: number, velocityX = 0) {
  await act(async () => {
    fireGestureHandler(getByGestureTestId('badge-sheet-swipe'), [
      { state: State.BEGAN, translationX: 0 },
      { state: State.ACTIVE, translationX: 0 },
      { state: State.ACTIVE, translationX: distance / 2 },
      { state: State.ACTIVE, translationX: distance, velocityX },
      { state: State.END, translationX: distance, velocityX },
    ]);
  });
}

async function tapAt(x: number, y = 100) {
  await act(async () => {
    fireGestureHandler(getByGestureTestId('badge-sheet-tap'), [
      { state: State.BEGAN, x, y },
      { state: State.ACTIVE, x, y },
      { state: State.END, x, y },
    ]);
  });
}

const shown = () => screen.getByTestId('index').props.children;

describe('useBadgeSheetSwipe', () => {
  it('moves exactly one badge for a short, a normal and a very long swipe', async () => {
    open();
    await swipeBy(-24);
    expect(shown()).toBe(4);
    await swipeBy(-90);
    expect(shown()).toBe(5);
    await swipeBy(-330, -1800);
    expect(shown()).toBe(6);
    await swipeBy(140);
    expect(shown()).toBe(5);
  });

  it('counts every one of several quick swipes', async () => {
    open(0);
    await swipeBy(-40, -900);
    await swipeBy(-40, -900);
    await swipeBy(-40, -900);
    expect(shown()).toBe(3);
  });

  it('stays at the ends', async () => {
    open(7);
    await swipeBy(-200, -900);
    expect(shown()).toBe(7);
  });

  it('brings a tapped neighbour to the middle, and ignores the middle badge and the words', async () => {
    open();
    await tapAt(WIDTH / 2);
    expect(shown()).toBe(3);
    await tapAt(WIDTH - 20, 420);
    expect(shown()).toBe(3);
    await tapAt(WIDTH - 20);
    expect(shown()).toBe(4);
    await tapAt(20);
    expect(shown()).toBe(3);
  });
});
