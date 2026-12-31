import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import type { Metrics } from 'react-native-safe-area-context';
import { DayShareScreen } from './DayShareScreen';

jest.mock('@/lib/analytics', () => ({
  shareWithTracking: jest.fn(async () => undefined),
  trackEvent: jest.fn(),
}));

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn() }),
  router: { canDismiss: () => true, dismiss: jest.fn(), replace: jest.fn() },
}));

const safeArea: Metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const content = {
  weekday: 'Thursday',
  dateLabel: '22 October',
  completedCount: 4,
  totalCount: 4,
  pointsToday: 500,
  streakWeeks: 7,
  kinds: ['strength' as const, 'walk' as const],
};

describe('DayShareScreen', () => {
  it('opens on the ticket and recolours the picture that is sent', () => {
    render(
      <SafeAreaProvider initialMetrics={safeArea}>
        <DayShareScreen content={content} />
      </SafeAreaProvider>,
    );

    const ticket = screen.getByTestId('share-card-ticket');
    expect(ticket.props.accessibilityLabel).toBe('7 weeks running');
    expect(screen.getAllByText('4 of 4 done, Thursday').length).toBeGreaterThan(0);
    // The ticket and the stickers carry the day's cards; the front page does not.
    expect(screen.getAllByTestId('share-card-day-cards')).toHaveLength(2);

    fireEvent.press(screen.getByLabelText('Teal'));
    const sent = screen.getByTestId('share-card-capture', { includeHiddenElements: true });
    expect(StyleSheet.flatten(sent.props.style).backgroundColor).toBe('#4EC3D0');
  });
});
