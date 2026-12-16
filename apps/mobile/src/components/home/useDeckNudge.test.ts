import { act, renderHook } from '@testing-library/react-native';
import {
  NUDGE_FIRST_DELAY_MS,
  NUDGE_MAX_PER_VISIT,
  NUDGE_REPEAT_MS,
  useDeckNudge,
} from './useDeckNudge';

describe('useDeckNudge', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('slides the card once the screen has settled, then again now and then', () => {
    const nudge = jest.fn();
    renderHook(() => useDeckNudge(true, nudge));

    act(() => jest.advanceTimersByTime(NUDGE_FIRST_DELAY_MS - 1));
    expect(nudge).not.toHaveBeenCalled();

    act(() => jest.advanceTimersByTime(1));
    expect(nudge).toHaveBeenCalledTimes(1);

    act(() => jest.advanceTimersByTime(NUDGE_REPEAT_MS));
    expect(nudge).toHaveBeenCalledTimes(2);
  });

  it('leaves a member alone after a few slides in one visit', () => {
    const nudge = jest.fn();
    renderHook(() => useDeckNudge(true, nudge));

    act(() => jest.advanceTimersByTime(NUDGE_FIRST_DELAY_MS + NUDGE_REPEAT_MS * 10));

    expect(nudge).toHaveBeenCalledTimes(NUDGE_MAX_PER_VISIT);
  });

  it('stops as soon as it is switched off, such as when the member swipes', () => {
    const nudge = jest.fn();
    const { rerender } = renderHook(
      ({ isEnabled }: { isEnabled: boolean }) => useDeckNudge(isEnabled, nudge),
      { initialProps: { isEnabled: true } },
    );

    act(() => jest.advanceTimersByTime(NUDGE_FIRST_DELAY_MS));
    rerender({ isEnabled: false });
    act(() => jest.advanceTimersByTime(NUDGE_REPEAT_MS * 3));

    expect(nudge).toHaveBeenCalledTimes(1);
  });

  it('never slides when disabled', () => {
    const nudge = jest.fn();
    renderHook(() => useDeckNudge(false, nudge));

    act(() => jest.advanceTimersByTime(NUDGE_FIRST_DELAY_MS * 10));

    expect(nudge).not.toHaveBeenCalled();
  });
});
