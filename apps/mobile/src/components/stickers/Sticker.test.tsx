import { darkDeckCards } from '@product/brand';
import { render, screen } from '@testing-library/react-native';
import { Path, Text as SvgText } from 'react-native-svg';
import { ThemeProvider } from '@/theme';
import { STICKER_LOCKED_FILL } from './sticker-shapes';
import { Sticker } from './Sticker';
import type { StickerVisual } from './types';

jest.mock('@/lib/use-reduce-motion', () => ({
  useReduceMotion: () => mockReduceMotion,
}));

let mockReduceMotion = false;

const PUSHUP_POWER: StickerVisual = {
  shape: 'scallop',
  tone: 'strength',
  art: 'pushups',
};

function renderSticker(
  props: Partial<{
    state: 'earned' | 'locked' | 'hidden';
    level: 0 | 1 | 2 | 3;
    shine: boolean;
  }> = {},
) {
  return render(
    <ThemeProvider>
      <Sticker
        accessibilityLabel="Push-up power"
        level={props.level ?? 3}
        shine={props.shine}
        size={92}
        state={props.state ?? 'earned'}
        sticker={PUSHUP_POWER}
        testID="sticker"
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

describe('Sticker', () => {
  beforeEach(() => {
    mockReduceMotion = false;
  });

  it('paints an earned sticker in the night activity tone with a gold rim', () => {
    renderSticker({ state: 'earned', level: 3 });

    expect(screen.getByTestId('sticker')).toHaveProp('accessibilityLabel', 'Push-up power');
    expect(pathFills()).toContain(darkDeckCards.tones.strength);
    expect(pathFills()).toContain('#FFFFFF');
    expect(
      screen.UNSAFE_getAllByType(Path).some((node) => String(node.props.stroke).includes('rim-')),
    ).toBe(true);
  });

  it('locks a sticker to grey with no foil rim', () => {
    renderSticker({ state: 'locked', level: 3 });

    expect(pathFills()).toContain(STICKER_LOCKED_FILL);
    expect(pathFills()).not.toContain(darkDeckCards.tones.strength);
    expect(
      screen.UNSAFE_getAllByType(Path).some((node) => String(node.props.stroke).includes('rim-')),
    ).toBe(false);
  });

  it('draws a hidden sticker as a dashed outline and a question mark', () => {
    renderSticker({ state: 'hidden' });

    expect(screen.UNSAFE_getByType(SvgText).props.children).toBe('?');
    expect(pathFills()).not.toContain(darkDeckCards.tones.strength);
    expect(screen.UNSAFE_queryByType(Path)?.props.strokeDasharray).toEqual([4, 4]);
  });

  it('keeps a contest honor amber whatever activity the contest was', () => {
    render(
      <ThemeProvider>
        <Sticker
          accessibilityLabel="Champion"
          contestMetric="squats"
          size={92}
          state="earned"
          sticker={{ shape: 'shield', tone: 'contest', art: 'victory' }}
          testID="sticker"
        />
      </ThemeProvider>,
    );

    expect(pathFills()).toContain(darkDeckCards.streakTone);
  });

  it('runs the shine on an earned sticker', () => {
    renderSticker({ state: 'earned', shine: true });

    expect(screen.getByTestId('sticker-shine')).toBeTruthy();
  });

  it('skips the shine when Reduce Motion is on', () => {
    mockReduceMotion = true;
    renderSticker({ state: 'earned', shine: true });

    expect(screen.queryByTestId('sticker-shine')).toBeNull();
  });
});
