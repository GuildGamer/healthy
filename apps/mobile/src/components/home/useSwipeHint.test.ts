import { act, renderHook } from '@testing-library/react-native';
import { useSwipeHint } from './useSwipeHint';

describe('useSwipeHint', () => {
  it('is pending when Home appears', () => {
    const { result } = renderHook(() => useSwipeHint());

    expect(result.current.isHintPending).toBe(true);
  });

  it('ends once a card is dealt', () => {
    const { result } = renderHook(() => useSwipeHint());

    act(() => result.current.markHintSeen());

    expect(result.current.isHintPending).toBe(false);
  });

  it('is pending again the next time Home opens', () => {
    const first = renderHook(() => useSwipeHint());
    act(() => first.result.current.markHintSeen());
    first.unmount();

    const second = renderHook(() => useSwipeHint());

    expect(second.result.current.isHintPending).toBe(true);
  });
});
