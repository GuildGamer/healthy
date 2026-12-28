import { badgeDefinitionById } from '@product/contract';
import { render, screen } from '@testing-library/react-native';
import { SvgXml } from 'react-native-svg';
import { ThemeProvider } from '@/theme';
import { Badge } from './Badge';
import { badgeNumber, formatThreshold } from './badge-number';
import { BADGE_GROUP_FACE, badgeArtFor, badgeSvg } from './badge-svg';
import { type BadgeVisual, visualOf } from './types';

jest.mock('@/lib/use-reduce-motion', () => ({
  useReduceMotion: () => mockReduceMotion,
}));

let mockReduceMotion = false;

function visual(id: string): BadgeVisual {
  const badge = badgeDefinitionById(id);
  if (!badge) {
    throw new Error(id);
  }
  return visualOf(badge);
}

function renderBadge(
  props: Partial<{
    state: 'earned' | 'locked' | 'hidden';
    level: 0 | 1 | 2 | 3;
    shine: boolean;
  }> = {},
) {
  render(
    <ThemeProvider>
      <Badge
        accessibilityLabel="Push-up power"
        badge={visual('pushup_power')}
        level={props.level ?? 3}
        shine={props.shine}
        size={92}
        state={props.state ?? 'earned'}
        testID="badge"
      />
    </ThemeProvider>,
  );
  return String(screen.UNSAFE_getByType(SvgXml).props.xml);
}

describe('Badge', () => {
  beforeEach(() => {
    mockReduceMotion = false;
  });

  it('paints an earned ladder in its group colour with a gold rim and its number', () => {
    const xml = renderBadge({ state: 'earned', level: 3 });

    expect(screen.getByTestId('badge')).toHaveProp('accessibilityLabel', 'Push-up power');
    expect(xml).toContain('#FFC93C');
    expect(xml).toContain('>100</text>');
  });

  it('locks a badge to grey, showing the bronze target', () => {
    const xml = renderBadge({ state: 'locked', level: 0 });

    expect(xml).toContain('#D3D9E1');
    expect(xml).not.toContain('#FFC93C');
    expect(xml).toContain('>40</text>');
  });

  it('draws a hidden badge as a dark hexagon with a question mark and no number', () => {
    const xml = renderBadge({ state: 'hidden' });

    expect(xml).toContain('>?</text>');
    expect(xml).not.toContain('>100</text>');
    expect(screen.getByTestId('badge')).toHaveProp('accessibilityLabel', 'Push-up power');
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

describe('badge drawing', () => {
  it('has an illustration for every badge in the catalogue', () => {
    for (const id of [
      'pushup_power',
      'leg_day',
      'iron_plank',
      'no_breaks',
      'core_memory',
      'star_jumper',
      'summit',
      'long_stride',
      'long_way_round',
      'on_a_run',
      'year_one',
      'champion',
      'comeback',
      'photo_finish',
      'fastest_set',
      'best_set',
      'biggest_day',
      'iron_week',
      'squad_up',
      'early_bird',
      'after_dark',
      'giant_slayer',
      'last_minute',
      'run_it_back',
      'perfect_week',
      'double_up',
    ]) {
      expect(badgeArtFor(id, visual(id).group)).toBeTruthy();
    }
  });

  it('gives limited editions a stand-in until each month has its own', () => {
    expect(badgeArtFor('fresh_start_2027', 'limited')).toBe(badgeArtFor('december_100', 'limited'));
  });

  it('keeps gradient ids unique per badge on screen', () => {
    const a = badgeSvg({
      id: 'after_dark',
      group: 'hidden',
      state: 'earned',
      level: 0,
      number: '',
      uid: 'one',
    });
    const b = badgeSvg({
      id: 'after_dark',
      group: 'hidden',
      state: 'earned',
      level: 0,
      number: '',
      uid: 'two',
    });

    expect(a).not.toContain('__U__');
    expect(a).toContain('aonem');
    expect(b).toContain('atwom');
  });

  it('uses each group colour for the face', () => {
    const xml = badgeSvg({
      id: 'champion',
      group: 'contests',
      state: 'earned',
      level: 0,
      number: '',
      uid: 'x',
    });
    expect(BADGE_GROUP_FACE.contests).toBe('#2F7CF6');
    expect(xml).toContain('#2F7CF6');
  });

  it('draws a sticker edge only when asked, with no number or ground', () => {
    const plain = badgeSvg({
      id: 'pushup_power',
      group: 'strength',
      state: 'earned',
      level: 2,
      number: '75',
      uid: 'plain',
    });
    const sticker = badgeSvg({
      id: 'pushup_power',
      group: 'strength',
      state: 'earned',
      level: 2,
      number: '75',
      uid: 'sticker',
      sticker: true,
    });

    expect(plain).toContain('viewBox="0 -2 100 106"');
    expect(plain).toContain('>75</text>');
    expect(plain).toContain('cy="100"');
    expect(sticker).toContain('viewBox="-9.3 -11.3 118.6 124.6"');
    expect(sticker).toContain('stroke-width="21"');
    expect(sticker).not.toContain('>75</text>');
    expect(sticker).not.toContain('cy="100"');
  });
});

describe('badge number', () => {
  it('prints the held level, or bronze when locked, in the ladder unit', () => {
    expect(badgeNumber(visual('iron_plank'), 3, 'earned')).toBe('5:00');
    expect(badgeNumber(visual('long_way_round'), 1, 'earned')).toBe('10K');
    expect(badgeNumber(visual('pushup_power'), 0, 'locked')).toBe('40');
  });

  it('counts a repeatable badge from the second time', () => {
    expect(badgeNumber(visual('champion'), 0, 'earned', 1)).toBe('');
    expect(badgeNumber(visual('champion'), 0, 'earned', 3)).toBe('×3');
  });

  it('formats thresholds', () => {
    expect(formatThreshold(150, 'seconds')).toBe('2:30');
    expect(formatThreshold(21_000, 'metres')).toBe('21K');
    expect(formatThreshold(30, 'days')).toBe('30');
  });
});
