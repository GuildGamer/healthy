import { act, fireEvent, render } from '@testing-library/react-native';
import AthleteStage from './AthleteStage';

jest.mock('expo-gl', () => {
  const { View } = jest.requireActual('react-native');
  return { GLView: (props: object) => <View {...props} testID="athlete-surface" /> };
});

const layout = (width: number, height: number) => ({
  nativeEvent: { layout: { x: 0, y: 0, width, height } },
});

describe('AthleteStage', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('takes the size the page settles on, not its first', () => {
    const { getByTestId, queryByTestId } = render(
      <AthleteStage headroom={45} isPresent onUnavailable={jest.fn()} />,
    );

    fireEvent(getByTestId('athlete-stage'), 'layout', layout(402, 713));
    expect(queryByTestId('athlete-surface')).toBeNull();
    fireEvent(getByTestId('athlete-stage'), 'layout', layout(402, 555));
    act(() => jest.runOnlyPendingTimers());

    expect(getByTestId('athlete-surface').props.style).toEqual({ width: 402, height: 555 });
  });
});
