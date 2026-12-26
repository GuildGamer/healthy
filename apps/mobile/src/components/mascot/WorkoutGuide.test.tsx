import { StyleSheet } from 'react-native';
import { act, render, screen, within } from '@testing-library/react-native';
import { Image } from 'expo-image';
import { GOAT_FRAME_MS } from './goat-activity';
import { WorkoutGuide } from './WorkoutGuide';

jest.mock('@/lib/use-reduce-motion', () => ({ useReduceMotion: jest.fn(() => false) }));
const { useReduceMotion } = jest.requireMock('@/lib/use-reduce-motion') as {
  useReduceMotion: jest.Mock;
};

/** A step is lit when its row has a visible tint (unlit rows fade to transparent). */
function litSteps(count: number) {
  return Array.from({ length: count }, (_, index) => screen.getByTestId(`guide-step-${index}`)).map(
    (step) => {
      const flat = StyleSheet.flatten(step.props.style) as { backgroundColor?: string } | undefined;
      const color = flat?.backgroundColor;
      const transparent = typeof color === 'string' && color.length === 9 && color.endsWith('00');
      return typeof color === 'string' && !transparent;
    },
  );
}

function startLoop() {
  act(() => {
    screen.UNSAFE_getByType(Image).props.onLoad?.();
  });
}

describe('WorkoutGuide', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    useReduceMotion.mockReturnValue(false);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('shows the name, why, steps and how it counts, on a mat', () => {
    render(<WorkoutGuide activity="pushups" testID="guide" title="Push-ups" />);
    const guide = screen.getByTestId('guide');

    expect(within(guide).getByText('Push-ups')).toBeOnTheScreen();
    expect(within(guide).getByText(/core holding the line/)).toBeOnTheScreen();
    expect(within(guide).getByText('Lower your chest to just above the floor')).toBeOnTheScreen();
    expect(within(guide).getByText('The camera counts every rep')).toBeOnTheScreen();
    expect(screen.getByTestId('guide-mat')).toBeOnTheScreen();
    expect(within(guide).queryByText('How to do it')).toBeNull();
  });

  it('lights the step he is doing, in time with his loop', () => {
    render(<WorkoutGuide activity="pushups" testID="guide" />);
    expect(litSteps(3)).toEqual([false, false, false]);

    startLoop();
    // Frame 0: holding the line.
    expect(litSteps(3)).toEqual([false, false, true]);

    act(() => {
      jest.advanceTimersByTime(GOAT_FRAME_MS * 5);
    });
    // Frame 5: lowering.
    expect(litSteps(3)).toEqual([true, false, false]);

    act(() => {
      jest.advanceTimersByTime(GOAT_FRAME_MS * 6);
    });
    // Frame 11: pressing back up.
    expect(litSteps(3)).toEqual([false, true, false]);
  });

  it('never lights a hold', () => {
    render(<WorkoutGuide activity="plank" testID="guide" />);
    startLoop();
    act(() => {
      jest.advanceTimersByTime(GOAT_FRAME_MS * 10);
    });

    expect(litSteps(3)).toEqual([false, false, false]);
    expect(screen.getByText('The camera times your hold')).toBeOnTheScreen();
  });

  it('lights nothing with Reduce Motion', () => {
    useReduceMotion.mockReturnValue(true);
    render(<WorkoutGuide activity="squats" testID="guide" />);
    startLoop();
    act(() => {
      jest.advanceTimersByTime(GOAT_FRAME_MS * 6);
    });

    expect(litSteps(3)).toEqual([false, false, false]);
  });

  it('walks on a floor line, not a mat', () => {
    render(<WorkoutGuide activity="walk" testID="guide" />);

    expect(screen.queryByTestId('guide-mat')).toBeNull();
    expect(screen.getByText('Your phone or watch counts the minutes')).toBeOnTheScreen();
  });

  it('gives any daily challenge a paragraph instead of steps', () => {
    render(<WorkoutGuide activity="any_daily" testID="guide" />);

    expect(screen.getByText(/the day is yours/)).toBeOnTheScreen();
    expect(screen.queryByTestId('guide-step-0')).toBeNull();
  });
});
