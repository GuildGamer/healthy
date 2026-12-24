import { darkDeckCards } from '@product/brand';
import { render, screen } from '@testing-library/react-native';
import { Path, Text as SvgText } from 'react-native-svg';
import { ThemeProvider } from '@/theme';
import { BADGE_LOCKED_FILL } from './badge-shapes';
import { Badge } from './Badge';
import type { BadgeVisual } from './types';

jest.mock('@/lib/use-reduce-motion', () => ({
  useReduceMotion: () => mockReduceMotion,
}));

let mockReduceMotion = false;

const PUSHUP_POWER: BadgeVisual = {
  shape: 'scallop',
  tone: 'strength',
  art: 'pushups',
};

function renderBadge(
  props: Partial<{
    state: 'earned' | 'locked' | 'hidden';
    level: 0 | 1 | 2 | 3;
    shine: boolean;
  }> = {},
) {
  return render(
    <ThemeProvider>
      <Badge
        accessibilityLabel="Push-up power"
        level={props.level ?? 3}
        shine={props.shine}
        size={92}
        state={props.state ?? 'earned'}
        badge={PUSHUP_POWER}
        testID="badge"
      />
    </ThemeProvider>,
  );
}

function pathFills(): string[] {
  return screen
    .UNSAFE_getAllByType(Path)
    .map((node) => node.props.fill)
    .filter((fill): fill is string => typeof fill === 'string');
}

describe('Badge', () => {
  beforeEach(() => {
    mockReduceMotion = false;
  });

  it('paints an earned badge in the night activity tone with a gold rim', () => {
    renderBadge({ state: 'earned', level: 3 });

    expect(screen.getByTestId('badge')).toHaveProp('accessibilityLabel', 'Push-up power');
    expect(pathFills()).toContain(darkDeckCards.tones.strength);
    expect(pathFills()).toContain('#FFFFFF');
    expect(
      screen.UNSAFE_getAllByType(Path).some((node) => String(node.props.stroke).includes('rim-')),
    ).toBe(true);
  });

  it('locks a badge to grey with no foil rim', () => {
    renderBadge({ state: 'locked', level: 3 });

    expect(pathFills()).toContain(BADGE_LOCKED_FILL);
    expect(pathFills()).not.toContain(darkDeckCards.tones.strength);
    expect(
      screen.UNSAFE_getAllByType(Path).some((node) => String(node.props.stroke).includes('rim-')),
    ).toBe(false);
  });

  it('draws a hidden badge as a dashed outline and a question mark', () => {
    renderBadge({ state: 'hidden' });

    expect(screen.UNSAFE_getByType(SvgText).props.children).toBe('?');
    expect(pathFills()).not.toContain(darkDeckCards.tones.strength);
    expect(screen.UNSAFE_queryByType(Path)?.props.strokeDasharray).toEqual([4, 4]);
  });

  it('keeps a contest honor amber whatever activity the contest was', () => {
    render(
      <ThemeProvider>
        <Badge
          accessibilityLabel="Champion"
          contestMetric="squats"
          size={92}
          state="earned"
          badge={{ shape: 'shield', tone: 'contest', art: 'victory' }}
          testID="badge"
        />
      </ThemeProvider>,
    );

    expect(pathFills()).toContain(darkDeckCards.streakTone);
  });

  it('runs the shine on an earned badge', () => {
    renderBadge({ state: 'earned', shine: true });

    expect(screen.getByTestId('badge-shine')).toBeTruthy();
  });

  it('skips the shine when Reduce Motion is on', () => {
    mockReduceMotion = true;
    renderBadge({ state: 'earned', shine: true });

    expect(screen.queryByTestId('badge-shine')).toBeNull();
  });
});
